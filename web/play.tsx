import { useEffect, useRef, useState } from 'preact/hooks'
import { THROWS, type RoomView } from '../shared/types.ts'
import { MIN_PLAYERS } from '../shared/types.ts'
import { needsMe, onThrow, send } from './net.ts'
import { fxOn } from './fx.ts'
import { ping } from './sound.ts'

/** Trúng người thì hiện gì. */
const HITS: Record<string, [string, string]> = { '🍅': ['💥', 'Bẹp!'], '🥚': ['🍳', 'Bép!'], '🧻': ['💨', 'Phụt!'], '👟': ['💢', 'Bốp!'], '🧦': ['🤢', 'Hôi quá!'], '🌹': ['💖', 'Thơm!'] }

let aimSet: ((a: { id: string; x: number; y: number } | null) => void) | null = null
/** Bấm vào ai thì mở bảng chọn đồ để ném người đó. */
export function aimAt(id: string, el: Element) {
  const r = el.getBoundingClientRect()
  aimSet?.({ id, x: r.left + r.width / 2, y: r.bottom })
}

export function Aim({ v }: { v: RoomView }) {
  const [a, set] = useState<{ id: string; x: number; y: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  aimSet = set
  useEffect(() => {
    if (!a) return
    const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) set(null) }
    const t = setTimeout(() => addEventListener('pointerdown', off))
    return () => { clearTimeout(t); removeEventListener('pointerdown', off) }
  }, [a])
  const p = a && v.players.find(x => x.id === a.id)
  if (!a || !p) return null
  const w = 264, left = Math.max(8, Math.min(innerWidth - w - 8, a.x - w / 2)), top = Math.max(8, Math.min(a.y + 8, innerHeight - 210))
  return (
    <div class="aim" ref={box} role="dialog" aria-label="Ném đồ" style={{ left: `${left}px`, top: `${top}px`, width: `${w}px` }}>
      <h3>Ném gì vào <span>{p.name}</span>?</h3>
      <div>{THROWS.map(t => <button key={t} aria-label={`Ném ${t}`} onClick={e => { e.currentTarget.blur(); send({ t: 'throw', to: p.id, item: t }) }}>{t}</button>)}</div>
      {v.host === v.me && (p.bot || !p.online) && !p.playing && <button class="btn small danger" onClick={() => { send({ t: 'kick', id: p.id }); set(null) }}>{p.bot ? 'Xóa bot' : 'Mời ra khỏi phòng'}</button>}
    </div>
  )
}

/** Chỗ đang thấy được của một người: bàn làm việc nếu có, không thì danh sách người chơi. */
function spot(id: string) {
  const stage = document.querySelector('.stage')?.getBoundingClientRect(), roof = document.querySelector('.flow')?.getBoundingClientRect().bottom ?? 0
  const desk = document.querySelector(`[data-c="${id}"] .avatar`), r = desk?.getBoundingClientRect()
  const el = r && stage && r.top > roof - 10 && r.bottom < stage.bottom + 10 ? desk : document.querySelector(`[data-p="${id}"] .avatar`)
  const b = el?.getBoundingClientRect()
  return b && { el: el!, x: Math.max(20, Math.min(innerWidth - 20, b.left + b.width / 2)), y: b.top + b.height / 2 }
}

function fly(from: string, to: string, item: string) {
  const a = spot(from), b = spot(to)
  if (!a || !b || document.hidden || document.querySelectorAll('.missile').length > 14) return
  const calm = !fxOn()
  const add = (cls: string, text: string) => { const e = document.createElement('div'); e.className = cls; e.textContent = text; e.ariaHidden = 'true'; document.querySelector('.room')?.appendChild(e); return e }
  const hit = () => {
    const [boom, word] = HITS[item] ?? ['💥', 'Bốp!']
    const e = add('hit', boom), w = document.createElement('b')
    w.textContent = word; e.appendChild(w)
    e.style.left = `${b.x}px`; e.style.top = `${b.y}px`
    setTimeout(() => e.remove(), 1100)
    if (!calm) b.el.animate([{ transform: 'none' }, { transform: 'scale(1.25, .7) rotate(-14deg)' }, { transform: 'scale(.85, 1.2) rotate(12deg)' }, { transform: 'none' }], { duration: 450 })
    ping('splat')
  }
  if (calm) return hit()
  const m = add('missile', item), dx = b.x - a.x, dy = b.y - a.y, up = Math.min(-60, -Math.hypot(dx, dy) * 0.3)
  m.style.left = `${a.x}px`; m.style.top = `${a.y}px`
  ping('throw')
  const steps = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return { transform: `translate(-50%, -50%) translate(${dx * k}px, ${dy * k + up * 4 * k * (1 - k)}px) rotate(${k * 720}deg) scale(${1 + Math.sin(k * Math.PI) * 0.7})` } })
  m.animate(steps, { duration: 620, fill: 'forwards' }).onfinish = () => { m.remove(); hit() }
}
onThrow(m => {
  fly(m.id, m.to, m.item)
  if (m.back) setTimeout(() => fly(m.to, m.id, m.back!), 1100)
})

/** Nút hoặc ô duy nhất cần bấm lúc này. Có nhiều lựa chọn ngang nhau thì không chỉ. */
function nextTarget(v: RoomView): Element | null {
  const q = (s: string) => document.querySelector(s), g = v.game, host = v.host === v.me
  if (!g) return host ? q(v.players.filter(p => p.online).length < MIN_PLAYERS ? '.lobby .row .btn' : '.lobby > .btn.big') : null
  if (g.phase === 'over' || g.phase === 'done' || g.phase === 'reveal') return host ? q('.stage .row .btn.primary, .stage .sticky .btn.primary') : null
  if (g.kind === 'slack') return q('.hall.away ~ .screen:not(.on):not(.ice)')
  if (!needsMe(v)) return null
  const input = q('.answer input') as HTMLInputElement | null
  return q('.secret.big:not(.seen), .rank-head.write .secret:not(.seen)') ?? (input && !input.value.trim() ? input : null) ?? q('.answer .btn.primary:not(:disabled), .spy > .btn.primary:not(:disabled)')
}

/** Bàn tay chỉ vào chỗ cần bấm tiếp theo. */
export function Hand({ v }: { v: RoomView }) {
  const el = useRef<HTMLDivElement>(null), live = useRef(v)
  live.current = v
  useEffect(() => {
    const move = () => {
      const h = el.current!, t = nextTarget(live.current), r = t?.getBoundingClientRect()
      if (!t || !r || document.querySelector('.shade, .aim, .splash')) { h.hidden = true; return }
      const x = Math.min(innerWidth - 46, r.right - Math.min(46, r.width / 4)), y = r.bottom - Math.min(20, r.height / 3)
      // Bị thanh chỉ đường, khung chat hay mép màn hình che thì thôi.
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      h.hidden = !top || !(t.contains(top) || top.contains(t))
      h.style.transform = `translate(${x}px, ${y}px)`
    }
    const t = setInterval(move, 120)
    move()
    return () => clearInterval(t)
  }, [])
  return <div class="hand" ref={el} hidden aria-hidden="true"><i>👆</i></div>
}

import { useEffect, useRef, useState } from 'preact/hooks'
import {
  DOOR, JAIL, LIFT, MACHINES, MAP, MH, MW, near, opaque, PRINTERS, SIGHT, SPEED, step, tile, type HuntEnt, type HuntFrame, type HuntView, type Spot,
} from '../../shared/hunt.ts'
import type { RoomView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { isBoss, useBoss } from '../boss.tsx'
import { frames, send, serverNow, store } from '../net.ts'
import { Flow, TOUCH } from '../flow.tsx'
import { Again, HostBar, nameOf } from '../room.tsx'
import { ping } from '../sound.ts'

const INK = '#1d2452', PX = 40
let floor: HTMLCanvasElement | null = null

/** Vẽ bản đồ tĩnh một lần rồi dùng lại cho mọi khung hình. */
function paintFloor(): HTMLCanvasElement {
  if (floor) return floor
  const c = floor = document.createElement('canvas'), x = c.getContext('2d')!
  c.width = MW * PX; c.height = MH * PX
  const box = (cx: number, cy: number, l: number, t: number, w: number, h: number, fill: string, r = 5) => {
    x.beginPath(); x.roundRect(cx * PX + l, cy * PX + t, w, h, r); x.fillStyle = fill; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke()
  }
  MAP.forEach((row, j) => [...row].forEach((ch, i) => {
    x.fillStyle = ch === 'J' ? '#ffd3cd' : ch === 'E' ? '#bff0e0' : (i + j) % 2 ? '#efe6d2' : '#f5eedd'
    x.fillRect(i * PX, j * PX, PX, PX)
  }))
  MAP.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '#') {
      x.fillStyle = '#4a5596'; x.fillRect(i * PX, j * PX, PX, PX)
      if (MAP[j + 1]?.[i] !== '#' && j < MH - 1) { x.fillStyle = INK; x.fillRect(i * PX, j * PX + 24, PX, 16) }
    } else if (ch === 'h') {
      x.fillStyle = 'rgb(29 36 82 / .22)'; x.fillRect(i * PX, j * PX, PX, 24)
      x.beginPath(); x.arc(i * PX + 20, j * PX + 24, 9, 0, 7); x.fillStyle = '#7d88c9'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke()
    } else if (ch === 'D') { box(i, j, 1, 6, 38, 33, '#c98f55', 3); box(i, j, 10, 10, 20, 14, '#39427e', 2) }
    else if (ch === 'M') { box(i, j, 6, 3, 28, 34, '#cfd4e8'); x.fillStyle = INK; x.fillRect(i * PX + 12, j * PX + 10, 16, 3); x.fillRect(i * PX + 12, j * PX + 22, 16, 3) }
    else if (ch === 'P') { box(i, j, 3, 10, 34, 24, '#8d94ad'); box(i, j, 10, 3, 20, 12, '#fff', 1); box(i, j, 9, 25, 22, 10, '#fff', 1) }
    else if (ch === 'S') { box(i, j, 10, 20, 20, 17, '#e07a4b'); x.beginPath(); x.arc(i * PX + 20, j * PX + 13, 13, 0, 7); x.fillStyle = '#3fa66b'; x.fill(); x.stroke() }
    else if (ch === 'G') { x.fillStyle = '#ffb3a7'; x.fillRect(i * PX, j * PX, PX, PX); box(i, j, 0, 12, 40, 16, '#e5383b', 2) }
  }))
  x.font = "800 26px 'Baloo 2'"; x.fillStyle = INK; x.textAlign = 'center'
  x.fillText('PHÒNG HỌP', 9.5 * PX, 15.8 * PX); x.fillText('THANG MÁY', 31 * PX, 15.2 * PX)
  return c
}

const KEY = TOUCH ? 'nút xanh' : 'Space'

const NEWS: Record<string, (v: RoomView, id: string) => string> = {
  go: () => 'Vào ván thật! Mọi thứ tính lại từ đầu.',
  caught: (v, id) => `${nameOf(v, id).slice(0, 40)} bị nhốt vào phòng họp!`, out: (v, id) => `${nameOf(v, id).slice(0, 40)} phải tăng ca tới sáng.`,
  lift: (v, ids) => `${ids.split(',').map(id => nameOf(v, id).slice(0, 24)).join(', ')} đã trốn về!`, noise: () => 'Máy in kêu ầm ĩ!', open: () => 'Thang máy đã mở. Chạy!', fixed: () => 'Sửa xong một máy chấm công.', rescue: () => 'Phòng họp bị mở cửa, tất cả chạy ra!',
}

/** Việc nút hành động sẽ làm ở chỗ đang đứng. Máy chủ vẫn tự kiểm tra lại. */
function actionAt(g: HuntView, f: HuntFrame, me: HuntEnt, now: number): string | null {
  if (me.boss) return 'Lôi người trốn ra'
  if (me.hidden) return 'Chui ra'
  if (tile(me.x, me.y) === 'E' && g.fixed >= g.need) return 'Đóng cửa thang máy'
  if (g.machines.some((m, i) => f.fix[i] < 1 && near(me, MACHINES[m], 1.35))) return 'Giữ để sửa máy'
  if (near(me, DOOR, 1.5) && Object.keys(f.jail).length) return 'Giữ để mở cửa cứu'
  if (PRINTERS.some(p => near(me, p, 1.35))) return now >= f.noiseReady ? 'Bấm cho máy in kêu' : `Máy in nghỉ ${Math.ceil((f.noiseReady - now) / 1000)} giây`
  return tile(me.x, me.y) === 'h' ? 'Chui xuống gầm bàn' : null
}

const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }

function Field({ v, g }: { v: RoomView; g: HuntView }) {
  const canvas = useRef<HTMLCanvasElement>(null), mini = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), dolls = useRef(new Map<string, HTMLElement>())
  const live = useRef({ v, g }); live.current = { v, g }
  const input = useRef({ keys: new Set<string>(), stick: null as null | { id: number; x: number; y: number; dx: number; dy: number }, use: false, sent: '0,0', at: 0 })
  const [hud, setHud] = useState<{ act: string | null; stun: number; jail: number | null; danger: number; stick: { x: number; y: number; dx: number; dy: number } | null }>({ act: null, stun: 0, jail: null, danger: 0, stick: null })
  const hidden = useBoss()
  /** Các thao tác đã làm thử lúc tập. */
  const [tried, setTried] = useState<string[]>([])
  const act = useRef<string | null>(null); act.current = hud.act
  const tick = (k: string) => setTried(t => (t.includes(k) ? t : [...t, k]))

  const dir = (): [number, number] => {
    const i = input.current
    if (i.stick) { const d = Math.hypot(i.stick.dx, i.stick.dy); return d < 10 ? [0, 0] : [Math.round((i.stick.dx / d) * 10) / 10, Math.round((i.stick.dy / d) * 10) / 10] }
    let x = 0, y = 0
    for (const k of i.keys) { x += DIRS[k][0]; y += DIRS[k][1] }
    return [Math.sign(x), Math.sign(y)]
  }
  /** Gửi khi đổi hướng, và nhắc lại mỗi giây phòng khi vừa nối lại mạng. */
  const push = (now = performance.now()) => {
    const i = input.current, d = dir(), key = d.join()
    if (store.status !== 'online' || (key === i.sent && now - i.at < 1000) || (i.stick && now - i.at < 60)) return
    if (key === '0,0' && i.sent === key) return
    i.sent = key; i.at = now
    if (key !== '0,0') tick('move')
    send({ t: 'move', x: d[0], y: d[1] })
  }
  const use = (on: boolean) => {
    if (input.current.use === on || (on && isBoss())) return
    input.current.use = on
    if (on && act.current) tick(act.current)
    if (store.status === 'online') send({ t: 'use', on })
  }
  const letGo = () => { const i = input.current; i.keys.clear(); i.stick = null; i.at = 0; push(); use(false) }
  useEffect(() => { if (hidden) letGo() }, [hidden])

  useEffect(() => {
    frames.length = 0
    const typing = (e: Event) => /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName ?? '')
    const down = (e: KeyboardEvent) => {
      if (typing(e) || isBoss() || e.ctrlKey || e.metaKey || e.altKey) return
      if (DIRS[e.code]) { e.preventDefault(); input.current.keys.add(e.code); push() }
      else if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) use(true) }
    }
    const up = (e: KeyboardEvent) => {
      if (DIRS[e.code]) { input.current.keys.delete(e.code); push() }
      else if (e.code === 'Space' || e.code === 'KeyE') { if (!typing(e)) e.preventDefault(); use(false) }
    }
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo)

    const map = paintFloor(), cv = canvas.current!, cx = cv.getContext('2d')!, mc = mini.current!, mx = mc.getContext('2d')!
    let w = 0, h = 0, dpr = 1
    const size = () => { w = box.current!.clientWidth; h = box.current!.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr }
    const watch = new ResizeObserver(size)
    watch.observe(box.current!); size()
    let raf = 0, prev = performance.now(), mine: Spot | null = null, was = '', nextHud = 0

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.1, (t - prev) / 1000); prev = t
      const { v, g } = live.current, f = frames.at(-1)
      if (!f || !w) return
      push(t)
      // Người khác: nội suy giữa hai khung hình đã nhận, trễ khoảng hai nhịp.
      const at = f.at - 70 + Math.min(120, performance.now() - (f as HuntFrame & { got: number }).got)
      let a = frames[0], b = f
      for (let i = frames.length - 1; i > 0; i--) if (frames[i - 1].at <= at) { a = frames[i - 1]; b = frames[i]; break }
      const k = b.at > a.at ? Math.max(0, Math.min(1, (at - a.at) / (b.at - a.at))) : 1
      const ents = f.ents.map(e => {
        const p = a.ents.find(x => x.id === e.id) ?? e, q = b.ents.find(x => x.id === e.id) ?? e
        return Math.hypot(q.x - p.x, q.y - p.y) > 2 ? e : { ...e, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }
      })
      const real = f.ents.find(e => e.id === v.me), st = g.status[v.me] ?? 'boss', spectate = !real
      if (real) {
        // Nhân vật của mình đi ngay khi bấm, rồi từ từ kéo về vị trí máy chủ xác nhận.
        const [dx, dy] = dir(), go = (dx || dy) && f.stun <= 0 && (g.practice || serverNow() >= g.startAt)
        if (!mine || was !== st || Math.hypot(real.x - mine.x, real.y - mine.y) > 1.6) mine = { x: real.x, y: real.y }
        else if (go) mine = step(mine, dx, dy, (real.boss ? SPEED.boss : SPEED.staff) * dt)
        const off = Math.hypot(real.x - mine.x, real.y - mine.y), pull = go ? (off > 0.8 ? 0.08 : 0) : 0.16
        mine = { x: mine.x + (real.x - mine.x) * pull, y: mine.y + (real.y - mine.y) * pull }
        Object.assign(ents.find(e => e.id === v.me)!, mine)
      }
      was = st

      const S = spectate ? Math.min(w / MW, h / MH) : Math.max(26, Math.min(52, Math.min(w, h) / 11))
      const eye = real ? mine! : { x: MW / 2, y: MH / 2 }
      const clamp = (c: number, view: number, full: number) => (view >= full ? (full - view) / 2 : Math.max(0, Math.min(full - view, c - view / 2)))
      const ox = clamp(eye.x, w / S, MW), oy = clamp(eye.y, h / S, MH), sx = (x: number) => (x - ox) * S, sy = (y: number) => (y - oy) * S
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cx.fillStyle = INK; cx.fillRect(0, 0, w, h)
      cx.drawImage(map, sx(0), sy(0), MW * S, MH * S)
      const ring = (p: Spot, part: number, color: string) => {
        cx.lineWidth = S * 0.14; cx.strokeStyle = INK; cx.beginPath(); cx.arc(sx(p.x), sy(p.y), S * 0.62, 0, 7); cx.stroke()
        cx.lineWidth = S * 0.1; cx.strokeStyle = color; cx.beginPath(); cx.arc(sx(p.x), sy(p.y), S * 0.62, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2); cx.stroke()
      }
      g.machines.forEach((m, i) => {
        const p = MACHINES[m], done = f.fix[i] >= 1
        cx.fillStyle = done ? '#5fd6b4' : '#ffc93c'; cx.beginPath(); cx.roundRect(sx(p.x) - S * 0.28, sy(p.y) - S * 0.36, S * 0.56, S * 0.72, S * 0.1); cx.fill(); cx.lineWidth = 2; cx.strokeStyle = INK; cx.stroke()
        cx.fillStyle = INK; cx.font = `800 ${S * 0.42}px 'Baloo 2'`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(done ? '✓' : '!', sx(p.x), sy(p.y) + 1)
        if (!done) ring(p, f.fix[i], '#5fd6b4')
      })
      if (g.fixed >= g.need) { cx.strokeStyle = '#12805f'; cx.lineWidth = 3 + 2 * Math.sin(t / 180); cx.strokeRect(sx(29), sy(14), 4 * S, 2 * S) }
      if (f.rescue > 0) ring(DOOR, f.rescue, '#ffc93c')

      if (!spectate) {
        // Bóng tối: tô kín rồi chừa lại vùng mắt nhìn thấy.
        const range = real.boss ? SIGHT.boss : SIGHT.staff
        cx.beginPath(); cx.rect(0, 0, w, h)
        for (let i = 0; i <= 200; i++) {
          const r = (i / 200) * Math.PI * 2, c = Math.cos(r), s = Math.sin(r)
          let d = 0.2
          while (d < range && !opaque(eye.x + c * d, eye.y + s * d)) d += 0.12
          while (d > 0.2 && opaque(eye.x + c * d, eye.y + s * d)) d -= 0.02
          d = Math.min(range, d + 0.45)
          cx[i ? 'lineTo' : 'moveTo'](sx(eye.x + c * d), sy(eye.y + s * d))
        }
        cx.fillStyle = 'rgb(16 20 52 / .74)'; cx.fill('evenodd')
        const glow = cx.createRadialGradient(sx(eye.x), sy(eye.y), S * 2, sx(eye.x), sy(eye.y), S * range)
        glow.addColorStop(0, 'rgb(16 20 52 / 0)'); glow.addColorStop(1, 'rgb(16 20 52 / .45)')
        cx.fillStyle = glow; cx.fillRect(0, 0, w, h)
      }
      for (const n of f.noise) for (let i = 0; i < 3; i++) {
        const r = ((t / 900 + i / 3) % 1)
        cx.strokeStyle = `rgb(255 201 60 / ${1 - r})`; cx.lineWidth = 4; cx.beginPath(); cx.arc(sx(n.x), sy(n.y), r * S * 3, 0, 7); cx.stroke()
      }

      if (real && !real.boss && st === 'free' && !real.hidden) {
        // Mũi tên chỉ hướng tới việc cần làm gần nhất.
        const goals = g.fixed >= g.need ? [LIFT[3]] : g.machines.filter((_, i) => f.fix[i] < 1).map(m => MACHINES[m])
        const to = goals.sort((p, q) => Math.hypot(p.x - eye.x, p.y - eye.y) - Math.hypot(q.x - eye.x, q.y - eye.y))[0]
        if (to && Math.hypot(to.x - eye.x, to.y - eye.y) > 1.6) {
          cx.save(); cx.translate(sx(eye.x), sy(eye.y)); cx.rotate(Math.atan2(to.y - eye.y, to.x - eye.x)); cx.translate(S * (1.15 + 0.12 * Math.sin(t / 160)), 0)
          cx.beginPath(); cx.moveTo(S * 0.42, 0); cx.lineTo(-S * 0.12, -S * 0.32); cx.lineTo(0, 0); cx.lineTo(-S * 0.12, S * 0.32); cx.closePath()
          cx.fillStyle = g.fixed >= g.need ? '#5fd6b4' : '#ffc93c'; cx.fill(); cx.lineWidth = 3; cx.lineJoin = 'round'; cx.strokeStyle = INK; cx.stroke(); cx.restore()
        }
      }
      for (const [id, el] of dolls.current) {
        const e = ents.find(x => x.id === id)
        el.hidden = !e
        if (!e) continue
        el.style.transform = `translate(${sx(e.x)}px, ${sy(e.y)}px) scale(${Math.max(0.42, (S * 0.92) / 40)})`
        el.classList.toggle('dim', !e.seen); el.classList.toggle('under', e.hidden)
      }

      const M = mc.width / MW
      mx.clearRect(0, 0, mc.width, mc.height)
      mx.fillStyle = '#7d88c9'
      MAP.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') mx.fillRect(i * M, j * M, M + 0.5, M + 0.5) }))
      const dot = (p: Spot, r: number, color: string) => { mx.fillStyle = color; mx.beginPath(); mx.arc(p.x * M, p.y * M, r * M, 0, 7); mx.fill() }
      mx.fillStyle = '#e5383b'; mx.fillRect(JAIL[0].x * M, JAIL[0].y * M, 8 * M, 2 * M)
      mx.fillStyle = g.fixed >= g.need ? '#5fd6b4' : '#39427e'; mx.fillRect((LIFT[0].x - 0.5) * M, (LIFT[0].y - 0.5) * M, 4 * M, 2 * M)
      g.machines.forEach((m, i) => { if (f.fix[i] < 1) dot(MACHINES[m], 1, '#ffc93c') })
      for (const n of f.noise) dot(n, 1.6 + Math.sin(t / 90) * 0.5, '#fff')
      for (const e of ents) dot(e, e.id === v.me ? 1.2 : 0.9, e.boss ? '#ff6b6e' : e.id === v.me ? '#fff' : '#5fd6b4')

      if (t > nextHud) {
        nextHud = t + 120
        const s = input.current.stick
        setHud({ act: real && st !== 'jail' ? actionAt(g, f, { ...real, ...mine! }, serverNow()) : null, stun: Math.ceil(f.stun / 1000), jail: f.jail[v.me] ?? null, danger: f.danger, stick: s && { ...s } })
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf); watch.disconnect(); letGo()
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', letGo); document.removeEventListener('visibilitychange', letGo)
    }
  }, [])

  const stickDown = (e: PointerEvent) => {
    if (e.button || input.current.stick) return
    e.preventDefault()
    ;(document.activeElement as HTMLElement | null)?.blur()
    const r = box.current!.getBoundingClientRect()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    input.current.stick = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, dx: 0, dy: 0 }
  }
  const stickMove = (e: PointerEvent) => {
    const s = input.current.stick
    if (!s || s.id !== e.pointerId) return
    const r = box.current!.getBoundingClientRect()
    s.dx = e.clientX - r.left - s.x; s.dy = e.clientY - r.top - s.y
  }
  const stickUp = (e: PointerEvent) => { if (input.current.stick?.id === e.pointerId) { input.current.stick = null; input.current.at = 0; push() } }

  const boss = g.bosses.includes(v.me), playing = g.order.includes(v.me), early = !g.practice && serverNow() < g.startAt, st = g.status[v.me]
  const news = g.news && (() => { const [k, id] = g.news.text.split(':'); return NEWS[k]?.(v, id) })()
  const drills: [string, string][] = boss
    ? [['move', TOUCH ? 'Kéo tay trên bản đồ để đi' : 'Đi bằng WASD hoặc mũi tên'], ['Lôi người trốn ra', `Bấm ${KEY}: lôi người dưới gầm bàn ra`]]
    : [['move', TOUCH ? 'Kéo tay trên bản đồ để đi' : 'Đi bằng WASD hoặc mũi tên'], ['Chui xuống gầm bàn', `Đứng ở ghế cạnh bàn, bấm ${KEY} để trốn`], ['Giữ để sửa máy', `Theo mũi tên tới ô vàng, giữ ${KEY} để sửa`]]
  const knob = hud.stick && Math.min(1, 42 / Math.max(1, Math.hypot(hud.stick.dx, hud.stick.dy)))
  return (
    <div class="field-box" ref={box}>
      <div class="touch" onPointerDown={stickDown} onPointerMove={stickMove} onPointerUp={stickUp} onPointerCancel={stickUp} onContextMenu={e => e.preventDefault()}><canvas ref={canvas} aria-label="Bản đồ văn phòng" /></div>
      <div class="dolls" aria-hidden="true">{g.order.map(id => {
        const p = v.players.find(x => x.id === id)
        return p && <div key={id} hidden class={`doll ${g.bosses.includes(id) ? 'boss-doll' : ''} ${id === v.me ? 'me' : ''}`} ref={el => { if (el) dolls.current.set(id, el); else dolls.current.delete(id) }}><Avatar p={p} size={40} /><b>{g.bosses.includes(id) ? 'SẾP' : p.name.slice(0, 14)}</b></div>
      })}</div>
      <div class="peril" style={{ opacity: hud.danger }} />
      <canvas ref={mini} class="mini" width={200} height={125} aria-hidden="true" />
      {news && <p key={g.news!.n} class="news" role="status">{news}</p>}
      {(early || (boss && hud.stun > 2)) && playing && <div class="brief"><h3>{boss ? 'Bạn là SẾP' : 'Bạn là nhân viên'}</h3><p>{boss ? `Đi bắt nhân viên. Bạn được thả ra sau ${hud.stun} giây.` : `Sửa ${g.need} máy chấm công (ô vàng), rồi vào thang máy bấm đóng cửa.`}</p></div>}
      {g.practice && playing && <div class="drill">
        <h3>{boss ? 'Bạn là SẾP. Tập thử đi' : 'Bạn là nhân viên. Tập thử đi'}</h3>
        <ul>{drills.map(([k, text]) => <li key={k} class={tried.includes(k) ? 'ok' : ''}><i>{tried.includes(k) ? '✓' : ''}</i>{text}</li>)}</ul>
        <button class="btn small primary" disabled={g.ready.includes(v.me)} onClick={e => { e.currentTarget.blur(); send({ t: 'ready' }) }}>{g.ready.includes(v.me) ? `Chờ mọi người (${g.ready.length}/${g.humans})` : 'Biết rồi, vào ván luôn'}</button>
      </div>}
      {st === 'jail' && <p class="state">Bị nhốt! Còn {hud.jail} giây trước khi phải tăng ca</p>}
      {hud.stick && <div class="stick" style={{ left: hud.stick.x, top: hud.stick.y }}><i style={{ transform: `translate(${hud.stick.dx * knob!}px, ${hud.stick.dy * knob!}px)` }} /></div>}
      {hud.act && <button class="btn primary act" onPointerDown={e => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); use(true) }} onPointerUp={() => use(false)} onPointerCancel={() => use(false)} onContextMenu={e => e.preventDefault()}>{!TOUCH && <kbd>Space</kbd>}{hud.act}</button>}
    </div>
  )
}

export function HuntGame({ v, g }: { v: RoomView; g: HuntView }) {
  const over = g.phase === 'over', staff = g.order.filter(id => !g.bosses.includes(id)), safe = staff.filter(id => g.status[id] === 'safe')
  useEffect(() => { if (g.news) ping(g.news.text.startsWith('caught') ? 'bad' : 'chat') }, [g.news?.n])
  const boss = g.bosses.includes(v.me), st = g.status[v.me], open = g.fixed >= g.need, jailed = staff.filter(id => g.status[id] === 'jail')
  const steps = ['Tập thử', boss ? 'Bắt nhân viên' : `Sửa máy ${g.fixed}/${g.need}`, boss ? 'Chặn thang máy' : 'Vào thang máy', 'Hết ván']
  const next = g.practice ? 'Vào ván thật, mọi thứ tính lại từ đầu.' : st === 'jail' ? 'Hết giờ nhốt mà chưa ai cứu thì bạn bị loại.' : st === 'out' || st === 'safe' ? 'Hết người đang chạy thì kết thúc ván.' : open ? `Nửa số nhân viên thoát là ${boss ? 'sếp thua' : 'cả nhóm thắng'}.` : `${boss ? 'Họ sửa' : 'Sửa'} đủ ${g.need} máy thì thang máy mở.`
  const [title, sub] = g.practice ? [boss ? 'Tập đi lại, chưa bắt được ai' : 'Tập thử, chưa ai bắt bạn', 'Làm theo danh sách trên bản đồ.'] : boss
    ? open ? ['Thang máy đã mở, chặn họ lại!', undefined] : ['Đi tìm và chạm vào nhân viên', `Họ đã sửa ${g.fixed}/${g.need} máy. Đang nhốt ${jailed.length} người.`]
    : st === 'jail' ? ['Bạn bị nhốt, chờ đồng đội cứu', 'Nhắn trong khung chat để gọi họ.'] : st === 'out' ? ['Bạn phải tăng ca, xem đồng đội chạy', undefined] : st === 'safe' ? ['Bạn đã trốn về, chờ đồng đội', undefined] : !st ? ['Bạn đang xem ván này', undefined]
    : open ? [`Chạy vào thang máy, bấm ${KEY} đóng cửa`, undefined] : [`Tới ô vàng, giữ ${KEY} để sửa`, jailed.length ? `${nameOf(v, jailed[0]).slice(0, 30)} đang bị nhốt. Tới cửa đỏ phòng họp để cứu.` : 'Ô vàng có trên bản đồ nhỏ ở góc phải.']
  if (over) return (
    <div class="hunt">
      <Flow v={v} steps={steps} at={3} tone="end" title={g.winner === 'staff' ? 'Nhân viên trốn về thành công!' : 'Sếp thắng, cả phòng tăng ca!'} />
      <div class="letter card">
        <span class={`stamp ${g.winner === 'staff' ? '' : 'wrong'}`}>{g.winner === 'staff' ? 'Tan ca' : 'Tăng ca'}</span>
        <p>{safe.length}/{staff.length} nhân viên thoát. Cần ít nhất một nửa.</p>
        <ul class="hearts">{g.order.map(id => { const p = v.players.find(x => x.id === id), ok = g.status[id] === 'safe'; return <li key={id} class={ok || g.bosses.includes(id) ? '' : 'dead'}>{p && <Avatar p={p} size={36} />}<b class="pname">{nameOf(v, id)}</b><span>{g.bosses.includes(id) ? 'Sếp' : ok ? 'Đã về' : 'Tăng ca'}</span></li> })}</ul>
        <Again v={v} />
      </div>
    </div>
  )
  return (
    <div class="hunt">
      <Flow v={v} steps={steps} next={next} at={g.practice ? 0 : open ? 2 : 1} tone={boss || st === 'free' ? 'go' : 'wait'} title={title!} sub={sub} deadline={v.deadline} />
      <Field v={v} g={g} />
      <HostBar v={v}>{g.practice && <button class="btn small ghost" onClick={() => send({ t: 'skip' })}>Bỏ phần tập</button>}</HostBar>
    </div>
  )
}

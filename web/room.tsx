import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { PlayerView, RoomView } from '../shared/types.ts'
import { Avatar } from './avatar.tsx'
import { SketchGame } from './games/sketch.tsx'
import { SpyGame } from './games/spy.tsx'
import { ProfileEditor } from './home.tsx'
import { Lobby } from './lobby.tsx'
import { fail, leaveRoom, loadProfile, local, send, serverNow, store, useStore } from './net.ts'
import { setSound, soundOn } from './sound.ts'

export const nameOf = (v: RoomView, id: string) => v.players.find(p => p.id === id)?.name ?? 'Người đã rời'

export function useLeft(deadline: number | null) {
  const [, set] = useState(0)
  useEffect(() => { if (deadline === null) return; const t = setInterval(() => set(n => n + 1), 250); return () => clearInterval(t) }, [deadline])
  return deadline === null ? null : Math.max(0, Math.ceil((deadline - serverNow()) / 1000))
}
export function Timer({ deadline }: { deadline: number | null }) {
  const left = useLeft(deadline)
  return left === null ? null : <span class={`timer ${left <= 10 ? 'hot' : ''}`} aria-label={`Còn ${left} giây`}>{left}</span>
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  return (
    <div class="shade" onClick={e => e.target === e.currentTarget && onClose()}>
      <div class="card dialog" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>{children}
      </div>
    </div>
  )
}

function status(v: RoomView, p: PlayerView): { text: string; cls: string } | null {
  const g = v.game
  if (!p.online) return { text: 'Mất mạng', cls: 'off' }
  if (!g) return null
  if (!p.playing) return { text: 'Đang xem', cls: 'off' }
  if (g.kind === 'spy') {
    if (g.phase === 'over') return g.reveal!.spies.includes(p.id) ? { text: 'Gián điệp', cls: 'bad' } : null
    if (!g.alive.includes(p.id)) return { text: 'Bị sa thải', cls: 'bad' }
    if (g.turn === p.id) return { text: 'Đang tả', cls: 'now' }
    if (g.phase === 'vote' && g.voted.includes(p.id)) return { text: 'Đã bỏ phiếu', cls: 'ok' }
    if (g.ready.includes(p.id)) return { text: 'Sẵn sàng', cls: 'ok' }
  } else if (g.phase === 'work') return g.submitted.includes(p.id) ? { text: 'Xong', cls: 'ok' } : { text: 'Đang làm', cls: 'now' }
  return null
}

function Players({ v }: { v: RoomView }) {
  const [open, setOpen] = useState<string | null>(null)
  const [draft, setDraft] = useState(loadProfile)
  const p = v.players.find(x => x.id === open)
  const save = () => {
    if (!draft.name.trim()) return fail('Tên không được để trống.')
    const old = loadProfile()
    if (!send({ t: 'profile', name: draft.name, face: draft.face })) return
    if (old.avatar !== draft.avatar) send({ t: 'avatar', data: draft.avatar })
    local.set('profile', draft)
    setOpen(null)
  }
  return (
    <>
      <ul class="players">
        {v.players.map(x => {
          const s = status(v, x)
          return (
            <li key={x.id} class={`${x.online ? '' : 'gone'} ${s?.cls ?? ''}`}>
              <button data-p={x.id} onClick={() => { setDraft(loadProfile()); setOpen(x.id) }} title={x.name.slice(0, 300)}>
                <Avatar p={x} />
                <span class="pname">{x.name}</span>
                <span class="pstat">{s?.text ?? (x.bot ? 'Máy' : x.id === v.host ? 'Chủ phòng' : x.id === v.me ? 'Bạn' : '')}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {p && (p.id === v.me
        ? <Dialog title="Sửa hồ sơ" onClose={() => setOpen(null)}>
            <ProfileEditor value={draft} onChange={setDraft} />
            <div class="row end"><button class="btn ghost" onClick={() => setOpen(null)}>Hủy</button><button class="btn primary" onClick={save}>Lưu</button></div>
          </Dialog>
        : <Dialog title="Người chơi" onClose={() => setOpen(null)}>
            <div class="who"><Avatar p={p} size={120} /><p class="fullname">{p.name}</p></div>
            <div class="row end">
              {v.host === v.me && (p.bot || !p.online) && !p.playing && <button class="btn danger" onClick={() => { send({ t: 'kick', id: p.id }); setOpen(null) }}>{p.bot ? 'Xóa bot' : 'Mời ra khỏi phòng'}</button>}
              <button class="btn" onClick={() => setOpen(null)}>Đóng</button>
            </div>
          </Dialog>)}
    </>
  )
}

/** Bong bóng nổi cạnh avatar, tự né mép màn hình. */
function Bubbles() {
  const s = useStore()
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const place = () => {
      const done: { l: number; r: number; t: number; b: number }[] = []
      for (const el of box.current?.children ?? []) {
        const b = el as HTMLElement, at = document.querySelector(`[data-p="${b.dataset.id}"] .avatar`)?.getBoundingClientRect()
        b.hidden = !at
        if (!at) continue
        const mid = at.left + at.width / 2, w = b.offsetWidth, left = Math.max(8, Math.min(innerWidth - w - 8, mid - w / 2))
        b.style.left = `${left}px`
        let top = b.dataset.kind === 'chat' ? at.bottom + 8 : at.top - 6
        if (b.dataset.kind === 'chat') {
          // Nhiều người nói cùng lúc: xếp bong bóng xuống dưới thay vì đè lên nhau.
          b.classList.remove('pushed')
          const hit = () => done.find(d => left < d.r + 4 && left + w > d.l - 4 && top < d.b + 6 && top + b.offsetHeight > d.t - 6)
          for (let d = hit(), n = 0; d && n < 12; d = hit(), n++) { b.classList.add('pushed'); top = d.b + 7 }
          done.push({ l: left, r: left + w, t: top, b: top + b.offsetHeight })
        }
        b.style.top = `${top}px`
        b.style.setProperty('--tail', `${Math.max(14, Math.min(w - 14, mid - left))}px`)
      }
    }
    place()
    addEventListener('resize', place); addEventListener('scroll', place, true)
    return () => { removeEventListener('resize', place); removeEventListener('scroll', place, true) }
  })
  return <div ref={box} aria-hidden="true">{s.pops.map(p => <div key={p.key} class={`${p.kind === 'chat' ? 'bubble' : 'reaction'} ${p.ghost ? 'ghosted' : ''}`} data-id={p.id} data-kind={p.kind}>{p.kind === 'chat' && <b class="pname">{s.view && nameOf(s.view, p.id)}</b>}<span>{p.text}</span></div>)}</div>
}

function Chat({ v }: { v: RoomView }) {
  const s = useStore()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const g = v.game
  const fired = g?.kind === 'spy' && g.phase !== 'over' && g.order.includes(v.me) && !g.alive.includes(v.me)
  useEffect(() => { log.current?.scrollTo(0, 1e6) }, [s.chats.length, open])
  useEffect(() => { if (open && store.unread) store.unread = 0 })
  const submit = (e: Event) => {
    e.preventDefault()
    if (text.trim() && send({ t: 'chat', text })) setText('')
  }
  return (
    <aside class={`chat ${open ? 'open' : ''}`}>
      <div class="log" ref={log} role="log" aria-label="Tin nhắn">
        {!s.chats.length && <p class="hint">Chưa có tin nhắn. Gõ gì đó để bong bóng hiện lên cạnh avatar của bạn.</p>}
        {s.chats.map(m => <p key={m.n} class={`${m.id === v.me ? 'mine' : ''} ${m.ghost ? 'ghosted' : ''}`}><b>{m.name}</b><span>{m.text}</span></p>)}
      </div>
      <form onSubmit={submit}>
        <button type="button" class="btn small ghost toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Đóng' : s.unread ? `Xem (${Math.min(99, s.unread)})` : 'Xem'}</button>
        <input value={text} maxLength={500} aria-label="Tin nhắn" placeholder={fired ? 'Chỉ người bị sa thải đọc được' : 'Nhắn cả phòng'} onInput={e => setText(e.currentTarget.value)} enterkeyhint="send" />
        <button class="btn small primary">Gửi</button>
      </form>
    </aside>
  )
}

export function HostBar({ v, children }: { v: RoomView; children?: ComponentChildren }) {
  const [sure, setSure] = useState(false)
  if (v.host !== v.me) return null
  return (
    <div class="hostbar">
      {children}
      {sure
        ? <><span>Dừng ván cho cả phòng?</span><button class="btn small danger" onClick={() => send({ t: 'stop' })}>Dừng ván</button><button class="btn small ghost" onClick={() => setSure(false)}>Chơi tiếp</button></>
        : <button class="btn small ghost" onClick={() => setSure(true)}>Dừng ván</button>}
    </div>
  )
}

export function RoomScreen({ v }: { v: RoomView }) {
  const s = useStore()
  const [copied, setCopied] = useState(false)
  const [sound, setS] = useState(soundOn)
  const [leaving, setLeaving] = useState(false)
  const copy = async () => {
    const url = `${location.origin}${location.pathname}#${v.code}`
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { prompt('Chép link này gửi cho mọi người:', url) }
  }
  return (
    <div class={`room ${v.game?.kind ?? v.settings.game}-room`}>
      <header class="top">
        <button class="btn small code-btn" onClick={copy}>{copied ? 'Đã chép link' : <>Mời: <b>{v.code}</b></>}</button>
        <button class="btn small ghost" aria-pressed={sound} onClick={() => { setSound(!sound); setS(!sound) }}>{sound ? 'Tiếng: bật' : 'Tiếng: tắt'}</button>
        <button class="btn small ghost" onClick={() => setLeaving(true)}><span>Rời<i> phòng</i></span></button>
      </header>
      {s.status === 'lost' && <div class="offline" role="status">Mất kết nối. Đang vào lại phòng, chỗ của bạn vẫn còn.</div>}
      <Players v={v} />
      <main class="stage">
        {!v.game ? <Lobby v={v} /> : v.game.kind === 'spy' ? <SpyGame key={v.game.gameId} v={v} g={v.game} /> : <SketchGame key={v.game.gameId} v={v} g={v.game} />}
      </main>
      <Chat v={v} />
      <Bubbles />
      {leaving && (
        <Dialog title="Rời phòng?" onClose={() => setLeaving(false)}>
          <p>Bạn vào lại được bất cứ lúc nào bằng mã {v.code}. Đang giữa ván thì vai của bạn vẫn được giữ.</p>
          <div class="row end"><button class="btn ghost" onClick={() => setLeaving(false)}>Ở lại</button><button class="btn danger" onClick={leaveRoom}>Rời phòng</button></div>
        </Dialog>
      )}
    </div>
  )
}

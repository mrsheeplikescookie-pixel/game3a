import { useEffect, useState } from 'preact/hooks'
import type { BombView, RoomView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { send, serverNow, useStore } from '../net.ts'
import { Crew, Dots, nextUp } from '../crew.tsx'
import { Flow } from '../flow.tsx'
import { Again, HostBar, nameOf } from '../room.tsx'
import { ping } from '../sound.ts'

function Bomb({ g, deadline }: { g: BombView; deadline: number | null }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 100); return () => clearInterval(t) }, [])
  const left = deadline === null ? 0 : Math.max(0, (deadline - serverNow()) / 1000), part = Math.min(1, left / g.sec)
  const sec = Math.ceil(left)
  useEffect(() => { if (sec > 0 && sec <= 3) ping('tick') }, [sec])
  return (
    <div class={`bomb ${left < 2.5 ? 'hot' : ''}`} role="img" aria-label={`Bom có chữ ${g.chunk}, còn ${sec} giây`}>
      <svg viewBox="0 0 220 220">
        <path d="M138 52q14-34 44-26" fill="none" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray={`${part} 1`} />
        <circle cx={138 + 44 * part} cy={52 - 28 * Math.sin(part * 1.9)} r="9" fill="#ffc93c" stroke="#e5383b" stroke-width="5" class="spark" />
        <rect x="112" y="46" width="42" height="26" rx="6" transform="rotate(24 133 59)" fill="#39427e" stroke="#1d2452" stroke-width="4" />
        <circle cx="104" cy="130" r="78" fill="#1d2452" /><path d="M50 112q10-32 38-42" fill="none" stroke="#7d88c9" stroke-width="9" stroke-linecap="round" />
      </svg>
      <strong>{g.chunk}</strong><span class="fuse">{sec}</span>
    </div>
  )
}

export function BombGame({ v, g }: { v: RoomView; g: BombView }) {
  const s = useStore()
  const [text, setText] = useState('')
  const mine = g.turn === v.me, over = g.phase === 'over', holder = v.players.find(p => p.id === (over ? g.winner : g.turn))
  const short = (id: string) => nameOf(v, id).slice(0, 40), turnAt = g.alive.indexOf(g.turn ?? ''), meAt = g.alive.indexOf(v.me)
  const ahead = meAt < 0 ? -1 : (meAt - turnAt + g.alive.length) % g.alive.length
  useEffect(() => { setText('') }, [mine])
  useEffect(() => { if (g.last?.type === 'boom') ping('boom'); else if (g.last?.type === 'bad') ping('bad') }, [g.last?.n])
  const up = nextUp(v)
  const typing = mine ? text : s.typing?.id === g.turn ? s.typing.text : ''
  const change = (t: string) => { setText(t); if (s.status === 'online') send({ t: 'type', text: t }) }
  const submit = (e: Event) => { e.preventDefault(); if (text.trim() && send({ t: 'word', text })) setText('') }
  const last = g.last
  return (
    <div class={`bombgame ${mine && !over ? 'mine' : ''}`}>
      <Flow v={v} next={over || !up ? undefined : `Bom sang tay ${up === v.me ? 'bạn' : short(up)}.`} steps={['Chuyền bom', 'Người cuối cùng thắng']} at={over ? 1 : 0} note={over ? undefined : `Còn ${g.alive.length} người`} tone={over ? 'end' : mine ? 'go' : 'wait'}
        title={over ? `${holder ? short(holder.id) : 'Có người'} thắng!` : mine ? `Gõ ngay một từ có chữ ${g.chunk}` : `${short(g.turn!)} đang ôm bom`}
        sub={over ? undefined : mine ? 'Không kịp thì bom nổ, mất 1 tim.' : ahead < 0 ? 'Bạn đã hết tim, ngồi xem nhé.' : ahead === 1 ? 'Kế tiếp là bạn, chuẩn bị!' : `Còn ${ahead} lượt nữa tới bạn.`} />
      {!g.order.includes(v.me) && !over && <p class="notice">Ván đang chơi dở. Bạn xem trước, ván sau vào chơi nhé.</p>}
      {!over && <div key={last?.type === 'boom' ? last.n : 0} class={last?.type === 'boom' ? 'boomed' : ''}><Bomb g={g} deadline={v.deadline} /></div>}
      {over && holder && <div class="holder"><Avatar p={holder} size={120} /></div>}
      {!over && (mine
        ? <form class="answer" onSubmit={submit}>
            <label class="field">Từ của bạn<input value={text} maxLength={40} autoFocus autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="send" onInput={e => change(e.currentTarget.value)} /></label>
            <button class="btn primary" disabled={!text.trim()}>Đẩy bom</button>
          </form>
        : null)}
      {last && <p key={last.n} class={`verdict ${last.type}`} role="status">
        {last.type === 'boom' ? <><b class="pname">{nameOf(v, last.id)}</b> nổ bom, mất 1 tim</> : last.type === 'bad' ? <>Éc éc! {last.text}</> : <><b class="pname">{nameOf(v, last.id)}</b> đáp: {last.text}</>}
      </p>}
      <Crew v={v} seat={id => {
        const n = g.lives[id] ?? 0, now = g.turn === id && !over
        return { cls: !n ? 'out' : now ? 'now' : over ? 'done' : up === id ? 'next' : undefined, tag: n ? <span class="lives" aria-label={`${n} tim`}>{'♥'.repeat(n)}</span> : 'Hết tim', prop: now ? <i class="minibomb" /> : undefined, bubble: now ? typing || <Dots /> : undefined }
      }} />
      {over ? <><p>{g.used} từ đã được dùng trong ván này.</p><Again v={v} /></> : <HostBar v={v} />}
    </div>
  )
}

import type { ComponentChildren } from 'preact'
import type { RoomView } from '../shared/types.ts'
import { Avatar } from './avatar.tsx'
import { aimAt } from './play.tsx'

const SHIRTS = ['#2f5fe0', '#e5383b', '#12a37a', '#8a5cf0', '#ff8c42', '#e5387f', '#1f9ad6', '#c79300']

const JUNK = ['🌵', '☕', '🦆', '🍜', '🧋', '🎧', '🍩', '🐟']
/** Nhìn dấu cạnh đầu là biết: đang làm, đã xong, đã bị loại. */
const MARK = { now: '💦', next: '⏳', done: '✅', out: '👻' }

/** Thứ tự ngồi theo lượt chơi. Dãy bàn và danh sách người chơi cùng dùng để khớp nhau. */
export function seats(v: RoomView): string[] {
  const g = v.game
  if (!g) return v.players.map(p => p.id)
  const line = g.kind === 'spy' && g.phase !== 'over' ? [...g.alive, ...g.order.filter(id => !g.alive.includes(id))] : g.order
  return [...line, ...v.players.map(p => p.id).filter(id => !line.includes(id))]
}
/** Người kế tiếp trong game đi theo lượt, null nếu không có. */
export function nextUp(v: RoomView): string | null {
  const g = v.game
  if (g?.kind === 'spy' && g.phase === 'peek') return g.alive[0] ?? null
  if (g?.kind === 'spy' && g.phase === 'describe') return g.alive[g.alive.indexOf(g.turn ?? '') + 1] ?? null
  if (g?.kind === 'bomb' && g.phase === 'play') return g.alive[(g.alive.indexOf(g.turn ?? '') + 1) % g.alive.length]
  return null
}

export interface Seat { cls?: 'now' | 'next' | 'done' | 'out'; tag?: ComponentChildren; bubble?: ComponentChildren; prop?: ComponentChildren }

/** Cả phòng ngồi sau bàn làm việc. Mỗi game chỉ cần nói ai đang làm gì. */
export function Crew({ v, seat }: { v: RoomView; seat: (id: string) => Seat }) {
  const ids = seats(v).filter(id => v.game?.order.includes(id))
  return (
    <ul class={`crew ${ids.length > 6 ? 'big' : ''}`}>{ids.map((id, i) => {
      const p = v.players.find(x => x.id === id), s = seat(id)
      return (
        <li key={id} class={`${s.cls ?? ''} ${id === v.me ? 'me' : ''}`} style={{ '--shirt': SHIRTS[i % SHIRTS.length], '--i': i }}>
          {s.bubble && <span class="say">{s.bubble}</span>}
          <button class="worker" data-c={id} disabled={id === v.me || !p} aria-label={`Ném đồ vào ${p?.name.slice(0, 80) ?? ''}`} onClick={e => aimAt(id, e.currentTarget)}><i class="torso" />{p && <Avatar p={p} size={74} />}{s.cls && <span class="mark">{MARK[s.cls]}</span>}</button>
          <div class="desk"><span class="junk">{JUNK[i % JUNK.length]}</span><i class="laptop" />{s.prop && <span class="prop">{s.prop}</span>}</div>
          <b class="pname">{id === v.me ? 'Bạn' : p?.name ?? 'Đã rời'}</b>
          {s.tag && <small>{s.tag}</small>}
        </li>
      )
    })}<li class="cat" aria-hidden="true">🐈</li></ul>
  )
}
export const Dots = () => <span class="dots" aria-label="đang nghĩ"><i /><i /><i /></span>

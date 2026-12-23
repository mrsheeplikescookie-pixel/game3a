import type { ComponentChildren } from 'preact'
import type { GameKind } from '../shared/types.ts'

const INK = '#1d2452'
const S = { stroke: INK, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const
const Eye = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <g class="eye"><circle cx={x} cy={y} r={r} fill={INK} /><circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#fff" /></g>

export type Mood = 'go' | 'wait' | 'end'
/** Cốc cà phê dẫn chương trình. Nét mặt đổi theo việc người chơi phải làm. */
export function Mascot({ mood }: { mood: Mood }) {
  return (
    <svg viewBox="0 0 120 130" class={`mascot ${mood}`} aria-hidden="true">
      <g class="steam" fill="none" {...S} stroke="#fff" stroke-width="5"><path d="M44 26q-7-8 0-15" /><path d="M62 24q-7-9 0-18" /><path d="M80 26q-7-8 0-15" /></g>
      {mood === 'end' && <g class="hat"><path d="M62 0L44 32h36z" fill="#ff5d8f" {...S} /><circle cx="62" cy="2" r="6" fill="#ffc93c" {...S} /><path d="M52 20l20 6" {...S} stroke="#fff" /></g>}
      <path d="M94 58q24-3 21 18t-27 18" fill="none" {...S} stroke-width="9" /><path d="M94 58q24-3 21 18t-27 18" fill="none" {...S} stroke="#fff" stroke-width="3" />
      <path d="M22 34h78l-7 74q-1 12-14 12H43q-13 0-14-12z" fill="#fff" {...S} /><ellipse cx="61" cy="35" rx="39" ry="9" fill="#8a4b2a" {...S} />
      <path d="M26 82h70l-2.500 26q-1 12-14 12H43q-13 0-14-12z" fill="#e5383b" /><path d="M22 34h78l-7 74q-1 12-14 12H43q-13 0-14-12z" fill="none" {...S} />
      {mood === 'wait' ? <><path d="M40 62q6 6 12 0M70 62q6 6 12 0" fill="none" {...S} /><ellipse cx="61" cy="75" rx="5" ry="4" fill={INK} /><text class="zzz" x="96" y="26" font-size="22" font-weight="800" font-family="'Baloo 2'" fill={INK}>z</text></>
        : <><Eye x={46} y={60} r={6.500} /><Eye x={76} y={60} r={6.500} /><path d="M48 70q13 18 26 0z" fill={INK} {...S} /><path d="M55 77q6-4 12 0" fill="none" {...S} stroke="#ff8fa3" /></>}
      <circle cx="37" cy="72" r="5" fill="#ffb3c1" /><circle cx="85" cy="72" r="5" fill="#ffb3c1" />
      {mood === 'go' && <path class="arm" d="M24 82Q6 78 8 58" fill="none" {...S} stroke-width="6" />}
    </svg>
  )
}

const ICONS: Record<GameKind, ComponentChildren> = {
  spy: <><path d="M12 92q4-28 38-28t38 28z" fill="#39427e" {...S} /><path d="M40 66l10 14 10-14z" fill="#fff" {...S} /><circle cx="50" cy="46" r="24" fill="#f7cfa8" {...S} /><path d="M12 36h76" {...S} stroke-width="8" /><path d="M28 34q2-26 22-24 20-2 22 24z" fill="#6b4a35" {...S} /><path d="M28 28h44" {...S} stroke="#e5383b" stroke-width="6" /><circle cx="40" cy="48" r="9" fill="#bfe3ff" {...S} /><circle cx="61" cy="48" r="9" fill="#bfe3ff" {...S} /><path d="M49 48h3M43 62q7 4 14 0" fill="none" {...S} /></>,
  sketch: <><rect x="8" y="18" width="70" height="66" rx="6" fill="#fff" {...S} /><circle cx="34" cy="44" r="12" fill="#ffd23f" {...S} /><path d="M16 74q12-18 24-6t30-8" fill="none" {...S} stroke="#e5383b" stroke-width="6" /><g class="wiggle"><path d="M56 70l6-20 24-30 14 11-24 30z" fill="#5fd6b4" {...S} /><path d="M56 70l6-20 14 11z" fill="#f7cfa8" {...S} /></g></>,
  rank: <><g transform="rotate(-12 26 60)"><rect x="8" y="36" width="34" height="48" rx="6" fill="#5fd6b4" {...S} /><text x="25" y="68" text-anchor="middle" font-size="22" font-weight="800" font-family="'Baloo 2'" fill={INK}>7</text></g><rect x="33" y="22" width="36" height="52" rx="6" fill="#ffc93c" {...S} /><text x="51" y="56" text-anchor="middle" font-size="24" font-weight="800" font-family="'Baloo 2'" fill={INK}>50</text><g transform="rotate(12 78 50)"><rect x="60" y="14" width="36" height="52" rx="6" fill="#ff7a90" {...S} /><text x="78" y="48" text-anchor="middle" font-size="24" font-weight="800" font-family="'Baloo 2'" fill={INK}>99</text></g><path d="M12 92h74m-10-8l10 8-10 8" fill="none" {...S} /></>,
  bomb: <><path d="M62 28q8-20 24-12" fill="none" {...S} stroke="#8a5a2b" stroke-width="6" /><circle class="spark" cx="87" cy="16" r="8" fill="#ffc93c" stroke="#e5383b" stroke-width="4" /><circle cx="46" cy="60" r="36" fill="#2b336b" {...S} /><rect x="52" y="20" width="20" height="14" rx="3" transform="rotate(24 62 27)" fill="#39427e" {...S} /><circle cx="35" cy="56" r="7" fill="#fff" /><circle cx="58" cy="56" r="7" fill="#fff" /><circle cx="37" cy="57" r="3.500" fill={INK} /><circle cx="56" cy="57" r="3.500" fill={INK} /><path d="M28 45l12 4M65 45l-12 4M36 76q10-9 21 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" /></>,
  slack: <><rect x="8" y="16" width="84" height="56" rx="7" fill="#fff" {...S} /><path d="M10 30h80" {...S} /><rect x="14" y="36" width="34" height="30" fill="#2fae74" /><path d="M14 46h34M14 56h34M26 36v30" stroke="#fff" stroke-width="3" /><rect x="50" y="33" width="38" height="36" fill="#e5387f" /><path d="M63 42l14 9-14 9z" fill="#fff" /><path d="M40 73l-4 16h28l-4-16" fill="#b4c0f5" {...S} /><path d="M24 91h52" {...S} stroke-width="6" /></>,
  hunt: <><path d="M10 94q4-30 40-30t40 30z" fill={INK} {...S} /><path d="M42 68h16l-3 26H45z" fill="#fff" /><path d="M47 70h7l4 22-7 5-7-5z" fill="#e5383b" {...S} stroke-width="3" /><circle cx="50" cy="42" r="27" fill="#ff9d7a" {...S} /><path d="M23 40q0-30 27-30t27 30q-8-13-27-13T23 40z" fill="#4a4f66" {...S} /><path d="M32 38l13 6M68 38l-13 6" {...S} stroke-width="5" /><circle cx="40" cy="48" r="4" fill={INK} /><circle cx="60" cy="48" r="4" fill={INK} /><path d="M38 60h24v-3q-12-6-24 0z" fill="#fff" {...S} stroke-width="3" /></>,
}
export const GameIcon = ({ kind }: { kind: GameKind }) => <svg viewBox="0 0 104 104" class="gicon" aria-hidden="true">{ICONS[kind]}</svg>

const PIECES = Array.from({ length: 46 }, (_, i) => ({ left: `${(i * 37) % 100}%`, background: ['#ff5d8f', '#ffc93c', '#5fd6b4', '#2f5fe0', '#fff', '#8a5cf0'][i % 6], animationDelay: `${(i % 9) * 0.13}s`, animationDuration: `${2.2 + (i % 5) * 0.4}s` }))
export const Confetti = () => <div class="confetti" aria-hidden="true">{PIECES.map((s, i) => <i key={i} style={s} />)}</div>

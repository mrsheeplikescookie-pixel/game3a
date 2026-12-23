import type { BombEvent, BombView } from '../shared/types.ts'
import type { BaseState, GameCtx, GameModule } from './module.ts'
import { SYLLABLES } from './syllables.ts'
import { clip, GameError, shuffle, stripMarks, type Rng } from './util.ts'
import { PAIRS } from './words.ts'

export interface BombState extends BaseState {
  kind: 'bomb'
  phase: 'play' | 'over'
  alive: string[]
  lives: Record<string, number>
  turn: number
  chunk: string
  sec: number
  passes: number
  used: string[]
  last: BombEvent | null
  winner: string | null
}

/** Chữ cái không xét dấu: "AN" khớp cả "bàn" lẫn "cân". */
export const CHUNKS = ['TR', 'NG', 'CH', 'TH', 'NH', 'PH', 'KH', 'GI', 'QU', 'AN', 'ON', 'AI', 'AO', 'OI', 'UA', 'IE', 'UO', 'EN', 'IN', 'UN', 'AM', 'OM', 'AC', 'OC', 'AT', 'OT', 'UT', 'ET', 'LA', 'MA', 'BA', 'CA', 'HO', 'CO', 'TA', 'DO', 'BO', 'ME', 'LO', 'SA', 'VE', 'XA', 'HA', 'TI', 'DA', 'RA', 'VA', 'MO', 'SO', 'TO']
const MIN_SEC = 4

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}]+/gu, ' ').trim()
/** Kiểu bỏ dấu cũ và mới (hoà/hòa, thuý/thúy) đều được tính là đúng. */
const TONES: [string, string][] = [['oà', 'òa'], ['oá', 'óa'], ['oả', 'ỏa'], ['oã', 'õa'], ['oạ', 'ọa'], ['oè', 'òe'], ['oé', 'óe'], ['oẻ', 'ỏe'], ['oẽ', 'õe'], ['oẹ', 'ọe'], ['uỳ', 'ùy'], ['uý', 'úy'], ['uỷ', 'ủy'], ['uỹ', 'ũy'], ['uỵ', 'ụy']]
const canon = (s: string) => TONES.reduce((x, [a, b]) => x.replaceAll(a, b), s)
const REAL = new Set([...SYLLABLES].map(canon))
const spelled = (syllable: string) => REAL.has(canon(syllable))
const bare = (s: string) => stripMarks(s)

/** null nếu hợp lệ, ngược lại là lý do. */
export function rejectWord(text: string, chunk: string, used: readonly string[]): string | null {
  const w = norm(text), parts = w.split(' ')
  if (!w) return 'Chưa gõ gì'
  if (!bare(w).includes(chunk.toLowerCase())) return `Không có ${chunk}`
  if (parts.length > 4) return 'Tối đa 4 tiếng'
  if (!parts.every(spelled)) return 'Sai chính tả'
  if (new Set(parts).size === 1 && parts.length > 1) return 'Lặp một tiếng'
  return used.includes(canon(w)) ? 'Từ đã dùng' : null
}

const WORDBOOK = [...new Set(PAIRS.flat().map(norm).filter(w => w.split(' ').length <= 4 && w.split(' ').every(spelled)))]
const SINGLES = [...SYLLABLES]

function botWord(g: BombState, rng: Rng): string | null {
  const fit = (l: string[]) => l.filter(w => rejectWord(w, g.chunk, g.used) === null)
  const nice = fit(WORDBOOK), list = nice.length ? nice : fit(SINGLES)
  return list.length ? list[Math.floor(rng() * list.length)] : null
}

function note(g: BombState, id: string, type: BombEvent['type'], text: string) { g.last = { n: (g.last?.n ?? 0) + 1, id, type, text } }

function pass(g: BombState, c: GameCtx, from: number) {
  g.turn = from % g.alive.length
  g.passes++
  // Mỗi vòng quanh bàn nhanh thêm nửa giây.
  g.sec = Math.max(MIN_SEC, c.settings.bombSec - Math.floor(g.passes / g.order.length) * 0.5)
  let next = g.chunk
  while (next === g.chunk) next = CHUNKS[Math.floor(c.rng() * CHUNKS.length)]
  g.chunk = next
  g.deadline = c.now + g.sec * 1000
}

export const bomb: GameModule<BombState> = {
  start(gameId, ids, c) {
    const order = shuffle(ids, c.rng)
    return {
      kind: 'bomb', gameId, phase: 'play', order, alive: [...order], lives: Object.fromEntries(ids.map(id => [id, c.settings.bombLives])),
      turn: 0, chunk: CHUNKS[Math.floor(c.rng() * 9)], sec: c.settings.bombSec, passes: 0, used: [], last: null, winner: null,
      deadline: c.now + (c.settings.bombSec + 3) * 1000,
    }
  },
  act(g, id, m, c) {
    if (g.phase !== 'play') return
    const mine = g.alive[g.turn] === id
    if (m.t === 'type' && mine) return c.toAll({ t: 'type', id, text: clip(m.text, 40) })
    if (m.t !== 'word') return
    if (!mine) throw new GameError('Bom chưa tới tay bạn.')
    const text = clip(m.text, 40), why = rejectWord(text, g.chunk, g.used)
    if (why) return note(g, id, 'bad', `${text || '...'}: ${why}`)
    g.used.push(canon(norm(text)))
    note(g, id, 'ok', text)
    pass(g, c, g.turn + 1)
  },
  settle(g, c) {
    if (g.phase !== 'play' || c.now < g.deadline!) return
    const id = g.alive[g.turn]
    g.lives[id]--
    note(g, id, 'boom', g.chunk)
    // Người rớt mạng hẳn thì loại luôn, đỡ bắt cả phòng chờ bom nổ ba lần.
    const out = g.lives[id] <= 0 || c.absent(id)
    if (out) { g.lives[id] = 0; g.alive.splice(g.turn, 1) }
    if (g.alive.length === 1) {
      g.phase = 'over'; g.winner = g.alive[0]; g.deadline = null
      return
    }
    pass(g, c, out ? g.turn : g.turn + 1)
    g.deadline! += 1500
  },
  duty: (g, id) => (g.phase === 'play' && g.alive[g.turn] === id ? { key: `${g.gameId}b${g.passes}`, min: 1500, max: 5200 } : null),
  bot(g, id, c) {
    // Càng gấp bot càng hay quýnh.
    const word = c.rng() < 0.12 + (7 - Math.min(7, g.sec)) * 0.05 ? null : botWord(g, c.rng)
    if (word) return bomb.act(g, id, { t: 'word', text: word }, c)
    note(g, id, 'bad', 'ờ ờ: Quýnh quá')
  },
  view: (g): BombView => ({
    kind: 'bomb', gameId: g.gameId, phase: g.phase, order: g.order, alive: g.alive, lives: g.lives, turn: g.phase === 'play' ? g.alive[g.turn] : null,
    chunk: g.chunk, sec: g.sec, last: g.last, used: g.used.length, winner: g.winner,
  }),
}

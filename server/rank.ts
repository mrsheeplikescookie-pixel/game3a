import type { RankView, Topic } from '../shared/types.ts'
import type { BaseState, GameCtx, GameModule } from './module.ts'
import { TOPICS } from './topics.ts'
import { clip, GameError, shuffle } from './util.ts'

export interface RankState extends BaseState {
  kind: 'rank'
  phase: 'write' | 'sort' | 'over'
  topic: Topic
  topicIndex: number
  nums: Record<string, number>
  texts: Record<string, string>
  cards: string[]
  ready: string[]
  need: number
  won: boolean | null
}

function pickTopic(c: GameCtx, not = -1): { topic: Topic; topicIndex: number } {
  const own = clip(c.settings.rankTopic, 200)
  if (own && not === -1) return { topic: { ask: own, low: 'ít nhất', high: 'nhiều nhất' }, topicIndex: -1 }
  let i = Math.floor(c.rng() * TOPICS.length)
  if (i === not) i = (i + 1) % TOPICS.length
  const { ask, low, high } = TOPICS[i]
  return { topic: { ask, low, high }, topicIndex: i }
}

function toSort(g: RankState, c: GameCtx) {
  g.cards = shuffle(g.order.filter(id => g.texts[id]), c.rng)
  g.ready = []
  if (g.cards.length < 2) return finish(g)
  g.phase = 'sort'
  g.deadline = c.now + c.settings.rankSortSec * 1000
}

function finish(g: RankState) {
  g.phase = 'over'
  g.deadline = null
  g.won = g.cards.length < 2 ? null : g.cards.every((id, i) => i === 0 || g.nums[g.cards[i - 1]] < g.nums[id])
}

/** Quá nửa số người thật còn mạng đồng ý thì chốt. */
function voters(g: RankState, c: GameCtx) { return g.order.filter(id => !c.isBot(id) && !c.absent(id)) }

export const rank: GameModule<RankState> = {
  start(gameId, ids, c) {
    const all = shuffle(Array.from({ length: 100 }, (_, i) => i + 1), c.rng)
    return {
      kind: 'rank', gameId, phase: 'write', order: shuffle(ids, c.rng), ...pickTopic(c),
      nums: Object.fromEntries(ids.map((id, i) => [id, all[i]])), texts: {}, cards: [], ready: [], need: 1, won: null,
      deadline: c.now + c.settings.rankWriteSec * 1000,
    }
  },
  act(g, id, m, c) {
    if (!g.order.includes(id)) return
    if (m.t === 'clue' && g.phase === 'write') {
      const text = clip(m.text, 200)
      if (!text) throw new GameError('Bạn chưa gõ ví dụ.')
      if (new RegExp(`(^|\\D)${g.nums[id]}(\\D|$)`).test(text)) throw new GameError('Không được ghi con số của bạn ra.')
      g.texts[id] = text
    } else if (m.t === 'reroll' && g.phase === 'write') {
      if (Object.keys(g.texts).some(x => !c.isBot(x))) throw new GameError('Đã có người viết, không đổi đề được nữa.')
      Object.assign(g, pickTopic(c, g.topicIndex), { texts: {}, deadline: c.now + c.settings.rankWriteSec * 1000 })
    } else if (m.t === 'place' && g.phase === 'sort' && g.cards.includes(m.id)) {
      const rest = g.cards.filter(x => x !== m.id)
      const to = Math.max(0, Math.min(rest.length, Math.round(Number(m.to) || 0)))
      const next = [...rest.slice(0, to), m.id, ...rest.slice(to)]
      // Đổi thứ tự thì mọi người phải chốt lại.
      if (next.join() !== g.cards.join()) { g.cards = next; g.ready = [] }
    } else if (m.t === 'ready' && g.phase === 'sort') {
      g.ready = g.ready.includes(id) ? g.ready.filter(x => x !== id) : [...g.ready, id]
    }
  },
  settle(g, c) {
    if (g.phase === 'over') return
    const v = voters(g, c)
    g.need = Math.floor(v.length / 2) + 1
    if (g.phase === 'write') {
      if (c.now >= g.deadline! || (v.length > 0 && g.order.every(id => g.texts[id] || c.absent(id)))) toSort(g, c)
    } else if (c.now >= g.deadline! || (v.length > 0 && v.filter(id => g.ready.includes(id)).length >= g.need)) finish(g)
  },
  skip(g, c) { if (g.phase === 'write') toSort(g, c); else if (g.phase === 'sort') finish(g) },
  duty: (g, id) => (g.phase === 'write' && g.order.includes(id) && !g.texts[id] ? { key: `${g.gameId}w${g.topicIndex}`, min: 4000, max: 14000 } : null),
  bot(g, id, c) {
    const say = TOPICS[g.topicIndex]?.say
    if (!say) { g.texts[id] = ['Gần như chưa thấm gì', 'Nhẹ hều, cho qua được', 'Tàm tạm, hơn chút xíu là căng', 'Khá là dữ rồi đó', 'Hết thuốc chữa, đỉnh điểm luôn'][Math.min(4, Math.floor(g.nums[id] / 20.1))]; return }
    // Hai bot trùng mức thì lấy câu của mức kề bên cho khỏi lặp.
    const at = Math.min(say.length - 1, Math.floor((g.nums[id] - 1) / (100 / say.length))), used = Object.values(g.texts)
    g.texts[id] = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map(d => at + d).map(i => say[i]).find(s => s && !used.includes(s)) ?? say[at]
  },
  view(g, id): RankView {
    const over = g.phase === 'over'
    return {
      kind: 'rank', gameId: g.gameId, phase: g.phase, order: g.order, topic: g.topic, number: g.nums[id] ?? null, written: Object.keys(g.texts),
      cards: g.cards.map(x => ({ id: x, text: g.texts[x], num: over ? g.nums[x] : null })), ready: g.ready, need: g.need, won: g.won,
    }
  },
}

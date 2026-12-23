import type { Clue, Settings, SpyPhase, SpyView } from '../shared/types.ts'
import { GameError, leaksWord, sameWord, shuffle, type Rng } from './util.ts'

export interface SpyState {
  kind: 'spy'
  gameId: string
  phase: SpyPhase
  mode: 'near' | 'blank'
  order: string[]
  alive: string[]
  spies: string[]
  civWord: string
  spyWord: string | null
  round: number
  turn: number
  clues: Clue[]
  ready: string[]
  votes: Record<string, string>
  fired: { id: string; spy: boolean }[]
  result: { out: string | null; votes: Record<string, string> } | null
  guess: string | null
  winner: 'civ' | 'spy' | null
  deadline: number | null
  sec: { describe: number; discuss: number; vote: number }
}

/** `absent` trả true khi người đó đã mất mạng đủ lâu. */
export interface Ctx { now: number; absent: (id: string) => boolean }

export const SKIP = 'skip'

export function startSpy(
  gameId: string, ids: string[], s: Settings, pair: readonly [string, string], now: number, rng: Rng,
): SpyState {
  const order = shuffle(ids, rng)
  const count = ids.length >= 7 ? s.spies : 1
  const [civWord, spyWord] = rng() < 0.5 ? pair : [pair[1], pair[0]]
  return {
    kind: 'spy', gameId, phase: 'peek', mode: s.spyMode, order, alive: [...order],
    spies: shuffle(ids, rng).slice(0, count), civWord, spyWord: s.spyMode === 'near' ? spyWord : null,
    round: 1, turn: 0, clues: [], ready: [], votes: {}, fired: [], result: null, guess: null, winner: null,
    deadline: now + 20_000, sec: { describe: s.describeSec, discuss: s.discussSec, vote: s.voteSec },
  }
}

const wordOf = (g: SpyState, id: string) => (g.spies.includes(id) ? g.spyWord : g.civWord)
const turnId = (g: SpyState) => g.alive[g.turn] ?? null

function enter(g: SpyState, phase: SpyPhase, now: number, sec: number | null) {
  g.phase = phase
  g.ready = []
  g.deadline = sec === null ? null : now + sec * 1000
}

function finish(g: SpyState, winner: 'civ' | 'spy', now: number) {
  g.winner = winner
  enter(g, 'over', now, null)
}

function checkWin(g: SpyState): 'civ' | 'spy' | null {
  const spies = g.alive.filter(id => g.spies.includes(id)).length
  if (spies === 0) return 'civ'
  return spies >= g.alive.length - spies ? 'spy' : null
}

function countVotes(g: SpyState, now: number) {
  const tally = new Map<string, number>()
  for (const target of Object.values(g.votes)) tally.set(target, (tally.get(target) ?? 0) + 1)
  const max = Math.max(0, ...tally.values())
  const top = [...tally].filter(([, n]) => n === max).map(([id]) => id)
  const out = top.length === 1 && top[0] !== SKIP ? top[0] : null
  g.result = { out, votes: { ...g.votes } }
  if (out) {
    g.alive = g.alive.filter(id => id !== out)
    g.fired.push({ id: out, spy: g.spies.includes(out) })
  }
  enter(g, 'result', now, 9)
}

/** Kết thúc giai đoạn hiện tại và sang giai đoạn kế. */
export function advanceSpy(g: SpyState, now: number) {
  switch (g.phase) {
    case 'peek':
      return enter(g, 'describe', now, g.sec.describe)
    case 'describe':
      g.clues.push({ round: g.round, id: turnId(g)!, text: null })
      return nextTurn(g, now)
    case 'discuss':
      g.votes = {}
      return enter(g, 'vote', now, g.sec.vote)
    case 'vote':
      return countVotes(g, now)
    case 'result': {
      const last = g.result?.out ? g.fired.at(-1) : null
      if (last?.spy && g.mode === 'blank' && g.guess === null) return enter(g, 'guess', now, 40)
      return afterResult(g, now)
    }
    case 'guess':
      g.guess = null
      return afterResult(g, now)
  }
}

function afterResult(g: SpyState, now: number) {
  const winner = checkWin(g)
  if (winner) return finish(g, winner, now)
  g.round++
  g.turn = 0
  g.guess = null
  // Đổi người mở đầu mỗi vòng cho công bằng.
  g.alive = [...g.alive.slice(1), g.alive[0]]
  enter(g, 'describe', now, g.sec.describe)
}

function nextTurn(g: SpyState, now: number) {
  g.turn++
  if (g.turn >= g.alive.length) return enter(g, 'discuss', now, g.sec.discuss)
  enter(g, 'describe', now, g.sec.describe)
}

export function spyAction(g: SpyState, id: string, m: { t: string; text?: string; id?: string }, ctx: Ctx) {
  const alive = g.alive.includes(id)
  if (m.t === 'ready' && alive && (g.phase === 'peek' || g.phase === 'discuss')) {
    if (!g.ready.includes(id)) g.ready.push(id)
  } else if (m.t === 'clue' && g.phase === 'describe') {
    if (turnId(g) !== id) throw new GameError('Chưa tới lượt bạn.')
    const text = m.text ?? ''
    if (!text) throw new GameError('Bạn chưa gõ câu mô tả.')
    const word = wordOf(g, id)
    if (word && leaksWord(text, word)) throw new GameError('Câu mô tả không được chứa từ khóa.')
    g.clues.push({ round: g.round, id, text })
    nextTurn(g, ctx.now)
  } else if (m.t === 'vote' && g.phase === 'vote' && alive) {
    if (m.id === id) throw new GameError('Không thể tự sa thải mình.')
    if (m.id !== SKIP && !g.alive.includes(m.id!)) return
    g.votes[id] = m.id!
  } else if (m.t === 'guess' && g.phase === 'guess' && g.fired.at(-1)?.id === id) {
    if (!m.text) throw new GameError('Bạn chưa gõ từ muốn đoán.')
    g.guess = m.text
    if (sameWord(m.text, g.civWord)) return finish(g, 'spy', ctx.now)
    const winner = checkWin(g)
    if (winner) return finish(g, winner, ctx.now)
    afterResult(g, ctx.now)
  }
  settleSpy(g, ctx)
}

/** Đi tiếp khi mọi người còn mạng đã xong, không bắt cả phòng chờ người vắng. */
export function settleSpy(g: SpyState, ctx: Ctx) {
  const waiting = g.alive.filter(id => !ctx.absent(id))
  if (g.deadline !== null && ctx.now >= g.deadline) return advanceSpy(g, ctx.now)
  if (waiting.length === 0) return
  if ((g.phase === 'peek' || g.phase === 'discuss') && waiting.every(id => g.ready.includes(id))) advanceSpy(g, ctx.now)
  else if (g.phase === 'vote' && waiting.every(id => g.votes[id])) advanceSpy(g, ctx.now)
  else if (g.phase === 'describe' && ctx.absent(turnId(g)!)) advanceSpy(g, ctx.now)
}

export function viewSpy(g: SpyState, id: string): SpyView {
  const inGame = g.order.includes(id)
  return {
    kind: 'spy', gameId: g.gameId, phase: g.phase, mode: g.mode, spyCount: g.spies.length, round: g.round,
    order: g.order, alive: g.alive, turn: g.phase === 'describe' ? turnId(g) : null, clues: g.clues,
    word: inGame ? wordOf(g, id) : null, ready: g.ready, voted: Object.keys(g.votes), myVote: g.votes[id] ?? null,
    fired: g.fired, result: g.phase === 'result' || g.phase === 'guess' ? g.result : null, guess: g.guess,
    reveal: g.phase === 'over'
      ? { winner: g.winner!, spies: g.spies, civWord: g.civWord, spyWord: g.spyWord }
      : null,
  }
}

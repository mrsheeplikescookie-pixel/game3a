import type { SlackSeat, SlackView } from '../shared/types.ts'
import type { BaseState, GameCtx, GameModule } from './module.ts'
import { GameError } from './util.ts'

export interface SlackState extends BaseState {
  kind: 'slack'
  phase: 'play' | 'over'
  boss: 'away' | 'walk' | 'look'
  bossUntil: number
  /** Thời điểm bắt đầu tính là bị thấy, sau khi trừ hao độ trễ mạng. */
  checkAt: number
  seq: number
  seats: SlackSeat[]
  cougher: string | null
  startAt: number
  ranking: string[]
}

/** Phần trăm mỗi giây khi giữ phím: khoảng 30 giây lướt liền là đầy. */
const RATE = 3.4
const COUGH_MS = 15_000
const FREEZE_MS = 3000
const REACT_MS = 380

const scoreAt = (s: SlackSeat, now: number) => Math.min(100, s.base + (s.since === null ? 0 : (Math.max(0, now - s.since) / 1000) * RATE))
function settleSeat(s: SlackSeat, now: number) { s.base = scoreAt(s, now); if (s.since !== null) s.since = now }

function setBoss(g: SlackState, boss: SlackState['boss'], now: number, ms: number) {
  g.boss = boss
  g.bossUntil = now + ms
  g.seq++
  if (boss === 'look') g.checkAt = now + REACT_MS
  if (boss === 'away') g.cougher = null
}
function caught(s: SlackSeat, now: number) {
  settleSeat(s, now)
  s.base *= 0.7
  s.since = null
  s.frozenUntil = now + FREEZE_MS
  s.caught++
}
function finish(g: SlackState, now: number) {
  for (const s of g.seats) { settleSeat(s, now); s.since = null }
  g.phase = 'over'
  g.deadline = null
  g.ranking = [...g.seats].sort((a, b) => b.base - a.base).map(s => s.id)
}

export const slack: GameModule<SlackState> = {
  start(gameId, ids, c) {
    const startAt = c.now + 4000
    return {
      kind: 'slack', gameId, phase: 'play', order: ids, boss: 'away', bossUntil: startAt + 3000 + c.rng() * 4000, checkAt: 0, seq: 0, cougher: null, startAt, ranking: [],
      seats: ids.map(id => ({ id, base: 0, since: null, frozenUntil: 0, coughAt: startAt, caught: 0 })), deadline: startAt + c.settings.slackSec * 1000,
    }
  },
  act(g, id, m, c) {
    const s = g.seats.find(x => x.id === id)
    if (!s || g.phase !== 'play' || c.now < g.startAt) return
    if (m.t === 'hold') {
      settleSeat(s, c.now)
      if (!m.on) s.since = null
      else if (c.now >= s.frozenUntil) {
        s.since ??= c.now
        if (g.boss === 'look' && c.now >= g.checkAt) caught(s, c.now)
      }
    } else if (m.t === 'cough') {
      if (c.now < s.coughAt) throw new GameError('Cổ họng chưa hồi, chờ chút nữa.')
      if (g.boss === 'look') throw new GameError('Sếp đang nhìn rồi.')
      s.coughAt = c.now + COUGH_MS
      g.cougher = id
      setBoss(g, 'walk', c.now, 650)
    }
  },
  settle(g, c) {
    if (g.phase !== 'play') return
    for (const s of g.seats) if (s.since !== null && c.absent(s.id)) { settleSeat(s, c.now); s.since = null }
    if (g.boss === 'look' && c.now >= g.checkAt) for (const s of g.seats) if (s.since !== null) caught(s, c.now)
    if (c.now >= g.deadline! || g.seats.some(s => scoreAt(s, c.now) >= 99.99)) return finish(g, c.now)
    if (c.now < g.bossUntil) return
    if (g.boss === 'away') setBoss(g, 'walk', c.now, 800 + c.rng() * 1100)
    // Một phần tư số lần sếp chỉ đi ngang, trừ khi có người ho gọi.
    else if (g.boss === 'walk' && (g.cougher || c.rng() > 0.25)) setBoss(g, 'look', c.now, 1700 + c.rng() * 1300)
    else setBoss(g, 'away', c.now, 2500 + c.rng() * 5000)
  },
  wake(g, now) {
    if (g.phase !== 'play') return null
    const t = [g.bossUntil]
    if (g.boss === 'look' && g.checkAt > now) t.push(g.checkAt)
    for (const s of g.seats) {
      if (s.since !== null) t.push(s.since + ((100 - s.base) / RATE) * 1000)
      if (s.frozenUntil > now) t.push(s.frozenUntil)
    }
    if (g.startAt > now) t.push(g.startAt)
    return Math.min(...t)
  },
  duty(g, id) {
    const s = g.seats.find(x => x.id === id)
    if (!s || g.phase !== 'play') return null
    const key = `${g.gameId}s${g.seq}.${s.since !== null}.${s.caught}`
    if (g.boss === 'away' && s.since === null) return { key, min: 500, max: 2200 }
    if (g.boss !== 'away' && s.since !== null) return g.boss === 'walk' ? { key, min: 200, max: 1500 } : { key, min: 120, max: 500 }
    return null
  },
  bot(g, id, c) {
    const s = g.seats.find(x => x.id === id)!
    if (g.boss === 'away' && c.now >= s.coughAt && c.rng() < 0.12) return slack.act(g, id, { t: 'cough' }, c)
    slack.act(g, id, { t: 'hold', on: g.boss === 'away' }, c)
  },
  view: (g): SlackView => ({
    kind: 'slack', gameId: g.gameId, phase: g.phase, order: g.order, boss: g.boss, seats: g.seats, cougher: g.cougher, rate: RATE, coughMs: COUGH_MS,
    startAt: g.startAt, ranking: g.ranking,
  }),
}

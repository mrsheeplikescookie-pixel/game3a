import { describe, expect, it } from 'vitest'
import { DOOR, HIDES, JAIL, LIFT, MACHINES, MAP, MW, PRINTERS, solid } from '../shared/hunt.ts'
import type { GameKind, Settings } from '../shared/types.ts'
import { CHUNKS, rejectWord, type BombState } from '../server/bomb.ts'
import { field, type HuntState } from '../server/hunt.ts'
import type { RankState } from '../server/rank.ts'
import type { SlackState } from '../server/slack.ts'
import { SYLLABLES } from '../server/syllables.ts'
import { TOPICS } from '../server/topics.ts'
import { stripMarks } from '../server/util.ts'
import { makeRoom } from './helpers.ts'

function play(people: number, bots: number, game: GameKind, s: Partial<Settings> = {}) {
  const r = makeRoom(people), host = r.ids[0]
  r.room.handle(host, { t: 'settings', s: { game, ...s } }, 0)
  for (let i = 0; i < bots; i++) r.room.handle(host, { t: 'addbot' }, 0)
  r.room.handle(host, { t: 'start' }, 0)
  r.room.tick(0)
  let now = 0
  const run = (stop: () => boolean, max = 20000) => { for (let i = 0; i < max && !stop(); i++) { now = r.room.nextWake(now); r.room.tick(now) } return now }
  const act = (id: string, m: Parameters<typeof r.room.handle>[1], at = now) => { now = at; r.room.handle(id, m, at); r.room.tick(at) }
  return { ...r, host, run, act, now: () => now }
}

describe('Xếp Hạng Ngầm', () => {
  const go = () => {
    const t = play(4, 0, 'rank'), g = t.room.s.game as RankState
    for (const id of g.order) t.act(id, { t: 'clue', text: `ví dụ của ${id}` }, 10)
    return { t, g }
  }
  it('giấu số của người khác tới khi lật bài', () => {
    const { t, g } = go(), v = t.room.view(t.ids[1], 10).game
    expect(g.phase).toBe('sort')
    expect(v).toMatchObject({ number: g.nums[t.ids[1]] })
    expect(v?.kind === 'rank' && v.cards.every(c => c.num === null)).toBe(true)
    expect(JSON.stringify(v)).not.toContain('nums')
  })
  it('xếp đúng thì thắng, lệch thì thua, đổi thứ tự phải chốt lại', () => {
    for (const right of [true, false]) {
      const { t, g } = go(), want = [...g.order].sort((a, b) => g.nums[a] - g.nums[b])
      if (!right) want.reverse()
      t.act(t.ids[0], { t: 'ready' })
      want.forEach((id, to) => t.act(t.ids[1], { t: 'place', id, to }))
      expect(g.cards).toEqual(want)
      if (g.ready.length) g.ready = []
      for (const id of t.ids.slice(0, 3)) t.act(id, { t: 'ready' })
      expect(g.phase).toBe('over')
      expect(g.won).toBe(right)
    }
  })
  it('không cho ghi con số của mình', () => {
    const t = play(3, 0, 'rank'), g = t.room.s.game as RankState
    expect(() => t.act(t.ids[0], { t: 'clue', text: `tầm ${g.nums[t.ids[0]]} điểm` })).toThrow('con số')
  })
  it('một người với bot chơi được, chủ đề nào cũng đủ câu', () => {
    expect(TOPICS.every(x => x.say.length === 6)).toBe(true)
    const t = play(1, 4, 'rank'), g = t.room.s.game as RankState
    t.act(t.host, { t: 'clue', text: 'ví dụ' }, 5)
    t.run(() => g.phase === 'sort')
    expect(t.now()).toBeLessThan(15_000)
    expect(g.cards).toHaveLength(5)
    expect(new Set(Object.values(g.texts)).size).toBe(5)
    t.act(t.host, { t: 'ready' })
    expect(g.phase).toBe('over')
  })
})

describe('Bom Chữ', () => {
  it('kiểm tra từ', () => {
    expect(rejectWord('Trốn việc', 'TR', [])).toBeNull()
    expect(rejectWord('Ngủ trưa', 'NG', [])).toBeNull()
    expect(rejectWord('hoà bình', 'HO', [])).toBeNull()
    expect(rejectWord('hòa bình', 'HO', [])).toBeNull()
    expect(rejectWord('trốm vịec', 'TR', [])).toBe('Sai chính tả')
    expect(rejectWord('bàn ghế', 'TR', [])).toBe('Không có TR')
    expect(rejectWord('Trốn  Việc', 'TR', ['trốn việc'])).toBe('Từ đã dùng')
  })
  it('cụm chữ nào cũng có nhiều tiếng để trả lời', () => {
    const all = [...SYLLABLES].map(stripMarks)
    for (const c of CHUNKS) expect(all.filter(x => x.includes(c.toLowerCase())).length, c).toBeGreaterThan(30)
  })
  it('hết giờ mất tim, hết tim bị loại, còn một người thì thắng', () => {
    const t = play(3, 0, 'bomb', { bombLives: 1 }), g = t.room.s.game as BombState, first = g.alive[0]
    t.run(() => g.alive.length === 2)
    expect(g.lives[first]).toBe(0)
    t.run(() => g.phase === 'over')
    expect(g.winner).toBe(g.alive[0])
  })
  it('từ đúng thì bom sang người kế, bot chơi trọn ván', () => {
    const t = play(3, 0, 'bomb'), g = t.room.s.game as BombState, [a, b] = g.alive
    g.chunk = 'TR'
    t.act(b, { t: 'type', text: 'x' })
    t.act(a, { t: 'word', text: 'trốn việc' }, 100)
    expect(g.alive[g.turn]).toBe(b)
    expect(g.deadline).toBe(7100)
    const u = play(1, 5, 'bomb'), h = u.room.s.game as BombState
    u.run(() => h.phase === 'over')
    expect(h.phase).toBe('over')
    expect(h.used.length).toBeGreaterThan(5)
  })
})

describe('Giả Vờ Làm Việc', () => {
  it('giữ khi sếp vắng thì tăng điểm, bị nhìn thấy thì mất 30% và đứng hình', () => {
    const t = play(3, 0, 'slack'), g = t.room.s.game as SlackState, s = g.seats[0]
    t.act(s.id, { t: 'hold', on: true }, 4000)
    t.run(() => g.boss === 'look')
    const before = s.base + ((g.checkAt - s.since!) / 1000) * 3.4
    t.run(() => s.caught === 1)
    expect(s.base).toBeCloseTo(before * 0.7, 0)
    expect(s.since).toBeNull()
    t.act(s.id, { t: 'hold', on: true })
    expect(s.since).toBeNull()
  })
  it('thả tay kịp thì thoát', () => {
    const t = play(3, 0, 'slack'), g = t.room.s.game as SlackState, s = g.seats[0]
    t.act(s.id, { t: 'hold', on: true }, 4000)
    t.run(() => g.boss === 'look')
    t.act(s.id, { t: 'hold', on: false }, g.checkAt - 50)
    t.run(() => g.boss === 'away')
    expect(s.caught).toBe(0)
  })
  it('ho gọi sếp quay lại nhanh, phải chờ hồi 15 giây', () => {
    const t = play(3, 0, 'slack'), g = t.room.s.game as SlackState
    t.act(t.ids[1], { t: 'cough' }, 4100)
    t.run(() => g.boss === 'look')
    expect(t.now()).toBe(4750)
    t.run(() => g.boss === 'away')
    expect(() => t.act(t.ids[1], { t: 'cough' })).toThrow('chưa hồi')
  })
  it('bot chơi trọn ván trong thời gian quy định', () => {
    const t = play(1, 4, 'slack'), g = t.room.s.game as SlackState
    const end = t.run(() => g.phase === 'over')
    expect(end).toBeLessThanOrEqual(64_050)
    expect(Math.max(...g.seats.map(s => s.base))).toBeGreaterThan(20)
  })
})

describe('Sếp Đi Săn', () => {
  it('bản đồ vuông vức, chỗ nào cần tới đều đi tới được', () => {
    expect(MAP.every(r => r.length === MW)).toBe(true)
    const f = field({ x: 20.5, y: 11.5 }), ok = (x: number, y: number) => f[Math.floor(y) * MW + Math.floor(x)] >= 0
    for (const p of [...MACHINES, ...PRINTERS, DOOR]) expect([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => ok(p.x + a, p.y + b)), JSON.stringify(p)).toBe(true)
    for (const p of [...HIDES, ...LIFT]) expect(ok(p.x, p.y), JSON.stringify(p)).toBe(true)
    for (const p of JAIL) { expect(solid(p.x, p.y)).toBe(false); expect(ok(p.x, p.y)).toBe(false) }
  })
  it('sếp chỉ nhận vị trí người mình nhìn thấy', () => {
    const t = play(4, 0, 'hunt'), g = t.room.s.game as HuntState, boss = g.bosses[0], a = g.bodies.find(b => b.id !== boss)!, bb = g.bodies.find(b => b.id === boss)!
    const ents = () => { const m = t.room.frame(boss, 1); return m?.t === 'frame' ? m.f.ents.map(e => e.id) : [] }
    Object.assign(a, { x: 1.5, y: 20.5 }); Object.assign(bb, { x: 36.5, y: 1.5 })
    expect(ents()).not.toContain(a.id)
    Object.assign(a, { x: 35.5, y: 1.5 })
    expect(ents()).toContain(a.id)
    a.hidden = true
    expect(ents()).not.toContain(a.id)
  })
  it('tập thử không tính, bấm sẵn sàng hết thì vào ván thật từ đầu', () => {
    const t = play(3, 1, 'hunt'), g = t.room.s.game as HuntState, boss = g.bodies.find(b => g.bosses.includes(b.id))!, a = g.bodies.find(b => b !== boss && t.ids.includes(b.id))!
    const to = (ms: number) => { const end = t.now() + ms; t.run(() => t.now() >= end) }, from = { x: a.x, y: a.y }
    t.act(a.id, { t: 'move', x: 0, y: 1 }); to(400)
    expect(Math.hypot(a.x - from.x, a.y - from.y)).toBeGreaterThan(0.3)
    Object.assign(boss, { x: a.x, y: a.y }); to(300)
    expect(g.status[a.id]).toBe('free')
    g.fix[0] = 0.9
    for (const id of t.ids) t.act(id, { t: 'ready' })
    to(100)
    expect(g.practice).toBe(false)
    expect(g.fix[0]).toBe(0)
    expect({ x: a.x, y: a.y }).toEqual(from)
    const u = play(3, 0, 'hunt'), h = u.room.s.game as HuntState
    u.run(() => !h.practice)
    expect(u.now()).toBeLessThan(15_200)
  })
  it('bắt, nhốt, giải cứu, sửa máy và thoát bằng thang máy', () => {
    const t = play(4, 0, 'hunt'), g = t.room.s.game as HuntState, boss = g.bodies.find(b => g.bosses.includes(b.id))!, [a, b, c] = g.bodies.filter(x => x !== boss)
    const to = (ms: number) => { const end = t.now() + ms; t.run(() => t.now() >= end) }
    t.act(t.host, { t: 'skip' })
    to(11_000)
    Object.assign(boss, { x: a.x + 0.5, y: a.y })
    to(150)
    expect(g.status[a.id]).toBe('jail')
    Object.assign(boss, { x: 36.5, y: 1.5 })
    Object.assign(b, { x: DOOR.x, y: DOOR.y - 1 })
    t.act(b.id, { t: 'use', on: true })
    to(3000)
    expect(g.status[a.id]).toBe('free')
    t.act(b.id, { t: 'use', on: false })
    g.fix = g.fix.map((_, i) => (i < g.need ? 0.99 : 0))
    for (let i = 0; i < g.need; i++) {
      const m = MACHINES[g.machines[i]], side = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([x, y]) => !solid(m.x + x, m.y + y))!
      Object.assign(b, { x: m.x + side[0], y: m.y + side[1] })
      t.act(b.id, { t: 'use', on: true }); to(400); t.act(b.id, { t: 'use', on: false })
    }
    Object.assign(b, LIFT[0]); Object.assign(c, LIFT[1])
    t.act(b.id, { t: 'use', on: true }); to(150)
    expect([g.status[b.id], g.status[c.id]]).toEqual(['safe', 'safe'])
    t.act(boss.id, { t: 'move', x: 0, y: 0 })
    Object.assign(boss, { x: a.x, y: a.y }); a.safeUntil = 0
    to(200)
    expect(g.phase).toBe('over')
    expect(g.winner).toBe('staff')
  })
  it('bot tự chơi hết ván, cả hai phe đều có cửa thắng', () => {
    const wins = { boss: 0, staff: 0 }
    for (let i = 0; i < 24; i++) {
      const t = play(1, 5, 'hunt'), g = t.room.s.game as HuntState
      for (let k = 0; k < i * 3; k++) (t.room as unknown as { rng: () => number }).rng()
      t.room.setOffline(t.host, 0)
      ;(t.room as unknown as { watched: () => boolean }).watched = () => true
      t.run(() => g.phase === 'over', 9000)
      expect(g.phase).toBe('over')
      wins[g.winner!]++
    }
    console.log(wins)
    expect(wins.boss).toBeGreaterThan(2)
    expect(wins.staff).toBeGreaterThan(2)
  })
})

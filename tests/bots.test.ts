import { describe, expect, it } from 'vitest'
import { HINTS } from '../server/hints.ts'
import { ABSENT_MS } from '../server/room.ts'
import type { SpyState } from '../server/spy.ts'
import { leaksWord } from '../server/util.ts'
import { PAIRS } from '../server/words.ts'
import type { Settings } from '../shared/types.ts'
import { makeRoom } from './helpers.ts'

function withBots(n: number, s: Partial<Settings>) {
  const r = makeRoom(1), me = r.ids[0]
  r.room.handle(me, { t: 'settings', s }, 0)
  for (let i = 0; i < n; i++) r.room.handle(me, { t: 'addbot' }, 0)
  r.room.handle(me, { t: 'start' }, 0)
  r.room.tick(0)
  let now = 0
  /** Nhảy tới từng lần báo giờ như máy chủ thật, người thật không làm gì. */
  const run = (stop: () => boolean) => { for (let i = 0; i < 3000 && !stop(); i++) { now = r.room.nextWake(now); r.room.tick(now) } }
  return { ...r, me, run, now: () => now }
}

describe('Bot', () => {
  it('mọi cặp từ có gợi ý, không câu nào lộ từ khóa', () => {
    const bad: string[] = []
    for (const [a, b] of PAIRS) {
      const h = HINTS.get(a)
      if (!h || h.shared.length !== 2 || !h.own[0] || !h.own[1]) { bad.push(`thiếu: ${a}`); continue }
      for (const [w, own] of [[a, h.own[0]], [b, h.own[1]]]) for (const s of [...h.shared, own]) if (leaksWord(s, w)) bad.push(`${w}: ${s}`)
    }
    expect(bad).toEqual([])
    expect(HINTS.size).toBe(PAIRS.length)
  })

  it('chơi trọn ván Gián Điệp ở cả hai kiểu, bot tả câu nào cũng hợp lệ', () => {
    for (const spyMode of ['near', 'blank'] as const) {
      const t = withBots(5, { game: 'spy', spyMode })
      const g = t.room.s.game as SpyState
      t.run(() => g.phase === 'over')
      expect(g.phase).toBe('over')
      const byBots = g.clues.filter(c => c.id !== t.me)
      expect(byBots.length).toBeGreaterThan(0)
      expect(byBots.every(c => c.text)).toBe(true)
    }
  })

  it('vẽ và đoán đủ trang trong Tam Sao', () => {
    const t = withBots(4, { game: 'sketch' })
    const g = t.room.s.game!
    t.run(() => g.phase === 'reveal')
    if (g.kind !== 'sketch') throw new Error()
    const pages = g.books.flatMap(b => b.pages).filter(p => p.by !== t.me)
    expect(pages.every(p => (p.type === 'draw' ? t.images.get(p.img!)?.startsWith('data:image/svg+xml;base64,') : p.text))).toBe(true)
  })

  it('không làm chủ phòng, không giữ ván chạy khi người thật đã đi', () => {
    const t = withBots(3, { game: 'spy' })
    t.room.setOffline(t.me, 100)
    t.room.tick(100 + ABSENT_MS)
    expect(t.room.s.host).toBe(t.me)
    expect(t.room.nextWake(100 + ABSENT_MS)).toBeGreaterThan(3600_000)
  })

  it('nhường chỗ cho người thật, tối đa 12, xóa được ở sảnh', () => {
    const { room, ids } = makeRoom(1)
    for (let i = 0; i < 11; i++) room.handle(ids[0], { t: 'addbot' }, 0)
    expect(() => room.handle(ids[0], { t: 'addbot' }, 0)).toThrow('đủ 12')
    const late = room.join('token-late-xxxxxxxxx', 'Tới trễ', 0, 0)
    expect(new Set(room.s.players.map(p => p.name)).size).toBe(13)
    room.handle(ids[0], { t: 'start' }, 0)
    expect(room.s.game!.order).toHaveLength(12)
    expect(room.s.game!.order).toContain(late)
    room.handle(ids[0], { t: 'stop' }, 0)
    const bot = room.s.players.find(p => p.bot)!.id
    room.handle(late, { t: 'kick', id: bot }, 0)
    expect(room.s.players.some(p => p.id === bot)).toBe(true)
    room.handle(ids[0], { t: 'kick', id: bot }, 0)
    expect(room.s.players.some(p => p.id === bot)).toBe(false)
  })
})

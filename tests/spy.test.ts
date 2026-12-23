import { describe, expect, it } from 'vitest'
import type { SpyState } from '../server/spy.ts'
import { leaksWord, sameWord } from '../server/util.ts'
import { PAIRS } from '../server/words.ts'
import { makeRoom } from './helpers.ts'

function start(n: number, s = {}) {
  const r = makeRoom(n)
  r.room.handle(r.ids[0], { t: 'settings', s: { game: 'spy', ...s } }, 0)
  r.room.handle(r.ids[0], { t: 'start' }, 0)
  const g = r.room.s.game as SpyState
  const act = (id: string, m: never, now = 100) => { r.room.handle(id, m, now); r.room.tick(now) }
  const describeAll = () => { while (g.phase === 'describe') act(g.alive[g.turn], { t: 'clue', text: 'mô tả vu vơ' } as never) }
  const toVote = () => {
    if (g.phase === 'peek') g.alive.slice().forEach(id => act(id, { t: 'ready' } as never))
    describeAll()
    g.alive.slice().forEach(id => act(id, { t: 'ready' } as never))
  }
  const fire = (target: string) => {
    toVote()
    g.alive.slice().forEach(id => act(id, { t: 'vote', id: id === target ? 'skip' : target } as never))
  }
  return { ...r, g, act, toVote, fire, civs: g.order.filter(i => !g.spies.includes(i)) }
}

describe('Ai Là Gián Điệp', () => {
  it('chia đúng số gián điệp', () => {
    expect(start(6).g.spies).toHaveLength(1)
    expect(start(6, { spies: 2 }).g.spies).toHaveLength(1)
    expect(start(7, { spies: 2 }).g.spies).toHaveLength(2)
  })

  it('dữ liệu gửi đi không lộ vai hay từ của người khác', () => {
    for (const spyMode of ['near', 'blank'] as const) {
      const { room, g, civs } = start(5, { spyMode })
      const civ = JSON.stringify(room.view(civs[0], 1).game)
      const spy = JSON.stringify(room.view(g.spies[0], 1).game)
      expect(civ).toContain(g.civWord)
      expect(spy).not.toContain(g.civWord)
      if (g.spyWord) { expect(civ).not.toContain(g.spyWord); expect(spy).toContain(g.spyWord) }
      expect(civ).not.toContain('"spies"')
      expect(JSON.stringify(room.view(civs[0], 1))).not.toContain('token-')
    }
  })

  it('bắt được gián điệp thì dân thắng', () => {
    const t = start(5)
    t.fire(t.g.spies[0])
    expect(t.g.result?.out).toBe(t.g.spies[0])
    t.room.tick(20_000)
    expect(t.g.winner).toBe('civ')
  })

  it('sa thải nhầm tới khi ngang số thì gián điệp thắng', () => {
    const t = start(4)
    t.fire(t.civs[0]); t.room.tick(20_000)
    expect(t.g.phase).toBe('describe')
    t.fire(t.civs[1]); t.room.tick(40_000)
    expect(t.g.winner).toBe('spy')
  })

  it('hòa phiếu thì không ai bị sa thải', () => {
    const t = start(4)
    t.toVote()
    const [a, b, c, d] = t.g.alive
    for (const [x, y] of [[a, b], [b, a], [c, b], [d, a]]) t.act(x, { t: 'vote', id: y } as never)
    expect(t.g.phase).toBe('result')
    expect(t.g.result?.out).toBeNull()
    expect(t.g.alive).toHaveLength(4)
  })

  it('gián điệp giấy trắng đoán trúng từ thì thắng, trật thì thua', () => {
    for (const right of [true, false]) {
      const t = start(5, { spyMode: 'blank' })
      t.fire(t.g.spies[0]); t.room.tick(20_000)
      expect(t.g.phase).toBe('guess')
      t.act(t.g.spies[0], { t: 'guess', text: right ? t.g.civWord.toUpperCase() : 'sai bét' } as never, 20_001)
      expect(t.g.winner).toBe(right ? 'spy' : 'civ')
    }
  })

  it('người tới lượt mất mạng thì ván đi tiếp, quay lại vẫn đúng vai', () => {
    const t = start(4)
    t.g.alive.slice().forEach(id => t.act(id, { t: 'ready' } as never))
    const who = t.g.alive[0]
    const before = (t.room.view(who, 1).game as { word: string }).word
    t.room.setOffline(who, 200)
    t.room.tick(5000)
    expect(t.g.turn).toBe(0)
    t.room.tick(8300)
    expect(t.g.turn).toBe(1)
    const back = t.room.join(t.room.s.players.find(p => p.id === who)!.token, 'Về rồi', 0, 9000)
    expect(back).toBe(who)
    expect((t.room.view(back, 9000).game as { word: string }).word).toBe(before)
  })

  it('người bị sa thải chỉ chat được với nhau', () => {
    const t = start(5)
    t.fire(t.civs[0])
    t.sent.length = 0
    t.act(t.civs[0], { t: 'chat', text: 'gián điệp là nó đó' } as never)
    expect(t.sent.map(x => x.to)).toEqual([t.civs[0]])
    expect(t.room.chatsFor(t.civs[1])).toHaveLength(0)
  })

  it('chặn lách từ khóa', () => {
    for (const x of ['Trà Sữa ngon', 'tra sua', 'trasua', 'trà-sữa', 'trà.sữa']) expect(leaksWord(x, 'Trà sữa'), x).toBe(true)
    expect(leaksWord('uống lúc chiều', 'Trà sữa')).toBe(false)
    expect(leaksWord('phổ biến lắm', 'Phở')).toBe(false)
    expect(leaksWord('pho ngon', 'Phở')).toBe(true)
    expect(sameWord('banh mi', 'Bánh mì')).toBe(true)
  })

  it('đủ 150 cặp từ, không trùng', () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(150)
    expect(new Set(PAIRS.map(p => p.join('|'))).size).toBe(PAIRS.length)
    expect(PAIRS.every(p => p.length === 2 && p[0] && p[1] && p[0] !== p[1])).toBe(true)
  })
})

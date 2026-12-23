import { describe, expect, it } from 'vitest'
import { ROOM_TTL_MS } from '../server/room.ts'
import { makeRoom, PNG } from './helpers.ts'

describe('Phòng', () => {
  it('chủ phòng tải lại trang vẫn giữ quyền, vắng hẳn thì chuyển người', () => {
    const { room, ids, token } = makeRoom(3)
    room.setOffline(ids[0], 1000); room.tick(3000)
    expect(room.s.host).toBe(ids[0])
    room.tick(9001)
    expect(room.s.host).toBe(ids[1])
    expect(room.join(token(0), 'Về', 0, 9500)).toBe(ids[0])
  })

  it('tên dài bao nhiêu từ cũng giữ nguyên', () => {
    const { room, ids } = makeRoom(1)
    const name = Array(200).fill('tên').join(' ')
    room.handle(ids[0], { t: 'profile', name, face: 1 }, 1)
    expect(room.view(ids[0], 1).players[0].name).toBe(name)
  })

  it('từ chối ảnh không an toàn', () => {
    const { room, ids, images } = makeRoom(1)
    for (const data of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://x.y/a.png', PNG + 'A'.repeat(100_000)])
      expect(() => room.handle(ids[0], { t: 'avatar', data }, 1)).toThrow()
    room.handle(ids[0], { t: 'avatar', data: PNG }, 1)
    room.handle(ids[0], { t: 'avatar', data: PNG }, 1)
    expect(images.size).toBe(1)
  })

  it('cần đủ người, người vào giữa ván thì xem', () => {
    const two = makeRoom(2)
    expect(() => two.room.handle(two.ids[0], { t: 'start' }, 1)).toThrow('ít nhất 3')
    const { room, ids } = makeRoom(3)
    room.handle(ids[0], { t: 'start' }, 1)
    const late = room.join('token-late-xxxxxxxxx', 'Tới trễ', 0, 2)
    const v = room.view(late, 2)
    expect(v.players.find(p => p.id === late)?.playing).toBe(false)
    expect(v.game).toMatchObject({ kind: 'spy', word: null })
  })

  it('phòng trống dừng đồng hồ và tự hết hạn', () => {
    const { room, ids } = makeRoom(3)
    room.handle(ids[0], { t: 'start' }, 1)
    ids.forEach(i => room.setOffline(i, 1000))
    expect(room.nextWake(60_000)).toBe(1 + ROOM_TTL_MS)
    expect(room.expired(2 + ROOM_TTL_MS)).toBe(true)
  })

  it('ném đồ: cả phòng thấy, không ném mình, không ném liên tục', () => {
    const { room, ids, sent } = makeRoom(3), count = () => sent.filter(x => x.m.t === 'throw').length
    room.handle(ids[0], { t: 'throw', to: ids[1], item: '🍅' }, 1000)
    expect(count()).toBe(3)
    room.handle(ids[0], { t: 'throw', to: ids[1], item: '🍅' }, 1100)
    room.handle(ids[0], { t: 'throw', to: ids[0], item: '🍅' }, 5000)
    room.handle(ids[0], { t: 'throw', to: ids[1], item: '<b>' }, 5000)
    expect(count()).toBe(3)
  })
})

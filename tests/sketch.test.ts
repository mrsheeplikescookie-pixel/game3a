import { describe, expect, it } from 'vitest'
import type { SketchState } from '../server/sketch.ts'
import { makeRoom, PNG } from './helpers.ts'

function start(n: number) {
  const r = makeRoom(n)
  r.room.handle(r.ids[0], { t: 'settings', s: { game: 'sketch' } }, 0)
  r.room.handle(r.ids[0], { t: 'start' }, 0)
  const g = r.room.s.game as SketchState
  const submit = (id: string, now = 100) =>
    r.room.handle(id, g.step % 2 ? { t: 'draw', step: g.step, data: PNG } : { t: 'text', step: g.step, text: `câu ${id} ${g.step}` }, now)
  return { ...r, g, submit }
}

describe('Tam Sao Thất Bản', () => {
  it('mỗi cuốn qua tay mọi người đúng một lần', () => {
    for (const n of [3, 4, 7, 12]) {
      const { g, submit } = start(n)
      for (let s = 0; s < n; s++) g.order.forEach(id => submit(id))
      expect(g.phase).toBe('reveal')
      for (const b of g.books) {
        expect(new Set(b.pages.map(p => p.by)).size).toBe(n)
        expect(b.pages[0].by).toBe(b.owner)
        b.pages.forEach((p, i) => expect(p.type).toBe(i % 2 ? 'draw' : 'text'))
      }
    }
  })

  it('người sau chỉ thấy trang ngay trước', () => {
    const { room, g, submit } = start(4)
    g.order.forEach(id => submit(id)); g.order.forEach(id => submit(id))
    const v = room.view(g.order[0], 1)
    expect(v.game).toMatchObject({ task: 'guess', prompt: { type: 'draw' }, books: [] })
    expect(JSON.stringify(v)).not.toContain('câu ')
  })

  it('hết giờ thì chờ bài tự nộp rồi để trang trống', () => {
    const { room, g, submit } = start(3)
    submit(g.order[0])
    room.tick(45_500)
    expect(g.step).toBe(0)
    submit(g.order[1], 46_000)
    room.tick(48_100)
    expect(g.step).toBe(1)
    expect(g.books.flatMap(b => b.pages).filter(p => p.text === null)).toHaveLength(1)
  })

  it('nộp trễ hoặc nộp hai lần đều bị bỏ, không lưu ảnh rác', () => {
    const { room, g, images, submit } = start(3)
    g.order.forEach(id => submit(id))
    submit(g.order[0]); submit(g.order[0])
    room.handle(g.order[1], { t: 'draw', step: 5, data: PNG }, 100)
    expect(images.size).toBe(1)
    expect(g.submitted).toEqual([g.order[0]])
  })

  it('chiếu lần lượt, chỉ chủ phòng bấm được, xong thì dọn tranh khi chơi lại', () => {
    const { room, ids, g, images, submit } = start(3)
    for (let s = 0; s < 3; s++) g.order.forEach(id => submit(id))
    room.handle(ids[1], { t: 'next' }, 100)
    expect(g.pageIndex).toBe(0)
    for (let i = 0; i < 9; i++) room.handle(ids[0], { t: 'next' }, 100)
    expect(g.phase).toBe('done')
    expect(images.size).toBe(3)
    room.handle(ids[0], { t: 'stop' }, 100)
    expect(images.size).toBe(0)
  })
})

import type { Book, Page, Settings, SketchView } from '../shared/types.ts'
import { shuffle, type Rng } from './util.ts'
import type { Ctx } from './spy.ts'

export interface SketchState {
  kind: 'sketch'
  gameId: string
  phase: 'work' | 'reveal' | 'done'
  order: string[]
  step: number
  books: Book[]
  submitted: string[]
  bookIndex: number
  pageIndex: number
  deadline: number | null
  sec: { write: number; draw: number; guess: number }
}

/** Máy người chơi tự nộp bài lúc hết giờ, nên máy chủ chờ thêm một chút cho bài tới nơi. */
export const GRACE_MS = 3000

export function startSketch(gameId: string, ids: string[], s: Settings, now: number, rng: Rng): SketchState {
  const order = shuffle(ids, rng)
  return {
    kind: 'sketch', gameId, phase: 'work', order, step: 0, books: order.map(owner => ({ owner, pages: [] })),
    submitted: [], bookIndex: 0, pageIndex: 0, deadline: now + s.writeSec * 1000,
    sec: { write: s.writeSec, draw: s.drawSec, guess: s.guessSec },
  }
}

const taskOf = (step: number) => (step === 0 ? 'write' : step % 2 === 1 ? 'draw' : 'guess')

export function bookFor(g: SketchState, id: string): Book | null {
  const i = g.order.indexOf(id)
  const n = g.order.length
  return i < 0 ? null : g.books[(((i - g.step) % n) + n) % n]
}

function put(g: SketchState, id: string, text: string | null, img: string | null) {
  const page: Page = { by: id, type: taskOf(g.step) === 'draw' ? 'draw' : 'text', text, img }
  bookFor(g, id)!.pages.push(page)
  g.submitted.push(id)
}

/** Trả về false nếu bài nộp không còn hợp lệ (trễ, trùng, sai bước). */
export function submitSketch(
  g: SketchState, id: string, step: number, type: 'text' | 'draw', value: string | null, ctx: Ctx,
): boolean {
  const wanted = taskOf(g.step) === 'draw' ? 'draw' : 'text'
  if (g.phase !== 'work' || step !== g.step || type !== wanted) return false
  if (!g.order.includes(id) || g.submitted.includes(id)) return false
  put(g, id, type === 'text' ? value || null : null, type === 'draw' ? value : null)
  settleSketch(g, ctx)
  return true
}

export function advanceSketch(g: SketchState, now: number) {
  if (g.phase === 'work') {
    for (const id of g.order) if (!g.submitted.includes(id)) put(g, id, null, null)
    g.submitted = []
    g.step++
    if (g.step >= g.order.length) {
      g.phase = 'reveal'
      g.deadline = null
    } else {
      g.deadline = now + g.sec[taskOf(g.step)] * 1000
    }
  } else if (g.phase === 'reveal') {
    if (g.pageIndex < g.order.length - 1) g.pageIndex++
    else if (g.bookIndex < g.books.length - 1) { g.bookIndex++; g.pageIndex = 0 }
    else g.phase = 'done'
  }
}

export function settleSketch(g: SketchState, ctx: Ctx) {
  if (g.phase !== 'work') return
  const late = g.deadline !== null && ctx.now >= g.deadline + GRACE_MS
  if (late || g.order.every(id => g.submitted.includes(id) || ctx.absent(id))) {
    // Cả phòng cùng rớt mạng: chờ hết giờ thay vì tua hết ván.
    if (!late && g.order.every(id => ctx.absent(id))) return
    advanceSketch(g, ctx.now)
  }
}

export function viewSketch(g: SketchState, id: string): SketchView {
  const work = g.phase === 'work'
  const mine = work && g.order.includes(id)
  const book = mine ? bookFor(g, id)! : null
  const books = work ? []
    : g.phase === 'done' ? g.books
    : [{ owner: g.books[g.bookIndex].owner, pages: g.books[g.bookIndex].pages.slice(0, g.pageIndex + 1) }]
  return {
    kind: 'sketch', gameId: g.gameId, phase: g.phase, step: g.step, steps: g.order.length, order: g.order,
    task: mine ? taskOf(g.step) : null, prompt: book && g.step > 0 ? book.pages[g.step - 1] : null,
    submitted: g.submitted, bookIndex: g.bookIndex, bookCount: g.books.length, books,
    more: g.pageIndex < g.order.length - 1,
  }
}

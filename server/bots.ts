import type { SketchState } from './sketch.ts'
import { bookFor } from './sketch.ts'
import { SKIP, type SpyState } from './spy.ts'
import { HINTS } from './hints.ts'
import { leaksWord, stripMarks, type Rng } from './util.ts'
import { PAIRS } from './words.ts'

export const BOT_NAMES = ['Tí', 'Tèo', 'Bà Năm', 'Chú Bảy', 'Cô Ba', 'Út Ráng', 'Mập', 'Còi', 'Bưởi', 'Mít', 'Sáu Lèo', 'Tám Chuyện']
const pick = <T>(a: readonly T[], rng: Rng) => a[Math.floor(rng() * a.length)]

const VAGUE = ['Cái này quen lắm luôn', 'Nói ra là lộ mất', 'Tui mới gặp hôm qua', 'Mẹ tui nhắc hoài', 'Ai cũng từng biết qua', 'Có người mê có người ghét', 'Nhắc tới là nhớ hồi nhỏ', 'Đi đâu cũng thấy', 'Tùy hoàn cảnh nha', 'Tui thấy cũng bình thường', 'Trên mạng nói suốt', 'Không có cũng hơi buồn', 'Bạn tui rành cái này hơn', 'Nghĩ tới là muốn cười', 'Giống ý bạn hồi nãy đó']

/** Gợi ý cho một từ. Bot chỉ tra bằng từ của chính nó, không nhìn vai hay từ của người khác. */
function know(word: string | null): { mine: string[]; other: string[] } {
  const p = word && PAIRS.find(x => x.includes(word)), h = p && HINTS.get(p[0])
  if (!p || !h) return { mine: [], other: [] }
  const i = p[0] === word ? 0 : 1
  return { mine: [...h.shared, h.own[i]], other: [h.own[1 - i]] }
}
const wordOf = (g: SpyState, id: string) => (g.spies.includes(id) ? g.spyWord : g.civWord)

export function botClue(g: SpyState, id: string, rng: Rng): string {
  const word = wordOf(g, id), used = new Set(g.clues.map(c => c.text))
  const fresh = (l: string[]) => l.filter(x => !used.has(x) && !(word && leaksWord(x, word)))
  const good = fresh(know(word).mine)
  return good.length && rng() < 0.85 ? pick(good, rng) : pick(fresh(VAGUE).length ? fresh(VAGUE) : ['Tui hết ý rồi'], rng)
}

const tokens = (s: string) => new Set(stripMarks(s).split(/[^a-z0-9]+/).filter(x => x.length > 2))
const overlap = (a: string, b: string) => { const t = tokens(b); return [...tokens(a)].filter(x => t.has(x)).length }

/** Nghi ai im lặng, nói chung chung, hoặc tả trúng từ còn lại của cặp. */
export function botVote(g: SpyState, id: string, rng: Rng): string {
  const { mine, other } = know(wordOf(g, id))
  let best = SKIP, top = 0.35
  for (const x of g.alive) {
    if (x === id) continue
    let s = rng()
    for (const c of g.clues.filter(q => q.id === x)) {
      if (!c.text) s += 0.7
      else if (other.some(h => overlap(c.text!, h) >= 2)) s += 1.5
      else if (VAGUE.includes(c.text)) s += 0.5
      else if (mine.some(h => overlap(c.text!, h) >= 2)) s -= 0.4
    }
    if (s > top) { top = s; best = x }
  }
  return best
}

/** Bot cầm giấy trắng đoán từ dựa trên những câu cả phòng đã tả, có pha chút may rủi. */
export function botGuess(g: SpyState, id: string, rng: Rng): string {
  const said = g.clues.filter(c => c.text && c.id !== id).map(c => c.text!)
  let best = pick(PAIRS, rng)[0], top = 0
  for (const w of PAIRS.flat()) {
    const s = said.reduce((n, t) => n + Math.max(0, ...know(w).mine.map(h => overlap(t, h) - 1)), 0) + rng() * 3
    if (s > top) { top = s; best = w }
  }
  return best
}

const WHO = ['Sếp', 'Con mèo', 'Ông hàng xóm', 'Con khủng long', 'Cô kế toán', 'Con gà', 'Bác sĩ', 'Con ma', 'Anh shipper', 'Bảo vệ']
const DOES = ['ăn trộm cơm trưa', 'cưỡi xe máy', 'khóc vì deadline', 'uống trà sữa', 'nhảy múa', 'đi thi hoa hậu', 'bán sầu riêng', 'cãi nhau với máy in', 'ngủ gật', 'cầu hôn']
const WHERE = ['trên mặt trăng', 'giữa cuộc họp', 'dưới đáy biển', 'trong thang máy', 'trên nóc nhà', 'lúc nửa đêm', 'ngoài đường', 'trong rừng']
export const botSentence = (rng: Rng) => `${pick(WHO, rng)} ${pick(DOES, rng)} ${pick(WHERE, rng)}`
export const promptFor = (g: SketchState, id: string) => stripMarks(bookFor(g, id)?.pages[g.step - 1]?.text ?? '')

/** Khóa của việc bot đang phải làm, null nếu không có gì để làm. */
export function botDuty(g: SpyState | SketchState, id: string): { key: string; min: number; max: number } | null {
  const duty = (min: number, max: number) => ({ key: [g.gameId, g.phase, g.kind === 'spy' ? `${g.round}.${g.clues.length}` : g.step].join(':'), min, max })
  if (g.kind === 'sketch') {
    if (g.phase !== 'work' || !g.order.includes(id) || g.submitted.includes(id)) return null
    return g.step % 2 ? duty(8000, 20000) : duty(4000, 11000)
  }
  if (g.phase === 'guess') return g.fired.at(-1)?.id === id ? duty(5000, 9000) : null
  if (!g.alive.includes(id)) return null
  if (g.phase === 'peek') return g.ready.includes(id) ? null : duty(1000, 4000)
  if (g.phase === 'describe') return g.alive[g.turn] === id ? duty(3500, 8000) : null
  if (g.phase === 'discuss') return g.ready.includes(id) ? null : duty(5000, 14000)
  if (g.phase === 'vote') return g.votes[id] ? null : duty(3000, 9000)
  return null
}

/** Lời bot nói trong lúc thảo luận, đôi khi im lặng. */
export function botTalk(g: SpyState, id: string, nameOf: (id: string) => string, rng: Rng): string | null {
  if (rng() < 0.45) return null
  const x = botVote(g, id, rng)
  if (x === SKIP) return 'Tui chưa nghi ai hết'
  const who = Array.from(nameOf(x)).slice(0, 30).join('')
  return pick([`Tui nghi ${who}`, `${who} tả nghe lạ lạ`, `${who} giải thích câu hồi nãy đi`, `Ai thấy ${who} đáng ngờ không?`], rng)
}

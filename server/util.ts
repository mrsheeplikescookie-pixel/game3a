export type Rng = () => number

/** Lỗi do người chơi, nội dung được gửi thẳng cho họ. */
export class GameError extends Error {}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const lower = (s: string) => s.normalize('NFC').toLowerCase()
export const stripMarks = (s: string) =>
  lower(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const words = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Câu mô tả có lộ từ khóa không: đúng dấu, gõ không dấu, hoặc viết liền / chèn ký tự. */
export function leaksWord(text: string, keyword: string): boolean {
  const t = ` ${words(lower(text))} `
  const k = words(lower(keyword))
  if (!k) return false
  const bare = stripMarks(k)
  if (t.includes(` ${k} `) || t.includes(` ${bare} `)) return true
  if (!k.includes(' ')) return false
  if (` ${stripMarks(t)} `.includes(` ${bare} `)) return true
  return t.replace(/ /g, '').includes(k.replace(/ /g, '')) || t.split(' ').includes(bare.replace(/ /g, ''))
}

export const sameWord = (a: string, b: string) =>
  words(stripMarks(a)).replace(/ /g, '') === words(stripMarks(b)).replace(/ /g, '')

/** Cắt theo ký tự hiển thị để không làm vỡ emoji. */
export const clip = (s: unknown, max: number) =>
  Array.from(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, max).join('')

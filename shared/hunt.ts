/** Bản đồ và cách di chuyển, dùng chung cho máy chủ và trình duyệt để hai bên tính giống nhau. */
export const MAP = [
  '########################################',
  '#......#..........#.........#..........#',
  '#.M.DD.#..DD..DD..#..M......#..DD.DD.M.#',
  '#...hh....hh..hh.....DD.DD.....hh.hh...#',
  '#......#..........#..hh.hh..#..........#',
  '#......#..DD..DD..#.........#..DD.DD...#',
  '####.###..hh..hh..####..#####..hh.hh...#',
  '#......#..........#.........#..........#',
  '#.P..................................P.#',
  '#......#..........#.........#..........#',
  '####.#######..#########..########..#####',
  '#......................................#',
  '#......................................#',
  '#..#####G#####....S....S....########...#',
  '#..#JJJJJJJJJ#..............#EEEE......#',
  '#..#JJJJJJJJJ#....DD..DD....#EEEE......#',
  '#..#JJJJJJJJJ#....hh..hh....########...#',
  '#..###########.........................#',
  '#......................................#',
  '####..######...####..####...######..####',
  '#......#..........#.........#..........#',
  '#.M.DD.#..DD..DD..#..DD.M......DD.DD.P.#',
  '#...hh....hh..hh.....hh.....#..hh.hh.M.#',
  '#......#...M......#.........#..........#',
  '########################################',
]
export const MW = 40
export const MH = MAP.length
export const RADIUS = 0.32
export const SPEED = { staff: 4, boss: 4.55 }
export const SIGHT = { staff: 8.5, boss: 7.5 }
export const FIX_SEC = 11
export const RESCUE_SEC = 2.6
export const JAIL_SEC = 50
export const NOISE_MS = 14_000
/** Tập thử đầu ván: đi lại, chui gầm bàn, sửa máy mà chưa ai bị bắt. */
export const PRACTICE_MS = 15_000

export const tile = (x: number, y: number) => MAP[Math.floor(y)]?.[Math.floor(x)] ?? '#'
const SOLID = new Set(['#', 'D', 'M', 'P', 'S', 'G'])
export const solid = (x: number, y: number) => SOLID.has(tile(x, y))
export const opaque = (x: number, y: number) => { const t = tile(x, y); return t === '#' || t === 'G' }

export interface Spot { x: number; y: number }
export const spots = (ch: string): Spot[] => MAP.flatMap((row, y) => [...row].flatMap((c, x) => (c === ch ? [{ x: x + 0.5, y: y + 0.5 }] : [])))
export const MACHINES = spots('M')
export const PRINTERS = spots('P')
export const HIDES = spots('h')
export const LIFT = spots('E')
export const JAIL = spots('J')
export const DOOR = spots('G')[0]

const free = (x: number, y: number) =>
  !solid(x - RADIUS, y - RADIUS) && !solid(x + RADIUS, y - RADIUS) && !solid(x - RADIUS, y + RADIUS) && !solid(x + RADIUS, y + RADIUS)

/** Đi `dist` ô theo hướng đã cho, trượt dọc tường khi vướng một trục. */
export function step(p: Spot, dx: number, dy: number, dist: number): Spot {
  const len = Math.hypot(dx, dy)
  if (!len) return p
  let { x, y } = p
  const n = Math.max(1, Math.ceil(dist / 0.15)), sx = ((dx / Math.max(1, len)) * dist) / n, sy = ((dy / Math.max(1, len)) * dist) / n
  for (let i = 0; i < n; i++) {
    if (free(x + sx, y)) x += sx
    if (free(x, y + sy)) y += sy
  }
  return { x, y }
}

export function sees(a: Spot, b: Spot, range: number): boolean {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  if (d > range) return false
  const n = Math.ceil(d / 0.2)
  for (let i = 1; i < n; i++) if (opaque(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false
  return true
}
export const near = (a: Spot, b: Spot, r: number) => Math.hypot(a.x - b.x, a.y - b.y) <= r

export type StaffStatus = 'free' | 'jail' | 'out' | 'safe'
export interface HuntView {
  kind: 'hunt'
  gameId: string
  phase: 'play' | 'over'
  order: string[]
  bosses: string[]
  status: Record<string, StaffStatus>
  /** Vị trí các máy chấm công của ván này trong MACHINES. */
  machines: number[]
  need: number
  fixed: number
  liftOpen: boolean
  startAt: number
  /** Đang tập thử. Ai bấm Vào ván luôn thì nằm trong `ready`. */
  practice: boolean
  ready: string[]
  humans: number
  winner: 'boss' | 'staff' | null
  news: { n: number; text: string } | null
}
export interface HuntEnt { id: string; x: number; y: number; boss: boolean; hidden: boolean; seen: boolean }
export interface HuntFrame {
  at: number
  ents: HuntEnt[]
  /** Tiến độ 0 đến 1 của từng máy, theo thứ tự `machines`. */
  fix: number[]
  rescue: number
  jail: Record<string, number>
  noise: Spot[]
  danger: number
  stun: number
  noiseReady: number
}

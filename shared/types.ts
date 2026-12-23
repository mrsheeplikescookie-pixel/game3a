export type GameKind = 'spy' | 'sketch'

export interface Settings {
  game: GameKind
  spyMode: 'near' | 'blank'
  spies: 1 | 2
  describeSec: number
  discussSec: number
  voteSec: number
  customPairs: [string, string][]
  onlyCustom: boolean
  writeSec: number
  drawSec: number
  guessSec: number
}

export const DEFAULT_SETTINGS: Settings = {
  game: 'spy', spyMode: 'near', spies: 1, describeSec: 45, discussSec: 60, voteSec: 30,
  customPairs: [], onlyCustom: false, writeSec: 45, drawSec: 30, guessSec: 30,
}

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12

export interface PlayerView {
  id: string
  name: string
  face: number
  avatar: string | null
  online: boolean
  playing: boolean
  bot: boolean
}

export interface Clue { round: number; id: string; text: string | null }
export type SpyPhase = 'peek' | 'describe' | 'discuss' | 'vote' | 'result' | 'guess' | 'over'

export interface SpyView {
  kind: 'spy'
  gameId: string
  phase: SpyPhase
  mode: 'near' | 'blank'
  spyCount: number
  round: number
  order: string[]
  alive: string[]
  turn: string | null
  clues: Clue[]
  /** Từ của riêng người xem. null = tờ giấy trắng hoặc người xem ngoài cuộc. */
  word: string | null
  ready: string[]
  voted: string[]
  myVote: string | null
  fired: { id: string; spy: boolean }[]
  result: { out: string | null; votes: Record<string, string> } | null
  guess: string | null
  /** Chỉ có khi ván kết thúc. */
  reveal: { winner: 'civ' | 'spy'; spies: string[]; civWord: string; spyWord: string | null } | null
}

export interface Page { by: string; type: 'text' | 'draw'; text: string | null; img: string | null }
export interface Book { owner: string; pages: Page[] }

export interface SketchView {
  kind: 'sketch'
  gameId: string
  phase: 'work' | 'reveal' | 'done'
  step: number
  steps: number
  order: string[]
  task: 'write' | 'draw' | 'guess' | null
  prompt: Page | null
  submitted: string[]
  bookIndex: number
  bookCount: number
  /** Khi đang chiếu: chỉ cuốn hiện tại, tới trang đã mở. Khi xong: mọi cuốn. */
  books: Book[]
  more: boolean
}

export type GameView = SpyView | SketchView

export interface RoomView {
  code: string
  me: string
  host: string
  now: number
  deadline: number | null
  players: PlayerView[]
  settings: Settings
  game: GameView | null
}

export interface ChatMsg { n: number; id: string; name: string; text: string; ghost: boolean }

export type ClientMsg =
  | { t: 'join'; token: string; name: string; face: number; create?: boolean }
  | { t: 'profile'; name: string; face: number }
  | { t: 'avatar'; data: string | null }
  | { t: 'settings'; s: Partial<Settings> }
  | { t: 'start' } | { t: 'stop' } | { t: 'skip' } | { t: 'leave' }
  | { t: 'kick'; id: string } | { t: 'addbot' }
  | { t: 'chat'; text: string }
  | { t: 'react'; emoji: string }
  | { t: 'ready' }
  | { t: 'clue'; text: string }
  | { t: 'vote'; id: string }
  | { t: 'guess'; text: string }
  | { t: 'text'; step: number; text: string }
  | { t: 'draw'; step: number; data: string | null }
  | { t: 'next' }

export type ServerMsg =
  | { t: 'view'; v: RoomView }
  | { t: 'chats'; list: ChatMsg[] }
  | { t: 'chat'; m: ChatMsg }
  | { t: 'react'; id: string; emoji: string }
  | { t: 'err'; code: string; msg: string }

import type { ClientMsg, GameView, ServerMsg, Settings } from '../shared/types.ts'
import type { Rng } from './util.ts'

export interface GameCtx {
  now: number
  rng: Rng
  settings: Settings
  /** Đã mất mạng đủ lâu, ván không nên chờ nữa. */
  absent(id: string): boolean
  isBot(id: string): boolean
  toAll(m: ServerMsg): void
}

export interface BaseState { gameId: string; phase: string; order: string[]; deadline: number | null }
export interface Duty { key: string; min: number; max: number }

/** Một game cắm thêm vào phòng. Đăng ký ở games.ts, không cần sửa room.ts. */
export interface GameModule<S extends BaseState> {
  start(gameId: string, ids: string[], c: GameCtx): S
  act(g: S, id: string, m: ClientMsg, c: GameCtx): void
  /** Chạy mọi việc tới hạn. */
  settle(g: S, c: GameCtx): void
  view(g: S, id: string): GameView
  /** Chủ phòng bấm "Qua bước này". Không có thì nút không tác dụng. */
  skip?(g: S, c: GameCtx): void
  duty?(g: S, id: string): Duty | null
  bot?(g: S, id: string, c: GameCtx): void
  /** Mốc thời gian cần gọi lại settle, ngoài deadline. */
  wake?(g: S, now: number): number | null
  /** Game thời gian thực: gửi khung hình nhẹ thay cho toàn bộ trạng thái khi `rev` không đổi. */
  frame?(g: S, id: string, now: number): ServerMsg
  rev?(g: S): number
}

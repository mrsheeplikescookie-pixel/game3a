import {
  DEFAULT_SETTINGS, MAX_PLAYERS, MIN_PLAYERS, type ChatMsg, type ClientMsg, type RoomView, type ServerMsg, type Settings,
} from '../shared/types.ts'
import { advanceSketch, GRACE_MS, settleSketch, startSketch, submitSketch, viewSketch, type SketchState } from './sketch.ts'
import { advanceSpy, settleSpy, spyAction, startSpy, viewSpy, type Ctx, type SpyState } from './spy.ts'
import { clip, GameError, type Rng } from './util.ts'
import { PAIRS } from './words.ts'

interface Player {
  id: string
  token: string
  name: string
  face: number
  avatar: string | null
  online: boolean
  offlineAt: number
}

export interface RoomState {
  code: string
  host: string
  players: Player[]
  settings: Settings
  game: SpyState | SketchState | null
  usedPairs: number[]
  chats: ChatMsg[]
  chatSeq: number
  /** Lần cuối có người thao tác, dùng để tính hạn xóa phòng. */
  touched: number
}

/** Mất mạng ngắn hơn mức này (tải lại trang, chuyển Wi-Fi) chưa bị coi là vắng. */
export const ABSENT_MS = 8000
export const ROOM_TTL_MS = 24 * 3600_000
const MAX_PEOPLE = 40
const IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/
export const REACTIONS = ['😂', '🤣', '😱', '🔥', '👏', '💩', '❤️', '🤡']

export interface Outbox {
  send(to: string, m: ServerMsg): void
  saveImage(id: string, data: string): void
  dropImages(ids: string[]): void
}

export function newRoom(code: string, now: number): RoomState {
  return {
    code, host: '', players: [], settings: { ...DEFAULT_SETTINGS }, game: null, usedPairs: [], chats: [], chatSeq: 0,
    touched: now,
  }
}

const num = (v: unknown, min: number, max: number, old: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : old

export class Room {
  constructor(
    public s: RoomState, private out: Outbox, private rng: Rng = Math.random,
    private uid: () => string = () => crypto.randomUUID(),
  ) {}

  private player(id: string) { return this.s.players.find(p => p.id === id) }

  private ctx(now: number): Ctx {
    return { now, absent: id => { const p = this.player(id); return !p || (!p.online && now - p.offlineAt >= ABSENT_MS) } }
  }

  join(token: string, name: string, face: number, now: number): string {
    this.s.touched = now
    let p = this.s.players.find(x => x.token === token)
    if (!p) {
      if (this.s.players.length >= MAX_PEOPLE) {
        const gone = this.s.players.find(x => !x.online && !this.inGame(x.id))
        if (!gone) throw new GameError('Phòng đã đầy.')
        this.remove(gone.id)
      }
      p = { id: this.uid().slice(0, 8), token, name: '', face: 0, avatar: null, online: true, offlineAt: 0 }
      this.s.players.push(p)
    }
    p.name = clip(name, 5000) || 'Người ẩn danh'
    p.face = num(face, 0, 999, 0)
    p.online = true
    if (!this.player(this.s.host)) this.s.host = p.id
    return p.id
  }

  private inGame(id: string) { return !!this.s.game?.order.includes(id) }

  private remove(id: string) {
    const p = this.player(id)
    if (!p) return
    if (p.avatar) this.out.dropImages([p.avatar])
    this.s.players = this.s.players.filter(x => x.id !== id)
  }

  setOffline(id: string, now: number) {
    const p = this.player(id)
    if (p?.online) { p.online = false; p.offlineAt = now }
  }

  /** Chạy mọi việc tới hạn. Gọi sau mỗi tin nhắn và mỗi lần báo giờ. */
  tick(now: number) {
    const ctx = this.ctx(now)
    if (ctx.absent(this.s.host)) {
      const next = this.s.players.find(p => p.online)
      if (next) this.s.host = next.id
    }
    const g = this.s.game
    if (g?.kind === 'spy') settleSpy(g, ctx)
    else if (g) settleSketch(g, ctx)
  }

  /** Thời điểm gần nhất cần gọi lại `tick`. */
  nextWake(now: number): number {
    const times = [this.s.touched + ROOM_TTL_MS]
    const g = this.s.game
    // Phòng không còn ai thì không cần chạy đồng hồ, ván đứng yên chờ người quay lại.
    if (g?.deadline && this.s.players.some(p => p.online || now - p.offlineAt < ABSENT_MS)) {
      times.push(g.deadline + (g.kind === 'sketch' ? GRACE_MS : 0))
    }
    for (const p of this.s.players) {
      if (!p.online && now - p.offlineAt < ABSENT_MS) times.push(p.offlineAt + ABSENT_MS)
    }
    return Math.max(now + 50, Math.min(...times))
  }

  expired(now: number) { return !this.s.players.some(p => p.online) && now - this.s.touched >= ROOM_TTL_MS }

  handle(id: string, m: ClientMsg, now: number) {
    const p = this.player(id)
    if (!p) return
    this.s.touched = now
    const g = this.s.game
    const ctx = this.ctx(now)
    const isHost = this.s.host === id
    switch (m.t) {
      case 'profile':
        p.name = clip(m.name, 5000) || p.name
        p.face = num(m.face, 0, 999, p.face)
        break
      case 'avatar': {
        if (m.data !== null && !this.validImage(m.data, 90_000)) throw new GameError('Ảnh đại diện không hợp lệ.')
        if (p.avatar) this.out.dropImages([p.avatar])
        p.avatar = m.data === null ? null : this.store(m.data)
        break
      }
      case 'settings': if (isHost && !g) this.applySettings(m.s); break
      case 'start': if (isHost) this.start(now); break
      case 'stop': if (isHost) this.endGame(); break
      case 'skip':
        if (isHost && g?.kind === 'spy' && g.phase !== 'over') advanceSpy(g, now)
        else if (isHost && g?.kind === 'sketch' && g.phase === 'work') advanceSketch(g, now)
        break
      case 'next': if (isHost && g?.kind === 'sketch' && g.phase === 'reveal') advanceSketch(g, now); break
      case 'leave':
        if (this.inGame(id)) { p.online = false; p.offlineAt = now - ABSENT_MS } else this.remove(id)
        break
      case 'kick': if (isHost && m.id !== id && !this.inGame(m.id) && !this.player(m.id)?.online) this.remove(m.id); break
      case 'chat': this.chat(p, m.text); break
      case 'react':
        if (REACTIONS.includes(m.emoji)) for (const x of this.s.players) this.out.send(x.id, { t: 'react', id, emoji: m.emoji })
        break
      case 'ready': case 'clue': case 'vote': case 'guess':
        if (g?.kind === 'spy') spyAction(g, id, 'text' in m ? { ...m, text: clip(m.text, 200) } : m, ctx)
        break
      case 'text':
        if (g?.kind === 'sketch') submitSketch(g, id, m.step, 'text', clip(m.text, 200), ctx)
        break
      case 'draw': {
        if (g?.kind !== 'sketch') break
        if (m.data !== null && !this.validImage(m.data, 700_000)) throw new GameError('Tranh không gửi được, thử lại.')
        const img = m.data === null ? null : this.uid()
        if (submitSketch(g, id, m.step, 'draw', img, ctx) && img) this.out.saveImage(img, m.data!)
        break
      }
    }
  }

  private validImage(d: unknown, max: number): d is string { return typeof d === 'string' && d.length <= max && IMAGE.test(d) }

  private store(data: string) {
    const id = this.uid()
    this.out.saveImage(id, data)
    return id
  }

  private applySettings(x: Partial<Settings>) {
    const s = this.s.settings
    if (x.game === 'spy' || x.game === 'sketch') s.game = x.game
    if (x.spyMode === 'near' || x.spyMode === 'blank') s.spyMode = x.spyMode
    if (x.spies === 1 || x.spies === 2) s.spies = x.spies
    s.describeSec = num(x.describeSec, 15, 180, s.describeSec)
    s.discussSec = num(x.discussSec, 15, 300, s.discussSec)
    s.voteSec = num(x.voteSec, 10, 120, s.voteSec)
    s.writeSec = num(x.writeSec, 15, 180, s.writeSec)
    s.drawSec = num(x.drawSec, 15, 300, s.drawSec)
    s.guessSec = num(x.guessSec, 15, 180, s.guessSec)
    if (typeof x.onlyCustom === 'boolean') s.onlyCustom = x.onlyCustom
    if (Array.isArray(x.customPairs)) {
      s.customPairs = x.customPairs.slice(0, 200)
        .map(q => [clip(q?.[0], 60), clip(q?.[1], 60)] as [string, string]).filter(q => q[0] && q[1] && q[0] !== q[1])
    }
  }

  private start(now: number) {
    const g = this.s.game
    if (g && !(g.phase === 'over' || g.phase === 'done')) return
    const ids = this.s.players.filter(p => p.online).slice(0, MAX_PLAYERS).map(p => p.id)
    if (ids.length < MIN_PLAYERS) throw new GameError(`Cần ít nhất ${MIN_PLAYERS} người để bắt đầu.`)
    this.endGame()
    const gameId = this.uid().slice(0, 8)
    this.s.game = this.s.settings.game === 'spy'
      ? startSpy(gameId, ids, this.s.settings, this.pickPair(), now, this.rng)
      : startSketch(gameId, ids, this.s.settings, now, this.rng)
  }

  private pickPair(): readonly [string, string] {
    const { customPairs, onlyCustom } = this.s.settings
    if (customPairs.length && (onlyCustom || this.rng() < 0.4)) return customPairs[Math.floor(this.rng() * customPairs.length)]
    let free = PAIRS.map((_, i) => i).filter(i => !this.s.usedPairs.includes(i))
    if (!free.length) { this.s.usedPairs = []; free = PAIRS.map((_, i) => i) }
    const i = free[Math.floor(this.rng() * free.length)]
    this.s.usedPairs.push(i)
    return PAIRS[i]
  }

  private endGame() {
    const g = this.s.game
    if (g?.kind === 'sketch') this.out.dropImages(g.books.flatMap(b => b.pages.flatMap(p => p.img ?? [])))
    this.s.game = null
    this.s.players = this.s.players.filter(p => p.online || Date.now() - p.offlineAt < ROOM_TTL_MS)
  }

  /** Người đã bị sa thải chỉ nói chuyện được với nhau tới hết ván. */
  private isGhost(id: string) {
    const g = this.s.game
    return g?.kind === 'spy' && g.phase !== 'over' && g.order.includes(id) && !g.alive.includes(id)
  }

  private chat(p: Player, raw: string) {
    const text = clip(raw, 500)
    if (!text) return
    const m: ChatMsg = { n: ++this.s.chatSeq, id: p.id, name: p.name, text, ghost: this.isGhost(p.id) }
    this.s.chats.push(m)
    if (this.s.chats.length > 100) this.s.chats.shift()
    for (const x of this.s.players) if (!m.ghost || this.isGhost(x.id)) this.out.send(x.id, { t: 'chat', m })
  }

  chatsFor(id: string) { return this.s.chats.filter(m => !m.ghost || this.isGhost(id)) }

  view(id: string, now: number): RoomView {
    const g = this.s.game
    return {
      code: this.s.code, me: id, host: this.s.host, now, deadline: g?.deadline ?? null,
      players: this.s.players.map(p => ({
        id: p.id, name: p.name, face: p.face, avatar: p.avatar, online: p.online, playing: this.inGame(p.id),
      })),
      settings: this.s.settings,
      game: !g ? null : g.kind === 'spy' ? viewSpy(g, id) : viewSketch(g, id),
    }
  }
}

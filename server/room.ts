import { THROWS,
  DEFAULT_SETTINGS, MAX_PLAYERS, MIN_PLAYERS, type ChatMsg, type ClientMsg, type RoomView, type ServerMsg, type Settings,
} from '../shared/types.ts'
import { advanceSketch, GRACE_MS, settleSketch, startSketch, submitSketch, viewSketch, type SketchState } from './sketch.ts'
import { advanceSpy, settleSpy, spyAction, startSpy, viewSpy, type Ctx, type SpyState } from './spy.ts'
import { BOT_NAMES, botClue, botDuty, botGuess, botSentence, botTalk, botVote, promptFor } from './bots.ts'
import { doodle } from './doodle.ts'
import { MODULES, type ModState } from './games.ts'
import type { Duty, GameCtx } from './module.ts'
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
  bot?: boolean
  /** Việc bot sắp làm và thời điểm làm. */
  plan?: { key: string; at: number }
}

export interface RoomState {
  code: string
  host: string
  players: Player[]
  settings: Settings
  game: SpyState | SketchState | ModState | null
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

  /** Lần ném gần nhất của từng người, để không ai ném liên tục. */
  private thrown = new Map<string, number>()

  private player(id: string) { return this.s.players.find(p => p.id === id) }

  private modCtx(now: number): GameCtx {
    return {
      ...this.ctx(now), rng: this.rng, settings: this.s.settings, isBot: id => !!this.player(id)?.bot,
      toAll: m => { for (const p of this.s.players) if (!p.bot) this.out.send(p.id, m) },
    }
  }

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
      const next = this.s.players.find(p => p.online && !p.bot)
      if (next) this.s.host = next.id
    }
    const g = this.s.game
    if (g?.kind === 'spy') settleSpy(g, ctx)
    else if (g?.kind === 'sketch') settleSketch(g, ctx)
    else if (g && this.watched(now)) MODULES[g.kind]!.settle(g, this.modCtx(now))
    if (g && this.watched(now)) this.runBots(g, ctx)
  }

  /** Còn người thật trong phòng (hoặc vừa rớt mạng). Chỉ còn bot thì ván đứng yên. */
  private watched(now: number) {
    return this.s.players.some(p => !p.bot && (p.online || now - p.offlineAt < ABSENT_MS))
  }

  private duty(g: NonNullable<RoomState['game']>, id: string): Duty | null {
    return g.kind === 'spy' || g.kind === 'sketch' ? botDuty(g, id) : MODULES[g.kind]!.duty?.(g, id) ?? null
  }

  private runBots(g: NonNullable<RoomState['game']>, ctx: Ctx) {
    const bots = this.s.players.filter(p => p.bot)
    for (const p of bots) {
      const duty = this.duty(g, p.id)
      if (duty && p.plan?.key === duty.key && ctx.now >= p.plan.at) {
        // Làm hụt thì lát sau thử lại, không lặp dồn dập.
        p.plan.at = ctx.now + 700
        this.botAct(g, p, ctx)
      }
    }
    // Bot nộp bài cuối cùng thì ván sang bước mới ngay, không chờ hết giờ.
    if (g.kind !== 'spy' && g.kind !== 'sketch') MODULES[g.kind]!.settle(g, this.modCtx(ctx.now))
    // Hẹn giờ sau khi mọi bot đã làm xong, vì việc của bot này có thể mở lượt cho bot khác.
    for (const p of bots) {
      const duty = this.duty(g, p.id)
      if (!duty) p.plan = undefined
      else if (p.plan?.key !== duty.key) {
        const at = ctx.now + duty.min + this.rng() * (duty.max - duty.min)
        p.plan = { key: duty.key, at: Math.min(at, Math.max(ctx.now, (g.deadline ?? Infinity) - 1000)) }
      }
    }
  }

  private botAct(g: NonNullable<RoomState['game']>, p: Player, ctx: Ctx) {
    const { id } = p
    if (g.kind !== 'spy' && g.kind !== 'sketch') MODULES[g.kind]!.bot?.(g, id, this.modCtx(ctx.now))
    else if (g.kind === 'sketch') {
      if (g.step % 2 === 0) submitSketch(g, id, g.step, 'text', botSentence(this.rng), ctx)
      else submitSketch(g, id, g.step, 'draw', this.store(doodle(promptFor(g, id), this.rng)), ctx)
    } else if (g.phase === 'describe') spyAction(g, id, { t: 'clue', text: botClue(g, id, this.rng) }, ctx)
    else if (g.phase === 'vote') spyAction(g, id, { t: 'vote', id: botVote(g, id, this.rng) }, ctx)
    else if (g.phase === 'guess') spyAction(g, id, { t: 'guess', text: botGuess(g, id, this.rng) }, ctx)
    else {
      const talk = g.phase === 'discuss' ? botTalk(g, id, x => this.player(x)?.name ?? '', this.rng) : null
      if (talk) this.chat(p, talk)
      spyAction(g, id, { t: 'ready' }, ctx)
    }
  }

  private addBot() {
    if (this.s.players.filter(p => p.online).length >= MAX_PLAYERS) throw new GameError(`Phòng đã đủ ${MAX_PLAYERS} người chơi.`)
    const names = BOT_NAMES.filter(n => !this.s.players.some(p => p.name === `Bot ${n}`))
    const id = this.uid().slice(0, 8)
    this.s.players.push({
      // Mã bí mật ngẫu nhiên và không gửi cho ai, nên không người nào chiếm được chỗ của bot.
      id, token: `bot:${this.uid()}`, name: `Bot ${names[Math.floor(this.rng() * names.length)] ?? id}`, face: Math.floor(this.rng() * 240),
      avatar: null, online: true, offlineAt: 0, bot: true,
    })
  }

  /** Thời điểm gần nhất cần gọi lại `tick`. */
  nextWake(now: number): number {
    const times = [this.s.touched + ROOM_TTL_MS]
    const g = this.s.game
    // Phòng không còn ai thì không cần chạy đồng hồ, ván đứng yên chờ người quay lại.
    if (this.watched(now)) for (const p of this.s.players) if (p.plan) times.push(p.plan.at)
    if (g?.deadline && this.watched(now)) {
      times.push(g.deadline + (g.kind === 'sketch' ? GRACE_MS : 0))
    }
    if (g && g.kind !== 'spy' && g.kind !== 'sketch' && this.watched(now)) {
      const w = MODULES[g.kind]!.wake?.(g, now)
      if (w) times.push(w)
    }
    for (const p of this.s.players) {
      if (!p.online && now - p.offlineAt < ABSENT_MS) times.push(p.offlineAt + ABSENT_MS)
    }
    return Math.max(now + 50, Math.min(...times))
  }

  /** Khung hình nhẹ cho game thời gian thực, null nếu phải gửi đủ trạng thái. */
  frame(id: string, now: number): ServerMsg | null {
    const g = this.s.game
    return g && g.kind !== 'spy' && g.kind !== 'sketch' && g.phase === 'play' ? MODULES[g.kind]!.frame?.(g, id, now) ?? null : null
  }

  /** Đổi giá trị khi trạng thái chung thay đổi, để biết lúc nào chỉ cần gửi khung hình. */
  stamp(): string {
    const g = this.s.game
    if (!g || g.kind !== 'hunt') return ''
    return [g.gameId, g.phase, MODULES.hunt!.rev!(g), this.s.host, this.s.players.map(p => (p.online ? 1 : 0)).join('')].join()
  }

  /** Ván đang chạy theo từng giây: lưu xuống đĩa thưa hơn. */
  get live() { const g = this.s.game; return !!g && ['bomb', 'slack', 'hunt'].includes(g.kind) && g.phase === 'play' }

  expired(now: number) { return !this.s.players.some(p => p.online && !p.bot) && now - this.s.touched >= ROOM_TTL_MS }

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
        else if (isHost && g && g.kind !== 'spy' && g.kind !== 'sketch') MODULES[g.kind]!.skip?.(g, this.modCtx(now))
        break
      case 'next': if (isHost && g?.kind === 'sketch' && g.phase === 'reveal') advanceSketch(g, now); break
      case 'leave':
        if (this.inGame(id)) { p.online = false; p.offlineAt = now - ABSENT_MS } else this.remove(id)
        break
      case 'addbot': if (isHost && !g) this.addBot(); break
      case 'kick': {
        const x = this.player(m.id)
        if (isHost && x && x.id !== id && !this.inGame(x.id) && (x.bot || !x.online)) this.remove(x.id)
        break
      }
      case 'chat': this.chat(p, m.text); break
      case 'react':
        if (REACTIONS.includes(m.emoji)) for (const x of this.s.players) this.out.send(x.id, { t: 'react', id, emoji: m.emoji })
        break
      case 'throw': {
        const x = this.player(m.to)
        if (!x || x.id === id || !THROWS.includes(m.item) || now - (this.thrown.get(id) ?? -1e9) < 350) break
        this.thrown.set(id, now)
        // Bot hay ném trả.
        const back = x.bot && Math.random() < 0.6 ? THROWS[Math.floor(Math.random() * THROWS.length)] : undefined
        for (const y of this.s.players) this.out.send(y.id, { t: 'throw', id, to: x.id, item: m.item, back })
        break
      }
      case 'ready': case 'clue': case 'vote': case 'guess':
        if (g?.kind === 'spy') spyAction(g, id, 'text' in m ? { ...m, text: clip(m.text, 200) } : m, ctx)
        else if (g && g.kind !== 'sketch') MODULES[g.kind]!.act(g, id, m, this.modCtx(now))
        break
      case 'place': case 'reroll': case 'word': case 'type': case 'hold': case 'cough': case 'move': case 'use':
        if (g && g.kind !== 'spy' && g.kind !== 'sketch') MODULES[g.kind]!.act(g, id, m, this.modCtx(now))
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
    if (x.game === 'spy' || x.game === 'sketch' || (typeof x.game === 'string' && Object.hasOwn(MODULES, x.game))) s.game = x.game
    if (x.spyMode === 'near' || x.spyMode === 'blank') s.spyMode = x.spyMode
    if (x.spies === 1 || x.spies === 2) s.spies = x.spies
    s.describeSec = num(x.describeSec, 15, 180, s.describeSec)
    s.discussSec = num(x.discussSec, 15, 300, s.discussSec)
    s.voteSec = num(x.voteSec, 10, 120, s.voteSec)
    s.writeSec = num(x.writeSec, 15, 180, s.writeSec)
    s.drawSec = num(x.drawSec, 15, 300, s.drawSec)
    s.guessSec = num(x.guessSec, 15, 180, s.guessSec)
    s.rankWriteSec = num(x.rankWriteSec, 20, 180, s.rankWriteSec)
    s.rankSortSec = num(x.rankSortSec, 30, 300, s.rankSortSec)
    if (typeof x.rankTopic === 'string') s.rankTopic = clip(x.rankTopic, 200)
    s.bombSec = num(x.bombSec, 5, 15, s.bombSec)
    s.bombLives = num(x.bombLives, 1, 5, s.bombLives)
    s.slackSec = num(x.slackSec, 30, 120, s.slackSec)
    s.huntMin = num(x.huntMin, 3, 10, s.huntMin)
    if (typeof x.onlyCustom === 'boolean') s.onlyCustom = x.onlyCustom
    if (Array.isArray(x.customPairs)) {
      s.customPairs = x.customPairs.slice(0, 200)
        .map(q => [clip(q?.[0], 60), clip(q?.[1], 60)] as [string, string]).filter(q => q[0] && q[1] && q[0] !== q[1])
    }
  }

  private start(now: number) {
    const g = this.s.game
    if (g && !(g.phase === 'over' || g.phase === 'done')) return
    const ids = this.s.players.filter(p => p.online).sort((a, b) => Number(!!a.bot) - Number(!!b.bot)).slice(0, MAX_PLAYERS).map(p => p.id)
    if (ids.length < MIN_PLAYERS) throw new GameError(`Cần ít nhất ${MIN_PLAYERS} người để bắt đầu.`)
    this.endGame()
    const gameId = this.uid().slice(0, 8)
    const mod = MODULES[this.s.settings.game]
    this.s.game = mod ? mod.start(gameId, ids, this.modCtx(now)) as ModState : this.s.settings.game === 'spy'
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
        id: p.id, name: p.name, face: p.face, avatar: p.avatar, online: p.online, playing: this.inGame(p.id), bot: !!p.bot,
      })),
      settings: this.s.settings,
      game: !g ? null : g.kind === 'spy' ? viewSpy(g, id) : g.kind === 'sketch' ? viewSketch(g, id) : MODULES[g.kind]!.view(g, id),
    }
  }
}

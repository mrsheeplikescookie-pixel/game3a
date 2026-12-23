/// <reference types="@cloudflare/workers-types/experimental" />
import { DurableObject } from 'cloudflare:workers'
import { DEFAULT_SETTINGS, type ClientMsg, type ServerMsg } from '../shared/types.ts'
import { newRoom, Room, type Outbox, type RoomState } from './room.ts'
import { GameError } from './util.ts'

interface Env { ROOMS: DurableObjectNamespace<RoomObject> }

const MAX_MESSAGE = 800_000

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const m = new URL(req.url).pathname.match(/^\/room\/([A-Z0-9]{5})\/(ws|img\/[\w-]{36})$/)
    if (!m) return new Response('ok')
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req as never) as never
  },
}

export class RoomObject extends DurableObject<Env> implements Outbox {
  private room: Room | null = null
  private stamp = ''
  private savedAt = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.blockConcurrencyWhile(async () => {
      const s = await ctx.storage.get<RoomState>('state')
      if (!s) return
      // Phòng tạo từ bản cũ chưa có cài đặt của game mới.
      s.settings = { ...DEFAULT_SETTINGS, ...s.settings }
      this.room = new Room(s, this)
      // Máy chủ có thể vừa khởi động lại: ai không còn kết nối thì tính là vừa rời đi.
      const live = new Set(ctx.getWebSockets().map(w => this.idOf(w)))
      for (const p of s.players) if (!p.bot && !live.has(p.id)) this.room.setOffline(p.id, Date.now())
    })
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  private idOf(ws: WebSocket): string | null { return (ws.deserializeAttachment() as { id: string } | null)?.id ?? null }

  send(to: string, m: ServerMsg) {
    const text = JSON.stringify(m)
    for (const ws of this.ctx.getWebSockets()) if (this.idOf(ws) === to) this.raw(ws, text)
  }
  private raw(ws: WebSocket, text: string) { try { ws.send(text) } catch { /* kết nối vừa đóng */ } }
  saveImage(id: string, data: string) { void this.ctx.storage.put(`img:${id}`, data) }
  dropImages(ids: string[]) { for (const id of ids) void this.ctx.storage.delete(`img:${id}`) }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url)
    if (url.pathname.endsWith('/ws')) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cần WebSocket', { status: 426 })
      const pair = new WebSocketPair()
      this.ctx.acceptWebSocket(pair[1])
      return new Response(null, { status: 101, webSocket: pair[0] })
    }
    const data = await this.ctx.storage.get<string>(`img:${url.pathname.split('/').pop()}`)
    const headers = { 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' }
    if (!data) return new Response('Không có ảnh', { status: 404, headers })
    const [head, body] = data.split(',')
    return new Response(Uint8Array.from(atob(body), c => c.charCodeAt(0)), {
      headers: { ...headers, 'Content-Type': head.slice(5, head.indexOf(';')), 'Cache-Control': 'private, max-age=86400, immutable' },
    })
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) return ws.close(1009, 'Tin quá lớn')
    let m: ClientMsg
    try { m = JSON.parse(raw) } catch { return }
    const now = Date.now()
    try {
      if (m.t === 'join') this.join(ws, m, now)
      else {
        const id = this.idOf(ws)
        if (!id || !this.room) return
        this.room.handle(id, m, now)
        if (m.t === 'leave') { ws.serializeAttachment(null); ws.close(1000, 'Rời phòng') }
      }
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e)
      this.raw(ws, JSON.stringify({ t: 'err', code: 'game', msg: e instanceof GameError ? e.message : 'Có lỗi, thử lại nhé.' }))
    }
    // Tin di chuyển tới rất dày: chờ nhịp kế tiếp rồi gửi một thể.
    if (this.room?.live && this.timer && (m.t === 'move' || m.t === 'use' || m.t === 'type')) return
    await this.sync(now)
  }

  private join(ws: WebSocket, m: Extract<ClientMsg, { t: 'join' }>, now: number) {
    const code = this.ctx.id.name ?? ''
    const fail = (c: string, msg: string) => { this.raw(ws, JSON.stringify({ t: 'err', code: c, msg })); ws.close(4000, c) }
    if (typeof m.token !== 'string' || m.token.length < 16 || m.token.length > 80) return fail('bad', 'Không vào được phòng.')
    if (m.create && this.room) return fail('taken', 'Mã phòng đã có người dùng.')
    if (!this.room && !m.create) return fail('missing', 'Phòng này không còn hoặc sai mã.')
    this.room ??= new Room(newRoom(code, now), this)
    const id = this.room.join(m.token, m.name, m.face, now)
    ws.serializeAttachment({ id })
    this.raw(ws, JSON.stringify({ t: 'chats', list: this.room.chatsFor(id) }))
  }

  async webSocketClose(ws: WebSocket) { await this.gone(ws) }
  async webSocketError(ws: WebSocket) { await this.gone(ws) }

  private async gone(ws: WebSocket) {
    const id = this.idOf(ws)
    if (!id || !this.room) return
    const still = this.ctx.getWebSockets().some(w => w !== ws && w.readyState === WebSocket.OPEN && this.idOf(w) === id)
    if (!still) this.room.setOffline(id, Date.now())
    await this.sync(Date.now())
  }

  async alarm() {
    if (!this.room) return
    const now = Date.now()
    if (this.room.expired(now)) {
      this.room = null
      clearTimeout(this.timer)
      await this.ctx.storage.deleteAll()
      return
    }
    await this.sync(now)
  }

  /** Chạy việc tới hạn, báo cho mọi người, lưu lại và đặt lần báo giờ kế tiếp. */
  private async sync(now: number) {
    const room = this.room
    if (!room) return
    room.tick(now)
    const stamp = room.stamp(), light = stamp !== '' && stamp === this.stamp
    this.stamp = stamp
    for (const ws of this.ctx.getWebSockets()) {
      const id = this.idOf(ws)
      if (!id) continue
      const frame = room.frame(id, now)
      if (!light || !frame) this.raw(ws, JSON.stringify({ t: 'view', v: room.view(id, now) }))
      if (frame) this.raw(ws, JSON.stringify(frame))
    }
    const wake = room.nextWake(now), soon = room.live && wake - now < 20_000
    clearTimeout(this.timer)
    this.timer = soon ? setTimeout(() => { this.timer = undefined; void this.sync(Date.now()) }, Math.max(5, wake - now)) : undefined
    // Ván thời gian thực chỉ lưu mỗi 4 giây, đủ để sống lại nếu máy chủ khởi động lại.
    if (room.live && now - this.savedAt < 4000) return
    this.savedAt = now
    await this.ctx.storage.put('state', room.s)
    await this.ctx.storage.setAlarm(soon ? Math.max(wake, now + 5000) : wake)
  }
}

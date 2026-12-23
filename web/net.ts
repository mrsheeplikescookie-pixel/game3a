import { useLayoutEffect, useState } from 'preact/hooks'
import type { HuntFrame } from '../shared/hunt.ts'
import type { ChatMsg, ClientMsg, RoomView, ServerMsg } from '../shared/types.ts'
import { ping } from './sound.ts'

const SERVER = (import.meta.env.VITE_SERVER as string | undefined) || `http://${location.hostname}:8787`
/** Thêm ?me=2 vào địa chỉ để đóng nhiều người chơi trong cùng một trình duyệt. */
const slot = new URLSearchParams(location.search).get('me') ?? ''
const KEY = `giailao${slot}:`

export const local = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem(KEY + k) ?? '') as T } catch { return d } },
  set(k: string, v: unknown) { try { localStorage.setItem(KEY + k, JSON.stringify(v)) } catch { /* bộ nhớ đầy hoặc bị chặn */ } },
  del(k: string) { try { localStorage.removeItem(KEY + k) } catch { /* như trên */ } },
}

export interface Profile { name: string; face: number; avatar: string | null }
export const loadProfile = () => local.get<Profile>('profile', { name: '', face: Math.floor(Math.random() * 240), avatar: null })

let token = local.get('token', '')
if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(20)), b => b.toString(16).padStart(2, '0')).join(''); local.set('token', token) }

interface Pop { key: number; id: string; text: string; kind: 'chat' | 'react'; ghost: boolean; until: number }
interface Store {
  view: RoomView | null
  chats: ChatMsg[]
  pops: Pop[]
  status: 'idle' | 'connecting' | 'online' | 'lost'
  error: string | null
  unread: number
  /** Chữ người khác đang gõ trong Bom Chữ. */
  typing: { id: string; text: string } | null
}

export const store: Store = { view: null, chats: [], pops: [], status: 'idle', error: null, unread: 0, typing: null }
/** Khung hình của Sếp Đi Săn. Tới rất dày nên không làm vẽ lại giao diện. */
export const frames: (HuntFrame & { got: number })[] = []
const subs = new Set<() => void>()
export const emit = () => subs.forEach(f => f())
export function useStore() {
  const [, set] = useState(0)
  useLayoutEffect(() => { const f = () => set(n => n + 1); subs.add(f); f(); return () => void subs.delete(f) }, [])
  return store
}

type Thrown = Extract<ServerMsg, { t: 'throw' }>
let thrown: (m: Thrown) => void = () => {}
export const onThrow = (f: (m: Thrown) => void) => { thrown = f }

let ws: WebSocket | null = null
let code = ''
let create = false
let tries = 0
let retry = 0
let beat = 0
let lastSeen = 0
let offset = 0
let popKey = 0
let errTimer = 0

export const serverNow = () => Date.now() + offset
export const imgUrl = (id: string) => `${SERVER}/room/${code}/img/${id}`

export function fail(msg: string) {
  store.error = msg
  clearTimeout(errTimer)
  errTimer = window.setTimeout(() => { store.error = null; emit() }, 4000)
  emit()
}

export function send(m: ClientMsg): boolean {
  if (ws?.readyState !== WebSocket.OPEN) { fail('Đang nối lại mạng, chờ chút nhé.'); return false }
  ws.send(JSON.stringify(m))
  return true
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ALPHABET[b % ALPHABET.length]).join('')

export function openRoom(c: string | null) {
  close()
  create = c === null
  code = c ?? randomCode()
  tries = 0
  store.chats = []; store.pops = []; store.unread = 0
  connect()
}

export function leaveRoom() {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'leave' }))
  close()
  local.del('last')
  history.replaceState(null, '', location.pathname + location.search)
  store.view = null; store.status = 'idle'
  emit()
}

function close() {
  clearTimeout(retry); clearInterval(beat)
  const old = ws
  ws = null
  old?.close()
}

function pop(id: string, text: string, kind: Pop['kind'], ghost = false) {
  const ms = kind === 'chat' ? 4000 + Math.min(4000, text.length * 50) : 2200
  // Mỗi người chỉ một bong bóng chat, tin mới thay tin cũ.
  store.pops = store.pops.filter(p => p.until > Date.now() && !(kind === 'chat' && p.kind === 'chat' && p.id === id))
  store.pops.push({ key: ++popKey, id, text, kind, ghost, until: Date.now() + ms })
  setTimeout(() => { store.pops = store.pops.filter(p => p.until > Date.now()); emit() }, ms + 30)
}

/** Người xem đang phải làm gì đó trong ván. */
export function needsMe(v: RoomView | null): boolean {
  const g = v?.game
  if (!v || !g || !g.order.includes(v.me)) return false
  if (g.kind === 'sketch') return g.phase === 'work' && !g.submitted.includes(v.me)
  if (g.kind === 'rank') return g.phase === 'write' && !g.written.includes(v.me)
  if (g.kind === 'bomb') return g.turn === v.me
  if (g.kind !== 'spy') return false
  if (g.phase === 'guess') return g.fired.at(-1)?.id === v.me
  if (!g.alive.includes(v.me)) return false
  if (g.phase === 'describe') return g.turn === v.me
  if (g.phase === 'vote') return !g.myVote
  return g.phase === 'peek' && !g.ready.includes(v.me)
}

function connect() {
  clearTimeout(retry); clearInterval(beat)
  store.status = tries ? 'lost' : 'connecting'
  emit()
  const sock = new WebSocket(`${SERVER.replace(/^http/, 'ws')}/room/${code}/ws`)
  ws = sock
  let first = true
  lastSeen = Date.now()
  sock.onopen = () => {
    const p = loadProfile()
    sock.send(JSON.stringify({ t: 'join', token, name: p.name, face: p.face, create }))
  }
  sock.onmessage = e => {
    if (ws !== sock) return
    lastSeen = Date.now()
    if (e.data === 'pong') return
    const m = JSON.parse(e.data) as ServerMsg
    if (m.t === 'frame') { frames.push({ ...m.f, got: performance.now() }); if (frames.length > 10) frames.shift(); return }
    if (m.t === 'throw') { thrown(m); return }
    if (m.t === 'view') {
      const had = needsMe(store.view)
      const was = store.view?.game, is = m.v.game
      if (is?.kind === 'bomb' && !(was?.kind === 'bomb' && was.turn === is.turn)) store.typing = null
      store.view = m.v
      offset = m.v.now - Date.now()
      if (first) {
        first = false; create = false; tries = 0
        store.status = 'online'
        local.set('last', code)
        if (location.hash.slice(1) !== code) history.replaceState(null, '', `#${code}`)
        const avatar = loadProfile().avatar
        if (avatar && !m.v.players.find(p => p.id === m.v.me)?.avatar) send({ t: 'avatar', data: avatar })
      }
      if (!had && needsMe(m.v)) ping('turn')
    } else if (m.t === 'chats') store.chats = m.list
    else if (m.t === 'chat') {
      store.chats = [...store.chats.slice(-99), m.m]
      if (m.m.id !== store.view?.me) { store.unread++; ping('chat') }
      pop(m.m.id, m.m.text, 'chat', m.m.ghost)
    } else if (m.t === 'type') store.typing = { id: m.id, text: m.text }
    else if (m.t === 'react') pop(m.id, m.emoji, 'react')
    else if (m.t === 'err') {
      if (m.code === 'taken') { openRoom(null); return }
      if (m.code === 'missing' || m.code === 'bad') { leaveRoom() }
      fail(m.msg)
    }
    emit()
  }
  sock.onclose = () => {
    if (ws !== sock) return
    tries++
    store.status = 'lost'
    clearInterval(beat)
    retry = window.setTimeout(connect, Math.min(8000, 400 * 1.7 ** Math.min(tries, 7)))
    emit()
  }
  beat = window.setInterval(() => {
    if (Date.now() - lastSeen > 25_000) { sock.close(); if (ws === sock) { ws = null; tries++; connect() } }
    else if (sock.readyState === WebSocket.OPEN) sock.send('ping')
  }, 10_000)
}

/** Vừa mở lại máy hoặc có mạng lại thì nối ngay, không chờ hết giờ đếm. */
function wake() {
  if (!ws || document.hidden) return
  if (ws.readyState === WebSocket.CLOSED) { tries = Math.max(1, tries); connect() }
  else if (ws.readyState === WebSocket.OPEN) ws.send('ping')
}
document.addEventListener('visibilitychange', wake)
window.addEventListener('online', wake)

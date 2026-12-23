import {
  DOOR, FIX_SEC, HIDES, JAIL, JAIL_SEC, LIFT, MACHINES, MH, MW, near, NOISE_MS, PRACTICE_MS, PRINTERS, RESCUE_SEC, sees, SIGHT, solid, SPEED, step, tile,
  type HuntEnt, type HuntFrame, type HuntView, type Spot, type StaffStatus,
} from '../shared/hunt.ts'
import type { BaseState, GameCtx, GameModule } from './module.ts'
import { shuffle, type Rng } from './util.ts'

interface Body extends Spot {
  id: string
  dx: number
  dy: number
  use: boolean
  /** Vừa bấm nút hành động, chưa xử lý. */
  tap: boolean
  hidden: boolean
  stunUntil: number
  safeUntil: number
  noiseAt: number
  jailLeft: number
  goal: (Spot & { until: number; hide?: boolean }) | null
}
export interface HuntState extends BaseState {
  kind: 'hunt'
  phase: 'play' | 'over'
  bosses: string[]
  bodies: Body[]
  status: Record<string, StaffStatus>
  machines: number[]
  fix: number[]
  need: number
  rescue: number
  noise: (Spot & { until: number })[]
  liftAt: number
  last: number
  startAt: number
  practice: boolean
  ready: string[]
  humans: number
  winner: 'boss' | 'staff' | null
  news: { n: number; text: string } | null
  rev: number
}

export const TICK_MS = 66
const BOSS_WAIT = 7000
const CATCH = 0.78

const fields = new Map<number, Int16Array>()
/** Số ô phải đi từ mọi chỗ tới ô đích. Bản đồ cố định nên chỉ tính một lần cho mỗi đích. */
export function field(to: Spot): Int16Array {
  const start = Math.floor(to.y) * MW + Math.floor(to.x)
  let f = fields.get(start)
  if (f) return f
  f = new Int16Array(MW * MH).fill(-1)
  f[start] = 0
  const q = [start]
  for (let i = 0; i < q.length; i++) {
    const p = q[i]
    for (const d of [1, -1, MW, -MW]) {
      const n = p + d
      if (n < 0 || n >= f.length || f[n] >= 0 || solid((n % MW) + 0.5, Math.floor(n / MW) + 0.5)) continue
      f[n] = f[p] + 1
      q.push(n)
    }
  }
  fields.set(start, f)
  return f
}
const far = (from: Spot, to: Spot) => { const d = field(to)[Math.floor(from.y) * MW + Math.floor(from.x)]; return d < 0 ? 999 : d }

function tell(g: HuntState, text: string) { g.news = { n: (g.news?.n ?? 0) + 1, text }; g.rev++ }
const isBoss = (g: HuntState, id: string) => g.bosses.includes(id)
const staff = (g: HuntState) => g.bodies.filter(b => !isBoss(g, b.id))
const active = (g: HuntState) => staff(g).filter(b => g.status[b.id] === 'free')
const fixed = (g: HuntState) => g.fix.filter(x => x >= 1).length
const liftOpen = (g: HuntState, now: number) => fixed(g) >= g.need && now >= g.liftAt
const canFix = (g: HuntState, b: Spot) => g.machines.findIndex((m, i) => g.fix[i] < 1 && near(b, MACHINES[m], 1.35))

function finish(g: HuntState) {
  for (const b of active(g)) g.status[b.id] = 'out'
  for (const b of staff(g)) if (g.status[b.id] === 'jail') g.status[b.id] = 'out'
  const all = staff(g)
  g.winner = all.filter(b => g.status[b.id] === 'safe').length * 2 >= all.length ? 'staff' : 'boss'
  g.phase = 'over'
  g.deadline = null
  g.rev++
}

/** Điều khiển thay cho bot và người rớt mạng, chỉ dựa trên những gì nhân vật đó nhìn thấy. */
function think(g: HuntState, b: Body, now: number, rng: Rng) {
  const boss = isBoss(g, b.id)
  b.use = false
  if (boss) {
    const prey = active(g).filter(s => !s.hidden && now > s.safeUntil && sees(b, s, SIGHT.boss)).sort((p, q) => far(b, p) - far(b, q))[0]
    if (prey) b.goal = { x: prey.x, y: prey.y, until: now + 1200 }
    else if (g.noise.length && !(b.goal && b.goal.until > now)) b.goal = { ...near1(g.noise[g.noise.length - 1]), until: now + 5000 }
    else if (!b.goal || now > b.goal.until || near(b, b.goal, 0.7)) {
      const left = g.machines.filter((_, i) => g.fix[i] < 1)
      const p = fixed(g) >= g.need && rng() < 0.6 ? LIFT[3] : rng() < 0.2 ? { x: DOOR.x, y: DOOR.y - 1 } : near1(MACHINES[left[Math.floor(rng() * left.length)] ?? g.machines[0]])
      b.goal = { ...p, until: now + 9000 }
    }
  } else {
    const foe = g.bodies.find(x => isBoss(g, x.id) && now >= x.stunUntil - 800 && sees(b, x, SIGHT.staff))
    const inLift = tile(b.x, b.y) === 'E'
    if (inLift && liftOpen(g, now)) {
      const friends = active(g).filter(s => s !== b && tile(s.x, s.y) !== 'E' && far(s, LIFT[0]) < 9)
      if (foe && near(foe, b, 4) || !friends.length) b.tap = true
      b.dx = b.dy = 0
      return
    }
    if (b.hidden && b.goal && now < b.goal.until) { b.dx = b.dy = 0; return }
    if (foe && far(b, foe) < 9) {
      if (!b.goal?.hide || now > b.goal.until || far(foe, b.goal) <= far(b, b.goal)) {
        const all = [...HIDES, ...PRINTERS.map(near1), ...MACHINES.map(near1)]
        const best = all.map(p => ({ p, s: far(foe, p) - far(b, p) * 1.15 + rng() * 2 })).sort((p, q) => q.s - p.s)[0].p
        b.goal = { ...best, until: now + 6000, hide: true }
      }
    } else if (b.goal?.hide && near(b, b.goal, 0.45)) {
      if (tile(b.x, b.y) === 'h' && !b.hidden) { b.tap = true; b.goal.until = now + 3000 } else b.goal = null
      b.dx = b.dy = 0
      return
    } else if (!b.goal || now > b.goal.until) {
      const jailed = staff(g).some(s => g.status[s.id] === 'jail')
      const mates = active(g)
      const helper = jailed && mates.sort((p, q) => far(p, { x: DOOR.x, y: DOOR.y - 1 }) - far(q, { x: DOOR.x, y: DOOR.y - 1 }))[0] === b
      if (helper) b.goal = { x: DOOR.x, y: DOOR.y - 1, until: now + 12000 }
      else if (fixed(g) >= g.need) b.goal = { ...LIFT[Math.floor(rng() * LIFT.length)], until: now + 12000 }
      else {
        const left = g.machines.filter((_, i) => g.fix[i] < 1).map(m => near1(MACHINES[m]))
        const p = left.sort((p, q) => far(b, p) - far(b, q))[rng() < 0.7 ? 0 : Math.floor(rng() * left.length)]
        b.goal = p ? { ...p, until: now + 20000 } : null
      }
    }
    if (!foe && (canFix(g, b) >= 0 || (near(b, DOOR, 1.5) && staff(g).some(s => g.status[s.id] === 'jail')))) { b.use = true; b.dx = b.dy = 0; return }
    if (b.goal && near(b, b.goal, 0.3) && !b.goal.hide) b.goal = null
  }
  steer(b)
}
/** Ô đi được sát bên một đồ vật cứng. */
function near1(p: Spot): Spot {
  for (const [dx, dy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) if (!solid(p.x + dx, p.y + dy)) return { x: Math.floor(p.x + dx) + 0.5, y: Math.floor(p.y + dy) + 0.5 }
  return p
}
function steer(b: Body) {
  if (!b.goal) { b.dx = b.dy = 0; return }
  const f = field(b.goal), cx = Math.floor(b.x), cy = Math.floor(b.y), here = f[cy * MW + cx]
  let to: Spot = b.goal
  if (here > 0) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (f[(cy + dy) * MW + cx + dx] === here - 1) { to = { x: cx + dx + 0.5, y: cy + dy + 0.5 }; break }
    // Vào giữa lối trước khi rẽ để không cạ góc tường.
    if (to.x === cx + 0.5 && Math.abs(b.x - to.x) > 0.17) to = { x: to.x, y: cy + 0.5 }
    else if (to.y === cy + 0.5 && Math.abs(b.y - to.y) > 0.17) to = { x: cx + 0.5, y: to.y }
  }
  const dx = to.x - b.x, dy = to.y - b.y, d = Math.hypot(dx, dy)
  b.dx = d < 0.08 ? 0 : dx / d
  b.dy = d < 0.08 ? 0 : dy / d
}

function advance(g: HuntState, c: GameCtx, dt: number) {
  const { now } = c, sec = dt / 1000
  const door = { x: DOOR.x, y: DOOR.y }
  let rescuers = 0
  const fixers = g.fix.map(() => 0)
  for (const b of g.bodies) {
    const boss = isBoss(g, b.id)
    if (!boss && g.status[b.id] !== 'free' && g.status[b.id] !== 'jail') continue
    if (c.isBot(b.id) || c.absent(b.id)) { if (boss || g.status[b.id] === 'free') think(g, b, now, c.rng) }
    if (now < b.stunUntil) { b.tap = false; continue }
    if (b.dx || b.dy) { b.hidden = false; Object.assign(b, step(b, b.dx, b.dy, (boss ? SPEED.boss : SPEED.staff) * sec)) }
    if (boss) {
      const hit = active(g).find(s => now > s.safeUntil && near(b, s, s.hidden ? 1.4 : CATCH) && (!s.hidden || b.tap || c.isBot(b.id) && near(b, s, 0.5)) && sees(b, s, 3))
      b.tap = false
      if (hit) {
        g.status[hit.id] = 'jail'
        Object.assign(hit, JAIL[(g.order.indexOf(hit.id) * 5 + 4) % JAIL.length], { hidden: false, dx: 0, dy: 0, goal: null })
        b.stunUntil = now + 2000
        b.goal = null
        tell(g, `caught:${hit.id}`)
      }
      continue
    }
    if (g.status[b.id] === 'jail') {
      b.tap = false
      b.jailLeft -= sec
      if (b.jailLeft <= 0) { g.status[b.id] = 'out'; tell(g, `out:${b.id}`) }
      continue
    }
    if (b.tap) {
      b.tap = false
      const printer = PRINTERS.find(p => near(b, p, 1.35))
      if (tile(b.x, b.y) === 'E' && liftOpen(g, now)) {
        const inside = active(g).filter(s => tile(s.x, s.y) === 'E')
        for (const s of inside) g.status[s.id] = 'safe'
        g.liftAt = now + 8000
        tell(g, `lift:${inside.map(s => s.id).join(',')}`)
        continue
      } else if (printer && now >= b.noiseAt) {
        b.noiseAt = now + NOISE_MS
        g.noise.push({ ...printer, until: now + 5000 })
        tell(g, `noise:${b.id}`)
      } else if (tile(b.x, b.y) === 'h') b.hidden = !b.hidden
    }
    if (b.use && !b.hidden) {
      const i = canFix(g, b)
      if (i >= 0) fixers[i]++
      else if (near(b, door, 1.5)) rescuers++
    }
  }
  fixers.forEach((n, i) => {
    if (!n) return
    // Thêm người thì nhanh hơn, nhưng mỗi người thêm chỉ được 70%.
    g.fix[i] = Math.min(1, g.fix[i] + (sec / FIX_SEC) * (1 + (n - 1) * 0.7))
    if (g.fix[i] >= 1) tell(g, fixed(g) >= g.need ? 'open:' : 'fixed:')
  })
  const jailed = staff(g).filter(s => g.status[s.id] === 'jail')
  g.rescue = rescuers && jailed.length ? g.rescue + (sec / RESCUE_SEC) * rescuers : 0
  if (g.rescue >= 1) {
    jailed.forEach((s, i) => { g.status[s.id] = 'free'; Object.assign(s, { x: DOOR.x + (i % 3 - 1) * 0.7, y: DOOR.y - 1.2, safeUntil: now + 3500, goal: null }) })
    g.rescue = 0
    tell(g, 'rescue:')
  }
  if (g.noise.some(n => n.until <= now)) g.noise = g.noise.filter(n => n.until > now)
  if (!active(g).length) finish(g)
}

const STARTS: Spot[] = [[20.5, 11.5], [18.5, 12.5], [22.5, 12.5], [20.5, 17.5], [17.5, 17.5], [24.5, 17.5], [15.5, 12.5], [25.5, 11.5], [15.5, 17.5], [26.5, 17.5], [13.5, 11.5], [28.5, 11.5]].map(([x, y]) => ({ x, y }))

const home = (g: { bosses: string[] }, id: string, k: number): Spot => (g.bosses.includes(id) ? { x: 36.5 - g.bosses.indexOf(id), y: 12.5 } : STARTS[k])

/** Hết giờ tập: đưa mọi thứ về như cũ rồi mới tính thật. */
function begin(g: HuntState, c: GameCtx) {
  g.practice = false
  g.startAt = c.now + 3500
  g.deadline = g.startAt + c.settings.huntMin * 60_000
  g.fix = g.fix.map(() => 0)
  g.noise = []
  let k = 0
  for (const b of g.bodies) {
    const boss = isBoss(g, b.id)
    Object.assign(b, home(g, b.id, boss ? 0 : k++), { use: false, tap: false, hidden: false, noiseAt: 0, stunUntil: boss ? g.startAt + BOSS_WAIT : g.startAt })
  }
  tell(g, 'go:')
}

function rehearse(g: HuntState, c: GameCtx, sec: number) {
  for (const b of g.bodies) {
    const boss = isBoss(g, b.id)
    if (c.isBot(b.id) || c.absent(b.id)) continue
    if (b.dx || b.dy) { b.hidden = false; Object.assign(b, step(b, b.dx, b.dy, (boss ? SPEED.boss : SPEED.staff) * sec)) }
    if (!boss && b.tap && tile(b.x, b.y) === 'h') b.hidden = !b.hidden
    b.tap = false
    const i = boss || !b.use || b.hidden ? -1 : canFix(g, b)
    // Sửa thử thì vòng tròn vẫn chạy nhưng máy không bao giờ xong.
    if (i >= 0) g.fix[i] = Math.min(0.95, g.fix[i] + sec / FIX_SEC)
  }
  const people = g.order.filter(id => !c.isBot(id) && !c.absent(id))
  if (g.humans !== people.length) { g.humans = people.length; g.rev++ }
  if (c.now >= g.deadline! || people.every(id => g.ready.includes(id))) begin(g, c)
}

export const hunt: GameModule<HuntState> = {
  start(gameId, ids, c) {
    const mix = shuffle(ids, c.rng), bosses = mix.slice(0, ids.length >= 9 ? 2 : 1), n = ids.length - bosses.length
    const need = Math.min(5, n + 1), until = c.now + PRACTICE_MS, startAt = until + 3500, machines = shuffle(MACHINES.map((_, i) => i), c.rng).slice(0, need + 1).sort((a, b) => a - b)
    let k = 0
    return {
      kind: 'hunt', gameId, phase: 'play', order: ids, bosses, status: Object.fromEntries(ids.filter(id => !bosses.includes(id)).map(id => [id, 'free' as const])),
      bodies: ids.map(id => ({
        id, ...home({ bosses }, id, bosses.includes(id) ? 0 : k++), dx: 0, dy: 0, use: false, tap: false, hidden: false,
        stunUntil: 0, safeUntil: 0, noiseAt: 0, jailLeft: JAIL_SEC, goal: null,
      })),
      machines, fix: machines.map(() => 0), need, rescue: 0, noise: [], liftAt: 0, last: c.now, startAt, practice: true, ready: [], humans: 0, winner: null, news: null, rev: 0,
      deadline: until,
    }
  },
  act(g, id, m) {
    const b = g.bodies.find(x => x.id === id)
    if (!b || g.phase !== 'play') return
    if (m.t === 'move') {
      const x = Number(m.x), y = Number(m.y), d = Math.hypot(x, y)
      if (!Number.isFinite(d)) return
      b.dx = d > 1 ? x / d : x
      b.dy = d > 1 ? y / d : y
    } else if (m.t === 'use') {
      if (m.on && !b.use) b.tap = true
      b.use = !!m.on
    } else if (m.t === 'ready' && g.practice && !g.ready.includes(id)) { g.ready.push(id); g.rev++ }
  },
  settle(g, c) {
    if (g.phase !== 'play') return
    // Chỉ tính khi đủ một nhịp, để tin nhắn dồn dập không làm máy chủ tính thêm.
    if (c.now - g.last < TICK_MS - 12) return
    // Máy chủ vừa ngủ dậy thì không cho nhân vật nhảy cóc.
    const dt = Math.min(200, c.now - g.last)
    g.last = c.now
    if (g.practice) return rehearse(g, c, dt / 1000)
    if (c.now >= g.startAt) advance(g, c, dt)
    if (g.phase === 'play' && c.now >= g.deadline!) finish(g)
  },
  skip(g, c) { if (g.practice) begin(g, c) },
  wake: g => (g.phase === 'play' ? g.last + TICK_MS : null),
  rev: g => g.rev,
  frame(g, id, now) {
    const me = g.bodies.find(b => b.id === id), boss = isBoss(g, id), st = g.status[id]
    // Người đã thoát, bị loại hoặc vào xem thì thấy cả bản đồ.
    const all = !me || st === 'safe' || st === 'out'
    const ents: HuntEnt[] = []
    for (const b of g.bodies) {
      if (g.status[b.id] === 'safe' || g.status[b.id] === 'out') continue
      const seen = all || b.id === id || (sees(me!, b, boss ? SIGHT.boss : SIGHT.staff) && !(boss && b.hidden))
      // Nhân viên luôn biết đồng đội ở đâu, còn sếp thì phải nhìn thấy.
      if (!seen && (boss || isBoss(g, b.id))) continue
      ents.push({ id: b.id, x: +b.x.toFixed(2), y: +b.y.toFixed(2), boss: isBoss(g, b.id), hidden: b.hidden, seen })
    }
    const foe = !boss && !g.practice && st === 'free' ? Math.min(...g.bodies.filter(b => isBoss(g, b.id)).map(b => Math.hypot(b.x - me!.x, b.y - me!.y))) : 99
    const f: HuntFrame = {
      at: now, ents, fix: g.fix.map(x => +x.toFixed(2)), rescue: +g.rescue.toFixed(2),
      jail: Object.fromEntries(staff(g).filter(s => g.status[s.id] === 'jail').map(s => [s.id, Math.ceil(s.jailLeft)])),
      noise: g.noise.map(({ x, y }) => ({ x, y })), danger: +Math.max(0, 1 - foe / 10).toFixed(2), stun: me ? Math.max(0, me.stunUntil - now) : 0, noiseReady: me?.noiseAt ?? 0,
    }
    return { t: 'frame', f }
  },
  view: (g): HuntView => ({
    kind: 'hunt', gameId: g.gameId, phase: g.phase, order: g.order, bosses: g.bosses, status: g.status, machines: g.machines, need: g.need, fixed: fixed(g),
    liftOpen: liftOpen(g, g.last), startAt: g.startAt, practice: g.practice, ready: g.ready, humans: g.humans, winner: g.winner, news: g.news,
  }),
}

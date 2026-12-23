import { newRoom, Room, type Outbox } from '../server/room.ts'
import type { ServerMsg } from '../shared/types.ts'

export const PNG = 'data:image/png;base64,iVBORw0KGgo='

export function makeRoom(n: number) {
  let seed = 7
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let c = 0
  const uid = () => `u${String(++c).padStart(7, '0')}`
  const sent: { to: string; m: ServerMsg }[] = []
  const images = new Map<string, string>()
  const out: Outbox = {
    send: (to, m) => void sent.push({ to, m }),
    saveImage: (id, d) => void images.set(id, d),
    dropImages: ids => ids.forEach(i => images.delete(i)),
  }
  const room = new Room(newRoom('ABCDE', 0), out, rng, uid)
  const ids = Array.from({ length: n }, (_, i) => room.join(`token-${i}`.padEnd(20, 'x'), `Người ${i}`, i, 0))
  return { room, ids, sent, images, token: (i: number) => `token-${i}`.padEnd(20, 'x') }
}

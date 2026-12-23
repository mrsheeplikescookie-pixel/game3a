import { isBoss } from './boss.tsx'
import { local } from './net.ts'

/** Mặc định tắt tiếng: trò này sinh ra để chơi trong văn phòng. */
export const soundOn = () => local.get('sound', false)
export const setSound = (on: boolean) => { local.set('sound', on); if (on) ping('turn') }

let ctx: AudioContext | null = null
export function ping(kind: 'turn' | 'chat') {
  if (!soundOn() || isBoss()) return
  try {
    ctx ??= new AudioContext()
    const notes = kind === 'turn' ? [523, 784] : [660]
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.11
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(kind === 'turn' ? 0.16 : 0.06, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.24)
    })
  } catch { /* trình duyệt chặn âm thanh khi chưa bấm gì */ }
}

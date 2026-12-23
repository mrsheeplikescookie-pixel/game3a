import { isBoss } from './boss.tsx'
import { local } from './net.ts'

/** Mặc định tắt tiếng: trò này sinh ra để chơi trong văn phòng. */
export const soundOn = () => local.get('sound', false)
export const setSound = (on: boolean) => { local.set('sound', on); if (on) ping('turn') }

let ctx: AudioContext | null = null
export function ping(kind: 'turn' | 'chat' | 'tick' | 'bad' | 'boom' | 'throw' | 'splat' | 'step' | 'win' | 'squeak') {
  if (!soundOn() || isBoss()) return
  try {
    ctx ??= new AudioContext()
    const notes = { turn: [523, 784], chat: [660], tick: [980], bad: [220, 185], boom: [110, 70, 50], throw: [300], splat: [160, 90], step: [392, 523, 659], win: [523, 659, 784, 1047, 784, 1047], squeak: [900, 1400] }[kind]
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.11
      o.type = kind === 'bad' || kind === 'boom' ? 'sawtooth' : 'triangle'; o.frequency.value = f
      if (kind === 'throw' || kind === 'squeak') o.frequency.exponentialRampToValueAtTime(f * 3, t + 0.2)
      if (kind === 'splat') o.frequency.exponentialRampToValueAtTime(40, t + 0.2)
      g.gain.setValueAtTime(kind === 'chat' || kind === 'tick' ? 0.06 : 0.16, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.24)
    })
  } catch { /* trình duyệt chặn âm thanh khi chưa bấm gì */ }
}

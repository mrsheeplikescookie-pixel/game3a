import type { PlayerView } from '../shared/types.ts'
import { imgUrl } from './net.ts'

const COLORS = ['#ff8a7a', '#7fb2ff', '#5fd6b4', '#ffd45e', '#c79bff', '#ff9fcb', '#9adf6b', '#ffab5e']
const INK = '#1d2452'
const dot = (x: number, r = 5) => <circle cx={x} cy="44" r={r} fill={INK} />
const line = (d: string) => <path d={d} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
const EYES = [
  () => <>{dot(36)}{dot(64)}</>,
  () => <>{line('M28 46q8-10 16 0')}{line('M56 46q8-10 16 0')}</>,
  () => <>{dot(36)}{line('M56 45h16')}</>,
  () => <><circle cx="36" cy="44" r="11" fill="#fff" /><circle cx="64" cy="44" r="11" fill="#fff" />{dot(39)}{dot(67)}</>,
  () => <>{line('M28 38l14 6')}{line('M72 38l-14 6')}{dot(37, 4)}{dot(63, 4)}</>,
  () => <path d="M22 37h25v10q-12 9-25 0zM53 37h25v10q-12 9-25 0zM47 40h6" fill={INK} stroke={INK} stroke-width="3" />,
]
const MOUTHS = [
  () => line('M36 65q14 13 28 0'),
  () => <path d="M34 62h32q-2 20-16 20t-16-20z" fill={INK} />,
  () => line('M38 70h24'),
  () => <ellipse cx="50" cy="70" rx="7" ry="9" fill={INK} />,
  () => line('M36 72q7-9 14 0t14 0'),
]
export const FACES = COLORS.length * EYES.length * MOUTHS.length

export function Face({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill={COLORS[n % COLORS.length]} />
      {EYES[Math.floor(n / COLORS.length) % EYES.length]()}
      {MOUTHS[Math.floor(n / (COLORS.length * EYES.length)) % MOUTHS.length]()}
    </svg>
  )
}

export function Avatar({ p, size = 52, src }: { p: Pick<PlayerView, 'face' | 'avatar'>; size?: number; src?: string | null }) {
  const url = src ?? (p.avatar ? imgUrl(p.avatar) : null)
  return (
    <span class="avatar" style={{ width: `${size}px`, height: `${size}px` }}>
      {url ? <img src={url} alt="" crossOrigin="anonymous" draggable={false} /> : <Face n={p.face} />}
    </span>
  )
}

/** Cắt vuông ở giữa và thu nhỏ ngay trên máy, ảnh gốc không gửi đi đâu. */
export async function squareImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas')
    c.width = c.height = 192
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192)
    x.imageSmoothingQuality = 'high'
    x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 192, 192)
    return c.toDataURL('image/jpeg', 0.82)
  } finally { URL.revokeObjectURL(url) }
}

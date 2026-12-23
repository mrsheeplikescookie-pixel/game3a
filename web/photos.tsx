import { useEffect, useState } from 'preact/hooks'

const URLS = Object.values(import.meta.glob<string>('./photos/*.webp', { eager: true, query: '?url', import: 'default' }))
const EVERY_MS = 60_000
const start = Math.floor(Math.random() * URLS.length)
const at = () => (start + Math.floor(performance.now() / EVERY_MS)) % URLS.length

/** Khung ảnh treo cố định một góc, mỗi phút đổi một tấm. Thêm ảnh: bỏ file .webp vào web/photos. */
export function PhotoFrame() {
  const [i, set] = useState(at)
  useEffect(() => {
    // Tải trước tấm kế để lúc đổi không bị nháy.
    new Image().src = URLS[(i + 1) % URLS.length]
    const t = setInterval(() => set(at()), 1000)
    return () => clearInterval(t)
  }, [i])
  if (!URLS.length) return null
  const bg = { backgroundImage: `url(${URLS[i]})` }
  return <div class="photo-frame" aria-hidden="true"><div key={i}><i class="blur" style={bg} /><i class="sharp" style={bg} /></div></div>
}

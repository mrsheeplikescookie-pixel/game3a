export const W = 800, H = 600

/** Đổ màu theo vùng liền nhau, chấp nhận viền nét vẽ hơi mờ. */
export function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, hex: string) {
  sx = Math.max(0, Math.min(W - 1, Math.floor(sx))); sy = Math.max(0, Math.min(H - 1, Math.floor(sy)))
  const img = ctx.getImageData(0, 0, W, H), d = img.data
  const n = parseInt(hex.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255
  const i0 = (sy * W + sx) * 4, r = d[i0], g = d[i0 + 1], b = d[i0 + 2]
  if (r === R && g === G && b === B) return
  const seen = new Uint8Array(W * H)
  const ok = (p: number) => !seen[p] && Math.abs(d[p * 4] - r) + Math.abs(d[p * 4 + 1] - g) + Math.abs(d[p * 4 + 2] - b) < 120
  const stack = [sy * W + sx]
  while (stack.length) {
    const p = stack.pop()!
    if (!ok(p)) continue
    const y = Math.floor(p / W)
    let a = p, z = p
    while (a > y * W && ok(a - 1)) a--
    while (z < y * W + W - 1 && ok(z + 1)) z++
    for (let q = a; q <= z; q++) {
      seen[q] = 1
      d[q * 4] = R; d[q * 4 + 1] = G; d[q * 4 + 2] = B
    }
    for (let q = a; q <= z; q++) {
      if (y > 0 && ok(q - W)) stack.push(q - W)
      if (y < H - 1 && ok(q + W)) stack.push(q + W)
    }
  }
  ctx.putImageData(img, 0, 0)
}

export function exportDrawing(c: HTMLCanvasElement): string {
  const png = c.toDataURL('image/png')
  return png.length < 600_000 ? png : c.toDataURL('image/jpeg', 0.8)
}

import type { Rng } from './util.ts'

type Pt = [number, number]
const ring = (x: number, y: number, rx: number, ry = rx): Pt[] =>
  Array.from({ length: 17 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 8), y + ry * Math.sin((i * Math.PI) / 8)])

interface Shape { words: string[]; color: string; lines: Pt[][] }
/** Mỗi hình vẽ trong khung 200 x 200, chọn theo chữ có trong câu (không dấu). */
const SHAPES: Shape[] = [
  { words: ['sep', 'nguoi', 'co', 'ong', 'bac si', 'nhan vien', 'bao ve', 'phong', 'shipper', 'ba', 'anh', 'em', 'ban'], color: '#2f5fe0', lines: [ring(100, 40, 28), [[100, 68], [100, 130]], [[60, 95], [100, 82], [142, 92]], [[70, 185], [100, 130], [132, 185]], ring(90, 36, 3), ring(110, 36, 3), [[88, 50], [100, 56], [112, 50]]] },
  { words: ['meo', 'cho', 'tho', 'khi', 'con'], color: '#ff8c42', lines: [ring(70, 70, 34), [[42, 52], [40, 18], [62, 38]], [[78, 38], [98, 18], [98, 52]], ring(125, 125, 50, 32), [[170, 110], [190, 70], [182, 50]], [[95, 150], [95, 185]], [[150, 150], [150, 185]], ring(60, 66, 3), ring(82, 66, 3)] },
  { words: ['ga', 'vit', 'chim'], color: '#ffd23f', lines: [ring(110, 115, 52, 38), ring(52, 62, 24), [[28, 60], [8, 68], [30, 74]], [[95, 152], [90, 185]], [[125, 152], [128, 185]], ring(48, 56, 3), [[95, 105], [130, 95], [140, 120]]] },
  { words: ['ca', 'bien', 'ho'], color: '#2ec4e6', lines: [ring(90, 100, 62, 36), [[150, 100], [190, 66], [190, 136], [150, 100]], ring(55, 92, 4), [[10, 175], [40, 160], [70, 175], [100, 160], [130, 175], [160, 160], [190, 175]]] },
  { words: ['khung long', 'ran', 'rong', 'ca sau'], color: '#3fa34d', lines: [[[20, 70], [30, 30], [75, 30], [80, 80], [130, 90], [190, 150], [120, 145], [118, 185]], [[80, 80], [70, 140], [72, 185]], [[20, 70], [62, 66]], ring(45, 42, 4), [[85, 78], [95, 60], [105, 82], [118, 66], [126, 88]]] },
  { words: ['xe', 'duong', 'o to', 'giao hang'], color: '#e5383b', lines: [[[15, 130], [15, 95], [55, 90], [75, 55], [135, 55], [155, 90], [188, 98], [188, 130], [15, 130]], ring(55, 135, 18), ring(148, 135, 18), [[105, 55], [105, 90]]] },
  { words: ['nha', 'noc', 'cong ty', 'ngan hang', 'van phong'], color: '#8b5a2b', lines: [[[30, 90], [100, 25], [170, 90]], [[45, 85], [45, 180], [155, 180], [155, 85]], [[85, 180], [85, 130], [115, 130], [115, 180]], ring(70, 110, 10)] },
  { words: ['may in', 'may', 'robot', 'deadline', 'hoa don', 'laptop'], color: '#8a8fa8', lines: [[[25, 80], [175, 80], [175, 145], [25, 145], [25, 80]], [[55, 80], [55, 30], [145, 30], [145, 80]], [[50, 145], [50, 185], [150, 185], [150, 145]], [[70, 48], [130, 48]], [[70, 62], [115, 62]], ring(155, 98, 5)] },
  { words: ['trang', 'dem', 'sao', 'ngu'], color: '#ffd23f', lines: [[[120, 20], [70, 45], [60, 105], [95, 155], [150, 165], [105, 130], [95, 75], [120, 20]], [[160, 50], [176, 50]], [[168, 42], [168, 58]], [[30, 40], [44, 40]], [[37, 33], [37, 47]]] },
  { words: ['troi', 'nang', 'bay', 'mua'], color: '#ffd23f', lines: [ring(100, 100, 38), ...Array.from({ length: 8 }, (_, i): Pt[] => { const a = (i * Math.PI) / 4; return [[100 + 52 * Math.cos(a), 100 + 52 * Math.sin(a)], [100 + 82 * Math.cos(a), 100 + 82 * Math.sin(a)]] })] },
  { words: ['com', 'pho', 'an', 'to', 'banh', 'bun'], color: '#e5383b', lines: [[[25, 95], [45, 155], [155, 155], [175, 95], [25, 95]], [[70, 80], [60, 60], [75, 40]], [[100, 80], [90, 55], [105, 30]], [[130, 80], [120, 60], [135, 40]], [[110, 95], [185, 30]]] },
  { words: ['tra', 'ca phe', 'uong', 'sua', 'bia'], color: '#8b5a2b', lines: [[[55, 60], [70, 180], [130, 180], [145, 60], [55, 60]], [[100, 60], [118, 10]], ring(85, 160, 7), ring(105, 165, 7), ring(116, 148, 7), [[62, 105], [138, 105]]] },
  { words: ['cay', 'sau rieng', 'hoa', 'rung'], color: '#3fa34d', lines: [ring(100, 70, 55, 48), [[90, 115], [88, 185]], [[112, 115], [114, 185]], ring(80, 62, 8), ring(118, 80, 8)] },
  { words: ['yeu', 'cuoi', 'tinh'], color: '#ff7eb6', lines: [[[100, 170], [25, 90], [35, 45], [75, 38], [100, 70], [125, 38], [165, 45], [175, 90], [100, 170]]] },
  { words: ['ma', 'quy'], color: '#8e44ad', lines: [[[45, 180], [45, 80], [70, 35], [130, 35], [155, 80], [155, 180], [132, 160], [100, 182], [70, 160], [45, 180]], ring(82, 85, 8), ring(118, 85, 8), ring(100, 118, 9, 13)] },
]

/** Tranh nguệch ngoạc của bot. SVG do máy chủ tự dựng từ số, không chứa chữ của người chơi. */
export function doodle(bareText: string, rng: Rng): string {
  const t = ` ${bareText} `
  const hit = SHAPES.filter(s => s.words.some(w => t.includes(` ${w} `)))
  const pool = [...hit.sort(() => rng() - 0.5).slice(0, 3)]
  while (pool.length < 2) pool.push(SHAPES[Math.floor(rng() * SHAPES.length)])
  const n = pool.length, cell = 800 / n
  const body = pool.map((s, i) => {
    const k = Math.min(cell / 220, 1.75) * (0.85 + rng() * 0.3)
    const ox = cell * i + (cell - 200 * k) / 2, oy = 300 - 100 * k + (rng() - 0.5) * 90, tilt = (rng() - 0.5) * 0.3
    return s.lines.map((line, li) => {
      const pts = line.map(([x, y]) => {
        const jx = x + (rng() - 0.5) * 9 - 100, jy = y + (rng() - 0.5) * 9 - 100
        return `${(ox + (jx * Math.cos(tilt) - jy * Math.sin(tilt) + 100) * k).toFixed(0)},${(oy + (jx * Math.sin(tilt) + jy * Math.cos(tilt) + 100) * k).toFixed(0)}`
      }).join(' ')
      return `<polyline points="${pts}" fill="${li === 0 && line.length > 5 ? s.color : 'none'}" stroke="#1d2452" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`
    }).join('')
  }).join('')
  return `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#fff"/>${body}</svg>`)}`
}

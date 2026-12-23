import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { needsMe, useStore } from './net.ts'

const SS = 'giailao:boss'
let on = false
try { on = sessionStorage.getItem(SS) === '1' } catch { /* bị chặn bộ nhớ */ }
const subs = new Set<() => void>()
export const isBoss = () => on

const GAME_TITLE = 'Giờ Giải Lao'
const icon = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`
const GAME_ICON = icon('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#ffc93c"/><circle cx="11" cy="14" r="2.5" fill="#1d2452"/><circle cx="21" cy="14" r="2.5" fill="#1d2452"/><path d="M10 20q6 6 12 0" fill="none" stroke="#1d2452" stroke-width="3" stroke-linecap="round"/></svg>')
const WORK_ICON = icon('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3" y="3" width="26" height="26" rx="3" fill="#1e7145"/><path d="M3 12h26M3 20h26M12 3v26" stroke="#fff" stroke-width="2"/></svg>')

function dress() {
  document.title = on ? 'Bao cao doanh thu Q4.xlsx' : GAME_TITLE
  document.querySelector<HTMLLinkElement>('link[rel=icon]')!.href = on ? WORK_ICON : GAME_ICON
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = on ? '#1e7145' : '#ffc93c'
}
export function toggleBoss(v = !on) {
  on = v
  try { sessionStorage.setItem(SS, on ? '1' : '0') } catch { /* như trên */ }
  if (on) (document.activeElement as HTMLElement | null)?.blur()
  dress()
  subs.forEach(f => f())
}
dress()
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); toggleBoss() }
}, true)

export function useBoss() {
  const [, set] = useState(0)
  useLayoutEffect(() => { const f = () => set(n => n + 1); subs.add(f); f(); return () => void subs.delete(f) }, [])
  return on
}

export const PanicButton = () => (
  <button class="panic" onClick={() => toggleBoss(true)} aria-label="Khẩn cấp: hiện màn hình làm việc" title="Sếp tới! (phím Esc)"><span>SẾP!</span></button>
)

const REGIONS = ['Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Nghệ An', 'Huế', 'Đà Nẵng', 'Khánh Hòa', 'Lâm Đồng', 'Bình Dương', 'Đồng Nai', 'TP. Hồ Chí Minh', 'Cần Thơ', 'An Giang', 'Kiên Giang', 'Bắc Ninh', 'Thái Nguyên', 'Thanh Hóa', 'Long An', 'Tây Ninh', 'Vũng Tàu']
const OWNERS = ['Nguyễn T. Hà', 'Trần V. Long', 'Lê M. Anh', 'Phạm Q. Huy']
const COLS = 'ABCDEFGHIJKLMN'.split('')
const ROWS = 42
interface Cell { v: string; f?: string; cls?: string }
const money = (n: number) => Math.round(n).toLocaleString('vi-VN')

function build(): Record<string, Cell> {
  const c: Record<string, Cell> = {}
  c.A1 = { v: 'BÁO CÁO DOANH THU QUÝ 4 THEO KHU VỰC', cls: 'title' }
  c.A2 = { v: 'Đơn vị: nghìn đồng. Số liệu tạm tính, chưa đối soát công nợ', cls: 'note' }
  ;['STT', 'Khu vực', 'Phụ trách', 'Tháng 10', 'Tháng 11', 'Tháng 12', 'Tổng quý', 'Chỉ tiêu', 'Đạt (%)', 'Ghi chú'].forEach((h, i) => { c[`${COLS[i]}4`] = { v: h, cls: 'head' } })
  const sum = [0, 0, 0, 0, 0]
  REGIONS.forEach((r, i) => {
    const row = i + 5
    const m = [0, 1, 2].map(k => 180_000 + ((i * 7919 + k * 3571 + 1237) % 641) * 1310)
    const total = m[0] + m[1] + m[2], goal = 1_350_000 + ((i * 53) % 9) * 60_000, pct = (total / goal) * 100
    c[`A${row}`] = { v: String(i + 1), cls: 'mid' }
    c[`B${row}`] = { v: r }
    c[`C${row}`] = { v: OWNERS[i % 4] }
    m.forEach((x, k) => { c[`${COLS[3 + k]}${row}`] = { v: money(x), cls: 'num' }; sum[k] += x })
    c[`G${row}`] = { v: money(total), f: `=SUM(D${row}:F${row})`, cls: 'num b' }
    c[`H${row}`] = { v: money(goal), cls: 'num' }
    c[`I${row}`] = { v: pct.toFixed(1).replace('.', ','), f: `=ROUND(G${row}/H${row}*100;1)`, cls: `num ${pct >= 100 ? 'good' : pct < 75 ? 'bad' : ''}` }
    if (i % 6 === 2) c[`J${row}`] = { v: 'Chờ xác nhận của kế toán' }
    sum[3] += total; sum[4] += goal
  })
  const t = REGIONS.length + 5
  c[`B${t}`] = { v: 'TỔNG CỘNG', cls: 'sum' }; c[`A${t}`] = { v: '', cls: 'sum' }; c[`C${t}`] = { v: '', cls: 'sum' }
  sum.forEach((x, k) => { c[`${COLS[3 + k]}${t}`] = { v: money(x), f: `=SUM(${COLS[3 + k]}5:${COLS[3 + k]}${t - 1})`, cls: 'num sum' } })
  c[`I${t}`] = { v: ((sum[3] / sum[4]) * 100).toFixed(1).replace('.', ','), f: `=ROUND(G${t}/H${t}*100;1)`, cls: 'num sum' }
  return c
}

export function BossScreen() {
  const { view } = useStore()
  const [cells, setCells] = useState(build)
  const [sel, setSel] = useState('G9')
  const [tab, setTab] = useState(0)
  const [edit, setEdit] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => root.current?.focus(), [])
  const col = COLS.indexOf(sel[0]), row = +sel.slice(1)
  const move = (dc: number, dr: number) => {
    const id = `${COLS[Math.max(0, Math.min(COLS.length - 1, col + dc))]}${Math.max(1, Math.min(ROWS, row + dr))}`
    setSel(id)
    root.current?.querySelector(`[data-c=${id}]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const commit = () => { if (edit !== null) setCells({ ...cells, [sel]: { ...cells[sel], v: edit, f: undefined } }); setEdit(null) }
  const key = (e: KeyboardEvent) => {
    const go: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1], Tab: [1, 0] }
    if (go[e.key]) { e.preventDefault(); commit(); move(...go[e.key]); root.current?.focus() }
    else if (edit === null && e.key === 'Delete') setCells({ ...cells, [sel]: { ...cells[sel], v: '', f: undefined } })
    else if (edit === null && e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setEdit(e.key) }
  }
  const wait = needsMe(view)
  return (
    <div class="boss" ref={root} tabIndex={-1} onKeyDown={key}>
      <div class="b-title"><span class="b-save">Tự động lưu: Bật</span><b>Bao cao doanh thu Q4.xlsx</b><span class="b-save">Đã lưu</span></div>
      <div class="b-tabs">{['Tệp', 'Trang đầu', 'Chèn', 'Bố trí trang', 'Công thức', 'Dữ liệu', 'Xem lại', 'Dạng xem'].map((t, i) => <span class={i === 1 ? 'on' : ''}>{t}</span>)}</div>
      <div class="b-ribbon">
        <div><span class="b-big">Dán</span><small>Bảng tạm</small></div>
        <div><span><i class="b-sel">Calibri</i><i class="b-sel">11</i></span><span><b>B</b> <i>I</i> <u>U</u></span><small>Phông</small></div>
        <div><span class="b-lines"><i /><i /><i /></span><span>Ngắt dòng</span><small>Căn chỉnh</small></div>
        <div><span class="b-sel">Số</span><span>% &nbsp; 000 &nbsp; ,00</span><small>Số</small></div>
        <div><span>Định dạng có điều kiện</span><span>Định dạng dạng bảng</span><small>Kiểu</small></div>
        <div><span>Tự tính tổng</span><span>Sắp xếp và lọc</span><small>Chỉnh sửa</small></div>
      </div>
      <div class="b-bar"><span class="b-name">{sel}</span><i>fx</i><span class="b-formula">{edit ?? cells[sel]?.f ?? cells[sel]?.v ?? ''}</span></div>
      <div class="b-grid">
        <table>
          <thead><tr><th />{COLS.map((c, i) => <th class={i === col ? 'hl' : ''}>{c}</th>)}</tr></thead>
          <tbody>{Array.from({ length: ROWS }, (_, r) => r + 1).map(r => (
            <tr><th class={r === row ? 'hl' : ''}>{r}</th>{COLS.map(c => {
              const id = c + r, x = tab && id === 'A1' ? { ...cells.A1, v: tab === 1 ? 'CHI TIẾT DOANH THU THÁNG 12' : 'THEO DÕI CÔNG NỢ QUÝ 4' } : cells[id]
              return (
                <td data-c={id} class={`${x?.cls ?? ''} ${id === sel ? 'sel' : ''}`} onClick={() => { commit(); setSel(id) }} onDblClick={() => setEdit(x?.v ?? '')}>
                  {id === sel && edit !== null
                    ? <input value={edit} onInput={e => setEdit(e.currentTarget.value)} ref={el => { if (el && document.activeElement !== el) { el.focus(); el.setSelectionRange(99, 99) } }} />
                    : x?.v}
                </td>
              )
            })}</tr>
          ))}</tbody>
        </table>
      </div>
      <div class="b-sheets">{['Tổng hợp', 'Chi tiết T12', 'Công nợ'].map((t, i) => <button class={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{t}</button>)}</div>
      <div class="b-status">
        <span>{wait ? <><i class="b-dot" />Đang tính lại 1 ô</> : 'Sẵn sàng'}</span>
        <button onClick={() => toggleBoss(false)} title="Quay lại (Esc)">100%</button>
      </div>
    </div>
  )
}

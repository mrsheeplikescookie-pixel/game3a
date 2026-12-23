import { useEffect, useRef, useState } from 'preact/hooks'
import type { Book, Page, RoomView, SketchView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { fail, imgUrl, send, serverNow } from '../net.ts'
import { Crew, Dots } from '../crew.tsx'
import { Flow } from '../flow.tsx'
import { HostBar, nameOf } from '../room.tsx'
import { exportDrawing, floodFill, H, W } from './canvas.ts'

const IDEAS = ['Sếp cưỡi khủng long đi họp', 'Con mèo ăn trộm cơm trưa', 'Máy in khóc giữa đêm', 'Ông Táo kẹt xe trên trời', 'Bảo vệ đánh nhau với robot hút bụi', 'Cô kế toán bay bằng tờ hóa đơn', 'Con vịt đi phỏng vấn xin việc', 'Người yêu cũ hóa thành sầu riêng', 'Cả phòng trốn dưới gầm bàn', 'Shipper giao hàng lên mặt trăng', 'Con gà dạy yoga trên nóc nhà', 'Ma cà rồng uống trà sữa', 'Ông nội trượt ván qua cầu Rồng', 'Con cá đi thang máy', 'Bác sĩ khám bệnh cho người tuyết', 'Deadline rượt nhân viên quanh hồ Gươm', 'Khỉ làm trưởng phòng nhân sự', 'Tô phở khổng lồ nuốt chửng thành phố']
const COLORS = ['#1d2452', '#ffffff', '#8a8fa8', '#e5383b', '#ff8c42', '#ffd23f', '#3fa34d', '#2ec4e6', '#2f5fe0', '#8e44ad', '#ff7eb6', '#8b5a2b']
const SIZES = [4, 10, 22, 44]
const EMOJI = ['😂', '🤣', '😱', '🔥', '👏', '💩', '❤️', '🤡']

const draft = {
  get: (k: string) => { try { return sessionStorage.getItem(k) ?? '' } catch { return '' } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch { /* hết chỗ thì thôi */ } },
}

/** Gọi `fn` đúng lúc hết giờ, kể cả khi bản nháp vừa đổi. */
function useAtDeadline(deadline: number | null, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (deadline === null) return
    const t = setTimeout(() => ref.current(), Math.max(0, deadline - serverNow()))
    return () => clearTimeout(t)
  }, [deadline])
}

function Prompt({ p, drawing }: { p: Page; drawing?: boolean }) {
  if (p.type === 'draw') return p.img ? <img class="picture" src={imgUrl(p.img)} alt="Tranh của người trước" crossOrigin="anonymous" /> : <p class="picture blank">Người trước để giấy trắng. Bịa một câu cũng được.</p>
  return <blockquote>{p.text ?? (drawing ? 'Người trước không viết gì. Vẽ tùy ý bạn.' : 'Trang trống')}</blockquote>
}

function Writer({ v, g, k }: { v: RoomView; g: SketchView; k: string }) {
  const [t, setT] = useState(() => draft.get(k))
  const go = () => send({ t: 'text', step: g.step, text: t })
  useAtDeadline(v.deadline, go)
  return (
    <>
      {g.prompt && <Prompt p={g.prompt} />}
      <form class="answer" onSubmit={e => { e.preventDefault(); if (t.trim()) go() }}>
        <label class="field">{g.task === 'write' ? 'Viết một câu bất kỳ, càng lạ càng vui' : 'Tranh này vẽ gì?'}
          <input value={t} maxLength={200} autoFocus autocomplete="off" onInput={e => { setT(e.currentTarget.value); draft.set(k, e.currentTarget.value) }} />
        </label>
        <button class="btn primary" disabled={!t.trim()}>Nộp</button>
        {g.task === 'write' && <button type="button" class="btn ghost" onClick={() => { const x = IDEAS[Math.floor(Math.random() * IDEAS.length)]; setT(x); draft.set(k, x) }}>Gợi ý</button>}
      </form>
    </>
  )
}

function Painter({ v, g, k }: { v: RoomView; g: SketchView; k: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const undo = useRef<ImageData[]>([])
  const pen = useRef<{ id: number; x: number; y: number } | null>(null)
  const used = useRef(false)
  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(1)
  const [tool, setTool] = useState<'pen' | 'erase' | 'fill'>('pen')
  const [steps, setSteps] = useState(0)
  const ctx = () => ref.current!.getContext('2d', { willReadFrequently: true })!

  useEffect(() => {
    const x = ctx()
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H)
    const old = draft.get(k)
    if (old) { const i = new Image(); i.onload = () => { if (!used.current) { x.drawImage(i, 0, 0); used.current = true } }; i.src = old }
  }, [])

  const save = () => draft.set(k, used.current ? exportDrawing(ref.current!) : '')
  const go = () => send({ t: 'draw', step: g.step, data: used.current ? exportDrawing(ref.current!) : null })
  useAtDeadline(v.deadline, go)

  const snap = () => { undo.current.push(ctx().getImageData(0, 0, W, H)); if (undo.current.length > 20) undo.current.shift(); setSteps(undo.current.length) }
  const at = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H } }
  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const x = ctx()
    x.strokeStyle = tool === 'erase' ? '#ffffff' : color
    x.lineWidth = SIZES[size]; x.lineCap = x.lineJoin = 'round'
    x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + 0.01, b.y); x.stroke()
  }
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || pen.current) return
    e.preventDefault()
    const p = at(e)
    snap(); used.current = true
    if (tool === 'fill') { floodFill(ctx(), p.x, p.y, color); save(); return }
    ref.current!.setPointerCapture(e.pointerId)
    pen.current = { id: e.pointerId, ...p }
    stroke(p, p)
  }
  const move = (e: PointerEvent) => {
    if (pen.current?.id !== e.pointerId) return
    for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q); stroke(pen.current, p); pen.current = { id: e.pointerId, ...p } }
  }
  const up = (e: PointerEvent) => { if (pen.current?.id === e.pointerId) { pen.current = null; save() } }
  const back = () => { const i = undo.current.pop(); if (i) { ctx().putImageData(i, 0, 0); setSteps(undo.current.length); save() } }
  const clear = () => { snap(); const x = ctx(); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); save() }

  return (
    <div class="painter">
      <Prompt p={g.prompt!} drawing />
      <canvas ref={ref} width={W} height={H} aria-label="Bảng vẽ" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div class="tools">
        <div class="swatches" role="group" aria-label="Màu">{COLORS.map(c => <button key={c} type="button" aria-label={`Màu ${c}`} aria-pressed={c === color && tool !== 'erase'} style={{ background: c }} onClick={() => { setColor(c); if (tool === 'erase') setTool('pen') }} />)}</div>
        <div class="seg">
          {([['pen', 'Bút'], ['fill', 'Đổ màu'], ['erase', 'Tẩy']] as const).map(([t, n]) => <button type="button" aria-pressed={tool === t} onClick={() => setTool(t)}>{n}</button>)}
        </div>
        <div class="seg sizes" role="group" aria-label="Cỡ nét">{SIZES.map((s, i) => <button type="button" aria-label={`Nét ${s}`} aria-pressed={size === i} onClick={() => setSize(i)}><i style={{ width: `${6 + i * 5}px`, height: `${6 + i * 5}px` }} /></button>)}</div>
        <button type="button" class="btn small ghost" disabled={!steps} onClick={back}>Hoàn tác</button>
        <button type="button" class="btn small ghost" onClick={clear}>Xóa hết</button>
        <button type="button" class="btn primary" onClick={go}>Nộp tranh</button>
      </div>
    </div>
  )
}

function Reactions() {
  return <div class="reactions" role="group" aria-label="Thả biểu cảm">{EMOJI.map(e => <button type="button" onClick={() => send({ t: 'react', emoji: e })}>{e}</button>)}</div>
}

function Film({ v, b, follow }: { v: RoomView; b: Book; follow?: boolean }) {
  const end = useRef<HTMLLIElement>(null)
  useEffect(() => { if (follow) end.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [b.pages.length, b.owner])
  return (
    <ol class="film">{b.pages.map((p, i) => {
      const who = v.players.find(x => x.id === p.by)
      return (
        <li key={`${b.owner}${i}`} ref={i === b.pages.length - 1 ? end : undefined} class={p.type}>
          <div class="credit">{who && <Avatar p={who} size={32} />}<b class="pname">{nameOf(v, p.by)}</b><span>{i === 0 ? 'viết' : p.type === 'draw' ? 'vẽ' : 'đoán'}</span></div>
          {p.type === 'text' ? <blockquote>{p.text ?? 'Bỏ trống'}</blockquote> : p.img ? <img src={imgUrl(p.img)} alt={`Tranh của ${nameOf(v, p.by).slice(0, 80)}`} crossOrigin="anonymous" onLoad={() => follow && i === b.pages.length - 1 && end.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })} /> : <p class="picture blank">Không kịp vẽ gì</p>}
        </li>
      )
    })}</ol>
  )
}

function wrap(x: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const w of text.split(' ')) {
    if (line && x.measureText(`${line} ${w}`).width > width) { lines.push(line); line = w } else line = line ? `${line} ${w}` : w
  }
  return [...lines, line]
}

async function download(v: RoomView, b: Book) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, pad = 40, w = 720, font = '700 34px "Baloo 2", sans-serif'
  const load = (id: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = imgUrl(id) })
  x.font = font
  const parts = await Promise.all(b.pages.map(async p => {
    const img = p.img ? await load(p.img) : null, lines = img ? [] : wrap(x, p.text ?? '(bỏ trống)', w - 40)
    return { by: Array.from(nameOf(v, p.by)).slice(0, 48).join(''), img, lines, h: img ? w * 0.75 : lines.length * 44 + 36 }
  }))
  c.width = w + pad * 2; c.height = pad + parts.reduce((s, p) => s + p.h + 62, 0) + 10
  x.fillStyle = '#ffc93c'; x.fillRect(0, 0, c.width, c.height)
  let y = pad
  for (const p of parts) {
    x.fillStyle = '#1d2452'; x.font = '500 22px "Be Vietnam Pro", sans-serif'; x.fillText(p.by, pad, y + 18); y += 32
    x.fillStyle = '#fff'; x.fillRect(pad, y, w, p.h)
    if (p.img) x.drawImage(p.img, pad, y, w, p.h)
    x.fillStyle = '#1d2452'; x.font = font
    p.lines.forEach((l, i) => x.fillText(l, pad + 20, y + 48 + i * 44))
    x.strokeStyle = '#1d2452'; x.lineWidth = 4; x.strokeRect(pad, y, w, p.h)
    y += p.h + 30
  }
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png'); a.download = `tam-sao-that-ban-${v.code}.png`; a.click()
}

const STEPS = ['Viết câu', 'Vẽ và đoán', 'Xem phim', 'Hết ván']

export function SketchGame({ v, g }: { v: RoomView; g: SketchView }) {
  const [tab, setTab] = useState(0)
  const host = v.host === v.me, done = g.submitted.includes(v.me)
  const k = `giailao:nhap:${v.me}:${g.gameId}:${g.step}`
  if (g.phase === 'work') {
    const go = !!g.task && !done, left = g.order.length - g.submitted.length
    const title = !go ? `Chờ ${left} người làm xong` : g.task === 'write' ? 'Viết một câu thật lạ' : g.task === 'draw' ? 'Vẽ lại câu bên dưới' : 'Nhìn tranh, viết xem nó vẽ gì'
    const i = g.order.indexOf(v.me), n = g.order.length, at = (k: number) => nameOf(v, g.order[(k + n) % n]).slice(0, 30)
    const last = g.step + 1 >= g.steps, made = g.step === 0 ? 'Câu này' : g.step % 2 ? 'Tranh này' : 'Câu đoán này', job = g.step % 2 ? 'đoán' : 'vẽ'
    const next = last ? 'Hết lượt, cả phòng cùng xem phim.' : i < 0 ? 'Mọi người đổi bài cho nhau.' : done ? `Bạn nhận bài của ${at(i - 1)} để ${job}.` : `${made} chuyển cho ${at(i + 1)} ${job}.`
    return (
      <div class="sketch">
        <Flow v={v} steps={STEPS} at={g.step ? 1 : 0} note={`Lượt ${g.step + 1}/${g.steps}`} tone={go ? 'go' : 'wait'} title={title} next={next} sub={done ? 'Bạn đã nộp rồi.' : undefined} deadline={v.deadline} />
        {!g.task ? <p class="notice">Ván đang chơi dở. Chờ xem cuộn phim cuối ván, ván sau vào chơi nhé.</p>
          : done ? <Crew v={v} seat={id => g.submitted.includes(id) ? { cls: 'done', tag: 'Xong' } : { cls: 'now', tag: 'Đang làm', bubble: <Dots /> }} />
          : g.task === 'draw' ? <Painter key={k} v={v} g={g} k={k} /> : <Writer key={k} v={v} g={g} k={k} />}
        <HostBar v={v} />
      </div>
    )
  }
  const over = g.phase === 'done', b = over ? g.books[tab] : g.books[0]
  const from = g.order.indexOf(b.owner), page = b.pages.length
  const next = over ? undefined : g.more ? `Xem ${nameOf(v, g.order[(from + page) % g.order.length]).slice(0, 30)} ${page % 2 ? 'vẽ' : 'đoán'} ra sao.` : g.bookIndex + 1 < g.bookCount ? `Cuộn phim của ${nameOf(v, g.order[g.bookIndex + 1]).slice(0, 30)}.` : 'Hết phim, ai cũng xem lại được cả bộ.'
  return (
    <div class="sketch">
      <Flow v={v} steps={STEPS} next={next} at={over ? 3 : 2} note={over ? undefined : `Cuộn ${g.bookIndex + 1}/${g.bookCount}`} tone={over ? 'end' : host ? 'go' : 'wait'} title={over ? 'Chọn tên để xem lại từng cuộn' : host ? 'Bấm nút xanh để mở từng trang' : 'Chủ phòng đang mở từng trang'} />
      {over && <div class="tabs" role="tablist">{g.books.map((x, i) => <button role="tab" aria-selected={i === tab} onClick={() => setTab(i)}><span class="pname">{nameOf(v, x.owner)}</span></button>)}</div>}
      <Film key={b.owner} v={v} b={b} follow={!over} />
      <div class="sticky">
        <Reactions />
        {!over && (host ? <button class="btn primary" onClick={() => send({ t: 'next' })}>{g.more ? 'Mở trang tiếp' : g.bookIndex + 1 < g.bookCount ? 'Cuộn tiếp theo' : 'Xem cả bộ'}</button> : null)}
        {over && <button class="btn" onClick={() => download(v, b).catch(() => fail('Chưa tải được ảnh, thử lại nhé.'))}>Tải cuộn này</button>}
        {over && host && <><button class="btn primary" onClick={() => send({ t: 'start' })}>Chơi ván nữa</button><button class="btn ghost" onClick={() => send({ t: 'stop' })}>Về sảnh</button></>}
      </div>
    </div>
  )
}

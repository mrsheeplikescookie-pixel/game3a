import { useEffect, useRef, useState } from 'preact/hooks'
import type { RankView, RoomView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { send } from '../net.ts'
import { Crew, Dots } from '../crew.tsx'
import { Flow } from '../flow.tsx'
import { Again, HostBar, nameOf } from '../room.tsx'

function Num({ n }: { n: number }) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  return (
    <button class={`secret ${seen ? 'seen' : ''} ${open ? 'open' : ''}`} aria-expanded={open} onClick={() => { setSeen(true); setOpen(!open) }}>
      <small>{open ? 'Số của bạn, chạm để úp lại' : 'Số bí mật'}</small><strong>{open ? n : 'Chạm để xem số'}</strong>
    </button>
  )
}

function Write({ g, me }: { g: RankView; me: string }) {
  const [t, setT] = useState('')
  const [edit, setEdit] = useState(true)
  useEffect(() => { if (!g.written.includes(me)) setEdit(true) }, [g.topic.ask])
  if (g.written.includes(me) && !edit) return <><p class="now-line">Bạn đã nộp ví dụ.</p><button class="btn small ghost" onClick={() => setEdit(true)}>Sửa ví dụ</button></>
  return (
    <form class="answer" onSubmit={e => { e.preventDefault(); if (t.trim() && send({ t: 'clue', text: t })) setEdit(false) }}>
      <label class="field">Ví dụ của bạn, đừng ghi con số ra
        <input value={t} maxLength={200} autoFocus autocomplete="off" onInput={e => setT(e.currentTarget.value)} />
      </label>
      <button class="btn primary" disabled={!t.trim()}>Nộp ví dụ</button>
    </form>
  )
}

const GAP = 8
interface Drag { id: string; from: number; to: number; y0: number; dy: number; rects: { mid: number; h: number }[] }

/** Kéo thả bằng chuột, bằng tay nắm trên điện thoại, hoặc bấm nút lên xuống. */
function Cards({ v, g }: { v: RoomView; g: RankView }) {
  const [local, setLocal] = useState<string[] | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const server = g.cards.map(c => c.id).join()
  useEffect(() => { setLocal(null); setDrag(null) }, [server])
  const over = g.phase === 'over', can = !over && g.order.includes(v.me)
  const cards = local ? local.map(id => g.cards.find(c => c.id === id)!).filter(Boolean) : g.cards
  const place = (id: string, to: number) => {
    const rest = cards.map(c => c.id).filter(x => x !== id), next = [...rest.slice(0, to), id, ...rest.slice(to)]
    if (next.join() !== server && send({ t: 'place', id, to })) setLocal(next)
  }
  const down = (e: PointerEvent, id: string, from: number) => {
    const el = e.target as HTMLElement
    if (!can || e.button || el.closest('.updown') || (e.pointerType !== 'mouse' && !el.closest('.grip'))) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDrag({ id, from, to: from, y0: e.clientY, dy: 0, rects: [...list.current!.children].map(x => { const r = x.getBoundingClientRect(); return { mid: r.top + r.height / 2, h: r.height } }) })
  }
  const move = (e: PointerEvent) => {
    if (!drag) return
    const dy = e.clientY - drag.y0, mid = drag.rects[drag.from].mid + dy
    setDrag({ ...drag, dy, to: drag.rects.filter((r, i) => i !== drag.from && r.mid < mid).length })
  }
  const up = () => { if (drag) { if (drag.to !== drag.from) place(drag.id, drag.to); setDrag(null) } }
  const shift = (i: number) => {
    if (!drag) return 0
    if (i === drag.from) return drag.dy
    const h = drag.rects[drag.from].h + GAP
    return i > drag.from && i <= drag.to ? -h : i < drag.from && i >= drag.to ? h : 0
  }
  return (
    <div class="scale">
      <p class="pole">Thấp nhất: {g.topic.low}</p>
      <ol ref={list} class={drag ? 'dragging' : ''}>{cards.map((c, i) => {
        const p = v.players.find(x => x.id === c.id), wrong = over && i > 0 && cards[i - 1].num! > c.num!
        return (
          <li key={c.id} class={`${drag?.id === c.id ? 'held' : ''} ${c.id === v.me ? 'mine' : ''} ${wrong ? 'wrong' : ''} ${can ? 'can' : ''}`} style={{ transform: `translateY(${shift(i)}px)`, animationDelay: over ? `${i * 0.35}s` : undefined }}
            onPointerDown={e => down(e, c.id, i)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
            {can && <span class="grip" aria-hidden="true"><i /><i /><i /></span>}
            {p && <Avatar p={p} size={40} />}
            <div><b class="pname">{nameOf(v, c.id)}{c.id === v.me ? ' (bạn)' : ''}</b><p>{c.text}</p></div>
            {over ? <strong class="score">{c.num}</strong> : can && <span class="updown">
              <button aria-label={`Đưa thẻ của ${nameOf(v, c.id)} lên`} disabled={i === 0} onClick={() => place(c.id, i - 1)}>▲</button>
              <button aria-label={`Đưa thẻ của ${nameOf(v, c.id)} xuống`} disabled={i === cards.length - 1} onClick={() => place(c.id, i + 1)}>▼</button>
            </span>}
          </li>
        )
      })}</ol>
      <p class="pole">Cao nhất: {g.topic.high}</p>
    </div>
  )
}

export function RankGame({ v, g }: { v: RoomView; g: RankView }) {
  const playing = g.order.includes(v.me), over = g.phase === 'over', mine = g.ready.includes(v.me)
  return (
    <div class="rank">
      <Flow v={v} steps={['Viết ví dụ', 'Xếp thứ tự', 'Lật bài']} at={g.phase === 'write' ? 0 : over ? 2 : 1} sad={!g.won} next={g.phase === 'write' ? 'Cả phòng cùng xếp các ví dụ từ bé đến lớn.' : over ? undefined : 'Quá nửa người chốt, hoặc hết giờ, thì lật bài xem đúng sai.'} deadline={v.deadline}
        tone={over ? 'end' : playing && (g.phase === 'write' ? !g.written.includes(v.me) : !mine) ? 'go' : 'wait'}
        title={over ? (g.won === null ? 'Chưa đủ ví dụ để xếp' : g.won ? 'Đúng hết, cả nhóm thắng!' : 'Lệch rồi, thẻ đỏ nằm sai chỗ') : g.phase === 'write' ? (playing && !g.written.includes(v.me) ? 'Xem số bí mật, viết ví dụ hợp với số đó' : `Chờ ${g.order.length - g.written.length} người viết xong`) : mine ? 'Bạn đã chốt, chờ thêm người' : 'Kéo thẻ từ bé đến lớn, rồi bấm chốt'}
        sub={g.phase === 'sort' ? `${g.ready.length}/${g.need} người đã chốt. Ai đổi thứ tự thì phải chốt lại.` : undefined} />
      {!playing && !over && <p class="notice">Ván đang chơi dở. Bạn xem trước, ván sau vào chơi nhé.</p>}
      <div class={`rank-head ${g.phase}`}>
      <div class={`card topic ${g.phase}`}><blockquote>{g.topic.ask}</blockquote>{g.phase === 'write' && <div class="ruler"><span><b>1</b> {g.topic.low}</span><i /><span><b>100</b> {g.topic.high}</span></div>}</div>
      {playing && !over && g.number !== null && <Num n={g.number} />}
      </div>
      {g.phase === 'write' && playing && <Write g={g} me={v.me} />}
      {g.phase === 'write' && <Crew v={v} seat={id => g.written.includes(id) ? { cls: 'done', tag: 'Đã nộp', prop: <i class="facedown">?</i> } : { cls: 'now', tag: 'Đang viết', bubble: <Dots /> }} />}
      {g.phase !== 'write' && g.cards.length > 0 && <Cards v={v} g={g} />}
      {g.phase === 'sort' && playing && <div class="sticky"><button class={`btn ${mine ? '' : 'primary'}`} aria-pressed={mine} onClick={() => send({ t: 'ready' })}>{mine ? 'Bỏ chốt' : 'Chốt thứ tự này'} ({g.ready.length}/{g.need})</button></div>}
      {over && g.won !== null && <span class={`stamp ${g.won ? '' : 'wrong'}`}>{g.won ? 'Hiểu ý nhau' : 'Trật lất'}</span>}
      {over ? <Again v={v} /> : <HostBar v={v}>
        {g.phase === 'write' && <button class="btn small ghost" onClick={() => send({ t: 'reroll' })}>Đổi đề khác</button>}
        <button class="btn small ghost" title="Không chờ người chưa làm xong, cả phòng sang bước kế ngay" onClick={() => send({ t: 'skip' })}>Bỏ qua, không chờ nữa</button>
      </HostBar>}
    </div>
  )
}

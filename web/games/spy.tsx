import { useState } from 'preact/hooks'
import type { RoomView, SpyView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { send } from '../net.ts'
import { HostBar, nameOf, Timer } from '../room.tsx'

/** Từ khóa luôn úp, chạm mới mở, để người ngồi cạnh không đọc trộm. */
function Secret({ g, big }: { g: SpyView; big?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <button class={`secret ${open ? 'open' : ''} ${big ? 'big' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      <small>{open ? 'Chạm để úp lại' : 'Tài liệu mật'}</small>
      <strong>{open ? g.word ?? 'Giấy trắng' : 'Chạm để xem từ'}</strong>
      {open && !g.word && <small>Bạn là gián điệp. Cứ tả như thật.</small>}
    </button>
  )
}

function Clues({ v, g }: { v: RoomView; g: SpyView }) {
  const rounds = [...new Set(g.clues.map(c => c.round))].reverse()
  return <>{rounds.map(r => (
    <section class="clues" key={r}>
      <h3>Vòng {r}</h3>
      <ol>{g.clues.filter(c => c.round === r).map(c => {
        const p = v.players.find(x => x.id === c.id)
        return <li key={c.id} class={g.alive.includes(c.id) ? '' : 'out'}>{p && <Avatar p={p} size={36} />}<div><b class="pname">{nameOf(v, c.id)}</b><p>{c.text ?? <i>Không nói gì</i>}</p></div></li>
      })}</ol>
    </section>
  ))}</>
}

function OneLine({ label, action, max, onSend }: { label: string; action: string; max: number; onSend: (t: string) => void }) {
  const [t, setT] = useState('')
  return (
    <form class="answer" onSubmit={e => { e.preventDefault(); if (t.trim()) onSend(t) }}>
      <label class="field">{label}<input value={t} maxLength={max} autoFocus autocomplete="off" onInput={e => setT(e.currentTarget.value)} /></label>
      <button class="btn primary" disabled={!t.trim()}>{action}</button>
    </form>
  )
}

function Vote({ v, g }: { v: RoomView; g: SpyView }) {
  const can = g.alive.includes(v.me)
  return (
    <div class="ballot">
      {g.alive.map(id => {
        const p = v.players.find(x => x.id === id)
        return (
          <button key={id} disabled={!can || id === v.me} aria-pressed={g.myVote === id} onClick={() => send({ t: 'vote', id })}>
            {p && <Avatar p={p} size={64} />}<b class="pname">{nameOf(v, id)}</b><span>{id === v.me ? 'Là bạn' : g.myVote === id ? 'Đã chọn' : 'Sa thải'}</span>
          </button>
        )
      })}
      <button class="skipvote" disabled={!can} aria-pressed={g.myVote === 'skip'} onClick={() => send({ t: 'vote', id: 'skip' })}><b>Chưa sa thải ai</b><span>{g.myVote === 'skip' ? 'Đã chọn' : 'Bỏ phiếu trắng'}</span></button>
    </div>
  )
}

function Result({ v, g }: { v: RoomView; g: SpyView }) {
  const out = g.result?.out, p = v.players.find(x => x.id === out), votes = Object.entries(g.result?.votes ?? {})
  return (
    <div class="letter card">
      {out ? <>
        <h2>Quyết định thôi việc</h2>
        {p && <Avatar p={p} size={96} />}
        <p class="fullname short">{nameOf(v, out)}</p>
        <p>{g.fired.at(-1)?.spy ? 'Đúng là gián điệp!' : 'Nhân viên gương mẫu. Sa thải nhầm rồi.'}</p>
        <span class={`stamp ${g.fired.at(-1)?.spy ? '' : 'wrong'}`}>{g.fired.at(-1)?.spy ? 'Bắt trúng' : 'Oan sai'}</span>
      </> : <><h2>Chưa ai bị sa thải</h2><p>Phiếu hòa hoặc đa số chọn bỏ qua. Cả phòng tả tiếp vòng nữa.</p></>}
      {votes.length > 0 && <ul class="votes">{votes.map(([a, b]) => <li><b>{nameOf(v, a)}</b> chọn <b>{b === 'skip' ? 'bỏ qua' : nameOf(v, b)}</b></li>)}</ul>}
    </div>
  )
}

export function SpyGame({ v, g }: { v: RoomView; g: SpyView }) {
  const playing = g.order.includes(v.me), alive = g.alive.includes(v.me), mine = g.turn === v.me
  const caught = g.fired.at(-1)?.id
  const online = g.alive.filter(id => v.players.find(p => p.id === id)?.online).length
  const title: Record<SpyView['phase'], string> = {
    peek: 'Xem từ của bạn', describe: mine ? 'Tới lượt bạn' : 'Đang tả', discuss: 'Thảo luận', vote: 'Sa thải ai?', result: 'Kết quả', guess: 'Cơ hội cuối',
    over: g.reveal?.winner === 'civ' ? 'Dân văn phòng thắng' : 'Gián điệp thắng',
  }
  const readyBtn = (text: string) => alive && (
    <button class="btn primary" disabled={g.ready.includes(v.me)} onClick={() => send({ t: 'ready' })}>{g.ready.includes(v.me) ? `Chờ mọi người (${g.ready.length}/${online})` : text}</button>
  )
  return (
    <div class="spy">
      <div class="phase"><h2>{title[g.phase]}</h2>{g.phase !== 'result' && <Timer deadline={v.deadline} />}</div>
      {!playing && g.phase !== 'over' && <p class="notice">Ván đang chơi dở. Bạn xem trước, ván sau vào chơi nhé.</p>}
      {playing && !alive && g.phase !== 'over' && g.phase !== 'guess' && <p class="notice">Bạn đã bị sa thải. Giờ bạn chỉ nhắn được với những người cùng cảnh ngộ.</p>}

      {g.phase === 'peek' && playing && <><Secret g={g} big /><p>Tả sao cho đồng đội hiểu mà gián điệp không đoán ra. Ván này có {g.spyCount} gián điệp.</p>{readyBtn('Đã nhớ từ')}</>}
      {g.phase !== 'peek' && g.phase !== 'over' && playing && <Secret g={g} />}

      {g.phase === 'describe' && (mine
        ? <OneLine key={g.round} label="Tả từ của bạn bằng một câu ngắn" action="Gửi câu tả" max={200} onSend={text => send({ t: 'clue', text })} />
        : <p class="now-line"><b class="pname">{nameOf(v, g.turn!)}</b> đang nghĩ câu tả.</p>)}
      {g.phase === 'discuss' && <><p>Nhắn trong khung chat để chất vấn nhau. Ai cũng sẵn sàng thì bỏ phiếu luôn.</p>{readyBtn('Bỏ phiếu luôn')}</>}
      {g.phase === 'vote' && <><p>{g.voted.length}/{online} người đã bỏ phiếu. Đổi ý được tới khi hết giờ hoặc đủ phiếu.</p><Vote v={v} g={g} /></>}
      {g.phase === 'result' && <Result v={v} g={g} />}
      {g.phase === 'guess' && (caught === v.me
        ? <OneLine label="Đoán đúng từ khóa của dân là bạn thắng" action="Chốt đáp án" max={60} onSend={text => send({ t: 'guess', text })} />
        : <p class="now-line"><b class="pname">{nameOf(v, caught!)}</b> đang đoán từ khóa để lật kèo.</p>)}
      {g.phase === 'over' && g.reveal && (
        <div class="letter card">
          <span class={`stamp ${g.reveal.winner === 'civ' ? '' : 'wrong'}`}>{g.reveal.winner === 'civ' ? 'Phá án' : 'Trót lọt'}</span>
          <div class="faces">{g.reveal.spies.map(id => { const p = v.players.find(x => x.id === id); return <div key={id}>{p && <Avatar p={p} size={96} />}<b class="pname">{nameOf(v, id)}</b><span>Gián điệp</span></div> })}</div>
          <dl><div><dt>Từ của dân</dt><dd>{g.reveal.civWord}</dd></div><div><dt>Từ của gián điệp</dt><dd>{g.reveal.spyWord ?? 'Giấy trắng'}</dd></div></dl>
          {g.guess && <p>Gián điệp đoán: <b>{g.guess}</b></p>}
          {v.host === v.me
            ? <div class="row center"><button class="btn primary" onClick={() => send({ t: 'start' })}>Chơi ván nữa</button><button class="btn ghost" onClick={() => send({ t: 'stop' })}>Về sảnh</button></div>
            : <p class="waiting">Chờ chủ phòng mở ván mới.</p>}
        </div>
      )}
      <Clues v={v} g={g} />
      {g.phase !== 'over' && <HostBar v={v}><button class="btn small ghost" onClick={() => send({ t: 'skip' })}>Qua bước này</button></HostBar>}
    </div>
  )
}

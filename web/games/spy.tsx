import { useState } from 'preact/hooks'
import type { RoomView, SpyView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { send } from '../net.ts'
import { Crew, Dots, nextUp } from '../crew.tsx'
import { Flow } from '../flow.tsx'
import { HostBar, nameOf } from '../room.tsx'

/** Từ khóa luôn úp, chạm mới mở, để người ngồi cạnh không đọc trộm. */
function Secret({ g, big, onSeen }: { g: SpyView; big?: boolean; onSeen?: () => void }) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  return (
    <button class={`secret ${seen ? 'seen' : ''} ${open ? 'open' : ''} ${big ? 'big' : ''}`} aria-expanded={open} onClick={() => { setSeen(true); onSeen?.(); setOpen(!open) }}>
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

const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

export function SpyGame({ v, g }: { v: RoomView; g: SpyView }) {
  const playing = g.order.includes(v.me), alive = g.alive.includes(v.me), mine = g.turn === v.me
  const caught = g.fired.at(-1)?.id
  const [seen, setSeen] = useState(false)
  const online = g.alive.filter(id => v.players.find(p => p.id === id)?.online).length
  const who = (id: string) => nameOf(v, id).slice(0, 40), mustVote = alive && !g.myVote
  const ahead = g.alive.indexOf(v.me) - g.alive.indexOf(g.turn ?? ''), up = nextUp(v), last = g.result?.out ? g.fired.at(-1) : null
  const named = (id: string) => (id === v.me ? 'bạn' : who(id))
  const next: Record<SpyView['phase'], string | undefined> = {
    peek: up ? `${cap(named(up))} tả đầu tiên.` : undefined,
    describe: `${up ? `${cap(named(up))} tả.` : 'Cả phòng thảo luận.'}${mine ? ' Hết giờ là mất lượt tả.' : ''}`,
    discuss: 'Bỏ phiếu chọn người bị sa thải.',
    vote: 'Công bố ai bị sa thải. Hòa phiếu thì không ai bị.',
    result: !last ? `Vòng ${g.round + 1}, ${named(g.alive[1] ?? g.alive[0])} tả trước.` : last.spy && g.mode === 'blank' && g.guess === null ? 'Gián điệp được đoán từ một lần để lật kèo.'
      : g.fired.filter(f => f.spy).length === g.spyCount ? 'Dân thắng, lật hết bài.' : 'Nếu dân còn đông hơn gián điệp thì tả tiếp vòng mới.',
    guess: 'Đoán trúng là gián điệp thắng ngay.',
    over: undefined,
  }
  const now: Record<SpyView['phase'], Omit<Parameters<typeof Flow>[0], 'v' | 'steps' | 'note' | 'deadline'>> = {
    peek: { at: 0, tone: alive && !g.ready.includes(v.me) ? 'go' : 'wait', title: !alive || g.ready.includes(v.me) ? 'Mọi người đang xem từ' : seen ? 'Nhớ rồi thì bấm Đã nhớ từ' : 'Chạm vào phong bì để xem từ' },
    describe: { at: 1, tone: mine ? 'go' : 'wait', title: mine ? 'Tả từ của bạn bằng một câu' : `${who(g.turn ?? '')} đang tả`, sub: mine ? 'Đủ để đồng đội hiểu, đừng để gián điệp đoán ra.' : ahead === 1 ? 'Kế tiếp là bạn, nghĩ sẵn một câu!' : ahead > 1 ? `Còn ${ahead} lượt nữa tới bạn. Xem ai tả lạ.` : 'Đọc kỹ, xem ai tả lạ.' },
    discuss: { at: 2, tone: 'go', title: 'Nhắn trong khung chat để chất vấn', sub: 'Xong thì bấm nút bên dưới để bỏ phiếu sớm.' },
    vote: { at: 3, tone: mustVote ? 'go' : 'wait', title: mustVote ? 'Chọn người bạn nghi là gián điệp' : 'Chờ mọi người bỏ phiếu', sub: `${g.voted.length}/${online} người đã bỏ phiếu.` },
    result: { at: 4, tone: 'wait', title: g.result?.out ? `${who(g.result.out)} bị sa thải` : 'Chưa ai bị sa thải', sub: 'Tự sang bước tiếp theo sau vài giây.' },
    guess: { at: 4, tone: caught === v.me ? 'go' : 'wait', title: caught === v.me ? 'Đoán từ của dân để lật kèo' : `${who(caught ?? '')} đang đoán từ để lật kèo` },
    over: { at: 5, tone: 'end', title: g.reveal?.winner === 'civ' ? 'Dân văn phòng thắng!' : 'Gián điệp thắng!' },
  }
  const readyBtn = (text: string) => alive && (
    <button class="btn primary" disabled={g.ready.includes(v.me)} onClick={() => send({ t: 'ready' })}>{g.ready.includes(v.me) ? `Chờ mọi người (${g.ready.length}/${online})` : text}</button>
  )
  return (
    <div class="spy">
      <Flow v={v} steps={['Xem từ', 'Tả', 'Thảo luận', 'Bỏ phiếu', 'Kết quả', 'Hết ván']} note={`Vòng ${g.round}`} deadline={v.deadline} next={next[g.phase]} {...now[g.phase]} />
      {!playing && g.phase !== 'over' && <p class="notice">Ván đang chơi dở. Bạn xem trước, ván sau vào chơi nhé.</p>}
      {playing && !alive && g.phase !== 'over' && g.phase !== 'guess' && <p class="notice">Bạn đã bị sa thải. Giờ bạn chỉ nhắn được với những người cùng cảnh ngộ.</p>}

      {g.phase === 'peek' && playing && <><Secret g={g} big onSeen={() => setSeen(true)} /><p>Ván này có {g.spyCount} gián điệp.</p>{readyBtn('Đã nhớ từ')}</>}
      {g.phase !== 'peek' && g.phase !== 'over' && playing && <Secret g={g} />}

      {g.phase === 'describe' && mine && (
        <OneLine key={g.round} label="Câu tả của bạn" action="Gửi câu tả" max={200} onSend={text => send({ t: 'clue', text })} />
      )}
      {g.phase === 'discuss' && readyBtn('Bỏ phiếu luôn')}
      {g.phase === 'vote' && <Vote v={v} g={g} />}
      {g.phase === 'result' && <Result v={v} g={g} />}
      {g.phase === 'guess' && caught === v.me && (
        <OneLine label="Từ của dân là" action="Chốt đáp án" max={60} onSend={text => send({ t: 'guess', text })} />
      )}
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
      {['peek', 'describe', 'discuss', 'guess'].includes(g.phase) && <Crew v={v} seat={id => {
        if (!g.alive.includes(id)) return { cls: 'out', tag: 'Bị sa thải' }
        if (g.phase === 'peek' || g.phase === 'discuss') return g.ready.includes(id) ? { cls: 'done', tag: 'Sẵn sàng' } : { tag: g.phase === 'peek' ? 'Đang xem từ' : 'Đang cãi' }
        if (nextUp(v) === id && g.phase === 'describe') return { cls: 'next', tag: 'Kế tiếp' }
        if (g.turn === id) return { cls: 'now', tag: 'Đang tả', bubble: <Dots /> }
        return g.clues.some(c => c.id === id && c.round === g.round) ? { cls: 'done', tag: 'Đã tả' } : { tag: 'Chờ lượt' }
      }} />}
      {g.phase !== 'over' && <HostBar v={v}><button class="btn small ghost" title="Không chờ người chưa làm xong, cả phòng sang bước kế ngay" onClick={() => send({ t: 'skip' })}>Bỏ qua, không chờ nữa</button></HostBar>}
    </div>
  )
}

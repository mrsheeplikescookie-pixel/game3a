import { useEffect, useRef, useState } from 'preact/hooks'
import type { RoomView, SlackSeat, SlackView } from '../../shared/types.ts'
import { Avatar } from '../avatar.tsx'
import { isBoss, useBoss } from '../boss.tsx'
import { send, serverNow, store } from '../net.ts'
import { Flow, TOUCH } from '../flow.tsx'
import { Again, HostBar, nameOf } from '../room.tsx'
import { ping } from '../sound.ts'

const scoreOf = (s: SlackSeat, rate: number, now: number) => Math.min(100, s.base + (s.since === null ? 0 : (Math.max(0, now - s.since) / 1000) * rate))

const BossMan = () => (
  <svg viewBox="0 0 90 120" class="bossman" aria-hidden="true">
    <path d="M12 120q0-44 33-44t33 44z" fill="#1d2452" /><path d="M36 78l9 14 9-14z" fill="#fff" /><path d="M42 88h6l3 22-6 7-6-7z" fill="#e5383b" />
    <circle cx="45" cy="44" r="31" fill="#f3c9a5" stroke="#1d2452" stroke-width="3" /><path d="M14 40q2-32 31-32t31 32q-9-15-31-15T14 40z" fill="#4a4f66" />
    <g class="facing"><path d="M25 38l14 5M65 38l-14 5" stroke="#1d2452" stroke-width="4" stroke-linecap="round" /><circle cx="34" cy="48" r="4.5" fill="#1d2452" /><circle cx="56" cy="48" r="4.5" fill="#1d2452" /><path d="M34 65q11-8 22 0" fill="none" stroke="#1d2452" stroke-width="4" stroke-linecap="round" /></g>
  </svg>
)

const Sheet = () => <div class="sheet" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i}>{i < 5 ? ['Mã', 'Khu vực', 'Tháng 11', 'Tháng 12', 'Đạt'][i] : i % 5 === 0 ? i / 5 : i % 5 === 1 ? ['Hà Nội', 'Huế', 'Cần Thơ', 'Đà Nẵng', 'Long An', 'An Giang', 'Nghệ An'][(i - 6) / 5] : i % 5 === 4 ? `${(i * 37) % 41 + 60}%` : ((i * 7919) % 90000 + 10000).toLocaleString('vi-VN')}</i>)}</div>
const Feed = () => <div class="feed" aria-hidden="true"><div>{['Mèo ngã khỏi ghế', 'Mẹo nấu mì 3 phút', 'Nhảy theo trend', 'Review trà sữa', 'Mèo ngã khỏi ghế', 'Mẹo nấu mì 3 phút'].map((t, i) => <p key={i}><b>▶</b>{t}<span>♥ {(i % 4 + 1) * 27}K</span></p>)}</div></div>

export function SlackGame({ v, g }: { v: RoomView; g: SlackView }) {
  const [, tick] = useState(0)
  const [hold, setHold] = useState(false)
  const held = useRef(false)
  const hidden = useBoss(), me = g.seats.find(s => s.id === v.me), over = g.phase === 'over', now = serverNow()
  useEffect(() => { if (over) return; const t = setInterval(() => tick(n => n + 1), 100); return () => clearInterval(t) }, [over])
  const live = useRef({ me, g }); live.current = { me, g }

  const set = (on: boolean) => {
    const { me, g } = live.current, t = serverNow()
    if (on === held.current || (on && (!me || g.phase === 'over' || t < g.startAt || t < me.frozenUntil || isBoss()))) return
    held.current = on
    setHold(on)
    if (store.status === 'online') send({ t: 'hold', on })
  }
  const cough = () => { if (live.current.me) send({ t: 'cough' }) }
  useEffect(() => {
    const typing = (e: Event) => /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName ?? '')
    const down = (e: KeyboardEvent) => {
      if (typing(e) || isBoss()) return
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) set(true) }
      else if (e.code === 'KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && live.current.g.phase === 'play') cough()
    }
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') { if (!typing(e)) e.preventDefault(); set(false) } }
    const off = () => set(false)
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', off); addEventListener('pointerup', off); addEventListener('pointercancel', off); document.addEventListener('visibilitychange', off)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', off); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); document.removeEventListener('visibilitychange', off) }
  }, [])
  useEffect(() => { if (hidden) set(false) }, [hidden])
  // Bị bắt hoặc hết ván thì phải bấm lại từ đầu.
  useEffect(() => { held.current = false; setHold(false); if (me?.caught) ping('bad') }, [me?.caught, over])
  useEffect(() => { if (g.boss === 'look' && !over) ping('tick') }, [g.boss])

  const ready = now >= g.startAt, frozen = me ? Math.ceil((me.frozenUntil - now) / 1000) : 0, wait = me ? Math.ceil((me.coughAt - now) / 1000) : 0
  const say = !ready ? 'Chuẩn bị' : g.boss === 'look' ? 'SẾP ĐANG NHÌN' : g.boss === 'walk' ? 'Có tiếng bước chân' : 'Sếp vắng'
  const seats = over ? g.ranking.map(id => g.seats.find(s => s.id === id)!) : g.seats
  return (
    <div class="slack">
      <Flow v={v} next={over ? undefined : !ready ? 'Đèn xanh thì lướt, đèn vàng thì thả tay.' : g.boss === 'look' ? 'Sếp quay đi, đèn xanh lại thì lướt tiếp.' : g.boss === 'walk' ? 'Đèn đỏ, sếp nhìn cả phòng.' : 'Đèn vàng báo sếp sắp tới, có thể bất cứ lúc nào.'} steps={['Chuẩn bị', 'Lướt web', 'Xếp hạng']} at={over ? 2 : ready ? 1 : 0} deadline={ready ? v.deadline : g.startAt} tone={over ? 'end' : me && ready && frozen <= 0 ? 'go' : 'wait'}
        title={over ? `${nameOf(v, g.ranking[0]).slice(0, 40)} lười nhất phòng!` : !ready ? 'Sắp bắt đầu, đặt tay sẵn' : !me ? 'Mọi người đang lén lướt web' : frozen > 0 ? `Bị tóm! Đứng hình ${frozen} giây` : g.boss === 'look' ? 'Đừng chạm gì, sếp đang nhìn!' : g.boss === 'walk' ? 'Thả tay ra ngay!' : hold ? 'Đang lướt, canh đèn đổi màu' : TOUCH ? 'Giữ tay trên màn hình để lướt' : 'Giữ phím Space để lướt'} />
      {!me && !over && <p class="notice">Ván đang chơi dở. Bạn xem trước, ván sau vào chơi nhé.</p>}
      {!over && <div class={`hall ${ready ? g.boss : 'away'}`}>
        <div class="window"><BossMan /></div>
        <p class="lamp" role="status"><i />{say}</p>
        {g.cougher && <p class="cougher"><b class="pname">{nameOf(v, g.cougher)}</b> gọi sếp!</p>}
      </div>}
      {me && !over && <>
        <div class={`screen ${hold ? 'on' : ''} ${frozen > 0 ? 'ice' : ''}`} onPointerDown={e => { if (!e.button) { e.preventDefault(); set(true) } }} onContextMenu={e => e.preventDefault()}>
          {hold ? <Feed /> : <Sheet />}
          <b class="tip">{frozen > 0 ? 'Đứng hình' : hold ? 'Đang lướt web' : ready ? TOUCH ? 'Giữ tay ở đây' : 'Giữ Space hoặc giữ chuột ở đây' : 'Sắp bắt đầu'}</b>
        </div>
        <button class="btn danger" disabled={wait > 0 || !ready || g.boss === 'look'} onClick={cough}>{wait > 0 && ready ? `Đau họng, chờ ${wait} giây` : `Ho lớn gọi sếp${TOUCH ? '' : ' (phím H)'}`}</button>
      </>}
      <ul class="desks">{seats.map((s, i) => {
        const p = v.players.find(x => x.id === s.id), n = scoreOf(s, g.rate, now), stuck = s.frozenUntil > now && !over
        return (
          <li key={s.id} class={`${s.id === v.me ? 'mine' : ''} ${stuck ? 'stuck' : s.since !== null ? 'surf' : ''}`}>
            {over && <strong>{i + 1}</strong>}{p && <Avatar p={p} size={44} />}
            <div><b class="pname">{nameOf(v, s.id)}</b><div class="bar" role="progressbar" aria-valuenow={Math.floor(n)} aria-label="Đã lướt"><i style={{ width: `${n}%` }} /></div>
              <small>{Math.floor(n)}%{over ? `, bị bắt ${s.caught} lần` : stuck ? ', đứng hình' : s.since !== null ? ', đang lướt' : ', đang làm việc'}</small></div>
          </li>
        )
      })}</ul>
      {over ? <Again v={v} /> : <HostBar v={v} />}
    </div>
  )
}

import { useState } from 'preact/hooks'
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView, type Settings } from '../shared/types.ts'
import { send } from './net.ts'

function Num({ label, k, s, step = 5, min, max }: { label: string; k: keyof Settings; s: Settings; step?: number; min: number; max: number }) {
  const val = s[k] as number
  const set = (n: number) => send({ t: 'settings', s: { [k]: Math.min(max, Math.max(min, n)) } })
  return (
    <div class="num"><span>{label}</span>
      <button type="button" aria-label={`Giảm ${label}`} disabled={val <= min} onClick={() => set(val - step)}>−</button>
      <output>{val} giây</output>
      <button type="button" aria-label={`Tăng ${label}`} disabled={val >= max} onClick={() => set(val + step)}>+</button>
    </div>
  )
}

function Pairs({ s }: { s: Settings }) {
  const [text, setText] = useState(() => s.customPairs.map(p => p.join(' / ')).join('\n'))
  const save = () => send({ t: 'settings', s: { customPairs: text.split('\n').map(l => l.split('/').map(x => x.trim())).filter(l => l.length === 2) as [string, string][] } })
  return (
    <details class="pairs">
      <summary>Thêm cặp từ của phòng mình ({s.customPairs.length})</summary>
      <label class="field">Mỗi dòng một cặp, cách nhau bằng dấu /
        <textarea rows={4} value={text} placeholder={'Sếp Nam / Sếp Hùng\nCăn tin / Quán cô Ba'} onInput={e => setText(e.currentTarget.value)} onBlur={save} />
      </label>
      <label class="check"><input type="checkbox" checked={s.onlyCustom} onChange={e => send({ t: 'settings', s: { onlyCustom: e.currentTarget.checked } })} /> Chỉ dùng cặp từ của phòng</label>
    </details>
  )
}

export function Lobby({ v }: { v: RoomView }) {
  const s = v.settings, host = v.host === v.me
  const online = v.players.filter(p => p.online).length
  const set = (x: Partial<Settings>) => send({ t: 'settings', s: x })
  const missing = MIN_PLAYERS - online, bots = v.players.filter(p => p.bot)
  return (
    <div class="lobby">
      <div class="pick" role="radiogroup" aria-label="Chọn trò chơi">
        {([['spy', 'Ai Là Gián Điệp?', 'Tả khéo, soi kỹ, sa thải đúng người.'], ['sketch', 'Tam Sao Thất Bản', 'Vẽ càng xấu càng vui.']] as const).map(([k, name, sub]) => (
          <button role="radio" aria-checked={s.game === k} class={`${k}-tint ${s.game === k ? 'on' : ''}`} disabled={!host} onClick={() => set({ game: k })}><b>{name}</b><span>{sub}</span></button>
        ))}
      </div>
      {host && (
        <div class="row center">
          <button class="btn small" disabled={online >= MAX_PLAYERS} onClick={() => send({ t: 'addbot' })}>Thêm bot</button>
          {bots.length > 0 && <button class="btn small ghost" onClick={() => send({ t: 'kick', id: bots.at(-1)!.id })}>Bớt bot ({bots.length})</button>}
        </div>
      )}
      <fieldset class="card" disabled={!host}>
        <legend>{host ? 'Cài đặt ván' : 'Cài đặt do chủ phòng chọn'}</legend>
        {s.game === 'spy' ? <>
          <div class="seg"><span>Gián điệp nhận</span>
            <button type="button" aria-pressed={s.spyMode === 'near'} onClick={() => set({ spyMode: 'near' })}>Từ gần giống</button>
            <button type="button" aria-pressed={s.spyMode === 'blank'} onClick={() => set({ spyMode: 'blank' })}>Giấy trắng</button>
          </div>
          <p class="hint">{s.spyMode === 'near' ? 'Không ai biết chắc mình có phải gián điệp hay không.' : 'Gián điệp biết vai của mình. Bị bắt vẫn được đoán từ khóa một lần để lật kèo.'}</p>
          <div class="seg"><span>Số gián điệp</span>
            <button type="button" aria-pressed={s.spies === 1} onClick={() => set({ spies: 1 })}>1</button>
            <button type="button" aria-pressed={s.spies === 2} onClick={() => set({ spies: 2 })}>2 (từ 7 người)</button>
          </div>
          <Num label="Mỗi lượt tả" k="describeSec" s={s} min={15} max={180} />
          <Num label="Thảo luận" k="discussSec" s={s} step={15} min={15} max={300} />
          <Num label="Bỏ phiếu" k="voteSec" s={s} min={10} max={120} />
          {host && <Pairs s={s} />}
        </> : <>
          <Num label="Viết câu đầu" k="writeSec" s={s} min={15} max={180} />
          <Num label="Vẽ" k="drawSec" s={s} min={15} max={300} />
          <Num label="Đoán" k="guessSec" s={s} min={15} max={180} />
        </>}
      </fieldset>
      {host
        ? <button class="btn big primary" disabled={missing > 0} onClick={() => send({ t: 'start' })}>{missing > 0 ? `Cần thêm ${missing} người` : 'Bắt đầu'}</button>
        : <p class="waiting">Chờ chủ phòng bắt đầu.</p>}
      {online > MAX_PLAYERS && <p class="hint">Ván chỉ nhận {MAX_PLAYERS} người vào phòng sớm nhất, những người còn lại ngồi xem.</p>}
    </div>
  )
}

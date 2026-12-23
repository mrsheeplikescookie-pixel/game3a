import { useState } from 'preact/hooks'
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView, type Settings } from '../shared/types.ts'
import { GameIcon } from './art.tsx'
import { Flow, Rules } from './flow.tsx'
import { GAMES } from './games/list.tsx'
import { send } from './net.ts'

function Num({ label, k, s, step = 5, min, max, unit = 'giây' }: { unit?: string; label: string; k: keyof Settings; s: Settings; step?: number; min: number; max: number }) {
  const val = s[k] as number
  const set = (n: number) => send({ t: 'settings', s: { [k]: Math.min(max, Math.max(min, n)) } })
  return (
    <div class="num"><span>{label}</span>
      <button type="button" aria-label={`Giảm ${label}`} disabled={val <= min} onClick={() => set(val - step)}>−</button>
      <output>{val} {unit}</output>
      <button type="button" aria-label={`Tăng ${label}`} disabled={val >= max} onClick={() => set(val + step)}>+</button>
    </div>
  )
}

function Topic({ s }: { s: Settings }) {
  const [text, setText] = useState(s.rankTopic)
  return (
    <label class="field">Đề của phòng mình, để trống thì máy chọn
      <input value={text} maxLength={200} placeholder="Độ đáng sợ khi nhận tin nhắn này từ sếp" onInput={e => setText(e.currentTarget.value)} onBlur={() => send({ t: 'settings', s: { rankTopic: text } })} />
    </label>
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
      <Flow v={v} steps={['Rủ người', 'Chọn game', 'Bắt đầu']} at={missing > 0 ? 0 : 1} note={`${online} người`} tone={host ? 'go' : 'wait'}
        next={missing > 0 ? 'Chọn game rồi bắt đầu.' : `Cả phòng vào ${GAMES.find(g => g.kind === s.game)!.name}`}
        title={!host ? 'Chờ chủ phòng bắt đầu' : missing > 0 ? `Cần thêm ${missing} người nữa` : 'Chọn game rồi bấm Bắt đầu'}
        sub={!host ? 'Đọc trước cách chơi bên dưới nhé.' : missing > 0 ? 'Bấm nút Mời để chép link gửi đi, hoặc thêm bot.' : undefined} />
      {host && (
        <div class="row center">
          <button class="btn small" disabled={online >= MAX_PLAYERS} onClick={() => send({ t: 'addbot' })}>Thêm bot</button>
          {bots.length > 0 && <button class="btn small ghost" onClick={() => send({ t: 'kick', id: bots.at(-1)!.id })}>Bớt bot ({bots.length})</button>}
        </div>
      )}
      <div class="pick" role="radiogroup" aria-label="Chọn trò chơi">
        {GAMES.map(({ kind: k, name, sub }) => (
          <button key={k} role="radio" aria-checked={s.game === k} class={`${k}-tint ${s.game === k ? 'on' : ''}`} disabled={!host} onClick={() => set({ game: k })}><GameIcon kind={k} /><b>{name}</b><span>{sub}</span></button>
        ))}
      </div>
      <section class={`card howto ${s.game}-tint`}><GameIcon kind={s.game} /><h3>Cách chơi {GAMES.find(g => g.kind === s.game)!.name}</h3><Rules kind={s.game} /></section>
      <details class="card setup"><summary>{host ? 'Cài đặt ván' : 'Cài đặt do chủ phòng chọn'}</summary>
      <fieldset disabled={!host}>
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
        </> : s.game === 'rank' ? <>
          {host ? <Topic s={s} /> : s.rankTopic && <p>Đề của phòng: <b>{s.rankTopic}</b></p>}
          <Num label="Viết ví dụ" k="rankWriteSec" s={s} min={20} max={180} />
          <Num label="Xếp thứ tự" k="rankSortSec" s={s} step={15} min={30} max={300} />
        </> : s.game === 'bomb' ? <>
          <Num label="Mỗi lượt" k="bombSec" s={s} step={1} min={5} max={15} />
          <Num label="Số tim" k="bombLives" s={s} step={1} min={1} max={5} unit="tim" />
          <p class="hint">Mỗi vòng quanh bàn, bom cháy nhanh thêm nửa giây, nhanh nhất là 4 giây.</p>
        </> : s.game === 'slack' ? <>
          <Num label="Mỗi ván" k="slackSec" s={s} step={15} min={30} max={120} />
          <p class="hint">Lướt đầy 100% trước là thắng. Bị sếp bắt gặp thì mất 30% số đã lướt và đứng hình 3 giây.</p>
        </> : s.game === 'hunt' ? <>
          <Num label="Mỗi ván" k="huntMin" s={s} step={1} min={3} max={10} unit="phút" />
          <p class="hint">Máy chọn ngẫu nhiên ai làm sếp. Từ 9 người thì có 2 sếp. Vui nhất khi có 6 người.</p>
        </> : <>
          <Num label="Viết câu đầu" k="writeSec" s={s} min={15} max={180} />
          <Num label="Vẽ" k="drawSec" s={s} min={15} max={300} />
          <Num label="Đoán" k="guessSec" s={s} min={15} max={180} />
        </>}
      </fieldset></details>
      {host
        ? <button class="btn big primary" disabled={missing > 0} onClick={() => send({ t: 'start' })}>{missing > 0 ? `Cần thêm ${missing} người` : 'Bắt đầu'}</button>
        : null}
      {online > MAX_PLAYERS && <p class="hint">Ván chỉ nhận {MAX_PLAYERS} người vào phòng sớm nhất, những người còn lại ngồi xem.</p>}
    </div>
  )
}

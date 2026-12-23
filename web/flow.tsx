import { useEffect, useRef, useState } from 'preact/hooks'
import type { RoomView } from '../shared/types.ts'
import { Confetti, GameIcon, Mascot } from './art.tsx'
import { GAMES } from './games/list.tsx'
import { Dialog, Timer } from './room.tsx'
import { ping } from './sound.ts'

interface Props {
  v: RoomView
  /** Các giai đoạn của ván, theo thứ tự. */
  steps: string[]
  at: number
  /** Ghi chú nhỏ cạnh tên game, ví dụ "Vòng 2". */
  note?: string
  /** go: tới lượt mình làm. wait: chờ người khác. end: hết ván. */
  tone: 'go' | 'wait' | 'end'
  /** Việc cần làm ngay lúc này. */
  title: string
  sub?: string
  /** Chuyện gì xảy ra ngay sau bước này. */
  next?: string
  deadline?: number | null
  /** Thua thì đừng tung hoa. */
  sad?: boolean
}

/** Máy cảm ứng thì hướng dẫn bằng nút trên màn hình thay vì phím. */
export const TOUCH = matchMedia('(pointer: coarse)').matches

const QUIPS = ['Cà phê nguội rồi, chơi lẹ đi!', 'Deadline là gì, ăn được không?', 'Đừng nói sếp là tôi ở đây.', 'Tôi 90% là cà phê, 10% là drama.', 'Họp thêm 5 phút nữa là xỉu.', 'Bấm nữa là tôi đổ ra bàn đó!', 'Lương về chưa mà cười?', 'Tôi thấy hết rồi nha.', 'Ai uống trộm tôi vậy?', 'Còn thở là còn chơi!']

const TONE = { go: 'Việc của bạn', wait: 'Đang chờ', end: 'Kết quả' }

const touchy = (s: string) => TOUCH ? s.replace('Đi bằng WASD hoặc mũi tên', 'Kéo tay để đi').replace('Trên điện thoại thì kéo tay trên bản đồ.', 'Đặt ngón tay lên bản đồ rồi kéo.').replace('Giữ phím Space, hoặc giữ tay', 'Giữ tay').replace(' hoặc phím H', '').replace(/Space/g, 'nút xanh') : s

export function Rules({ kind }: { kind: string }) {
  return <ol class="rules">{GAMES.find(g => g.kind === kind)?.rules.map(([icon, head, text]) => <li key={head}><i>{icon}</i><div><b>{touchy(head)}</b><p>{touchy(text)}</p></div></li>)}</ol>
}

/** Thanh chỉ đường luôn dính trên đầu: đang chơi gì, tới bước nào, mình phải làm gì. */
export function Flow({ v, steps, at, note, tone, title, sub, next, deadline = null, sad }: Props) {
  const [splash, setSplash] = useState<string | null>(v.game && at === 0 ? steps[0] : null)
  const was = useRef(at)
  useEffect(() => { if (was.current !== at && v.game) setSplash(steps[at]); was.current = at }, [at])
  useEffect(() => { if (!splash) return; const t = setTimeout(() => setSplash(null), 1300); return () => clearTimeout(t) }, [splash])
  // Sang giai đoạn mới thì kéo về đầu trang, không để lỡ việc cần làm.
  useEffect(() => { document.querySelector('.stage')?.scrollTo(0, 0) }, [at])
  useEffect(() => { if (splash) ping('step') }, [splash])
  useEffect(() => { if (tone === 'end') ping(sad ? 'bad' : 'win') }, [tone])
  const [quip, setQuip] = useState(-1)
  useEffect(() => { if (quip < 0) return; const t = setTimeout(() => setQuip(-1), 2600); return () => clearTimeout(t) }, [quip])
  const poke = (e: Event) => { (e.currentTarget as HTMLElement).blur(); ping('squeak'); setQuip((quip < 0 ? Math.floor(Math.random() * QUIPS.length) : quip + 1) % QUIPS.length) }
  const [help, setHelp] = useState(false)
  const after = next ?? (tone === 'end' ? (v.host === v.me ? 'Chơi ván nữa, hoặc về sảnh chọn game khác.' : 'Chờ chủ phòng mở ván mới.') : null)
  const game = v.game && GAMES.find(g => g.kind === v.game!.kind)
  return (
    <div class={`flow ${tone}`}>
      <div class="flow-top">
        <b class="flow-name">{game ? game.name : 'Sảnh chờ'}{note && <span> · {note}</span>}</b>
        {game && <button class="help" onClick={() => setHelp(true)}>Cách chơi</button>}
      </div>
      <ol class={`flow-steps ${steps.length > 4 ? 'many' : ''}`} aria-label="Các giai đoạn">{steps.map((s, i) => (
        <li key={i} class={i < at ? 'done' : i === at ? 'here' : ''} aria-current={i === at ? 'step' : undefined}><i>{i < at ? '✓' : i + 1}</i><span>{s}</span></li>
      ))}</ol>
      <div class="flow-now" key={`${at}${tone}`} role="status">
        <button class={`poke ${quip < 0 ? '' : 'poked'}`} aria-label="Chọc cốc cà phê" onClick={poke}><Mascot mood={sad && tone === 'end' ? 'wait' : tone} />{quip >= 0 && <span class="quip" key={quip}>{QUIPS[quip]}</span>}</button>
        <div class="flow-say"><small>{TONE[tone]}</small><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
        <Timer deadline={deadline} />
      </div>
      {after && <p class="flow-next"><b>Tiếp theo</b><span>{after}</span></p>}
      {splash && <div class="splash" key={splash} aria-hidden="true"><b>{game && <GameIcon kind={game.kind} />}{splash}</b></div>}
      {tone === 'end' && !sad && <Confetti />}
      {help && game && <Dialog title={game.name} onClose={() => setHelp(false)}><Rules kind={game.kind} /><button class="btn primary" onClick={() => setHelp(false)}>Đã hiểu</button></Dialog>}
    </div>
  )
}

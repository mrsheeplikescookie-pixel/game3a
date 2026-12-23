// Bot chơi thử: node scripts/bots.mjs MÃPHÒNG số_bot [url]
// Thêm --create để bot tự tạo phòng, --solo=spy|sketch để bot tự chơi trọn ván rồi thoát.
import { randomUUID } from 'node:crypto'
const args = process.argv.slice(2)
const flags = args.filter(a => a.startsWith('--'))
const [code = 'TEST1', count = '4', url = 'ws://localhost:8787'] = args.filter(a => !a.startsWith('--'))
const solo = flags.find(f => f.startsWith('--solo='))?.slice(7)
const names = ['Lan Kế Toán', 'Anh Tuấn IT hay cười mà không biết cười cái gì', 'Chị Hoa', 'Minh', 'Bảo Vệ Tầng 3', 'Sếp Tổng', 'Thảo', 'Hùng', 'Vy', 'Khoa', 'My']
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEklEQVR4nGP8z8AARMQAFgQAMhEDAWQzMiUAAAAASUVORK5CYII='
const wait = ms => new Promise(r => setTimeout(r, ms))
const pick = a => a[Math.floor(Math.random() * a.length)]
const delay = () => (solo ? 20 : 1200 + Math.random() * 1500)
let finished = false
let roomReady
const ready = new Promise(r => { roomReady = r })

function bot(i) {
  const token = randomUUID()
  let ws, last = '', dropped = false
  const say = m => ws.readyState === 1 && ws.send(JSON.stringify(m))
  const connect = create => {
    const sock = ws = new WebSocket(`${url}/room/${code}/ws`)
    ws.onopen = () => say({ t: 'join', token, name: names[i % names.length], face: i * 7 + 3, create })
    ws.onmessage = async e => {
      if (ws !== sock || sock.readyState !== 1) return
      const m = JSON.parse(e.data)
      if (m.t === 'err') console.log(`bot ${i}:`, m.msg)
      if (m.t !== 'view') return
      roomReady()
      const { game: g, me, host, players } = m.v
      if (!g) {
        if (solo && i === 0 && host === me && players.length === +count && last !== 'start') {
          last = 'start'
          say({ t: 'settings', s: { game: solo } }); say({ t: 'start' })
        }
        return
      }
      const key = [g.gameId, g.phase, g.round, g.turn, g.step, g.bookIndex, g.books?.[0]?.pages.length].join()
      if (key === last) return
      last = key
      // Bot 1 rớt mạng một lần giữa ván để thử vào lại.
      if (solo && i === 1 && !dropped && (g.round === 1 || g.step === 1) && g.phase !== 'peek') {
        dropped = true; last = ''; ws.close(); await wait(300); return connect(false)
      }
      await wait(delay())
      if (g.kind === 'spy') {
        if (g.phase === 'peek' || g.phase === 'discuss') { say({ t: 'ready' }); if (Math.random() < .5) say({ t: 'chat', text: pick(['Nghi quá nha', 'Không phải tui!', 'Ai nói câu đó lạ ghê', 'Sếp tới kìa']) }) }
        if (g.phase === 'describe' && g.turn === me) say({ t: 'clue', text: pick(['Dân văn phòng ai cũng biết', 'Tui gặp mỗi ngày', 'Cái này tốn tiền nha', 'Buổi chiều là nhớ tới liền']) })
        if (g.phase === 'vote' && g.alive.includes(me)) say({ t: 'vote', id: pick(g.alive.filter(x => x !== me)) })
        if (g.phase === 'guess') say({ t: 'guess', text: 'phở' })
        if (g.phase === 'over' && solo && i === 0) done(g.reveal)
      } else {
        if (g.task === 'draw') say({ t: 'draw', step: g.step, data: PNG })
        else if (g.task) say({ t: 'text', step: g.step, text: pick(['Sếp cưỡi khủng long đi họp', 'Con mèo ăn trộm deadline', 'Máy in khóc giữa đêm']) })
        if (g.phase === 'reveal' && host === me) say({ t: 'next' })
        if (g.phase === 'done' && solo && i === 0) done(g.books.map(b => b.pages.map(p => p.text ?? (p.img ? '[tranh]' : '[trống]')).join(' > ')))
      }
    }
  }
  connect(i === 0 && flags.includes('--create'))
}
function done(info) { finished = true; console.log('XONG', JSON.stringify(info, null, 1)); setTimeout(() => process.exit(0), 200) }
for (let i = 0; i < +count; i++) { bot(i); await (i === 0 ? ready : wait(40)) }
if (solo) setTimeout(() => { if (!finished) { console.log('KẸT'); process.exit(1) } }, 50_000)

import { useState } from 'preact/hooks'
import { Avatar, FACES, squareImage } from './avatar.tsx'
import { GameIcon, Mascot } from './art.tsx'
import { GAMES } from './games/list.tsx'
import { PhotoFrame } from './photos.tsx'
import { fail, loadProfile, local, openRoom, useStore, type Profile } from './net.ts'

export function ProfileEditor({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  const [busy, setBusy] = useState(false)
  const pick = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement, file = input.files?.[0]
    if (!file) return
    setBusy(true)
    try { onChange({ ...value, avatar: await squareImage(file) }) } catch { fail('Không đọc được ảnh này, thử ảnh JPG hoặc PNG.') }
    setBusy(false)
    input.value = ''
  }
  return (
    <div class="profile">
      <Avatar p={{ face: value.face, avatar: null }} src={value.avatar} size={96} />
      <div class="profile-side">
        <label class="btn small">{busy ? 'Đang xử lý' : 'Tải ảnh lên'}<input type="file" accept="image/*" onChange={pick} /></label>
        <button type="button" class="btn small ghost" onClick={() => onChange({ ...value, avatar: null, face: Math.floor(Math.random() * FACES) })}>Đổi mặt khác</button>
      </div>
      <label class="field">Tên của bạn
        <textarea rows={2} value={value.name} placeholder="Dài bao nhiêu cũng được" onInput={e => onChange({ ...value, name: e.currentTarget.value.replace(/\n/g, ' ') })} />
      </label>
    </div>
  )
}

export function Home({ invited }: { invited: string }) {
  const s = useStore()
  const [p, setP] = useState(loadProfile)
  const [code, setCode] = useState(invited || local.get('last', ''))
  const change = (x: Profile) => { setP(x); local.set('profile', x) }
  const busy = s.status === 'connecting' || s.status === 'lost'
  const go = (c: string | null) => {
    if (!p.name.trim()) return fail('Đặt tên trước đã nhé.')
    if (c !== null && c.length !== 5) return fail('Mã phòng gồm 5 ký tự.')
    change(p)
    openRoom(c)
  }
  return (
    <main class="home">
      <header>
        <Mascot mood="go" />
        <div><h1>Giờ Giải Lao</h1>
        <p>Sáu trò chơi nhóm cho 3 đến 12 người. Gửi link là chơi.</p></div>
      </header>
      <div class="home-left"><section class="card enter">
        <ProfileEditor value={p} onChange={change} />
        {invited && <button class="btn big primary" disabled={busy} onClick={() => go(invited)}>{busy ? 'Đang vào phòng' : `Vào phòng ${invited}`}</button>}
        <button class={`btn big ${invited ? 'ghost' : 'primary'}`} disabled={busy} onClick={() => go(null)}>{busy && !invited ? 'Đang kết nối' : 'Tạo phòng mới'}</button>
        {!invited && (
          <form class="row" onSubmit={e => { e.preventDefault(); go(code) }}>
            <input class="code" aria-label="Mã phòng" value={code} maxLength={5} placeholder="Mã phòng" autocomplete="off" onInput={e => setCode(e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
            <button class="btn" disabled={busy}>Vào phòng</button>
          </form>
        )}
        {s.status === 'lost' && <p class="hint">Chưa nối được máy chủ, đang thử lại.</p>}
      </section><PhotoFrame /></div>
      <section class="intro">
        {GAMES.map(g => <article key={g.kind} class={`${g.kind}-tint`}><GameIcon kind={g.kind} /><h2>{g.name}</h2><p>{g.how}</p></article>)}
        <p class="hint">Sếp tới? Bấm nút đỏ hoặc phím Esc. Muốn quay lại thì bấm Esc lần nữa, hoặc chạm số 100% ở góc dưới bảng tính.</p>
      </section>
    </main>
  )
}

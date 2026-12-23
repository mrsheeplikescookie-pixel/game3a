import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/700.css'
import './style.css'
import './fx.ts'
import './fun.css'
import './boss.css'
import { render } from 'preact'
import { BossScreen, PanicButton, useBoss } from './boss.tsx'
import { Home } from './home.tsx'
import { loadProfile, local, openRoom, useStore } from './net.ts'
import { RoomScreen } from './room.tsx'

const cleanCode = () => location.hash.slice(1).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)

function App() {
  const boss = useBoss()
  const s = useStore()
  return (
    <>
      <div class="game" inert={boss} aria-hidden={boss}>
        {s.view ? <RoomScreen v={s.view} /> : <Home invited={cleanCode()} />}
        <PanicButton />
        {s.error && <div class="toast" role="alert">{s.error}</div>}
      </div>
      {boss && <BossScreen />}
    </>
  )
}

render(<App />, document.getElementById('app')!)
// Tải lại trang giữa ván: vào thẳng phòng cũ, không hỏi lại.
const code = cleanCode()
if (code.length === 5 && local.get('last', '') === code && loadProfile().name) openRoom(code)
window.addEventListener('hashchange', () => location.reload())

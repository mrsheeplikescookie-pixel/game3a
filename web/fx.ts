import { local } from './net.ts'

/** Hiệu ứng chuyển động. Mặc định theo cài đặt của máy, người chơi đổi được bằng nút trên đầu phòng. */
export const fxOn = () => local.get('fx', !matchMedia('(prefers-reduced-motion: reduce)').matches)
const apply = () => document.documentElement.classList.toggle('calm', !fxOn())
export const setFx = (on: boolean) => { local.set('fx', on); apply() }
apply()

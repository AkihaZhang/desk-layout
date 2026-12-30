import { periods, resolveLight, setLight } from '../model/daylight.js'

const $ = s => document.querySelector(s)
const each = (s, fn) => document.querySelectorAll(s).forEach(fn)
const pressed = (el, v) => el.setAttribute('aria-pressed', String(v))
const clock = now => [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':')
export function skyControls({ get, refresh, remember }) {
  const button = $('#sceneTime'),
    panel = $('#skyPanel'),
    lamp = $('#lampSwitch')
  function draw(now = new Date()) {
    const { r } = get(),
      auto = r.dayMode === 'auto',
      name = periods[r.time],
      on = r.lightOn,
      manual = r.lampMode !== 'auto'
    document.body.dataset.light = r.time
    document.documentElement.style.colorScheme = r.time === 'night' ? 'dark' : 'light'
    $('#timeText').textContent = (auto ? '自动 · ' : '预览 · ') + name
    $('#localTime').textContent = clock(now)
    button.title = (auto ? '跟随本地时间' : '手动预览') + ' · ' + name + '　' + clock(now)
    button.setAttribute('aria-label', '切换昼夜，' + button.title)
    each('[data-period-icon]', e => (e.hidden = e.dataset.periodIcon !== r.time))
    each('[data-period],[data-hopt="time"]', e =>
      pressed(e, (e.dataset.period || e.dataset.choice) === r.dayMode),
    )
    each('[data-htoggle="lightOn"]', e => (e.checked = on))
    $('#lampText').textContent = on ? '灯开' : '灯关'
    $('#lampState').textContent = manual ? '手动' : '自动'
    lamp.title =
      (on ? '关灯' : '开灯') + ' · ' + (manual ? '手动优先，在昼夜菜单恢复自动' : '随夜间自动开灯')
    lamp.setAttribute('aria-label', lamp.title)
    pressed(lamp, on)
    pressed($('#lampFollow'), !manual)
    $('#lampFollowText').textContent = manual ? '恢复夜间自动开灯' : '夜间自动开灯'
    $('#lampNote').textContent = manual
      ? '手动' + (on ? '开灯' : '关灯') + '已优先，切换昼夜时会保留。'
      : '白天和黄昏关灯，夜间开灯。点灯泡可以随时改动。'
  }
  function menu(open, focus = false) {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    if (focus)
      (open ? panel.querySelector('[data-period][aria-pressed=true]') : button)?.focus({
        preventScroll: true,
      })
  }
  function change(key, val) {
    const { r } = get()
    if ((key === 'time' && r.dayMode === val) || (key === 'lampMode' && r.lampMode === val)) {
      draw()
      return
    }
    remember()
    const changed = setLight(r, key, val)
    draw()
    refresh(changed)
  }
  const tick = () => {
    const now = new Date(),
      changed = resolveLight(get().r, now)
    draw(now)
    if (changed) refresh(true)
  }
  let timer
  function schedule() {
    clearTimeout(timer)
    if (document.hidden) return
    tick()
    timer = setTimeout(schedule, 60025 - (Date.now() % 60000))
  }
  button.addEventListener('click', e => menu(panel.hidden, !e.detail))
  lamp.addEventListener('click', () => {
    menu(false)
    change('lightOn', !get().r.lightOn)
  })
  panel.addEventListener('click', e => {
    const el = e.target.closest('button')
    if (!el) return
    const key = el.dataset.period
    if (key) change('time', key)
    if (el.id === 'lampFollow') change('lampMode', 'auto')
    menu(false, !e.detail)
  })
  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !button.contains(e.target) && !panel.contains(e.target)) menu(false)
  })
  document.addEventListener('focusin', e => {
    if (!panel.hidden && e.target !== button && !panel.contains(e.target)) menu(false)
  })
  document.addEventListener(
    'keydown',
    e => {
      if (!panel.hidden && e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        menu(false, true)
      }
    },
    true,
  )
  for (const name of ['pageshow', 'focus']) window.addEventListener(name, schedule)
  document.addEventListener('visibilitychange', schedule)
  schedule()
  return { draw, change }
}

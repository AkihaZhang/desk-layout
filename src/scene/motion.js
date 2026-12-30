import { clamp } from '../model/state.js'

// The scene owns a single on-demand RAF. Keys store direction only. Continuous
// movement is evaluated just before rendering, using elapsed real time.
export function navigation(camera, get, active, invalidate) {
  const keys = new Set(),
    moved = new Set()
  let time = 0,
    fast = false
  const keyFor = e =>
    /^(Key[WASDQE])$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()
  const moving = () => keys.size > 0
  function stop() {
    keys.clear()
    moved.clear()
    time = 0
    fast = false
  }
  function start(e) {
    if (!active()) return false
    const key = keyFor(e)
    if (e.key === 'Shift') {
      fast = true
      return false
    }
    if (!['w', 'a', 's', 'd', 'q', 'e'].includes(key)) return false
    if (!keys.size) time = performance.now()
    keys.add(key)
    fast = e.shiftKey
    invalidate()
    return true
  }
  function step(dt) {
    const { r } = get()
    const n = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
    const side = n('d', 'a'),
      forward = n('w', 's'),
      up = n('e', 'q')
    const yaw = camera.rotation.y,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    const dist = (dt * (fast ? 190 : 82)) / Math.max(1, Math.hypot(side, forward, up))
    const p = camera.position
    p.x = clamp(p.x + dist * (dz * side - dx * forward), 1.5, r.L - 1.5)
    p.z = clamp(p.z + dist * (-dx * side - dz * forward), 1.5, r.D - 1.5)
    p.y = clamp(p.y + dist * up, 12, r.H - 6)
    for (const k of keys) moved.add(k)
  }
  function advance(t) {
    if (!moving()) return false
    if (!active() || document.hidden) {
      stop()
      return false
    }
    step(clamp((t - time) / 1000, 0.001, 0.05))
    time = t
    return true
  }
  window.addEventListener('keyup', e => {
    if (e.key === 'Shift') fast = false
    const k = keyFor(e)
    if (!keys.has(k)) return
    if (active() && !moved.has(k)) {
      step(1 / 60)
      invalidate()
    }
    keys.delete(k)
    moved.delete(k)
    if (!keys.size) stop()
  })
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', stop)
  document.addEventListener('focusin', e => {
    if (e.target.matches('input,select,textarea,dialog,dialog *,[contenteditable="true"]')) stop()
  })
  return { start, stop, advance, moving }
}

// Rescale the WebGL drawing buffer only during sustained motion on large or
// slow displays. CSS dimensions, raycasting and high-res PNGs stay unchanged.
export function motionBudget(renderer, host, get, invalidate) {
  const meter = document.querySelector('#fps'),
    control = document.querySelector('#motionControl')
  const menu = document.querySelector('#motionMenu')
  let until = 0,
    wake = 0,
    active = false,
    at = 0,
    frames = 0,
    factor = 1,
    cooldown = 0
  const full = () => Math.min(window.devicePixelRatio || 1, 2)
  const mode = () => get().r.quality || 'auto'
  const names = { auto: '自动', speed: '流畅', native: '原画' }
  function size(moving) {
    const pixels = Math.max(1, host.clientWidth * host.clientHeight)
    const limit = mode() === 'speed' ? 950000 : 2250000
    let next = full()
    if (moving && mode() !== 'native') {
      const target = Math.sqrt(limit / pixels)
      next = clamp(
        Math.min(next, target, mode() === 'speed' ? 1 : 2) * (mode() === 'auto' ? factor : 1),
        0.65,
        full(),
      )
    }
    if (Math.abs(renderer.getPixelRatio() - next) > 0.002) renderer.setPixelRatio(next)
  }
  function updateMeter(v) {
    if (!meter) return
    if (meter.textContent !== v) meter.textContent = v
  }
  function settle() {
    if (performance.now() < until - 1) {
      wake = setTimeout(settle, Math.max(10, until - performance.now() + 2))
      return
    }
    active = false
    wake = 0
    frames = 0
    at = 0
    size(false)
    updateMeter(names[mode()])
    invalidate()
  }
  function pulse() {
    const now = performance.now()
    until = now + 205
    if (!active) {
      active = true
      frames = 0
      at = 0
      factor = 1
      cooldown = 0
    }
    if (!wake) wake = setTimeout(settle, 213)
  }
  function frame(t) {
    if (!active) return
    if (!at) {
      at = t
      size(true)
      return
    }
    frames++
    const elapsed = t - at
    if (elapsed < 445) return
    const rate = (frames * 1000) / elapsed
    updateMeter(Math.round(rate) + ' FPS')
    if (mode() === 'auto' && rate < 54 && t > cooldown && factor > 0.51) {
      factor = Math.max(0.5, factor * clamp(Math.sqrt(rate / 60), 0.72, 0.92))
      cooldown = t + 780
      size(true)
    }
    at = t
    frames = 0
  }
  function refresh() {
    if (!active) updateMeter(names[mode()])
    for (const b of document.querySelectorAll('[data-quality]'))
      b.setAttribute('aria-pressed', String(mode() === b.dataset.quality))
  }
  function open(v) {
    menu.hidden = !v
    control.setAttribute('aria-expanded', String(v))
    refresh()
  }
  if (control && menu) {
    document.addEventListener('click', e => {
      if (e.target.closest('#motionControl')) return open(menu.hidden)
      const b = e.target.closest('[data-quality]')
      if (b) {
        get().r.quality = b.dataset.quality
        factor = 1
        size(active)
        invalidate()
        open(false)
        return
      }
      if (!menu.hidden && !menu.contains(e.target)) open(false)
    })
    document.addEventListener(
      'keydown',
      e => {
        if (e.key === 'Escape' && !menu.hidden) {
          e.stopImmediatePropagation()
          open(false)
        }
      },
      true,
    )
  }
  refresh()
  return {
    pulse,
    frame,
    refresh,
    size,
    full,
    get active() {
      return active
    },
  }
}

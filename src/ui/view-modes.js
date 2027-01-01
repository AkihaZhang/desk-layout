import { icon, icons } from './icons.js'

const $ = selector => document.querySelector(selector)
export const isViewing = () => document.body.classList.contains('observing')
const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement

// Keep transient viewing controls out of layouts, undo/redo and exported HTML.
// This allowlist covers both pointer activation and keyboard-triggered buttons.
// Input and change are editing operations. The lighting controls use buttons.
const allowed = [
  '#viewModes',
  '.modebar',
  '#skyTools',
  '.roomcams',
  '.views [data-camera]',
  '.zoom [data-action]',
  '#view canvas',
].join(',')
const editorAreas = [
  '.schemebar',
  '.righttools',
  '.insignia',
  'main > aside',
  '#featureDock',
  '.roomtools',
  '.toolbar',
  '.views [data-action]',
  '#psSwitcher',
  '#drawerSwitcher',
  '#socketSwitcher',
  '#motionControl',
  '#motionMenu',
  '#layerIndicator',
].join(',')

function label(button, active, glyph, title, hint = title) {
  button.setAttribute('aria-pressed', String(active))
  button.setAttribute('aria-label', title)
  button.title = hint
  button.innerHTML = icon(glyph) + '<span></span>'
  button.lastElementChild.textContent = title
  icons(button)
}

export function bindViewModes({ stage, prepare, refresh, message, expand }) {
  const modes = $('#viewModes'),
    viewer = $('#viewToggle'),
    fullscreen = $('#fullscreenToggle')
  const sky = $('#skyTools'),
    canvas = $('#view canvas'),
    editLabel = canvas.getAttribute('aria-label')
  let scheduled = 0,
    pending = false,
    fill = false,
    restoreSidebar = false
  function reflow() {
    if (!scheduled)
      scheduled = requestAnimationFrame(() => {
        scheduled = 0
        stage.reflow()
      })
  }
  function observe(active, focusButton = true) {
    if (active === isViewing()) return
    if (active) {
      prepare()
      // Re-use the same clock and buttons, including their handlers and manual override.
      modes.before(sky)
    } else $('#featurePanel').before(sky)
    document.body.classList.toggle('observing', active)
    for (const area of document.querySelectorAll(editorAreas)) area.inert = active
    canvas.setAttribute(
      'aria-label',
      active ? '只读观赏。拖动旋转视角，滚轮缩放。在室内按 W A S D 移动，Q 和 E 升降。' : editLabel,
    )
    label(
      viewer,
      active,
      active ? 'Pencil' : 'ScanEye',
      active ? '返回编辑' : '观赏模式',
      active ? '返回编辑，继续摆放物品' : '观赏模式 · 只浏览，不编辑物品',
    )
    refresh()
    reflow()
    if (focusButton) viewer.focus({ preventScroll: true })
  }
  viewer.addEventListener('click', () => observe(!isViewing()))
  function blockEditor(event) {
    if (!isViewing()) return
    if (event.type === 'click' && event.target.closest?.(allowed)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  for (const type of ['click', 'input', 'change', 'beforeinput', 'drop'])
    window.addEventListener(type, blockEditor, true)

  // Use the actual fullscreen element as the source of truth, including Esc,
  // system gestures, another display and cross-application switches.
  function sync() {
    const actual = Boolean(fullscreenElement())
    label(
      fullscreen,
      actual || fill,
      actual || fill ? 'Minimize' : 'Maximize',
      actual ? '退出全屏' : fill ? '退出铺满' : '全屏',
      actual ? '退出全屏 · Esc' : fill ? '退出页内铺满 · Esc' : '全屏',
    )
    reflow()
  }
  function pageFill(value) {
    if (value) {
      restoreSidebar = !document.body.classList.contains('expanded')
      if (restoreSidebar) expand()
      message('当前浏览器未提供系统全屏，已在页面内铺满。按 Esc 退出。', 3600)
    } else if (restoreSidebar && document.body.classList.contains('expanded')) expand()
    fill = value
    sync()
  }
  async function toggleFullscreen() {
    if (pending) return
    if (fill) return pageFill(false)
    const root = document.documentElement,
      exiting = Boolean(fullscreenElement())
    const request = root.requestFullscreen || root.webkitRequestFullscreen
    const exit = document.exitFullscreen || document.webkitExitFullscreen
    pending = true
    try {
      if (exiting) await exit.call(document)
      else if (request) await request.call(root)
      else pageFill(true)
    } catch {
      if (exiting) message('请使用 Esc 或浏览器控件退出全屏')
      else if (!fullscreenElement()) pageFill(true)
    } finally {
      pending = false
      sync()
    }
  }
  fullscreen.addEventListener('click', toggleFullscreen)
  for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(type, sync)
  window.addEventListener(
    'keydown',
    event => {
      if (event.key !== 'Escape' || $('dialog[open]') || (!fullscreenElement() && !fill)) return
      event.stopImmediatePropagation()
      if (!event.repeat) toggleFullscreen()
    },
    true,
  )
  window.addEventListener('resize', reflow)
  window.visualViewport?.addEventListener('resize', reflow)
  sync()
  if (new URLSearchParams(location.search).get('mode') === 'view') observe(true, false)
}

import { monitorDims, displayFields, editDimension } from './model/measurements.js'
import { bindViewModes, isViewing } from './ui/view-modes.js'
import { bindSizeEditor } from './ui/size-ui.js'
import { resolveLight } from './model/daylight.js'
import { skyControls } from './ui/sky-ui.js'
import { enableHints } from './ui/hints.js'
import { featureFind } from './ui/feature-find.js'
import { snapshots } from './ui/snapshots.js'
import { wireShown, level, putLevel } from './model/layers.js'
import { layerUI } from './ui/layer-ui.js'
import { defaultHouse, createHouse } from './ui/house-ui.js'
import { initialRoom, applyDeskChange, syncGeometry, upgradeAP } from './model/space.js'
import {
  dimensions,
  copy,
  initialAll,
  initial,
  visible,
  round,
  limit,
  COLORS,
  netNames,
  clamp,
  candidateInset,
  normalizeBore,
} from './model/state.js'
import { fitPaper } from './ui/trial.js'
import { setup } from './scene/stage.js'
import { portResult } from './ui/port-controls.js'

import { icons, icon } from './ui/icons.js'
import { dot, dims, deskPanels } from './ui/desk-panels.js'

const original = '<!doctype html>' + document.documentElement.outerHTML
const $ = q => document.querySelector(q),
  $$ = q => [...document.querySelectorAll(q)]
const saved = JSON.parse($('#saved').textContent)
let g = { ...dimensions, ...saved?.g },
  plans = saved?.plans || initialAll(g)
let which = saved?.which || 'A',
  s = plans[which]
const defaults = {
  view: 'angle',
  tab: 'layout',
  wire: 'normal',
  socket: 'empty',
  socketMeasure: false,
  selected: 'pc',
  mark: false,
  drawers: false,
  measure: false,
  noCab: false,
  route: 'bore',
  net: false,
  parts: false,
  compare: false,
  lidOff: false,
}
let ui = { ...defaults, ...(saved?.ui || {}) }
const inspectingPS = () => ['psFront', 'psBack'].includes(ui.view)
const inDrawer = () => ['xiView', 'phonesView'].includes(ui.view)
const aside = $('#sidebar'),
  undo = [],
  redo = []
let r = saved?.r || initialRoom(g),
  h = { ...defaultHouse, ...saved?.h },
  house,
  layers,
  bookmarks = saved?.bookmarks || []
resolveLight(r)
upgradeAP(r)
syncGeometry(r, g)
const get = () => ({ s, g, ui, focusWire, r, h, plans, which, viewing: isViewing() })
function worldData(data) {
  if (!data) return copy({ r, g, plans, which, ui })
  const v = copy(data)
  r = v.r
  resolveLight(r)
  upgradeAP(r)
  g = { ...dimensions, ...v.g }
  plans = v.plans
  which = v.which
  s = plans[which]
  ui = v.ui
}
let sky,
  shots,
  stage,
  toastTimer,
  oldTab = null,
  expanded = false,
  focusWire = null
function message(t, timer = 2550) {
  let e = $('#toast')
  e.textContent = t
  e.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (e.hidden = true), timer)
}
function press(css, t) {
  for (let b of $$(css)) b.setAttribute('aria-pressed', String(t(b)))
}
function capture() {
  return {
    state: worldData(),
    h: copy(h),
    camera: copy(house.world.cameraState()),
    deskCamera: copy(stage.cameraState()),
    focusWire,
  }
}
function applyFrame(v) {
  worldData(v.state)
  h = { ...defaultHouse, ...copy(v.h || {}) }
  focusWire = v.focusWire || null
  if (!visible(s, ui.selected)) ui.selected = 'pc'
  if (!ui.net && ui.wire === 'net') ui.wire = 'all'
  if ((s.poses.pc.top || ui.route !== 'bore') && ['port', 'corner', 'gap'].includes(ui.view))
    ui.view = 'back'
  syncGeometry(r, g)
  house.clearTape()
  stage.build()
  stage.view(ui.view)
  stage.loadCamera(v.deskCamera)
  house.world.view(h.cam)
  house.world.loadCamera(v.camera)
  house.switchMode(h.active)
  stage.invalidate()
  historyUi()
}
function remember() {
  undo.push(capture())
  if (undo.length > 48) undo.shift()
  redo.length = 0
  historyUi()
}
function historyUi() {
  $('[data-action="undo"]').disabled = !undo.length
  $('[data-action="redo"]').disabled = !redo.length
}
function recall(from, to) {
  if (!from.length) return
  clearTimeout(toastTimer)
  $('#toast').hidden = true
  to.push(capture())
  applyFrame(from.pop())
}
function paintUI(resetScroll = false) {
  if (isViewing()) {
    press('[data-camera]', b => b.dataset.camera === ui.view)
    press('[data-look]', b => b.dataset.look === h.cam)
    document.body.classList.toggle('inside', h.active && house.world.inside)
    return
  }
  const { layout, sizing, drawerInfo, socketInfo, wireContent } = deskPanels(get(), stage)
  sky?.draw()
  r.audioDevice = s.audio === 'bar' ? 'bar' : 'right'
  for (const details of aside.querySelectorAll('details[data-section]'))
    ui[details.dataset.section] = details.open
  if (!visible(s, ui.selected)) ui.selected = 'pc'
  press('[data-scheme]', b => b.dataset.scheme === which)
  press('[data-camera]', b => b.dataset.camera === ui.view)
  press('[data-tab]', b => b.dataset.tab === ui.tab)
  const single = ui.tab === 'wiring' && stage.paths().find(a => a.name === focusWire)
  const highlight = !!single || !['normal', 'off'].includes(ui.wire)
  press(
    '.toolbar button',
    b =>
      ({
        measure: ui.view === 'outlet' ? ui.socketMeasure : ui.measure,
        wire: highlight,
        drawers: ui.drawers,
        cab: ui.noCab,
        expand: expanded,
      })[b.dataset.action],
  )
  const key = $('#key')
  key.hidden =
    !highlight ||
    !level(r, 'wires') ||
    (single && !wireShown(r, single)) ||
    ['port', 'corner', 'gap'].includes(ui.view)
  const portButton = $('.views [data-action="port"]')
  portButton.hidden = s.poses.pc.top
  portButton.setAttribute('aria-pressed', String(['port', 'corner', 'gap'].includes(ui.view)))
  if (single)
    key.innerHTML =
      '<span>' +
      dot(single.type) +
      single.name +
      ' · 含余量 ' +
      ((single.length + single.extra) / 100).toFixed(2) +
      ' m</span>'
  else if (highlight)
    key.innerHTML = Object.keys(COLORS)
      .filter(k => (k !== 'net' || ui.net) && (ui.wire === 'all' || ui.wire === k))
      .map(k => '<span>' + dot(k) + netNames[k] + '</span>')
      .join('')
  $('#hint').hidden = highlight && innerWidth < 1080
  $('#hint .wide').textContent =
    ui.view === 'port'
      ? '拖动白色护圈定位　·　紫虚线为琴罩前沿'
      : '拖动设备调整位置　·　拖空白旋转　·　滚轮缩放'
  const close = ui.view === 'outlet' && !h.active
  $('#socketSwitcher').hidden = !close
  const showPS = inspectingPS() && !h.active
  document.body.classList.toggle('ps-inspect', showPS)
  $('#psSwitcher').hidden = !showPS
  press(
    '#psSwitcher button',
    b => b.dataset.action === ui.view || (b.dataset.action === 'psWire' && ui.wire !== 'off'),
  )
  if (showPS) {
    key.hidden = true
    $('#hint .wide').textContent = 'PS5 Slim　·　拖动旋转　·　滚轮缩放'
  }
  const collection = inDrawer() && !h.active
  const strip = $('#drawerSwitcher')
  strip.hidden =
    showPS ||
    !ui.drawers ||
    g.deskLook === 'simple' ||
    close ||
    (!h.active && ['floor', 'gap', 'port', 'corner'].includes(ui.view))
  strip.querySelector('[data-action="phonesView"]').hidden = g.drawerH < 11.8
  strip.querySelector('[data-action="leaveCollection"]').hidden = !collection
  press('#drawerSwitcher button', b => b.dataset.action === ui.view)
  document.body.classList.toggle('browsing-drawer', collection)
  if (collection) {
    key.hidden = true
    $('#hint').hidden = true
  }
  $('.roomtools [data-hact="drawers"]').disabled = g.deskLook === 'simple'
  press('[data-set="socket"]', e => e.dataset.val === ui.socket)
  if (close) {
    key.hidden = true
    $('#hint .wide').textContent = '屏幕后 · 两片五孔面板　·　拖动旋转'
  }
  const scroll = oldTab !== ui.tab || resetScroll ? 0 : aside.scrollTop
  aside.innerHTML = close
    ? socketInfo()
    : collection
      ? drawerInfo()
      : ui.tab === 'layout'
        ? layout()
        : ui.tab === 'size'
          ? sizing()
          : wireContent()
  if (g.noPiano) {
    for (const b of aside.querySelectorAll('[data-action="gap"],[data-action="corner"]'))
      b.disabled = true
  }
  if (g.deskLook === 'simple') {
    const a = aside.querySelector('[data-toggle="drawers"]')
    if (a) a.disabled = true
  }
  $('.toolbar [data-action="drawers"]').disabled = g.deskLook === 'simple'
  stage?.motion.refresh()
  icons(aside)
  aside.scrollTop = scroll
  oldTab = ui.tab
  historyUi()
  house?.refresh(resetScroll)
  layers?.render()
}
function choose(id, mark = true) {
  ui.selected = id
  ui.mark = mark
  if (ui.tab === 'size') ui.tab = 'layout'
  if (ui.view === 'floor' && id !== 'pc') stage.view('angle')
  stage.selectedBounds()
  stage.invalidate()
  paintUI()
}
function adjust(k, x, z) {
  s.poses[k].x = x
  s.poses[k].z = z
  limit(s.poses[k], g, k, s.pad)
  stage.sync()
  if (ui.tab === 'layout') {
    const a = $('[data-field="x"]'),
      b = $('[data-field="z"]')
    if (a && b) {
      a.value = s.poses[k].x
      b.value = s.poses[k].z
    }
    const v = $('#overview')
    if (v) {
      v.innerHTML = deskPanels(get(), stage).overview()
      icons(v)
    }
  } else if (ui.tab === 'wiring') {
    const p = stage.paths(),
      single = p.find(w => w.name === focusWire)
    if (single)
      $('#key').innerHTML =
        '<span>' +
        dot(single.type) +
        single.name +
        ' · 含余量 ' +
        ((single.length + single.extra) / 100).toFixed(2) +
        ' m</span>'
    for (const item of $$('button[data-wire-name]')) {
      const row = p.find(v => v.name === item.dataset.wireName)
      if (!row) continue
      item.querySelector('.wlen').textContent = (row.length / 100).toFixed(2) + ' /'
      item.querySelector('strong').textContent = ((row.length + row.extra) / 100).toFixed(2) + ' m'
    }
  }
}
function changeDim(id, val) {
  editDimension({ r, g, plans }, id, val)
  stage.build()
  if (['w', 'h', 'd', 's', 'u'].includes(id) || ui.view === 'gap') stage.view(ui.view, true)
}
function setTab(t) {
  if (ui.view === 'outlet') {
    stage.view(ui.fromSocket || 'angle')
  }
  if (inDrawer() || inspectingPS()) stage.view('angle')
  focusWire = null
  if (t === 'wiring' && ['floor', 'under'].includes(ui.view)) stage.view('back')
  if (t === 'wiring' && !['display', 'sound', 'power', 'net', 'usb', 'all'].includes(ui.wire))
    ui.wire = 'all'
  if (t !== 'wiring' && ui.tab === 'wiring') ui.wire = 'normal'
  if (t === 'size') ui.measure = true
  if (t === 'wiring') ui.measure = false
  ui.tab = t
  ui.mark = false
  stage.selectedBounds()
  stage.drawWires()
  paintUI(true)
}
function saveData(data, suffix, baseName = '桌面布局规划') {
  const a = document.createElement('a'),
    url = URL.createObjectURL(data)
  a.href = url
  a.download = baseName + '-' + which + '.' + suffix
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 45000)
}
function saveHtml() {
  const sd = JSON.stringify({
    g,
    plans,
    which,
    ui: { ...ui, mark: false },
    camera: stage.cameraState(),
    r,
    h: { ...h, mark: false, tool: 'move' },
    bookmarks,
    roomCamera: house.world.cameraState(),
  }).replace(/</g, '\\u003c')
  const file = original.replace(
    /(<script type="application\/json" id="saved">).*?(<\/script>)/s,
    (m, a, b) => a + sd + b,
  )
  saveData(new Blob([file], { type: 'text/html;charset=utf-8' }), 'html', '桌面布局规划-全屋互动3D')
}

function setMenu(val) {
  $('#exports').hidden = !val
  $('[data-action="exports"]').setAttribute('aria-expanded', String(val))
}
function resizeArea() {
  expanded = !expanded
  document.body.classList.toggle('expanded', expanded)
  const b = $('[data-action="expand"]')
  b.innerHTML = icon(expanded ? 'Minimize2' : 'Maximize2')
  icons(b)
  b.title = expanded ? '还原面板' : '展开模型区'
  b.setAttribute('aria-label', b.title)
}
async function run(a) {
  if (isViewing() && !['plus', 'minus', 'recenter'].includes(a)) return
  if (a === 'psFront' || a === 'psBack') {
    if (layers.opened()) layers.open(false)
    if (!s.ps || !level(r, 'ps')) {
      remember()
      s.ps = true
      putLevel(r, 'ps', 100)
    }
    if (!inspectingPS() || h.active)
      ui.fromPs = {
        home: h.active,
        view: inspectingPS() ? 'angle' : ui.view,
        camera: stage.cameraState(),
        tab: ui.tab,
        wire: ui.wire,
        selected: ui.selected,
        measure: ui.measure,
      }
    if (h.active) house.switchMode(false)
    ui.selected = 'ps'
    ui.mark = false
    ui.tab = 'layout'
    ui.measure = false
    focusWire = null
    if (!inspectingPS()) ui.wire = 'normal'
    stage.sync()
    stage.view(a)
    paintUI(true)
    return
  }
  if (a === 'psWire') {
    ui.wire = ui.wire === 'off' ? 'normal' : 'off'
    stage.drawWires()
    paintUI()
    return
  }
  if (a === 'leavePs') {
    const from = ui.fromPs || {}
    delete ui.fromPs
    ui.wire = from.wire || 'normal'
    ui.tab = from.tab || 'layout'
    ui.selected = from.selected && visible(s, from.selected) ? from.selected : 'ps'
    ui.measure = !!from.measure
    stage.drawWires()
    stage.view(from.view || 'angle')
    if (from.camera) stage.loadCamera(from.camera)
    house.world.sync()
    house.switchMode(!!from.home)
    return
  }
  if (a === 'phonesView' || a === 'xiView') {
    if (g.deskLook === 'simple') {
      message('当前是开放书桌，可在全屋模式选择三抽书桌')
      return
    }
    if (a === 'phonesView' && g.drawerH < 11.8) {
      message('抽屉较浅，调整至 11.8 cm 以上可收纳耳机')
      return
    }
    if (layers.opened()) layers.open(false)
    const show = [
      'drawer',
      'desk',
      a === 'phonesView' ? 'drawer1' : 'drawer2',
      a === 'phonesView' ? 'phones' : 'xi',
    ]
    if (!ui.drawers || show.some(k => !level(r, k))) remember()
    if (!inDrawer() || h.active)
      ui.fromDrawer = {
        home: h.active,
        view: ui.view === 'outlet' || inDrawer() ? 'angle' : ui.view,
        open: ui.drawers,
        camera: inDrawer() || ui.view === 'outlet' ? null : stage.cameraState(),
      }
    for (let k of show) if (!level(r, k)) putLevel(r, k, 100)
    ui.drawers = true
    ui.mark = false
    stage.openDrawers(false)
    if (h.active) house.switchMode(false)
    stage.view(a)
    stage.selectedBounds()
    paintUI(true)
    return
  }
  if (a === 'leaveCollection') {
    const from = ui.fromDrawer || { view: 'angle', open: true }
    delete ui.fromDrawer
    ui.drawers = !!from.open
    stage.openDrawers(false)
    stage.view(from.view || 'angle')
    if (from.camera) stage.loadCamera(from.camera)
    house.world.sync()
    house.switchMode(!!from.home)
    return
  }
  if (a === 'addSnapshot') return shots.add()
  if (a.startsWith('readSnapshot')) return shots.go(Number(a.slice(12)))
  if (a.startsWith('dropSnapshot')) return shots.remove(Number(a.slice(12)))
  if (a === 'outlet') {
    if (['backRail', 'outlet', 'socketL', 'socketR'].some(k => !level(r, k))) {
      remember()
      for (const k of ['backRail', 'outlet', 'socketL', 'socketR']) putLevel(r, k, 100)
    }
    if (ui.view !== 'outlet') ui.fromSocket = ui.view
    ui.socket = 'empty'
    ui.socketSide = false
    ui.socketMeasure = false
    ui.mark = false
    focusWire = null
    stage.view('outlet')
    stage.selectedBounds()
    paintUI(true)
    return
  }
  if (a === 'socketSide') {
    ui.socketSide = !ui.socketSide
    ui.socketMeasure = false
    stage.view('outlet')
    paintUI()
    return
  }
  if (a === 'socketMeasure' || (a === 'measure' && ui.view === 'outlet')) {
    ui.socketSide = false
    ui.socketMeasure = !ui.socketMeasure
    ui.socket = 'empty'
    stage.view('outlet')
    paintUI()
    return
  }
  if (a === 'endOutlet') {
    stage.view(ui.fromSocket || 'angle')
    stage.drawWires()
    paintUI(true)
    return
  }
  if (a === 'port' || a === 'corner' || a === 'gap') {
    if (s.poses.pc.top) return
    if (ui.route !== 'bore') {
      remember()
      ui.route = 'bore'
      stage.build()
    }
    ui.measure = false
    ui.wire = 'all'
    ui.tab = 'wiring'
    ui.mark = false
    focusWire = null
    stage.view(a)
    stage.drawWires()
    stage.selectedBounds()
    paintUI(true)
    return
  }
  if (a === 'widen') {
    remember()
    const old = copy(g)
    g.gap = 7
    applyDeskChange(r, old, g, 'gap')
    focusWire = null
    ui.wire = 'all'
    ui.mark = false
    stage.build()
    stage.view('gap')
    paintUI(true)
    return
  }
  if (a === 'editSize') {
    const was = inDrawer()
    setTab('size')
    if (was) $('[data-field="drawerH"]')?.focus()
    return
  }
  if (a === 'resetScreen') {
    remember()
    for (const [k] of monitorDims) if (dimensions[k] !== g[k]) changeDim(k, dimensions[k])
    paintUI()
    return
  }
  if (a === 'undo') return recall(undo, redo)
  if (a === 'redo') return recall(redo, undo)
  if (a === 'exports') return setMenu($('#exports').hidden)
  if (a === 'paper') {
    saveData(
      new Blob([fitPaper(g)], { type: 'text/html;charset=utf-8' }),
      'html',
      '过线试穿纸样-净径' + g.clear + 'mm',
    )
    return message('已生成 A4 纸样，请按原大打印并核对 100 mm 标尺')
  }
  if (a === 'guide') return $('#guide').showModal()
  if (a === 'close') return $('#guide').close()
  if (h.active && (a === 'plus' || a === 'minus')) return house.world.zoom(a === 'plus' ? 1.2 : 1 / 1.2)
  if (h.active && a === 'recenter') return house.world.view(h.cam)
  if (a === 'plus' || a === 'minus') return stage.zoom(a === 'plus' ? 1.2 : 1 / 1.2)
  if (a === 'recenter') return stage.view(ui.view)
  if (a === 'save') {
    saveHtml()
    return message('已生成带当前摆放和尺寸的离线副本')
  }
  if (a === 'glb' || a === 'closed' || a === 'snap') {
    const model = a !== 'snap',
      closed = a === 'closed'
    try {
      message('正在生成文件…', 14000)
      ui.mark = false
      stage.selectedBounds()
      const blob = await (model ? stage.glb(closed) : stage.snap())
      saveData(
        blob,
        model ? 'glb' : 'png',
        h.active
          ? model
            ? closed
              ? '桌面布局规划-全屋四墙'
              : '桌面布局规划-全屋剖面'
            : '全屋视角'
          : model
            ? '桌面布局规划-书桌'
            : '桌面布局规划-视角',
      )
      message('已生成 ' + (model ? 'GLB 模型' : 'PNG 快照'))
    } catch (e) {
      console.error(e)
      message('导出失败。请用新版浏览器重试。')
    }
    return
  }
  if (a === 'expand') resizeArea()
  if (a === 'drawers' && g.deskLook !== 'simple') {
    if (ui.view === 'floor' || inDrawer()) stage.view('angle')
    ui.drawers = !ui.drawers
    stage.openDrawers()
  }
  if (a === 'measure') {
    ui.measure = !ui.measure
    if (ui.measure && (ui.wire !== 'normal' || focusWire)) {
      ui.wire = 'normal'
      focusWire = null
      stage.drawWires()
    }
  }
  if (a === 'cab') ui.noCab = !ui.noCab
  if (a === 'wire') {
    if (focusWire) {
      focusWire = null
      ui.wire = 'normal'
      stage.drawWires()
      paintUI()
      return
    }
    if (ui.wire === 'normal') return setTab('wiring')
    ui.wire = 'normal'
    stage.drawWires()
  }
  if (a === 'rotate') {
    remember()
    s.poses.pc.rot = (s.poses.pc.rot + 1) % 4
    limit(s.poses.pc, g, 'pc', s.pad)
    ui.mark = true
    stage.sync()
  }
  if (a === 'reset') {
    remember()
    if (inDrawer()) stage.view('angle')
    plans[which] = s = initial(which, g)
    ui.mark = false
    ui.selected = 'pc'
    ui.drawers = false
    stage.openDrawers()
    stage.sync()
    message('已恢复方案 ' + which + ' 的设备位置')
  }
  if (a === 'dimensions') {
    remember()
    g = copy(dimensions)
    const original = initialRoom(g)
    r.o.desk = original.o.desk
    r.o.piano = original.o.piano
    r.o.cab = original.o.cab
    r.power = original.power
    syncGeometry(r, g)
    plans = initialAll(g)
    s = plans[which]
    stage.build()
    stage.view(ui.view)
    message('已恢复桌琴尺寸和设备方案')
  }
  if (a === 'back') stage.view('back')
  stage.invalidate()
  paintUI()
}
function setValue(key, value) {
  if (key === 'psEdition' && (g.psEdition === value || !['digital', 'disc'].includes(value))) return
  if (key === 'socket') {
    ui.socketMeasure = false
    ui.socket = value
    stage.invalidate()
    paintUI()
    return
  }
  if (key === 'wire') {
    ui.wire = value
    ui.measure = false
    focusWire = null
    stage.drawWires()
    paintUI()
    return
  }
  remember()
  if (key === 'psEdition') {
    g.psEdition = value
    if (g.deviceSizes) delete g.deviceSizes.ps
    for (const plan of Object.values(plans)) limit(plan.poses.ps, g, 'ps')
    stage.build()
    if (inspectingPS()) stage.view(ui.view, true)
    paintUI()
    return
  }
  if (key === 'height') {
    changeDim('h', Number(value))
    paintUI()
    return
  }
  if (key === 'level') {
    const top = value === 'top'
    if (s.poses.pc.top !== top) {
      s.poses.pc.top = top
      s.pad = !top
      if (top && ['under', 'floor', 'port', 'corner', 'gap'].includes(ui.view)) stage.view('angle')
      limit(s.poses.pc, g, 'pc', s.pad)
      ui.mark = true
    }
  } else if (key === 'audio') {
    s.audio = value
    if (!visible(s, ui.selected)) ui.selected = 'pc'
  } else if (key === 'route') {
    ui.route = value
    focusWire = null
    stage.build()
    if (value === 'bore') stage.view('port')
    else if (['port', 'corner', 'gap'].includes(ui.view)) stage.view('back')
  } else if (key === 'portPose') {
    g.inset = candidateInset(g, value)
    normalizeBore(g)
    focusWire = null
    stage.build()
    if (ui.view === 'gap' && value === 'open') stage.view('corner')
    else if (!['port', 'corner', 'gap'].includes(ui.view)) stage.view('port')
  } else if (key === 'diameter') {
    g.bore = Number(value)
    g.clear = { 50: 42, 60: 51, 80: 71 }[value]
    normalizeBore(g)
    stage.build()
  }
  stage.sync()
  paintUI()
}
document.addEventListener('click', e => {
  const button = e.target.closest('button')
  if (!button || button.dataset.action !== 'exports') setMenu(false)
  if (!button) return
  const { action, scheme, camera, tab, set, val, wireName } = button.dataset
  if (action) return run(action)
  if (scheme) {
    if (ui.view === 'outlet' || inDrawer() || inspectingPS()) stage.view('angle')
    which = scheme
    s = plans[which]
    ui.mark = false
    ui.selected = 'pc'
    focusWire = null
    if (['under', 'port', 'corner', 'gap'].includes(ui.view) && s.poses.pc.top) stage.view('angle')
    stage.sync()
    paintUI(true)
    return
  }
  if (camera) {
    if (!isViewing() && camera === 'floor') {
      ui.selected = 'pc'
      if (ui.tab === 'wiring') setTab('layout')
    }
    ui.mark = false
    stage.selectedBounds()
    stage.view(camera)
    paintUI()
    return
  }
  if (tab) {
    return setTab(tab)
  }
  if (set) {
    setValue(set, val)
    return
  }
  if (wireName) {
    if (['port', 'corner', 'gap'].includes(ui.view)) stage.view('back')
    focusWire = focusWire === wireName ? null : wireName
    ui.measure = false
    stage.drawWires()
    paintUI()
  }
})
document.addEventListener(
  'toggle',
  e => {
    const k = e.target.dataset?.section
    if (k && e.target.isConnected) ui[k] = e.target.open
  },
  true,
)
document.addEventListener('change', e => {
  let el = e.target,
    { field, toggle } = el.dataset
  if (el.id === 'object') {
    if (inspectingPS() && el.value !== 'ps') stage.view('angle')
    return choose(el.value)
  }
  if (field) {
    let v = el.valueAsNumber
    if (!Number.isFinite(v)) {
      paintUI()
      return
    }
    v = round(clamp(v, Number(el.min), Number(el.max)))
    remember()
    if (field === 'x' || field === 'z') {
      let p = s.poses[ui.selected]
      p[field] = v
      ui.mark = true
      adjust(ui.selected, p.x, p.z)
    } else changeDim(field, displayFields.has(field) ? Math.round(v * 10) / 100 : v)
  } else if (toggle) {
    if (toggle === 'measure' || toggle === 'noCab' || toggle === 'drawers' || toggle === 'lidOff') {
      ui[toggle] = el.checked
      if (toggle === 'drawers') {
        if (ui.view === 'floor' || inDrawer()) stage.view('angle')
        stage.openDrawers()
      }
    } else {
      remember()
      if (toggle === 'net') {
        focusWire = null
        ui.net = el.checked
        if (!ui.net && ui.wire === 'net') ui.wire = 'all'
      } else s[toggle] = el.checked
      if (toggle === 'pad') limit(s.poses.pc, g, 'pc', s.pad)
      if (!s.ps && inspectingPS()) stage.view('angle')
      if (!visible(s, ui.selected)) ui.selected = 'pc'
      stage.sync()
    }
  } else return
  stage.invalidate()
  paintUI()
})
document.addEventListener('keydown', e => {
  if ($('dialog[open]')) return
  if (isViewing()) {
    if (h.active && !e.altKey && !e.ctrlKey && !e.metaKey && house.world.walk(e)) e.preventDefault()
    return
  }
  if (e.key === 'Escape') {
    if (!h.active && ui.view === 'outlet') {
      run('endOutlet')
      return
    }
    if (!h.active && inspectingPS()) {
      run('leavePs')
      return
    }
    if (!h.active && inDrawer()) {
      run('leaveCollection')
      return
    }
    if (!$('#exports').hidden) setMenu(false)
    else if (expanded) {
      resizeArea()
      paintUI()
    } else {
      ui.mark = false
      stage.selectedBounds()
      stage.invalidate()
    }
  }
  if (e.target.matches?.('input,select,textarea')) {
    if (e.key === 'Enter' && e.target.type === 'number') e.target.blur()
    return
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    run(e.shiftKey ? 'redo' : 'undo')
    return
  }
  if (!e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'h') {
    if (e.repeat) return
    e.preventDefault()
    const key = h.active
      ? h.device || h.selected
      : ui.view === 'outlet'
        ? 'outlet'
        : inDrawer()
          ? ui.view === 'xiView'
            ? 'xi'
            : 'phones'
          : ui.selected
    if (key) {
      remember()
      putLevel(r, key, level(r, key) ? 0 : 100)
      stage.invalidate()
      paintUI()
    }
    return
  }
  if (h.active) return house.keydown(e)
  if (e.key.startsWith('Arrow') && ui.selected && ui.tab === 'layout') {
    e.preventDefault()
    let p = s.poses[ui.selected],
      v = e.shiftKey ? 5 : 1
    remember()
    ui.mark = true
    adjust(
      ui.selected,
      p.x + (e.key === 'ArrowLeft' ? -v : e.key === 'ArrowRight' ? v : 0),
      p.z + (e.key === 'ArrowUp' ? -v : e.key === 'ArrowDown' ? v : 0),
    )
    paintUI()
  }
})
async function boot() {
  try {
    icons()
    $$('#guide a').forEach(a => {
      a.target = '_blank'
      a.rel = 'noreferrer noopener'
    })
    stage = setup(get, {
      before: remember,
      select: choose,
      move: adjust,
      after: () => paintUI(),
      boreMove: () => {
        for (let k of ['inset', 'drop']) {
          const a = $('[data-field="' + k + '"]')
          if (a) a.value = g[k]
        }
        const t = $('#portResult')
        if (t) t.innerHTML = portResult(s, g)
      },
    })
    await stage.prepareAccessories()
    stage.build()
    stage.view(ui.view)
    stage.loadCamera(saved?.camera)
    house = createHouse({
      get,
      stage,
      lightChange: (k, v) => sky.change(k, v),
      remember,
      message,
      icons,
      press,
      paintUI,
      changeDim,
      run,
      load: worldData,
      bookmarks,
      savedCamera: saved?.roomCamera,
    })
    layers = layerUI({ get, stage, house, icons, remember, paintUI, message, run })
    shots = snapshots({
      bookmarks,
      get,
      capture,
      preview: stage.thumbnail,
      icons,
      saveData,
      message,
      restore: m => {
        const previous = capture()
        try {
          remember()
          if (layers.opened()) layers.open(false)
          applyFrame(m)
        } catch {
          undo.pop()
          applyFrame(previous)
          throw Error('快照不完整')
        }
      },
      repaint: () => {
        if (h.active && h.tab === 'size') house.refresh()
      },
    })
    sky = skyControls({
      get,
      remember: () => {
        if (!isViewing()) remember()
      },
      refresh: changed => {
        if (changed) {
          house.world.dirty()
          stage.invalidate()
        }
        historyUi()
      },
    })
    house.init()
    stage.paint()
    featureFind({
      sky,
      get,
      house,
      stage,
      run,
      layers,
      shots,
      bookmarks,
      paintUI,
      message,
      dims,
      monitorDims,
      setTab,
      icons,
    })
    const sizeEditor = bindSizeEditor({ get, stage, house, remember, paintUI, message })
    bindViewModes({
      stage,
      message,
      prepare() {
        sizeEditor.commit()
        layers.stopPicking()
        shots.open(false)
        setMenu(false)
        stage.endGesture()
        $('#toast').hidden = true
      },
      refresh() {
        house.world.stopWalk()
        stage.selectedBounds()
        paintUI()
      },
      expand() {
        resizeArea()
        paintUI()
      },
    })
    enableHints()
    const product = new URLSearchParams(location.search).get('product')
    if (product && !isViewing()) house.showProduct(product)
    document.body.dataset.ready = 'true'
  } catch (e) {
    console.error(e)
    $('#error').hidden = false
    $('#error span').textContent = String(e)
  }
}
boot()

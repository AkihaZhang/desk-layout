import { monitorDims, displayFields, editDimension } from './model/measurements.js'
import { sizeEditor, bindSizeEditor } from './ui/size-ui.js'
import { resolveLight } from './model/daylight.js'
import { skyControls } from './ui/sky-ui.js'
import { psOptions } from './ui/console-panel.js'
import { enableHints } from './ui/hints.js'
import { featureFind } from './ui/feature-find.js'
import { snapshots } from './ui/snapshots.js'
import { wireShown, level, putLevel } from './model/layers.js'
import { equipmentPanel, layerUI, quickOpacity } from './ui/layer-ui.js'
import { defaultHouse, createHouse } from './ui/house-ui.js'
import { initialRoom, applyDeskChange, syncGeometry, upgradeAP } from './model/space.js'
import {
  Sun,
  Sunset,
  Moon,
  Clock3,
  Pencil,
  FolderOpen,
  Search,
  Layers,
  Plug,
  House,
  Monitor,
  ScanLine,
  Orbit,
  Scaling,
  DoorClosed,
  DoorOpen,
  AlignCenter,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  Armchair,
  Square,
  Circle,
  Piano,
  RectangleHorizontal,
  Library,
  Sprout,
  LampFloor,
  Table2,
  CupSoda,
  Headphones,
  BookOpen,
  Wifi,
  Lightbulb,
  ChevronRight,
  Trash2,
  Copy,
  createElement,
  Box,
  Ruler,
  Cable,
  Archive,
  Maximize2,
  Minimize2,
  Camera,
  Undo2,
  Redo2,
  MousePointer2,
  FileCode2,
  SlidersHorizontal,
  Scan,
  CircleHelp,
  PanelTop,
  X,
  Download,
  ChevronDown,
  Info,
  TriangleAlert,
  RotateCw,
  RotateCcw,
  Check,
  Plus,
  Minus,
  Move,
  Settings2,
  ArrowRight,
} from 'lucide'
import {
  dimensions,
  schemes,
  copy,
  initialAll,
  initial,
  info,
  base,
  bounds,
  size,
  visible,
  round,
  limit,
  labels,
  COLORS,
  netNames,
  clamp,
  candidateInset,
  boreCheck,
  normalizeBore,
} from './model/state.js'
import { fitPaper } from './ui/trial.js'
import { setup } from './scene/stage.js'
import { portControls, portResult, compareRoutes } from './ui/port-controls.js'

const allIcons = {
  Sun,
  Sunset,
  Moon,
  Clock3,
  Pencil,
  FolderOpen,
  Search,
  Layers,
  Plug,
  House,
  Monitor,
  ScanLine,
  Orbit,
  Scaling,
  DoorClosed,
  DoorOpen,
  AlignCenter,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  Armchair,
  Square,
  Circle,
  Piano,
  RectangleHorizontal,
  Library,
  Sprout,
  LampFloor,
  Table2,
  CupSoda,
  Headphones,
  BookOpen,
  Wifi,
  Lightbulb,
  ChevronRight,
  Trash2,
  Copy,
  Box,
  Ruler,
  Cable,
  Archive,
  Maximize2,
  Minimize2,
  Camera,
  Undo2,
  Redo2,
  MousePointer2,
  FileCode2,
  SlidersHorizontal,
  Scan,
  CircleHelp,
  PanelTop,
  X,
  Download,
  ChevronDown,
  Info,
  TriangleAlert,
  RotateCw,
  RotateCcw,
  Check,
  Plus,
  Minus,
  Move,
  Settings2,
  ArrowRight,
}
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
const get = () => ({ s, g, ui, focusWire, r, h, plans })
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
  copied = false,
  oldTab = null,
  expanded = false,
  focusWire = null
const icon = i => '<i data-i="' + i + '"></i>'
function icons(el = document) {
  el.querySelectorAll('[data-i]').forEach(x => {
    const ic = allIcons[x.dataset.i]
    if (ic) x.replaceWith(createElement(ic, { 'aria-hidden': 'true' }))
  })
}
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
const tag = (k, t = '') => '<span class="flag">' + (t || schemes[k].tag) + '</span>'
const action = (k, l, ic = '', cl = 'outlined') =>
  '<button type="button" class="' +
  cl +
  '" data-action="' +
  k +
  '">' +
  (ic ? icon(ic) : '') +
  l +
  '</button>'
const sw = (kind, ops, val) =>
  '<div class="switches">' +
  Object.entries(ops)
    .map(
      ([k, l]) =>
        '<button type="button" data-set="' +
        kind +
        '" data-val="' +
        k +
        '" aria-pressed="' +
        (val === k) +
        '">' +
        l +
        '</button>',
    )
    .join('') +
  '</div>'
const tog = (id, l, val) =>
  '<label class="toggle">' +
  l +
  '<input type="checkbox" data-toggle="' +
  id +
  '" ' +
  (val ? 'checked' : '') +
  '></label>'
const input = (name, label, value, min = 0, max = 320, step = 0.1) =>
  '<label>' +
  label +
  '<span class="field"><input ' +
  ((g.noPiano && ['gap', 'piano'].includes(name)) ||
  (g.noCabinet && name === 's') ||
  (g.remotePlug && name === 'plug')
    ? 'disabled '
    : '') +
  'aria-label="' +
  label +
  '" type="number" inputmode="decimal" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" data-field="' +
  name +
  '" value="' +
  value +
  '"><small>cm</small></span></label>'
const mm = x => Math.round(x * 100) / 10

const monitorInfo = () =>
  monitorDims.every(([k]) => dimensions[k] === g[k]) ? 'P2710R2 · 27″' : '自定义显示器'
const dot = k => '<i class="dot" style="--dot:' + COLORS[k] + '"></i>'
function notice(warn, t) {
  return (
    '<div class="notice ' +
    (warn ? 'amber' : '') +
    '">' +
    icon(warn ? 'TriangleAlert' : 'Info') +
    '<span>' +
    t +
    '</span></div>'
  )
}
function status() {
  const { back, topSpace, legs, warnings } = info(s, g, ui.route)
  let space =
    '<div class="stats">' +
    [
      [topSpace, '顶部余量', 10],
      [back, '后方余量', 10],
      [legs, '腿部净宽', 68],
    ]
      .map(
        ([v, l, low]) =>
          '<div class="stat"><small>' +
          l +
          '</small><b class="' +
          (v < low ? 'warn' : '') +
          '">' +
          v +
          '</b><i>cm</i></div>',
      )
      .join('') +
    '</div>'
  if (g.remotePlug) space += notice(false, '墙插已离开屏幕后方，供电线长请看「全屋 → 检查」。')
  if (g.noPiano || g.noCabinet)
    space += notice(
      false,
      (g.noPiano && g.noCabinet ? '钢琴与吊柜' : g.noPiano ? '钢琴' : '吊柜') +
        '已移出书桌区域，可在「全屋」查看实际位置。',
    )
  if (warnings.length) space += notice(true, [...new Set(warnings)].join('<br>'))
  return space
}
function overview() {
  const p = s.poses.pc,
    sc = schemes[which],
    d = initial(which, g),
    a = d.poses.pc
  const { warnings, seat } = info(s, g, ui.route)
  const done = JSON.stringify(s) !== JSON.stringify(d)
  const normal =
    p.top === a.top &&
    p.rot === a.rot &&
    Math.abs(p.x - a.x) < 0.11 &&
    Math.abs(p.z - a.z) < 0.11 &&
    s.audio === d.audio &&
    s.pad === d.pad
  const actual =
    (p.top ? '桌面' : '桌下') + (p.x < g.w * 0.39 ? '左侧' : p.x > g.w * 0.61 ? '右侧' : '中间')
  const about = normal
    ? which === 'A'
      ? sc.about.split('线束从')[0] +
        (ui.route === 'bore'
          ? g.noPiano
            ? '线束从右侧孔引到桌面。'
            : boreCheck(s, g).nearPiano
              ? '走线从右立板侧孔进入琴桌缝，沿桌边绕到屏后。'
              : '侧孔在琴身前方，线束沿桌边回到屏后。'
          : '先复核桌边的下线路径。')
      : sc.about
    : '机箱' +
      (p.top ? '放在桌面' : s.pad && g.p ? '放在桌下托板上' : '落地摆放') +
      '，' +
      ['网面朝前', '网面朝右', '网面朝后', '网面朝左'][p.rot] +
      '。' +
      (s.audio === 'pair' ? '为一对音箱留位。' : '使用屏下条形音箱。')
  const changed = ['w', 'd', 'h', 's', 'u', 'boardT', 'drawerH'].some(k => dimensions[k] !== g[k])
  const gap = seat.fit.gap
  const seatInfo =
    ui.view === 'floor'
      ? '<div class="seatblock"><div class="quiet ' +
        (gap < 0 ? 'warn' : '') +
        '">以屏幕中心为准，预留 ' +
        g.seat +
        ' cm 宽。' +
        (gap < 0 ? '超出净空 ' + round(-gap) + ' cm。' : '较窄一边还剩 ' + gap + ' cm。') +
        ' 小凳仅标示座位。</div></div>'
      : ''
  return (
    '<div class="row space"><h2>' +
    which +
    ' · ' +
    (normal ? sc.name : actual) +
    '</h2><span class="flag" data-warn="' +
    !!warnings.length +
    '">' +
    (warnings.length ? '请复核' : done ? '已调整' : sc.tag) +
    '</span></div>' +
    '<p class="copy">' +
    (g.noPiano ? about.replace('避开琴罩', '可在走线中调整') : about) +
    '</p><div class="subdim"><small>' +
    (changed ? '当前' : '书桌') +
    ' ' +
    g.w +
    ' × ' +
    g.d +
    ' × ' +
    g.h +
    ' cm</small>' +
    action('editSize', '校正尺寸', 'Ruler', 'link') +
    '</div>' +
    '<div id="checks">' +
    status() +
    '</div>' +
    seatInfo +
    (!p.top
      ? '<button type="button" class="portcall" data-action="port">' +
        icon('Cable') +
        (ui.route === 'bore' ? '右侧板开孔 · Ø' + g.bore + ' mm' : '试试右侧板开孔') +
        '<span>查看孔位 ' +
        icon('ArrowRight') +
        '</span></button>'
      : '')
  )
}
function layout() {
  const p = s.poses.pc,
    sc = schemes[which],
    key = ui.selected,
    pc = key === 'pc',
    q = s.poses[key],
    a = bounds(s, g, key),
    m = size(key, g)
  const dim = m.map((x, i) => round(x) + [' 宽', ' 高', ' 深'][i]).join(' × ')
  const hint = pc
    ? [
        '网面朝人，玻璃与按键在左。',
        '网面朝右，玻璃与按键朝人。',
        '网面朝墙，玻璃与按键在右。',
        '网面朝左，玻璃与按键朝墙。',
      ][p.rot]
    : '以设备中心在桌面上的投影定位。'
  return (
    (key === 'ps' || inspectingPS() ? psOptions(g) : '') +
    (inspectingPS() ? sizeEditor(get(), 'ps') : '<section id="overview">' + overview() + '</section>') +
    '<section class="stack"><div class="row space"><h3>调整位置</h3>' +
    action('measure', ui.measure ? '收起标尺' : '显示标尺', 'Ruler', 'link') +
    '</div>' +
    '<select class="selector" aria-label="选择要调整的设备" id="object">' +
    Object.entries(labels)
      .filter(([id]) => visible(s, id))
      .map(
        ([id, l]) =>
          '<option value="' + id + '" ' + (key === id ? 'selected' : '') + '>' + l + '</option>',
      )
      .join('') +
    '</select>' +
    '<div class="quiet">' +
    (key === 'screen'
      ? monitorInfo() + ' · ' + mm(g.m) + ' × ' + mm(g.displayH) + ' × ' + mm(g.totalD) + ' mm'
      : dim + ' cm') +
    '</div>' +
    quickOpacity(r, key) +
    (pc
      ? '<div class="row">' +
        sw('level', { bottom: '桌下', top: '桌面' }, p.top ? 'top' : 'bottom') +
        action('rotate', '转 90°', 'RotateCw') +
        '</div>'
      : '') +
    '<div class="pair">' +
    input('x', '中心距左侧', q.x, 0, g.w, 0.5) +
    input('z', '中心距后墙', q.z, 0, g.d, 0.5) +
    '</div>' +
    '<small>' +
    hint +
    '</small>' +
    (pc && !p.top ? tog('pad', '使用 ' + g.p + ' cm 薄托板', s.pad) : '') +
    '</section>' +
    (inspectingPS() ? '' : sizeEditor(get(), key)) +
    equipmentPanel(r, s) +
    '<section class="stack"><h3>音响与桌面</h3>' +
    sw('audio', { pair: '左右 2.0 音箱', bar: '屏下条形音箱' }, s.audio) +
    '<small>' +
    (s.audio === 'pair'
      ? '左、右音箱宽度为 ' + size('left', g)[0] + ' 和 ' + size('right', g)[0] + ' cm，另给接头留空间。'
      : '按宽 ' +
        size('bar', g)[0] +
        '、高 ' +
        size('bar', g)[1] +
        '、深 ' +
        size('bar', g)[2] +
        ' cm 预留，避开屏幕底座。') +
    '</small>' +
    tog('ps', '保留左侧 PS5', s.ps) +
    tog('hub', '键鼠共用 USB 集线器', s.hub) +
    '</section>' +
    '<section class="stack"><h3>检查遮挡</h3>' +
    action('outlet', '近看屏后双联插座', 'Plug') +
    tog('drawers', '拉开三只抽屉', ui.drawers) +
    (ui.drawers && g.h - g.u >= 13.92
      ? '<small>左边留给视频里的有线耳机，线收回抽屉内。屏幕耳机口接音箱后，耳机可接电脑耳机口或 PS5 手柄。</small>'
      : '') +
    tog('noCab', '隐藏吊柜', ui.noCab) +
    '<small>桌高暂取 76.5 cm，桌板厚暂估 1.8 cm。腿部净宽按未被机箱或托板占用的较宽一侧计算。柜下高度保守按整段计算。</small>' +
    action('guide', '尺寸依据与操作说明', 'CircleHelp', 'link') +
    '</section>' +
    action('reset', '恢复方案 ' + which + ' 的摆放', 'RotateCcw', 'reset')
  )
}
function wireContent() {
  const top = s.poses.pc.top,
    active = ui.wire
  let networks = Object.keys(COLORS).filter(k => ui.net || k !== 'net')
  const pathMsg = top
    ? '机箱在桌面，DP、主机电源和键鼠线沿后缘直接接入，不需要穿桌。'
    : {
        rear: '先确认背后有连续通道，且插头能穿过。图中长方孔只是预留示意。可在「尺寸」移动过线位。',
        side: '从右桌边下线，沿立板外侧绕到抽屉下方的前缘，再折回桌内。须实测琴桌缝和抽屉行程，不能夹线。',
        none: '主机暂不接线。请改用桌面方案 B，或先确认一条能让插头通过的路径。',
      }[ui.route]
  let list = stage.paths().filter(w => active === 'all' || active === 'normal' || w.type === active)
  const captions = {
    power: '墙插在屏幕后。排插同放后排，电脑、音箱、显示器和 PS5 分别取电，不要串接插排。',
    display: '台式机接显卡 DP，PS5 接 HDMI。先用现有耳机插屏幕，切两路测试声音。',
    sound: '显示器 3.5 mm 耳机口接有源音箱 AUX。用独立供电，电脑关机也能听 PS5。',
    usb: s.hub
      ? '键鼠进桌面集线器，一根 USB 上行线到主机。无线鼠标改用接收器即可。'
      : '有线键鼠直连主板 USB。如线长不够，切到桌面集线器。',
    net: '这里画到桌后，通往路由器的后半段在「全屋 → 检查」查看。沿墙绕开门口、推拉轨道和踏板。',
    all: '彩线透过家具显示连接关系。只看一组线时，点上方的分类。插口位置为示意。',
    normal: '普通模式保留真实遮挡，选择线路查看穿过家具背后的路径。',
  }
  return (
    '<section class="stack routeblock">' +
    action('outlet', '近看屏后双联插座', 'Plug') +
    '<div class="row space"><h2>' +
    (top ? '桌面接线' : '从屏后到主机') +
    '</h2>' +
    tag(which, which + ' 方案') +
    '</div>' +
    (top
      ? ''
      : '<div class="routeChoice">' +
        sw('route', { bore: '右侧孔', rear: '后沿孔', side: '绕前缘', none: '无通道' }, ui.route) +
        '</div>') +
    (top || ui.route !== 'bore'
      ? '<p class="routehint">' + pathMsg + '</p>' + action('back', '查看背面', 'Box', 'link')
      : portControls(s, g, ui, input, sw, action, tog)) +
    (!top ? compareRoutes(s, g, ui) : '') +
    '</section>' +
    '<section class="stack"><div class="row space"><h3>按线缆查看</h3></div><div class="chips">' +
    Object.entries({
      all: '全部',
      ...Object.fromEntries(networks.map(k => [k, netNames[k]])),
      normal: '原色',
    })
      .map(
        ([k, t]) =>
          '<button data-set="wire" data-val="' +
          k +
          '" aria-pressed="' +
          (active === k) +
          '">' +
          (COLORS[k] ? dot(k) : '') +
          t +
          '</button>',
      )
      .join('') +
    '</div><p class="routehint">' +
    (captions[active] || captions.all) +
    '</p>' +
    tog('net', '附加网线预留', ui.net) +
    '</section>' +
    '<section><div class="row space"><h3>线长估算</h3><small>路径 / 含余量</small></div>' +
    '<div class="wirelist">' +
    list
      .sort(
        (a, b) => Number(!a.name.match(/主机|显卡|上行/)) - Number(!b.name.match(/主机|显卡|上行/)) || 0,
      )
      .map(
        r =>
          '<div class="wire"><button data-wire-name="' +
          r.name +
          '" aria-expanded="' +
          (focusWire === r.name) +
          '"><span class="legenditem">' +
          dot(r.type) +
          r.name +
          '</span><span class="amount"><span class="wlen">' +
          (r.length / 100).toFixed(2) +
          ' /</span><strong>' +
          ((r.length + r.extra) / 100).toFixed(2) +
          ' m</strong></span></button>' +
          (focusWire === r.name ? '<small>' + r.desc + ' 已留 ' + r.extra + ' cm。</small>' : '') +
          '</div>',
      )
      .join('') +
    '</div>' +
    '<small>点一行只看这根线和两端接口，再点恢复。长度随位置更新，含余量一列已加插拔松量。采购前用绳子按实地路径复量。</small></section>' +
    '<section class="stack"><h3>两台设备共用一套音箱</h3><p>Windows 声音输出选显示器，PS5 输出选 HDMI。先用耳机分别测试两路，再将屏幕 3.5 mm 输出接有源音箱 AUX。是否随画面切换取决于显示器。</p><p>若 DP 不出声或有底噪，用带 USB 音频和 AUX 双输入的音箱。电脑走 USB，PS5 的声音走显示器耳机口，手动切换输入。</p>' +
    action('guide', '布线与用电检查', 'CircleHelp', 'link') +
    '</section>'
  )
}
const dims = [
  ['w', '桌面宽', 95, 220],
  ['d', '桌面深', 43, 100],
  ['h', '桌面离地', 40, 110],
  ['u', '抽屉下净高', 20, 101],
  ['s', '桌面到吊柜底', 32, 100],
  ['boardT', '桌板厚度', 1, 5],
  ['drawerH', '抽屉高度', 5, 35],
  ['p', '薄托板高度', 0, 13],
  ['seat', '腿部预留宽', 36, 86],
  ['pass', '后沿孔距左端', 6, 215],
  ['plug', '供电点距左端', 5, 215],
]
function sizing() {
  return (
    '<section><div class="row space"><h2>按实测校正</h2><span class="flag">单位 cm</span></div><p class="copy">书桌 150 × 50 cm，离地约 76–77 cm。抽屉高 15 cm，桌板另计，厚度暂估 1.8 cm。三套方案共用尺寸。</p></section>' +
    '<section class="stack"><div class="row space"><h3>桌面离地</h3><small>快速比较 · mm</small></div><div class="switches">' +
    [76, 76.5, 77]
      .map(
        v =>
          '<button type="button" data-set="height" data-val="' +
          v +
          '" aria-pressed="' +
          (v === g.h) +
          '">' +
          mm(v) +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="pair">' +
    dims
      .slice(0, 7)
      .map(([k, l, min, max]) => input(k, l, g[k], min, k === 'u' ? round(g.h - g.boardT - 5) : max))
      .join('') +
    '</div>' +
    '<small>' +
    (g.deskLook === 'simple'
      ? '开放书桌仅扣除桌板厚度，当前桌板下净高 ' + round(g.h - g.boardT) + ' cm。'
      : '桌高减去板厚和抽屉高，净高为 ' + g.u + ' cm。直接改净高可反算抽屉高。') +
    '</small></section><section class="stack">' +
    '<h3 style="margin-top:8px">桌下空间与屏后接线</h3><div class="pair">' +
    dims
      .slice(7)
      .map(([k, l, min, max]) => input(k, l, g[k], min, ['pass', 'plug'].includes(k) ? g.w - min : max))
      .join('') +
    '</div>' +
    '<small>过线位和供电点用桌左端作零点。腿位以显示器中心对齐，默认预留 56 cm，按你的坐姿调整。后沿孔只在选择此路径时使用。侧孔坐标、板厚和琴桌间距可在「走线」校正。</small>' +
    tog('measure', '在模型上显示标尺', ui.measure) +
    '</section>' +
    '<section class="stack"><div class="row space"><h3>' +
    monitorInfo() +
    '</h3><span class="flag">单位 mm</span></div><div class="pair">' +
    monitorDims
      .map(([k, l, min, max]) => input(k, l, mm(g[k]), min, max).replace('<small>cm', '<small>mm'))
      .join('') +
    '</div><small>整机高和总深含支架，位置按底座中心计算。底座深度不可大于总深。</small>' +
    action('resetScreen', '恢复 P2710R2 尺寸', 'RotateCcw', 'link') +
    '</section>' +
    (!s.poses.pc.top
      ? '<section class="stack"><h3>侧板与钢琴</h3><div class="pair">' +
        input('gap', '琴桌净缝', g.gap, 0, 40) +
        input('piano', '琴罩前沿距墙', g.piano, 26, 75) +
        input('thick', '侧板厚度', g.thick, 1, 4) +
        input('setback', '立板前沿内缩', g.setback, 0.5, 8) +
        '</div>' +
        action('port', '调整右侧孔和护圈', 'Cable') +
        '</section>'
      : '') +
    '<section><h3>金河田墨屿 · 白色标准版</h3><p class="copy">机箱当前宽 ' +
    size('pc', g)[0] +
    '、深 ' +
    size('pc', g)[2] +
    '、高 ' +
    size('pc', g)[1] +
    ' cm。在「摆放」选中机箱即可校正。桌下按托板 ' +
    g.p +
    ' cm、上方余量 10 cm 规划，建议净高至少 ' +
    round(size('pc', g)[1] + 10 + g.p) +
    ' cm。正放时净深建议约 ' +
    round(size('pc', g)[2] + 15) +
    ' cm，另核对前后挡板。</p>' +
    status() +
    '</section>' +
    action('dimensions', '恢复提供的桌琴尺寸', 'RotateCcw', 'reset') +
    action('guide', '查看资料来源', 'Info', 'link fill')
  )
}
function drawerInfo() {
  const xi = ui.view === 'xiView',
    id = xi ? 'xi' : 'phones',
    size = stage.collectibleSize()
  return (
    '<section class="stack collectionInfo">' +
    '<div class="row space"><span class="flag">' +
    icon(xi ? 'Box' : 'Headphones') +
    (xi ? '中抽屉 · 02' : '左抽屉 · 01') +
    '</span>' +
    action('leaveCollection', '返回原视角', 'Undo2', 'link') +
    '</div>' +
    '<h2>' +
    (xi ? '柯西高达' : '有线耳机') +
    '</h2>' +
    (xi ? '<div class="modelCode">RX-105　/　Ξ GUNDAM</div>' : '') +
    quickOpacityRow(id, xi ? '摆件' : '耳机') +
    (xi ? quickOpacityRow('xiTray', '托盘') : '') +
    '<p class="copy">' +
    (xi
      ? '模型面朝上平放，收在中抽屉的深色托盘里。调整书桌或抽屉尺寸时，会自动缩小到可用空间。'
      : '耳机线盘在耳罩之间。屏幕的 3.5 mm 接口接音箱时，耳机也可以接电脑或 PS5 手柄。') +
    '</p>' +
    '</section><section class="stack"><h3>收纳尺寸</h3>' +
    (xi && size
      ? '<small>摆件外廓按宽、长、厚计</small><div class="stats">' +
        size
          .map(
            (v, j) =>
              '<div class="stat"><small>' + ['宽', '长', '厚'][j] + '</small><b>' + v + '</b> mm</div>',
          )
          .join('') +
        '</div>'
      : '') +
    '<small>抽屉高 ' +
    Math.round(g.drawerH * 10) +
    ' mm，底板上方约 ' +
    Math.round((g.drawerH - 1.74) * 10) +
    ' mm。' +
    (xi ? '仅供摆位参考，模型未按套件原比例制作。' : '') +
    '</small>' +
    action('editSize', '调整抽屉尺寸', 'Ruler', 'outlined') +
    '</section><section class="stack"><h3>近看操作</h3><small>拖动旋转，滚轮缩放。按 H 隐藏或显示' +
    (xi ? '摆件' : '耳机') +
    '，按 Esc 返回原视角。</small></section>'
  )
}
function socketInfo() {
  return (
    '<section class="stack"><div class="row space"><h2>屏后双联插座</h2>' +
    tag('B', '照片参照') +
    '</div>' +
    '<p class="copy">两片香槟金面板，每片约 86 × 86 mm。上方双竖孔中心距 12.7 mm。下方按 10 A 三孔图样，地孔在上，两斜孔上端向外，中心距约 13.7 mm。</p>' +
    '<small>用画面上的三个选项切换插头占位。大适配器可能遮到下方孔位，按实物核对。</small>' +
    action('socketMeasure', ui.socketMeasure ? '收起孔距标注' : '正视标注孔距与角度', 'Ruler') +
    action('socketSide', ui.socketSide ? '回到正视' : '斜看木板与面板贴合', 'PanelTop') +
    '<small>墙面 → 固定木板 → 双联插座。木板暂按 ' +
    mm(g.mount.w) +
    ' × ' +
    mm(g.mount.h) +
    ' × ' +
    mm(g.mount.t) +
    ' mm 估算，移动书桌时留在原墙。</small>' +
    quickOpacityRow('backRail', '木板') +
    quickOpacity(r, 'outlet') +
    quickOpacityRow('socketL', '左五孔') +
    quickOpacityRow('socketR', '右五孔') +
    (g.remotePlug
      ? notice(false, '当前墙插已离开屏幕后方。这里仅查看插座外观，请在全屋复核供电路径。')
      : '') +
    '<button data-layer-jump="outlet" class="outlined">' +
    icon('Layers') +
    '调整局部不透明度</button>' +
    action('endOutlet', '返回原视角', 'ArrowRight', 'primary') +
    '</section>' +
    '<section class="stack"><h3>接口分配</h3><p>白色主机的显卡接 DP，PS5 接 HDMI。有源音箱从显示器 3.5 mm 耳机口取音频。插排在右侧三脚孔取电，左片留空。</p>' +
    '<small>面板只模拟插头占位。AP 供电和工作区负载请按实物铭牌及实际线路核对。</small></section>'
  )
}
function quickOpacityRow(k, label) {
  return quickOpacity(r, k).replace('>显示<', '>' + label + '<')
}
function paintUI(resetScroll = false) {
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
      v.innerHTML = overview()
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
function defaultsForCurrent() {
  return initial(which, g, { ps: s.ps, hub: s.hub, audio: s.audio })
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
function saveData(data, suffix, baseName = '书房布局') {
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
  saveData(new Blob([file], { type: 'text/html;charset=utf-8' }), 'html', '墨屿书房-全屋互动3D')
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
              ? '墨屿书房-全屋四墙'
              : '墨屿书房-全屋剖面'
            : '全屋视角'
          : model
            ? '白色墨屿'
            : '书房视角',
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
    if (camera === 'floor') {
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
  if ($('#guide').open) return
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
    remember,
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
    choose,
    icons,
  })
  bindSizeEditor({ get, stage, house, remember, paintUI, message })
  enableHints()
  document.body.dataset.ready = 'true'
} catch (e) {
  console.error(e)
  $('#error').hidden = false
  $('#error span').textContent = String(e)
}

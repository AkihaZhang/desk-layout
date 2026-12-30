import { sizeEditor } from './size-ui.js'
import { psOptions } from './console-panel.js'
import { equipmentPanel, quickOpacity } from './layer-ui.js'
import { level, hardwareOptions, itemName } from '../model/layers.js'
import {
  findDeskPlace,
  variants,
  item,
  initialRoom,
  edges,
  localToRoom,
  roomToLocal,
  corners,
  chair,
  chairTest,
  clearanceToDoor,
  label,
  type,
  idNames,
  optionsFor,
  moveItem,
  dockIfClose,
  mount,
  supports,
  normalizeRoom,
  releaseChildren,
  angle,
  rotateItem,
  replaceItem,
  detach,
  constrain,
  follow,
  checkRoom,
  arrange,
  freeSpot,
  syncGeometry,
  centerSeat,
  wallNames,
  framed,
  fixedItems,
} from '../model/space.js'
import { worldStage } from '../scene/home-scene.js'
import { wireRoom } from '../scene/house-wires.js'
import {
  labels,
  size,
  limit,
  visible,
  clamp,
  round,
  copy,
  info,
  schemes,
  COLORS,
  netNames,
  boreCheck,
} from '../model/state.js'

export const defaultHouse = {
  active: true,
  tab: 'place',
  selected: 'seat',
  mark: false,
  cam: 'overview',
  tool: 'move',
  cutWalls: false,
  hideCab: false,
  library: 'seat',
  shelf: false,
}
const $ = s => document.querySelector(s),
  $$ = s => Array.from(document.querySelectorAll(s))
const i = k => '<i data-i="' + k + '"></i>'
const b = (key, name, icon = '', cl = 'outlined', more = '') =>
  '<button class="' +
  cl +
  '" data-hact="' +
  key +
  '" ' +
  more +
  '>' +
  (icon ? i(icon) : '') +
  name +
  '</button>'
const switcher = (key, options, val) =>
  '<div class="switches">' +
  Object.entries(options)
    .map(
      ([k, t]) =>
        '<button data-hopt="' +
        key +
        '" data-choice="' +
        k +
        '" aria-pressed="' +
        (k === String(val)) +
        '">' +
        t +
        '</button>',
    )
    .join('') +
  '</div>'
const toggle = (key, title, val, disabled = false) =>
  '<label class="toggle">' +
  title +
  '<input type="checkbox" data-htoggle="' +
  key +
  '" ' +
  (val ? 'checked' : '') +
  (disabled ? ' disabled' : '') +
  '></label>'
const pick = (key, ops, val, disabled = false, title = '') =>
  '<select class="selector" aria-label="' +
  (title || key) +
  '" data-hselect="' +
  key +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  Object.entries(ops)
    .map(
      ([k, t]) => '<option value="' + k + '" ' + (k === val ? 'selected' : '') + '>' + t + '</option>',
    )
    .join('') +
  '</select>'
const entry = (k, t, v, lo = 0.5, hi = 750, unit = 'cm', disabled = false, step = 0.1) =>
  '<label>' +
  t +
  '<span class="field"><input aria-label="' +
  t +
  '" data-hnum="' +
  k +
  '" type="number" step="' +
  step +
  '" inputmode="decimal" min="' +
  lo +
  '" max="' +
  hi +
  '" value="' +
  round(v) +
  '" ' +
  (disabled ? 'disabled' : '') +
  '><small>' +
  unit +
  '</small></span></label>'
const infoBox = (text, warn = false) =>
  '<div class="notice' +
  (warn ? ' amber' : '') +
  '">' +
  i(warn ? 'TriangleAlert' : 'Info') +
  '<span>' +
  text +
  '</span></div>'
const sub = t => '<small>' + t + '</small>',
  pair = t => '<div class="pair">' + t + '</div>',
  row = t => '<div class="row space">' + t + '</div>',
  title = t => '<h3>' + t + '</h3>',
  flag = t => '<span class="flag">' + t + '</span>'
const sec = t => '<section class="stack">' + t + '</section>'
const dims = o => [o.w, o.d, o.h].join(' × ') + ' cm'
const named = (r, k) => {
  let o = r.o[k]
  return (
    (fixedItems.includes(k) ? idNames(r, k) + ' · ' : '') +
    itemName(r, k) +
    (o.hidden
      ? '（已移出）'
      : !level(r, k)
        ? '（已隐藏）'
        : level(r, k) < 100
          ? '（' + level(r, k) + '%）'
          : o.lock
            ? '（锁定）'
            : '')
  )
}
const objOpts = list => Object.fromEntries(list.map(k => [k, variants[k][0]]))
export const listKinds = {
  seat: ['ergo', 'mist', 'bench', 'red', 'stool', 'low'],
  floor: ['shelf', 'cart', 'rack', 'custom', 'ledge', 'carpet', 'floorLamp', 'pot'],
  small: ['plant', 'book', 'cup', 'headphones'],
}
export const iconsBy = {
  ergo: 'Armchair',
  mist: 'Armchair',
  red: 'Square',
  low: 'Box',
  stool: 'Circle',
  bench: 'Piano',
  ledge: 'PanelTop',
  carpet: 'RectangleHorizontal',
  rack: 'Library',
  custom: 'Box',
  pot: 'Sprout',
  plant: 'Sprout',
  floorLamp: 'LampFloor',
  cart: 'Archive',
  shelf: 'Table2',
  cup: 'CupSoda',
  headphones: 'Headphones',
  book: 'BookOpen',
  antenna: 'Wifi',
  pod: 'Wifi',
  disk: 'Wifi',
  desk: 'Monitor',
  oak: 'Monitor',
  simple: 'Monitor',
  glass: 'PanelTop',
  doors: 'PanelTop',
  open: 'PanelTop',
  covered: 'Piano',
  white: 'Piano',
  black: 'Piano',
  rings: 'Lightbulb',
  flat: 'Lightbulb',
}
const layouts = { video: '视频摆位', ergo: '工学椅', wall: '钢琴换墙', swap: '琴桌互换' }
const iconFor = o => iconsBy[o.kind] || 'Box'
export function createHouse({
  get,
  stage,
  lightChange,
  remember,
  message,
  icons,
  press,
  paintUI,
  changeDim,
  run,
  load,
  bookmarks,
  savedCamera,
}) {
  const panel = $('#wholePanel')
  let lastTab = '',
    tape = null,
    world,
    scrolls = {}
  const actions = {
    before: remember,
    select: (k, device) => select(device || k),
    moveDevice(k, x, z) {
      moveDevice(k, x, z, true)
    },
    endDevice() {
      refresh()
      world.update()
    },
    moving(k) {
      const { r } = get(),
        o = r.o[k]
      for (let t of ['x', 'z', 'y', 'ox', 'oz']) {
        const e = $('[data-hnum="o.' + t + '"]')
        if (e) e.value = round(o[t])
      }
    },
    finish(k) {
      changed({ layout: true })
    },
    ruler(value) {
      tape = value.length === 2 ? round(value[0].distanceTo(value[1])) : 0
      hint()
    },
  }
  world = stage.attach(config => worldStage(config, actions))
  function switchMode(home) {
    const { h, ui, g } = get()
    h.active = home
    document.body.classList.toggle('in-house', home)
    press('[data-home]', e => (e.dataset.home === 'room') === home)
    $('.brand span').textContent = home ? '全屋布局 · 3D' : '金河田 · 墨屿 白色'
    if (!home && g.noPiano && ['corner', 'gap'].includes(ui.view)) stage.view('angle')
    if (home && ['outlet', 'xiView', 'phonesView', 'psFront', 'psBack'].includes(ui.view))
      stage.view('angle')
    stage.activate(home)
    paintUI()
  }
  function moveDevice(k, x, z, live = false) {
    const { s, g, h } = get(),
      p = s.poses[k]
    p.x = round(x)
    p.z = round(z)
    limit(p, g, k, s.pad)
    stage.syncDevice()
    if (live) {
      for (let name of ['x', 'z']) {
        const el = $('[data-hnum="dev.' + name + '"]')
        if (el) el.value = p[name]
      }
    } else {
      h.mark = true
      refresh()
    }
  }
  function select(k) {
    const { h, r, s, ui } = get()
    const device = s.poses[k] && visible(s, k) ? k : null
    if (!device && !r.o[k]) return
    if (device) ui.selected = device
    h.device = device
    h.selected = device ? 'desk' : k
    h.mark = true
    h.tab = 'place'
    if (['focus', 'axBack'].includes(h.cam)) world.view('focus')
    refresh(true)
    world.update()
  }
  function hint() {
    const { h, r } = get()
    const inside = ['sitting', 'music', 'frontDoor', 'opposite', 'walk'].includes(h.cam)
    const str =
      h.tool === 'tape'
        ? tape == null
          ? '点选第一个表面'
          : tape === 0
            ? '再点另一处表面'
            : '直线距离 ' + tape + ' cm · 点击重测'
        : inside
          ? '拖动转头　·　WASD 移动　·　Q / E 升降'
          : h.tool === 'orbit'
            ? '拖动旋转　·　滚轮缩放　·　右键平移'
            : '拖动物品摆放　·　拖空白旋转　·　滚轮缩放'
    $('#homeHint').innerHTML =
      i(h.tool === 'tape' ? 'Ruler' : inside ? 'Eye' : 'MousePointer2') + '<span>' + str + '</span>'
    icons($('#homeHint'))
    document.body.classList.toggle('measuring', h.tool === 'tape')
  }
  function pickTab(key) {
    const { h } = get()
    h.tab = key
    refresh(true)
    world.update()
  }
  function changed({ build = false, layout = false, fit = false, reset = false, shape = true } = {}) {
    const { r, g, h } = get()
    if (layout) r.modified = true
    normalizeRoom(r)
    const before = JSON.stringify(g)
    syncGeometry(r, g)
    if (build || JSON.stringify(g) !== before) stage.build()
    if (shape) world.dirty()
    else world.sync(true)
    if (fit) world.view(h.cam)
    paintUI()
    if (reset) panel.scrollTop = 0
  }
  function status(check) {
    const { h, r } = get()
    const notes = check.notes
    const target = $('#checkHint')
    target.innerHTML = notes.length
      ? b('report', notes.length + ' 处待复核', 'TriangleAlert', 'attention')
      : ''
    icons(target)
    if (!notes.length) return ''
    return (
      '<div class="small-alert">' +
      infoBox(notes.slice(0, 2).join('<br>'), true) +
      b('report', '查看全部检查', 'ArrowRight', 'link') +
      '</div>'
    )
  }
  function sectionDevice(check, opts) {
    const { h, r, g, s } = get(),
      k = h.device,
      dev = s.poses[k]
    const [w, y, d] = size(k, g),
      name = k === 'pc' ? '电脑主机 · 白色墨屿' : labels[k]
    const mm = n => Math.round(n * 100) / 10
    const detail = dev.rot % 2 ? [d, w, y] : [w, d, y]
    const vis = level(r, k),
      state = vis === 0 ? '已隐藏' : vis === 100 ? '正常显示' : vis + '%'
    const meta = k === 'screen' ? (g.m === 61.43 ? 'P2710R2 · 27″ · ' : '自定义显示器 · ') : ''
    return (
      sec(
        row('<h2>设备摆放</h2>' + b('focus', '定位', 'Scan', 'link')) +
          pick('object', opts, k, false, '选择室内物件') +
          '<div class="selectedtitle"><div class="glyph">' +
          i(k === 'mouse' ? 'MousePointer2' : k === 'screen' ? 'Monitor' : 'Box') +
          '</div><div><strong>' +
          name +
          '</strong>' +
          sub(meta + detail.map(mm).join(' × ') + ' mm') +
          '</div>' +
          '<button class="icon" data-eye="' +
          k +
          '" title="' +
          (vis ? '隐藏' : '显示') +
          name +
          '" aria-label="' +
          (vis ? '隐藏' : '显示') +
          name +
          '">' +
          i(vis ? 'Eye' : 'EyeOff') +
          '</button></div>' +
          quickOpacity(r, k) +
          sub('单件' + state + '。点模型或用上面的清单换物件，按 H 切换显隐。'),
      ) +
      (k === 'ps' ? psOptions(g) : '') +
      sizeEditor(get(), k) +
      equipmentPanel(r, s) +
      sec(
        row(title('设备位置') + sub('相对于书桌')) +
          pair(
            entry('dev.x', '中心距桌左', dev.x, 0, g.w, 'cm', r.o.desk.lock) +
              entry('dev.z', '中心距桌后', dev.z, 0, g.d, 'cm', r.o.desk.lock),
          ) +
          pair(b('desk', '精调设备', 'Monitor') + b('deskWire', '查看走线', 'Cable')) +
          b('deskBody', '选择书桌本体', 'Table2', 'link') +
          status(check),
      ) +
      itemsList()
    )
  }
  function sectionItem(check) {
    const { r, g, s, h, ui } = get(),
      k = h.selected,
      o = r.o[k],
      t = type(o),
      keys = Object.keys(r.o)
    const opts = { ...Object.fromEntries(keys.map(j => [j, named(r, j)])), ...hardwareOptions(r, s) }
    if (h.device) return sectionDevice(check, opts)
    const movable = !o.lock,
      blocked = !movable
    const variantsK = optionsFor(k, t)
    let text = sec(
      row('<h2>物件摆放</h2>' + b('focus', '定位', 'Scan', 'link')) +
        pick('object', opts, k, false, '选择室内物件') +
        '<div class="selectedtitle"><div class="glyph">' +
        i(iconFor(o)) +
        '</div><div><strong>' +
        itemName(r, k) +
        '</strong>' +
        sub(dims(o)) +
        '</div>' +
        b(
          'lock',
          '',
          o.lock ? 'Lock' : 'LockOpen',
          'icon lock',
          'aria-label="' +
            (o.lock ? '解锁' : '锁定') +
            '" title="' +
            (o.lock ? '解锁以便移动' : '锁定摆放') +
            '" aria-pressed="' +
            o.lock +
            '"',
        ) +
        '<button class="icon" data-eye="' +
        k +
        '" title="' +
        (level(r, k) ? '隐藏物件' : '显示物件') +
        '" aria-label="' +
        (level(r, k) ? '隐藏物件' : '显示物件') +
        '">' +
        i(level(r, k) ? 'Eye' : 'EyeOff') +
        '</button></div>' +
        quickOpacity(r, k) +
        (blocked ? sub('已锁定，点锁形按钮后可以移动和替换。') : '') +
        (o.hidden ? b('hide', '放回房间', 'Eye') : '') +
        (k === 'desk' ? b('desk', '编辑主机、屏幕、音箱及走线', 'Monitor', 'primary') : '') +
        (variantsK.length > 1
          ? row(title('替换款式') + sub(t === 'seat' ? '可保留原位试坐' : '选中后立即替换')) +
            pick('kind', objOpts(variantsK), o.kind, blocked, '替换款式')
          : '') +
        (t === 'seat' && movable
          ? '<div class="quickKinds">' +
            ['red', 'ergo', 'mist', 'bench']
              .map(
                z =>
                  '<button data-kind="' +
                  z +
                  '" aria-pressed="' +
                  (z === o.kind) +
                  '">' +
                  i(iconsBy[z]) +
                  { red: '红凳', ergo: '工学椅', mist: '网椅', bench: '琴凳' }[z] +
                  '</button>',
              )
              .join('') +
            '</div>'
          : '') +
        (o.kind === 'antenna'
          ? pair(b('focus', '看正面', 'Wifi') + b('axBack', '看背面', 'Plug')) +
            sub('原型机身 225 × 172 × 51 mm，天线竖起总高 208.8 mm。背面有四个自适应网口和独立电源口。')
          : '') +
        (k === 'seat' && movable && t === 'seat' ? b('center', '移到显示器正前方', 'AlignCenter') : '') +
        (t === 'piano' && !g.noPiano
          ? pair(
              entry('gap', '琴桌净缝', g.gap, 0, 40, 'cm', blocked) + b('deskWire', '查看走线', 'Cable'),
            ) + sub('这条缝用来理线。默认按 6 cm 模拟，可直接输入实测净宽。')
          : '') +
        (t === 'piano'
          ? pair(
              b('pianoWall', '贴书桌墙', 'PanelTop', 'outlined', blocked ? 'disabled' : '') +
                b('pianoOpp', '移到对墙', 'Move', 'outlined', blocked ? 'disabled' : ''),
            )
          : '') +
        (r.layout === 'swap' && !r.modified
          ? infoBox('电脑位靠阳台，原吊柜在琴上方。原墙插仍在入口侧，需重新核对供电走线。')
          : '') +
        status(check),
    )
    text += sizeEditor(get(), k) + equipmentPanel(r, s)
    const isMounted = t === 'ap' || t === 'small' || t === 'cab'
    if (isMounted) {
      const surfaces = Object.fromEntries(
        keys
          .filter(n => n !== k && !r.o[n].hidden && supports.includes(r.o[n].kind))
          .map(n => [n, named(r, n)]),
      )
      const opts =
        t === 'cab'
          ? { free: '自由定位', ...wallNames }
          : {
              ...surfaces,
              free: '自由定位',
              floor: '地面',
              ...wallNames,
              ...(t === 'ap' ? { ceiling: '天花板' } : {}),
            }
      const loc = o.parent || o.wall || o.mount || 'free'
      text += sec(
        title(t === 'cab' ? '依附墙面' : '放置位置') +
          pick('mount', opts, loc, blocked, '放置位置') +
          (t === 'ap'
            ? sub('选凳面或边几后会随它移动。拖离支撑面可独立摆放，供电和网线会跟随 AP。') +
              b('apWire', '查看 AP 连线', 'Cable')
            : ''),
      )
    }
    const ud = t === 'lamp' || t === 'table' || o.mount === 'ceiling' || o.parent
    const coord = o.parent
      ? entry('o.ox', '左右偏移', o.ox, -450, 450, 'cm', blocked) +
        entry('o.oz', '前后偏移', o.oz, -450, 450, 'cm', blocked)
      : entry('o.x', '中心 X', o.x, 0, r.L, 'cm', blocked || ['east', 'west'].includes(o.wall)) +
        entry('o.z', '中心 Z', o.z, 0, r.D, 'cm', blocked || ['north', 'south'].includes(o.wall))
    const clearance = edges(r, o)
    text += sec(
      row(title('位置与朝向') + sub(o.parent ? '相对支撑面中心' : '原点在书桌墙左角')) +
        pair(
          coord +
            entry('o.y', '底面离地', o.y, 0, r.H, 'cm', !!ud || blocked) +
            entry('o.a', '旋转角度', o.a, -360, 360, '°', !!o.wall || blocked, 1),
        ) +
        (!o.wall && !blocked
          ? '<div class="turn">' +
            b('ccw', '逆时针', 'RotateCcw') +
            pick(
              'step',
              { 5: '5°', 15: '15°', 45: '45°', 90: '90°' },
              String(r.step),
              false,
              '旋转步长',
            ) +
            b('cw', '顺时针', 'RotateCw') +
            '</div>'
          : '') +
        sub(
          '离墙距离约 ' +
            clearance.map((v, j) => ['左 ', '后 ', '右 ', '前 '][j] + v).join('　') +
            ' cm',
        ),
    )
    text += sec(
      row(title('物件设置') + flag('可校正')) +
        (chair(o)
          ? pair(
              entry('o.sit', '坐面高度', o.sit, 36, 58, 'cm', blocked) +
                entry(
                  'o.arm',
                  '扶手高度',
                  o.arm,
                  Math.max(46, o.sit + 6),
                  Math.min(o.h - 9, 89),
                  'cm',
                  blocked,
                ),
            ) + sub('抽屉底约 ' + g.u + ' cm。扶手能否调到这个高度，需要对照实物。')
          : '') +
        (k === 'desk'
          ? pair(
              entry('boardT', '桌板厚度', g.boardT, 1, 5, 'cm', blocked) +
                entry('drawerH', '抽屉高度', g.drawerH, 5, 35, 'cm', blocked || o.kind === 'simple'),
            ) +
            sub(
              '桌面离地约 76–77 cm，默认 76.5 cm。桌板厚暂估 1.8 cm。' +
                (o.kind === 'simple' ? '桌板下净高 ' + round(g.h - g.boardT) : '抽屉下净高 ' + g.u) +
                ' cm。改动会同步 A、B、C。',
            )
          : '') +
        (k !== 'desk' && !o.hidden ? b('hide', '移出房间，取消占地', 'Archive', 'link') : '') +
        (k === 'lamp'
          ? toggle('lightOn', '顶灯照明', r.lightOn) + toggle('ceiling', '全景显示灯具', r.ceiling)
          : '') +
        (!['desk', 'piano', 'ap', 'cab', 'lamp'].includes(k)
          ? row(
              b('duplicate', '复制一件', 'Copy') +
                (!fixedItems.includes(k) ? b('delete', '移除', 'Trash2', 'link') : ''),
            )
          : ''),
    )
    return text + itemsList()
  }
  function itemsList() {
    const { r, h } = get()
    const order = Object.entries(r.o).sort(
      ([a], [b]) => Number(b.startsWith('new')) - Number(a.startsWith('new')),
    )
    return sec(
      row(title('室内物件') + b('add', '添置', 'Plus', 'link')) +
        '<div class="objlist">' +
        order
          .map(([k, o]) => {
            const shown = !!level(r, k),
              cmd = o.hidden ? '放回房间' : shown ? '隐藏' : '显示',
              name = itemName(r, k)
            return (
              '<div class="objRow"><button data-object="' +
              k +
              '" aria-pressed="' +
              (h.selected === k && !h.device) +
              '">' +
              i(iconFor(o)) +
              '<span>' +
              named(r, k) +
              '</span>' +
              i(o.hidden ? 'Archive' : o.lock ? 'Lock' : 'ChevronRight') +
              '</button>' +
              '<button aria-label="' +
              cmd +
              name +
              '" title="' +
              cmd +
              name +
              '" ' +
              (o.hidden
                ? 'data-return="' + k + '"'
                : 'data-visibility="' + k + '" aria-pressed="' + shown + '"') +
              ' class="objEye">' +
              i(o.hidden ? 'Plus' : shown ? 'Eye' : 'EyeOff') +
              '</button></div>'
            )
          })
          .join('') +
        '</div>',
    )
  }

  function sectionAdd() {
    const { h, r } = get(),
      t = h.library
    return (
      sec(
        row('<h2>添置物件</h2>' + flag('尺寸可调')) +
          switcher('library', { seat: '座椅', floor: '家具', small: '小物件' }, t) +
          '<div class="catalog">' +
          listKinds[t]
            .map(k => {
              const [name, w, d, h] = variants[k]
              return (
                '<button data-create="' +
                k +
                '"><div class="glyph">' +
                i(iconsBy[k]) +
                '</div><strong>' +
                name +
                '</strong>' +
                sub(w + ' × ' + d + ' × ' + h) +
                '</button>'
              )
            })
            .join('') +
          '</div>' +
          sub('点击添加，单位为厘米。小物件可以放在桌面和边几上。自定义柜体可以模拟其他家具的占地。'),
      ) + itemsList()
    )
  }
  function roomSettings() {
    const { r, g, s, h, ui } = get()
    const n = (key, t, min, max, unit = 'cm') => entry(key, t, r[key], min, max, unit)
    const sectionOne = sec(
      row('<h2>房间尺寸</h2>' + flag('视频估算')) +
        '<div class="triple">' +
        n('L', '长 X', 180, 950) +
        n('D', '深 Z', 145, 800) +
        n('H', '层高', 190, 500) +
        '</div>' +
        sub('沿书桌墙从入口到阳台为 X，向对面墙为 Z。改房间尺寸不会拉伸家具。') +
        row(b('fit', '适合窗口', 'Scan') + b('saveState', '存一个快照', 'Camera')) +
        (bookmarks.length
          ? '<div class="snapshots">' +
            bookmarks
              .map((m, j) =>
                row(
                  b('recall' + j, '恢复 ' + m.name, 'RotateCcw', 'link') +
                    b('drop' + j, '', 'Trash2', 'icon', 'title="删除这个快照" aria-label="删除快照"'),
                ),
              )
              .join('') +
            '</div>'
          : sub('快照可随 HTML 保存，最多 12 份。')),
    )
    return (
      sectionOne +
      sec(
        row(title('门的位置与开启') + flag(r.swing + '°')) +
          pair(
            n('doorAt', '距书桌墙', 4, r.D - r.doorW - 4) +
              n('doorW', '门宽', 48, r.D - 9) +
              n('doorH', '门高', 165, r.H - 7) +
              n('swing', '打开角度', 0, 90, '°'),
          ) +
          switcher('hinge', { near: '铰链靠书桌', far: '铰链靠对墙' }, r.hinge) +
          pair(b('doorClose', '关上门', 'DoorClosed') + b('doorOpen', '完全打开', 'DoorOpen')) +
          toggle('doorPath', '门扇扫过的范围', r.doorPath) +
          toggle('showDoor', '剖开入口墙时保留门板', h.showDoor),
      ) +
      sec(
        title('阳台推拉门与窗帘') +
          pair(
            n('glassW', '洞口宽', 72, r.D - 8) +
              n('glassH', '洞口高', 120, r.H - 8) +
              n('glass', '推开比例', 0, 100, '%') +
              n('curtains', '每侧帘宽占比', 0, 50, '%') +
              n('curtainReach', '帘布离墙最远', 7, 25),
          ) +
          sub('按帘布和帘头各自高度检查。初始帘布向室内伸入约 8 cm，可按实测校正。') +
          switcher('shade', { oat: '米杏', cloud: '云白', fog: '雾蓝', olive: '苔绿' }, r.shade),
      ) +
      sec(
        title('材质与光照') +
          switcher('time', { auto: '自动', light: '白天', dusk: '黄昏', night: '夜间' }, r.dayMode) +
          toggle('lightOn', '打开室内灯', r.lightOn) +
          toggle('ceiling', '全景显示灯具', r.ceiling) +
          row(
            sub('地板') + switcher('floor', { natural: '浅橡', light: '白蜡', nut: '胡桃' }, r.floor),
          ) +
          row(
            sub('墙色') +
              switcher('paint', { ivory: '暖白', sand: '米灰', mist: '浅蓝', sage: '青灰' }, r.paint),
          ) +
          toggle('cutWalls', '全景隐藏墙面', h.cutWalls) +
          toggle('hideCab', '全景隐藏吊柜', h.hideCab),
      ) +
      sec(
        title('墙面接线点') +
          '<button class="outlined" data-layer-op="outlet">' +
          i('Plug') +
          '近看屏后双联插座</button>' +
          ['power', 'supply']
            .map((key, j) => {
              let inp = r[key]
              const long = ['north', 'south'].includes(inp.wall)
              return (
                sub(j ? 'AP 供电与网络点（待确认）' : '显示器后方电源') +
                pick(key + '.wall', wallNames, inp.wall, false, j ? 'AP 所在墙面' : '供电墙面') +
                pair(
                  entry(
                    key + '.x',
                    long ? '沿 X 距入口墙' : '沿 Z 距书桌墙',
                    inp.x,
                    9,
                    (long ? r.L : r.D) - 9,
                  ) + entry(key + '.h', '离地高度', inp.h, 6, r.H - 6),
                )
              )
            })
            .join(''),
      ) +
      sec(
        row(title('屏后墙固木板') + flag('估算')) +
          '<div class="triple">' +
          entry('panel.w', '板宽', r.power.panel.w, 20, r.L) +
          entry('panel.h', '板高', r.power.panel.h, 11, 90) +
          entry('panel.t', '板厚', r.power.panel.t, 0.6, 4) +
          '</div>' +
          pair(
            entry('panel.along', '沿墙中心', r.power.panel.along, 0, Math.max(r.L, r.D)) +
              entry('panel.bottom', '板底离地', r.power.panel.bottom, 8, r.H - 11),
          ) +
          sub('插座装在板面上。位置受墙面、开口和板边余量限制，移动或更换书桌时保持固定。') +
          b('resetPanel', '恢复木板和插座', 'RotateCcw', 'link'),
      ) +
      sec(
        title('编辑习惯') +
          switcher('snap', { 0: '自由', 1: '1 cm', 5: '5 cm', 10: '10 cm' }, r.snap) +
          toggle('align', '接近墙面自动贴齐', r.align) +
          toggle('collision', '拖动时阻止碰撞', r.collision) +
          sub('按住 Alt 拖动可临时跳过吸附和阻挡。') +
          toggle('tags', '显示物件名称', r.tags) +
          toggle('grid', '显示 10 cm 参考网格', r.grid) +
          b('resetSize', '还原房间估算尺寸', 'RotateCcw'),
      )
    )
  }

  function sectionCheck(check) {
    const { r, g, s, h, ui } = get()
    let paths = wireRoom(r, g, s, ui, stage.paths())
    const report = info(s, g, ui.route)
    const list = [...new Set([...check.notes, ...report.warnings])]
    const est = k => round(k)
    const text = list.length
      ? list.map(t => infoBox(t, true)).join('')
      : infoBox('当前摆放未发现明显重叠。')
    const seat = r.o.seat,
      d = r.o.desk,
      offset = roomToLocal(d, seat.x, seat.z).x + g.w / 2 - s.poses.screen.x
    const dist = chairTest(r, seat),
      door = clearanceToDoor(r, seat)
    const swept = door.first <= r.margin,
      now = door.now <= r.margin
    const together = now
      ? door.now === 0
        ? '当前门板已与座椅重叠。'
        : '按当前开度，后退约 ' + door.now + ' cm 会遇到门板。'
      : '门开 ' + r.swing + '° 时，后退 ' + r.margin + ' cm 不碰当前门板。'
    const advice = !swept
      ? '在这段后退距离内，门扇转动也能避开椅子。'
      : door.first === 0
        ? '座椅已经进入开门区。'
        : '后退约 ' + door.first + ' cm 就会进入门扇扫过的范围。'
    const doorText = seat.hidden ? '' : infoBox(together + advice, swept)
    const p = framed(r.o.piano),
      z = framed(seat)
    const all = Object.entries(netNames)
      .map(([k, n]) => '<span><i class="dot" style="--dot:' + COLORS[k] + '"></i>' + n + '</span>')
      .join('')
    return (
      sec(
        row('<h2>空间检查</h2>' + flag(list.length ? list.length + ' 条提醒' : '估算')) +
          text +
          doorText +
          sub('以家具外廓和门扇扫过的区域粗查。抽屉、背板和实物五金需要现场复核。') +
          toggle('boxes', '突出冲突物件', r.boxes) +
          toggle('doorPath', '入户门打开轨迹', r.doorPath) +
          toggle('drawers', '拉开抽屉约 28 cm', ui.drawers, r.o.desk.kind === 'simple') +
          pair(b('plan', '俯视检查', 'Scan') + b('tape', '两点测距', 'Ruler')),
      ) +
      sec(
        row(title('就座与后退') + b('chair', '选中电脑椅', 'ArrowRight', 'link')) +
          pair(
            entry('margin', '模拟后退', r.margin, 5, 180) +
              entry('u', '抽屉底净高', g.u, 20, round(g.h - g.boardT - 5)),
          ) +
          sub(
            '座椅中心与屏幕中心横向相差 ' +
              round(Math.abs(offset)) +
              ' cm。' +
              (chair(seat) && r.o.desk.kind !== 'simple'
                ? '扶手与抽屉底高度差 ' + round(g.u - seat.arm) + ' cm。'
                : '') +
              '后退后距最近墙面约 ' +
              round(dist.wallGap) +
              ' cm。',
          ) +
          toggle('seatSpace', '预览后退位置', r.seatSpace) +
          toggle('measure', '显示家具和房间尺寸', r.measure) +
          toggle('tags', '显示物件名称', r.tags),
      ) +
      sec(
        row(title('全屋走线') + b('deskWire', '桌面逐根查看', 'ArrowRight', 'link')) +
          '<button class="outlined" data-layer-op="outlet">' +
          i('Plug') +
          '近看屏后双联插座</button>' +
          switcher(
            'wire',
            { normal: '日常', off: '隐藏', all: '全部', power: '电源', net: '网络' },
            r.wire,
          ) +
          '<div class="hlegend">' +
          all +
          '</div>' +
          toggle('net', '预留主机直连 AP 网线', ui.net) +
          (r.o.ap.kind === 'antenna'
            ? sub('小米 AX3000T 使用独立电源，示意接入第一个网口。')
            : toggle('poe', 'AP 采用 PoE 供电', r.poe)) +
          sub('钢琴电源去向') +
          pick(
            'pianoCable',
            { off: '暂不模拟', north: '显示器后电源', south: 'AP 侧电源' },
            r.pianoCable || 'off',
            false,
            '钢琴供电点',
          ) +
          '<div class="hpaths">' +
          paths
            .map(
              v =>
                '<div>' +
                row(
                  '<span><i class="dot" style="--dot:' +
                    COLORS[v.type] +
                    '"></i>' +
                    v.name +
                    '</span><b>' +
                    ((v.length + v.extra) / 100).toFixed(2) +
                    ' m</b>',
                ) +
                sub(v.desc) +
                '</div>',
            )
            .join('') +
          '</div>' +
          sub(
            '估算含活动余量。墙插位置在「房间」里改。线长按图示折线路径计算，未验证线路通道、网口类型和可用插座数量。',
          ),
      ) +
      sec(
        title('桌面设备') +
          sub('当前采用 ' + s.which + ' · ' + schemes[s.which].name + '，保留屏后供电、音箱和机箱。') +
          b('desk', '进入书桌编辑', 'Monitor', 'primary'),
      )
    )
  }
  function refresh(reset = false) {
    const { r, h, g, s, ui } = get()
    if (!h.active) return
    if (!r.o[h.selected]) {
      h.selected = 'seat'
      h.mark = false
    }
    if (h.selected !== 'desk' || !s.poses[h.device] || !visible(s, h.device)) h.device = null
    const check = checkRoom(r, g, s, ui)
    check.notes = [...new Set([...info(s, g, ui.route).warnings, ...check.notes])]
    if (lastTab) scrolls[lastTab] = panel.scrollTop
    const scroll = reset ? 0 : scrolls[h.tab] || 0
    lastTab = h.tab
    document.body.classList.toggle('inside', world.inside)
    press('[data-layout]', q => q.dataset.layout === (r.layout || 'video') && !r.modified)
    press('[data-htab]', q => q.dataset.htab === h.tab)
    press('[data-look]', q => q.dataset.look === h.cam)
    press(
      '.roomtools button',
      q =>
        ({
          move: h.tool === 'move',
          orbit: h.tool === 'orbit',
          tape: h.tool === 'tape',
          measure: r.measure,
          doorPath: r.doorPath,
          drawers: ui.drawers,
          wire: !['off', 'normal'].includes(r.wire),
          expand: document.body.classList.contains('expanded'),
        })[q.dataset.hact] === true,
    )
    const expand = $('[data-hact="expand"]'),
      big = document.body.classList.contains('expanded')
    expand.title = big ? '还原面板' : '展开模型区'
    expand.innerHTML = i(big ? 'Minimize2' : 'Maximize2')
    icons(expand)
    const badge = $('[data-htab="check"]')
    badge.classList.toggle('warning', check.notes.length > 0)
    status(check)
    panel.innerHTML =
      h.tab === 'place'
        ? sectionItem(check)
        : h.tab === 'size'
          ? roomSettings()
          : h.tab === 'add'
            ? sectionAdd()
            : sectionCheck(check)
    icons(panel)
    panel.scrollTop = scroll
    hint()
  }
  function add(kind, from = null) {
    const { r, g, h } = get()
    if (Object.keys(r.o).length > 88) return message('物件较多，请先移除一些闲置物品')
    remember()
    const id = 'new' + r.next++,
      o = (r.o[id] = from
        ? { ...copy(from), hidden: false, lock: false, title: '' }
        : item(kind, round(r.L / 2), round(r.D / 2)))
    if (type(o) === 'cab') {
      o.y = 130
      mount(r, id, 'south')
      o.x = r.L * 0.57
    } else if (type(o) === 'small') {
      mount(r, id, 'desk')
      o.oz = r.o.desk.d / 2 - o.d / 2 - 3
      o.ox = -(r.o.desk.w - o.w) / 2 + 6
      findDeskPlace(r, g, get().s, id)
    } else if (o.kind !== 'carpet') freeSpot(r, id, { x: o.x, z: o.z })
    follow(r)
    h.selected = id
    h.tab = 'place'
    h.mark = true
    changed({ layout: true, reset: true })
    message('已添加' + label(o))
  }
  function modify(key, val) {
    const { r, h, g, s, ui } = get(),
      k = h.selected,
      o = r.o[k]
    if (key === 'time' || key === 'lightOn') {
      lightChange(key, val)
      return
    }
    if (key === 'object') {
      select(val)
      return
    }
    if (key.startsWith('dev.') && h.device) {
      if (o.lock) return
      remember()
      const p = s.poses[h.device]
      moveDevice(h.device, key === 'dev.x' ? val : p.x, key === 'dev.z' ? val : p.z)
      return
    }
    if (key === 'library') {
      h.library = val
      refresh()
      return
    }
    if (key === 'cutWalls' || key === 'hideCab' || key === 'showDoor') {
      h[key] = val
      refresh()
      world.update()
      return
    }
    if (key === 'step') {
      r.step = Number(val)
      refresh()
      return
    }
    if ((['kind', 'mount'].includes(key) || key.startsWith('o.')) && o.lock) {
      message('请先解锁物件')
      return
    }
    remember()
    let shape = true,
      build = false,
      fit = false,
      layout = false
    if (key === 'drawers') {
      ui.drawers = val
      stage.openDrawers(false)
      shape = false
    } else if (key === 'net') {
      ui.net = val
      stage.drawWires()
      shape = false
    } else if (key === 'kind') {
      replaceItem(r, k, val)
      layout = true
      h.mark = true
      if (h.cam === 'axBack') world.view('focus')
      if (k === 'desk' && val === 'simple') ui.drawers = false
      if (k === 'ap' && val === 'disk') mount(r, k, 'ceiling')
      if (k === 'ap' && val !== 'disk' && o.mount === 'ceiling')
        mount(r, k, r.o.stand.hidden ? 'desk' : 'stand')
    } else if (key === 'mount') {
      mount(r, k, val)
      layout = true
      h.mark = true
    } else if (['boardT', 'drawerH', 'u', 'gap'].includes(key)) {
      changeDim(key, val)
      shape = true
      layout = true
    } else if (key.startsWith('o.')) {
      const q = key.slice(2)
      layout = true
      h.mark = true
      if (k === 'desk' && ['w', 'h', 'd'].includes(q)) changeDim(q, val)
      else if (q === 'a') rotateItem(r, k, val)
      else {
        o[q] = val
        if (q === 'y' && o.mount === 'floor') o.mount = 'free'
        if (q === 'sit' || q === 'h') if (chair(o)) o.arm = Math.max(o.sit + 6, Math.min(o.h - 9, o.arm))
        constrain(r, o)
        follow(r)
      }
      fit = h.cam === 'focus'
    } else if (key.includes('.')) {
      const [p, prop] = key.split('.')
      if (p === 'panel') {
        const a = r.power.panel,
          old = a[prop]
        if (prop === 'along') r.power.x += val - old
        if (prop === 'bottom') r.power.h += val - old
        a[prop] = val
      } else r[p][prop] = val
    } else {
      r[key] = key === 'snap' ? Number(val) : key === 'pianoCable' && val === 'off' ? false : val
      if (
        [
          'measure',
          'doorPath',
          'seatSpace',
          'boxes',
          'tags',
          'grid',
          'align',
          'collision',
          'snap',
          'step',
          'margin',
          'wire',
          'swing',
          'ceiling',
          'pianoCable',
          'poe',
        ].includes(key)
      )
        shape = false
      fit = ['L', 'D', 'H'].includes(key) || (key === 'measure' && h.cam === 'top')
    }
    changed({ shape, layout, build, fit })
  }
  function swapLayout(id) {
    const { r, g, h, s, ui } = get()
    remember()
    arrange(r, g, s, id)
    ui.drawers = false
    Object.assign(r, { layout: id, modified: false })
    Object.assign(h, { selected: 'seat', tab: 'place', mark: false, tool: 'move' })
    if (['focus', 'axBack'].includes(h.cam)) world.view('overview')
    if (['music', 'sitting'].includes(h.cam)) world.view(h.cam)
    changed({ build: true, reset: true })
    message(
      {
        video: '保留视频里的三张凳子和 AP 位置',
        ergo: '工学椅正对屏幕，琴凳移至键盘前',
        wall: '钢琴移到对墙，AP 放在壁板上',
        swap: '书桌靠阳台，椅子让开门区，原墙插与吊柜不动',
      }[id],
    )
  }
  function action(key) {
    const { r, g, h, s, ui } = get(),
      k = h.selected,
      o = r.o[k]
    if (key === 'resetPanel') {
      remember()
      r.power = { wall: 'north', x: 81, h: 94.5 }
      changed({ build: true })
      return
    }
    if (key === 'deskBody') return select('desk')
    if (key === 'drawers') {
      if (g.deskLook === 'simple') return message('当前是开放书桌，请先换回三抽书桌')
      modify('drawers', !ui.drawers)
      return
    }
    if (key === 'desk' || key === 'deskWire') {
      if (h.device) ui.selected = h.device
      switchMode(false)
      if (key === 'desk' && h.device) {
        $('[data-tab="layout"]').click()
        stage.view('angle')
        ui.mark = true
        stage.selectedBounds()
        paintUI(true)
      }
      if (key === 'deskWire') $('[data-tab="wiring"]').click()
      return
    }
    if (key === 'report' || key === 'add') return pickTab(key === 'add' ? 'add' : 'check')
    if (key === 'axBack') {
      h.mark = false
      world.view('axBack')
      refresh()
      return
    }
    if (key === 'focus' || key === 'fit') {
      if (k === 'ap') h.mark = false
      world.view(key === 'focus' ? 'focus' : 'overview')
      refresh()
      return
    }
    if (key === 'chair') {
      select('seat')
      return
    }
    if (key === 'expand') {
      run('expand')
      refresh()
      return
    }
    if (key === 'duplicate') {
      add(o.kind, o)
      return
    }
    if (key === 'saveState') return run('addSnapshot')
    if (key.startsWith('recall')) return run('readSnapshot' + key.slice(6))
    if (key.startsWith('drop')) return run('dropSnapshot' + key.slice(4))
    if (['move', 'orbit', 'tape'].includes(key)) {
      h.tool = key === 'tape' && h.tool === 'tape' ? 'move' : key
      if (key === 'move' && world.inside) world.view('overview')
      world.resetTape()
      tape = null
      refresh()
      world.update()
      return
    }
    if (key === 'wire' || key === 'apWire') {
      if (key === 'apWire') {
        h.tab = 'check'
        r.wire = 'net'
      } else {
        r.wire = ['off', 'normal'].includes(r.wire) ? 'all' : 'normal'
        if (r.wire === 'all') h.tab = 'check'
      }
      changed({ shape: false, reset: true })
      if (key === 'apWire') $('.hpaths')?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (key === 'plan') {
      r.boxes = r.doorPath = r.seatSpace = true
      world.view('top')
      refresh()
      world.update()
      return
    }
    if (['measure', 'doorPath'].includes(key)) {
      modify(key, !r[key])
      return
    }
    if (key === 'doorClose' || key === 'doorOpen') return modify('swing', key === 'doorClose' ? 0 : 90)
    if (o.lock && ['ccw', 'cw', 'pianoWall', 'pianoOpp', 'center', 'defaults'].includes(key)) return
    remember()
    if (key === 'lock') {
      o.lock = !o.lock
      refresh()
      return
    }
    if (key === 'hide') {
      if (k === 'desk') return
      o.hidden = !o.hidden
      if (o.hidden) releaseChildren(r, k)
      else if (r.alpha) delete r.alpha[k]
    }
    if (key === 'center') centerSeat(r, g, s)
    if (key === 'delete' && !fixedItems.includes(k)) {
      releaseChildren(r, k)
      delete r.o[k]
      if (r.alpha) delete r.alpha[k]
      h.selected = 'seat'
      h.mark = false
    }
    if (key === 'defaults') {
      const v = variants[o.kind]
      o.w = v[1]
      o.d = v[2]
      o.h = v[3]
      if (chair(o)) Object.assign(o, { sit: 46, arm: 65 })
      constrain(r, o)
    }
    if (key === 'resetSize') {
      const basic = initialRoom(g)
      for (const f of [
        'L',
        'D',
        'H',
        'doorAt',
        'doorW',
        'doorH',
        'hinge',
        'swing',
        'glass',
        'glassW',
        'glassH',
        'curtains',
        'curtainReach',
      ])
        r[f] = basic[f]
    }
    if (key === 'ccw' || key === 'cw') {
      rotateItem(r, k, o.a + (key === 'ccw' ? r.step : -r.step))
      h.mark = true
    }
    if (key === 'pianoWall' || key === 'pianoOpp') {
      const wall = key === 'pianoOpp'
      Object.assign(o, {
        a: wall ? 180 : 0,
        x: wall ? r.L - o.w / 2 - 23 : g.w + g.gap + o.w / 2,
        z: wall ? r.D - o.d / 2 - 1 : o.d / 2,
      })
      constrain(r, o)
      h.mark = true
    }
    changed({ layout: true, fit: key === 'resetSize' })
  }
  function keydown(e) {
    const { r, h } = get(),
      o = r.o[h.selected]
    if (e.key === 'Escape') {
      world.stopWalk()
      h.mark = false
      h.tool = 'move'
      world.resetTape()
      refresh()
      world.update()
      return
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (world.walk(e)) {
      e.preventDefault()
      return
    }
    if (h.device && e.key.startsWith('Arrow') && !o.lock) {
      e.preventDefault()
      remember()
      const n = e.shiftKey ? 5 : 1,
        p = get().s.poses[h.device]
      moveDevice(
        h.device,
        p.x + (e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0),
        p.z + (e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0),
      )
      return
    }
    if (h.device && e.key.toLowerCase() === 'r') {
      if (h.device === 'pc' && !o.lock) run('rotate')
      return
    }
    if (e.key.toLowerCase() === 'r') {
      action(e.shiftKey ? 'ccw' : 'cw')
      return
    }
    if (!e.key.startsWith('Arrow') || !o || o.lock || o.hidden || h.tool === 'orbit') return
    e.preventDefault()
    const n = e.shiftKey ? 5 : 1
    remember()
    moveItem(
      r,
      h.selected,
      o.x + (e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0),
      o.z + (e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0),
    )
    h.mark = true
    changed({ layout: true, shape: false })
  }
  document.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (!btn) return
    let { home, htab, look, hact, hopt, choice, layout, object, kind, create } = btn.dataset
    const { h } = get()
    if (home) {
      if (h.active !== (home === 'room')) switchMode(home === 'room')
      return
    }
    if (!h.active) return
    if (btn.dataset.return) {
      const k = btn.dataset.return,
        r = get().r,
        o = r.o[k]
      if (!o) return
      remember()
      o.hidden = false
      if (r.alpha) delete r.alpha[k]
      h.selected = k
      h.device = null
      h.mark = true
      changed({ layout: true })
      return
    }
    if (htab) pickTab(htab)
    else if (look) {
      h.mark = false
      world.view(look)
      refresh()
    } else if (hact) action(hact)
    else if (hopt) modify(hopt, choice)
    else if (layout) swapLayout(layout)
    else if (object) select(object)
    else if (kind) modify('kind', kind)
    else if (create) add(create)
  })
  document.addEventListener('change', e => {
    const t = e.target,
      { hnum, hselect, htoggle } = t.dataset
    if (hselect) modify(hselect, t.value)
    if (htoggle) modify(htoggle, t.checked)
    if (hnum) {
      const v = t.valueAsNumber
      if (!Number.isFinite(v)) {
        refresh()
        return
      }
      modify(hnum, round(clamp(v, Number(t.min), Number(t.max))))
    }
  })
  const init = () => {
    const { h } = get()
    switchMode(h.active)
    if (savedCamera) world.loadCamera(savedCamera)
    refresh()
  }
  return {
    world,
    init,
    refresh,
    keydown,
    changed,
    switchMode,
    select,
    action,
    pickTab,
    clearTape() {
      world.resetTape()
      tape = null
    },
  }
}

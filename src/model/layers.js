import { visible, labels, netNames, boreGeometry } from './state.js'
import { label, idNames, fixedItems } from './space.js'

export const level = (r, k) => r.alpha?.[k] ?? 100
export const parentLayer = {
  base: 'screen',
  sole: 'base',
  surface: 'board',
  displayPorts: 'panel',
  panel: 'screen',
  wallpaper: 'panel',
  sideGlass: 'pc',
  fans: 'pc',
  socketL: 'outlet',
  socketR: 'outlet',
  socketPlug: 'socketR',
  socketExample: 'outlet',
  board: 'desk',
  legs: 'desk',
  leftLeg: 'legs',
  rightLeg: 'legs',
  bore: 'rightLeg',
  clips: 'bore',
  lid: 'bore',
  trunk: 'bore',
  drawer: 'desk',
  drawer1: 'drawer',
  drawer2: 'drawer',
  drawer3: 'drawer',
  phones: 'drawer1',
  cabDoor: 'cab',
  books: 'cab',
  musicRack: 'piano',
  keys: 'piano',
  pedals: 'piano',
  pianoCloth: 'piano',
  vent: 'ceiling',
  curtain: 'east',
  glassDoor: 'east',
  sky: 'east',
  switches: 'west',
}
const psLayers = [
  ['psLTop', '左上亮面侧盖'],
  ['psRTop', '右上亮面侧盖'],
  ['psLBottom', '左下磨砂侧盖'],
  ['psRBottom', '右下磨砂侧盖'],
  ['psCore', '黑色主机体与灯带'],
  ['psGrille', '散热格栅'],
  ['psFront', '前置 USB-C 与电源键'],
  ['psRear', '背面接口'],
  ['psStand', '竖放支架'],
]
for (const [k] of psLayers) parentLayer[k] = 'ps'
Object.assign(parentLayer, {
  xi: 'drawer2',
  xiTray: 'drawer2',
  axBody: 'ap',
  axPorts: 'axBody',
  axA1: 'ap',
  axA2: 'ap',
  axA3: 'ap',
  axA4: 'ap',
  cabDoor1: 'cabDoor',
  cabDoor2: 'cabDoor',
  cabDoor3: 'cabDoor',
  boxStorage: 'books',
  leftRail: 'board',
  divider: 'board',
  outerWest: 'curtain',
  outerEast: 'curtain',
  sheerWest: 'curtain',
  sheerEast: 'curtain',
  pelmet: 'curtain',
  rail: 'curtain',
  glassLeft: 'glassDoor',
  glassRight: 'glassDoor',
  balconyGuard: 'sky',
  socketPhotoL: 'socketExample',
  socketPhotoR: 'socketExample',
  fan1: 'fans',
  fan2: 'fans',
  fan3: 'fans',
  fan4: 'fans',
  fan5: 'fans',
  gpu: 'pc',
  cpuCooler: 'pc',
  memory: 'pc',
  mainboard: 'pc',
  frontPanel: 'pc',
  filter: 'pc',
})
export const hiddenAll = r =>
  ['desk', 'pc', 'piano', 'cab', 'wires', 'screen', 'floor', 'west', 'north', 'outlet'].every(
    k => !level(r, k),
  )
export const wireShown = (r, w) =>
  w &&
  linkVisible(r, w.name) &&
  level(r, 'wire:' + w.name) * level(r, 'cat:' + w.type) * level(r, 'wires') > 0
export const hasLayers = r => Object.values(r.alpha || {}).some(x => x !== 100)
export function assign(obj, key) {
  if (obj) obj.userData.layer = key
  return obj
}
export function putLevel(r, k, v) {
  if (!r.alpha) r.alpha = {}
  if (v === 100) delete r.alpha[k]
  else r.alpha[k] = Math.max(0, Math.min(100, Number(v)))
}
const byName = {
  书桌背墙: 'north',
  左墙: 'west',
  地面: 'floor',
  桌体: 'board',
  书桌两侧立板: 'legs',
  抽屉: 'drawer',
  '抽屉 1': 'drawer1',
  '抽屉 2': 'drawer2',
  '抽屉 3': 'drawer3',
  耳机收纳: 'phones',
  右侧立板圆孔: 'rightLeg',
  右立板: 'rightLeg',
  左立板: 'leftLeg',
  立板理线夹: 'clips',
  白色线槽盖: 'lid',
  桌边理线槽: 'trunk',
  薄托板: 'pad',
  线缆: 'wires',
  模拟坐姿: 'legGuide',
}
export function markDesk(env, items, seat) {
  for (const o of [
    env.desk,
    env.legs,
    env.drawers,
    env.cab,
    env.piano,
    env.floor,
    env.walls,
    env.lwall,
    items,
    seat?.root,
  ]) {
    if (!o) continue
    o.traverse(q => {
      if (q.userData.key) assign(q, q.userData.key)
      else if (byName[q.name]) assign(q, byName[q.name])
    })
  }
  assign(env.cab, 'cab')
  assign(env.piano, 'piano')
}
export function markEnv(env) {
  for (const k of ['north', 'south', 'east', 'west']) {
    assign(env.walls[k], k)
    assign(env.plinth[k], k)
  }
  assign(env.leaf, 'door')
  assign(env.threshold, 'threshold')
  assign(env.swingTrim, 'door')
  assign(env.floor, 'floor')
  assign(env.top, 'ceiling')
  assign(env.lobby, 'hall')
}
const faded = new WeakMap()
function translucent(m, amount, exporting) {
  let versions = faded.get(m)
  if (!versions) faded.set(m, (versions = new Map()))
  const pct = Number(amount.toFixed(4))
  let n = versions.get(pct)
  if (!n) {
    if (versions.size > 8) {
      const a = versions.keys().next().value
      versions.get(a).dispose()
      versions.delete(a)
    }
    n = m.clone()
    n.name = (m.name || '材质') + ' · ' + Math.round(pct * 100) + '%'
    n.transparent = true
    n.opacity = m.opacity * pct
    n.depthWrite = false
    n.forceSinglePass = true
    versions.set(pct, n)
  }
  return n
}
const extraLayer = (k, r) =>
  ['board', 'legs', 'drawer', 'deskShade'].includes(k) ? level(r, 'desk') : 100
export function pickable(obj, r) {
  if (!r?.alpha) return true
  let v = 100
  while (obj) {
    const k = obj.userData.layer
    if (k) {
      v *= ((level(r, k) / 100) * extraLayer(k, r)) / 100
      if (v === 0) return false
    }
    obj = obj.parent
  }
  return v > (r.pierce !== false ? 26 : 0)
}
export function altered(root, r, render, preview = null) {
  const undo = []
  const lv = k => Math.min(level(r, k), preview?.[k] ?? 100)
  const factor = k =>
    (lv(k) / 100) * (['board', 'legs', 'drawer', 'deskShade'].includes(k) ? lv('desk') / 100 : 1)
  if (!preview && !hasLayers(r)) return render?.()
  function visit(o, a) {
    if (!o.visible) return
    const k = o.userData.layer
    if (k) a *= factor(k)
    if (k?.startsWith('cat:') && o.name && (!lv('wire:' + o.name) || !linkVisible(r, o.name))) a = 0
    if (k?.startsWith('wire:') && !linkVisible(r, k.slice(5))) a = 0
    if (k === 'socketPlug' && r.tieWires && !level(r, 'strip')) a = 0
    if (a < 0.001) {
      o.visible = false
      if (render) undo.push([o])
      return
    }
    if (o.isMesh && a < 1) {
      if (o.material?.userData?.patch) {
        o.visible = false
        if (render) undo.push([o])
        return
      }
      if (render) undo.push([o, o.material, o.castShadow])
      o.material = Array.isArray(o.material)
        ? o.material.map(m => translucent(m, a, !render))
        : translucent(o.material, a, !render)
      o.castShadow = false
    }
    for (const c of o.children) visit(c, a)
  }
  visit(root, 1)
  if (!render) return
  try {
    return render()
  } finally {
    for (let [o, m, c] of undo) {
      if (!m) {
        o.visible = true
        continue
      }
      o.material = m
      o.castShadow = c
    }
  }
}
export const exposure = variant => ({
  cab: 0,
  piano: 0,
  screen: 0,
  strip: 0,
  desk: 0,
  ps: 0,
  left: 0,
  right: 0,
  bar: 0,
  pc: 0,
  hub: 0,
  pad: 0,
  keyboard: 0,
  mouse: 0,
  wires: variant === 'plan' ? 100 : 0,
  west: 0,
})
export const presets = {
  reveal: {
    screen: 12,
    strip: 25,
    desk: 28,
    cab: 12,
    pc: 33,
    ps: 20,
    left: 24,
    right: 24,
    hub: 22,
    keyboard: 27,
    mouse: 18,
    bar: 18,
  },
  clear: {
    desk: 12,
    cab: 0,
    piano: 15,
    seat: 0,
    low: 0,
    stand: 12,
    screen: 12,
    ps: 12,
    left: 16,
    right: 16,
    bar: 15,
    keyboard: 12,
    mouse: 12,
    pad: 13,
    strip: 70,
    pc: 24,
    lamp: 0,
    north: 21,
    south: 21,
    east: 21,
    west: 21,
    door: 0,
  },
  pc: {
    desk: 11,
    cab: 0,
    piano: 15,
    seat: 10,
    low: 0,
    screen: 20,
    ps: 20,
    left: 12,
    right: 12,
    bar: 17,
    keyboard: 12,
    mouse: 12,
    pad: 70,
    strip: 70,
    lamp: 0,
    door: 0,
  },
  shell: {
    ceiling: 0,
    north: 15,
    east: 13,
    south: 15,
    west: 15,
    curtain: 18,
    door: 10,
    cab: 18,
    lamp: 0,
  },
}
export function objectLayers(data, worldLines = [], deskLines = []) {
  const { r, s, g, h, ui } = data,
    groups = []
  const push = (id, caption, items) => groups.push({ id, caption, items: items.filter(v => v && v[0]) })
  const extras = Object.keys(r.o).filter(k => k.startsWith('new') && !r.o[k].hidden)
  const myItems = h.active ? extras : extras.filter(k => r.o[k].parent === 'desk')
  if (!h.active && r.o.ap.parent === 'desk' && !r.o.ap.hidden) myItems.push('ap')
  const pieces = (k, name) =>
    k === 'ap' && r.o.ap.kind === 'antenna'
      ? [
          [k, name],
          ['axBody', '机身 · 散热顶盖', 1],
          ['axPorts', '背面接口与按键', 2],
          ...[1, 2, 3, 4].map(n => ['axA' + n, '天线 ' + n, 1]),
        ]
      : [[k, name]]
  if (myItems.length)
    push(
      'added',
      h.active ? '我添置的物件' : '附加桌上物件',
      myItems.flatMap(k => pieces(k, itemName(r, k))),
    )
  push('desktop', '电脑与桌上设备', [
    ['screen', '显示器 · P2710R2'],
    ['base', '底座与支架', 1],
    ['sole', '方形底座', 2],
    ['panel', '屏体', 1],
    ['displayPorts', '屏后接口', 2],
    ['wallpaper', 'Windows 10 壁纸', 2],
    ['pc', '墨屿白色机箱'],
    ['sideGlass', '侧透玻璃', 1],
    ['fans', '机箱风扇', 1],
    ...['前下风扇', '前中风扇', '前上风扇', '后风扇', '散热器风扇'].map((n, i) => [
      'fan' + (i + 1),
      n,
      2,
    ]),
    ['gpu', '显卡', 1],
    ['cpuCooler', '处理器散热片', 1],
    ['mainboard', '主板', 1],
    ['memory', '内存条', 1],
    ['filter', '顶面防尘网', 1],
    ['frontPanel', '前面板', 1],
    ...['ps', 'left', 'right', 'bar', 'keyboard', 'mouse', 'hub', 'strip']
      .filter(k => visible(s, k))
      .flatMap(k =>
        k === 'ps'
          ? [
              [k, 'PS5 Slim · ' + (g.psEdition === 'disc' ? '光驱版' : '数字版')],
              ...psLayers.map(([id, n]) => [id, n, 1]),
            ]
          : [[k, labels[k]]],
      ),
    !s.poses.pc.top && s.pad && g.p > 0 && ['pad', '机箱托板'],
  ])
  push('outlets', '屏幕后与 AP 接线点', [
    ['backRail', '屏后墙固木板'],
    ['outlet', '香槟金双联面板'],
    ['socketL', '左五孔', 1],
    ['socketR', '右五孔', 1],
    ['socketPlug', '插排取电插头', 2],
    ['socketExample', '照片中的插头与适配器', 1],
    ['socketPhotoL', '照片左侧二孔插头', 2],
    ['socketPhotoR', '照片右侧适配器', 2],
    h.active && ['apOutlet', 'AP 接线点'],
  ])
  push('wood', '书桌、吊柜与钢琴', [
    ['desk', '整张书桌'],
    ['board', '桌面与挡板', 1],
    ['surface', '桌面板', 2],
    ['leftRail', '左挡板', 2],
    g.deskLook !== 'simple' && ['divider', '抽屉隔板', 2],
    ['legs', '左右立板', 1],
    ['leftLeg', '左立板', 2],
    ['rightLeg', '右立板', 2],
    ...(!s.poses.pc.top && ui.route === 'bore'
      ? [
          ['bore', '孔套与理线组件', 2],
          ...(boreGeometry(g).z > 20
            ? [
                ['trunk', '走线槽', 2],
                ['lid', '线槽盖', 2],
              ]
            : []),
          ['clips', '理线夹', 2],
        ]
      : []),
    ...(g.deskLook === 'simple'
      ? []
      : [
          ['drawer', '三只抽屉', 1],
          ['drawer1', '左抽屉', 2],
          g.drawerH >= 11.8 && ['phones', '收纳耳机', 3],
          ['drawer2', '中抽屉', 2],
          ['xi', '柯西高达 · RX-105', 3],
          ['xiTray', '模型托盘', 3],
          ['drawer3', '右抽屉', 2],
        ]),
    ['cab', '吊柜'],
    ...(g.cabLook === 'open'
      ? []
      : [
          ['cabDoor', '全部柜门', 1],
          ...['左柜门', '中柜门', '右柜门'].map((t, j) => ['cabDoor' + (j + 1), t, 2]),
        ]),
    ['books', '书籍与收纳', 1],
    ['boxStorage', '收纳箱', 2],
    ['piano', '电钢琴'],
    ['musicRack', '谱架', 1],
    ['keys', '琴键', 1],
    ['pedals', '踏板', 1],
    r.o.piano.kind === 'covered' && ['pianoCloth', '紫色琴罩', 1],
    !h.active && ['legGuide', '腿位示意'],
  ])
  if (h.active) {
    push(
      'room',
      '座椅、AP 与室内物件',
      Object.entries(r.o)
        .filter(([k, o]) => !['cab', 'desk', 'piano'].includes(k) && !k.startsWith('new') && !o.hidden)
        .flatMap(([k, o]) =>
          pieces(k, fixedItems.includes(k) ? idNames(r, k) + ' · ' + label(o) : label(o)),
        ),
    )
  }
  push('walls', '房间结构与门窗', [
    ['floor', '木地板'],
    ['north', '书桌墙'],
    ['west', '入口墙'],
    ...(h.active
      ? [
          ['south', '对面墙'],
          ['east', '阳台墙与门窗'],
          ['curtain', '窗帘与帘头', 1],
          ['outerWest', '琴侧布帘', 2],
          ['sheerWest', '琴侧纱帘', 2],
          ['outerEast', '对墙侧布帘', 2],
          ['sheerEast', '对墙侧纱帘', 2],
          ['pelmet', '帘头', 2],
          ['rail', '窗帘轨道', 2],
          ['glassDoor', '玻璃推拉门', 1],
          ['glassLeft', '琴侧推拉门扇', 2],
          ['glassRight', '对墙侧推拉门扇', 2],
          ['sky', '阳台外景', 1],
          ['balconyGuard', '阳台护栏', 2],
          ['door', '入口门扇'],
          ['threshold', '门槛与门套'],
          ['switches', '墙壁开关', 1],
          ['hall', '门外过道'],
          ['ceiling', '天花板与回风口'],
          ['vent', '空调回风口', 1],
        ]
      : []),
  ])
  const wires = [...new Map([...deskLines, ...worldLines].map(w => [w.name, w])).values()]
  push('runs', '全部线缆与单线', [
    ['wires', '所有线缆'],
    ...Object.entries(netNames).flatMap(([t, l]) => {
      let rows = wires.filter(w => w.type === t)
      return rows.length
        ? [['cat:' + t, l + '线', 1], ...rows.map(w => ['wire:' + w.name, w.name, 2])]
        : []
    }),
  ])
  push('bookshelf', '吊柜里的每本书', bookLayers(g))
  return groups
}

export const smallLabels = {
  pc: '机箱',
  screen: '显示器',
  ps: 'PS5',
  keyboard: '键盘',
  mouse: '鼠标',
  hub: '集线器',
  left: '左音箱',
  right: '右音箱',
  bar: '条形音箱',
  strip: '插排',
  pad: '托板',
  wires: '线缆',
  outlet: '墙插',
}
export const equipment = s =>
  Object.keys(smallLabels).filter(k =>
    k === 'pad' ? !s.poses.pc.top && s.pad : k in s.poses && visible(s, k),
  )
export const hardwareOptions = (r, s) =>
  Object.fromEntries(
    equipment(s)
      .filter(k => k in s.poses)
      .map(k => [
        k,
        (k === 'pc' ? '电脑主机 · 金河田墨屿' : k === 'screen' ? '显示器 · P2710R2' : labels[k]) +
          (level(r, k) ? (level(r, k) < 100 ? '（' + level(r, k) + '%）' : '') : '（已隐藏）'),
      ]),
  )
const connection = {
  '墙插 → 插排': ['strip', 'outlet', 'socketR', 'socketPlug'],
  主机电源: ['pc', 'strip'],
  '主机 → AP': ['pc', 'ap'],
  '显卡 → DP': ['pc', 'screen'],
  'PS5 电源': ['ps', 'strip'],
  'PS5 → HDMI': ['ps', 'screen'],
  显示器电源: ['screen', 'strip'],
  'USB 上行': ['pc', 'hub'],
  '键盘 → 集线器': ['keyboard', 'hub'],
  '鼠标 → 集线器': ['mouse', 'hub'],
  键盘直连: ['keyboard', 'pc'],
  鼠标直连: ['mouse', 'pc'],
  网线预留: ['pc'],
  '主箱 → 副箱': ['left', 'right'],
  主音箱供电: ['right', 'strip'],
  条形音箱供电: ['bar', 'strip'],
  '3.5 mm → AUX': ['screen'],
  钢琴电源: ['piano'],
  'AP 电源': ['ap', 'apOutlet'],
  '墙面 → AP': ['ap', 'apOutlet'],
}
export function linkVisible(r, name) {
  if (!r.tieWires) return true
  if (
    r.o.ap.kind === 'antenna' &&
    ['主机 → AP', '墙面 → AP', 'AP 电源'].includes(name) &&
    (!level(r, 'axBody') || !level(r, 'axPorts'))
  )
    return false
  const tags = connection[name] || []
  if (name === '3.5 mm → AUX' && !level(r, r.audioDevice || 'right')) return false
  return !tags.some(k => !level(r, k))
}

// Pick only rendered geometry. A normal tap hides the physical item, while
// Shift or the small-parts option targets the closest registered subpart.
export function layerHit(hits, detail = false) {
  for (const { object: mesh } of hits) {
    if (!mesh.isMesh || mesh.material?.userData?.patch) continue
    let o = mesh,
      ok = true,
      keys = [],
      device = ''
    while (o) {
      if (!o.visible) {
        ok = false
        break
      }
      const k = o.userData.layer
      if (k && k !== 'deskShade') keys.push(k)
      if (o.userData.key) device = o.userData.key
      o = o.parent
    }
    if (!ok || !keys.length) continue
    if (detail) return keys[0]
    if (keys.includes('ap')) return 'ap'
    if (device) return device
    const k = keys[0]
    if (['surface', 'board', 'legs'].includes(k)) return 'desk'
    if (['keys', 'musicRack', 'pedals'].includes(k)) return 'piano'
    if (['socketL', 'socketR'].includes(k) && keys.includes('socketExample')) return 'socketExample'
    return k
  }
}
export const itemName = (r, k) =>
  k.startsWith('new') ? label(r.o[k]) + ' · ' + String(k.slice(3)).padStart(2, '0') : label(r.o[k])
export function bookLayers(g) {
  const rows = []
  for (const [k, n] of [
    ['下层左叠书', 4],
    ['下层中叠书', 2],
    ['下层中排书', Math.max(2, Math.floor(g.w / 27))],
    ['下层右排书', 3],
    ['下层右叠书', 4],
    ['中层左排书', 7],
    ['中层右叠书', 3],
    ['上层排书', 5],
  ]) {
    for (let i = 1; i <= n; i++) rows.push(['book:' + k + i, k + ' ' + i, 2])
  }
  return rows
}

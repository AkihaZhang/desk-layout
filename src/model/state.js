export const dimensions = {
  psEdition: 'digital',
  w: 150,
  d: 50,
  h: 76.5,
  u: 59.7,
  s: 50,
  boardT: 1.8,
  drawerH: 15,
  m: 61.43,
  displayH: 45.09,
  displayD: 5.72,
  footW: 20.5,
  footD: 20.5,
  totalD: 21.85,
  p: 3,
  seat: 56,
  pass: 132,
  plug: 81,
  thick: 2,
  setback: 2.1,
  inset: 35.7,
  drop: 8,
  bore: 60,
  clear: 51,
  gap: 6,
  piano: 34.4,
  pianoW: 130,
  pianoH: 75.6,
  plugDia: 0,
}
export const labels = {
  pc: '白色墨屿',
  screen: '显示器',
  ps: 'PS5',
  left: '左音箱',
  right: '右音箱',
  bar: '条形音箱',
  keyboard: '键盘',
  mouse: '鼠标',
  strip: '屏后插排',
  hub: 'USB 集线器',
}
export const schemes = {
  A: {
    name: '桌下右侧',
    audio: 'pair',
    tag: '优先试摆',
    about:
      '右抽屉下放低托板，网面朝前。左侧开机键朝座位，屏幕两边各留一只音箱。线束从右立板靠后侧孔进入琴桌缝，沿桌边绕到屏后。',
  },
  B: {
    name: '桌面右端',
    audio: 'pair',
    tag: '免开孔',
    about: '白色墨屿放在原笔记本位置，左右各预留一只音箱。显示器接显卡 DP，PS5 接 HDMI，桌下留空。',
  },
  C: {
    name: '桌下左侧',
    audio: 'pair',
    tag: '让开右脚',
    about: '机箱保持直立，转 90°，让玻璃和开机键朝向你，网面朝右。座位略右移，给左侧插头和排风留空。',
  },
}
export const round = n => Math.round(n * 10) / 10
export const clamp = (n, l, h) => Math.min(Math.max(n, l), Math.max(l, h))
export const copy = x => JSON.parse(JSON.stringify(x))
// Device dimensions are in model order (X width, Y height, Z depth).
// The monitor is generated parametrically, all other devices use a local scale.
export function size(k, g) {
  const override = g.deviceSizes?.[k]
  return k !== 'screen' &&
    Array.isArray(override) &&
    override.length === 3 &&
    override.every(v => Number.isFinite(v) && v > 0 && v < 300)
    ? override
    : nativeSize(k, g)
}
export function deviceScale(k, g) {
  const actual = size(k, g),
    basis = nativeSize(k, g)
  return actual.map((v, j) => v / basis[j])
}
export function nativeSize(k, g) {
  return {
    pc: [22, 40.8, 37],
    screen: [g.m, g.displayH || 45.09, Math.max(g.totalD || 21.85, g.footD || 20.5)],
    ps: [g.psEdition === 'disc' ? 9.6 : 8, 36.6, 21.6],
    left: [10, 16.8, 14.7],
    right: [10, 16.8, 14.7],
    bar: [29.3, 4.5, 5.3],
    keyboard: [36, 2.8, 13.5],
    mouse: [6.5, 3.8, 11.6],
    strip: [35, 3.2, 5.8],
    hub: [10, 1.7, 3.8],
  }[k]
}
export function limit(p, dim, key, pad = true) {
  const [body, h, d] = size(key, dim),
    w = key === 'ps' ? Math.max(body, 14.6 * deviceScale('ps', dim)[0]) : body,
    under = key === 'pc' && !p.top,
    wide = p.rot % 2 ? d : w,
    deep = p.rot % 2 ? w : d
  const dx = under && pad && dim.p > 0 ? (p.rot % 2 ? 1.5 : 2) : 0,
    dz = under && pad && dim.p > 0 ? (p.rot % 2 ? 2 : 1.5) : 0
  const left = (under ? dim.thick : 2) + dx,
    right = under ? dim.w - dim.thick - dx : dim.w
  p.x = round(clamp(p.x, left + wide / 2, right - wide / 2))
  const front = key === 'screen' ? (dim.footD || 20.5) / 2 : deep / 2
  const room = key === 'ps' ? 4.1 : under ? 2 : 2.4
  p.z = round(clamp(p.z, room + deep - front + dz, dim.d - front - dz))
  return p
}
export function initial(which, g, settings = {}) {
  let a = which === 'A',
    b = which === 'B',
    c = which === 'C',
    audio = settings.audio || schemes[which].audio
  const sound = audio === 'pair',
    ps = settings.ps ?? true,
    hub = settings.hub ?? true
  const w = g.w,
    d = g.d,
    m = g.m,
    sx = ps ? (b ? w * 0.5 : a ? w * 0.55 : w * 0.642) : b ? (w - 25) / 2 : a ? w * 0.47 : w * 0.642
  let center = round(clamp(sx, 3 + m / 2 + (sound ? 12 : 0), w - 2 - m / 2 - (sound ? 12 : 0))),
    y = round(Math.max((g.footD || 20.5) / 2 + 9.65, 21 + (d - 60) * 0.32))
  const add = (x, z, rot = 0, top = true) => ({ x: round(x), z: round(z), top, rot })
  const pc = a
    ? add(w - 16, Math.min(d - 20, 34.5), 0, false)
    : b
      ? add(w - 14, Math.min(d - 19.2, 33), 0, true)
      : add(35.5, Math.min(d - 15, 34), 1, false)
  const poses = {
    pc,
    screen: add(center, y),
    keyboard: add(center - 1, d - (d < 56 ? 7.1 : 11.75)),
    mouse: add(center + 23, d - (d < 56 ? 8.9 : 11.6)),
    strip: add(
      clamp(
        g.plug + 11 < center - 21 || g.plug + 11 > center + 21 ? g.plug + 11 : center + (c ? -24 : 24),
        24,
        w - 24,
      ),
      5.8,
    ),
    hub: add(center + 18, y + 5),
    ps: add(15.2, 27),
    left: add(center - m / 2 - 7.5, y + 1),
    right: add(center + m / 2 + 7.5, y + 1),
    bar: add(center, y + (d < 56 ? (g.footD || 20.5) / 2 + 3.1 : 13.5)),
  }
  for (let [k, p] of Object.entries(poses)) limit(p, g, k)
  return { which, poses, audio, ps, hub, pad: !b }
}
export function initialAll(g) {
  return Object.fromEntries(Object.keys(schemes).map(k => [k, initial(k, g)]))
}
export function visible(s, k) {
  return k === 'ps'
    ? s.ps
    : k === 'hub'
      ? s.hub
      : k === 'bar'
        ? s.audio === 'bar'
        : ['left', 'right'].includes(k)
          ? s.audio === 'pair'
          : true
}
export function base(s, g, k) {
  return k === 'pc' && !s.poses.pc.top ? (s.pad ? g.p : 0) : g.h
}
export function bounds(s, g, k) {
  const p = s.poses[k],
    [w, h, d] = size(k, g),
    side = p.rot % 2,
    dx = (side ? d : w) / 2,
    dz = (side ? w : d) / 2,
    b = base(s, g, k)
  const centerZ = k === 'screen' ? p.z + (g.footD || 20.5) / 2 - dz : p.z
  return {
    x1: p.x - dx,
    x2: p.x + dx,
    z1: centerZ - dz,
    z2: centerZ + dz,
    y1: b,
    y2: b + h,
    w: dx * 2,
    d: dz * 2,
  }
}
export function seatSpace(s, g) {
  const x = s.poses.screen.x,
    l = x - g.seat / 2,
    r = x + g.seat / 2,
    p = s.poses.pc,
    b = bounds(s, g, 'pc')
  const usePad = s.pad && g.p > 0 && !p.top,
    edge = usePad ? (p.rot % 2 ? 1.5 : 2) : 0
  const endLeft = round(b.x1 - edge),
    beginRight = round(b.x2 + edge)
  const ranges = p.top
    ? [[g.thick, g.w - g.thick]]
    : [
        [g.thick, endLeft],
        [beginRight, g.w - g.thick],
      ]
  const spans = ranges.map(([a, b]) => ({
    a,
    b,
    width: round(b - a),
    gap: round(Math.min(l - a, b - r)),
  }))
  return {
    x,
    l,
    r,
    free: spans.reduce((a, b) => (a.width > b.width ? a : b)),
    fit: spans.reduce((a, b) => (a.gap > b.gap ? a : b)),
  }
}
export function upperLimit(g, b) {
  const room = g.roomH || 265
  if (g.noCabinet) return room
  if (g.cabX === undefined) return g.h + g.s
  const a = (g.cabA * Math.PI) / 180,
    x = g.cabX,
    z = g.cabZ
  for (let t of [0, Math.PI / 2, a, a + Math.PI / 2]) {
    let dx = Math.cos(t),
      dz = -Math.sin(t)
    let u = Math.abs(dx * (x - (b.x1 + b.x2) / 2) + dz * (z - (b.z1 + b.z2) / 2))
    if (
      u >=
      (b.w * Math.abs(dx) +
        b.d * Math.abs(dz) +
        g.cabW * Math.abs(Math.cos(t - a)) +
        g.cabD * Math.abs(Math.sin(t - a))) /
        2
    )
      return room
  }
  return g.h + g.s
}
export function info(s, g, route) {
  const p = s.poses.pc,
    q = bounds(s, g, 'pc'),
    top = p.top
  const leftEdge = top ? 2 : g.thick,
    rightEdge = g.w - (top ? 0 : g.thick)
  const clearances = [q.z1 - (top ? 2 : 1.4), q.x1 - leftEdge, g.d - q.z2, rightEdge - q.x2]
  let back = round(clearances[p.rot]),
    topSpace = round((top ? upperLimit(g, q) : g.deskLook === 'simple' ? g.h - g.boardT : g.u) - q.y2),
    seat = seatSpace(s, g),
    legs = seat.free.width,
    side = round(clearances[(p.rot + 1) % 4])
  const warnings = [],
    conflicts = new Set(),
    keys = Object.keys(s.poses).filter(k => visible(s, k))
  const hit = (a, b) =>
    Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 0.15 &&
    Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1) > 0.15 &&
    Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 0.15
  const compare = (one, two) => {
    let a = bounds(s, g, one),
      b = bounds(s, g, two)
    if (one === 'screen' || two === 'screen') {
      const k = one === 'screen' ? one : two,
        o = one === 'screen' ? b : a,
        f = one === 'screen' ? a : b,
        m = s.poses.screen
      const fw = (g.footW || 20.5) / 2,
        fd = (g.footD || 20.5) / 2,
        thick = g.displayD || 5.72,
        back = fd - (g.totalD || 21.85)
      return (
        hit(
          {
            ...f,
            z1: m.z + 1.15 - thick,
            z2: m.z + 1.15,
            y1: g.h + (g.displayH || 45.09) - (35.88 * g.m) / 61.43,
          },
          o,
        ) ||
        hit({ ...f, x1: m.x - fw, x2: m.x + fw, z1: m.z - fd, z2: m.z + fd, y2: g.h + 1.12 }, o) ||
        hit({ ...f, x1: m.x - 2.85, x2: m.x + 2.85, z1: m.z + back, z2: m.z - 4.24, y1: g.h + 1.31 }, o)
      )
    }
    return hit(a, b)
  }
  for (let i = 0; i < keys.length; i++)
    for (let j = 0; j < i; j++) {
      let k = keys[i],
        l = keys[j]
      if (compare(k, l)) {
        warnings.push(labels[l] + '与' + labels[k] + '的位置重叠')
        conflicts.add(l)
        conflicts.add(k)
      }
    }
  for (let k of keys) {
    let r = bounds(s, g, k)
    if (k !== 'pc' && r.y2 > upperLimit(g, r)) warnings.push(labels[k] + '高于吊柜底部')
    if (r.x1 < -0.1 || r.z1 < -0.1 || r.x2 > g.w + 0.1 || r.z2 > g.d + 0.1)
      warnings.push(labels[k] + '超过桌边')
    if (k === 'pc' || !top) continue
    let dx = Math.min(r.x2, q.x2) - Math.max(r.x1, q.x1),
      dz = Math.min(r.z2, q.z2) - Math.max(r.z1, q.z1)
    if (dx > 0 && p.rot === 0 && r.z2 <= q.z1) back = Math.min(back, round(q.z1 - r.z2))
    if (dz > 0 && p.rot === 1 && r.x2 <= q.x1) back = Math.min(back, round(q.x1 - r.x2))
    if (dx > 0 && p.rot === 2 && r.z1 >= q.z2) back = Math.min(back, round(r.z1 - q.z2))
    if (dz > 0 && p.rot === 3 && r.x1 >= q.x2) back = Math.min(back, round(r.x1 - q.x2))
  }
  if (
    s.pad &&
    !top &&
    g.p > 0 &&
    (q.x1 < g.thick + (p.rot % 2 ? 1.49 : 1.99) ||
      q.x2 > g.w - g.thick - (p.rot % 2 ? 1.49 : 1.99) ||
      q.z1 < (p.rot % 2 ? 3.99 : 3.49) ||
      q.z2 > g.d - (p.rot % 2 ? 1.99 : 1.49))
  )
    warnings.push('托板超出边界，请向内挪')
  if (!top && route === 'rear') {
    const r = bounds(s, g, 'strip')
    if (r.x1 < g.pass + 3.3 && r.x2 > g.pass - 3.3 && r.z1 < 8.2)
      warnings.push('屏后插排挡住过线位，请前移或错开')
    if (q.x1 < g.pass + 3.3 && q.x2 > g.pass - 3.3 && q.z1 < 8.2 && topSpace < 8)
      warnings.push('机箱离下线位太近，请实测插头弯折空间')
  }
  if (topSpace < 0) warnings.push('机箱放不下，净高差 ' + round(-topSpace) + ' cm')
  else if (topSpace < 10) warnings.push('机箱顶部余量低于建议的 10 cm')
  if (back < 10) warnings.push('机箱后方不足 10 cm，请给插头和排风留空间')
  if (side < 4) warnings.push('左侧开机键和 USB 较难触及')
  if (
    (p.rot === 2 && q.z1 < 12) ||
    (p.rot === 1 && rightEdge - q.x2 < 10) ||
    (p.rot === 3 && q.x1 - leftEdge < 10)
  )
    warnings.push('机箱网面前空间偏小')
  if (seat.fit.gap < 0)
    warnings.push('正对屏幕时，预留腿位超出可用区 ' + round(-seat.fit.gap) + ' cm。请调整屏幕或机箱')
  else if (!top && legs < 68) warnings.push('腿部连续空位偏窄，请坐下试试')
  if (!top && route === 'bore') warnings.push(...boreCheck(s, g).warnings)
  if (!top && route === 'none') warnings.push('没有下线通道，优先考虑方案 B')
  if (!top && route === 'side' && !g.noPiano && g.gap < 2.3)
    warnings.push('右侧板外侧空间很窄，绕边线束可能碰到琴身')
  if (!top && route === 'side' && p.x < g.w / 2) warnings.push('绕右侧再到左端较远，优先试 B 或后孔')
  if (s.ps) {
    const b = bounds(s, g, 'ps')
    let v = Math.min(b.x1, g.w - b.x2, b.z1 - 2, upperLimit(g, b) - b.y2)
    for (const k of keys) {
      if (k === 'ps') continue
      let r = bounds(s, g, k)
      if (r.y2 <= g.h || r.z2 < b.z1 || r.z1 > b.z2) continue
      v = Math.min(v, Math.max(r.x1 - b.x2, b.x1 - r.x2))
    }
    if (v < 9.95) warnings.push('PS5 周围不足 10 cm，请留出通风间隔')
  }
  return { back, topSpace, legs, side, seat, conflicts, warnings }
}
export const COLORS = {
  power: '#d86620',
  display: '#1168cf',
  sound: '#03875e',
  usb: '#9856c6',
  net: '#0d8992',
}
export const netNames = { power: '供电', display: '显示', sound: '音箱', usb: '键鼠', net: '网线' }

export function boreGeometry(g) {
  const front = round(g.d - g.setback),
    rear = 0.2,
    r = g.bore / 20,
    inner = g.clear / 20,
    outer = r + 0.4
  const z = round(front - g.inset),
    y = round(g.u - g.drop)
  const pianoMargin = round(z - outer - g.piano),
    railMargin = round(g.drop - outer)
  const needed = 5,
    room = round(g.gap - needed)
  const frontMargin = round(g.inset - outer),
    rearMargin = round(z - rear - outer)
  const nearPiano = !g.noPiano && pianoMargin < 0 && y - outer < 64.2 * ((g.pianoH || 75.6) / 75.6)
  const maxInset = round(front - rear - outer - 0.4)
  return {
    front,
    rear,
    z,
    y,
    r,
    inner,
    outer,
    pianoMargin,
    railMargin,
    room,
    needed,
    nearPiano,
    maxInset,
    frontMargin,
    rearMargin,
  }
}
export function candidateInset(g, kind) {
  const { front, rear, outer, maxInset } = boreGeometry(g)
  const target = kind === 'deep' ? rear + 12 : Math.max(g.piano + outer + 3.5, front - 15)
  return round(clamp(front - target, outer + 2, maxInset))
}
export function normalizeBore(g) {
  g.thick = clamp(g.thick, 1, 4)
  g.setback = clamp(g.setback, 0.5, 8)
  g.clear = round(clamp(g.clear, 31, g.bore - 2))
  const { outer, maxInset } = boreGeometry(g)
  g.inset = round(clamp(g.inset, outer + 0.4, maxInset))
  g.drop = round(clamp(g.drop, 0.5, g.u - outer - 1))
}
export function boreCheck(s, g) {
  const p = boreGeometry(g),
    warnings = [],
    q = bounds(s, g, 'pc'),
    under = !s.poses.pc.top
  const hitsCase = under && q.x2 > g.w - g.thick - 7 && q.z2 > p.z - p.outer && q.z1 < p.z + p.outer
  const topGap = hitsCase ? round(p.y - p.outer - q.y2) : null
  if (p.nearPiano && p.room < 0)
    warnings.push('侧孔对着琴身，转弯空间按模型还差 ' + round(-p.room) + ' cm。可试「错开琴身」')
  if (p.railMargin < 0) warnings.push('护圈进入抽屉高度，请把孔心下移')
  else if (p.railMargin < 2) warnings.push('护圈接近抽屉下沿，核对滑轨和紧固件')
  if (Math.min(p.frontMargin, p.rearMargin) < 3) warnings.push('靠板边过近，请复核板材、受力和连接件')
  if (hitsCase && topGap < 0) warnings.push('侧孔与机箱侧面相对，线束可能被机箱压住')
  else if (hitsCase && topGap < 1) warnings.push('护圈距机顶不足 1 cm，请检查线缆转弯')
  if (under && q.x2 > g.w - g.thick - 6 && q.y2 + 1.7 > p.y && q.z1 < p.z)
    warnings.push('线束过低，可能碰到机箱顶面')
  if (g.plugDia && g.plugDia >= g.clear) warnings.push('最大插头未留穿过余量，请复核实际净口')
  if (g.clear < 36 && !s.hub) warnings.push('较多线缆共用小孔，需逐根试穿')
  for (const k of Object.keys(s.poses)) {
    if (k === 'pc' || !visible(s, k)) continue
    const ob = bounds(s, g, k)
    if (ob.x2 > g.w - 3.6 && ob.z1 < p.z + 1.9 && ob.z2 > 4)
      warnings.push(labels[k] + '靠近右桌边的走线位置')
  }
  return { ...p, topGap, warnings }
}

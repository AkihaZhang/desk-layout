import { mounting, keepOffPanel, facing } from './mount.js'
import { round, clamp, bounds, visible } from './state.js'

export const variants = {
  desk: ['三抽书桌', 150, 50, 76.5, 'table'],
  simple: ['开放书桌', 150, 50, 76.5, 'table'],
  oak: ['胡桃木书桌', 150, 50, 76.5, 'table'],
  glass: ['玻璃吊柜', 150, 37, 109, 'cab'],
  open: ['开放书柜', 150, 37, 109, 'cab'],
  doors: ['木门吊柜', 150, 37, 109, 'cab'],
  covered: ['电钢琴 · 琴罩', 130, 34.4, 75.6, 'piano'],
  black: ['黑色电钢琴', 130, 34.4, 75.6, 'piano'],
  white: ['白色电钢琴', 130, 34.4, 75.6, 'piano'],
  red: ['红色方凳', 36, 36, 45, 'seat'],
  low: ['深木小凳', 27, 28, 27, 'seat'],
  ergo: ['人体工学椅', 68, 68, 117, 'seat'],
  mist: ['浅灰网椅', 66, 66, 110, 'seat'],
  bench: ['琴凳', 55, 33, 47, 'seat'],
  stool: ['圆凳', 36, 36, 45, 'seat'],
  shelf: ['小边几', 40, 35, 58, 'floor'],
  cart: ['抽屉柜', 42, 45, 64, 'floor'],
  rack: ['立式书架', 74, 30, 150, 'floor'],
  pot: ['绿植', 35, 35, 88, 'floor'],
  floorLamp: ['落地灯', 34, 34, 166, 'floor'],
  carpet: ['地毯', 130, 85, 1, 'floor'],
  custom: ['自定义柜体', 60, 40, 78, 'floor'],
  antenna: ['小米 AX3000T', 22.5, 17.2, 20.88, 'ap'],
  disk: ['吸顶 AP', 19, 19, 4.5, 'ap'],
  pod: ['立式 AP', 12, 12, 18, 'ap'],
  rings: ['三环吊灯', 66, 42, 44, 'lamp'],
  flat: ['圆形吸顶灯', 48, 48, 8, 'lamp'],
  plant: ['小盆栽', 13, 13, 23, 'small'],
  book: ['书本', 18, 25, 7, 'small'],
  cup: ['水杯', 9, 9, 13, 'small'],
  headphones: ['头戴耳机', 19, 17, 8, 'small'],
  chargeDock: ['DS5 手柄充电座', 5.2, 15.9, 6.2, 'small'],
  cdPlayer: ['桌面小型 CD 机', 22, 16, 7.5, 'small'],
  wallStrip: ['挂墙式固定插排', 32, 5.4, 6.4, 'wallGear'],
  deskRack: ['桌面小型收纳架', 30, 16, 22, 'small'],
  chargeStation: ['桌面充电站', 22, 13, 8.5, 'small'],
  controller: ['DS5 手柄', 16, 10.6, 6.6, 'small'],
  ledge: ['壁挂置物板', 42, 22, 10, 'cab'],
}
export const names = {
  desk: '书桌',
  cab: '吊柜',
  piano: '电钢琴',
  seat: '电脑椅',
  low: '小凳',
  stand: 'AP 支架',
  ap: '无线 AP',
  lamp: '顶灯',
}
export const rad = a => (a * Math.PI) / 180
export const angle = a => ((a % 360) + 360) % 360
export const unit = a => [Math.cos(rad(a)), Math.sin(rad(a))]
export const label = o => o.title || variants[o.kind][0]
export const type = o => variants[o.kind][4]
export const chair = o => ['ergo', 'mist'].includes(o.kind)
export const seats = ['red', 'low', 'ergo', 'mist', 'bench', 'stool']
export const cases = ['shelf', 'cart', 'rack', 'pot', 'floorLamp', 'carpet', 'custom']
export const supports = [
  'red',
  'low',
  'bench',
  'stool',
  'cart',
  'rack',
  'shelf',
  'custom',
  'ledge',
  'desk',
  'simple',
  'oak',
]
export const fixedItems = ['desk', 'cab', 'piano', 'seat', 'stand', 'ap', 'low', 'lamp']
export const wallNames = { north: '书桌墙', south: '对面墙', west: '入口墙', east: '阳台侧' }
export const idNames = (r, k) =>
  k === 'seat'
    ? '座椅'
    : k === 'low'
      ? '原小凳位'
      : k === 'stand'
        ? '原 AP 凳'
        : k === 'ap'
          ? 'AP'
          : k === 'lamp'
            ? '顶灯'
            : k === 'desk'
              ? '书桌'
              : k === 'piano'
                ? '电钢琴'
                : k === 'cab'
                  ? '吊柜'
                  : label(r.o[k])
export function optionsFor(k, t) {
  if (k === 'desk') return ['desk', 'simple', 'oak']
  if (k === 'cab') return ['glass', 'open', 'doors']
  if (k === 'piano') return ['covered', 'black', 'white']
  if (k === 'ap') return ['antenna', 'disk', 'pod']
  if (k === 'lamp') return ['rings', 'flat']
  if (t === 'wallGear') return ['wallStrip']
  if (t === 'small')
    return [
      'plant',
      'book',
      'cup',
      'headphones',
      'chargeDock',
      'cdPlayer',
      'deskRack',
      'chargeStation',
      'controller',
    ]
  if (t === 'cab') return ['ledge', 'glass', 'open', 'doors']
  return [...seats, ...cases]
}
export function item(kind, x, z, y = 0, a = 0, opt = {}) {
  const [, w, d, h] = variants[kind]
  return { kind, x, z, y, a, w, d, h, hidden: false, lock: false, ox: 0, oz: 0, parent: '', ...opt }
}
export function initialRoom(g) {
  const r = {
    L: 295,
    D: 230,
    H: 265,
    doorAt: 127,
    doorW: 82,
    doorH: 213,
    hinge: 'far',
    swing: 90,
    glass: 0,
    glassW: 210,
    glassH: 220,
    curtains: 14,
    curtainReach: 8,
    shade: 'oat',
    wood: 'birch',
    floor: 'natural',
    paint: 'ivory',
    dayMode: 'auto',
    lampMode: 'auto',
    time: 'light',
    lightOn: false,
    ceiling: true,
    power: { x: g.plug, h: g.h + 18, wall: 'north' },
    supply: { x: 132, h: 96, wall: 'south' },
    snap: 1,
    align: true,
    collision: false,
    step: 15,
    tieWires: true,
    wire: 'normal',
    boxes: false,
    doorPath: false,
    seatSpace: false,
    margin: 55,
    next: 1,
    arm: 65,
    sit: 46,
    o: {
      desk: item('desk', g.w / 2, g.d / 2, 0, 0, { w: g.w, d: g.d, h: g.h }),
      cab: item('glass', g.w / 2, 18.5, g.h + g.s, 0, { w: g.w, lock: true }),
      piano: item('covered', g.w + g.gap + (g.pianoW || 130) / 2, g.piano / 2, 0, 0, {
        w: g.pianoW || 130,
        d: g.piano,
        h: g.pianoH || 75.6,
      }),
      seat: item('red', 54, 116),
      low: item('low', 107, 86),
      stand: item('red', 194, 208),
      ap: item('antenna', 194, 208, 45, 180, { parent: 'stand' }),
      lamp: item('rings', 148, 114, 221),
    },
  }
  follow(r)
  return r
}
export function localToRoom(o, x, z) {
  const [c, s] = unit(o.a)
  return { x: o.x + x * c + z * s, z: o.z - x * s + z * c }
}
export function roomToLocal(o, x, z) {
  const [c, s] = unit(o.a)
  return { x: (x - o.x) * c - (z - o.z) * s, z: (x - o.x) * s + (z - o.z) * c }
}
export function framed(o) {
  const [c, s] = unit(o.a),
    dx = (Math.abs(o.w * c) + Math.abs(o.d * s)) / 2,
    dz = (Math.abs(o.w * s) + Math.abs(o.d * c)) / 2
  return { dx, dz, left: o.x - dx, right: o.x + dx, back: o.z - dz, front: o.z + dz }
}
export function corners(o) {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, z]) => localToRoom(o, (x * o.w) / 2, (z * o.d) / 2))
}
export function hit(a, b, eps = 0.5) {
  if (a.hidden || b.hidden || a.y + a.h <= b.y + eps || b.y + b.h <= a.y + eps) return false
  for (const r of [a.a, a.a + 90, b.a, b.a + 90]) {
    const [x, z] = unit(r),
      dist = Math.abs((a.x - b.x) * x - (a.z - b.z) * z)
    const h = o =>
      (o.w * Math.abs(Math.cos(rad(o.a - r))) + o.d * Math.abs(Math.sin(rad(o.a - r)))) * 0.5
    if (dist >= h(a) + h(b) - eps) return false
  }
  return true
}
export function edges(r, o) {
  const b = framed(o)
  return [b.left, b.back, r.L - b.right, r.D - b.front].map(round)
}
export function constrain(r, o, byGrid = false, alt = false, precise = false) {
  const position = precise ? v => Math.round(v * 1000) / 1000 : round
  let { dx, dz } = framed(o)
  if (byGrid && !alt) {
    const k = r.snap || 0.1
    o.x = Math.round(o.x / k) * k
    o.z = Math.round(o.z / k) * k
  }
  if (byGrid && r.align && !alt) {
    if (Math.abs(o.x - dx) < 3.5) o.x = dx
    if (Math.abs(o.z - dz) < 3.5) o.z = dz
    if (Math.abs(o.x + dx - r.L) < 3.5) o.x = r.L - dx
    if (Math.abs(o.z + dz - r.D) < 3.5) o.z = r.D - dz
  }
  o.x = position(dx * 2 > r.L ? r.L / 2 : clamp(o.x, dx, r.L - dx))
  o.z = position(dz * 2 > r.D ? r.D / 2 : clamp(o.z, dz, r.D - dz))
  o.y = position(clamp(o.y, 0, Math.max(0, r.H - o.h)))
}
export function detach(r, k) {
  const o = r.o[k]
  o.parent = ''
  o.ox = 0
  o.oz = 0
  o.wall = ''
  if (o.mount) o.mount = 'free'
}
export function releaseChildren(r, k) {
  for (const [n, t] of Object.entries(r.o))
    if (t.parent === k) {
      detach(r, n)
      t.y = 0
    }
}
export function surfaceHeight(o) {
  return o.kind === 'ledge' ? o.y + o.h : o.y + o.h
}
export function follow(r) {
  mounting(r)
  keepOffPanel(r, r.o.desk)
  for (const [k, o] of Object.entries(r.o)) {
    if (k === 'lamp') o.y = round(r.H - o.h)
    const p = r.o[o.parent]
    if (p) {
      const flip = Math.abs(Math.sin(rad(o.a - p.a))),
        c = Math.abs(Math.cos(rad(o.a - p.a)))
      const dx = Math.max(0, (p.w - o.w * c - o.d * flip) / 2),
        dz = Math.max(0, (p.d - o.d * c - o.w * flip) / 2)
      o.ox = round(clamp(o.ox, -dx, dx))
      o.oz = round(clamp(o.oz, -dz, dz))
      const loc = localToRoom(p, o.ox, o.oz)
      o.x = round(loc.x)
      o.z = round(loc.z)
      o.y = round(surfaceHeight(p))
    }
    if (o.mount === 'ceiling') o.y = r.H - o.h
    if (o.wall) {
      const value = ['north', 'south'].includes(o.wall) ? o.x : o.z
      onWall(r, o, o.wall, value)
    }
  }
}
export function onWall(r, o, wall, n) {
  o.a = { north: 0, south: 180, west: 90, east: 270 }[wall]
  const L = ['north', 'south'].includes(wall) ? r.L : r.D,
    v = clamp(n, o.w * 0.5, L - o.w * 0.5)
  Object.assign(
    o,
    wall === 'north'
      ? { x: v, z: o.d / 2 }
      : wall === 'south'
        ? { x: v, z: r.D - o.d / 2 }
        : wall === 'west'
          ? { x: o.d / 2, z: v }
          : { x: r.L - o.d / 2, z: v },
  )
  constrain(r, o)
}
export function mount(r, k, v) {
  const o = r.o[k],
    p = r.o[v]
  detach(r, k)
  if (p) {
    o.parent = v
    o.a = angle(p.a + (k === 'ap' && v !== 'desk' && p.kind !== 'ledge' ? 180 : 0))
    if (v === 'desk') {
      o.ox = round(p.w / 2 - o.w / 2 - 5)
      o.oz = round(-p.d / 2 + o.d / 2 + 8)
    }
  } else if (v === 'free') {
    o.mount = 'free'
  } else if (v === 'floor') {
    o.y = 0
    o.mount = 'floor'
  } else if (v === 'ceiling') {
    o.mount = 'ceiling'
    o.y = r.H - o.h
  } else if (wallNames[v]) {
    o.wall = v
    o.mount = 'wall'
    o.y = clamp(o.y < 70 ? 140 : o.y, 0, r.H - o.h)
    onWall(r, o, v, ['north', 'south'].includes(v) ? o.x : o.z)
  }
  constrain(r, o)
  follow(r)
}
export function replaceItem(r, k, kind) {
  const o = r.o[k],
    v = variants[kind]
  if (!v || !optionsFor(k, type(o)).includes(kind)) return
  if (!supports.includes(kind)) releaseChildren(r, k)
  const old = framed(o)
  o.kind = kind
  if (!['desk', 'piano', 'cab'].includes(k)) {
    o.w = v[1]
    o.d = v[2]
    o.h = v[3]
  }
  if (k === 'piano') {
    o.z = old.back + framed(o).dz
    o.x = old.left + framed(o).dx
  }
  if (kind === 'antenna') r.poe = false
  if (kind === 'carpet') o.y = 0
  if (chair(o)) {
    o.sit = o.sit || 46
    o.arm = o.arm || 65
  }
  o.hidden = false
  constrain(r, o)
  follow(r)
}
export function moveItem(r, k, x, z, byGrid = false, alt = false) {
  const o = r.o[k]
  if (!o || o.lock) return
  if (o.parent) {
    const p = r.o[o.parent],
      where = roomToLocal(p, x, z)
    if (Math.abs(where.x) <= p.w / 2 + 3 && Math.abs(where.z) <= p.d / 2 + 3) {
      o.ox = where.x
      o.oz = where.z
      follow(r)
      return
    }
    detach(r, k)
    o.y = 0
    o.mount = 'floor'
  }
  o.x = x
  o.z = z
  constrain(r, o, byGrid, alt)
  if (o.wall) onWall(r, o, o.wall, ['north', 'south'].includes(o.wall) ? x : z)
  follow(r)
}
export function dockIfClose(r, k) {
  const o = r.o[k]
  if (o.lock || o.parent || o.wall || o.mount === 'ceiling' || !['small', 'ap'].includes(type(o))) return
  for (const [id, p] of Object.entries(r.o)) {
    if (id === k || p.hidden || !supports.includes(p.kind)) continue
    const t = roomToLocal(p, o.x, o.z)
    if (Math.abs(t.x) <= p.w / 2 && Math.abs(t.z) <= p.d / 2) {
      o.parent = id
      o.ox = t.x
      o.oz = t.z
      o.mount = ''
      follow(r)
      return
    }
  }
}
export function rotateItem(r, k, a) {
  const o = r.o[k]
  if (o.lock || o.wall) return
  const delta = a - o.a
  o.a = angle(a)
  for (const p of Object.values(r.o)) if (p.parent === k) p.a = angle(p.a + delta)
  constrain(r, o)
  follow(r)
}
export function doorLeaf(r, t = r.swing) {
  const side = r.hinge === 'far' ? 1 : -1,
    coord = r.doorAt + (side === 1 ? r.doorW : 0),
    s = Math.sin(rad(t)),
    c = Math.cos(rad(t))
  return {
    x: s * r.doorW * 0.5,
    z: coord - side * c * r.doorW * 0.5,
    y: 0,
    a: -side * t,
    w: 4,
    d: r.doorW,
    h: r.doorH,
  }
}
export function socketPosition(r, s) {
  return s.wall === 'north'
    ? [s.x, s.h, 0]
    : s.wall === 'south'
      ? [s.x, s.h, r.D]
      : s.wall === 'west'
        ? [0, s.h, s.x]
        : [r.L, s.h, s.x]
}
export function chairTest(r, o) {
  const p = localToRoom(o, 0, r.margin)
  const target = { ...o, x: p.x, z: p.z }
  const wallGap = Math.min(...edges(r, target))
  const barriers = []
  let doorBlock = false
  for (let j = 1; j <= 11; j++) {
    const center = localToRoom(o, 0, (r.margin * j) / 11),
      tmp = { ...o, ...center }
    if (hit(doorLeaf(r), tmp)) doorBlock = true
    for (const [k, a] of Object.entries(r.o))
      if (a !== o && a.kind !== 'carpet' && hit(tmp, a) && !barriers.includes(k)) barriers.push(k)
  }
  return { target, barriers, wallGap, doorBlock }
}
export function cabinetNear(r) {
  const { cab, desk } = r.o
  return !cab.hidden && hit({ ...desk, h: r.H }, cab, 0.1)
}
export function clearanceToDoor(r, o) {
  const leaf = Array.from({ length: 91 }, (_, a) => doorLeaf(r, a))
  const vec = localToRoom(o, 0, 1)
  const speed = [vec.x - o.x, vec.z - o.z]
  let first = Infinity,
    now = Infinity
  const sim = { ...o }
  for (let d = 0; d <= r.margin; d++) {
    sim.x = o.x + speed[0] * d
    sim.z = o.z + speed[1] * d
    if (first === Infinity && framed(sim).left <= r.doorW + 2 && leaf.some(b => hit(b, sim, 0)))
      first = d
    if (now === Infinity && hit(doorLeaf(r), sim, 0)) now = d
    if (first !== Infinity && now !== Infinity) break
  }
  return { first, now }
}
export function relativePiano(r, g) {
  const { piano, desk } = r.o,
    a = roomToLocal(desk, piano.x, piano.z)
  const b = framed({ ...piano, a: piano.a - desk.a, x: a.x + g.w / 2, z: a.z + g.d / 2 })
  return {
    x: round(b.left - g.w),
    z: round(b.front),
    linked:
      !piano.hidden &&
      b.right > g.w &&
      b.left < g.w + 40 &&
      b.back < g.d &&
      angle(piano.a - desk.a) === 0 &&
      Math.abs(b.back) < 4,
    box: b,
  }
}
export function deskItems(r, g, s) {
  const o = r.o.desk,
    res = []
  for (const id of Object.keys(s.poses)) {
    if (!visible(s, id)) continue
    const f = bounds(s, g, id),
      pt = localToRoom(o, (f.x1 + f.x2 - g.w) / 2, (f.z1 + f.z2 - g.d) / 2)
    res.push({ ...pt, y: f.y1, h: f.y2 - f.y1, w: f.w, d: f.d, a: o.a, id })
  }
  return res
}
// The pelmet and the two fabric layers have distinct heights and footprints.
export function curtainParts(r) {
  const parts = [],
    top = Math.min(r.glassH + 9, r.H - 2),
    w = r.glassW,
    reach = r.curtainReach ?? 8
  for (const sign of [-1, 1]) {
    const start = r.D / 2 + sign * (w / 2 + 4)
    for (let layer of [0, 1]) {
      const depth = layer ? Math.min(2.7, (reach - 6) * 0.37) : 0.49
      const mid = layer ? reach - depth : 5.38,
        run = (w * r.curtains) / 100 + 4 + (layer ? 0 : 5)
      parts.push({
        x: r.L - mid,
        w: depth * 2,
        z: start - (sign * run) / 2,
        d: run,
        a: 0,
        y: 1.05,
        h: top - 2.3,
        start,
        sign,
        layer,
        depth,
        run,
      })
    }
  }
  const cap = Math.max(16.3, reach + 1)
  parts.push({
    x: r.L - cap / 2,
    z: r.D / 2,
    a: 0,
    y: top - 27,
    h: 27.1,
    d: w + 12,
    w: cap,
    header: true,
  })
  return parts
}
export function checkRoom(r, g, s, ui) {
  const notes = [],
    bad = new Set(),
    push = (a, msg, b) => {
      notes.push(msg)
      bad.add(a)
      if (b) bad.add(b)
    }
  const objects = Object.entries(r.o).filter(x => !x[1].hidden)
  const assets = deskItems(r, g, s),
    fabrics = curtainParts(r)
  const shift = ui.drawers && r.o.desk.kind !== 'simple' ? Math.min(28, g.d - 19) : 0
  const desk = r.o.desk
  const extended = {
    ...localToRoom(desk, 0, desk.d / 2 + shift / 2),
    w: desk.w - 0.6,
    h: g.h - g.u,
    y: g.u,
    d: shift,
    a: desk.a,
  }
  for (const [i, [k, o]] of objects.entries()) {
    const name = idNames(r, k)
    if (Math.min(...edges(r, o)) < -0.1 || o.y + o.h > r.H + 0.25) push(k, name + '超出房间')
    if (o.kind === 'carpet') continue
    if (o.parent) {
      const p = r.o[o.parent],
        f = framed({ ...o, a: o.a - p.a })
      if (f.dx > p.w / 2 + 0.1 || f.dz > p.d / 2 + 0.1) push(k, name + '的底面比支撑面大')
    }
    if (o.y < r.doorH && framed(o).left < r.doorW + 3 && framed(o).front > r.doorAt - 3) {
      if (hit(o, doorLeaf(r))) push(k, name + '与门扇重叠')
      else if (Array.from({ length: 19 }, (_, j) => j * 5).some(t => hit(o, doorLeaf(r, t))))
        push(k, '开门时可能碰到' + name)
    }
    if (k !== 'desk' && shift && hit(extended, o)) push(k, '抽屉拉开时碰到' + name, 'desk')
    if (k !== 'desk' && assets.some(p => hit(p, o))) push(k, name + '与电脑设备位置重叠')
    const fabric = fabrics.find(f => hit(o, f, 0.03))
    if (fabric) push(k, name + (fabric.header ? '与帘头重叠' : '进入窗帘范围'))
    if (['cab', 'wallGear'].includes(type(o)) && Math.min(...edges(r, o)) > 1)
      push(k, name + '已离墙，请复核固定位置')
    for (let j = i + 1; j < objects.length; j++) {
      const [k2, b] = objects[j]
      if (b.parent === k || o.parent === k2 || b.kind === 'carpet' || !hit(o, b)) continue
      push(k, name + '与' + idNames(r, k2) + '重叠', k2)
    }
  }
  const seat = r.o.seat
  if (!seat.hidden && chair(seat)) {
    const t = chairTest(r, seat)
    if (t.wallGap < -0.1 || t.barriers.length || t.doorBlock)
      push(
        'seat',
        '电脑椅后退 ' +
          r.margin +
          ' cm 时会碰到' +
          (t.wallGap < -0.1 ? '墙面' : t.doorBlock ? '当前门板' : idNames(r, t.barriers[0])),
      )
    const delta = roomToLocal(desk, seat.x, seat.z)
    if (
      Math.abs(delta.x) < desk.w * 0.5 &&
      delta.z < desk.d / 2 + 65 &&
      seat.arm > g.u &&
      desk.kind !== 'simple'
    )
      notes.push('扶手高于抽屉底 ' + round(seat.arm - g.u) + ' cm，收椅前请核对')
  }
  for (const [key, point] of [
    ['power', r.power],
    ['supply', r.supply],
  ]) {
    const name = key === 'power' ? '电源点' : 'AP 接线点'
    if (
      point.wall === 'west' &&
      point.x > r.doorAt - 9 &&
      point.x < r.doorAt + r.doorW + 9 &&
      point.h <= r.doorH + 5
    )
      notes.push(name + '落在房门洞口内')
    if (
      point.wall === 'east' &&
      Math.abs(point.x - r.D / 2) < r.glassW / 2 + 8 &&
      point.h <= r.glassH + 5
    )
      notes.push(name + '落在阳台推拉门上')
  }
  const p = relativePiano(r, g)
  if (!s.poses.pc.top && ui.route === 'bore' && !p.linked && !r.o.piano.hidden) {
    const spot = localToRoom(desk, g.w / 2 + 2.5, g.d / 2 - g.setback - g.inset)
    if (hit({ ...spot, y: g.u - g.drop, h: g.h - g.u + g.drop, w: 5, d: 4.3, a: desk.a }, r.o.piano))
      push('piano', '钢琴挡住侧孔外侧线夹')
  }
  return { bad, notes: [...new Set(notes)] }
}
export function normalizeRoom(r) {
  r.doorW = clamp(r.doorW, 48, r.D - 9)
  r.doorAt = clamp(r.doorAt, 4, r.D - r.doorW - 4)
  r.doorH = clamp(r.doorH, 165, r.H - 7)
  r.curtainReach = clamp(r.curtainReach ?? 8, 7, 25)
  r.glassW = clamp(r.glassW, 72, r.D - 8)
  r.glassH = clamp(r.glassH, 120, r.H - 8)
  for (let v of [r.power, r.supply]) {
    v.x = clamp(v.x, 9, (['north', 'south'].includes(v.wall) ? r.L : r.D) - 9)
    v.h = clamp(v.h, 6, r.H - 6)
  }
  follow(r)
}
// Upgrade only the untouched legacy AP. Custom dimensions and alternate models stay as saved.
export function upgradeAP(r) {
  const ap = r.o.ap
  if (ap.kind !== 'antenna') return
  if (!ap.calibrated && ap.w === 21 && ap.d === 15 && ap.h === 20) {
    const [, w, d, h] = variants.antenna
    Object.assign(ap, { w, d, h })
    constrain(r, ap)
    follow(r)
  }
  r.poe = false
}
export function syncGeometry(r, g) {
  const { desk, piano, cab } = r.o,
    relative = relativePiano(r, g)
  g.deskLook = desk.kind
  g.pianoLook = piano.kind
  g.cabLook = cab.kind
  g.noPiano = !relative.linked
  g.noCabinet = !cabinetNear(r)
  g.pianoW = piano.w
  g.pianoH = piano.h
  g.pianoD = piano.d
  if (relative.linked) {
    g.gap = round(Math.max(0, relative.x))
    g.piano = round(relative.z)
  }
  g.roomH = r.H
  if (!g.noCabinet) {
    g.s = round(cab.y - g.h)
    g.cabH = cab.h
    g.cabD = cab.d
    g.cabW = cab.w
    const q = roomToLocal(desk, cab.x, cab.z)
    g.cabX = q.x + g.w / 2
    g.cabZ = q.z + g.d / 2
    g.cabA = angle(cab.a - desk.a)
  }
  g.mount = mounting(r)
  let wallPoint = socketPosition(r, r.power),
    point = roomToLocal(desk, wallPoint[0], wallPoint[2]),
    pos = point.x + g.w / 2
  g.remotePlug =
    angle(desk.a) !== facing[r.power.wall] || Math.abs(point.z + g.d / 2) > 4 || pos < 3 || pos > g.w - 3
  g.wallZ = g.remotePlug ? 0 : Math.min(0, round(point.z + g.d / 2))
  if (!g.remotePlug) {
    g.plug = round(clamp(pos, 5, g.w - 5))
    g.plugH = round(r.power.h)
  } else {
    g.plug = round(clamp(g.plug, 5, g.w - 5))
    g.plugH = round(r.power.h)
  }
}
export function applyDeskChange(r, old, g, id) {
  const d = r.o.desk,
    p = r.o.piano,
    c = r.o.cab
  const link = relativePiano(r, old).linked
  if (['w', 'h', 'd'].includes(id)) {
    const ov = localToRoom(d, (g.w - old.w) / 2, (g.d - old.d) / 2)
    Object.assign(d, { w: g.w, d: g.d, h: g.h, ...ov })
    if (id === 'w' && c.w === old.w && cabinetNear(r)) {
      const next = localToRoom(c, (g.w - old.w) / 2, 0)
      Object.assign(c, { ...next, w: g.w })
    }
    if (id === 'h') {
      if (!old.noCabinet) c.y = round(c.y + g.h - old.h)
    }
  }
  if (id === 's' && !old.noCabinet) c.y = round(g.h + g.s)
  if (((id === 'w' || id === 'd') && link) || (['gap', 'piano'].includes(id) && !old.noPiano)) {
    if (id === 'piano') p.d = g.piano
    Object.assign(p, localToRoom(d, g.w / 2 + g.gap + p.w / 2, (g.piano - g.d) / 2))
  }
  if (id === 'plug') {
    const spot = localToRoom(d, g.plug - g.w / 2, -g.d / 2)
    r.power.x = round(['north', 'south'].includes(r.power.wall) ? spot.x : spot.z)
  }
  normalizeRoom(r)
  syncGeometry(r, g)
}
export function arrange(r, g, s, key) {
  const { L, D, H } = r,
    src = initialRoom(g),
    before = r.o
  for (let k of fixedItems) r.o[k] = src.o[k]
  let { desk, cab, piano, seat, low, stand, ap, lamp } = r.o
  Object.assign(desk, { kind: before.desk.kind })
  Object.assign(cab, {
    kind: before.cab.kind,
    w: before.cab.w,
    h: before.cab.h,
    d: before.cab.d,
    x: before.cab.w / 2,
    z: before.cab.d / 2,
    y: before.cab.y,
  })
  Object.assign(piano, {
    w: before.piano.w,
    h: before.piano.h,
    d: before.piano.d,
    x: g.w + g.gap + before.piano.w / 2,
    z: before.piano.d / 2,
  })
  lamp.x = round(L * 0.5)
  lamp.z = round(D * 0.5)
  lamp.y = H - lamp.h
  stand.z = D - 22
  for (let k of Object.keys(r.o)) if (!fixedItems.includes(k)) r.o[k].hidden = true
  if (key !== 'video') {
    const wall = key === 'wall',
      swap = key === 'swap'
    replaceItem(r, 'seat', wall ? 'mist' : 'ergo')
    Object.assign(seat, { x: s.poses.screen.x, z: g.d + 40, arm: Math.max(54, g.u - 2), sit: 45 })
    replaceItem(r, 'low', 'bench')
    if (swap) {
      piano.kind = 'black'
      piano.x = piano.w / 2
      piano.z = piano.d / 2
      desk.x = piano.w + Math.max(g.gap, 3) + desk.w / 2
      seat.x = round(desk.x - desk.w / 2 + s.poses.screen.x)
      Object.assign(low, { x: piano.x, z: piano.d + 35 })
      replaceItem(r, 'stand', 'shelf')
      stand.x = 118
      stand.z = D - 21
    } else if (wall) {
      piano.a = 180
      piano.x = L - piano.w / 2 - 24
      piano.z = D - piano.d / 2 - 1
      piano.kind = 'white'
      stand.hidden = true
      const support = item('ledge', 110, D - 11, 115, 180, { wall: 'south' })
      r.o.apBoard = support
      mount(r, 'ap', 'apBoard')
      ap.oz = 1.5
      follow(r)
      Object.assign(low, { x: piano.x, z: D - piano.d - 36, a: 180 })
    } else {
      piano.kind = 'black'
      Object.assign(low, { x: piano.x, z: piano.d + 34 })
      replaceItem(r, 'stand', 'shelf')
      stand.x = 194
      stand.z = D - 22
    }
  }
  for (let o of Object.values(r.o)) if (!o.parent && !o.hidden) constrain(r, o)
  normalizeRoom(r)
  syncGeometry(r, g)
}
export function centerSeat(r, g, s) {
  const d = r.o.desk,
    c = r.o.seat
  const pos = localToRoom(d, s.poses.screen.x - g.w / 2, g.d / 2 + c.d / 2 + 6)
  c.a = d.a
  c.x = pos.x
  c.z = pos.z
  constrain(r, c)
  follow(r)
}
export function freeSpot(r, k, center) {
  const o = r.o[k]
  const invalid = () =>
    Object.values(r.o).some(t => t !== o && t.kind !== 'carpet' && hit(o, t)) || hit(o, doorLeaf(r))
  const pts = []
  for (let x = o.w / 2; x <= r.L - o.w / 2; x += 10)
    for (let z = o.d / 2; z <= r.D - o.d / 2; z += 10) {
      pts.push({ x, z, dist: (x - center.x) ** 2 + (z - center.z) ** 2 })
    }
  for (let p of pts.sort((a, b) => a.dist - b.dist)) {
    o.x = p.x
    o.z = p.z
    if (!invalid()) return
  }
  Object.assign(o, center)
  constrain(r, o)
}

// Find a front-to-back free location. Respect hidden objects, which keep their
// physical footprint, and allow manual placement when the desk is already full.
export function findDeskPlace(r, g, s, id) {
  const o = r.o[id],
    d = r.o.desk
  const objects = [
    ...deskItems(r, g, s),
    ...Object.entries(r.o)
      .filter(([k, a]) => k !== id && !a.hidden && a !== d)
      .map(([, a]) => a),
  ]
  let trial = { ...o, w: o.w + 1, d: o.d + 1, y: d.h },
    choice
  const dx = o.w / 2,
    dz = o.d / 2
  for (let j = 0; j < d.d - 2 * dz - 2 && !choice; j += 2) {
    for (let i = 0; i < d.w - 2 * dx - 2; i += 2) {
      const x = -d.w * 0.5 + dx + 3 + i,
        z = d.d * 0.5 - dz - 3 - j
      if (x + dx > d.w * 0.5 - 1 || z - dz < -d.d * 0.5 + 2) continue
      Object.assign(trial, localToRoom(d, x, z))
      if (!objects.some(a => hit(a, trial, 0.05))) {
        choice = [x, z]
        break
      }
    }
  }
  if (choice) [o.ox, o.oz] = choice
  return !!choice
}

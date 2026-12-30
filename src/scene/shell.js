import { mounting } from '../model/mount.js'
import { apertures, doubleOutlet } from './outlet.js'
import * as T from 'three'
import {
  group,
  part,
  panel,
  box,
  V,
  surface,
  roundel,
  cyl,
  pack,
  mat,
  make,
  patch,
  seeded,
  canvasTexture,
  PI,
  linen,
  ivory,
  edgeb,
  trim,
  silver,
} from './parts.js'
import { curtainParts, doorLeaf, socketPosition, rad, localToRoom, wallNames } from '../model/space.js'
import { face } from './pieces.js'

const brass = make('#b79b76', { metalness: 0.45, roughness: 0.31 }),
  iron = make('#35393e', { roughness: 0.48, metalness: 0.16 }),
  doormat = surface('d-oak', '#d4ac84', 10),
  doortrim = surface('d-arch', '#be926c', 10)
const palette = {
  natural: ['#d9c5aa', '#e2d1b7', '#dbcab2', '#dcc9b0', '#dfcfb7'],
  light: ['#eee4d4', '#e5dac6', '#eee4d7', '#e8ddcf', '#e9ded0'],
  nut: ['#a68368', '#99795e', '#a98767', '#a88a6d', '#96765a'],
}
const colors = { ivory: '#f2f0e9', sand: '#e7dac7', mist: '#d8dfdf', sage: '#d4d9cd' }
const shade = { oat: '#ddd2bf', cloud: '#f1efea', fog: '#a9b7bd', olive: '#89947e' }
const sky = {}
function backdrop(time) {
  if (sky[time]) return sky[time]
  const dusk = time === 'dusk',
    night = time === 'night'
  const cv = canvasTexture('view-' + time, 1024, 1024, (a, w, h) => {
    const grad = a.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, night ? '#1c2f52' : dusk ? '#a0bfd6' : '#b8dcf5')
    grad.addColorStop(0.55, night ? '#506083' : dusk ? '#ffdfbd' : '#f3faff')
    grad.addColorStop(1, night ? '#23354c' : dusk ? '#f6d5c7' : '#c3d9e7')
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
    const rnd = seeded(13458)
    for (let n = 0; n < 3; n++) {
      for (let x = -20; x < w;) {
        const t = 240 + n * 146 + rnd() * 246,
          ww = 57 + n * 33 + rnd() * 65,
          z = night
            ? n === 0
              ? '#364460'
              : '#202d42'
            : dusk
              ? n === 0
                ? '#d4c4bd'
                : '#b3acb3'
              : n === 0
                ? '#dae6ed'
                : '#c3d2db'
        a.fillStyle = z
        a.fillRect(x, t, ww, h - t)
        a.fillRect(x + ww * 0.21, t - 15, ww * 0.62, 25)
        a.fillStyle = 'rgba(34,60,80,.09)'
        a.fillRect(x, t, ww * 0.21, h - t)
        for (let j = 0; j < 40; j++)
          for (let u = 0; u < 5; u++) {
            a.fillStyle = night && rnd() > 0.67 ? '#ffc982' : night ? '#303951' : 'rgba(83,121,146,.25)'
            a.fillRect(x + ww * (0.25 + u * 0.14), t + 13 + j * (17 + n * 7), ww * 0.085, 10 + n * 4)
          }
        x += ww + 7 + rnd() * 28
      }
    }
    a.fillStyle = night
      ? 'rgba(69,95,136,.17)'
      : dusk
        ? 'rgba(255,235,213,.38)'
        : 'rgba(247,251,250,.52)'
    a.fillRect(0, 0, w, h)
  })
  const m = new T.MeshBasicMaterial({ map: cv, side: T.DoubleSide })
  sky[time] = m
  return m
}
function halfShade(f, x, z, w, d, h, a, axis, start) {
  const p = patch(f, x, z, w, d, h, a)
  const uv = p.geometry.attributes.uv,
    position = p.geometry.attributes.position
  for (let i = 0; i < 4; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    if (axis === 'x') {
      position.setX(i, ((u - (start ? 0 : 1)) * w) / 2)
      uv.setXY(i, u * 0.5 + (start ? 0.5 : 0), 0.27 + v * 0.46)
    } else {
      position.setY(i, ((v - (start ? 1 : 0)) * d) / 2)
      uv.setXY(i, 0.27 + u * 0.46, v * 0.5 + (start ? 0 : 0.5))
    }
  }
}
function floorboards(r, f) {
  const { L, D } = r,
    mats = palette[r.floor].map((c, i) => surface('oak-' + i, c, 6)),
    rng = seeded(568)
  box(f, '#aa9178', L / 2, -3.16, D / 2, L + 0.08, 5.3, D + 0.08)
  const n = Math.max(5, Math.round(D / 16)),
    pitch = D / n
  for (let j = 0; j < n; j++) {
    let x = 0
    while (x < L - 0.04) {
      let w = Math.min(L - x, x === 0 ? [106, 40, 76, 22, 56][j % 5] : 92 + rng() * 22)
      if (L - x - w < 13) w = L - x
      box(
        f,
        mats[Math.floor(rng() * 5)],
        x + w / 2,
        -0.271,
        (j + 0.5) * pitch,
        Math.max(0.05, w - 0.066),
        0.54,
        pitch - 0.071,
        0.045,
      )
      x += w
    }
  }
  pack(f)
  const ao = group(f, '墙脚柔影')
  for (let t of [0, L]) halfShade(ao, t, D * 0.5, 50, D, 0.016, 0.26, 'x', t === 0)
  for (let z of [0, D]) halfShade(ao, L * 0.5, z, L, 40, 0.018, 0.24, 'z', z === 0)
}
// The jamb and lintel replace the inside of the opening. Never draw wall faces behind them.
const jambWidth = r => Math.min(4.64, r.doorAt, r.D - r.doorAt - r.doorW)
const lintelHeight = 4.86
function entry(r, west, leaf, frame) {
  const a = r.doorAt,
    b = r.doorAt + r.doorW,
    h = r.doorH,
    w = r.doorW,
    side = r.hinge === 'far' ? 1 : -1
  const trim = jambWidth(r)
  for (let z of [a - trim / 2, b + trim / 2]) {
    box(frame, doortrim, -2.08, h / 2, z, 10.16, h, trim, 0.12)
    box(frame, doormat, 3.09, h / 2, z, 0.5, h, trim - 0.7, 0.19)
  }
  box(frame, doortrim, -2, h + lintelHeight / 2, (a + b) * 0.5, 10.16, lintelHeight, w + 2 * trim, 0.12)
  box(
    frame,
    doormat,
    3.09,
    h + lintelHeight / 2,
    (a + b) * 0.5,
    0.5,
    lintelHeight - 0.7,
    w + 2 * trim - 0.7,
    0.18,
  )
  box(frame, '#55473b', -1.66, 0.22, (a + b) * 0.5, 9.2, 0.44, w - 0.04, 0.08)
  pack(frame)
  const switches = group(west, '入口开关')
  switches.userData.layer = 'switches'
  const switchZ = a >= 28 ? a - 19 : Math.min(r.D - 15, b + 19)
  for (let j of [-1, 1]) {
    box(switches, '#bdaf9f', 0.86, 122, switchZ + j * 4.5, 1.69, 8.8, 8.83, 0.2)
    for (let k of [-1, 1])
      box(switches, '#e3d9cb', 1.78, 122, switchZ + j * 4.5 + k * 1.91, 0.59, 6.87, 3.66, 0.21)
  }

  pack(switches)
  pack(west)
  box(leaf, doormat, 0, (h + 0.71) / 2, 0, 3.96, h - 1.25, w - 1, 0.39)
  for (let i of [-1, 1]) {
    box(leaf, '#d7b18b', i * 1.994, h / 2, 0, 0.105, h - 3, w - 2)
    for (let j of [-1, 1]) box(leaf, '#ab825e', i * 2.05, h * 0.5, j * (w / 2 - 5), 0.067, h - 12, 0.28)
    for (let y of [89, 99]) {
      cyl(leaf, iron, 2.28 * i, y, side * (-w / 2 + 9), 3.39, 1.27, 'x')
      cyl(leaf, brass, 3 * i, y, side * (-w / 2 + 9), 2.4, 0.68, 'x')
    }
    cyl(leaf, iron, 5 * i, 99, side * (-w / 2 + 9), 1.19, 5, 'x')
    box(leaf, iron, 7.48 * i, 99, side * (-w / 2 + 14.9), 2.15, 2.13, 13.5, 0.94, 2)
  }
  for (let j of [23, h / 2, h - 23]) cyl(leaf, brass, -1.13 * side, j, side * (w / 2 - 0.74), 0.85, 9.3)
  pack(leaf)
  const pos = doorLeaf(r)
  leaf.position.set(pos.x, 0, pos.z)
  leaf.rotation.y = rad(pos.a)
}
const textile = {},
  glass = make('#bbdeed', {
    transparent: true,
    opacity: 0.127,
    roughness: 0.17,
    depthWrite: false,
    side: T.DoubleSide,
  })
function balcony(r, g) {
  const { L, D, H, glassW: w, glassH: h, curtains: c } = r,
    z0 = D * 0.5
  const view = group(g, '窗外与护栏')
  view.userData.layer = 'sky'
  const backdropPanel = panel(view, backdrop(r.time), L + 6.78, h * 0.5, z0, w + 0.1, h, '-x')
  backdropPanel.name = '窗外远景'
  backdropPanel.receiveShadow = false
  const rail = group(view, '阳台护栏')
  rail.userData.layer = 'balconyGuard'
  for (let y of [9, 14, 88, 96])
    box(rail, '#79898e', L + 5.96, y, z0, 1.98, y === 96 ? 3 : 1.24, w - 0.62, 0.49)
  for (let i = -3; i <= 3; i++)
    box(rail, '#a2afb1', L + 5.76, 51, z0 + (i * w) / 7, 1.42, 91, 1.37, 0.38)

  pack(rail)
  pack(view)
  const glazing = group(g, '玻璃推拉门')
  glazing.userData.layer = 'glassDoor'
  for (let y of [1.84, h - 1.84]) box(glazing, iron, L + 0.15, y, z0, 9.42, 3.69, w + 0.65, 0.09)
  for (let sign of [-1, 1])
    box(glazing, iron, L + 0.18, h * 0.5, z0 + sign * (w / 2 - 1.58), 8.68, h, 3.12, 0.15)
  for (let j of [-1, 1]) {
    const panel = group(glazing, j < 0 ? '琴侧推拉门扇' : '对墙侧推拉门扇')
    panel.userData.layer = j < 0 ? 'glassLeft' : 'glassRight'
    const ww = w / 2 - 3.43,
      z = z0 + j * (w / 4 - 1.28) - (j === 1 ? 1 : 0) * r.glass * 0.00472 * w,
      x = L + j * 1.8
    for (let y of [5, h - 5]) box(panel, iron, x, y, z, 2.42, 3.01, ww + 0.44, 0.13)
    for (let u of [-1, 1]) box(panel, iron, x, h * 0.5, z + u * (ww / 2 - 1.49), 2.75, h - 6, 3.72, 0.13)
    box(panel, glass, x, h * 0.5, z, 0.46, h - 10, ww - 1)
    box(panel, iron, x - 1.52, 102, z - j * (ww / 2 - 1.51), 1.24, 17.9, 2.04, 0.49)
    box(panel, '#8c9091', x - 2.66, 102, z - j * (ww / 2 - 1.51), 1.17, 14, 0.94, 0.37)
    pack(panel)
  }

  pack(glazing)
  const fabrics = group(g, '窗帘')
  fabrics.userData.layer = 'curtain'
  const top = Math.min(h + 9, H - 2)
  box(fabrics, linen, L - 7.8, top - 1.58, z0, 12.2, 3.14, w + 12, 0.42).userData.layer = 'rail'
  const fabric =
    textile[r.shade] ||
    (textile[r.shade] = make(shade[r.shade], { roughness: 0.94, side: T.DoubleSide }))
  for (const { sign: s, run, layer, start, x: mid, depth, header } of curtainParts(r)) {
    if (header) continue
    const mat =
      layer === 0
        ? make('#fffaf0', { transparent: true, opacity: 0.81, side: T.DoubleSide, roughness: 0.9 })
        : fabric
    if (layer === 0) mat.userData.dynamic = true
    const path = (u, v) => {
      const phase = u * PI * 2 * (layer ? 9 : 11) + v * 1.07 + Math.cos(v * 4 + u * 8) * 0.27
      const wave = Math.cos(phase) * 2.3 + Math.sin(phase * 2.07) * 0.4
      return [
        mid + ((wave * depth) / 2.7) * (1 - 0.25 * v),
        1.05 + (0.5 + 0.34 * Math.sin(phase * 2.7)) * (1 - v) + v * (top - 2.3),
        start - s * u * run * (1 - 0.04 * v - 0.01 * (1 - Math.cos(u * 21))),
      ]
    }
    const leaf = group(fabrics, (s < 0 ? '琴侧' : '对墙侧') + (layer ? '布帘' : '纱帘'))
    leaf.userData.layer = (layer ? 'outer' : 'sheer') + (s < 0 ? 'West' : 'East')
    face(leaf, mat, 116, 12, path)
  }
  const header = group(fabrics, '帘头')
  header.userData.layer = 'pelmet'
  const curve = u => top - 27 + 5.4 * (1 - Math.pow(Math.abs(Math.sin(PI * 8 * u)), 0.84))
  const xU = u => L - Math.max(15.68, (r.curtainReach ?? 8) + 0.4) + 0.15 * Math.sin(u * 220),
    zU = u => z0 + (u - 0.5) * (w + 10)
  face(header, fabric, 208, 4, (u, v) => [xU(u), curve(u) + (top + 0.2 - curve(u)) * v, zU(u)])
  face(header, mat('#b5a796'), 208, 2, (u, v) => [xU(u) - 0.09, curve(u) + v * 0.64, zU(u)])
  box(header, fabric, L - 13.98, top - 0.72, z0, 4.64, 1.96, w + 10.2, 0.29)

  pack(header)
  pack(fabrics)
  pack(g)
}
export function sockets(r, parent) {
  const sockets = group(parent, '墙上接线点')
  for (let [name, s] of [
    ['电源', r.power],
    ['AP 接线', r.supply],
  ]) {
    const where = socketPosition(r, s),
      g = group(sockets, name, ...where)
    g.rotation.y = rad({ north: 0, south: 180, east: 270, west: 90 }[s.wall])
    const small = name !== '电源'
    if (!small) {
      doubleOutlet(g, mounting(r))
      continue
    }
    g.userData.layer = 'apOutlet'
    box(g, small ? '#c3ab89' : ivory, 0, 0, 0.78, 16.94, 8.61, 1.42, 0.35, 2)
    for (let t of [-1, 1]) {
      const x = 4.14 * t
      box(g, small ? '#dbccb7' : '#ededeb', x, 0, 1.54, 7.59, 7.45, 0.49, 0.2)
      if (small && t > 0) {
        box(g, '#474847', x, 0, 1.86, 2.02, 1.78, 0.2)
        box(g, '#d9e0e3', x, 0, 2.81, 1.62, 1.39, 2, 0.22)
        continue
      }
      apertures(g, 'AP 供电面板', x, 1.8)
    }
    box(g, '#f3f3ec', 4.06 * (small ? -1 : 1), -0.73, 3.33, 4.54, 4.53, 3.37, 0.52, 2)
    pack(g)
  }
  return sockets
}
export function shell(parent, r) {
  const { L, D, H } = r
  const floor = group(parent, '浅木地板'),
    walls = {},
    leaf = group(parent, '木门'),
    top = group(parent, '天花与回风口')
  const paint = colors[r.paint],
    base = '#755b48'
  const start = (D - r.glassW) / 2
  floorboards(r, floor)
  for (let k of Object.keys(wallNames)) {
    let w = (walls[k] = group(parent, wallNames[k]))
    if (k === 'north' || k === 'south') {
      let z = k === 'south' ? D : 0,
        t = k === 'south' ? 1 : -1
      box(w, paint, L / 2, H / 2, z + 3.18 * t, L + 12.8, H, 6.36)
      box(w, base, L / 2, 3.65, z - t * 0.59, L, 7.29, 1.18, 0.11)
      box(w, '#c7c4bb', L / 2, H - 0.34, z + t * 3.18, L + 12.8, 0.75, 6.44)
      pack(w)
    } else {
      let east = k === 'east',
        x = east ? L + 3.15 : -3.15,
        t = east ? 1 : -1
      const trim = jambWidth(r)
      let a = east ? start : r.doorAt - trim,
        b = east ? a + r.glassW : r.doorAt + r.doorW + trim,
        h = east ? r.glassH : r.doorH + lintelHeight
      for (let [p, q] of [
        [0, a],
        [b, D],
      ])
        if (q - p > 0.04) {
          box(w, paint, x, H / 2, (q + p) * 0.5, 6.3, H, q - p)
          box(w, base, x - t * 3.72, 3.65, (q + p) * 0.5, 1.15, 7.28, q - p, 0.13)
        }
      box(w, paint, x, (H + h) / 2, (b + a) * 0.5, 6.3, H - h, b - a)
      box(w, '#c7c4bb', x, H - 0.34, D / 2, 6.4, 0.75, D)
      if (east) balcony(r, w)
      else {
        const frame = group(w, '入口门套与门槛')
        frame.userData.layer = 'threshold'
        entry(r, w, leaf, frame)
      }
    }
    w.traverse(o => {
      if (o.isMesh && k !== 'east') o.castShadow = false
    })
  }
  box(top, paint, L / 2, H + 1.46, D / 2, L + 12, 2.89, D + 12)
  const vent = group(top, '回风口')
  vent.userData.layer = 'vent'
  box(vent, '#fcfaf5', 25, H - 5.54, D / 2, 50, 11, D)
  box(vent, '#7e8587', 23, H - 11.11, D / 2, 30, 0.3, Math.min(130, D - 29))
  for (let i = 0; i < 18; i++)
    box(vent, linen, 8.2 + i * 1.72, H - 11.62, D / 2, 1.13, 1.31, Math.min(130, D - 29), 0.24)

  pack(vent)
  pack(top)
  top.traverse(o => (o.castShadow = false))
  const plugs = sockets(r, parent)
  const lobby = group(parent, '入口背景')
  const mid = r.doorAt + r.doorW / 2,
    porch = surface('hall', '#b8b7b2', 3)
  box(lobby, porch, -76, -1, mid, 150, 2, 360)
  box(lobby, '#d2cabe', -125, H * 0.5, mid, 2, H, 340)
  box(lobby, '#776553', -123.49, 4.5, mid, 1, 9, 340)
  for (let z of [mid - 156, mid + 156]) box(lobby, '#c7bfb1', -62, H * 0.5, z, 124, H, 3)
  for (let i = -3; i <= 3; i++) box(lobby, '#999793', -67, 0.1, mid + 60 * i, 130, 0.06, 0.14)
  for (let x of [-40, -100]) box(lobby, '#999793', x, 0.1, mid, 0.15, 0.06, 340)
  box(lobby, '#77634d', -3, 0.42, mid, 8, 0.61, r.doorW)
  box(lobby, paint, -72, H, mid, 144, 2, 352)
  pack(lobby)
  lobby.traverse(o => (o.castShadow = false))
  const plinth = {},
    threshold = group(parent, '门槛'),
    swingTrim = group(parent, '剖开门扇')
  for (const k of Object.keys(wallNames)) plinth[k] = group(parent, '剖面踢脚线')
  for (let [k, z] of [
    ['north', 0],
    ['south', D],
  ])
    box(plinth[k], '#beac98', L / 2, 2.34, z, L, 4.6, 1.26, 0.11)
  for (let [z1, z2] of [
    [0, r.doorAt],
    [r.doorAt + r.doorW, D],
  ])
    box(plinth.west, '#beac98', 0, 2.34, (z1 + z2) / 2, 1.36, 4.6, z2 - z1, 0.11)
  box(plinth.east, iron, L, 1.34, D / 2, 1.6, 2.65, D)
  box(threshold, '#5c5148', -0.48, 0.43, mid, 4.5, 0.86, r.doorW, 0.28)
  for (let j of [-1, 1])
    box(threshold, doortrim, 0, 5.9, mid + j * (r.doorW * 0.5 + 1.58), 4.72, 11.84, 4.12, 0.37)
  for (let i = 0; i < 9; i++)
    box(swingTrim, '#9a7653', 0, 0.21, ((i - 4) * r.doorW) / 9, 1.16, 0.38, r.doorW * 0.049, 0.135)
  const loc = doorLeaf(r)
  swingTrim.position.set(loc.x, 0, loc.z)
  swingTrim.rotation.y = rad(loc.a)
  pack(swingTrim)
  return { floor, walls, leaf, top, plugs, lobby, threshold, plinth, swingTrim }
}

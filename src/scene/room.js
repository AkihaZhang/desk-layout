import { collectible } from './xi-model.js'
import { doubleOutlet } from './outlet.js'
import { bookLayers } from '../model/layers.js'
import * as T from 'three'
import {
  PI,
  box,
  cyl,
  group,
  pack,
  patch,
  release,
  surface,
  make,
  part,
  pipe,
  ball,
  seeded,
  black,
  edgeb,
  trim,
  ivory,
  linen,
  silver,
} from './parts.js'
import { clamp, boreGeometry } from '../model/state.js'

const wood = surface('desk', '#cbbbad', 6),
  side = surface('side', '#d8cbbf', 4),
  white = '#f3f1ed',
  cream = '#eee8df',
  board = surface('board', '#b8a690', 7),
  base = '#7e6350',
  warmwall = '#f1efea',
  dark = '#332b33'
const shelfglass = make('#273137', {
  transparent: true,
  opacity: 0.69,
  side: T.DoubleSide,
  roughness: 0.25,
  depthWrite: false,
})
const cover = make('#703069', { roughness: 0.95, side: T.DoubleSide }),
  fringe = make('#f7f3e1', { roughness: 0.96, side: T.DoubleSide })
const bookColors = [
  '#c2c7bc',
  '#f4eee5',
  '#677682',
  '#d3b098',
  '#ae7954',
  '#817263',
  '#b98b7f',
  '#a0aea9',
  '#535f65',
  '#d9d1c5',
]
function headset(parent, depth) {
  const ph = group(parent, '耳机收纳', -1.4, 1.8, depth - 15),
    shell = '#f6f4ef',
    pad = '#a7acaf'
  ph.userData.tip = 'phones'
  let arc = []
  for (let k = 0; k <= 36; k++) {
    let t = (k / 36) * Math.PI
    arc.push([9.55 * Math.cos(t), 4.6, -8.6 * Math.sin(t)])
  }
  for (let n = -1; n <= 1; n++)
    pipe(
      ph,
      n === 0 ? shell : '#e1dfda',
      arc.map(p => [p[0], p[1] + n * 0.88, p[2]]),
      0.62,
      2,
    )
  for (let j of [-1, 1]) {
    pipe(
      ph,
      ivory,
      [
        [j * 9.55, 4.6, 0],
        [j * 9.57, 4.59, 2.3],
        [j * 8.7, 4.56, 5.5],
      ],
      0.45,
    )
    const cup = group(ph, '耳罩', j * 6.7, 4.64, 5)
    cup.rotation.x = 0.22
    cyl(cup, shell, 0, 0, 0, 4.17, 2.9, 'x', 40)
    cyl(cup, '#d5d8d5', 1.49 * j, 0, 0, 3.15, 0.32, 'x', 40)
    cyl(cup, '#626970', -1.55 * j, 0, 0, 3.6, 0.43, 'x')
    const ring = part(cup, new T.TorusGeometry(3.18, 1.03, 10, 38), pad, -2.1 * j, 0, 0)
    ring.rotation.y = Math.PI / 2
    pack(cup)
  }
  const c = []
  for (let i = 0; i <= 118; i++) {
    const t = (i / 118) * Math.PI * 7.5
    c.push([
      1.65 + (0.22 * i) / 118 + 3.55 * Math.cos(t),
      0.16 + (0.53 * i) / 118,
      -2 + 3.8 * Math.sin(t),
    ])
  }
  pipe(ph, '#edf0ed', [[7.8, 2.1, 5], [6.6, 0.31, 1], ...c, [0.62, 0.3, -1.7]], 0.127, 2)
  cyl(ph, '#d3aa6b', 0.12, 0.35, -1.8, 0.16, 1.43, 'x')
  pack(ph)
}
function panelWithBore(parent, c) {
  const a = boreGeometry(c),
    { front, rear, z, y, r, outer, inner } = a
  const sheetGroup = group(parent, '右侧立板圆孔')
  sheetGroup.userData.layer = 'rightLeg'
  const g = group(sheetGroup, '孔套与走线组件')
  g.userData.layer = 'bore'
  const sheet = new T.Shape()
  sheet.moveTo(rear, 0)
  sheet.lineTo(front, 0)
  sheet.lineTo(front, c.h - c.boardT)
  sheet.lineTo(rear, c.h - c.boardT)
  sheet.lineTo(rear, 0)
  const aperture = new T.Path()
  aperture.absarc(z, y, r, 0, 2 * PI, true)
  sheet.holes.push(aperture)
  const extrude = (name, form, x, depth, material) => {
    const geo = new T.ExtrudeGeometry(form, { steps: 1, depth, bevelEnabled: false, curveSegments: 48 })
    const uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / c.d, uv.getY(i) / c.h)
    const p = part(name.startsWith('右板开孔') ? sheetGroup : g, geo, material, x, 0, 0)
    p.rotation.y = -PI / 2
    p.name = name
    return p
  }
  extrude('右板开孔 ' + c.bore + 'mm', sheet, c.w, c.thick, side)
  const annulus = (name, ro, ri, x, t, m) => {
    const shape = new T.Shape(),
      core = new T.Path()
    shape.absarc(z, y, ro, 0, 2 * PI, false)
    core.absarc(z, y, ri, 0, 2 * PI, true)
    shape.holes.push(core)
    return extrude(name, shape, x, t, m)
  }
  annulus('内衬', r - 0.012, inner, c.w + 0.01, c.thick + 0.02, '#7e817d')
  annulus('外护圈', outer, inner, c.w + 0.25, 0.236, '#f6f4ee')
  annulus('内护圈', outer, inner, c.w - c.thick - 0.015, 0.198, '#f6f4ee')
  annulus('圆边', outer - 0.12, outer - 0.19, c.w + 0.266, 0.032, '#b0ada4')
  annulus('内沿', inner + 0.09, inner, c.w + 0.276, 0.03, '#a4a49f')
  const w = c.w,
    h = c.h,
    basecol = '#e9e8e4',
    capcol = '#faf9f6'
  if (z > 20) {
    const start = 13.35,
      end = z - 4.25,
      len = end - start,
      mid = (start + end) / 2
    const track = group(g, '桌边理线槽')
    box(track, basecol, w - 1.96, h + 0.14, mid, 3.86, 0.28, len, 0.09)
    for (const edge of [0.1, 3.82]) box(track, basecol, w - edge, h + 1.2, mid, 0.17, 2.4, len, 0.074)
    box(track, '#d6d8d3', w - 1.095, h + 1.32, mid, 0.085, 2.14, len - 0.7, 0.03)
    track.userData.layer = 'trunk'
    pack(track)
    const lid = group(g, '白色线槽盖')
    box(lid, capcol, w - 1.96, h + 2.52, mid, 4.0, 0.36, len + 0.06, 0.17, 3)
    for (const edge of [0.043, 3.877]) box(lid, capcol, w - edge, h + 2.31, mid, 0.15, 0.32, len, 0.052)
    lid.userData.layer = 'lid'
    pack(lid)
  }
  const clip = group(g, '立板理线夹')
  const low = y + 5.85,
    top = h - 3.4
  if (top - low > 2) {
    const clips =
      top - low > 7 ? [low + 0.22 * (top - low), low + 0.77 * (top - low)] : [(low + top) / 2]
    for (const Y of clips) {
      box(clip, basecol, w + 0.115, Y, z, 0.23, 2.27, 3.47, 0.09)
      for (const sign of [-1, 1])
        box(clip, basecol, w + 2.48, Y, z + sign * 1.54, 4.94, 1.18, 0.18, 0.082)
      box(clip, capcol, w + 4.905, Y, z, 0.18, 1.18, 3.24, 0.1, 2)
      box(clip, basecol, w + 3.02, Y, z, 0.14, 1.18, 3.09, 0.065)
    }
  }
  clip.userData.layer = 'clips'
  pack(clip)
  return sheetGroup
}
export function furniture(parent, c, route) {
  const walnut = c.deskLook === 'oak',
    wood = surface('desk', walnut ? '#89664d' : '#cfbdab', walnut ? 10 : 6),
    side = surface('side', walnut ? '#8f6d55' : '#d8cbbf', 5),
    white = walnut ? '#8b6a55' : '#f3f1ed'
  const { w, d, h, u, s, plug, boardT } = c,
    high = h + s,
    pass = clamp(c.pass, 6, w - 6)
  const walls = group(parent, '书桌背墙'),
    lwall = group(parent, '左墙'),
    floor = group(parent, '地面'),
    desk = group(parent, '桌体'),
    drawers = group(parent, '抽屉'),
    cab = group(parent, '吊柜'),
    piano = group(parent, '电钢琴'),
    socket = group(parent, '显示器后的电源')
  const tan = surface('floor', '#dfceba', 2.2)
  const slab = w + 142 + Math.max(0, c.gap - 3),
    depth = Math.max(150, d + 50)
  box(floor, '#b8a792', (slab - 3) * 0.5, -2.25, (depth - 2) / 2, slab + 3, 4, depth + 2)
  for (let x = 0; x < slab - 0.16; x += 60)
    for (let z = 0; z < depth - 0.16; z += 50) {
      const wx = Math.min(60, slab - x),
        wz = Math.min(50, depth - z)
      box(floor, tan, x + wx / 2, -0.23, z + wz / 2, wx - 0.12, 0.46, wz - 0.12, 0.04)
    }
  pack(floor)
  box(walls, warmwall, slab / 2, 127, -1.6, slab + 6, 254, 3.2)
  box(walls, base, slab / 2, 3.65, 0.59, slab, 7.3, 1.18, 0.19)
  box(lwall, warmwall, -1.53, 127, 76, 3, 254, 152)
  box(lwall, base, 0.38, 3.65, 76, 0.72, 7.3, 152)
  patch(floor, w / 2, d * 0.38, w * 1.21, d * 1.82, 0.065, 0.37).userData.layer = 'desk'
  patch(floor, w + 70, 20, 163, 73, 0.061, 0.51).userData.layer = 'piano'
  walls.position.z = c.wallZ || 0
  socket.position.set(plug, c.plugH ?? h + 18, c.wallZ || 0)
  doubleOutlet(socket, c.mount)
  const legs = group(parent, '书桌两侧立板')
  const mid = (d - c.setback + 0.2) / 2,
    panelDepth = d - c.setback - 0.2
  const leftX = c.thick / 2,
    rightX = w - c.thick / 2
  box(legs, side, leftX, (h - boardT) / 2, mid, c.thick, h - boardT, panelDepth, 0.13, 2).name = '左立板'
  const solid = box(legs, side, rightX, (h - boardT) / 2, mid, c.thick, h - boardT, panelDepth, 0.13, 2)
  solid.name = '右立板'
  const cut = route === 'bore' ? panelWithBore(legs, c) : null
  for (let x of [leftX, rightX])
    patch(legs, x, d / 2, 10, d * 1.45, 0.072, 0.5).userData.layer = x === leftX ? 'leftLeg' : 'rightLeg'
  const slabTop = group(desk, '桌面板')
  slabTop.userData.layer = 'surface'
  const slot = route === 'rear'
  if (!slot) box(slabTop, wood, w / 2, h - boardT / 2, d / 2, w, boardT, d, 0.16, 2)
  else {
    box(slabTop, wood, w / 2, h - boardT / 2, (d + 8.2) / 2, w, boardT, d - 8.2, 0.12)
    box(slabTop, wood, w / 2, h - boardT / 2, 1.35, w, boardT, 2.7, 0.05)
    box(slabTop, wood, (pass - 3.3) / 2, h - boardT / 2, 5.45, pass - 3.3, boardT, 5.5, 0.05)
    box(slabTop, wood, (pass + 3.3 + w) / 2, h - boardT / 2, 5.45, w - pass - 3.3, boardT, 5.5, 0.05)
    for (let x of [pass - 3.38, pass + 3.38]) box(slabTop, '#887462', x, h + 0.02, 5.5, 0.35, 0.13, 5.93)
    for (let z of [2.69, 8.23]) box(slabTop, '#887462', pass, h + 0.02, z, 6.93, 0.13, 0.32)
  }
  box(desk, side, 1, h + 5.41, d / 2, 2, 10.82, d, 0.98, 6).userData.layer = 'leftRail'
  if (c.deskLook !== 'simple')
    for (let x of [w / 3, (2 * w) / 3])
      box(
        desk,
        side,
        x,
        u + (h - u - boardT) / 2,
        (d + 6) / 2 - 1,
        1.45,
        h - u - boardT - 0.09,
        d - 12,
        0.12,
      ).userData.layer = 'divider'
  if (c.deskLook !== 'simple')
    for (let i = 0; i < 3; i++) {
      const x = w / 6 + (i * w) / 3,
        ww = w / 3 - 0.27,
        dw = ww - 5.3,
        dh = c.drawerH,
        dd = d - 14
      let ddg = group(drawers, '抽屉 ' + (i + 1), x, u, 0)
      box(ddg, white, 0, dh / 2, d - 1.14, ww, dh, 1.87, 0.21, 2)
      box(ddg, board, 0, 1.13, d - 2.3 - dd / 2, dw, 1.22, dd, 0.09)
      for (let a of [-1, 1])
        box(ddg, side, a * (dw / 2 - 0.56), dh * 0.46, d - 2 - dd / 2, 1.12, dh * 0.8, dd, 0.15)
      box(ddg, side, 0, dh * 0.46, d - 2 - dd, dw, dh * 0.8, 1.5, 0.15)
      if (!i && dh >= 11.8) headset(ddg, d)
      if (i === 1) collectible(ddg, d, dw, dh)
      pack(ddg)
    }
  pack(slabTop)
  pack(desk)
  box(cab, side, w / 2, high + 1, 18.5, w - 4, 2, 37, 0.16)
  box(cab, side, w / 2, high + 27.5, 19.5, w - 4, 2, 35, 0.18)
  box(cab, wood, w / 2, high + 54.5, 1, w - 4, 105, 2)
  box(cab, wood, w / 2, high + 108, 18.5, w - 4, 2, 37, 0.13)
  for (const x of [1, w - 1]) box(cab, wood, x, high + 54.5, 18.5, 2, 109, 37, 0.16)
  for (let a of [2 / 3]) box(cab, wood, w * a, high + 14.1, 18.5, 1.6, 25, 36.6, 0.13)
  box(cab, side, w / 2, high + 67, 18, w - 4, 1.62, 32, 0.16)
  const doors = group(cab, '柜门')
  doors.userData.layer = 'cabDoor'
  if (c.cabLook !== 'open')
    for (let i = 0; i < 3; i++) {
      const door = group(doors, ['左柜门', '中柜门', '右柜门'][i])
      door.userData.layer = 'cabDoor' + (i + 1)
      let x = w / 6 + (i * w) / 3,
        y = high + 66.8,
        ww = (w - 4) / 3
      if (c.cabLook === 'doors') {
        box(door, side, x, y, 36.32, ww - 0.25, 78.6, 1.69, 0.26)
        box(door, '#695a4e', x + ww * 0.34, y - 28.7, 37.7, 0.85, 10, 1.4, 0.27)
        continue
      }
      box(door, shelfglass, x, y, 36.96, ww - 1.28, 77.23, 0.55)
      for (let j of [-1, 1]) {
        box(door, '#303033', x + j * (ww / 2 - 0.4), y, 37.21, 0.8, 77.4, 1.44, 0.08)
        box(door, '#303033', x, y + j * 39.5, 37.21, ww, 1.6, 1.44, 0.14)
      }
    }
  for (const door of doors.children) pack(door)
  const rand = seeded(983)
  const collection = group(cab, '柜内书与收纳')
  collection.userData.layer = 'books'
  const catalog = bookLayers(c)
  const oneBook = () => {
    const [key, name] = catalog.shift()
    const b = group(collection, name)
    b.userData.layer = key
    return b
  }
  function stack(x, y, z, n, width) {
    let hh = y
    for (let j = 0; j < n; j++) {
      let thick = 1.3 + rand() * 1.9,
        ww = width + rand() * 2.6 - 1.5,
        co = bookColors[Math.floor(rand() * bookColors.length)]
      const b = box(
        oneBook(),
        co,
        x + rand() * 1.62,
        hh + thick * 0.5,
        z,
        ww,
        thick,
        16 + rand() * 3,
        0.16,
      )
      b.rotation.y = (rand() - 0.5) * 0.17
      hh += thick
    }
  }
  function books(x, y, z, n) {
    let xx = x
    for (let i = 0; i < n; i++) {
      let a = i % 10,
        ww = 1.32 + rand() * 2.45,
        hh = 16.3 + rand() * 6.3
      const book = oneBook()
      box(book, bookColors[a], xx + ww / 2, y + hh / 2, z, ww, hh, 14, 0.083)
      box(book, white, xx + ww / 2, y + hh * 0.73, z + 7.02, ww * 0.81, 0.51, 0.08)
      box(book, linen, xx + ww / 2, y + hh * 0.66, z + 7.02, ww * 0.63, 0.19, 0.06)
      xx += ww + 0.21
    }
  }
  stack(20, high + 2, 23, 4, 27)
  stack(w * 0.37, high + 2, 23, 2, 21)
  books(w * 0.52, high + 2, 22, Math.max(2, Math.floor(w / 27)))
  books(w * 0.69, high + 2, 21, 3)
  stack(w * 0.85, high + 2, 21, 4, 19)
  books(5, high + 28.5, 18, 7)
  stack(w * 0.77, high + 28.5, 21, 3, 19)
  box(collection, '#955d4c', w * 0.24, high + 78, 14, 24, 20, 22, 1.2).userData.layer = 'boxStorage'
  books(w * 0.5, high + 68, 18, 5)
  pack(collection)
  pack(cab)
  const pianoW = 133,
    bright = c.pianoLook === 'white',
    tone = bright ? '#eae8e2' : '#1d2025',
    lid = bright ? '#d0d0ca' : '#29292f',
    clothOn = !c.pianoLook || c.pianoLook === 'covered'
  for (let i of [2, pianoW - 2]) box(piano, tone, i, 32, 17, 3.2, 64, 33, 0.35)
  box(piano, tone, pianoW / 2, 6.1, 12, pianoW - 4, 10.3, 6.25, 0.75)
  box(piano, tone, pianoW / 2, 59.42, 17, pianoW, 9.03, 34, 0.59)
  box(piano, lid, pianoW / 2, 65.34, 9.72, pianoW, 3.24, 19.35, 0.4)
  for (let i of [2.6, 130.4]) box(piano, lid, i, 64.8, 26.5, 5.2, 3.2, 15.2, 0.47)
  const music = group(piano, '谱架')
  music.userData.layer = 'musicRack'
  box(music, bright ? trim : '#3c3c40', pianoW / 2, 73.9, 7.8, 49, 12.9, 1.2, 0.55).rotation.x = -0.13
  box(music, lid, pianoW / 2, 68.5, 10.6, 49, 1.2, 4.3, 0.39)
  {
    const keys = group(piano, '88 键')
    keys.userData.layer = 'keys'
    const width = 122.3 / 52
    for (let i = 0; i < 52; i++) {
      const x = 5.35 + (i + 0.5) * width
      box(keys, ivory, x, 64.61, 26.56, width - 0.066, 1.55, 14.58, 0.064)
      if ([0, 2, 3, 5, 6].includes(i % 7) && i !== 51)
        box(keys, edgeb, x + width * 0.5, 65.79, 23.85, 1.36, 1.53, 9.14, 0.114)
    }
    box(keys, '#903539', 66.5, 65.65, 19.45, 122, 0.36, 0.63, 0.09)
    box(keys, '#4f575f', 66.5, 67.08, 14.56, 15, 0.37, 4.82, 0.12)
    for (let j = 0; j < 22; j++)
      box(keys, j === 4 ? '#d39570' : silver, 12 + j * 1.84, 67.14, 14.77, 1.13, 0.38, 1.34, 0.13)
    cyl(keys, black, 6.12, 67.18, 14.83, 1.64, 0.69)
    pack(keys)
  }
  pack(music)
  const pedalGroup = group(piano, '踏板')
  pedalGroup.userData.layer = 'pedals'
  for (let i = 0; i < 3; i++) {
    box(pedalGroup, '#56565a', pianoW / 2 - 7 + i * 7, 3.4, 20, 4.45, 2.25, 16, 0.92, 2).rotation.x =
      0.14
    box(pedalGroup, '#7d7d7c', pianoW / 2 - 7 + i * 7, 2.6, 25, 4.28, 1.2, 7.5, 0.55)
  }

  pack(pedalGroup)
  if (clothOn) {
    const velvet = group(piano, '琴罩')
    velvet.userData.layer = 'pianoCloth'
    const cloth = (material, N, M, f) => {
      const pos = [],
        uv = [],
        idx = []
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const x = i / N,
            t = j / M
          pos.push(...f(x, t))
          uv.push(x, t)
          if (j > 0 && i > 0) {
            const k = j * (N + 1) + i
            idx.push(k - 1, k - N - 2, k - N - 1, k - 1, k - N - 1, k)
          }
        }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      part(velvet, geo, material)
    }
    const wave = x => 0.23 * Math.sin(x * 81) + 0.15 * Math.sin(x * 183) + 0.04 * Math.sin(x * 311)
    const hem = x => 52.2 + 6.6 * Math.pow(Math.cos(x * PI * 4), 4)
    cloth(cover, 144, 22, (x, y) => [
      -0.54 + x * 134,
      67.7 + wave(x) * (0.89 + 0.13 * Math.sin(y * 7)) + 0.11 * Math.sin(y * 7 + x * 75),
      y * 34.66,
    ])
    cloth(cover, 144, 12, (x, t) => [
      -0.54 + x * 134,
      (67.7 + wave(x)) * (1 - t) + hem(x) * t,
      34.66 + t * (0.62 + wave(x) * 1.7),
    ])
    cloth(fringe, 144, 2, (x, t) => [-0.54 + x * 134, hem(x) - 0.9 * t, 35.29 + wave(x) * 1.71])
    for (let i = 0; i < 122; i++) {
      const x = (i + 0.5) / 122,
        xx = -0.54 + x * 134,
        y = hem(x) - 0.93,
        zz = 35.25 + wave(x) * 1.68
      box(velvet, fringe, xx, y - 0.68, zz, 0.26, 1.44 + 0.66 * rand(), 0.18)
    }
    pack(velvet)
  }
  pack(piano)
  const extents = new T.Box3().setFromObject(piano, true),
    span = extents.getSize(new T.Vector3())
  for (const child of piano.children) child.position.sub(extents.min)
  piano.userData.sourceExtent = span.toArray()
  piano.scale.set(
    (c.pianoW || 130) / span.x,
    (c.pianoH || 75.6) / span.y,
    (c.pianoD || c.piano) / span.z,
  )
  piano.position.set(w + c.gap, 0, c.piano - (c.pianoD || c.piano))
  return {
    floor,
    desk,
    legs,
    cab,
    piano,
    walls,
    lwall,
    drawers,
    socket,
    cut,
    solid,
    movePort(newG) {
      if (!this.cut) return
      release(this.cut)
      this.cut = panelWithBore(legs, newG)
    },
  }
}

const legMat = hex =>
  new T.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    side: T.DoubleSide,
  })
const fitGreen = legMat('#159682'),
  fitAmber = legMat('#cd4818')
export function seatGuide(parent, g) {
  const root = group(parent, '模拟坐姿'),
    d = g.d
  const seat = group(root, '小方凳示意', 0, 0, d + 19)
  const red = '#c04c3e',
    rim = '#ae473d'
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const block = box(seat, rim, sx * 13, 19, sz * 13, 3.8, 39, 3.8, 1, 2)
      block.rotation.x = 0.094 * sz * -1
      block.rotation.z = 0.094 * sx
    }
  box(seat, rim, 0, 37.9, 0, 32, 5, 32, 2.35, 3)
  box(seat, red, 0, 40.3, 0, 32.3, 2, 32.3, 0.97, 3)
  box(seat, '#b04738', 0, 41.31, 0, 28.4, 0.11, 28.4, 0.05)
  box(seat, red, 0, 41.39, 0, 27.7, 0.12, 27.7, 0.05)
  for (const side of [-1, 1]) cyl(seat, '#792d23', side * 5.5, 41.5, 0, 0.84, 0.12)
  patch(seat, 0, 0, 49, 49, 0.09, 0.32)
  pack(seat)
  const band = box(root, fitGreen, 0, 0.25, d * 0.55, g.seat, 0.1, d - 0.1 * d)
  const line = group(root, '腿位示意线')
  for (const side of [-1, 1])
    for (let z = d * 0.1; z < d - 1; z += 3)
      box(line, '#30796b', (side * g.seat) / 2, 0.48, z + 0.7, 0.35, 0.25, 1.5)
  for (const z of [d, d * 0.1]) box(line, '#30796b', 0, 0.48, z, g.seat, 0.25, 0.4)
  for (let z = d * 0.1; z < d + 1; z += 3) box(line, '#fffaf1', 0, 0.5, z + 0.7, 0.42, 0.22, 1.65)
  pack(line)
  return {
    root,
    band,
    update(seatSpace) {
      root.position.x = seatSpace.x
      band.material = seatSpace.fit.gap >= 0 ? fitGreen : fitAmber
    },
  }
}

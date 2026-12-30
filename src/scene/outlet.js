import * as T from 'three'
import { PI, group, make, box, pack, pipe, cyl, roundel, part, trim, surface } from './parts.js'

const gold = make('#b19a7a', { metalness: 0.33, roughness: 0.39 }),
  satin = make('#c5af8d', { roughness: 0.45, metalness: 0.29 }),
  brass = make('#dfc8a5', { metalness: 0.3, roughness: 0.28 }),
  recess = '#3c322a',
  black = '#151a20',
  rim = '#68533d'
// GB 1002-2024 figures 2 and 4. Coordinates are in centimetres, looking at the face.
export const pairY = 1.98,
  earthY = -0.99
const throat = 0.22,
  long = 0.75
const tap = 0.792 * Math.sin(PI / 3),
  low = earthY - 0.635 - 0.792 / 2
export const punch = [
  ['左两脚孔', -0.635, pairY, 0],
  ['右两脚孔', 0.635, pairY, 0],
  ['接地孔', 0, earthY, 0],
  ['左斜孔', -tap, low, PI / 6],
  ['右斜孔', tap, low, -PI / 6],
]
const face = make('#c8ae88', { metalness: 0.19, roughness: 0.43 })
export function apertures(p, k, offset = 0, front = 0.849) {
  const tile = group(p, k + ' · 五个插孔', offset, 0, front)
  box(tile, '#8a745a', 0, 0, 0.017, 7.7, 7.72, 0.049, 0.022, 2)
  box(tile, '#c2aa86', 0, 0, 0.048, 7.59, 7.62, 0.05, 0.022, 2)
  const sheet = new T.Shape()
  const width = 3.78
  sheet.moveTo(-width, -width)
  sheet.lineTo(width, -width)
  sheet.lineTo(width, width)
  sheet.lineTo(-width, width)
  sheet.closePath()
  for (const [name, x, y, t] of punch) {
    const dir = Math.cos(t),
      s = Math.sin(t)
    const hole = new T.Path()
    for (const [index, [u, v]] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].entries()) {
      const a = u * (throat / 2 + 0.0185),
        b = v * (long / 2 + 0.0185)
      const pos = [x + a * dir - b * s, y + a * s + b * dir]
      if (index) hole.lineTo(...pos)
      else hole.moveTo(...pos)
    }
    hole.closePath()
    sheet.holes.push(hole)
    const slot = group(tile, name, x, y, 0.074)
    slot.rotation.z = t
    box(slot, '#181511', 0, 0, 0.014, throat + 0.072, long + 0.07, 0.027)
    for (let q of [-1, 1]) {
      box(slot, '#443628', q * (throat * 0.5 + 0.012), 0, 0.064, 0.024, long + 0.03, 0.099)
      box(slot, '#4e4132', 0, q * (long * 0.5 + 0.012), 0.064, throat, 0.024, 0.099)
    }
    box(slot, '#493e32', -0.054, -0.015, 0.029, 0.024, long - 0.12, 0.014)
    pack(slot)
  }
  const geo = new T.ExtrudeGeometry(sheet, {
    depth: 0.106,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    steps: 1,
  })
  const ob = part(tile, geo, face, 0, 0, 0.094)
  ob.name = '面板开孔 · 2.2 × 7.5 mm'
  return tile
}
const wallWood = surface('wallBatten', '#ceb9a6', 4)
export function doubleOutlet(parent, mount) {
  // The rear face is z=0. The frame's 0.25 cm mounting rim starts at
  // exactly mount.t, so the plate, casing and plug all share the same datum.
  const board = group(parent, '墙固木板', mount.dx, mount.dy, 0)
  board.userData.layer = 'backRail'
  board.userData.tip = 'backRail'
  box(board, wallWood, 0, 0, mount.t / 2, mount.w, mount.h, mount.t, 0.105, 3).name = '木板本体'
  const gang = group(parent, '屏后双联五孔', 0, 0, mount.t)
  gang.userData.tip = 'outlet'
  gang.userData.layer = 'outlet'
  for (let side of [-1, 1]) {
    const k = side < 0 ? '左' : '右',
      p = group(gang, k + '五孔插座', side * 4.32, 0, 0)
    p.userData.layer = side < 0 ? 'socketL' : 'socketR'
    box(p, rim, 0, 0, 0.125, 8.58, 8.58, 0.25, 0.085, 3)
    box(p, gold, 0, 0, 0.386, 8.6, 8.6, 0.61, 0.132, 3)
    box(p, brass, 0, 0, 0.715, 8.39, 8.39, 0.13, 0.063, 3)
    box(p, gold, 0, 0, 0.776, 8.28, 8.28, 0.13, 0.056, 3)
    apertures(p, k, 0, 0.849)
    box(p, '#bfa17c', 2.46, -3.26, 1.074, 1.23, 0.061, 0.016)
  }
  const live = group(gang, '右五孔取电')
  live.userData.layer = 'socketR'
  const plug = group(live, '插排取电插头', 4.32, -1.49, 1.1)
  plug.userData.layer = 'socketPlug'
  box(plug, '#d8d8d3', 0, 0, 0.42, 4.07, 4.52, 0.88, 0.38, 4)
  box(plug, '#ecece7', 0, 0, 1.75, 4.17, 4.73, 2.75, 0.77, 5)
  box(plug, '#f2f1eb', 0, 0, 3.07, 3.52, 3.96, 0.28, 0.134, 2)
  for (let j = 0; j < 5; j++)
    cyl(plug, '#d0d2ce', 0, 0.31, 3.25 + j * 0.275, 0.46 - j * 0.025, 0.25, 'z', 20)
  roundel(plug, '#a6aba7', 0, 0, 3.201, 1.39, 0.036)
  pack(plug)
  const sample = group(gang, '照片中的插头与适配器')
  sample.userData.layer = 'socketExample'
  sample.visible = false
  const left = group(sample, '左侧示意'),
    right = group(sample, '右侧示意')
  left.userData.layer = 'socketL'
  right.userData.layer = 'socketR'
  const lp = group(left, '左二孔插头'),
    rp = group(right, '右侧适配器')
  lp.userData.layer = 'socketPhotoL'
  rp.userData.layer = 'socketPhotoR'
  box(lp, black, -4.32, pairY, 2.26, 2.55, 1.91, 2.54, 0.36, 3)
  box(lp, '#262d32', -4.32, pairY, 3.86, 2.39, 1.7, 1.88, 0.24, 2)
  for (let j = 0; j < 4; j++)
    cyl(lp, black, -4.32, pairY, 4.84 + 0.22 * j, 0.55 - 0.042 * j, 0.24, 'z', 24)
  pipe(
    lp,
    black,
    [
      [-4.32, pairY, 5.13],
      [-4.41, 2.13, 6],
      [-6, 1.38, 7.21],
      [-9, -0.11, 7.58],
      [-10, -6.6, 8.16],
      [-10, -13, 9],
    ],
    0.235,
  )
  box(rp, '#242628', 4.32, 1.69, 1.52, 6.6, 4.1, 1.05, 0.32, 3)
  box(rp, '#2b3136', 4.32, 1.66, 4.24, 6.8, 4.29, 5.51, 0.45, 4)
  box(rp, '#1e2429', 4.32, 1.65, 6.77, 6.7, 4.21, 0.72, 0.34, 3)
  box(rp, '#181e23', 4.32, 1.62, 1.99, 6.82, 4.3, 0.128, 0.053, 2)
  for (let j = 0; j < 6; j++)
    cyl(rp, black, 7.69 + 0.2 * j, 1.48, 2.95, 0.429 - j * 0.026, 0.25, 'x', 26)
  pipe(
    rp,
    black,
    [
      [8.42, 1.48, 2.95],
      [9.26, 1.36, 2.95],
      [9.75, 0.76, 3.03],
      [9.08, -2.15, 3.2],
      [7.35, -8, 4.3],
      [7.88, -13, 6],
    ],
    0.137,
  )
  pack(lp)
  pack(rp)
  return gang
}
export function outletState(root, variant = 'plan') {
  let plug = root.getObjectByName('插排取电插头'),
    old = root.getObjectByName('照片中的插头与适配器')
  if (plug) plug.visible = variant === 'plan'
  if (old) old.visible = variant === 'photo'
}

import * as T from 'three'
import { PI, box, part, group, make, pack, cyl, pipe, roundel, patch } from './parts.js'

// CFI-2000. Native axes in cm, front towards +Z. H measures the shell only.
// The vertical stand is modelled as a separate, estimated accessory.
const shiny = make('#f8f9fd', { roughness: 0.19, metalness: 0.08 })
const satin = make('#f0f2f6', { roughness: 0.65 })
const lip = make('#e7ebf3', { roughness: 0.32 })
const graphite = make('#141921', { metalness: 0.15, roughness: 0.28 })
const dark = '#080c11',
  black = '#14171d',
  face = make('#11141c', { metalness: 0.25, roughness: 0.17 })
const gun = make('#414b55', { metalness: 0.41, roughness: 0.36 })
const metal = make('#b8bdc4', { metalness: 0.47, roughness: 0.32 })
const light = make('#4997fa', { emissive: 0x288cff, emissiveIntensity: 1.55 })
shiny.name = 'PS5 Slim · 亮面白'
satin.name = 'PS5 Slim · 磨砂白'
lip.name = 'PS5 Slim · 内壁及封边'
face.name = 'PS5 Slim · 黑色高光'
const H = 35.8,
  foot = 0.8
const blend = u => ((u = Math.min(1, Math.max(0, u))), u * u * (3 - 2 * u))
const ventX = v => 1.0 + 1.315 * v * v - 0.14 * Math.sin(PI * v)
const front = v => 10.71 - 0.74 * Math.sin(PI * v) - 0.1 * v
const half = v => 2.77 + 1.23 * (2 * v - 1) ** 2
const rise = v => blend((0.554 - v) / 0.12)
function width(v, t, drive) {
  const crown = 0.15 * Math.sin(PI * T.MathUtils.clamp((t - 0.125) / 0.6875, 0, 1))
  const profile = half(v) - crown
  return drive ? T.MathUtils.lerp(profile, 5.6, rise(v) * blend((t - 0.05) / 0.23)) : profile
}
function shellPart(parent, id, name) {
  const item = group(parent, name)
  item.userData.layer = id
  return item
}
// A grid patch with a fixed winding. Independent rims give the joint a dark,
// physical gap even when viewed edge-on, including in the GLB export.
function surface(parent, material, n, k, sample, flip = false) {
  const xyz = [],
    uv = [],
    idx = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= k; j++) {
      const u = i / n,
        v = j / k
      xyz.push(...sample(u, v))
      uv.push(u, v)
      if (!i || !j) continue
      const a = i * (k + 1) + j,
        b = a - 1,
        c = a - k - 2,
        d = c + 1
      if (flip) idx.push(c, d, a, c, a, b)
      else idx.push(c, b, a, c, a, d)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return part(parent, geo, material)
}
function cover(parent, s, upper, drive) {
  const m = upper ? shiny : satin
  const h = upper ? 22 : 36,
    n = 48
  function edge(u, t, inset = 0) {
    const split = 0.642 + 0.012 * (t - 0.5)
    const v = upper ? split + 0.004 + u * (0.996 - split) : u * (split - 0.004)
    const z0 = -10.8 + 0.26 * Math.sin(PI * v)
    const a = ventX(v) + 0.095,
      b = width(v, t, drive)
    const z1 = front(v) + 0.09
    let x, z
    if (t < 0.125) {
      const rad = ((1 - t / 0.125) * PI) / 2
      x = 2.21 + (b - 2.21) * Math.cos(rad)
      z = z0 + 0.47 * (1 - Math.sin(rad))
      x -= inset * Math.cos(rad)
      z += inset * Math.sin(rad)
    } else if (t > 0.8125) {
      const rad = (((t - 0.8125) / 0.1875) * PI) / 2
      x = a + (b - a) * Math.cos(rad)
      z = z1 - (drive ? 1.45 : 0.99) * (1 - Math.sin(rad))
      x -= inset * Math.cos(rad)
      z -= inset * Math.sin(rad)
    } else {
      x = b - inset
      z = T.MathUtils.lerp(z0 + 0.47, z1 - (drive ? 1.45 : 0.99), (t - 0.125) / 0.6875)
    }
    return [s * x, v * H, z]
  }
  surface(parent, m, h, n, (u, t) => edge(u, t), s < 0)
  surface(parent, lip, h, n, (u, t) => edge(u, t, 0.172), s > 0)
  for (const end of [0, 1]) {
    surface(parent, lip, 2, n, (a, t) => edge(end, t, a * 0.172), end === 0 ? s > 0 : s < 0)
    surface(parent, lip, h, 2, (u, a) => edge(u, end, a * 0.172), end === 0 ? s > 0 : s < 0)
  }
  pack(parent)
}
function fore(g) {
  surface(
    g,
    face,
    48,
    10,
    (f, u) => {
      const v = 0.013 + f * 0.962,
        theta = u * 2 - 1
      return [theta * (ventX(v) + 0.012), H * v, front(v) - 0.037 - 0.051 * theta ** 4]
    },
    true,
  )
  for (let s of [-1, 1]) {
    surface(
      g,
      graphite,
      48,
      2,
      (f, u) => {
        const v = 0.013 + f * 0.962
        return [s * (ventX(v) + 0.008), H * v, front(v) - 0.068 - u * 1.62]
      },
      s === 1,
    )
    const profile = Array.from({ length: 29 }, (_, i) => {
      const v = 0.02 + (i / 28) * 0.83
      return [s * (ventX(v) + 0.056), v * H, front(v) + 0.013]
    })
    pipe(g, black, profile, 0.081, 2)
    pipe(
      g,
      light,
      profile.slice(2, 23).map(([x, y, z]) => [x, y, z + 0.079]),
      0.052,
      2,
    )
  }
  pack(g)
}
function frontPanel(g) {
  const place = (name, y) => {
    const p = group(g, name, 0, y, front(y / H) - 0.022)
    p.rotation.x = -0.068 * Math.cos((PI * y) / H)
    return p
  }
  for (let [i, y] of [9.44, 11.42].entries()) {
    const port = place(i ? 'USB-C · Hi-Speed' : 'USB-C · 10 Gbps', y)
    box(port, metal, 0, 0, 0, 0.48, 1.035, 0.097, 0.048, 2)
    box(port, dark, 0, 0, 0.053, 0.378, 0.916, 0.076, 0.037, 2)
    box(port, '#6d757f', 0, 0, 0.101, 0.115, 0.672, 0.031, 0.014)
  }
  const q = place('电源键', 4.28)
  box(q, gun, 0, 0, 0, 0.39, 1.42, 0.067, 0.031)
  box(q, black, 0, 0, 0.052, 0.28, 1.27, 0.082, 0.039)
  const ring = part(q, new T.TorusGeometry(0.141, 0.023, 6, 24, 1.6 * PI), metal, 0, -1.15, 0.07)
  ring.rotation.z = 0.7 * PI
  box(q, metal, 0, -1.016, 0.08, 0.041, 0.153, 0.04)
  for (const y of [9.46, 11.44]) box(g, '#abb5c6', -0.43, y, front(y / H) + 0.017, 0.062, 0.29, 0.033)
}
function discSlot(g) {
  const q = group(g, '光驱窗口')
  // Seat the optional slot in the curved drive fascia.
  function at(y, z = 0) {
    const v = y / H,
      edge = ventX(v) + 0.095
    const angle = Math.acos((3.42 - edge) / (5.6 - edge))
    const skin = front(v) + 0.09 - 1.45 * (1 - Math.sin(angle))
    return [3.42, y, skin - 0.11 + z]
  }
  const samples = Array.from({ length: 21 }, (_, i) => at(1.79 + i * 0.659))
  pipe(q, lip, samples, 0.18, 2)
  pipe(
    q,
    dark,
    samples.map(([x, y, z]) => [x, y, z + 0.143]),
    0.126,
    2,
  )
  box(q, gun, 3.42, 1.98, at(1.98, 0.23)[2], 0.37, 0.64, 0.122, 0.06)
  pack(q)
}
function rear(g) {
  const p = shellPart(g, 'psGrille', '上下散热风道')
  box(p, dark, 0, 17.83, -9.65, 4.69, 34.3, 0.93, 0.23)
  for (let j = 0; j < 76; j++) {
    const y = 1.07 + j * 0.442
    const span = y > 2.35 && y < 18.26 ? 0.76 : 4.39
    if (span < 1) {
      for (const s of [-1, 1]) box(p, '#373c44', s * 1.81, y, -10.18, span, 0.11, 0.51).rotation.x = 0.17
    } else box(p, '#383e47', 0, y, -10.17, span, 0.113, 0.56).rotation.x = 0.17
  }
  box(p, graphite, 0, 34.81, -0.06, 4.54, 0.7, 19.61, 0.31)
  for (let s of [-1, 1])
    for (let i = 0; i < 40; i++) {
      const z = -9.57 + i * 0.485
      box(p, '#313741', s * 2.61, 34.93, z, 0.96, 0.85, 0.113).rotation.z = s * 0.052
    }
  box(p, '#1c2029', 0, 35.21, -0.08, 3.61, 0.22, 19.04, 0.108)
  for (let s of [-1, 1])
    for (let j = 0; j < 18; j++) box(p, '#343b43', s * 2.32, 27.9 + j * 0.363, 8.92, 0.43, 0.106, 1.04)
  pack(p)
  const ports = shellPart(g, 'psRear', '背面接口')
  box(ports, '#222831', 0, 10.25, -10.19, 2.92, 15.97, 0.25, 0.124)
  for (const y of [7.26, 9.34]) {
    box(ports, metal, 0, y, -10.34, 1.5, 0.73, 0.111, 0.055)
    box(ports, dark, 0, y, -10.41, 1.31, 0.55, 0.058)
    box(ports, '#436e8c', 0, y + 0.01, -10.445, 1.13, 0.18, 0.04)
  }
  box(ports, gun, 0, 12.1, -10.358, 1.53, 1.46, 0.134)
  box(ports, dark, 0, 12.25, -10.438, 1.29, 0.923, 0.053)
  box(ports, dark, 0, 11.68, -10.438, 0.65, 0.38, 0.053)
  for (let j = 0; j < 8; j++)
    box(ports, '#c8a367', (j - 3.5) * 0.149, 12.56, -10.474, 0.057, 0.24, 0.025)
  box(ports, metal, 0, 15.62, -10.353, 1.71, 0.78, 0.147, 0.073)
  box(ports, dark, 0, 15.62, -10.445, 1.5, 0.59, 0.07, 0.032)
  box(ports, gun, 0, 15.68, -10.486, 1.1, 0.083, 0.036)
  box(ports, black, 0, 4.21, -10.351, 2.11, 1.22, 0.142, 0.07)
  for (let s of [-1, 1]) {
    cyl(ports, dark, s * 0.447, 4.21, -10.45, 0.475, 0.136, 'z', 20)
    cyl(ports, metal, s * 0.447, 4.21, -10.524, 0.086, 0.067, 'z', 12)
    for (let y of [2.94, 17.54]) cyl(ports, gun, s * 0.94, y, -10.37, 0.117, 0.113, 'z', 10)
  }
  pack(ports)
}
export function console5(g, unused, conf = {}) {
  const disc = conf.psEdition === 'disc'
  const root = group(g, disc ? 'PS5 Slim · 光驱版' : 'PS5 Slim · 数字版', disc ? -0.8 : 0, foot, 0)
  root.userData.tip = 'ps'
  const core = shellPart(root, 'psCore', '黑色主机体')
  box(core, graphite, 0, 17.71, -0.24, 4.64, 34.81, 19.58, 0.77, 3)
  for (let s of [-1, 1]) {
    box(core, '#21252e', s * 2.33, 22.96, -0.11, 0.37, 0.82, 19.62, 0.109)
    for (let upper of [false, true]) {
      const plate = shellPart(
        root,
        'ps' + (s < 0 ? 'L' : 'R') + (upper ? 'Top' : 'Bottom'),
        (s < 0 ? '左' : '右') + (upper ? '上亮面侧盖' : '下磨砂侧盖'),
      )
      cover(plate, s, upper, disc && s === 1 && !upper)
      if (disc && s === 1 && !upper) discSlot(plate)
    }
  }
  fore(core)
  frontPanel(shellPart(root, 'psFront', '前置接口和电源键'))
  rear(root)
  const stand = shellPart(g, 'psStand', '金属圆环竖放支架')
  patch(stand, 0, 0, 21, 24)
  cyl(stand, black, 0, 0.31, 0, 4.39, 0.62, 'y', 48, 4.52)
  cyl(stand, graphite, 0, 0.62, 0, 3.86, 0.36, 'y', 48)
  for (const t of [0.235, 0.36]) roundel(stand, t < 0.3 ? gun : metal, 0, t, 0, 7.13, 0.171, 'y')
  for (let j = 0; j < 4; j++) {
    const angle = 0.25 * PI + j * 0.5 * PI
    box(
      stand,
      gun,
      5.42 * Math.cos(angle),
      0.278,
      5.42 * Math.sin(angle),
      3.66,
      0.23,
      0.55,
      0.097,
    ).rotation.y = -angle
  }
  pack(stand)
}
export const psPoint = (g, kind) => [
  g.psEdition === 'disc' ? -0.8 : 0,
  foot + (kind === 'hdmi' ? 15.62 : 4.21),
  -10.48,
]

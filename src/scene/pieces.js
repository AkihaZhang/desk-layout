import { ax3000t } from './ax3000t.js'
import { digitalAccessory } from './gear.js'
import * as T from 'three'
import {
  PI,
  V,
  make,
  mat,
  meshMat,
  group,
  pack,
  patch,
  part,
  box,
  cyl,
  roundel,
  pipe,
  surface,
  seeded,
  edgeb,
  ivory,
  trim,
  linen,
} from './parts.js'
import { variants, label, chair } from '../model/space.js'

const cherry = make('#cc2d30', { roughness: 0.32 }),
  lip = make('#ea4141', { roughness: 0.35 })
const legs = make('#2b2e33', { roughness: 0.43, metalness: 0.17 }),
  chrome = make('#afb5b9', { roughness: 0.27, metalness: 0.35 })
const wood = surface('floorshelf', '#ceb69a', 6),
  nut = surface('walnut', '#674c40', 7),
  darknut = surface('cocoa', '#44302c', 6)
const sun = make('#fff8e8', { emissive: 0xffdb99, emissiveIntensity: 1.13 })
const peridot = make('#8affdb', { emissive: 0x48c69a, emissiveIntensity: 1.1 })
const weaveDark = meshMat('mesh-back', '#44505a', '#151e26', [68, 72], 0.39),
  weaveLight = meshMat('mesh-mist', '#c4c5be', '#697776', [70, 80], 0.37)
function bar(par, m, a, b, r, t = r, n = 12) {
  const start = V(...a),
    end = V(...b),
    mid = start.clone().lerp(end, 0.5),
    axis = end.clone().sub(start)
  const ob = cyl(par, m, mid.x, mid.y, mid.z, t, axis.length(), 'y', n, r)
  ob.quaternion.setFromUnitVectors(V(0, 1, 0), axis.normalize())
  return ob
}
function face(g, m, n, k, fn) {
  const p = [],
    idx = [],
    uv = []
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / k
      p.push(...fn(u, v))
      uv.push(u, v)
      if (i && j) {
        const a = j * (n + 1) + i
        idx.push(a - n - 2, a - n - 1, a, a - n - 2, a, a - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  m.side = T.DoubleSide
  return part(g, geo, m)
}
function red(g) {
  box(g, cherry, 0, 42.48, 0, 32, 4.8, 32, 2.15, 4)
  box(g, lip, 0, 44.78, 0, 30.2, 0.45, 30.2, 0.21, 2)
  cyl(g, '#d93133', 0, 44.986, 0, 11.58, 0.06, 'y', 56)
  roundel(g, '#bb2727', 0, 45, 0, 11.47, 0.14, 'y')
  cyl(g, '#9a2a2c', 0, 45.057, 0, 0.9, 0.08)
  for (let i = 0; i < 3; i++) {
    const t = (i * PI * 2) / 3 + 0.23
    const a = box(g, '#db4346', 5.6 * Math.cos(t), 45.04, 5.6 * Math.sin(t), 10.4, 0.12, 0.28, 0.05)
    a.rotation.y = -t
  }
  for (const sign of [-1, 1])
    for (const j of [-1, 1]) {
      const b = box(g, cherry, sign * 14.24, 20.82, j * 14.24, 4.8, 41.42, 4.8, 1.35, 3)
      b.rotation.x = -0.091 * j
      b.rotation.z = 0.091 * sign
      box(g, lip, 15.87 * sign, 1.03, 15.87 * j, 4.3, 2, 4.3, 0.69, 2)
      cyl(g, '#ca2930', sign * 12.4, 45.025, j * 12.4, 1.48, 0.04, 'y', 18)
    }
  for (let i of [-1, 1]) {
    box(g, cherry, 0, 13.05, i * 15.21, 29, 4, 2.4, 1, 3)
    box(g, cherry, i * 15.21, 13.05, 0, 2.4, 4, 29, 1, 3)
    box(g, cherry, 0, 38.52, i * 13.75, 27, 6.5, 3, 1.43, 3)
    box(g, cherry, i * 13.75, 38.52, 0, 3, 6.5, 27, 1.43, 3)
  }
}
function timber(g, kind) {
  const bench = kind === 'bench',
    round = kind === 'stool',
    w = variants[kind][1],
    h = variants[kind][3],
    d = variants[kind][2],
    m = round ? wood : darknut
  if (round) cyl(g, m, 0, h - 1.6, 0, w / 2, 3.2, 'y', 48)
  else {
    box(g, m, 0, h - 2, 0, w, 3.9, d, 0.82, 3)
    box(g, bench ? '#333238' : nut, 0, h - 1.3, 0, w - 0.85, 2.64, d - 0.88, 1.29, 4)
    if (!bench) box(g, darknut, 0, h - 0.28, 0, w - 3.6, 0.62, d - 3.55, 0.29, 2)
    else
      for (const i of [-1, 1]) for (const j of [-1, 1]) cyl(g, edgeb, i * 10, h + 0.04, j * 6, 0.7, 0.08)
  }
  const dx = round ? 9 : w / 2 - 2.45,
    dz = round ? 9 : d / 2 - 2.45
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      if (round) bar(g, m, [i * 11, 0, j * 11], [i * dx, h - 3, j * dz], 1.41, 2.1)
      else box(g, m, dx * i, (h - 3.5) / 2, dz * j, 3.28, h - 3.5, 3.28, 0.37, 2)
    }
    box(g, m, 0, h * 0.27, dz * i, dx * 2 + 1, 2, 1.94, 0.37)
    box(g, m, dx * i, h * 0.26, 0, 1.94, 2, dz * 2 + 1, 0.34)
  }
}
function ergonomic(g, o) {
  const grey = o.kind === 'mist',
    frame = grey ? make('#e4e3dc', { roughness: 0.45 }) : legs,
    seat = grey ? '#aeb3af' : '#38424a',
    mesh = grey ? weaveLight : weaveDark
  const h = variants[o.kind][3],
    sit = ((o.sit || 46) * h) / o.h,
    arm = ((o.arm || 65) * h) / o.h
  for (let k = 0; k < 5; k++) {
    const foot = group(g, '椅脚')
    foot.rotation.y = (2 * PI * k) / 5 + 0.14
    bar(foot, frame, [0, 12, 0], [0, 7.92, 28.65], 3, 1.72, 10)
    box(foot, frame, 0, 8.1, 27.6, 4.5, 3.24, 6.4, 1.37, 3)
    cyl(foot, legs, 0, 5.52, 29.95, 1.13, 3.4)
    for (const i of [-1, 1]) {
      cyl(foot, edgeb, i * 1.22, 3.24, 29.24, 3.15, 1.82, 'x')
      cyl(foot, frame, i * 2.18, 3.24, 29.24, 2.29, 0.13, 'x')
      cyl(foot, chrome, i * 2.28, 3.24, 29.24, 0.55, 0.16, 'x')
    }
    pack(foot)
  }
  cyl(g, frame, 0, 16, 0, 4.36, 15, 'y', 28, 3.7)
  cyl(g, chrome, 0, (22 + sit - 6) / 2, 0, 2.22, sit - 28)
  cyl(g, frame, 0, sit - 7.4, 0, 5.8, 6)
  box(g, legs, 0, sit - 7, -1, 24, 5.12, 26, 2)
  box(g, frame, 0, sit - 5, -1.7, 49.1, 4.5, 43, 2.2, 4)
  box(g, seat, 0, sit - 2.64, -2.2, 50.2, 5.34, 44.61, 2.64, 5)
  const back = (v, u) => [
    u * (22.2 + 1.3 * Math.cos(v * 4.3) - 2.3 * Math.pow(v, 5)),
    sit + 3 + v * (h - sit - 24) + 1.6 * (1 - u * u) * Math.pow(v, 4),
    20.8 + v * 7.4 - 5 * Math.exp(-(((v - 0.26) * 5.7) ** 2)) - 3.4 * u * u,
  ]
  const bands = [
    [0.02, 0.36],
    [0.4, 0.98],
  ]
  for (const [bottom, top] of bands) {
    face(g, mesh, 28, 17, (u, v) => back(bottom + (top - bottom) * v, u * 2 - 1))
    for (const s of [-1, 1])
      pipe(
        g,
        frame,
        Array.from({ length: 14 }, (_, i) => back(bottom + ((top - bottom) * i) / 13, s)),
        1.35,
        2,
      )
    for (const v of [bottom, top])
      pipe(
        g,
        frame,
        Array.from({ length: 14 }, (_, i) => back(v, (i * 2) / 13 - 1)),
        1.22,
        2,
      )
  }
  pipe(
    g,
    frame,
    [
      [0, sit - 7, 6],
      [0, sit - 7, 21],
      [0, sit + 1, 27],
      [0, sit + 14, 24],
      [0, h - 39, 30],
      [0, h - 19, 29],
    ],
    2.65,
  )
  for (const i of [-1, 1]) {
    pipe(
      g,
      frame,
      [
        [0, sit + 3, 26],
        [i * 9, sit + 13, 26],
        [i * 18, h - 32, 25],
      ],
      1.78,
    )
    bar(g, frame, [i * 16, sit - 7, 3], [i * 27, sit - 3, 4], 2.5, 2.25)
    box(g, frame, i * 27.6, (arm + sit - 7) * 0.5, 3, 4.33, arm - sit + 3, 6, 1.04, 2)
    box(g, grey ? '#a0a6a2' : '#35393a', i * 27.52, arm - 1.65, -0.5, 7.8, 3.39, 23.96, 1.62, 4)
  }
  bar(g, frame, [0, h - 22, 29], [0, h - 6.2, 26], 2.2, 1.8)
  const neck = group(g, '头枕', 0, h - 8, 23.6)
  neck.rotation.x = -0.24
  box(neck, frame, 0, 0, 1.1, 30, 14.3, 4.4, 2.12, 4)
  box(neck, seat, 0, 0, -0.65, 30.4, 14.4, 5.1, 2.46, 4)
  for (let j = -5; j <= 5; j++) box(neck, frame, j * 2.36, 0, -3.2, 0.06, 8, 0.045)
  cyl(g, chrome, 18, sit - 8, -5, 0.56, 19, 'x')
  box(g, legs, 26, sit - 8, -5, 4, 1.95, 8, 0.8)
  pack(neck)
}
function router(g, k) {
  if (k === 'antenna') {
    ax3000t(g)
  } else if (k === 'disk') {
    cyl(g, trim, 0, 2.7, 0, 9.5, 3, 'y', 56, 8.4)
    cyl(g, ivory, 0, 1.22, 0, 8.4, 1.8, 'y', 56, 7.6)
    for (let y of [0.35, 4.25]) roundel(g, peridot, 0, y, 0, 4.46, 0.13, 'y')
  } else {
    cyl(g, '#848b92', 0, 1, 0, 5.63, 1.7)
    cyl(g, ivory, 0, 9.25, 0, 5.92, 16.95, 'y', 48)
    roundel(g, peridot, 0, 17.57, 0, 5.45, 0.2, 'y')
    cyl(g, '#e9e7e0', 0, 17.84, 0, 5.4, 0.32)
  }
}
function fixture(g, k, on) {
  const metal = make('#6f747a', { metalness: 0.3, roughness: 0.36 }),
    light = on ? sun : linen
  if (k === 'flat') {
    cyl(g, metal, 0, 5, 0, 24, 5, 'y', 68)
    cyl(g, light, 0, 2.3, 0, 23.35, 4.2, 'y', 68)
  } else {
    box(g, metal, 0, 42, 0, 56, 3.6, 6.85, 0.9)
    for (const [x, y, r] of [
      [-14, 15, 18.5],
      [7, 22, 18],
      [21, 3, 9.1],
    ]) {
      for (const t of [-1, 1]) bar(g, chrome, [x, 41, t * 2.05], [x, y, t * r], 0.095)
      roundel(g, metal, x, y, 0, r, 1.36, 'y')
      roundel(g, light, x, y - 0.78, 0, r, 1.25, 'y')
      if (on) roundel(g, light, x, y - 0.18, 0, r + 1.28, 0.16, 'y')
    }
  }
}
function storage(g, k) {
  const [, w, d, h] = variants[k],
    oak = k === 'cart' ? trim : wood
  if (k === 'ledge') {
    box(g, wood, 0, h - 0.94, 0, w, 1.88, d, 0.32)
    for (let s of [-1, 1]) {
      box(g, linen, s * 13, 4.3, -d / 2 + 1.35, 2.4, 8.6, 2.7, 0.28)
      bar(g, trim, [s * 13, 1.5, -d / 2 + 1.8], [s * 13, h - 2.2, d / 2 - 4], 0.85)
    }
    return
  }
  box(g, oak, 0, h - 1, 0, w, 2, d, 0.32)
  if (k === 'shelf') {
    box(g, wood, 0, 12.5, 0, w - 3, 1.5, d - 4, 0.28)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        bar(
          g,
          nut,
          [i * (w * 0.5 - 2), 0, j * (d * 0.5 - 2)],
          [i * (w * 0.5 - 3), h - 2, j * (d * 0.5 - 3)],
          1.28,
          1.68,
        )
    return
  }
  for (let side of [-1, 1]) box(g, oak, side * (w / 2 - 0.88), h / 2, 0, 1.76, h - 2, d - 0.2, 0.23)
  box(g, oak, 0, h * 0.5, -d / 2 + 0.72, w - 3, h - 3, 1.4)
  box(g, oak, 0, 3.27, 0, w - 3, 3.7, d - 0.6)
  if (k === 'rack') {
    const rand = seeded(444)
    for (let j = 0; j < 4; j++) {
      const y = j * 36.1 + 5.14
      if (j) box(g, wood, 0, y - 1, 0, w - 3, 2, d - 0.42, 0.19)
      const papers = ['#8f5153', '#b3aa97', '#d1c4ae', '#7f9585', '#eee9dc', '#3f4950', '#ade1da']
      let x = j % 2 ? -30 : -9
      for (let n = 0; n < 10; n++) {
        const ww = rand() * 3 + 1.66,
          hh = rand() * 9 + 18,
          z = 3 - rand() * 1.32
        box(g, papers[(n + j) % 7], x + ww / 2, y + hh / 2, z, ww, hh, 18, 0.16)
        box(g, linen, x + ww / 2, y + hh - 5, z + 9.07, ww * 0.74, 0.53, 0.16)
        x += ww + 0.24
      }
      if (j !== 2) {
        const x = j % 2 ? 21 : -23
        box(g, '#b2bab3', x, y + 8.7, 1, 21, 17.3, 22, 0.72)
        box(g, '#636c6f', x, y + 12.1, 12.06, 5, 1.5, 0.16)
      }
    }
  } else if (k === 'cart') {
    for (let j = 0; j < 3; j++) {
      const y = 4.5 + ((j + 0.5) * (h - 7)) / 3
      box(g, ivory, 0, y, d / 2 - 1.2, w - 4, (h - 7) / 3 - 0.42, 2.1, 0.23)
      box(g, '#777d7d', 0, y + 3, d * 0.5, 10.4, 0.76, 1.97, 0.29)
    }
  } else
    for (let s of [-1, 1]) {
      box(g, wood, (s * (w - 3.8)) / 4, h / 2 + 1.24, d / 2 - 0.95, (w - 4.7) / 2, h - 7.5, 1.8, 0.16)
      cyl(g, '#66554b', s * 3, h * 0.65, d * 0.5, 1.04, 1.9, 'z')
    }
}
function plant(g, big) {
  const rand = seeded(234)
  const t = big ? 9 : 3.86,
    h = big ? 78 : 20,
    w = big ? 17 : 6.4
  cyl(g, '#d9cec0', 0, t, 0, t * 1.21, 2 * t, 'y', 36, t * 0.89)
  roundel(g, ivory, 0, 1.98 * t, 0, t * 1.15, 0.1 * t, 'y')
  cyl(g, '#4a382d', 0, 1.98 * t, 0, t * 1.06, 0.24)
  const leaf = ['#386956', '#61826a', '#799960', '#577f58', '#406048'].map(c => mat(c))
  for (let i = 0; i < 19; i++) {
    let a = i * 2.4,
      l = i / 19
    let x = w * (0.25 + 0.69 * l) * Math.cos(a),
      z = w * (0.25 + 0.66 * l) * Math.sin(a),
      y = h * (0.94 - 0.48 * l + rand() * 0.06)
    const ob0 = V(x * 0.22, 2 * t, z * 0.32),
      ob1 = V(x * 0.63, y * 0.94, z * 0.63)
    bar(g, leaf[i % 4], ob0.toArray(), ob1.toArray(), t * 0.037, t * 0.024, 6)
    face(g, leaf[i % 5], 6, 9, (u, v) => {
      const b = u * 2 - 1,
        j = Math.sin(PI * v),
        r = w * 0.235 * b * Math.pow(Math.max(0, j), 0.65)
      return [
        ob1.x + (x - ob1.x) * v + Math.sin(a) * r,
        ob1.y + (y - ob1.y) * v + w * 0.38 * j - r * b * 0.4,
        ob1.z + (z - ob1.z) * v - Math.cos(a) * r,
      ]
    })
  }
}
function accessory(g, k, r) {
  if (k === 'pot' || k === 'plant') {
    plant(g, k === 'pot')
    return
  }
  if (k === 'floorLamp') {
    cyl(g, legs, 0, 1.26, 0, 14, 2.49, 'y', 48)
    cyl(g, legs, 0, 77, 0, 1.13, 152)
    const fabric = make('#f7e9cc', { emissive: 0xffd18b, emissiveIntensity: r.lightOn ? 0.57 : 0 })
    cyl(g, fabric, 0, 152.5, 0, 11, 27, 'y', 44, 17)
    roundel(g, '#aea69b', 0, 139, 0, 17, 0.32, 'y')
    roundel(g, '#b69673', 0, 166, 0, 11, 0.21, 'y')
  } else if (k === 'carpet') {
    box(g, '#a2a699', 0, 0.47, 0, 130, 0.83, 85, 0.36)
    box(g, '#ede4d3', 0, 0.79, 0, 126, 0.23, 81, 0.1)
    box(g, '#b1b9a9', 0, 0.92, 0, 123, 0.09, 78, 0.038)
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++) box(g, '#ded9c9', 0, 1.02, (36 - j * 1.93) * s, 119, 0.08, 0.36)
    for (let s of [-1, 1])
      for (let j = -32; j <= 32; j++) box(g, '#ddd1bb', 65 * s, 0.4, j * 1.25, 3.9, 0.41, 0.47)
  } else if (k === 'cup') {
    cyl(g, '#69817c', -0.4, 6, 0, 4.16, 12, 'y', 36, 3.91)
    roundel(g, linen, -0.4, 12.15, 0, 4.08, 0.21, 'y')
    cyl(g, '#563223', -0.4, 12.05, 0, 3.92, 0.08)
  } else if (k === 'book') {
    for (let j = 0; j < 3; j++) {
      const p = group(g, '书', 0, j * 2.31, 0),
        c = ['#3c505e', '#a57553', '#90b0a3'][j]
      box(p, c, 0, 1.14, 0, 17.66, 2.28, 24.1, 0.24)
      box(p, linen, 0.3, 1.14, 0.16, 17.18, 1.92, 24.01, 0.08)
      p.rotation.y = 0.025 - j * 0.032
    }
  } else if (k === 'headphones') {
    const pts = Array.from({ length: 22 }, (_, i) => [
      8.87 * Math.cos((i * PI) / 21),
      3.81,
      1.1 - 8.94 * Math.sin((i * PI) / 21),
    ])
    pipe(g, legs, pts, 0.91, 2)
    for (let j of [-1, 1]) {
      cyl(g, edgeb, 6.64 * j, 3.94, 4.44, 3.85, 4.86, 'x', 30)
      cyl(g, chrome, 8.93 * j, 3.94, 4.44, 3.2, 0.78, 'x')
      roundel(g, legs, 4.14 * j, 3.94, 4.44, 3.05, 0.85, 'x')
    }
  } else storage(g, k)
}
export function piece(o, r) {
  const g = group(null, label(o)),
    kind = o.kind,
    [, w, d, h, t] = variants[kind]
  if (kind === 'red') red(g)
  else if (chair(o)) ergonomic(g, o)
  else if (t === 'seat') timber(g, kind)
  else if (t === 'ap') router(g, kind)
  else if (t === 'lamp') fixture(g, kind, r.lightOn)
  else if (!digitalAccessory(g, kind)) accessory(g, kind, r)
  pack(g)
  g.scale.set(o.w / w, o.h / h, o.d / d)
  if (t !== 'lamp' && kind !== 'carpet' && !o.wall) patch(g, 0, 0, 1.63 * w, d * 1.72, 0.092, 0.36)
  return g
}
export { face, bar }

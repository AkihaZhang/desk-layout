import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { drawDesktop } from './desktop.js'

export const V = (...a) => new T.Vector3(...a),
  PI = Math.PI
const mats = new Map(),
  textures = new Map()
export const make = (color, opts = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.73, metalness: 0, ...opts })
export function mat(k) {
  if (k?.isMaterial) return k
  if (!mats.has(k)) mats.set(k, make(k))
  return mats.get(k)
}
export function canvasTexture(name, w, h, fn, repeat = null) {
  if (textures.has(name)) return textures.get(name)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  fn(ctx, w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(...repeat)
  }
  textures.set(name, t)
  return t
}
export function seeded(a = 7338) {
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0
    return a / 4294967296
  }
}
export function surface(name, color, detail = 11) {
  const id = 'surf' + name + color
  if (mats.has(id)) return mats.get(id)
  const t = canvasTexture(id, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    const rand = seeded(37)
    if (detail >= 3) {
      const body = ctx.getImageData(0, 0, w, h),
        a = body.data
      const phase = rand() * 68
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4
          const z =
            y +
            3 * Math.sin(x * 0.014 + y * 0.015) +
            2.7 * Math.sin(x * 0.024 + y * 0.053) +
            Math.sin(x / 57 - y / 41) * 2
          const wave =
            Math.sin(z * 0.83 + Math.sin(z * 0.19) * 1.5 + phase) +
            0.75 * Math.sin(z * 2.39 + Math.sin(y * 0.092)) +
            0.91 * Math.cos(z * 0.115) +
            0.55 * Math.cos(z * 0.047 + x * 0.005)
          for (let j = 0; j < 3; j++) a[p + j] += wave * detail * 0.35 + (rand() - 0.5) * 3
        }
      ctx.putImageData(body, 0, 0)
    }
    for (let j = 0; j < 10000; j++) {
      let y = rand() * 512,
        x = rand() * 512
      ctx.fillStyle = 'rgba(67,47,31,' + (rand() * detail) / 255 + ')'
      ctx.fillRect(x, y, rand() * 50 + 1, rand() * 1.6 + 0.12)
    }
    for (let j = 0; j < 3200; j++) {
      ctx.fillStyle = 'rgba(255,255,255,' + rand() * 0.12 + ')'
      ctx.fillRect(rand() * w, rand() * h, rand() * 21, rand() + 0.16)
    }
  })
  let m = make(0xffffff, { map: t, roughness: 0.76 })
  mats.set(id, m)
  return m
}
export function meshMat(name, base, dot, num, r = 0.26) {
  if (mats.has(name)) return mats.get(name)
  const t = canvasTexture(
    name,
    64,
    64,
    (c, w, h) => {
      c.fillStyle = base
      c.fillRect(0, 0, w, h)
      c.fillStyle = dot
      c.beginPath()
      c.arc(w / 2, h / 2, w * r, 0, PI * 2)
      c.fill()
    },
    num,
  )
  const m = make(0xffffff, { map: t, roughness: 0.53 })
  mats.set(name, m)
  return m
}
export function panorama() {
  const id = 'Windows 10 · Windows Light'
  if (mats.has(id)) return mats.get(id)
  const map = canvasTexture(id, 1440, 810, drawDesktop)
  const m = new T.MeshBasicMaterial({
    map,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1.2,
    polygonOffsetUnits: -1,
  })
  m.name = id
  map.name = id
  mats.set(id, m)
  return m
}
export function group(parent, name = '', x = 0, y = 0, z = 0) {
  let a = new T.Group()
  a.name = name
  a.position.set(x, y, z)
  if (parent) parent.add(a)
  return a
}
export function part(g, geometry, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geometry, mat(m))
  a.position.set(x, y, z)
  a.castShadow = !a.material.transparent
  a.receiveShadow = true
  g.add(a)
  return a
}
export function box(g, m, x, y, z, w, h, d, r = 0, segments = 1) {
  const geo = r
    ? new RoundedBoxGeometry(w, h, d, segments, Math.min(w * 0.49, h * 0.49, d * 0.49, r))
    : new T.BoxGeometry(w, h, d)
  return part(g, geo, m, x, y, z)
}
export function panel(g, m, x, y, z, w, h, axis = 'z') {
  const a = part(g, new T.PlaneGeometry(w, h), m, x, y, z)
  if (axis === 'x') a.rotation.y = PI * 0.5
  if (axis === '-x') a.rotation.y = -PI * 0.5
  if (axis === 'y') a.rotation.x = -PI * 0.5
  if (axis === '-z') a.rotation.y = PI
  a.castShadow = false
  return a
}
export function cyl(g, m, x, y, z, r, h, axis = 'y', n = 32, r2 = r) {
  const a = part(g, new T.CylinderGeometry(r, r2, h, n), m, x, y, z)
  if (axis === 'z') a.rotation.x = PI / 2
  else if (axis === 'x') a.rotation.z = -PI / 2
  else if (axis === '-x') a.rotation.z = PI / 2
  else if (axis === '-z') a.rotation.x = -PI / 2
  return a
}
export function roundel(g, m, x, y, z, r, d, axis = 'z') {
  const obj = part(g, new T.TorusGeometry(r, d, 8, 40), m, x, y, z)
  if (axis === 'y') obj.rotation.x = PI / 2
  else if (axis === 'x') obj.rotation.y = PI / 2
  return obj
}
export function ball(g, m, x, y, z, a, b, c, n = 22) {
  const o = part(g, new T.SphereGeometry(1, n, 12), m, x, y, z)
  o.scale.set(a, b, c)
  return o
}
export function pipe(g, m, points, r = 0.16, n = 5) {
  const v = points.map(i => V(...i)),
    line = new T.CatmullRomCurve3(v, false, 'centripetal')
  return part(g, new T.TubeGeometry(line, Math.max(6, n * (points.length - 1)), r, 7, false), m)
}
export function patch(g, x, z, w, d, y = 0.032, alpha = 0.34) {
  const id = 'contact' + alpha
  if (!mats.has(id)) {
    let t = canvasTexture('ao', 128, 128, (ctx, w, h) => {
      const p = ctx.createImageData(w, h)
      for (let i = 0; i < w * h; i++) {
        const x = Math.abs((i % w) / 64 - 1),
          z = Math.abs(Math.floor(i / w) / 64 - 1),
          e = Math.pow(x ** 5 + z ** 5, 0.2)
        p.data.set([52, 37, 28, Math.round(255 * Math.pow(Math.max(0, 1 - e ** 2), 2.4))], i * 4)
      }
      ctx.putImageData(p, 0, 0)
    })
    const m = new T.MeshBasicMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      opacity: alpha,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
    m.userData.patch = true
    mats.set(id, m)
  }
  let a = panel(g, mats.get(id), x, y, z, w, d, 'y')
  a.castShadow = false
  return a
}
export function pack(g) {
  const rows = new Map()
  for (const a of [...g.children]) {
    if (!a.isMesh || Array.isArray(a.material) || a.userData.layer) continue
    let k = a.material.id + '_' + a.castShadow
    if (!rows.has(k)) rows.set(k, [])
    rows.get(k).push(a)
  }
  for (const row of rows.values()) {
    if (row.length < 2) continue
    let b = []
    for (const a of row) {
      a.updateMatrix()
      let geo = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone()
      geo.applyMatrix4(a.matrix)
      if (!geo.attributes.uv)
        geo.setAttribute(
          'uv',
          new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2),
        )
      geo.clearGroups()
      b.push(geo)
      a.removeFromParent()
      a.geometry.dispose()
    }
    let geo = mergeGeometries(b, false)
    const joined = part(g, geo, row[0].material)
    joined.castShadow = row[0].castShadow
    for (let o of b) o.dispose()
  }
  return g
}
export function release(g) {
  if (!g) return
  g.removeFromParent()
  g.traverse(o => {
    if (o.userData.borrow) return
    if (o.geometry) o.geometry.dispose()
    if (o.material?.userData?.dynamic) o.material.dispose()
  })
}
export const black = '#222930',
  edgeb = '#151920',
  ivory = '#fafafa',
  darker = '#363c46',
  trim = '#d6d9d6',
  linen = '#efeee9',
  silver = make('#bcc1c4', { metalness: 0.38, roughness: 0.41 })

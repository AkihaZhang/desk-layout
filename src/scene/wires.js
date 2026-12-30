import * as T from 'three'
import { deviceScale, base, COLORS, clamp, round, boreGeometry } from '../model/state.js'
import { V, group, pack, box, part, release } from './parts.js'
import { psPoint } from './slim.js'

// Reuse curves when only a different device is moving. The cache is bounded
// so dragging through many distinct positions cannot retain old routes.
const curves = new Map(),
  wireIndex = new WeakMap()
export function smoothed(coords) {
  const k = JSON.stringify(coords)
  if (curves.has(k)) return curves.get(k)
  const v = coords.map(p => V(...p)).filter((pt, i, z) => !i || pt.distanceTo(z[i - 1]) > 0.08)
  const path = new T.CurvePath()
  let last = v[0]
  for (let i = 1; i < v.length - 1; i++) {
    const x = v[i],
      d1 = x.distanceTo(v[i - 1]),
      d2 = x.distanceTo(v[i + 1]),
      r = Math.min(2.8, d1 * 0.34, d2 * 0.34)
    if (r < 0.01) continue
    const a = x.clone().lerp(v[i - 1], r / d1),
      b = x.clone().lerp(v[i + 1], r / d2)
    if (last.distanceTo(a) > 0.004) path.add(new T.LineCurve3(last, a))
    if (a.distanceTo(b) > 0.04) path.add(new T.QuadraticBezierCurve3(a, x, b))
    last = b
  }
  if (last.distanceTo(v[v.length - 1]) > 0.01) path.add(new T.LineCurve3(last, v[v.length - 1]))
  if (curves.size >= 96) curves.delete(curves.keys().next().value)
  curves.set(k, path)
  return path
}
export function wirePaths(s, g, route, network = false) {
  let list = []
  const { pc, strip, ps, screen, bar, left, right, hub, keyboard, mouse } = s.poses
  const w = g.w,
    d = g.d,
    h = g.h,
    under = !pc.top,
    st = strip.x,
    sz = strip.z,
    post = g.plug,
    ph = g.plugH || h + 18,
    py = base(s, g, 'pc'),
    ix = clamp(g.pass, 6, w - 6),
    pZ = 5.4
  const gap = g.displayH - Math.min(g.displayH - 3.4, (35.88 * g.m) / 61.43)
  const socketY = h + gap + 5.1,
    socketZ = screen.z + 2.06 - g.displayD
  const wallFace = (g.wallZ || 0) + (g.mount?.t || 0)
  const rear = Math.max(wallFace + 0.82, 3.3, Math.min(7.1, screen.z + g.footD / 2 - g.totalD - 1.4))
  // Anchor wires in the same local frame and scale as their physical devices.
  const scales = Object.fromEntries(Object.keys(s.poses).map(k => [k, deviceScale(k, g)]))
  const port = (k, x, y, z) => {
    const p = s.poses[k],
      a = (p.rot * Math.PI) / 2,
      [sx, sy, sz] = scales[k]
    return [
      p.x + x * sx * Math.cos(a) + z * sz * Math.sin(a),
      base(s, g, k) + y * sy,
      p.z - x * sx * Math.sin(a) + z * sz * Math.cos(a),
    ]
  }
  const toStrip = n => port('strip', -14 + n * 4.96, 3.36, 0)
  const stripEdge = st - 17.5 * scales.strip[0]
  const add = (name, type, pts, extra = 20, desc = '', optional = false) => {
    const curve = smoothed(pts),
      length = Math.ceil(curve.getLength())
    if (!Number.isFinite(length) || length < 1) return
    list.push({ name, type, pts, curve, length, extra, desc, optional })
  }
  const pwr = (n, x, z, y = h + 2, off = 0) => {
    const t = toStrip(n),
      pathZ = Math.max(2.9, Math.min(3.64 + off, z - 1.6))
    return [
      [x, y, z],
      [x, y, pathZ],
      [x, h + 5.6 + off, pathZ],
      [t[0], h + 5.6 + off, pathZ],
      [t[0], h + 6.6, t[2]],
      t,
    ]
  }
  if (!g.remotePlug)
    add(
      '墙插 → 插排',
      'power',
      [
        [post + 4.32, ph - 1.18, wallFace + 5.34],
        [post + 4.32, ph - 2.1, wallFace + 6.36],
        [post + 5.5, ph - 5, rear],
        [stripEdge - 2.5, h + 12.8, rear],
        [stripEdge - 2.5, h + 2, 6],
        port('strip', -17.5, 1.55, 0),
      ],
      15,
      '沿屏幕后侧收好，插排直接接墙插。',
    )
  add(
    '显示器电源',
    'power',
    [[screen.x - 6.62, socketY, socketZ], ...pwr(2, screen.x - 6.62, socketZ, socketY - 2.2, 0.65)],
    20,
    '留出调整屏幕角度的活动量。',
  )
  if (s.ps) {
    const [ax, ay, az] = port('ps', ...psPoint(g, 'power')),
      [dx, dy, dz] = port('ps', ...psPoint(g, 'hdmi'))
    const bend = Math.max(2.7, Math.min(dz - 3.5, 10.2))
    add('PS5 电源', 'power', pwr(0, ax, az, ay, 1.62), 20, '从主机背部沿桌后边缘走。')
    add(
      'PS5 → HDMI',
      'display',
      [
        [dx, dy, dz],
        [dx, dy, bend],
        [dx, h + 8.1, bend - 1.1],
        [screen.x - 4.4, h + 8.1, bend - 1.1],
        [screen.x - 4.4, socketY - 2.1, socketZ],
        [screen.x - 4.4, socketY, socketZ],
      ],
      20,
      '优先用现有 HDMI 线，接显示器 HDMI 输入。',
    )
  }
  const main = s.audio === 'bar' ? bar : right
  const [mainX, ay, az] = s.audio === 'bar' ? port('bar', 8, 2.4, -2.7) : port('right', 1.9, 5.6, -7.35)
  const reliefX = mainX + 3.8
  if (s.audio === 'bar') {
    add(
      '条形音箱供电',
      'power',
      [
        [mainX, ay, az],
        [reliefX, ay, az],
        [reliefX, h + 1.4, az - 2],
        [reliefX, h + 1.4, Math.min(screen.z - 3, az - 4)],
        ...pwr(4, reliefX, Math.min(screen.z - 3, az - 4), h + 5.7, 1.16),
      ],
      22,
      '按独立电源适配器示意，按音箱铭牌供电。',
    )
    add(
      '3.5 mm → AUX',
      'sound',
      [
        [screen.x + 4.42, socketY, socketZ],
        [screen.x + 4.42, socketY - 2.1, socketZ],
        [screen.x + 4.42, h + 4, screen.z - 3],
        [screen.x + 4, h + 2.3, az - 1.1],
        [bar.x, ay, az],
      ],
      15,
      '沿显示器立柱到屏幕下方。',
    )
  } else {
    add('主音箱供电', 'power', pwr(4, mainX, az, ay, 2.9), 20, '右主箱接屏后插排，不依赖台式机开机。')
    add(
      '3.5 mm → AUX',
      'sound',
      [
        [screen.x + 4.42, socketY, socketZ],
        [screen.x + 4.42, socketY - 2.1, socketZ],
        [screen.x + 4.42, h + 10.5, 11.45],
        [main.x - 1.3 * scales.right[0], h + 10.5, 11.45],
        port('right', -1.3, 7.6, -7.35),
      ],
      20,
      '显示器耳机口接右主箱音频输入。',
    )
    add(
      '主箱 → 副箱',
      'sound',
      [
        port('right', 0, 3, -7.35),
        [right.x, h + 7.9, rear],
        [left.x, h + 7.9, rear],
        port('left', 0, 4.7, -7.4),
      ],
      15,
      '优先使用随箱连接线，从显示器底座后通过。',
      true,
    )
  }
  const usb = port('hub', 1.18, 0.9, 1.94)
  const rightHub = s.hub && hub.x >= screen.x + 11,
    dx = rightHub ? 1 : -1
  const [kx, ky, kz] = port('keyboard', s.audio === 'bar' ? (rightHub ? 17.15 : -15.7) : 0, 1.33, -6.72)
  const kbd = [
    [kx, ky, kz],
    [kx, ky, kz - 1.68],
    [screen.x + dx * 16.8, h + 0.8, kz - 1.68],
    [screen.x + dx * 16.8, h + 0.8, hub.z + 4.5],
  ]
  const mou = rightHub
    ? [
        port('mouse', 0, 1.4, -5.75),
        [mouse.x, h + 1.06, mouse.z - 5.75 * scales.mouse[2] - 2.35],
        [hub.x + 1.2, h + 0.95, hub.z + 4],
      ]
    : [
        port('mouse', 0, 1.4, -5.75),
        [mouse.x + 1.2, h + 1.2, mouse.z - 5.75 * scales.mouse[2] - 5.55],
        [screen.x + 16.8, h + 1.1, hub.z + 6],
        [screen.x + 16.8, h + 1.8, screen.z - 8],
        [screen.x + 16.8, h + 7, rear - 0.8],
        [hub.x - 6.7, h + 7, rear - 0.8],
        [hub.x - 6.7, h + 2.1, screen.z - 7],
        [hub.x - 6.7, h + 1.1, hub.z + 3.9],
        [hub.x + 1.18, h + 1.1, hub.z + 3.9],
      ]
  if (s.hub) {
    add(
      '键盘 → 集线器',
      'usb',
      [...kbd, port('hub', -1.13, 0.9, 1.94)],
      15,
      '可用原装线，多余线长松松收在屏后。',
      true,
    )
    add('鼠标 → 集线器', 'usb', [...mou, usb], 24, '按有线示例。用无线接收器时可省这根。', true)
  }
  const fromPC = (name, type, local, tail, i, extra, desc) => {
    if (under && route === 'none') return
    const start = port('pc', ...local),
      y = start[1],
      out = port('pc', local[0], local[1], -18.7 - 4.4 / scales.pc[2]),
      x = out[0],
      z = out[2],
      lane = 3.3 + i * 0.98
    let a = [start, out]
    if (!under) {
      let ox = x
      if (pc.rot === 2) ox = pc.x + (pc.x < w / 2 ? 13.4 : -13.4)
      a.push([ox, y, z], [ox, h + 6 + i, lane])
    } else {
      const dst = ix + (0.97 * i - 1.36)
      const xx = w + 0.6 + i * 0.33
      const ySide = g.u - 3.5 - i * 1.18,
        fz = d - g.setback + 0.63 + i * 0.26
      const xxIn = w - g.thick - 1.18 - i * 0.55,
        oz = 9.5 + i * 1.45
      const behind = clamp(4.1 + i * 0.76, 3, 7.25)
      const upper = g.u + 1.35 + i * 1.1
      const trunkX = clamp(
        pc.rot === 0
          ? pc.x + 2.8 + i * 0.94
          : pc.rot === 1
            ? pc.x - 25.8 + i * 0.93
            : pc.rot === 3
              ? pc.x + 23.3 + i * 0.92
              : pc.x + (pc.x < w / 2 ? 14 : -14) + i * 0.67,
        3.3,
        w - 3.3,
      )
      if (pc.rot === 2) a.push([trunkX, y, z])
      if (pc.rot === 1 || pc.rot === 3) a.push([trunkX, y, z])
      if (route === 'bore') {
        const cut = boreGeometry(g)
        const [vz, vy, R] = [
          [1.04, -0.26, 4],
          [-0.95, 0.27, 3.15],
          [0.08, 0.87, 3.65],
          [-0.62, -0.72, 4],
          [0.27, -0.66, 2.88],
        ][i]
        const portY = cut.y + vy,
          portZ = cut.z + vz,
          exit = w + 0.48
        const inside = w - g.thick - 3.24 + i * 0.53,
          deskX = w - 0.74 - i * 0.64,
          bendH = h - 1.23 + 0.06 * i
        const near = pc.rot === 0 && pc.x > w * 0.6
        const rearZ = Math.max(
          1.92,
          Math.min(portZ - 1.7, 6.05 + 0.98 * i, near ? pc.z - 18.5 * scales.pc[2] - 1 : 20),
        )
        const baseX = near ? clamp(pc.x + 3.4 + i * 1.34, 4, w - g.thick - 3) : trunkX
        a.push([baseX, y, rearZ])
        if (!near) {
          const pathY = g.u - 2.4 - i * 0.78
          a.push([baseX, pathY, rearZ], [inside, pathY, rearZ])
        } else a.push([baseX, portY, rearZ])
        a.push(
          [inside, portY, rearZ],
          [inside, portY, portZ],
          [w - g.thick - 0.5, portY, portZ],
          [exit, portY, portZ],
        )
        for (let j = 1; j <= 8; j++) {
          const u = (Math.PI * j) / 16
          a.push([exit + R * Math.sin(u), portY + R * (1 - Math.cos(u)), portZ])
        }
        a.push([exit + R, bendH, portZ])
        for (let j = 1; j <= 8; j++) {
          const u = (Math.PI * j) / 16
          a.push([exit + R * Math.cos(u), bendH + R * Math.sin(u), portZ])
        }
        a.push(
          [deskX, h + 1.65 + 0.1 * i, portZ],
          [deskX, h + 1.65 + 0.1 * i, Math.min(portZ - 1, lane + 4.6)],
          [deskX, h + 5.9 + 0.88 * i, lane],
        )
      } else {
        a.push([trunkX, y, behind], [trunkX, upper, behind])
        if (route === 'rear')
          a.push(
            [dst, upper, behind],
            [dst, upper + 2, pZ],
            [dst, h + 5.8 + i * 0.97, pZ],
            [dst, h + 6.3 + i, lane],
          )
        else
          a.push(
            [xxIn, upper, behind],
            [xxIn, ySide, behind],
            [xxIn, ySide, fz],
            [xx, ySide, fz],
            [xx, ySide, oz],
            [xx, h + 2.3, oz],
            [w - 2, h + 4.73 + i, oz],
            [w - 2, h + 5.3 + i, lane],
          )
      }
    }
    a.push(...tail)
    add(name, type, a, extra, desc)
  }
  const ac = toStrip(5)
  fromPC(
    '主机电源',
    'power',
    [0.1, 5.6, -18.64],
    [[ac[0], h + 7, 3.5], [ac[0], h + 7, sz], ac],
    0,
    25,
    '优先用原电源线，线不够时更换匹配的整根线，插排不串接。',
  )
  fromPC(
    '显卡 → DP',
    'display',
    [-2, 18.9, -18.7],
    [
      [screen.x + 6.53, h + 9.3, rear],
      [screen.x + 6.53, socketY - 2.5, socketZ],
      [screen.x + 6.53, socketY, socketZ],
    ],
    1,
    25,
    '有独显时接独显 DP 口。按实际分辨率和刷新率选线。',
  )
  if (s.hub)
    fromPC(
      'USB 上行',
      'usb',
      [5.2, 29, -18.7],
      [[hub.x, h + 8.8, rear - 0.25], [hub.x, h + 7.6, 10.4], port('hub', 0, 1.3, -2)],
      2,
      25,
      '主板后置 USB 接桌面集线器。只需键鼠时按需选用。',
    )
  else {
    fromPC(
      '键盘直连',
      'usb',
      [5.2, 29, -18.7],
      [
        [screen.x - 16.8, h + 8.8, rear - 0.25],
        [screen.x - 16.8, h + 4.7, 11],
        ...kbd.slice().reverse(),
      ],
      2,
      25,
      '接主板后面的 USB 口，线不够再用集线器。',
    )
    fromPC(
      '鼠标直连',
      'usb',
      [6.7, 29, -18.7],
      [[screen.x + 17, h + 8.1, rear - 0.8], [screen.x + 17, h + 4, 11], ...mou.slice(0, 3).reverse()],
      3,
      39,
      '有线鼠标示意，无线鼠标用接收器即可。',
    )
  }
  if (network) {
    if (!under || route !== 'none')
      fromPC(
        '网线预留',
        'net',
        [6.4, 32, -18.7],
        [
          [w - 3, h + 5, 6],
          [w, h + 4, 5],
        ],
        s.hub ? 3 : 4,
        30,
        '只估至桌右后沿。到路由器距离另量，避免横跨房门和推拉门。',
      )
  }
  return list
}
const wireMat = {}
function wx(color, lit) {
  const key = color + lit
  if (!wireMat[key])
    wireMat[key] = lit
      ? new T.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true })
      : new T.MeshStandardMaterial({ color, roughness: 0.65 })
  return wireMat[key]
}
export function createWires(parent, list, mode, port = false, previous = null) {
  const reuse = wireIndex.get(previous),
    next = new Map()
  const bundle = group(parent, '线缆'),
    hilite = mode !== 'normal',
    ghost = hilite && !port
  bundle.userData.layer = 'wires'
  for (let { name, type, curve, pts, axEnd } of list) {
    if (mode === 'off' || (hilite && mode !== 'all' && type !== mode)) continue
    const key = name + '|' + type + '|' + mode + '|' + port + '|' + !!axEnd
    const old = reuse?.get(key)
    if (old && old.curve === curve) {
      old.every.visible = true
      bundle.add(old.every)
      next.set(key, old)
      continue
    }
    const every = group(bundle, name)
    every.userData.layer = 'cat:' + type
    next.set(key, { curve, every })
    const g = group(every, '导线')
    g.userData.layer = 'wire:' + name
    const color = hilite
      ? COLORS[type]
      : type === 'power'
        ? '#555d5f'
        : type === 'sound'
          ? '#a3a7a3'
          : '#353f43'
    const width = ghost
      ? 0.58
      : type === 'power'
        ? 0.328
        : type === 'sound'
          ? 0.148
          : port
            ? 0.28
            : 0.232
    const obj = part(
      g,
      new T.TubeGeometry(
        curve,
        Math.max(
          56,
          pts.length * 9,
          Math.ceil(curve.getLength() * (name.startsWith('PS5') ? 2.65 : 1.05)),
        ),
        width,
        7,
        false,
      ),
      wx(color, ghost),
    )
    if (!hilite && axEnd) {
      const a = V(...pts.at(-1)),
        out = V(...pts.at(-2))
          .sub(a)
          .normalize()
      const plug = group(g, 'AX3000T 插头')
      plug.position.copy(a)
      plug.rotation.y = Math.atan2(out.x, out.z)
      if (type === 'net') {
        box(plug, '#aabdc2', 0, 0, 0.39, 1.15, 0.79, 0.82, 0.065)
        box(plug, '#405662', 0, 0, 1.26, 1.12, 0.87, 1.04, 0.13)
        box(plug, '#859098', 0, -0.46, 0.88, 0.44, 0.1, 1.33, 0.035).rotation.x = 0.13
      } else box(plug, '#3e4549', 0, 0, 0.82, 0.9, 0.9, 1.7, 0.41, 2)
      for (let i = 0; i < 4; i++)
        box(plug, '#414a4e', 0, 0, 1.77 + i * 0.153, 0.78 - i * 0.042, 0.78 - i * 0.042, 0.125, 0.058)
    }
    if (
      !hilite &&
      type === 'power' &&
      name !== '墙插 → 插排' &&
      name !== 'AP 电源' &&
      name !== '钢琴电源'
    ) {
      const [x, y, z] = pts.at(-1)
      box(g, '#eff0ee', x, y + 1.18, z, 3.56, 2.42, 3.09, 0.41, 2)
      box(g, '#99a09e', x, y + 2.45, z, 1.08, 0.32, 1, 0.12)
    }
    if (
      !hilite &&
      [
        'PS5 电源',
        'PS5 → HDMI',
        '主机电源',
        '显卡 → DP',
        'USB 上行',
        '键盘直连',
        '鼠标直连',
        '网线预留',
      ].includes(name)
    ) {
      const a = V(...pts[0]),
        b = V(...pts[1]),
        out = b.clone().sub(a).normalize()
      const p = a.clone().addScaledVector(out, 1.06),
        power = type === 'power'
      const unit = box(
        g,
        '#333942',
        p.x,
        p.y,
        p.z,
        power ? (name === 'PS5 电源' ? 2.25 : 2.75) : type === 'display' ? 1.85 : 1.36,
        power ? 1.9 : type === 'net' ? 1.09 : 0.76,
        2.16,
        0.14,
        2,
      )
      unit.quaternion.setFromUnitVectors(V(0, 0, 1), out)
    }
    obj.castShadow = false
    obj.receiveShadow = false
    obj.name = name
    if (ghost) {
      const z = 501 + Object.keys(COLORS).indexOf(type) * 2
      obj.renderOrder = z
      let halo = part(
        g,
        new T.TubeGeometry(curve, Math.max(25, pts.length * 6), width + 0.21, 7, false),
        wx('#fffbee', true),
      )
      halo.renderOrder = z - 1
      halo.castShadow = false
      for (const p of [pts[0], pts.at(-1)]) {
        const point = part(g, new T.SphereGeometry(0.99, 12, 8), wx(color, true), ...p)
        point.renderOrder = z + 1
        point.castShadow = false
      }
    }
  }
  if (previous) release(previous)
  wireIndex.set(bundle, next)
  return bundle
}

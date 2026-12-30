import { level, hiddenAll } from '../model/layers.js'
import { V } from './parts.js'
import { labels, round, clamp } from '../model/state.js'
import {
  deskItems,
  corners,
  framed,
  localToRoom,
  doorLeaf,
  chairTest,
  clearanceToDoor,
  idNames,
  rad,
  edges,
  label,
} from '../model/space.js'

export function annotateHome({
  overlay,
  host,
  camera,
  r,
  g,
  s,
  h,
  ui,
  checks,
  anchors,
  hover,
  drag,
  hot,
  clean,
}) {
  const W = host.clientWidth,
    H = host.clientHeight,
    S = 2
  if (overlay.width !== W * S || overlay.height !== H * S) {
    overlay.width = W * S
    overlay.height = H * S
  }
  const c = overlay.getContext('2d')
  c.setTransform(S, 0, 0, S, 0, 0)
  c.clearRect(0, 0, W, H)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (hiddenAll(r)) return
  const green = '#07685c',
    amber = '#ad491c',
    light = '#edfaf5',
    warn = '#fff1dc'
  const xy = p => {
    let q = Array.isArray(p) ? V(...p) : p.clone()
    q.project(camera)
    return [((q.x + 1) * W) / 2, ((1 - q.y) * H) / 2, q.z]
  }
  function line(pts, color = green, width = 1.5, dash = [], fill = null) {
    if (!pts.length || pts.some(t => t[2] > 1 || t[2] < -1 || !Number.isFinite(t[0]))) return
    c.beginPath()
    c.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
    c.setLineDash(dash)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
    c.setLineDash([])
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
  }
  const tag = (pt, str, col = green, bg = light) => {
    if (pt[2] > 1 || pt[2] < -1 || pt[0] < 4 || pt[0] > W - 4 || pt[1] < 4 || pt[1] > H - 4) return
    c.font = '600 ' + (W < 480 ? 10.5 : 11.6) + 'px -apple-system,"PingFang SC",sans-serif'
    const w = c.measureText(str).width + 15
    let x = clamp(pt[0], w / 2 + 3, W - w / 2 - 3),
      y = pt[1]
    c.shadowColor = '#11241e27'
    c.shadowBlur = 7
    c.shadowOffsetY = 2
    c.beginPath()
    c.roundRect(x - w / 2, y - 11, w, 22, 5)
    c.fillStyle = bg
    c.fill()
    c.shadowBlur = 0
    c.shadowOffsetY = 0
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillStyle = col
    c.fillText(str, x, y + 0.66)
  }
  const tick = (a, b, t, color = green) => {
    a = xy(a)
    b = xy(b)
    const m = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (m < 9 || Math.abs(a[2]) > 1 || Math.abs(b[2]) > 1) return
    const dx = (b[1] - a[1]) / m,
      dy = (a[0] - b[0]) / m
    line([a, b], color, 1.45)
    for (let [x, y] of [a, b])
      line(
        [
          [x - 5 * dx, y - 5 * dy],
          [x + 5 * dx, y + 5 * dy],
        ],
        color,
        1.36,
      )
    tag(
      [(a[0] + b[0]) / 2 + dx * 14, (a[1] + b[1]) / 2 + dy * 14],
      t,
      color,
      color === amber ? warn : light,
    )
  }
  const ring = (o, y) => {
    const f = corners(o)
    f.push(f[0])
    return f.map(t => xy([t.x, y, t.z]))
  }
  function outline(o, danger = false, strong = false) {
    const col = danger ? amber : green,
      top = ring(o, o.y + o.h),
      bottom = ring(o, o.y)
    const plane = h.cam === 'top'
    line(
      bottom,
      col,
      strong ? 2 : 1.4,
      plane ? [] : [5, 4],
      plane ? (danger ? '#d9572929' : '#2675641c') : null,
    )
    if (!plane) {
      line(top, col, strong ? 1.8 : 1.16, [], strong ? '#2681630a' : null)
      for (let j = 0; j < 4; j++) line([top[j], bottom[j]], col, 1.02, [4, 4])
    }
  }
  if (level(r, 'floor') && r.grid && !camera.isPerspectiveCamera) {
    for (let x = 10; x <= r.L; x += 10)
      line([xy([x, 0.16, 0]), xy([x, 0.16, r.D])], x % 50 === 0 ? '#265c5075' : '#3e6e6524', 0.68)
    for (let z = 10; z <= r.D; z += 10)
      line([xy([0, 0.16, z]), xy([r.L, 0.16, z])], z % 50 === 0 ? '#265c5075' : '#3e6e6524', 0.68)
  }
  if (level(r, 'door') && r.doorPath && !camera.isPerspectiveCamera) {
    const sign = r.hinge === 'far' ? 1 : -1,
      z = r.doorAt + (sign === 1 ? r.doorW : 0)
    const pivot = xy([0, 0.32, z]),
      pts = [pivot]
    for (let i = 0; i <= 45; i++)
      pts.push(xy([r.doorW * Math.sin(rad(2 * i)), 0.32, z - sign * r.doorW * Math.cos(rad(2 * i))]))
    pts.push(pivot)
    line(pts, amber, 1.45, [6, 4], '#e09a421c')
    const l = doorLeaf(r)
    line(ring(l, 0.72), '#94461c', 1.32, [], '#cb712034')
  }
  if (level(r, 'seat') && r.seatSpace && !r.o.seat.hidden && !camera.isPerspectiveCamera) {
    const o = r.o.seat,
      t = chairTest(r, o),
      col = t.barriers.length || t.wallGap < 0 || t.doorBlock ? amber : green
    line(ring(t.target, 0.48), col, 1.52, [6, 4], col === green ? '#23a87b22' : '#ec8e622b')
    tick([o.x, 0.4, o.z], [t.target.x, 0.4, t.target.z], '后退 ' + r.margin, col)
    if (r.doorPath) {
      const { first } = clearanceToDoor(r, o)
      if (first <= r.margin) {
        const a = localToRoom(o, -o.w / 2, first + o.d / 2)
        tag(xy([a.x, 0.58, a.z]), first ? '退 ' + first + ' cm 进入门区' : '已在开门区', amber, warn)
      }
    }
  }
  if (r.boxes)
    for (let k of checks.bad) if (level(r, k) && r.o[k] && !r.o[k].hidden) outline(r.o[k], true, true)
  const devices =
    h.device || (hot && !r.o[hot]) ? Object.fromEntries(deskItems(r, g, s).map(o => [o.id, o])) : {}
  const sel = h.device || h.selected,
    selected = devices[sel] || r.o[sel]
  if (!clean && h.tool === 'move' && !camera.isPerspectiveCamera) {
    if (h.mark && selected && !selected.hidden && level(r, sel) > 0)
      outline(selected, checks.bad.has(h.selected), true)
    if (hot && level(r, hot) && hot !== sel && !drag && (devices[hot] || r.o[hot]))
      outline(devices[hot] || r.o[hot], checks.bad.has(hot))
    const k = drag?.device || drag?.k || hot,
      o = devices[k] || r.o[k]
    if (o && level(r, k)) {
      let [a, b, c1] = xy([o.x, o.y + o.h, o.z])
      tag(
        [a, b - 19, c1],
        (o.lock ? '已锁定 · ' : '') +
          (o.id ? labels[o.id] : label(o)) +
          (drag?.moved ? '   ' + o.x + ' / ' + o.z : ''),
        '#fff',
        checks.bad.has(k) ? '#9d4b25ed' : '#1d3935eb',
      )
    }
  }
  if (r.measure && !camera.isPerspectiveCamera) {
    const { L, D, H: ht } = r
    tick([0, 0, D + 10], [L, 0, D + 10], L + ' cm')
    tick([-10, 0, 0], [-10, 0, D], D + ' cm')
    if (h.cam !== 'top') tick([L + 9, 0, D], [L + 9, ht, D], ht + ' cm')
    if (selected && level(r, sel) && !selected.hidden) {
      const o = selected,
        p = corners(o),
        y = o.y + o.h
      tick([p[0].x, y, p[0].z], [p[1].x, y, p[1].z], o.w + '')
      tick([p[1].x, y, p[1].z], [p[2].x, y, p[2].z], o.d + '')
      if (h.cam !== 'top') tick([p[3].x, o.y, p[3].z], [p[3].x, y, p[3].z], o.h + '')
      else {
        const b = framed(o)
        if (b.left > 20) tick([0, 0, o.z], [b.left, 0, o.z], round(b.left) + '')
        if (b.back > 20) tick([o.x, 0, 0], [o.x, 0, b.back], round(b.back) + '')
      }
    }
  }
  if (r.tags) {
    for (let [k, o] of Object.entries(r.o)) {
      if (
        !level(r, k) ||
        o.hidden ||
        k === 'lamp' ||
        (k === 'cab' && h.cam === 'top') ||
        k === hot ||
        (k === 'stand' && r.o.ap.parent === 'stand')
      )
        continue
      tag(
        xy([o.x, o.y + o.h + 3, o.z]),
        k === 'desk' ? '书桌' : k === 'ap' ? 'AP' : k === 'piano' ? '电钢琴' : label(o),
        '#254742',
        '#fffffff2',
      )
    }
  }
  if (h.tool === 'tape' && anchors.length) {
    const a = anchors[0],
      b = anchors[1] || hover
    if (b) tick(a, b, round(a.distanceTo(b)) + ' cm', green)
    for (let v of anchors) {
      const [x, y, z] = xy(v)
      if (Math.abs(z) > 1) continue
      c.beginPath()
      c.arc(x, y, 4.44, 0, 6.29)
      c.fillStyle = green
      c.fill()
      c.lineWidth = 1.85
      c.strokeStyle = 'white'
      c.stroke()
    }
  }
}

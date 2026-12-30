import { V } from './parts.js'
import { smoothed } from './wires.js'
import { clamp, round } from '../model/state.js'
import { socketPosition, localToRoom, roomToLocal, rad } from '../model/space.js'
import { deviceScale } from '../model/state.js'

const addV = (p, q) => p.map((v, i) => v + q[i])
const inside = (r, p) => [clamp(p[0], 1.5, r.L - 1.5), p[1], clamp(p[2], 1.5, r.D - 1.5)]
function socket(r, obj, slot) {
  const [x, y, z] = socketPosition(r, obj)
  const orientation = { north: 0, south: 180, west: 90, east: 270 }
  const p = localToRoom(
    { x, z, a: orientation[obj.wall] },
    (obj === r.power ? 4.32 : 4.1) * slot,
    slot === 1 && obj === r.supply ? 3.3 : obj === r.power ? 5.34 + (r.power.panel?.t || 0) : 4.7,
  )
  return [p.x, y - (obj === r.power ? 1.18 : 1.49), p.z]
}
const local = (o, x, y, z) => {
  const a = localToRoom(o, x, z)
  return [a.x, y + o.y, a.z]
}
function track(r, p) {
  const [x, y, z] = inside(r, p)
  let cost = Infinity,
    where
  for (let [dist, u, v, s] of [
    [z, x, 1.5, r.L - x],
    [x, 1.5, z, r.L + z],
    [r.D - z, x, r.D - 1.5, r.L + r.D + x],
  ]) {
    if (dist < cost) {
      cost = dist
      where = { x: u, z: v, t: s }
    }
  }
  return where
}
function run(r, start, end, offset = 0) {
  const a = track(r, start),
    b = track(r, end)
  const door =
    Math.min(a.t, b.t) < r.L + r.doorAt + r.doorW + 6 && Math.max(a.t, b.t) > r.L + r.doorAt - 6
  const y = door ? Math.min(r.H - 2, r.doorH + 9 + offset) : 9 + offset
  let corners = [
    [r.L, 1.5, 1.5],
    [r.L + r.D, 1.5, r.D - 1.5],
  ]
    .filter(([t]) => t > Math.min(a.t, b.t) && t < Math.max(a.t, b.t))
    .map(([, x, z]) => [x, y, z])
  if (b.t < a.t) corners.reverse()
  let pts = [
    start,
    [a.x, start[1], a.z],
    [a.x, y, a.z],
    ...corners,
    [b.x, y, b.z],
    [b.x, end[1], b.z],
    end,
  ]
  return { pts, door }
}
export function wireRoom(r, g, s, ui, paths) {
  const power = r.power,
    supply = r.supply,
    ap = r.o.ap,
    desk = r.o.desk,
    piano = r.o.piano,
    p = s.poses.strip
  const list = []
  function add(name, type, pts, extra, desc) {
    const curve = smoothed(pts),
      length = Math.ceil(curve.getLength())
    if (Number.isFinite(length) && length > 0.1)
      list.push({
        name,
        type,
        pts,
        extra,
        length,
        curve,
        desc,
        outside: true,
        axEnd: ap.kind === 'antenna' && ['主机 → AP', 'AP 电源', '墙面 → AP'].includes(name),
      })
  }
  const post = socket(r, power, 1)
  const short = paths.find(v => v.name === '墙插 → 插排')
  if (!desk.hidden) {
    const [sx, sy] = deviceScale('strip', g),
      edge = p.x - 17.5 * sx
    const dest = local(desk, edge - g.w / 2, g.h + 1.55 * sy, p.z - g.d / 2)
    if (!g.remotePlug && short && r.power.h > g.h + 4) {
      const pts = [
        post,
        ...short.pts.slice(1).map(([x, y, z]) => local(desk, x - g.w / 2, y, z - g.d / 2)),
      ]
      add('墙插 → 插排', 'power', pts, 15, '墙插在显示器后方，按屏幕后侧收线。')
    } else if (
      desk.a === 0 &&
      power.wall === 'north' &&
      desk.z <= desk.d / 2 + 2 &&
      r.power.h > g.h + 6
    ) {
      const y = Math.max(desk.h + 13, r.power.h + 3, piano.hidden ? 0 : piano.h + 3)
      const q = local(desk, edge - 2.5 - g.w / 2, y, -g.d / 2 + 3)
      const k = local(desk, edge - 2.5 - g.w / 2, g.h + 12, -g.d / 2 + 5)
      add(
        '墙插 → 插排',
        'power',
        [post, [post[0], y, 4.8], [post[0] + 2, y, 1.3], [q[0] - 2, y, 1.3], q, k, dest],
        25,
        '墙插仍在原位，沿墙绕到桌后，按高于琴架的路径估算。',
      )
    } else {
      const b = local(desk, edge - 2.5 - g.w / 2, g.h + 4, -g.d / 2 + 4)
      let pass = run(r, post, b)
      add(
        '墙插 → 插排',
        'power',
        [...pass.pts, dest],
        25,
        pass.door ? '路径需绕过门框，建议重新选供电点。' : '按墙边绕行估算，复核桌背和线槽。',
      )
    }
  }
  const ax = ap.kind === 'antenna'
  const ends = (x, y) => [
    local(ap, (x * ap.w) / 22.5, (y * ap.h) / 20.88, (-7.06 * ap.d) / 17.2),
    local(ap, (x * ap.w) / 22.5, (y * ap.h) / 20.88, (-7.06 * ap.d) / 17.2 - 3.18),
  ]
  const [jack, lead] = ends(2.04, 1.79),
    [dc, relief] = ends(4, 1.71),
    [socket2, lan] = ends(-2.04, 1.79)
  const ant = ax ? lead : local(ap, 0, ap.kind === 'disk' ? ap.h - 0.5 : 1.6, -ap.d * 0.48)
  if (!ap.hidden) {
    const feed = socket(r, supply, 1)
    const nearby = V(...feed).distanceTo(V(...ant)) < 128
    const offset = ax ? relief : local(ap, -2, ap.kind === 'disk' ? ap.h - 0.5 : 1.6, -ap.d * 0.48)
    for (let i of [0, 1]) {
      const b = i ? offset : ant,
        a = i ? socket(r, supply, -1) : feed
      if (i && r.poe && !ax) continue
      const pass = run(r, a, b, i ? 3 : 1)
      const z = track(r, b),
        y = b[1] + (i ? 0.25 : 3.3)
      const pts =
        nearby && !pass.door ? [a, [a[0], a[1] - 2.6, a[2]], [a[0], y, z.z], [z.x, y, z.z], b] : pass.pts
      if (ax) pts.push(i ? dc : jack)
      add(
        i ? 'AP 电源' : '墙面 → AP',
        i ? 'power' : 'net',
        pts,
        20,
        ax
          ? i
            ? '接 AX3000T 背面 DC 电源口，预留独立适配器。'
            : '示意使用从背面看左数第 1 个自适应网口，墙端网口位置待核实。'
          : i
            ? '按独立适配器供电估算。'
            : '把对墙接线点作为网口示意，实际接口需现场确认。',
      )
    }
    if (ui.net && !desk.hidden) {
      const net = paths.find(p => p.name === '网线预留')
      if (net) {
        const q = net.pts.at(-1)
        const a = local(desk, q[0] - desk.w / 2, q[1], q[2] - desk.d / 2)
        const pass = run(r, a, ax ? lan : ant, 1.8)
        if (ax) pass.pts.push(socket2)
        add(
          '主机 → AP',
          'net',
          pass.pts,
          net.length + 30,
          ax
            ? '示意接背面左数第 4 个网口，含桌内段及 30 cm 余量。' +
                (pass.door ? '沿门框上方绕过门扇。' : '')
            : pass.door
              ? '含主机到桌后沿及 30 cm 活动量，沿入口上沿绕开门扇。需确认 AP 有空闲 LAN 口。'
              : '含桌内段及 30 cm 活动量。需确认 AP 有空闲 LAN 口。',
        )
      }
    }
  }
  if (r.pianoCable && !piano.hidden) {
    const a = local(piano, piano.w * 0.33, piano.h * 0.63, -piano.d * 0.49)
    const end = r.pianoCable === 'south' ? socket(r, supply, 1) : socket(r, power, -1),
      pass = run(r, a, end, 2)
    add(
      '钢琴电源',
      'power',
      pass.pts,
      25,
      pass.door
        ? '路径绕到门框上方，建议改选附近电源。'
        : '按靠墙走线估算，琴后插头方向及插座余位待核实。',
    )
  }
  return list
}

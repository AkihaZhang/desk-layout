import {
  nativeSize,
  size,
  visible,
  dimensions,
  initial,
  info,
  bounds,
  limit,
  copy,
  clamp,
  round,
  normalizeBore,
} from './state.js'
import {
  variants,
  chair,
  localToRoom,
  relativePiano,
  framed,
  constrain,
  normalizeRoom,
  syncGeometry,
  applyDeskChange,
} from './space.js'

export const monitorDims = [
  ['m', '外框宽', 410, 920],
  ['displayH', '整机高', 320, 710],
  ['displayD', '屏体深', 24, 120],
  ['totalD', '总深', 150, 405],
  ['footW', '底座宽', 120, 380],
  ['footD', '底座深', 125, 360],
]
export const displayFields = new Set(monitorDims.map(v => v[0]))

export function editDimension({ r, g, plans }, id, val) {
  const old = copy(g)
  g[id] = val
  if (id === 'u') g.drawerH = round(g.h - g.boardT - g.u)
  g.drawerH = round(clamp(g.drawerH, 5, g.h - g.boardT - 20))
  g.u = round(g.h - g.boardT - g.drawerH)
  if (id === 'totalD') g.footD = Math.min(g.totalD, g.footD)
  if (id === 'footD') g.totalD = Math.max(g.totalD, g.footD)
  if (displayFields.has(id))
    g.displayH = Math.max(Math.ceil(((35.88 * g.m) / 61.43 + 3.4) * 100) / 100, g.displayH)
  g.pass = clamp(g.pass, 6, g.w - 6)
  g.plug = clamp(g.plug, 5, g.w - 5)
  if (id === 'w') {
    g.pass = clamp(round((old.pass / old.w) * g.w), 6, g.w - 6)
    g.plug = clamp(round((old.plug / old.w) * g.w), 5, g.w - 5)
  }
  if (['w', 'd'].includes(id) || displayFields.has(id)) {
    for (const key of Object.keys(plans)) {
      const a = plans[key],
        b = initial(key, old, a),
        c = initial(key, g, a)
      for (const name of Object.keys(a.poses)) {
        let p = a.poses[name],
          base = b.poses[name]
        if (p.rot === base.rot && p.top === base.top) {
          p.x = round(c.poses[name].x + p.x - base.x)
          p.z = round(c.poses[name].z + p.z - base.z)
        } else {
          p.x = round((p.x / old.w) * g.w)
          p.z = round((p.z / old.d) * g.d)
        }
        limit(p, g, name, a.pad)
      }
    }
  }
  normalizeBore(g)
  if (id === 'p' || id === 'thick')
    for (const a of Object.values(plans)) limit(a.poses.pc, g, 'pc', a.pad)
  applyDeskChange(r, old, g, id)
}
export const axes = ['w', 'd', 'h']
const fromModel = ([w, h, d]) => ({ w, d, h })
const screenKeys = { w: 'm', d: 'totalD', h: 'displayH' }
const ranges = {
  desk: [
    [95, 220],
    [43, 100],
    [40, 110],
  ],
  screen: [
    [41, 92],
    [15, 40.5],
    [32, 71],
  ],
  pc: [
    [12, 40],
    [20, 60],
    [20, 65],
  ],
  ps: [
    [5, 16],
    [12, 40],
    [20, 58],
  ],
}
// Catalog creation and subsequent edits use the same numeric bounds.
// The physical depth of a wall-mounted strip, for example, can be below 3 cm.
export function itemLimits(r, kind, axis) {
  if (chair({ kind }) && axis === 'h') return [85, 155]
  const category = variants[kind][4]
  const small = category === 'small' || category === 'wallGear'
  return [axis === 'h' || small ? 0.5 : 3, axis === 'h' ? r.H : 500]
}
export function metrics({ g, r }, key) {
  const o = r.o[key],
    device = !o
  const [, w, d, h] = o ? variants[o.kind] : []
  const defaults = device
    ? fromModel(nativeSize(key, { ...dimensions, psEdition: g.psEdition }))
    : { w, d, h }
  const current = device ? fromModel(size(key, g)) : { w: o.w, d: o.d, h: o.h }
  const constraints =
    ranges[key] ||
    axes.map(axis => {
      const v = defaults[axis]
      if (device)
        return [Math.max(0.5, round(v * 0.45)), Math.min(axis === 'd' ? 60 : 120, round(v * 2.4))]
      return itemLimits(r, o.kind, axis)
    })
  const range = Object.fromEntries(
    axes.map((axis, i) => {
      const [low, high] = constraints[i],
        v = defaults[axis],
        n = current[axis]
      // Range controls cover typical changes. Numeric fields retain the full range.
      const min = ranges[key] || device ? low : Math.max(low, Math.min(n, round(v * 0.5)))
      const max = ranges[key] || device ? high : Math.min(high, Math.max(n, round(v * 1.65)))
      return [axis, { min, max, low, high }]
    }),
  )
  return { key, current, defaults, range, device, locked: device ? r.o.desk.lock : o.lock }
}
// Change only the selected device, leaving other user-placed equipment alone.
// If an enlargement introduces an overlap, try an adjacent free position first.
function placeDevice(plan, g, id, prevent) {
  const p = plan.poses[id]
  limit(p, g, id, plan.pad)
  if (!prevent || !visible(plan, id) || !info(plan, g, 'bore').conflicts.has(id)) return
  const start = { ...p },
    f = bounds(plan, g, id)
  const candidates = []
  for (const k of Object.keys(plan.poses)) {
    if (id === k || !visible(plan, k)) continue
    const v = bounds(plan, g, k)
    if (v.y1 >= f.y2 || v.y2 <= f.y1) continue
    for (const x of [v.x1 - f.w / 2 - 0.4, v.x2 + f.w / 2 + 0.4]) candidates.push([x, start.z])
    for (const z of [v.z1 - f.d / 2 - 0.4, v.z2 + f.d / 2 + 0.4]) candidates.push([start.x, z])
  }
  const dist = ([x, z]) => Math.hypot(x - start.x, z - start.z)
  for (const q of candidates.sort((a, b) => dist(a) - dist(b))) {
    if (dist(q) > 12) break
    p.x = q[0]
    p.z = q[1]
    limit(p, g, id, plan.pad)
    if (!info(plan, g, 'bore').conflicts.has(id)) return
  }
  Object.assign(p, start)
}
export function resizeObject(context, key, changes, reset = false) {
  const { r, g, plans } = context,
    model = metrics(context, key)
  if (model.locked) return
  const { range, current, device, defaults } = model
  const next = reset ? { ...defaults } : { ...current }
  if (!reset) {
    // Built-in equipment uses 0.1 mm. Keep catalog dimensions to 0.01 mm.
    const precision = device || key === 'desk' ? 100 : 1000
    for (const axis of axes) {
      if (!Number.isFinite(changes[axis])) continue
      const { low, high } = range[axis]
      next[axis] = Math.round(clamp(changes[axis], low, high) * precision) / precision
    }
  }
  if (key === 'desk' || key === 'screen') {
    for (const axis of axes) {
      const field = key === 'desk' ? axis : screenKeys[axis]
      if (next[axis] !== current[axis]) editDimension(context, field, next[axis])
    }
    if (key === 'screen' && reset)
      for (const [field] of monitorDims)
        if (g[field] !== dimensions[field]) editDimension(context, field, dimensions[field])
  } else if (device) {
    const safe = Object.fromEntries(
      Object.entries(plans).map(([k, s]) => [k, !info(s, g, 'bore').conflicts.has(key)]),
    )
    g.deviceSizes = { ...g.deviceSizes }
    if (reset || axes.every(a => next[a] === defaults[a])) delete g.deviceSizes[key]
    else g.deviceSizes[key] = [next.w, next.h, next.d]
    if (!Object.keys(g.deviceSizes).length) delete g.deviceSizes
    for (const [name, plan] of Object.entries(plans)) placeDevice(plan, g, key, safe[name])
  } else {
    const o = r.o[key],
      before = framed(o)
    const adjacent = key === 'piano' ? relativePiano(r, g) : null
    Object.assign(o, next)
    if (key === 'ap') o.calibrated = !reset
    if (chair(o)) {
      if (reset) Object.assign(o, { sit: 46, arm: 65 })
      o.arm = Math.max((o.sit || 46) + 6, Math.min(o.h - 9, o.arm || 65))
    }
    if (adjacent?.linked) {
      // Preserve the piano-to-desk cable gap and the wall-facing edge.
      const desk = r.o.desk
      Object.assign(
        o,
        localToRoom(desk, desk.w / 2 + adjacent.x + o.w / 2, adjacent.box.back + (o.d - desk.d) / 2),
      )
    } else if (!o.parent && !o.wall) {
      const now = framed(o)
      if (before.left < 0.25) o.x = now.dx
      else if (before.right > r.L - 0.25) o.x = r.L - now.dx
      if (before.back < 0.25) o.z = now.dz
      else if (before.front > r.D - 0.25) o.z = r.D - now.dz
    }
    constrain(r, o, false, false, true)
  }
  if (!device) r.modified = true
  normalizeRoom(r)
  syncGeometry(r, g)
  return metrics(context, key).current
}

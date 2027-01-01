import catalog from './accessories.json' with { type: 'json' }
import { facing, wallConflict } from './mount.js'
import { round, clamp, copy } from './state.js'
import {
  angle,
  curtainParts,
  deskItems,
  doorLeaf,
  follow,
  framed,
  freeSpot,
  hit,
  item,
  localToRoom,
  mount,
  onWall,
  surfaceHeight,
  type,
} from './space.js'

// Layer opacity is visual only. Removed items (hidden) release the footprint.
function obstacles({ r, g, s }, o) {
  return [
    ...deskItems(r, g, s),
    ...curtainParts(r),
    doorLeaf(r),
    ...Object.values(r.o).filter(other => other !== o && !other.hidden && other.kind !== 'carpet'),
  ]
}

// Search in the desk's local frame, but test collisions in room coordinates.
// Match follow() rounding before accepting the candidate.
export function findDeskPlace(ctx, o) {
  const { r } = ctx,
    desk = r.o.desk
  if (desk.hidden || surfaceHeight(desk) + o.h > r.H) return false
  const occupied = obstacles(ctx, o)
  for (const a of [o.a, angle(o.a + 90)]) {
    const { dx, dz } = framed({ ...o, a: a - desk.a })
    const maxX = desk.w / 2 - dx - 1,
      maxZ = desk.d / 2 - dz - 1
    const trial = { ...o, a, y: surfaceHeight(desk), w: o.w + 0.8, d: o.d + 0.8 }
    for (let z = maxZ; z >= -maxZ; z -= 1) {
      for (let x = -maxX; x <= maxX; x += 1) {
        const ox = round(x),
          oz = round(z)
        const world = localToRoom(desk, ox, oz)
        trial.x = round(world.x)
        trial.z = round(world.z)
        if (occupied.some(other => hit(other, trial, 0.03))) continue
        Object.assign(o, { a, ox, oz })
        return true
      }
    }
  }
  return false
}

function wallPosition(ctx, o, from) {
  const { r, g } = ctx
  const d = r.o.desk
  const walls = Object.keys(facing)
  const projected = localToRoom(d, d.w / 2 + o.w / 2 + 10, -d.d / 2)
  const near = {
    north: projected.z,
    south: r.D - projected.z,
    west: projected.x,
    east: r.L - projected.x,
  }
  walls.sort((a, b) => near[a] - near[b])
  const occupied = obstacles(ctx, o)
  // Prefer the source wall on duplicate, otherwise try the wall behind the desk.
  const behind = walls.find(w => facing[w] === angle(d.a))
  const first = from?.wall || behind || walls[0]
  o.parent = ''
  o.mount = 'wall'
  o.y = clamp(from?.y ?? g.h + 28, 0, r.H - o.h)
  for (const wall of new Set([first, ...walls])) {
    const long = wall === 'north' || wall === 'south'
    const length = long ? r.L : r.D
    const margin = o.w / 2 + 0.5
    if (2 * margin > length) continue
    const center = from || projected
    const start = clamp(long ? center.x : center.z, margin, length - margin)
    o.wall = wall
    for (let step = 0; step <= length; step++) {
      for (const at of step ? [start + step, start - step] : [start]) {
        if (at < margin || at > length - margin) continue
        onWall(r, o, wall, at)
        if (!wallConflict(r, o) && !occupied.some(other => hit(other, o, 0.01))) return true
      }
    }
  }
  o.wall = first
  onWall(r, o, first, first === 'north' || first === 'south' ? projected.x : projected.z)
  return false
}

export function placeItem(ctx, id, kind, from = null, dimensions = null) {
  const { r } = ctx
  const o = from
    ? { ...copy(from), hidden: false, lock: false, title: '' }
    : item(kind, round(r.L / 2), round(r.D / 2))
  if (dimensions) Object.assign(o, dimensions)
  r.o[id] = o
  let message = ''
  if (catalog[kind]?.wall) {
    if (!wallPosition(ctx, o, from)) message = '墙面空间不足，请手动调整'
  } else if (type(o) === 'cab') {
    o.y = 130
    mount(r, id, 'south')
    o.x = r.L * 0.57
  } else if (type(o) === 'small') {
    mount(r, id, 'desk')
    if (from) o.a = from.a
    if (!findDeskPlace(ctx, o)) {
      mount(r, id, 'floor')
      const desk = r.o.desk
      const near = localToRoom(desk, desk.w / 2 + o.w / 2 + 4, desk.d / 2 + o.d / 2 + 8)
      message = freeSpot(r, id, near) ? '桌面空间不足，已暂放地面' : '空间不足，请手动调整位置'
    }
  } else if (kind !== 'carpet') freeSpot(r, id, { x: o.x, z: o.z })
  follow(r)
  return message
}

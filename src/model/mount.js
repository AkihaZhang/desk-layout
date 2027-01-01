// A wall coordinates its fittings independently of furniture. "along" increases
// with world X on the long walls and world Z on the short walls.
export const facing = { north: 0, south: 180, west: 90, east: 270 }
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const clean = (v, base) => (Number.isFinite(v) ? v : base)
const mm = n => Math.round(n * 10) / 10
export const mountDefault = { w: 147.6, h: 24, t: 1.8, along: 76, bottom: 76.5 }
export function mounting(r) {
  const p = r.power
  if (!Object.hasOwn(facing, p.wall)) p.wall = 'north'
  const long = p.wall === 'north' || p.wall === 'south',
    span = long ? r.L : r.D
  const raw = p.panel || {},
    prev = raw.wall === p.wall
  const t = clamp(clean(raw.t, 1.8), 0.6, 4)
  let h = clamp(clean(raw.h, 24), 11, Math.min(90, r.H - 10))
  const centered = prev
    ? clean(raw.along, p.x)
    : p.wall === 'north' && Math.abs(p.x - 81) < 15
      ? 76
      : p.x
  let bottom = prev ? clean(raw.bottom, p.h - 18) : p.h - Math.min(h - 5.35, 18)
  p.h = clamp(clean(p.h, 94.5), 13.6, r.H - 6)
  p.x = clamp(clean(p.x, 81), 10.7, span - 10.7)
  bottom = clamp(clamp(bottom, p.h + 5.25 - h, p.h - 5.25), 8, r.H - h - 1)
  // Fit to solid wall, never to a window or doorway. A narrow wall can support
  // the board over the lintel when sufficient wall height remains.
  let lo = 0.2,
    hi = span - 0.2
  if (!long) {
    const west = p.wall === 'west',
      opening = west ? r.doorH + 7 : r.glassH + 2
    const a = west ? r.doorAt - 8 : (r.D - r.glassW) / 2 - r.curtainReach
    const b = west ? r.doorAt + r.doorW + 8 : r.D - a
    if (bottom < opening) {
      const sections = [
        [0.2, a],
        [b, span - 0.2],
      ].filter(v => v[1] - v[0] >= 20)
      if (sections.length) {
        sections.sort((u, v) => Math.abs(clamp(p.x, ...u) - p.x) - Math.abs(clamp(p.x, ...v) - p.x))
        ;[lo, hi] = sections[0]
      } else if (r.H - opening >= 12) {
        h = Math.min(h, r.H - opening - 1)
        bottom = opening
      } else {
        p.wall = 'north'
        return mounting(r)
      }
    }
  }
  const w = clamp(clean(raw.w, 147.6), 20, hi - lo)
  p.x = mm(clamp(p.x, lo + 9.65, hi - 9.65))
  p.h = mm(clamp(p.h, bottom + 5.25, bottom + h - 5.25))
  const along = mm(
    clamp(clamp(centered, p.x - w / 2 + 9.65, p.x + w / 2 - 9.65), lo + w / 2, hi - w / 2),
  )
  const panel = (p.panel = { wall: p.wall, along, bottom: mm(bottom), w: mm(w), h: mm(h), t: mm(t) })
  const sign = ['north', 'east'].includes(p.wall) ? 1 : -1
  return { ...panel, dx: sign * (along - p.x), dy: panel.bottom + panel.h / 2 - p.h }
}
export function keepOffPanel(r, desk) {
  if (!r.power?.panel || !desk) return
  const { wall, along, bottom, w, t, h } = r.power.panel
  if (desk.h + 11 <= bottom || desk.y > bottom + h) return
  const north = wall === 'north',
    south = wall === 'south',
    west = wall === 'west',
    east = wall === 'east'
  const a = (desk.a * Math.PI) / 180,
    ca = Math.cos(a),
    sa = Math.sin(a)
  const ex = (Math.abs(ca) * desk.w + Math.abs(sa) * desk.d) / 2,
    ez = (Math.abs(sa) * desk.w + Math.abs(ca) * desk.d) / 2
  const pos = north || south ? desk.x : desk.z,
    extent = north || south ? ex : ez
  if (Math.abs(pos - along) >= extent + w / 2) return
  const flush = desk.a === facing[wall]
  const rail = pos + (north || east ? -1 : 1) * (desk.w / 2 - 1)
  if (flush && desk.h <= bottom + 0.001 && Math.abs(rail - along) >= w / 2 + 1) return
  const z = north ? desk.z - ez : south ? r.D - desk.z - ez : west ? desk.x - ex : r.L - desk.x - ex
  if (z < t - 0.001) {
    if (north) desk.z = mm(ez + t)
    if (south) desk.z = mm(r.D - ez - t)
    if (west) desk.x = mm(ex + t)
    if (east) desk.x = mm(r.L - ex - t)
  }
}

// Test the full rectangle of a wall accessory, including adjustments to its
// width and height. The panel and the other outlet remain fixed on the wall.
export function wallConflict(r, o) {
  const wall = o.wall
  if (!wall) return ''
  const along = wall === 'north' || wall === 'south' ? o.x : o.z
  const overlaps = (center, width, bottom, height) =>
    Math.abs(center - along) < (width + o.w) / 2 && o.y < bottom + height && o.y + o.h > bottom
  const board = r.power.panel
  if (board?.wall === wall && overlaps(board.along, board.w, board.bottom, board.h)) return '木板'
  if (r.supply.wall === wall && overlaps(r.supply.x, 10, r.supply.h - 5, 10)) return '墙插'
  if (wall === 'west' && overlaps(r.doorAt + r.doorW / 2, r.doorW + 12, 0, r.doorH + 7)) return '门框'
  if (wall === 'east' && overlaps(r.D / 2, r.glassW + 8, 0, r.glassH + 2)) return '阳台推拉门'
  return ''
}

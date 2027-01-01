import { test } from 'node:test'
import assert from 'node:assert/strict'
import { products } from './products.mjs'
import { dimensions, initialAll, info, size, deviceScale, bounds } from '../src/model/state.js'
import {
  initialRoom,
  syncGeometry,
  checkRoom,
  arrange,
  item,
  moveItem,
  rotateItem,
  hit,
  deskItems,
  corners,
  replaceItem,
  follow,
  localToRoom,
  roomToLocal,
  upgradeAP,
  mount,
  variants,
} from '../src/model/space.js'
import { resolveLight, localPeriod, setLight } from '../src/model/daylight.js'
import { resizeObject, metrics, editDimension } from '../src/model/measurements.js'
import { placeItem } from '../src/model/placement.js'
import { mounting, wallConflict } from '../src/model/mount.js'
import { level, putLevel, linkVisible, objectLayers } from '../src/model/layers.js'
import { wirePaths } from '../src/scene/wires.js'
import { wireRoom } from '../src/scene/house-wires.js'

const close = (n, v, epsilon = 1e-6) => assert.ok(Math.abs(n - v) < epsilon, n + ' ≠ ' + v)
const at = (h, m = 0) => new Date(2026, 4, 19, h, m)
function setup(plan = 'A') {
  const g = structuredClone(dimensions),
    r = initialRoom(g)
  syncGeometry(r, g)
  const plans = initialAll(g)
  return { g, r, plans, s: plans[plan], ui: { route: 'bore', net: true }, h: { active: true } }
}
test('local wall-clock boundaries and manual lighting priority', () => {
  for (const [h, m, t] of [
    [0, 0, 'night'],
    [5, 59, 'night'],
    [6, 0, 'light'],
    [17, 59, 'light'],
    [18, 0, 'dusk'],
    [18, 59, 'dusk'],
    [19, 0, 'night'],
    [23, 59, 'night'],
  ]) {
    assert.equal(localPeriod(at(h, m)), t)
  }
  const { r } = setup()
  resolveLight(r, at(19))
  assert.equal(r.lightOn, true)
  setLight(r, 'lightOn', false, at(19))
  for (const h of [6, 18, 21]) {
    resolveLight(r, at(h))
    assert.equal(r.lightOn, false)
  }
  setLight(r, 'time', 'night', at(9))
  assert.equal(r.lightOn, false)
  setLight(r, 'lampMode', 'auto', at(9))
  assert.equal(r.lightOn, true)
  setLight(r, 'time', 'auto', at(9))
  assert.equal(r.lightOn, false)
  setLight(r, 'lightOn', true, at(9))
  resolveLight(r, at(7))
  assert.equal(r.lightOn, true)
})
test('a saved automatic mode refreshes on load and a legacy preview retains its lamp setting', () => {
  const { r } = setup()
  resolveLight(r, at(9))
  const restored = structuredClone(r)
  assert.equal(resolveLight(restored, at(23)), true)
  assert.equal(restored.lightOn, true)
  assert.equal(restored.time, 'night')
  const old = { time: 'night', lightOn: false }
  resolveLight(old, at(9))
  assert.equal(old.dayMode, 'night')
  assert.equal(old.lampMode, 'off')
})
test('desk, drawers, piano and display retain calibrated dimensions', () => {
  const { g, r, s, ui } = setup()
  assert.deepEqual([g.w, g.d, g.h, g.u, g.drawerH, g.s], [150, 50, 76.5, 59.7, 15, 50])
  assert.deepEqual([g.m, g.displayD, g.footW, g.footD], [61.43, 5.72, 20.5, 20.5])
  assert.deepEqual([g.pianoW, g.pianoD, g.pianoH], [130, 34.4, 75.6])
  assert.equal(g.gap, 6)
  assert.deepEqual(info(s, g, 'bore').warnings, [])
  assert.deepEqual(checkRoom(r, g, s, ui).notes, [])
  assert.equal(g.psEdition, 'digital')
  assert.deepEqual(size('ps', g), [8, 36.6, 21.6])
})
test('wall group remains fixed when the desk moves and resizes', () => {
  const a = setup(),
    { r, g } = a,
    before = structuredClone(r.power)
  editDimension(a, 'h', 81)
  close(r.o.cab.y - g.h, 50)
  assert.deepEqual(r.power, before)
  assert.ok(r.o.desk.z - r.o.desk.d / 2 >= before.panel.t - 0.0001)
  moveItem(r, 'desk', 132, 92)
  syncGeometry(r, g)
  assert.deepEqual(r.power, before)
  assert.ok(g.remotePlug)
})
test('socket fits the wood surface on each wall, including narrow strips of wall', () => {
  const { r } = setup()
  for (const wall of ['north', 'south', 'west', 'east']) {
    r.power.wall = wall
    const m = mounting(r)
    assert.equal(m.wall, wall)
    assert.ok(Math.abs(m.dx) + 8.62 <= m.w / 2)
    assert.ok(Math.abs(m.dy) + 4.3 <= m.h / 2)
    assert.ok(m.bottom >= 0 && m.bottom + m.h <= r.H)
    assert.ok(m.along >= m.w / 2)
    if (wall === 'east') assert.ok(m.bottom >= r.glassH)
    if (wall === 'west') assert.ok(m.along + m.w / 2 <= r.doorAt)
  }
})
test('local and room coordinates are inverse at arbitrary furniture rotations', () => {
  for (let a = -90; a <= 360; a += 5) {
    const o = { x: 127, z: 42, a },
      v = localToRoom(o, 13.56, 27.1),
      b = roomToLocal(o, v.x, v.z)
    close(b.x, 13.56)
    close(b.z, 27.1)
  }
})
test('linked piano retains the gap through successive fractional resizes', () => {
  const c = setup()
  for (let i = 0; i < 20; i++) {
    resizeObject(c, 'piano', { w: 123.5 + 0.11 * i })
    resizeObject(c, 'piano', { d: 32.3 + 0.03 * i })
    close(c.g.gap, 6)
  }
  resizeObject(c, 'piano', {}, true)
  close(c.r.o.piano.w, 130)
  close(c.r.o.piano.d, 34.4)
})
test('desk and support changes carry their contents, preserve locks and retain AP calibration', () => {
  const c = setup(),
    { r, g, s } = c
  resizeObject(c, 'stand', { h: 58.5 })
  close(r.o.ap.y, 58.5)
  resizeObject(c, 'ap', { w: 21, d: 15, h: 20 })
  upgradeAP(r)
  close(r.o.ap.w, 21)
  resizeObject(c, 'ap', {}, true)
  close(r.o.ap.h, 20.88)
  r.o.new1 = item('cup', 0, 0, 0, 0, { parent: 'desk', ox: 73, oz: 24 })
  resizeObject(c, 'desk', { h: 77, w: 145 })
  close(r.o.new1.y, 77)
  close(r.o.cab.y, 127)
  close(bounds(s, g, 'mouse').y1, 77)
  assert.ok(Math.abs(r.o.new1.ox) <= 68)
  const old = r.o.cab.w
  resizeObject(c, 'cab', { w: 99 })
  close(r.o.cab.w, old)
})
test('all equipment supports per-axis calibration and individual reset', () => {
  const c = setup(),
    { g, s } = c
  for (const k in s.poses) {
    const { current } = metrics(c, k)
    const result = resizeObject(c, k, { w: current.w + 1.2, d: current.d + 0.7, h: current.h + 1.3 })
    close(result.w, current.w + 1.2)
    close(result.d, current.d + 0.7)
    close(result.h, current.h + 1.3)
    resizeObject(c, k, {}, true)
    assert.deepEqual(metrics(c, k).current, current)
  }
  assert.equal(g.deviceSizes, undefined)
})
test('screen proportions, optional drive cover and rotated case measurements', () => {
  const c = setup('C'),
    { g, s } = c
  resizeObject(c, 'screen', { w: 81, d: 18, h: 37 })
  assert.ok(g.displayH >= (35.88 * 81) / 61.43 + 3.4)
  assert.ok(g.footD <= 18)
  g.psEdition = 'disc'
  close(size('ps', g)[0], 9.6)
  resizeObject(c, 'pc', { w: 25, h: 43, d: 38 })
  close(bounds(s, g, 'pc').d, 25)
  close(bounds(s, g, 'pc').w, 38)
  close(deviceScale('pc', g)[1], 43 / 40.8)
})
test('power, HDMI, computer and AP cable anchors follow their scaled models', () => {
  const c = setup(),
    { r, g, s, ui } = c
  resizeObject(c, 'ps', { w: 9.3, h: 40.3, d: 24 })
  resizeObject(c, 'pc', { h: 42 })
  resizeObject(c, 'strip', { w: 40, h: 3.9 })
  resizeObject(c, 'ap', { h: 23, d: 21.5 })
  const traces = wirePaths(s, g, 'bore', true),
    room = wireRoom(r, g, s, ui, traces)
  const start = name => traces.find(q => q.name === name).pts[0]
  close(start('PS5 → HDMI')[1], g.h + (16.42 * 40.3) / 36.6)
  close(start('PS5 电源')[2], s.poses.ps.z - (10.48 * 24) / 21.6)
  close(start('主机电源')[1], g.p + (5.6 * 42) / 40.8)
  const jack = room.find(k => k.name === '墙插 → 插排').pts[0]
  close(jack[2], r.power.panel.t + 5.34)
  const apEnd = room.find(w => w.name === 'AP 电源').pts.at(-1)
  close(apEnd[1], r.o.ap.y + (1.71 * 23) / 20.88)
  for (const w of [...traces, ...room]) assert.ok(w.length > 0 && w.pts.flat().every(Number.isFinite))
})
test('all room presets and all three desk layouts produce finite cable paths', () => {
  for (const scheme of ['A', 'B', 'C'])
    for (const layout of ['video', 'wall', 'ergo', 'swap']) {
      const c = setup(scheme),
        { s, r, g, ui } = c
      arrange(r, g, s, layout)
      const traces = wirePaths(s, g, 'bore', true),
        room = wireRoom(r, g, s, ui, traces)
      assert.ok(room.length >= 3)
      assert.ok(!checkRoom(r, g, s, ui).notes.some(n => n.includes('电钢琴') && n.includes('窗帘')))
      for (const t of [...traces, ...room]) assert.ok(t.pts.flat().every(Number.isFinite))
    }
})
test('new and built-in objects have independent visibility and linked cables', () => {
  const c = setup(),
    { r, s, g } = c
  r.o.new1 = item('shelf', 85, 145)
  follow(r)
  putLevel(r, 'new1', 30)
  putLevel(r, 'ps', 0)
  assert.equal(level(r, 'new1'), 30)
  assert.equal(level(r, 'mouse'), 100)
  assert.equal(linkVisible(r, 'PS5 电源'), false)
  const ids = objectLayers(c, [], wirePaths(s, g, 'bore')).flatMap(gr => gr.items.map(([k]) => k))
  for (const k of [
    'new1',
    'ps',
    'psStand',
    'psLTop',
    'psGrille',
    'psFront',
    'psRear',
    'psRBottom',
    'screen',
    'mouse',
    'backRail',
    'xi',
    'ap',
    'axA3',
  ])
    assert.ok(ids.includes(k), k)
})
test('digital accessories add on the desk or wall, keep their layers and resize manually', () => {
  const c = setup(),
    { r, g, s } = c
  const added = []
  for (const [kind, [name, w, d, h]] of Object.entries(products)) {
    assert.equal(variants[kind][0], name)
    assert.deepEqual(variants[kind].slice(1, 4), [w, d, h])
    const id = 'new' + r.next++
    added.push(id)
    r.o[id] = item(kind, r.L / 2, r.D / 2)
    mount(r, id, kind === 'wallStrip' ? 'north' : 'desk')
    const o = r.o[id]
    if (kind === 'wallStrip') {
      assert.equal(o.wall, 'north')
      assert.ok(['north', 'south', 'west', 'east'].includes(o.wall))
      close(o.z, o.d / 2)
      assert.ok(o.y > g.h && o.y + o.h < r.H)
    } else {
      assert.equal(o.parent, 'desk')
      close(o.y, g.h)
      assert.ok(o.y + o.h < g.h + g.s)
    }
    const changed = resizeObject(c, id, { w: w + 1.1, d: d + 0.4, h: h + 0.3 })
    close(changed.w, w + 1.1)
    close(changed.d, d + 0.4)
    close(changed.h, h + 0.3)
    if (kind === 'wallStrip') close(o.z, o.d / 2)
    else close(o.y, g.h)
    putLevel(r, id, 40)
    assert.equal(level(r, id), 40)
  }
  const ids = objectLayers(c, [], wirePaths(s, g, 'bore')).flatMap(gr => gr.items.map(([k]) => k))
  for (const id of added) assert.ok(ids.includes(id), id)
})

test('add all six, leaving the worktop and wall free from initial overlaps', () => {
  for (const order of [
    Object.keys(products),
    ['controller', 'chargeDock', 'cdPlayer', 'chargeStation', 'wallStrip', 'deskRack'],
  ]) {
    const ctx = setup()
    for (const kind of order) {
      const id = 'new' + ctx.r.next++
      assert.equal(placeItem(ctx, id, kind), '')
      const o = ctx.r.o[id]
      if (kind === 'wallStrip') {
        assert.equal(o.wall, 'north')
        close(o.z, 1.45)
      } else {
        assert.equal(o.parent, 'desk')
        close(o.y, ctx.g.h)
      }
    }
    assert.deepEqual(checkRoom(ctx.r, ctx.g, ctx.s, ctx.ui).notes, [])
  }
})

test('fit rotated products against desk axes and preserve rotation on copy and desk moves', () => {
  const ctx = setup()
  const { r, g, s } = ctx
  const desk = r.o.desk
  moveItem(r, 'desk', 145, 118)
  for (const key of ['stand', 'seat', 'low', 'piano', 'ap']) r.o[key].hidden = true
  rotateItem(r, 'desk', 37)
  assert.equal(placeItem(ctx, 'new1', 'chargeDock'), '')
  const origin = r.o.new1
  assert.equal(origin.a, 127)
  putLevel(r, 'new1', 0)
  assert.equal(placeItem(ctx, 'new2', 'chargeDock', origin), '')
  const twin = r.o.new2
  assert.equal(twin.a, 127)
  assert.equal(hit(origin, twin, 0), false)
  assert.equal(level(r, 'new2'), 100)
  rotateItem(r, 'desk', 90)
  for (const o of [origin, twin]) {
    close(o.a, 180)
    for (const point of corners(o)) {
      const q = roomToLocal(desk, point.x, point.z)
      assert.ok(Math.abs(q.x) <= desk.w / 2 && Math.abs(q.z) <= desk.d / 2)
    }
    assert.ok(!deskItems(r, g, s).some(d => hit(o, d)))
  }
  resizeObject(ctx, 'new2', { w: 8.4, h: 10 })
  close(origin.w, 5.2)
  close(twin.w, 8.4)
  replaceItem(r, 'new2', 'controller')
  close(twin.w, 16)
  close(origin.w, 5.2)
})

test('a strip sits flush after resizing or changing walls and detects blocked wall spans', () => {
  const ctx = setup(),
    { r } = ctx
  placeItem(ctx, 'new1', 'wallStrip')
  const o = r.o.new1
  assert.equal(wallConflict(r, o), '')
  assert.equal(placeItem(ctx, 'new2', 'wallStrip', o), '')
  assert.equal(hit(o, r.o.new2, 0), false)
  for (const [wall, axis, limit] of [
    ['north', 'z', 0],
    ['south', 'z', r.D],
    ['west', 'x', 0],
    ['east', 'x', r.L],
  ]) {
    mount(r, 'new1', wall)
    for (const depth of [2.9, 3.17, 1.21]) {
      resizeObject(ctx, 'new1', { d: depth })
      close(o.d, depth)
      close(Math.abs(limit - o[axis]), depth / 2, 0.00051)
    }
    resizeObject(ctx, 'new1', {}, true)
    close(o.d, 2.9)
    close(Math.abs(limit - o[axis]), 1.45)
  }
  mount(r, 'new1', 'north')
  moveItem(r, 'new1', r.power.x, 0)
  o.y = r.power.panel.bottom + 1
  assert.equal(wallConflict(r, o), '木板')
  mount(r, 'new1', 'east')
  moveItem(r, 'new1', r.L, r.D / 2)
  assert.equal(wallConflict(r, o), '阳台推拉门')
})

test('a full desk puts an oversized product on the floor and reports the change', () => {
  const ctx = setup()
  const message = placeItem(ctx, 'new1', 'deskRack', null, { w: 65, d: 57, h: 20 })
  assert.match(message, /桌面空间不足/)
  const item = ctx.r.o.new1
  close(item.y, 0)
  assert.equal(item.parent, '')
  assert.equal(item.mount, 'floor')
  assert.ok(!Object.values(ctx.r.o).some(o => o !== item && hit(item, o)))
})

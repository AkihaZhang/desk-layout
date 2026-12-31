import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Vector3, Quaternion } from 'three'
import { exercise } from './browser-helpers.mjs'

// Read the geometry actually exported from the website. Node transforms in
// GLB are meters, so convert back to cm before comparing with the editor.
async function load(file) {
  const blob = await readFile(file)
  assert.equal(blob.toString('ascii', 0, 4), 'glTF')
  assert.equal(blob.readUInt32LE(4), 2)
  assert.equal(blob.readUInt32LE(8), blob.length)
  const json = JSON.parse(blob.toString('utf8', 20, 20 + blob.readUInt32LE(12)))
  const { nodes, meshes, accessors, materials } = json
  const identity = new Matrix4().makeScale(100, 100, 100)
  const parents = new Map()
  for (const node of nodes) for (const child of node.children || []) parents.set(nodes[child], node)
  function world(node) {
    const parent = parents.get(node)
    const m = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation || [0, 0, 0])),
          new Quaternion(...(node.rotation || [0, 0, 0, 1])),
          new Vector3(...(node.scale || [1, 1, 1])),
        )
    return (parent ? world(parent) : identity.clone()).multiply(m)
  }
  const named = name => {
    const node = nodes.find(n => n.name === name)
    assert.ok(node, 'Missing node ' + name)
    return node
  }
  const walk = (node, cb) => {
    cb(node)
    for (const i of node.children || []) walk(nodes[i], cb)
  }
  const visit = (node, cb) =>
    walk(node, n => {
      if (n.mesh != null)
        for (const primitive of meshes[n.mesh].primitives)
          cb(n, accessors[primitive.attributes.POSITION], materials[primitive.material])
    })
  function extents(node) {
    const box = new Box3()
    visit(node, (child, a) => {
      const bound = new Box3(new Vector3(...a.min), new Vector3(...a.max)).applyMatrix4(world(child))
      box.union(bound)
    })
    assert.ok(!box.isEmpty(), node.name)
    return box
  }
  const position = name => new Vector3().applyMatrix4(world(named(name))).toArray()
  const notes = (n, desc) =>
    console.log(
      desc,
      n.map(x => Number(x.toFixed(3))),
    )
  const measurements = name => {
    const v = extents(named(name)).getSize(new Vector3()).toArray()
    notes(v, name)
    return v
  }
  return { nodes, named, position, extents, measurements, visit }
}
const near = (a, b, e = 0.002) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b)
const check = (a, b, e) => a.forEach((x, i) => near(x, b[i], e))
function backboard(model) {
  const plate = model.extents(model.named('木板本体'))
  const outlet = model.extents(model.named('左五孔插座'))
  near(plate.min.z, 0)
  near(plate.max.z, outlet.min.z)
  check(model.position('屏后双联五孔'), [81, 94.5, 1.8])
  check(model.measurements('木板本体'), [147.6, 24, 1.8])
  for (const side of ['左', '右']) {
    const socket = model.extents(model.named(side + '五孔插座'))
    near(socket.min.z, plate.max.z)
    assert.ok(
      socket.max.x < plate.max.x &&
        socket.min.x > plate.min.x &&
        socket.min.y > plate.min.y &&
        socket.max.y < plate.max.y,
    )
  }
}
function consoleModel(m, digital) {
  const name = 'PS5 Slim · ' + (digital ? '数字版' : '光驱版')
  const dims = m.measurements(name)
  check(dims, digital ? [8, 35.8, 21.6] : [9.6, 35.8, 21.6], 0.04)
  assert.equal(
    m.nodes.some(v => v.name === '光驱窗口'),
    !digital,
  )
  assert.equal(m.nodes.filter(v => v.name?.startsWith('USB-C · ')).length, 2)
  for (const k of ['黑色主机体', '上下散热风道', '金属圆环竖放支架', '背面接口']) m.named(k)
  for (const side of ['左', '右']) {
    const gloss = m.named(side + '上亮面侧盖'),
      matte = m.named(side + '下磨砂侧盖')
    const finish = node => {
      let roughness,
        faces = 0
      m.visit(node, (_node, acc, material) => {
        if (material.name === 'PS5 Slim · 亮面白' || material.name === 'PS5 Slim · 磨砂白') {
          faces = acc.count
          roughness = material.pbrMetallicRoughness?.roughnessFactor ?? 1
        }
      })
      assert.ok(faces > 900)
      return roughness
    }
    assert.ok(finish(gloss) < finish(matte))
  }
}
await exercise(async ({ click, select, number, download, change, frames }) => {
  const base = await load(await download('closed', 'full-room.glb'))
  backboard(base)
  consoleModel(base, true)
  const ps = base.position('PS5 Slim · 数字版')
  near(ps[1], 76.5 + 0.8)
  for (const name of ['电钢琴', '设备', '薄托板', '右侧立板圆孔', '显示器', '天花与回风口'])
    base.named(name)
  await select('desk')
  await number('[data-hnum="o.x"]', 112)
  await number('[data-hnum="o.z"]', 102)
  await change('desk', 'h', 78.5)
  await select('ps')
  await click('#wholePanel [data-set="psEdition"][data-val="disc"]')
  await frames()
  const moved = await load(await download('closed', 'moved-room.glb'))
  backboard(moved)
  consoleModel(moved, false)
  const after = moved.position('PS5 Slim · 光驱版')
  near(after[1], 78.5 + 0.8)
  assert.ok(Math.abs(after[2] - ps[2]) > 40)
  for (const kind of [
    'chargeDock',
    'cdPlayer',
    'wallStrip',
    'deskRack',
    'chargeStation',
    'controller',
  ]) {
    await click('[data-htab="add"]')
    await frames()
    await click('[data-create="' + kind + '"]')
    await frames()
  }
  const extra = await load(await download('closed', 'accessories-room.glb'))
  for (const [name, [w, h, d, turned]] of Object.entries({
    'DS5 手柄充电座': [5.2, 6.2, 15.9, true],
    '桌面小型 CD 机': [22, 7.5, 16],
    挂墙式固定插排: [32, 6.4, 5.4],
    桌面小型收纳架: [30, 22, 16],
    桌面充电站: [22, 8.5, 13],
    'DS5 手柄': [16, 6.6, 10.6],
  })) {
    const size = extra.extents(extra.named(name)).getSize(new Vector3())
    const width = turned ? d : w,
      depth = turned ? w : d
    assert.ok(size.x > width * 0.65 && size.x <= width + 0.05, name + ' width ' + size.x)
    assert.ok(size.y > h * 0.65 && size.y <= h + 0.05, name + ' height ' + size.y)
    assert.ok(size.z > depth * 0.65 && size.z <= depth + 0.05, name + ' depth ' + size.z)
  }
  near(extra.position('DS5 手柄充电座')[1], 78.5)
  near(extra.position('挂墙式固定插排')[1], 78.5 + 28)
  console.log(
    'Checked wall contact, socket position, both console meshes, ports, finishes and six new accessory meshes after changing desk position and height.',
  )
})

import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { products } from './products.mjs'
import catalog from '../src/model/accessories.json' with { type: 'json' }

const path = (key, ext) => new URL('../src/assets/accessories/' + key + '.' + ext, import.meta.url)

test('the six embedded products decode, fit their measured envelopes and stay within the scene budget', async () => {
  assert.deepEqual(Object.keys(catalog).sort(), Object.keys(products).sort())
  let draws = 0,
    triangles = 0,
    bytes = 0
  await MeshoptDecoder.ready
  for (const [key, [label, w, d, h]] of Object.entries(products)) {
    const data = await readFile(path(key, 'glb'))
    const image = await readFile(path(key, 'webp'))
    bytes += data.length + image.length
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    assert.equal(data.toString('ascii', 0, 4), 'glTF')
    assert.equal(data.readUInt32LE(8), data.length)
    const end = 20 + data.readUInt32LE(12)
    const file = JSON.parse(data.toString('utf8', 20, end))
    const bin = data.subarray(end + 8)
    assert.equal(file.nodes.length, 1, 'merge static subassemblies inside ' + label)
    assert.ok(!file.images?.some(x => x.uri))
    assert.ok(!file.buffers.some(x => x.uri))
    const node = file.nodes[0]
    const low = [Infinity, Infinity, Infinity],
      high = low.map(n => -n)
    const decoded = new Map()
    for (const [index, view] of file.bufferViews.entries()) {
      const c = view.extensions?.EXT_meshopt_compression
      if (!c) continue
      const unpacked = new Uint8Array(c.count * c.byteStride)
      const start = c.byteOffset || 0
      MeshoptDecoder.decodeGltfBuffer(
        unpacked,
        c.count,
        c.byteStride,
        bin.subarray(start, start + c.byteLength),
        c.mode,
        c.filter,
      )
      decoded.set(index, new DataView(unpacked.buffer))
    }
    for (const p of file.meshes[node.mesh].primitives) {
      draws++
      const indices = file.accessors[p.indices]
      assert.equal(indices.count % 3, 0)
      triangles += indices.count / 3
      const a = file.accessors[p.attributes.POSITION]
      assert.equal(a.componentType, 5123)
      const stride = file.bufferViews[a.bufferView].byteStride
      const points = decoded.get(a.bufferView)
      for (let i = 0; i < a.count; i++)
        for (let j = 0; j < 3; j++) {
          const n = points.getUint16((a.byteOffset || 0) + i * stride + 2 * j, true)
          const value = 100 * (n * node.scale[j] + node.translation[j])
          low[j] = Math.min(low[j], value)
          high[j] = Math.max(high[j], value)
        }
    }
    const reference = [w, h, d]
    for (let i = 0; i < 3; i++) {
      const anchor = i === 1 ? 0 : -reference[i] / 2
      assert.ok(Math.abs(low[i] - anchor) < 0.002, label + ' origin ' + low)
      assert.ok(Math.abs(high[i] - low[i] - reference[i]) < 0.002, label + ' size ' + high)
    }
  }
  console.log({ draws, triangles, bytes })
  assert.ok(draws <= 55 && triangles < 115000 && bytes < 900 * 1024)
})

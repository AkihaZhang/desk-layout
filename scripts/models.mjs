import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import catalog from '../src/model/accessories.json' with { type: 'json' }

const base = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const raw = resolve(base, '.cache/accessories')
const dest = resolve(base, 'src/assets/accessories')
await mkdir(dest, { recursive: true })

// Blender is needed only for changing the products. A fresh checkout builds
// the offline app and runs CI directly from the reviewed web assets.
execFileSync(
  process.env.BLENDER || 'blender',
  [
    '--background',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '--python',
    resolve(base, 'tools/blender/build.py'),
    '--',
    '--out',
    raw,
    '--thumbs',
    ...(process.argv.includes('--render') ? ['--render'] : []),
  ],
  { stdio: 'inherit' },
)

for (const key of Object.keys(catalog)) {
  const source = resolve(raw, key + '.glb')
  const packed = resolve(raw, key + '.packed.glb')
  // Flatten repeated parts inside one item only, preserving the PBR slots.
  execFileSync(process.execPath, [
    require.resolve('gltfpack/cli.js'),
    '-cc',
    '-mm',
    '-km',
    '-vp',
    '16',
    '-vn',
    '10',
    '-si',
    '0.58',
    '-se',
    '0.00055',
    '-sv',
    '-slb',
    '-i',
    source,
    '-o',
    packed,
  ])
  const data = await readFile(packed)
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  const parts = json.meshes.flatMap(mesh => mesh.primitives)
  const tris = parts.reduce((n, p) => n + json.accessors[p.indices].count / 3, 0)
  console.log(key, Math.ceil(data.length / 1024) + ' KiB', tris, 'triangles', parts.length, 'draws')
  await writeFile(resolve(dest, key + '.glb'), data)
  await copyFile(resolve(raw, key + '.webp'), resolve(dest, key + '.webp'))
}

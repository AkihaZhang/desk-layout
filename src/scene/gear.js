import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import catalog from '../model/accessories.json' with { type: 'json' }
import controller from '../assets/accessories/controller.glb'
import chargeDock from '../assets/accessories/chargeDock.glb'
import cdPlayer from '../assets/accessories/cdPlayer.glb'
import chargeStation from '../assets/accessories/chargeStation.glb'
import wallStrip from '../assets/accessories/wallStrip.glb'
import deskRack from '../assets/accessories/deskRack.glb'

const files = { controller, chargeDock, cdPlayer, chargeStation, wallStrip, deskRack }
const templates = new Map()

// A packed GLB may interleave normalized integers. Bake its local transforms
// once in float space, also making ordinary, uncompressed room exports portable.
function unpack(mesh, transform) {
  const src = mesh.geometry
  const geometry = new T.BufferGeometry()
  geometry.setIndex(src.index)
  for (const [name, attr] of Object.entries(src.attributes)) {
    const values = new Float32Array(attr.count * attr.itemSize)
    for (let i = 0, k = 0; i < attr.count; i++)
      for (let j = 0; j < attr.itemSize; j++) values[k++] = attr.getComponent(i, j)
    geometry.setAttribute(name, new T.BufferAttribute(values, attr.itemSize))
  }
  geometry.applyMatrix4(transform)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

function template(scene, entry, reflection) {
  const result = new T.Group()
  result.name = entry.model
  const [w, d, h] = entry.mm
  const box = new T.Box3().setFromObject(scene, true)
  const center = box.getCenter(new T.Vector3())
  const span = box.getSize(new T.Vector3())
  const fit = new T.Matrix4()
    .makeScale(w / (10 * span.x), h / (10 * span.y), d / (10 * span.z))
    .multiply(new T.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z))

  scene.traverse(child => {
    if (!child.isMesh) return
    const material = child.material
    if (material.metalness > 0.2) {
      material.envMap = reflection
      material.envMapIntensity = material.metalness > 0.85 ? 0.92 : 0.27
    }
    if (material.transparent) material.depthWrite = false
    const mesh = new T.Mesh(unpack(child, fit.clone().multiply(child.matrixWorld)), material)
    mesh.name = material.name
    mesh.castShadow = !material.transparent
    mesh.receiveShadow = true
    mesh.userData.borrow = true
    result.add(mesh)
  })
  return result
}

// The offline bundle has no runtime asset URLs. Only the six templates own
// geometry and materials. Every placed copy owns its transform and layer.
export async function loadAccessories(renderer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const studio = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const reflection = pmrem.fromScene(studio, 0.025, 0.1, 100, { size: 64 }).texture
  studio.dispose()
  pmrem.dispose()
  await Promise.all(
    Object.entries(catalog).map(async ([kind, entry]) => {
      const { scene } = await loader.parseAsync(files[kind].buffer, '')
      templates.set(kind, template(scene, entry, reflection))
    }),
  )
}

export function digitalAccessory(parent, kind) {
  const model = templates.get(kind)
  if (!model) return false
  parent.add(model.clone(true))
  return true
}

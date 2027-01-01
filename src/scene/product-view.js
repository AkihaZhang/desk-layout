import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { digitalAccessory } from './gear.js'
import catalog from '../model/accessories.json' with { type: 'json' }

// The dialog temporarily hosts the existing WebGL canvas. Orbit controls on
// the wrapper cannot pick, move or edit anything in the room underneath it.
export function productView(renderer, invalidate, restore) {
  const dialog = document.getElementById('productView')
  const field = dialog.querySelector('.productStage')
  const canvas = renderer.domElement
  const parent = canvas.parentElement
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 5000)
  const controls = new OrbitControls(camera, field)
  controls.zoomToCursor = true
  controls.minZoom = 0.65
  controls.maxZoom = 6
  controls.rotateSpeed = 0.72
  controls.zoomSpeed = 0.75
  const presets = dialog.querySelectorAll('[data-product-angle]')
  const add = dialog.querySelector('[data-product-add]')
  const pager = dialog.querySelector('.productPager')
  const kinds = Object.keys(catalog)
  let item, create, size, direction, keyIndex, fitWidth, fitHeight
  const key = new T.DirectionalLight(0xfff7ef, 1.52)
  const fill = new T.DirectionalLight(0xdfedff, 0.89)
  const rim = new T.DirectionalLight(0xffffff, 0.38)
  key.position.set(-55, 92, 45)
  fill.position.set(40, 52, -85)
  rim.position.set(50, -45, 70)
  scene.add(key, fill, rim, new T.HemisphereLight(0xfffdff, 0xe4e0e0, 1.28))
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.autoUpdate = false
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.012
  key.shadow.radius = 2

  function highlight(name) {
    for (const btn of presets)
      btn.setAttribute('aria-pressed', String(btn.dataset.productAngle === name))
  }

  function angle(name) {
    const from = { hero: direction, front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0.0001] }[name]
    controls.target.set(0, 0, 0)
    camera.position
      .set(...from)
      .normalize()
      .multiplyScalar(size.length() * 2)
    camera.zoom = 1
    controls.update()
    camera.updateMatrixWorld()
    // Project the actual mesh rather than the empty corners of its box.
    const bounds = new T.Box3(),
      point = new T.Vector3(),
      matrix = new T.Matrix4()
    item.updateMatrixWorld(true)
    item.traverse(o => {
      if (!o.isMesh) return
      matrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld)
      const pos = o.geometry.attributes.position
      for (let j = 0; j < pos.count; j++)
        bounds.expandByPoint(point.fromBufferAttribute(pos, j).applyMatrix4(matrix))
    })
    const extent = bounds.getSize(new T.Vector3())
    fitWidth = Math.max(extent.x, size.length() * 0.42)
    fitHeight = Math.max(extent.y, size.length() * 0.37)
    highlight(name)
    invalidate()
  }

  function display(kind, current) {
    item?.removeFromParent()
    keyIndex = kinds.indexOf(kind)
    pager.querySelector('span').textContent = keyIndex + 1 + ' / ' + kinds.length
    const product = catalog[kind]
    const [w, d, h] = product.mm.map(n => n / 10)
    size = current ? new T.Vector3(current.w, current.h, current.d) : new T.Vector3(w, h, d)
    item = new T.Group()
    digitalAccessory(item, kind)
    item.scale.set(size.x / w, size.y / h, size.z / d)
    item.position.y = -size.y / 2
    scene.add(item)
    const radius = size.length() * 0.55
    controls.maxTargetRadius = radius
    key.position.set(-0.55, 0.92, 0.45).multiplyScalar(radius * 3)
    Object.assign(key.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.01,
      far: radius * 6,
    })
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.needsUpdate = true
    direction = product.view || [0.56, 0.66, 1]
    dialog.querySelector('h2').textContent = product.label
    dialog.querySelector('[data-product-model]').textContent = product.model
    const mm = [size.x, size.z, size.y].map(n => Math.round(n * 1000) / 100)
    dialog.querySelector('[data-product-size]').textContent =
      (current ? '当前尺寸' : '参考尺寸') + '  ' + mm.join(' × ') + ' mm'
    const note = dialog.querySelector('[data-product-note]')
    note.textContent = product.note || ''
    note.hidden = !product.note || Boolean(current)
    angle('hero')
  }
  function show(kind, current, onAdd) {
    if (dialog.open || !Object.hasOwn(catalog, kind)) return
    create = onAdd
    pager.hidden = add.hidden = !create
    canvas.inert = true
    field.append(canvas)
    dialog.showModal()
    display(kind, current)
  }
  field.addEventListener('dblclick', () => angle('hero'))
  controls.addEventListener('change', () => {
    if (dialog.open) invalidate()
  })
  controls.addEventListener('start', () => {
    highlight('')
  })
  const observer = new ResizeObserver(() => {
    if (dialog.open) invalidate()
  })
  observer.observe(field)
  function step(n) {
    if (create) display(kinds[(keyIndex + n + kinds.length) % kinds.length])
  }
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  dialog.addEventListener('click', e => {
    const action = e.target.closest('button')?.dataset
    if (action?.productStep) step(Number(action.productStep))
    if (action?.productAngle) angle(action.productAngle)
    if (action?.productZoom) {
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * Number(action.productZoom),
        controls.minZoom,
        controls.maxZoom,
      )
      invalidate()
    }
    if (action?.productAdd !== undefined || action?.productClose !== undefined)
      dialog.close(action.productAdd !== undefined ? 'add' : '')
    if (e.target === dialog) {
      const box = dialog.getBoundingClientRect()
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
        dialog.close('')
    }
  })
  dialog.addEventListener('close', () => {
    const commit = dialog.returnValue === 'add' && create
    dialog.returnValue = ''
    create = null
    item.removeFromParent()
    item = null
    canvas.inert = false
    parent.append(canvas)
    restore()
    if (commit) commit(kinds[keyIndex])
  })
  function render() {
    const width = field.clientWidth,
      height = field.clientHeight
    if (!width || !height) return
    if (
      canvas.width !== Math.floor(width * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(height * renderer.getPixelRatio())
    )
      renderer.setSize(width, height, false)
    const unit = 1.22 * Math.max(fitWidth / width, fitHeight / height)
    camera.left = (-width * unit) / 2
    camera.right = -camera.left
    camera.bottom = (-height * unit) / 2
    camera.top = -camera.bottom
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return {
    show,
    render,
    get active() {
      return !!item
    },
  }
}

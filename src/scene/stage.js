import { sceneTip } from '../ui/hints.js'
import { productView } from './product-view.js'
import { loadAccessories } from './gear.js'
import { piece } from './pieces.js'
import { rad, roomToLocal } from '../model/space.js'
import { motionBudget } from './motion.js'
import {
  layerHit,
  hiddenAll,
  wireShown,
  level,
  altered,
  exposure,
  pickable,
  markDesk,
} from '../model/layers.js'
import { outletState, punch } from './outlet.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { group, pack, box, patch, V, release } from './parts.js'
import { devices } from './devices.js'
import { furniture, seatGuide } from './room.js'
import { createWires, wirePaths } from './wires.js'
import {
  size,
  deviceScale,
  base,
  bounds,
  visible,
  clamp,
  round,
  labels,
  info,
  COLORS,
  seatSpace,
  boreGeometry,
  boreCheck,
  normalizeBore,
} from '../model/state.js'

const host = document.getElementById('view'),
  overlay = document.getElementById('viewportLabels')
export function setup(get, callbacks) {
  let world = null
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  })
  const cv = renderer.domElement
  const motion = motionBudget(renderer, host, get, invalidate)
  cv.setAttribute('aria-label', '桌面布局交互模型。拖动物品，拖空白旋转。可在摆放面板用数字定位。')
  cv.tabIndex = 0
  host.append(cv)
  const inspection = productView(renderer, invalidate, () => {
    oldW = oldH = 0
    resize()
    invalidate()
  })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const scene = new T.Scene(),
    root = group(scene, '桌面布局规划'),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.5, 1800)
  const controls = new OrbitControls(camera, cv)
  controls.minZoom = 0.34
  controls.maxZoom = 6.5
  controls.maxPolarAngle = Math.PI * 0.529
  controls.minPolarAngle = 0.0001
  controls.rotateSpeed = 0.73
  controls.zoomSpeed = 0.82
  controls.screenSpacePanning = true
  controls.panSpeed = 0.84
  controls.enableDamping = false
  controls.zoomToCursor = true
  const hemi = new T.HemisphereLight(0xfffcf8, 0xe2e2ef, 1.59)
  scene.add(hemi)
  const light = new T.DirectionalLight(0xfff6e9, 1.84)
  light.position.set(268, 297, 233)
  light.target.position.set(91, 72, 12)
  scene.add(light, light.target)
  let shadowKey = ''
  light.shadow.autoUpdate = false
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  Object.assign(light.shadow.camera, {
    left: -216,
    right: 216,
    top: 216,
    bottom: -216,
    near: 3,
    far: 730,
  })
  light.shadow.normalBias = 0.115
  light.shadow.bias = -0.00021
  light.shadow.radius = 3.2
  light.shadow.camera.updateProjectionMatrix()
  const fill = new T.DirectionalLight(0xe9f4ff, 0.73)
  fill.position.set(-112, 118, 178)
  scene.add(fill)
  const soft = new T.DirectionalLight(0xf6fcff, 0.25)
  soft.position.set(125, 146, -162)
  scene.add(soft)
  // The desk close-up uses the same daylight and lamp modes as the room.
  // Heights and distances in this scene are centimetres.
  const deskLamp = new T.PointLight(0xffe5c7, 0, 540, 2)
  scene.add(deskLamp)
  function deskLighting({ r, g }) {
    const night = r.time === 'night',
      dusk = r.time === 'dusk'
    const lamp = r.o.lamp,
      q = roomToLocal(r.o.desk, lamp.x, lamp.z)
    const on = r.lightOn && !lamp.hidden ? level(r, 'lamp') / 100 : 0
    hemi.color.set(night ? 0x9bb5e9 : dusk ? 0xffe6d5 : 0xfffcf8)
    hemi.groundColor.set(night ? 0x858da8 : 0xe2e2ef)
    hemi.intensity = night ? 0.72 + on * 0.48 : dusk ? 1.35 : 1.59
    light.color.set(night ? 0x99bce7 : dusk ? 0xffd2a4 : 0xfff6e9)
    light.intensity = night ? 0.4 : dusk ? 1.55 : 1.84
    fill.intensity = night ? 0.27 : dusk ? 0.55 : 0.73
    soft.intensity = night ? 0.12 : 0.25
    deskLamp.position.set(q.x + g.w / 2, lamp.y - 9, q.z + g.d / 2)
    deskLamp.intensity = on * 37000
  }
  const deskRoot = group(root, '室内固定物'),
    items = group(root, '设备')
  let additions = null,
    addedKey = null,
    env = null,
    seat = null,
    objects = {},
    wiring = null,
    helper = null,
    pathList = [],
    pad = null,
    single = null
  let pending = 0,
    drawerAnimation = 0,
    oldW = 0,
    oldH = 0,
    framing = { width: 216, height: 175 },
    hot = null,
    drag = null
  const ray = new T.Raycaster(),
    pt = new T.Vector2()
  function syncAdditions() {
    const { r, g } = get(),
      d = r.o.desk
    const extra = Object.entries(r.o).filter(([k, o]) => o.parent === 'desk' && !o.hidden)
    const key = JSON.stringify([extra, d.x, d.z, d.a, g.h, g.w, g.d])
    if (key === addedKey) return
    release(additions)
    addedKey = key
    additions = group(root, '附加桌上物件')
    for (const [k, o] of extra) {
      const obj = piece(o, r),
        p = roomToLocal(d, o.x, o.z)
      const v = group(additions, o.kind + ' · ' + k, p.x + g.w / 2, g.h, p.z + g.d / 2)
      v.userData.layer = k
      v.rotation.y = rad(o.a - d.a)
      v.add(obj)
    }
    light.shadow.needsUpdate = true
  }
  function build() {
    for (let x of [...deskRoot.children]) release(x)
    for (let x of [...items.children]) release(x)
    const { g, ui } = get()
    objects = {}
    env = furniture(deskRoot, g, ui.route)
    release(seat?.root)
    seat = seatGuide(scene, g)
    if (g.cabX !== undefined) {
      let cp = env.cab
      const a = (g.cabA * Math.PI) / 180
      cp.scale.set(g.cabW / g.w, g.cabH / 109, g.cabD / 37)
      cp.rotation.y = a
      const p = V(g.w / 2, g.h + g.s, 18.5)
        .multiply(cp.scale)
        .applyAxisAngle(V(0, 1, 0), a)
      cp.position.copy(V(g.cabX, g.h + g.s, g.cabZ).sub(p))
    }
    for (let [id, fn] of Object.entries(devices)) {
      let obj = group(items, labels[id])
      obj.userData.key = id
      fn(obj, g.m, g)
      objects[id] = obj
      if (!['screen', 'mouse', 'keyboard', 'ps', 'left', 'right', 'bar'].includes(id))
        patch(obj, 0, 0, id === 'pc' ? 33 : id === 'hub' ? 15 : 42, id === 'pc' ? 46 : 10)
    }
    pad = group(items, '薄托板')
    if (g.p > 0) {
      box(pad, '#c6b7a3', 0, g.p / 2, 0, 26, g.p, 40, 0.45, 2)
      box(pad, '#ded1bd', 0, g.p - 0.12, 0, 25.9, 0.25, 39.8, 0.09)
      patch(pad, 0, 0, 34, 52, 0.042, 0.46)
      pack(pad)
    }
    markDesk(env, items, seat)
    syncAdditions()
    sync()
    openDrawers(false)
  }
  function previewDevice(before, key) {
    sync(true, key === 'screen' ? before : null)
  }
  function sync(live = false, previewScreen = null) {
    light.shadow.needsUpdate = true
    if (!live) world?.dirty()
    const { s, g } = get()
    for (let [id, o] of Object.entries(objects)) {
      const p = s.poses[id]
      o.position.set(p.x, base(s, g, id), p.z)
      o.rotation.y = (p.rot * Math.PI) / 2
      o.visible = visible(s, id)
      o.scale.set(...deviceScale(id, g))
      if (id === 'screen' && previewScreen)
        o.scale.set(...size(id, g).map((v, j) => v / size(id, previewScreen)[j]))
    }
    const a = s.poses.pc
    pad.visible = !a.top && s.pad && g.p > 0
    const [pcW, , pcD] = size('pc', g)
    pad.scale.set((pcW + 4) / 26, 1, (pcD + 3) / 40)
    pad.position.set(a.x, 0, a.z)
    pad.rotation.y = a.rot * Math.PI * 0.5
    if (env.cut) {
      env.cut.visible = !a.top
      env.solid.visible = a.top
    }
    seat.update(seatSpace(s, g))
    drawWires(live)
    selectedBounds()
    if (live) world?.syncEquipment()
    invalidate()
  }
  function drawWires(live = false) {
    light.shadow.needsUpdate = true
    if (!live) world?.dirty()
    const { s, g, ui } = get()
    pathList = wirePaths(s, g, ui.route, ui.net)
    single =
      ui.tab === 'wiring' &&
      pathList.find(
        a =>
          a.name === get().focusWire &&
          (ui.wire === 'all' || ui.wire === 'normal' || ui.wire === a.type),
      )
    wiring = createWires(
      root,
      single ? [single] : pathList,
      single ? single.type : ui.wire,
      ['port', 'corner', 'gap'].includes(ui.view),
      wiring,
    )
    invalidate()
  }
  function selectedBounds() {
    if (helper) {
      scene.remove(helper)
      helper.geometry.dispose()
      helper.material.dispose()
      helper = null
    }
    const { s, g, ui } = get(),
      id = ui.selected
    if (get().viewing || drag?.bore || !(ui.mark || hot || drag) || !objects[id]) return
    let key = drag?.id || hot || id
    if (!visible(s, key)) return
    const b = bounds(s, g, key),
      extra = 0.42
    let cube = new T.Box3(
      V(b.x1 - extra, b.y1 + 0.15, b.z1 - extra),
      V(b.x2 + extra, b.y2 + extra, b.z2 + extra),
    )
    helper = new T.Box3Helper(cube, info(s, g, ui.route).conflicts.has(key) ? 0xc25a34 : 0x188675)
    helper.material.depthTest = false
    helper.material.transparent = true
    helper.material.opacity = 0.76
    helper.renderOrder = 300
    scene.add(helper)
  }
  function openDrawers(animate = true) {
    const { ui, g } = get()
    if (!env) return
    cancelAnimationFrame(drawerAnimation)
    let dest = ui.drawers ? Math.min(28, g.d - 19) : 0,
      from = env.drawers.position.z,
      start = performance.now()
    if (animate && ui.view === 'top') view('top', true)
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      env.drawers.position.z = dest
      light.shadow.needsUpdate = true
      invalidate()
      return
    }
    function step(t) {
      const r = clamp((t - start) / 315, 0, 1)
      env.drawers.position.z = from + (dest - from) * (0.5 - 0.5 * Math.cos(Math.PI * r))
      light.shadow.needsUpdate = true
      invalidate()
      if (r < 1) drawerAnimation = requestAnimationFrame(step)
    }
    drawerAnimation = requestAnimationFrame(step)
  }
  function setupFrame() {
    if (inspection.active) return
    let w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    if (w !== oldW || h !== oldH) {
      renderer.setSize(w, h, false)
      oldW = w
      oldH = h
    }
    const aspect = w / h,
      ht = Math.max(
        framing.width / aspect,
        framing.height,
        get().ui.view === 'outlet' && h < 390 ? 19.3 : 0,
      )
    camera.left = (-ht * aspect) / 2
    camera.right = (ht * aspect) / 2
    camera.top = ht / 2
    camera.bottom = -ht / 2
    camera.updateProjectionMatrix()
    invalidate()
  }
  function view(mode, maintainZoom = false) {
    const { g, ui } = get(),
      w = g.w,
      d = g.d,
      h = g.h,
      u = g.u
    const portChange =
      ['port', 'corner', 'gap'].includes(ui.view) !== ['port', 'corner', 'gap'].includes(mode)
    const mobile = host.clientWidth < 600,
      extended = ui.drawers ? Math.min(28, g.d - 19) : 0
    const ps = get().s.poses.ps,
      psSize = size('ps', g),
      height = Math.max(psSize[1] * 1.38, psSize[2] * 1.42, psSize[0] * 1.55)
    const target = [ps.x, h + psSize[1] * 0.5, ps.z]
    const views = {
      psFront: [target, [0.73, 0.38, 1], height, height],
      psBack: [target, [0.53, 0.33, -1], height, height],
      xiView: [[w * 0.5, u + 4, d - 14.95 + extended], [0, 1, 0.068], 35, 33.8],
      phonesView: [[w / 6 - 1.4, u + 5, d - 15 + extended], [0, 1, 0.23], 37, 34],
      outlet: ui.socketSide
        ? [[g.plug, g.plugH, (g.wallZ || 0) + g.mount.t], [1.5, 0.78, 1], 26, 19]
        : [[g.plug, g.plugH ?? g.h + 18, 1.22 + (g.wallZ || 0) + g.mount.t], [0, 0, 1], 24, 15.4],
      angle: [[w * 0.52 + 8, h - 5.5, d * 0.49], [-0.3, 0.28, 1], w + 64, Math.max(h + g.s + 59, 182)],
      front: [[w * 0.5 + 5, h - 6.5, d * 0.5], [0, 0, 1], w + 41, Math.max(h + g.s + 59, 181)],
      top: [
        [w * 0.5, h, (d + extended) * 0.5],
        [0, 1, 0.00015],
        w + 27,
        Math.max(d + (extended ? extended + 44 : 27), 85),
      ],
      back: [[w * 0.53, h - 4.8, d * 0.31], [0.15, 0.12, -1], w + 49, h + g.s + 53],
      under: [[w * 0.5, u * 0.49, d * 0.55], [-0.093, 0.053, 1], w + 24, u + 28],
      floor: [[w * 0.5, u * 0.45, d * 0.5 + 16], [0, 1, 0.00015], w + 31, d + 78],
      port: [[w, u - 3.5, d * 0.5], [1, 0.045, 0.091], d + 19, Math.max(70, h - u + 51)],
      corner: [[w - 9, u - 2, d * 0.55], [0.81, 0.27, 1], d + 43, 91],
      gap: [
        [w + Math.max(4, g.gap) / 2, (h + u - g.drop - 4) / 2, d * 0.45],
        [0.013, 0.052, 1],
        Math.max(52, g.gap + 31),
        Math.max(53, h - u + g.drop + 29),
      ],
      room: [[(w + 135 + g.gap) * 0.5, 118, 45], [0.23, 0.19, 1], w + 211 + g.gap, 318],
    }
    const [look, offset, dw, dh] = views[mode] || views.angle
    framing = { width: dw, height: dh * (mobile ? 1.17 : 1), narrow: mobile }
    const c = V(...look)
    camera.position.copy(c).addScaledVector(V(...offset).normalize(), 530)
    controls.target.copy(c)
    if (!maintainZoom) camera.zoom = 1
    ui.view = mode
    if (portChange) drawWires()
    setupFrame()
    controls.update()
    invalidate()
  }
  function resize() {
    const narrow = host.clientWidth < 600
    if (framing.narrow !== undefined && framing.narrow !== narrow) {
      framing.height *= narrow ? 1.17 : 1 / 1.17
      framing.narrow = narrow
    }
    setupFrame()
  }
  let observer = new ResizeObserver(resize)
  observer.observe(host)
  function invalidate() {
    if (!pending) pending = requestAnimationFrame(paint)
  }
  function paint(t = performance.now()) {
    pending = 0
    if (inspection.active) return inspection.render()
    if (!env || !host.clientWidth) return
    const walking = world?.active && world.advance(t)
    if (walking) {
      motion.pulse()
      invalidate()
    }
    motion.frame(t)
    if (world?.active) {
      world.paint(t)
      return
    }
    const { ui, g } = get()
    deskLighting(get())
    const dir = camera.position.clone().sub(controls.target).normalize()
    env.lwall.visible = dir.x > -0.028 && dir.z > 0.08 && dir.y < 0.97
    env.walls.visible = dir.z > 0.12 && dir.y < 0.968 && ui.view !== 'floor'
    env.cab.visible =
      !g.noCabinet &&
      !ui.noCab &&
      dir.y < 0.605 &&
      dir.z > -0.28 &&
      ui.view !== 'under' &&
      ui.view !== 'floor'
    env.floor.visible = dir.y > -0.045
    env.piano.visible =
      !g.noPiano && ui.view !== 'port' && (dir.x < 0.68 || ui.view === 'room' || ui.view === 'corner')
    if (ui.view === 'port') {
      env.cab.visible = false
      env.walls.visible = false
      env.lwall.visible = false
    }
    const zone =
      ui.view === 'floor' || (ui.view === 'under' && dir.y > 0.34 && dir.z > -0.4 && ui.tab !== 'wiring')
    env.drawers.visible = env.desk.visible = !zone
    env.socket.visible = !zone && !g.remotePlug
    wiring.visible = !zone && !['xiView', 'phonesView'].includes(ui.view)
    seat.root.visible = ui.view === 'floor'
    additions.visible = !zone && ui.view !== 'outlet'
    const lid = env.cut?.getObjectByName('白色线槽盖')
    if (lid) lid.visible = !ui.lidOff
    if (ui.view === 'floor') {
      env.piano.visible = false
      env.lwall.visible = false
    }
    if (helper)
      helper.visible =
        !document.body.classList.contains('hide-pick') &&
        ui.view !== 'outlet' &&
        (!zone || (!get().s.poses.pc.top && (drag?.id || hot || ui.selected) === 'pc'))
    for (const id of Object.keys(objects))
      objects[id].visible = visible(get().s, id) && !(zone && base(get().s, g, id) >= g.h)
    camera.updateMatrixWorld()
    const { r } = get()
    const close = ui.view === 'outlet',
      variant = ui.socket || 'empty'
    outletState(env.socket, close ? variant : 'plan')
    if (close) {
      seat.root.visible = false
      env.piano.visible = env.cab.visible = false
      env.socket.visible = true
      if (variant !== 'plan') wiring.visible = false
    }
    if (helper && !pickable(objects[drag?.id || hot || ui.selected], r)) helper.visible = false
    const inspectPS = ui.view === 'psFront' || ui.view === 'psBack'
    if (inspectPS) {
      for (const a of [env.cab, env.walls, env.lwall, env.piano, env.socket, additions])
        a.visible = false
      if (helper) helper.visible = false
    }
    const preview = close
      ? exposure(variant)
      : inspectPS
        ? {
            ...Object.fromEntries(
              [
                ...Object.keys(objects).filter(id => id !== 'ps'),
                'pad',
                ...pathList.filter(w => !w.name.startsWith('PS5')).map(w => 'wire:' + w.name),
              ].map(k => [k, 0]),
            ),
          }
        : null
    if (close && variant === 'plan')
      for (const a of pathList) if (a.name !== '墙插 → 插排') preview['wire:' + a.name] = 0
    const shadowNow = [
      ui.view,
      ui.lidOff,
      ui.noCab,
      zone,
      env.piano.visible,
      env.cab.visible,
      env.walls.visible,
      ui.socket,
      r.tieWires,
      JSON.stringify(r.alpha),
    ].join('|')
    if (shadowKey !== shadowNow) {
      light.shadow.needsUpdate = true
      shadowKey = shadowNow
    }
    altered(scene, r, () => renderer.render(scene, camera), preview)
    const zEl = document.getElementById('zoomvalue'),
      zoom = Math.round(camera.zoom * 100) + '%'
    if (zEl.textContent !== zoom) zEl.textContent = zoom
    if (get().viewing) return
    if (close && ui.socketMeasure && variant === 'empty' && level(r, 'outlet') > 0) socketDimensions()
    else if (close || inspectPS || (!level(r, 'wires') && !ui.measure) || hiddenAll(r))
      overlay.innerHTML = ''
    else if (['xiView', 'phonesView'].includes(ui.view)) overlay.replaceChildren()
    else annotate()
  }
  function screenPos(coord) {
    const p = V(...coord).project(camera)
    return [(p.x * 0.5 + 0.5) * oldW, (-p.y * 0.5 + 0.5) * oldH]
  }
  function socketDimensions() {
    const { r, g } = get(),
      pieces = [],
      tags = []
    const side = level(r, 'socketL') ? -1 : level(r, 'socketR') ? 1 : 0
    if (!side) {
      overlay.innerHTML = ''
      return
    }
    const xy = (x, y, k = side) =>
      screenPos([g.plug + 4.32 * k + x, (g.plugH ?? g.h + 18) + y, (g.wallZ || 0) + g.mount.t + 1.078])
    const line = (a, b, dash = false) =>
      pieces.push(
        '<path d="M' +
          a[0] +
          ' ' +
          a[1] +
          'L' +
          b[0] +
          ' ' +
          b[1] +
          '" fill="none" stroke="#166e60" stroke-width="1.42" ' +
          (dash ? 'stroke-dasharray="3 2"' : '') +
          '/>',
      )
    const tag = ([x, y], t) => {
      if (x < 15 || x > oldW - 15 || y < 10 || y > oldH - 10) return
      tags.push(
        '<div class="tag dim" style="left:' +
          clamp(x, 42, oldW - 42) +
          'px;top:' +
          y +
          'px">' +
          t +
          '</div>',
      )
    }
    for (const [i, sign] of [
      [0, 1],
      [3, -1],
    ]) {
      const a = punch[i],
        b = punch[i + 1],
        y = a[2] + 0.81 * sign
      for (const k of [a, b]) {
        line(xy(k[1], k[2]), xy(k[1], y), true)
        line(xy(k[1], y - 0.11), xy(k[1], y + 0.11))
      }
      line(xy(a[1], y), xy(b[1], y))
      const [tx, ty] = xy(0, y)
      tag([tx, ty - sign * 15], ((b[1] - a[1]) * 10).toFixed(1) + ' mm')
    }
    if (side === -1 && level(r, 'socketR') && oldW >= 490 && oldH >= 400) {
      const v = (x, y) => xy(x, y, 1)
      const R = 1.52
      for (let a of punch.slice(3)) {
        const q = Math.sign(a[1]),
          p = v(a[1], a[2])
        line(p, v(a[1], a[2] + R), true)
        line(p, v(a[1] + 0.5 * q * R, a[2] + Math.cos(Math.PI / 6) * R))
        const path = Array.from({ length: 15 }, (_, i) =>
          v(
            a[1] + Math.sin((((q * Math.PI) / 6) * i) / 14) * 0.97,
            a[2] + Math.cos(((Math.PI / 6) * i) / 14) * 0.97,
          ),
        )
        for (let i = 1; i < path.length; i++) line(path[i - 1], path[i])
        tag(v(a[1] + q * 1.62, a[2] + 1.35), '30°')
      }
    }
    overlay.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg">' + pieces.join('') + '</svg>' + tags.join('')
  }
  function annotate() {
    const { ui, g, s, r } = get(),
      pc = s.poses.pc,
      b = bounds(s, g, 'pc'),
      isW = single
        ? wireShown(r, single)
        : level(r, 'wires') > 0 && ui.wire !== 'off' && ui.wire !== 'normal'
    if (!(
      ui.measure ||
      isW ||
      drag ||
      ui.view === 'floor' ||
      ui.view === 'port' ||
      ui.view === 'corner' ||
      ui.view === 'gap'
    )) {
      overlay.replaceChildren()
      return
    }
    const small = oldW < 620,
      sv = [],
      ht = [],
      occupied = []
    const put = (pos, t, cls = '', bg = null, offsetX = 0, offsetY = 0) => {
      const [a, b] = screenPos(pos)
      if (a < 0 || a > oldW || b < 0 || b > oldH) return
      const kw = t
        .replace(/[\x00-\x7f]/g, 'a')
        .split('')
        .reduce((v, x) => v + (x.charCodeAt(0) > 127 ? 12 : 6.8), 14)
      let x = clamp(a + offsetX, kw / 2 + 4, oldW - kw / 2 - 4),
        y = clamp(b + offsetY, isW ? (small ? 104 : 126) : small ? 65 : 83, oldH - 74)
      const overlaps = y0 =>
        occupied.some(q => Math.abs(q.x - x) < (kw + q.w) / 2 && Math.abs(q.y - y0) < 26)
      for (let j = 0; j < 10 && overlaps(y); j++)
        y = clamp(
          b + offsetY + Math.ceil((j + 1) / 2) * 28 * (j % 2 ? 1 : -1),
          small ? 92 : 113,
          oldH - 74,
        )
      if (overlaps(y)) return
      occupied.push({ x, y, w: kw })
      if (Math.hypot(x - a, y - b) > 12)
        sv.push(
          '<line x1="' +
            a +
            '" y1="' +
            b +
            '" x2="' +
            x +
            '" y2="' +
            y +
            '" stroke="' +
            (bg || '#165b51') +
            '" stroke-width="1.2"/>',
        )
      ht.push(
        '<div class="tag ' +
          cls +
          '" style="left:' +
          x +
          'px;top:' +
          y +
          'px;' +
          (bg ? 'background:' + bg + ';color:white;' : '') +
          '">' +
          t +
          '</div>',
      )
    }
    const dim = (a, b, t, warn = false) => {
      const [ax, ay] = screenPos(a),
        [bx, by] = screenPos(b),
        color = warn ? '#b55d28' : '#165b51'
      const len = Math.hypot(bx - ax, by - ay) || 1
      if (len < 9) return
      const dx = ((by - ay) * 5) / len,
        dy = ((ax - bx) * 5) / len
      sv.push(
        '<path d="M' +
          ax +
          ' ' +
          ay +
          'L' +
          bx +
          ' ' +
          by +
          'M' +
          (ax - dx) +
          ' ' +
          (ay - dy) +
          'L' +
          (ax + dx) +
          ' ' +
          (ay + dy) +
          'M' +
          (bx - dx) +
          ' ' +
          (by - dy) +
          'L' +
          (bx + dx) +
          ' ' +
          (by + dy) +
          '" stroke="' +
          color +
          '" fill="none" stroke-width="1.45"/>',
      )
      put(
        a.map((x, i) => (x + b[i]) / 2),
        t,
        warn ? 'caution' : 'dim',
        null,
        len < 65 ? 41 : 0,
        len < 65 ? 0 : -13,
      )
    }
    if (drag && !drag.bore)
      put(
        [drag.p.x, base(s, g, drag.id) + bounds(s, g, drag.id).y2 - base(s, g, drag.id), drag.p.z],
        labels[drag.id] + '  ' + round(drag.p.x) + ' / ' + round(drag.p.z),
        'dim',
        null,
        0,
        -23,
      )
    const showPort =
      level(r, 'desk') &&
      level(r, 'legs') &&
      level(r, 'rightLeg') &&
      level(r, 'bore') &&
      ui.route === 'bore' &&
      !pc.top &&
      ['port', 'corner', 'gap'].includes(ui.view)
    if (showPort) {
      const k = boreCheck(s, g),
        x = g.w + 0.45,
        y = k.y,
        z = k.z,
        point = [x, y, z]
      if (ui.view === 'port') {
        const guide = (a, b, c = '#65543c') => {
          const [ax, ay] = screenPos(a),
            [bx, by] = screenPos(b)
          sv.push(
            '<line x1="' +
              ax +
              '" y1="' +
              ay +
              '" x2="' +
              bx +
              '" y2="' +
              by +
              '" stroke="' +
              c +
              '" stroke-dasharray="5,4" stroke-width="1.4"/>',
          )
        }
        guide([x, g.u, k.front], [x, g.u, 0.2])
        guide([x, y - 8, z], [x, y, z])
        guide([x, y - 8, k.front], [x, y + 1, k.front])
        const arm = clamp(z + (z > g.d / 2 ? -10 : 10), 2.5, g.d - 3)
        guide([x, y, z], [x, y, arm])
        dim([x, y - 8, k.front], [x, y - 8, z], '前沿 ' + g.inset + ' cm', k.frontMargin < 3)
        dim([x, g.u, arm], [x, y, arm], '下移 ' + g.drop + ' cm', k.railMargin < 2)
        if (!g.noPiano && level(r, 'piano'))
          guide([x, Math.min(g.h + 3, 68.2), g.piano], [x, Math.max(3, y - 26), g.piano], '#914878')
        if (!g.noPiano && level(r, 'piano'))
          put([x, Math.min(g.h + 3, 68.2), g.piano], '琴罩前沿', '', null, 30, -12)
        if (!small) {
          put([x, g.u, 0.6], '抽屉底', '', null, 31, -9)
          put([x, g.u + 6, k.front], '桌前', '', null, -21, 0)
        }
        put(
          point,
          '开孔 Ø' + g.bore + ' mm',
          k.warnings.length ? 'caution' : 'dim',
          null,
          z > g.d / 2 ? -76 : 76,
          1,
        )
      } else if (ui.view === 'gap' && (g.noPiano || !level(r, 'piano'))) {
        put(point, !level(r, 'piano') ? '电钢琴已隐藏' : '钢琴已移开 · 查看全屋', 'dim', null, -60, -42)
      } else if (ui.view === 'gap') {
        const z0 = g.piano + 0.9,
          hh = Math.min(g.h - 3, 64.3),
          s0 = g.w,
          s1 = g.w + g.gap
        const arrow = (start, end, clr) => {
          const a = screenPos(start),
            b = screenPos(end)
          sv.push(
            '<path d="M' +
              a[0] +
              ' ' +
              a[1] +
              'L' +
              b[0] +
              ' ' +
              b[1] +
              'M' +
              a[0] +
              ' ' +
              (a[1] - 5) +
              'v10M' +
              b[0] +
              ' ' +
              (b[1] - 5) +
              'v10" stroke="' +
              clr +
              '" fill="none" stroke-width="1.7"/>',
          )
        }
        arrow([s0, hh, z0], [s1, hh, z0], '#114c46')
        arrow([s0, hh - 8, z], [s0 + 5, hh - 8, z], k.nearPiano && k.room < 0 ? '#b44717' : '#114c46')
        put([(s0 + s1) / 2, hh, z0], '净缝 ' + g.gap + ' cm', 'dim', null, 0, -23)
        put(
          [s0 + 2.5, hh - 8, z],
          '外弯约 5 cm',
          k.nearPiano && k.room < 0 ? 'caution' : 'dim',
          null,
          0,
          22,
        )
        if (!small) {
          put([s0 - 12, hh - 3, g.d], '右侧立板', '', null, 0, 0)
          put([s1 + 11, hh - 3, g.piano], '钢琴与琴罩', '', null, 0, 0)
        }
        put(
          [s0 + 2.5, hh - 15, z],
          k.nearPiano
            ? k.room < 0
              ? '相差 ' + round(-k.room) + ' cm'
              : '预计剩余 ' + k.room + ' cm'
            : '侧孔在琴前 · 深度错开',
          k.nearPiano && k.room < 0 ? 'caution' : 'dim',
          null,
          0,
          40,
        )
      } else
        put(
          point,
          (k.nearPiano ? '孔在琴后 · Ø' : '右侧孔 Ø') + g.bore + ' mm',
          k.warnings.length ? 'caution' : 'dim',
          null,
          -42,
          46,
        )
    } else if (ui.view === 'floor') {
      const { d, w } = g,
        area = seatSpace(s, g),
        { a, b: end, width } = area.free,
        gap = area.fit.gap
      if (!drag) {
        dim([a, 1, d * 0.04], [end, 1, d * 0.04], '净宽 ' + width + ' cm', width < g.seat)
        put([area.x, 1, d * 0.54], '腿位 ' + g.seat + ' cm', gap < 0 ? 'caution' : 'dim')
        put([area.x, 41.4, d + 19], '座位示意')
        if (!pc.top) {
          const padded = s.pad && g.p > 0
          const width = round(b.w + (padded ? (pc.rot % 2 ? 3 : 4) : 0)),
            depth = round(b.d + (padded ? (pc.rot % 2 ? 4 : 3) : 0))
          put([pc.x, b.y2, pc.z], (padded ? '含托板 ' : '机箱 ') + width + ' × ' + depth, 'dim')
        }
        if (gap < 0) put([area.x, 1, d * 0.83], '超出 ' + round(-gap) + ' cm', 'caution')
        if (ui.measure) dim([w + 3, 0, 0], [w + 3, 0, d], '深 ' + d)
      }
    } else if (ui.measure && !drag) {
      const { w, d, h, u } = g,
        loc = info(s, g, ui.route)
      if (level(r, 'desk') && ui.view !== 'under')
        dim([0, h + 0.4, d + 0.8], [w, h + 0.4, d + 0.8], '桌宽 ' + w + ' cm')
      if (ui.view === 'top' || camera.position.clone().sub(controls.target).normalize().y > 0.64) {
        dim([w + 3, h, 0], [w + 3, h, d], '深 ' + d)
        if (level(r, 'pc')) {
          if (pc.top) dim([b.x1, h + 41, b.z2], [b.x2, h + 41, b.z2], round(b.w) + ' cm')
          else put([pc.x, h + 0.6, pc.z], '机箱在桌下', 'dim')
        }
      } else {
        if (level(r, 'pc') && (!pc.top || loc.topSpace < 90))
          dim(
            [pc.x, b.y2, b.z2],
            [pc.x, b.y2 + loc.topSpace, b.z2],
            '顶空 ' + loc.topSpace + ' cm',
            loc.topSpace < 10,
          )
        if (level(r, 'pc')) dim([b.x1, b.y1 - 1, b.z2], [b.x2, b.y1 - 1, b.z2], round(b.w) + ' cm')
        if (!small) {
          if (level(r, 'drawer') && level(r, 'desk') && g.deskLook !== 'simple')
            dim([-3, 0, d], [-3, u, d], '抽屉下 ' + u + ' cm')
          if (level(r, 'cab') && !g.noCabinet)
            dim([w + 1.5, h, d], [w + 1.5, h + g.s, d], '柜下 ' + g.s + ' cm')
        }
      }
    }
    if (!showPort && single && isW && !drag && ui.view !== 'floor') {
      const ends = {
        '墙插 → 插排': ['墙插', '屏后插排'],
        'PS5 电源': ['PS5 电源口', '屏后插排'],
        显示器电源: ['显示器电源口', '屏后插排'],
        'PS5 → HDMI': ['PS5 输出', 'HDMI 输入'],
        主机电源: ['主机电源口', '屏后插排'],
        '显卡 → DP': ['显卡 DP', '显示器 DP'],
        'USB 上行': ['主板 USB', '集线器'],
        '3.5 mm → AUX': ['屏幕 3.5 mm', '音箱 AUX'],
        '主箱 → 副箱': ['右主箱', '左副箱'],
        条形音箱供电: ['条形音箱', '屏后插排'],
        主音箱供电: ['右主箱', '屏后插排'],
        网线预留: ['主板网口', '桌右后沿'],
        '键盘 → 集线器': ['键盘', '集线器'],
        '鼠标 → 集线器': ['鼠标', '集线器'],
        键盘直连: ['主板 USB', '键盘'],
        鼠标直连: ['主板 USB', '鼠标'],
      }
      const l = ends[single.name] || [single.name, '另一端'],
        c = COLORS[single.type]
      const start = single.pts[0],
        end = single.pts.at(-1),
        behind = screenPos(start)[0] < screenPos(end)[0] ? -1 : 1
      put(start, l[0], '', c, behind * 27, -32)
      put(end, l[1], '', c, -behind * 29, 31)
    } else if (!showPort && isW && !drag && ui.view !== 'floor') {
      const p = s.poses,
        include = (t, name) =>
          (ui.wire === 'all' || ui.wire === t) &&
          pathList.some(q => q.type === t && (!name || q.name === name) && wireShown(r, q))
      if (include('power', '墙插 → 插排') && !g.remotePlug)
        put(
          [g.plug + 3, (g.plugH || g.h + 18) - 1, 4 + g.mount.t + (g.wallZ || 0)],
          '屏后电源',
          '',
          COLORS.power,
          small ? -23 : -61,
          -39,
        )
      if (include('display', 'PS5 → HDMI') && s.ps)
        put([p.ps.x, g.h + 7, p.ps.z - 10], 'HDMI', '', COLORS.display, -15, -49)
      if (include('display', '显卡 → DP') && (pc.top || ui.route !== 'none'))
        put(
          pathList.find(p => p.name === '显卡 → DP')?.pts[0] || [pc.x, b.y1 + 19, pc.z],
          'DP',
          '',
          COLORS.display,
          31,
          9,
        )
      if (include('sound', '3.5 mm → AUX'))
        put([p.screen.x + 4, g.h + 14, p.screen.z - 3], '3.5 mm', '', COLORS.sound, 36, -49)
      if (include('usb') && s.hub) put([p.hub.x, g.h + 1.4, p.hub.z], 'USB', '', COLORS.usb, -13, 36)
      if (include('net') && ui.net) put([g.w, g.h + 6, 6], '网线预留', '', COLORS.net, 15, -30)
      if (!pc.top && (include('power') || include('usb') || include('display'))) {
        if (ui.route === 'bore') {
          const port = boreCheck(s, g)
          put(
            [g.w, port.y, port.z],
            '右板 Ø' + g.bore + ' mm',
            port.warnings.length ? 'caution' : 'dim',
            null,
            38,
            29,
          )
        } else
          put(
            [ui.route === 'side' ? g.w : g.pass, g.h - 8, 6],
            ui.route === 'side' ? '绕右侧板' : ui.route === 'none' ? '无下线通道' : '过线位待核',
            'caution',
            null,
            35,
            28,
          )
      }
    }
    overlay.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + sv.join('') + '</svg>' + ht.join('')
  }
  function pointer(e) {
    const r = cv.getBoundingClientRect()
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(pt, camera)
  }
  function layerAt(e, detail) {
    if (world?.active) return world.layerAt(e, detail)
    const { r, ui } = get(),
      preview = ui.view === 'outlet' ? exposure(ui.socket) : null
    if (preview && ui.socket === 'plan')
      for (const a of pathList) if (a.name !== '墙插 → 插排') preview['wire:' + a.name] = 0
    camera.updateMatrixWorld()
    pointer(e)
    return altered(scene, r, () => layerHit(ray.intersectObject(scene, true), detail), preview)
  }
  function hitTest(e) {
    camera.updateMatrixWorld()
    pointer(e)
    const candidates = [
      items,
      env.desk,
      env.legs,
      env.cab,
      env.drawers,
      env.piano,
      env.socket,
      additions,
    ].filter(x => x.visible)
    const hits = ray.intersectObjects(candidates, true)
    for (const o of hits) {
      if (o.object.material.userData.patch || !pickable(o.object, get().r)) continue
      let m = o.object,
        ok = true
      while (m && m.parent !== items) {
        if (!m.visible) ok = false
        m = m.parent
      }
      if (!ok) continue
      if (!m) return { object: o.object }
      if (m.visible) return { id: m === pad ? 'pc' : m.userData.key, point: o.point, object: o.object }
    }
  }
  function portHit(e, any = false) {
    const { ui, g, s } = get()
    if (
      ui.view !== 'port' ||
      ui.route !== 'bore' ||
      s.poses.pc.top ||
      !pickable(env.cut?.getObjectByName('孔套与走线组件'), get().r)
    )
      return null
    pointer(e)
    if (Math.abs(ray.ray.direction.x) < 0.15) return null
    const hit = ray.ray.intersectPlane(new T.Plane(V(1, 0, 0), -g.w - 0.15), new T.Vector3())
    if (!hit) return null
    const b = boreGeometry(g)
    return any || Math.hypot(hit.z - b.z, hit.y - b.y) < b.outer + 1 ? hit : null
  }
  function down(e) {
    if (world?.active || get().viewing) return
    if (e.button !== 0 || e.altKey || e.shiftKey || e.ctrlKey || e.metaKey || drag || !e.isPrimary)
      return
    if (
      ['outlet', 'psFront', 'psBack'].includes(get().ui.view) ||
      document.body.classList.contains('hide-pick')
    )
      return
    const port = portHit(e)
    if (port) {
      const { g } = get(),
        old = boreGeometry(g)
      drag = {
        bore: true,
        pointer: e.pointerId,
        start: [e.clientX, e.clientY],
        moved: false,
        dz: port.z - old.z,
        dy: port.y - old.y,
      }
      controls.enabled = false
      cv.setPointerCapture(e.pointerId)
      e.stopImmediatePropagation()
      cv.style.cursor = 'grabbing'
      hot = null
      selectedBounds()
      invalidate()
      return
    }
    const hit = hitTest(e)
    if (!hit || !hit.id) return
    const { s } = get(),
      p = s.poses[hit.id]
    drag = {
      id: hit.id,
      p,
      start: [e.clientX, e.clientY],
      before: { ...p },
      pointer: e.pointerId,
      hit: hit.point,
      moved: false,
    }
    controls.enabled = false
    cv.setPointerCapture(e.pointerId)
    e.stopImmediatePropagation()
    callbacks.select(hit.id)
    cv.style.cursor = 'grabbing'
    selectedBounds()
    invalidate()
  }
  function move(e) {
    if (world?.active || get().viewing) return
    if (drag && e.pointerId === drag.pointer) {
      const { g } = get()
      const dx = e.clientX - drag.start[0],
        dy = e.clientY - drag.start[1]
      if (!drag.moved && Math.hypot(dx, dy) < 3) return
      if (!drag.moved) {
        callbacks.before()
        drag.moved = true
      }
      motion.pulse()
      if (drag.bore) {
        const point = portHit(e, true)
        if (!point) return
        const k = boreGeometry(g)
        const inset = round(k.front - point.z + drag.dz),
          drop = round(g.u - point.y + drag.dy)
        if (g.inset === inset && g.drop === drop) return
        g.inset = inset
        g.drop = drop
        normalizeBore(g)
        env.movePort(g)
        drawWires()
        callbacks.boreMove?.()
        invalidate()
        return
      }
      pointer(e)
      let x = drag.before.x,
        z = drag.before.z
      if (Math.abs(ray.ray.direction.y) > 0.155) {
        let plane = new T.Plane(V(0, 1, 0), -drag.hit.y),
          dst = new T.Vector3()
        if (ray.ray.intersectPlane(plane, dst)) {
          x += dst.x - drag.hit.x
          z += dst.z - drag.hit.z
        }
      } else {
        const units = (camera.right - camera.left) / camera.zoom / oldW
        x += dx * units * (ray.ray.direction.z > 0 ? -1 : 1)
        z += dy * units
      }
      callbacks.move(drag.id, Math.round(x * 2) / 2, Math.round(z * 2) / 2)
      invalidate()
      return
    }
    if (
      e.buttons ||
      e.pointerType !== 'mouse' ||
      drag ||
      ['outlet', 'psFront', 'psBack'].includes(get().ui.view) ||
      document.body.classList.contains('hide-pick')
    )
      return
    if (portHit(e)) {
      hot = null
      cv.style.cursor = 'move'
      if (helper) {
        selectedBounds()
        invalidate()
      }
      return
    }
    const point = hitTest(e),
      h = point?.id || null
    sceneTip(e, point?.object)
    if (!h && !hot) cv.style.cursor = 'grab'
    if (h !== hot) {
      hot = h
      cv.style.cursor = hot ? 'move' : 'grab'
      selectedBounds()
      invalidate()
    }
  }
  function up(e) {
    if (world?.active) return
    if (!drag || drag.pointer !== e.pointerId) return
    if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId)
    let moved = drag.moved
    drag = null
    controls.enabled = true
    hot = null
    cv.style.cursor = 'grab'
    selectedBounds()
    callbacks.after(moved)
    invalidate()
  }
  cv.addEventListener('pointerdown', down, true)
  cv.addEventListener('pointermove', move, true)
  cv.addEventListener('pointerup', up, true)
  cv.addEventListener('pointercancel', up, true)
  cv.addEventListener('lostpointercapture', e => {
    if (drag) up(e)
  })
  cv.addEventListener('pointerleave', () => {
    if (!drag) {
      hot = null
      selectedBounds()
      invalidate()
    }
  })
  controls.addEventListener('change', () => {
    if (!world?.active && controls.state !== -1) motion.pulse()
    invalidate()
  })
  controls.addEventListener('start', () => {
    hot = null
    selectedBounds()
    cv.style.cursor = 'grabbing'
  })
  controls.addEventListener('end', () => {
    cv.style.cursor = 'grab'
    invalidate()
  })
  function zoom(f) {
    camera.zoom = clamp(camera.zoom * f, 0.34, 6.5)
    camera.updateProjectionMatrix()
    invalidate()
  }
  async function glb(closed = false) {
    if (world?.active) return world.glb(closed)
    const copy = root.clone(true)
    copy.scale.setScalar(0.01)
    for (let a of copy.children[0].children)
      a.visible = !(
        (a.name === '电钢琴' && get().g.noPiano) ||
        (a.name === '吊柜' && get().g.noCabinet) ||
        (a.name === '显示器后的电源' && get().g.remotePlug)
      )
    copy.children[1].children.forEach((a, i) => {
      if (a.userData.key) a.visible = visible(get().s, a.userData.key)
    })
    for (let a of [...copy.children]) if (a.name === '线缆') copy.remove(a)
    const props = copy.getObjectByName('附加桌上物件')
    if (props) props.visible = true
    const wires = createWires(copy, pathList, 'normal')
    copy.traverse(o => {
      if (o.material?.userData.patch) o.visible = false
    })
    outletState(copy, 'plan')
    altered(copy, get().r, null)
    const data = await new GLTFExporter().parseAsync(copy, {
      binary: true,
      onlyVisible: true,
      trs: true,
      maxTextureSize: 1536,
    })
    release(wires)
    return new Blob([data], { type: 'model/gltf-binary' })
  }
  async function snap() {
    if (world?.active) return world.snap()
    paint()
    const c = document.createElement('canvas')
    c.width = cv.width
    c.height = cv.height
    const ctx = c.getContext('2d')
    ctx.fillStyle =
      get().r.time === 'night' ? '#293a45' : get().r.time === 'dusk' ? '#f5e7d9' : '#edf1ef'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(cv, 0, 0)
    const r = overlay.getBoundingClientRect()
    if (overlay.querySelector('svg')) {
      const src = overlay.querySelector('svg').cloneNode(true)
      src.setAttribute('width', r.width)
      src.setAttribute('height', r.height)
      const im = new Image()
      im.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(src))
      try {
        await im.decode()
        ctx.drawImage(im, 0, 0, c.width, c.height)
      } catch {}
      ctx.scale(c.width / r.width, c.height / r.height)
      for (let e of overlay.querySelectorAll('.tag')) {
        const a = e.getBoundingClientRect(),
          st = getComputedStyle(e),
          x = a.x - r.x,
          y = a.y - r.y
        ctx.fillStyle = st.backgroundColor
        ctx.beginPath()
        ctx.roundRect(x, y, a.width, a.height, 5)
        ctx.fill()
        ctx.font = '600 ' + st.fontSize + ' "PingFang SC",sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = st.color
        ctx.fillText(e.textContent, x + a.width / 2, y + a.height / 2 + 1)
      }
    }
    return new Promise(resolve => c.toBlob(resolve, 'image/png'))
  }
  const cameraState = () => ({
    position: camera.position.toArray(),
    zoom: camera.zoom,
    target: controls.target.toArray(),
  })
  function loadCamera(p) {
    if (!p) return
    camera.position.fromArray(p.position)
    camera.zoom = p.zoom
    controls.target.fromArray(p.target)
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
  }
  function thumbnail() {
    const tmp = document.createElement('canvas'),
      ctx = tmp.getContext('2d')
    tmp.width = 208
    tmp.height = 136
    if (world?.active) world.paint()
    else paint()
    ctx.fillStyle = get().r.time === 'night' ? '#364755' : '#e9f0ed'
    ctx.fillRect(0, 0, tmp.width, tmp.height)
    const a = Math.min(tmp.width / cv.width, tmp.height / cv.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      cv,
      (tmp.width - cv.width * a) / 2,
      (tmp.height - cv.height * a) / 2,
      cv.width * a,
      cv.height * a,
    )
    return tmp.toDataURL('image/jpeg', 0.79)
  }
  function attach(factory) {
    world = factory({
      cv,
      host,
      renderer,
      get,
      invalidate,
      motion,
      source: () => ({ env, items, pad, objects, pathList }),
    })
    return world
  }
  function activate(home) {
    controls.enabled = !home
    if (!home) syncAdditions()
    cv.style.cursor = 'grab'
    world.enable(home)
    resize()
    invalidate()
  }
  return {
    collectibleSize: () => env?.drawers?.getObjectByName('RX-105 Ξ · 静态摆件')?.userData.dimensions,
    prepareAccessories: () => loadAccessories(renderer),
    inspectProduct(kind, current, onAdd) {
      world?.stopWalk()
      inspection.show(kind, current, onAdd)
    },
    attach,
    activate,
    reflow() {
      motion.size(motion.active)
      resize()
      invalidate()
    },
    endGesture() {
      if (drag) up({ pointerId: drag.pointer })
      world.endGesture()
      hot = null
      cv.style.cursor = 'grab'
      overlay.replaceChildren()
    },
    layerAt,
    thumbnail,
    motion,
    build,
    sync,
    previewDevice,
    syncDevice: () => sync(true),
    view,
    zoom,
    glb,
    snap,
    invalidate,
    selectedBounds,
    drawWires,
    openDrawers,
    cameraState,
    loadCamera,
    paths: () => pathList,
    paint,
  }
}

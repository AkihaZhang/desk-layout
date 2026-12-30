import { sceneTip } from '../ui/hints.js'
import { navigation } from './motion.js'
import { layerHit, level, altered, markEnv, pickable, assign } from '../model/layers.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { group, patch, V, PI } from './parts.js'
import { piece } from './pieces.js'
import { shell } from './shell.js'
import { wireRoom } from './house-wires.js'
import { createWires } from './wires.js'
import { clamp, copy, visible } from '../model/state.js'
import {
  deskItems,
  roomToLocal,
  type,
  rad,
  chair,
  framed,
  idNames,
  doorLeaf,
  localToRoom,
  moveItem,
  dockIfClose,
  follow,
  checkRoom,
} from '../model/space.js'
import { annotateHome } from './home-labels.js'

const extent = [-1, 1]
export function worldStage({ cv, host, renderer, get, invalidate, source, motion }, actions) {
  const scene = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 4800),
    persp = new T.PerspectiveCamera(65, 1, 1.3, 2200)
  const ctrl = new OrbitControls(ortho, cv)
  ctrl.minZoom = 0.32
  ctrl.maxZoom = 12
  ctrl.rotateSpeed = 0.68
  ctrl.zoomSpeed = 0.86
  ctrl.enableDamping = false
  ctrl.enablePan = true
  ctrl.zoomToCursor = true
  ctrl.screenSpacePanning = true
  ctrl.maxPolarAngle = PI * 0.496
  ctrl.minPolarAngle = 0.00008
  ctrl.enabled = false
  ctrl.addEventListener('change', () => {
    if (active && ctrl.state !== -1) motion.pulse()
    invalidate()
  })
  ctrl.addEventListener('start', () => {
    cv.style.cursor = 'grabbing'
  })
  ctrl.addEventListener('end', () => {
    cv.style.cursor = 'grab'
    invalidate()
  })
  const hemi = new T.HemisphereLight(0xfffcfa, 0xe4e0e0, 1.62)
  const sun = new T.DirectionalLight(0xfff6ed, 1.62),
    fill = new T.DirectionalLight(0xeef7fe, 0.78)
  const bounce = new T.DirectionalLight(0xf7eff4, 0.29),
    bulb = new T.PointLight(0xffe4bf, 0, 0, 2)
  scene.add(hemi, sun, sun.target, fill, bounce, bulb)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.14
  sun.shadow.bias = -0.00016
  const shadow = sun.shadow.camera
  sun.shadow.autoUpdate = false
  let lastShadow = ''
  const nav = navigation(persp, get, () => active && camera === persp, invalidate)
  const overlay = document.getElementById('homeLabels')
  let active = false,
    dirty = true,
    root = null,
    env = null,
    camera = ortho,
    items = {},
    roomCables = null,
    deskCables = null,
    deskInner = null,
    drawer = null,
    targets = [],
    cam = {},
    drag = null,
    hot = null,
    whole = [],
    checks = { notes: [], bad: new Set() },
    anchors = [],
    hover = null,
    clean = false
  let plane = new T.Plane(),
    pointer = new T.Vector2(),
    ray = new T.Raycaster()
  function disposeTree(tree) {
    if (!tree) return
    tree.removeFromParent()
    tree.traverse(o => {
      if (o.userData.borrow) return
      if (o.geometry) o.geometry.dispose()
      if (o.material?.userData?.dynamic) o.material.dispose()
    })
  }
  const borrow = (g, o) => {
    const t = o.clone(true)
    t.visible = true
    g.add(t)
    t.traverse(p => {
      if (p.isMesh) p.userData.borrow = true
    })
    return t
  }
  function install(r, g, s, ui) {
    const src = source(),
      e = src.env
    for (const [k, o] of Object.entries(r.o)) {
      const it = (items[k] = group(
        root,
        k === 'piano' ? '电钢琴' : k === 'desk' ? '书桌' : k === 'cab' ? '吊柜' : idNames(r, k),
      ))
      it.userData.rid = k
      if (k === 'desk') {
        const v = (deskInner = group(it, '桌面设备与主机', -g.w / 2, 0, -g.d / 2))
        borrow(v, e.desk)
        borrow(v, e.legs)
        drawer = borrow(v, e.drawers)
        const lid = v.getObjectByName('白色线槽盖')
        if (lid) lid.visible = !ui.lidOff
        const all = borrow(v, src.items)
        for (let obj of all.children) {
          const k = obj.userData.key
          if (k) obj.visible = visible(s, k)
          if (k || obj.name === '薄托板')
            obj.traverse(t => {
              if (t.isMesh) t.userData.device = k || 'pc'
            })
        }
        assign(patch(it, 0, 0, g.w * 1.42, g.d * 1.57, 0.066, 0.43), 'deskShade')
      } else if (k === 'cab') {
        const coll = group(it, '柜体')
        const t = borrow(coll, e.cab)
        t.rotation.set(0, 0, 0)
        t.scale.setScalar(1)
        t.position.set(-g.w / 2, -g.h - g.s, -18.5)
        coll.scale.set(o.w / g.w, o.h / 109, o.d / 37)
      } else if (k === 'piano') {
        const coll = group(it, '琴身')
        const t = borrow(coll, e.piano),
          [pw, ph, pd] = t.userData.sourceExtent
        t.position.set(-o.w / 2, 0, -o.d / 2)
        t.scale.set(o.w / pw, o.h / ph, o.d / pd)
        assign(patch(it, 0, 0, o.w * 1.34, o.d * 1.72, 0.091, 0.39), 'piano')
      } else {
        it.add(piece(o, r))
        assign(it, k)
      }
      it.traverse(c => {
        if (c.isMesh && !c.material.userData.patch) {
          c.userData.rid = k
          targets.push(c)
        }
      })
    }
  }
  // Use a temporary scale on the existing meshes while dragging. A committed
  // change rebuilds the actual geometry, cutouts, chair and screen supports.
  function refreshPiece(k) {
    if (!active || dirty || !items[k]) {
      dirty = true
      invalidate()
      return
    }
    const obj = items[k],
      { r } = get()
    targets = targets.filter(m => m.userData.rid !== k)
    for (const child of [...obj.children]) disposeTree(child)
    obj.scale.setScalar(1)
    obj.add(piece(r.o[k], r))
    obj.traverse(c => {
      if (c.isMesh && !c.material.userData.patch) {
        c.userData.rid = k
        targets.push(c)
      }
    })
    sync()
  }
  function previewSizes(before) {
    if (!active || !root || dirty) return
    const { r, g } = get()
    for (const [k, o] of Object.entries(r.o)) {
      const prev = before.r.o[k],
        v = items[k]
      if (!prev || !v) continue
      if (k === 'desk') {
        deskInner.position.set(-g.w / 2, 0, -g.d / 2)
        for (const node of deskInner.children) {
          if (node.name === '设备' || node.name === '线缆') continue
          node.scale.set(o.w / prev.w, o.h / prev.h, o.d / prev.d)
        }
      } else v.scale.set(o.w / prev.w, o.h / prev.h, o.d / prev.d)
    }
    sync()
  }
  function syncEquipment() {
    if (!active || !root || dirty || !deskInner) {
      dirty = true
      invalidate()
      return
    }
    const src = source(),
      all = deskInner.getObjectByName('设备')
    if (!all) {
      dirty = true
      invalidate()
      return
    }
    for (const d of all.children) {
      const a = d.userData.key ? src.objects[d.userData.key] : src.pad
      d.position.copy(a.position)
      d.quaternion.copy(a.quaternion)
      d.scale.copy(a.scale)
      d.visible = a.visible
    }
    sync(true)
  }
  function lighting() {
    const { r } = get(),
      { L, D, H, time } = r,
      ctr = [L * 0.5, H * 0.36, D * 0.5]
    const dusk = time === 'dusk',
      night = time === 'night',
      lamp = r.o.lamp,
      on = r.lightOn && !lamp.hidden && level(r, 'lamp') > 0
    hemi.color.set(night ? 0xb7cbef : dusk ? 0xf9e6d9 : 0xfffcf7)
    hemi.groundColor.set(night ? 0xaaaac6 : 0xece5e0)
    hemi.intensity = night ? 0.68 : dusk ? 1.37 : 1.61
    sun.color.set(night ? 0xa1c1ec : dusk ? 0xffd6a8 : 0xfff5e5)
    sun.intensity = night ? 0.32 : dusk ? 1.58 : 1.74
    let full = Math.max(L, D, H),
      hsize = full * 0.98
    sun.position.set(ctr[0] + full * 1.19, ctr[1] + full * (dusk ? 0.74 : 1.13), ctr[2] + 0.55 * full)
    sun.target.position.set(...ctr)
    Object.assign(shadow, {
      left: -hsize,
      right: hsize,
      top: hsize,
      bottom: -hsize,
      near: 2,
      far: full * 3.2,
    })
    shadow.updateProjectionMatrix()
    fill.position.set(-0.64, 0.83, 0.94)
    fill.intensity = night ? 0.26 : dusk ? 0.48 : 0.69
    bounce.position.set(0.34, 0.43, -0.68)
    bounce.intensity = night ? 0.11 : 0.28
    bulb.position.set(lamp.x, lamp.y - 9, lamp.z)
    bulb.intensity = on ? 32000 : 0
    bulb.distance = Math.max(460, full * 1.55)
  }
  function connect(reload = true) {
    const { r, g, s, ui } = get(),
      { pathList } = source()
    if (reload) {
      deskCables = createWires(
        deskInner,
        pathList.filter(p => p.name !== '墙插 → 插排'),
        r.wire,
        false,
        deskCables,
      )
    }
    whole = wireRoom(r, g, s, ui, pathList)
    roomCables = createWires(root, whole, r.wire, false, roomCables)
  }
  function populate() {
    const { r, g, s, ui } = get()
    disposeTree(root)
    roomCables = deskCables = null
    root = group(scene, '桌面布局规划')
    items = {}
    targets = []
    env = shell(root, r)
    markEnv(env)
    install(r, g, s, ui)
    lighting()
    dirty = false
    sync(true)
  }
  function sync(reload = false) {
    sun.shadow.needsUpdate = true
    if (!root || dirty) return
    const { r, g, s, ui } = get()
    for (const [k, o] of Object.entries(r.o)) {
      const v = items[k]
      if (!v) continue
      v.position.set(o.x, o.y, o.z)
      v.rotation.y = rad(o.a)
      v.visible = !o.hidden
    }
    const door = doorLeaf(r)
    env.leaf.position.set(door.x, 0, door.z)
    env.leaf.rotation.y = rad(door.a)
    env.swingTrim.position.copy(env.leaf.position)
    env.swingTrim.rotation.y = env.leaf.rotation.y
    drawer.position.z = ui.drawers ? Math.min(28, g.d - 19) : 0
    const lamp = r.o.lamp
    bulb.position.set(lamp.x, lamp.y - 9, lamp.z)
    checks = checkRoom(r, g, s, ui)
    connect(reload)
    root.updateMatrixWorld(true)
    invalidate()
  }
  function setFit(target, dir, dx, dy, dz, extra = 1) {
    camera = ortho
    const a = V(...dir).normalize(),
      u = V(0, 1, 0).cross(a).normalize(),
      v = a.clone().cross(u)
    const span = q => (dx * Math.abs(q.x) + dy * Math.abs(q.y) + dz * Math.abs(q.z)) * extra
    cam = { width: span(u), height: span(v) }
    ctrl.target.copy(target)
    ortho.position.copy(target).addScaledVector(a, Math.max(770, dx + dy + dz + 180))
    ortho.zoom = 1
    ctrl.enabled = active
    ctrl.update()
  }
  function roomOrient(r, g, s, h, mode) {
    const { L, D, H } = r,
      d = r.o.desk,
      p = r.o.piano
    const focus = k => r.o[k] || d
    const getPoint = (o, x, z, y) => {
      const q = localToRoom(o, x, z)
      return V(q.x, y, q.z)
    }
    if (mode === 'frontDoor') {
      let z = clamp(r.doorAt + r.doorW * 0.49, 25, D - 20)
      return [V(3, Math.min(146, 0.61 * H), z), V(L * 0.78, 52, D * 0.447), 76]
    }
    if (mode === 'sitting') {
      const seat = r.o.seat,
        eye = (chair(seat) ? seat.sit : seat.h) + 72
      const q = r.o.seat.hidden
        ? getPoint(d, s.poses.screen.x - g.w / 2, g.d / 2 + 40, 118)
        : getPoint(seat, 0, -3, clamp(eye, 92, 158))
      return [q, getPoint(d, s.poses.screen.x - g.w / 2, s.poses.screen.z - g.d / 2, g.h + 25), 63]
    }
    if (mode === 'music') {
      const pos = getPoint(p, 0, p.d / 2 + 99, 125)
      pos.x = clamp(pos.x, 2, L - 2)
      pos.z = clamp(pos.z, 2, D - 2)
      return [pos, getPoint(p, 0, 0, 59), 61]
    }
    if (mode === 'opposite') {
      return [V(L - 12, 142, Math.min(D - 25, 65)), V(L * 0.34, 73, D * 0.91), 69]
    }
    if (mode === 'walk') {
      return [V(L * 0.42, 135, D * 0.71), V(L * 0.46, 98, 0), 66]
    }
  }
  function resize() {
    let w = host.clientWidth,
      h = host.clientHeight
    if (!h || !w) return
    if (camera === ortho) {
      // In a router close-up the orthographic camera is outside the room.
      // Trim only foreground occluders, including for cursor hit testing.
      ortho.near = cam.near || 0.1
      const safeH = h < 420 ? 96 : 153,
        safeW = w < 545 ? 43 : 126
      const unit = Math.max(cam.width / Math.max(96, w - safeW), cam.height / Math.max(100, h - safeH))
      ortho.left = (-unit * w) / 2
      ortho.right = (unit * w) / 2
      ortho.top = (unit * h) / 2
      ortho.bottom = (-unit * h) / 2
    } else {
      persp.aspect = w / h
      persp.fov = Math.min(105, cam.fov + (persp.aspect < 1.22 ? (1.22 - persp.aspect) * 39 : 0))
    }
    camera.updateProjectionMatrix()
  }
  function view(mode, keep = false) {
    nav.stop()
    const { r, g, s, h } = get(),
      { L, D, H } = r,
      d = r.o.desk,
      center = V(L / 2, H / 2 - 3, D / 2)
    h.cam = mode
    const eye = roomOrient(r, g, s, h, mode)
    const before = camera.zoom
    hot = hover = null
    if (eye) {
      camera = persp
      ctrl.enabled = false
      cam = { fov: eye[2] }
      camera.position.copy(eye[0])
      camera.rotation.order = 'YXZ'
      camera.zoom = 1
      camera.lookAt(eye[1])
    } else if (mode === 'top')
      setFit(V(L / 2, 0, D / 2), [0, 1, 0.0002], L + 14, 0, D + 14, r.measure ? 1.13 : 1.02)
    else if (
      mode === 'axBack' ||
      (mode === 'focus' && h.selected === 'ap' && r.o.ap.kind === 'antenna' && !h.device)
    ) {
      const o = r.o.ap,
        back = mode === 'axBack',
        q = localToRoom(o, back ? 0.12 : 0.55, back ? -1 : 1)
      const c = localToRoom(o, 0, back ? -o.d * 0.39 : 0),
        dir = [q.x - o.x, back ? 0.2 : 0.58, q.z - o.z]
      setFit(
        V(c.x, o.y + o.h * (back ? 0.136 : 0.48), c.z),
        dir,
        o.w,
        back ? o.h * 0.37 : o.h,
        back ? o.d * 0.44 : o.d,
        back ? 1.16 : 1.08,
      )
      cam.near = 770 - Math.max(24, Math.hypot(o.w, o.h, o.d) * 0.71)
    } else if (mode === 'focus') {
      const o = h.device ? deskItems(r, g, s).find(v => v.id === h.device) || d : r.o[h.selected] || d
      const tall = !h.device && type(o) === 'table'
      const a = localToRoom(o, h.device === 'pc' && !s.poses.pc.top ? -0.08 : -0.52, 1)
      const dir = h.device
        ? [a.x - o.x, Math.max(0.1, h.device === 'pc' ? 0.14 : 0.63), a.z - o.z]
        : type(o) === 'seat' || type(o) === 'ap'
          ? [0.76, 0.64, 1]
          : [a.x - o.x, 0.46, a.z - o.z]
      const b = framed(o)
      setFit(
        V(o.x, o.y + o.h * 0.5 + (tall ? 28 : 0), o.z),
        dir,
        Math.max(48, b.dx * 2),
        o.h + (tall ? 68 : 15),
        Math.max(48, b.dz * 2),
        1.3,
      )
    } else if (mode === 'reverse') setFit(center, [0.54, 0.7, -1], L + 14, H + 7, D + 14, 0.98)
    else setFit(center, [-0.51, 0.73, 1], L + 14, H + 7, D + 14, 0.99)
    if (keep) camera.zoom = before
    resize()
    invalidate()
  }
  function enable(v) {
    active = v
    ctrl.enabled = active && camera === ortho
    if (active && !cam.width && !cam.fov) view(get().h.cam || 'overview')
    if (!active) {
      nav.stop()
      drag = null
      hot = hover = null
    }
    invalidate()
  }
  function visibility(force = false) {
    const { r, h } = get(),
      dir = ortho.position.clone().sub(ctrl.target).normalize(),
      inside = camera === persp
    const open = force || inside,
      top = dir.y > 0.972 && !open
    for (let [k, test] of Object.entries({
      north: dir.z > 0.045,
      south: dir.z < -0.045,
      west: dir.x > 0.045,
      east: dir.x < -0.045,
    })) {
      env.walls[k].visible = open || (!top && test && !h.cutWalls)
    }
    env.top.visible = open
    env.leaf.visible = open || env.walls.west.visible || top || !!h.showDoor
    env.lobby.visible = inside && !force && r.swing > 0
    const wiring = force || (r.wire !== 'normal' && r.wire !== 'off')
    const feed = wiring || env.walls[r.power.wall].visible || top,
      ap = h.cam === 'axBack' || wiring || env.walls[r.supply.wall].visible || top
    env.plugs.children[0].visible = feed
    env.plugs.children[1].visible = ap
    if (roomCables && !wiring)
      for (let mesh of roomCables.children) {
        mesh.visible =
          mesh.name === '墙插 → 插排'
            ? feed
            : mesh.name === '钢琴电源' || mesh.name === '主机 → AP'
              ? true
              : ap
      }
    if (wiring && roomCables) for (let mesh of roomCables.children) mesh.visible = true
    env.threshold.visible = !env.walls.west.visible
    for (let k of Object.keys(env.plinth)) env.plinth[k].visible = !env.walls[k].visible && !top
    env.swingTrim.visible = !env.leaf.visible && r.swing > 0
    for (let [k, o] of Object.entries(r.o)) {
      items[k].visible = !o.hidden
      if (k === 'lamp' && !open && (!r.ceiling || top || (h.cam === 'focus' && h.selected !== k)))
        items[k].visible = false
      if (
        k === 'cab' &&
        (top || h.hideCab || (dir.z < -0.12 && h.cam !== 'focus')) &&
        !open &&
        !(h.selected === 'cab' && h.mark)
      )
        items[k].visible = false
      if (!force && inside && h.cam === 'sitting' && k === 'seat') items[k].visible = false
      if (!force && inside && h.cam === 'music' && k === 'low') items[k].visible = false
    }
  }
  function paint(t = performance.now()) {
    if (!active || !host.clientWidth) return
    if (dirty || !root) populate()
    resize()
    visibility()
    camera.updateMatrixWorld()
    const { r, g, s, h, ui } = get()
    bulb.intensity = r.lightOn && !r.o.lamp.hidden ? 350 * level(r, 'lamp') : 0
    if (r.time === 'night') hemi.intensity = 0.68 + (0.36 * bulb.intensity) / 35000
    const key = [
      JSON.stringify(r.alpha),
      r.tieWires,
      r.wire,
      h.cam,
      items.lamp.visible,
      items.cab.visible,
      env.leaf.visible,
      env.walls.east.visible,
      env.top.visible,
      env.swingTrim.visible,
      env.plugs.children[0].visible,
      env.plugs.children[1].visible,
    ].join('|')
    if (key !== lastShadow) {
      sun.shadow.needsUpdate = true
      lastShadow = key
    }
    altered(root, r, () => renderer.render(scene, camera))
    const zEl = document.getElementById('zoomvalue'),
      z = Math.round(camera.zoom * 100) + '%'
    if (zEl.textContent !== z) zEl.textContent = z
    if (get().viewing) return
    annotateHome({ overlay, host, camera, r, g, s, h, ui, checks, anchors, hover, drag, hot, clean })
  }
  function zoom(f) {
    camera.zoom = clamp(camera.zoom * f, camera === ortho ? 0.32 : 0.72, camera === ortho ? 12 : 3.8)
    camera.updateProjectionMatrix()
    invalidate()
  }
  function cameraState() {
    return {
      eye: camera === persp,
      position: camera.position.toArray(),
      zoom: camera.zoom,
      target: ctrl.target.toArray(),
      rotation: camera.quaternion.toArray(),
      frame: cam,
    }
  }
  function loadCamera(p) {
    nav.stop()
    if (!p || (!p.frame?.width && !p.frame?.fov)) return
    camera = p.eye ? persp : ortho
    ctrl.enabled = active && !p.eye
    cam = p.frame
    camera.position.fromArray(p.position)
    camera.zoom = p.zoom
    ctrl.target.fromArray(p.target)
    if (p.eye) {
      camera.rotation.order = 'YXZ'
      camera.quaternion.fromArray(p.rotation)
    } else ctrl.update()
    resize()
    invalidate()
  }
  function coords(e) {
    const b = cv.getBoundingClientRect()
    pointer.set(((e.clientX - b.x) / b.width) * 2 - 1, 1 - ((e.clientY - b.y) / b.height) * 2)
    ray.near = camera.near
    ray.setFromCamera(pointer, camera)
  }
  function seen(c) {
    while (c) {
      if (!c.visible || c.material?.userData?.patch) return false
      c = c.parent
    }
    return true
  }
  function hit(e, all = false) {
    if (dirty || !root) populate()
    visibility()
    camera.updateMatrixWorld()
    coords(e)
    let collisions = all ? ray.intersectObject(root, true) : ray.intersectObjects(targets, false)
    for (let pt of collisions) {
      if (!seen(pt.object) || !pickable(pt.object, get().r)) continue
      const k = pt.object.userData.rid
      if (k || all)
        return { id: k, device: pt.object.userData.device, point: pt.point, object: pt.object }
    }
  }
  function layerAt(e, detail) {
    if (dirty || !root) populate()
    resize()
    visibility()
    camera.updateMatrixWorld()
    coords(e)
    return altered(root, get().r, () => layerHit(ray.intersectObject(root, true), detail))
  }
  function modeMeasure() {
    return get().h.tool === 'tape'
  }
  function down(e) {
    if (!active || drag || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || !e.isPrimary) return
    const { r, h, viewing } = get(),
      brush = document.body.classList.contains('hide-pick')
    if ((viewing || brush) && camera === ortho) return
    if (!viewing && modeMeasure() && !brush) {
      const t = hit(e, true)
      if (t) {
        if (anchors.length > 1) anchors = []
        anchors.push(t.point)
        hover = null
        actions.ruler?.(anchors)
        invalidate()
        e.stopImmediatePropagation()
      }
      return
    }
    const t = viewing || brush ? null : hit(e),
      o = r.o[t?.id],
      look = camera === persp || h.tool === 'orbit'
    if (look && camera === ortho) return
    if (!look && !t) return
    const k = t?.id,
      device = t?.device
    if (!look && o?.lock) {
      actions.select(k, device)
      e.stopImmediatePropagation()
      return
    }
    drag = {
      look,
      point: t?.point,
      k,
      device,
      id: e.pointerId,
      start: [e.clientX, e.clientY],
      before: device ? copy(get().s.poses[device]) : o ? copy(o) : null,
      moved: false,
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
    }
    if (!look) {
      actions.select(k, device)
      plane.set(V(0, 1, 0), -t.point.y)
    }
    ctrl.enabled = false
    cv.setPointerCapture(e.pointerId)
    e.stopImmediatePropagation()
    cv.style.cursor = 'grabbing'
    invalidate()
  }
  function move(e) {
    if (!active || !root) return
    if (drag && drag.id === e.pointerId) {
      const { r } = get(),
        d = drag
      let dx = e.clientX - d.start[0],
        dy = e.clientY - d.start[1]
      if (!d.moved && Math.hypot(dx, dy) < 3) return
      if (!d.moved && !d.look) actions.before()
      d.moved = true
      motion.pulse()
      if (d.look) {
        camera.rotation.set(
          clamp(d.pitch + (dy * 0.0041) / camera.zoom, -PI * 0.492, PI * 0.492),
          d.yaw + (dx * 0.0041) / camera.zoom,
          0,
          'YXZ',
        )
        invalidate()
        return
      }
      coords(e)
      const spot = ray.ray.intersectPlane(plane, V())
      let x = d.before.x,
        z = d.before.z
      if (spot && Math.abs(ray.ray.direction.y) > 0.095) {
        x += spot.x - d.point.x
        z += spot.z - d.point.z
      } else {
        const unit = (ortho.right - ortho.left) / ortho.zoom / host.clientWidth,
          dir = camera.getWorldDirection(V())
        x += (dx * -dir.z + dy * -dir.x) * unit
        z += (dx * dir.x - dy * dir.z) * unit
      }
      if (d.device) {
        const from = roomToLocal(r.o.desk, 0, 0),
          to = roomToLocal(r.o.desk, x - d.before.x, z - d.before.z)
        actions.moveDevice(d.device, d.before.x + to.x - from.x, d.before.z + to.z - from.z)
        return
      }
      const backup = { ...r.o[d.k] }
      moveItem(r, d.k, x, z, true, e.altKey)
      const { s, g, ui } = get()
      if (
        backup.x === r.o[d.k].x &&
        backup.y === r.o[d.k].y &&
        backup.z === r.o[d.k].z &&
        backup.parent === r.o[d.k].parent
      )
        return
      if (r.collision && checkRoom(r, g, s, ui).bad.has(d.k) && !e.altKey) {
        Object.assign(r.o[d.k], backup)
        follow(r)
      }
      sync()
      actions.moving?.(d.k)
      return
    }
    if (get().viewing || drag || e.pointerType !== 'mouse' || e.buttons) return
    if (document.body.classList.contains('hide-pick')) {
      if (hot) {
        hot = null
        invalidate()
      }
      return
    }
    if (modeMeasure()) {
      cv.style.cursor = 'crosshair'
      if (anchors.length === 1) {
        hover = hit(e, true)?.point
        invalidate()
      }
      return
    }
    if (camera === persp) {
      cv.style.cursor = 'grab'
      return
    }
    const item = hit(e)
    sceneTip(e, item?.object)
    if (get().h.tool === 'orbit') {
      cv.style.cursor = 'grab'
      return
    }
    const next = item?.device || item?.id || null
    if (next !== hot) {
      hot = next
      invalidate()
    }
    cv.style.cursor = hot ? (get().r.o[hot]?.lock ? 'pointer' : 'move') : 'grab'
  }
  function up(e) {
    if (!active || !drag || drag.id !== e.pointerId) return
    const { r } = get(),
      { look, k, device, moved } = drag
    drag = null
    if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId)
    ctrl.enabled = camera === ortho
    hot = null
    cv.style.cursor = 'grab'
    if (look && !moved && k) actions.select(k, device)
    if (!look && device && moved) {
      actions.endDevice()
      invalidate()
      return
    }
    if (!look && moved) {
      dockIfClose(r, k)
      sync()
      actions.finish(k)
    }
    invalidate()
  }

  for (let [event, f] of Object.entries({
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
  }))
    cv.addEventListener(event, f, true)
  cv.addEventListener('pointerleave', () => {
    if (!drag && active) {
      hot = hover = null
      invalidate()
    }
  })
  cv.addEventListener(
    'wheel',
    e => {
      if (active && camera === persp) {
        e.preventDefault()
        motion.pulse()
        zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1)
      }
    },
    { capture: true, passive: false },
  )
  async function glb(closed = false) {
    paint()
    const { r } = get(),
      w = r.wire
    try {
      r.wire = 'normal'
      connect(true)
      visibility(true)
      if (!closed) {
        env.top.visible = env.leaf.visible = env.walls.south.visible = env.walls.west.visible = false
        env.plinth.south.visible = env.plinth.west.visible = env.threshold.visible = true
        env.swingTrim.visible = r.swing > 0
        env.plugs.children[0].visible = env.walls[r.power.wall].visible
        env.plugs.children[1].visible = env.walls[r.supply.wall].visible
        if (!env.plugs.children[1].visible)
          for (let mesh of roomCables.children)
            if (['墙面 → AP', 'AP 电源'].includes(mesh.name)) mesh.visible = false
        if (!env.plugs.children[0].visible)
          for (let mesh of roomCables.children) if (mesh.name === '墙插 → 插排') mesh.visible = false
      }
      const model = root.clone(true)
      model.scale.setScalar(0.01)
      model.traverse(o => {
        if (o.material?.userData?.patch) o.visible = false
        delete o.userData.borrow
      })
      altered(model, r, null)
      r.wire = w
      connect(true)
      invalidate()
      const data = await new GLTFExporter().parseAsync(model, {
        binary: true,
        onlyVisible: true,
        trs: true,
        maxTextureSize: 1536,
      })
      return new Blob([data], { type: 'model/gltf-binary' })
    } finally {
      if (r.wire !== w && r.wire === 'normal') {
        r.wire = w
        connect(true)
      }
      invalidate()
    }
  }
  async function snap() {
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d')
    const ratio = renderer.getPixelRatio(),
      out = Math.min(3, Math.max(ratio, 2100 / host.clientWidth)),
      r = get().r
    try {
      renderer.setPixelRatio(out)
      clean = true
      paint()
      c.width = cv.width
      c.height = cv.height
      const bg = ctx.createLinearGradient(0, 0, 0, c.height)
      bg.addColorStop(0, r.time === 'night' ? '#222e39' : '#e8eeec')
      bg.addColorStop(1, r.time === 'night' ? '#43545e' : '#f6f3ed')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(cv, 0, 0)
      if (overlay.width) ctx.drawImage(overlay, 0, 0, c.width, c.height)
    } finally {
      renderer.setPixelRatio(ratio)
      clean = false
      invalidate()
    }
    return new Promise(resolve => c.toBlob(resolve, 'image/png'))
  }
  return {
    enable,
    endGesture() {
      if (drag) up({ pointerId: drag.id })
      hot = hover = null
      nav.stop()
    },
    view,
    layerAt,
    zoom,
    walk: nav.start,
    stopWalk: nav.stop,
    advance: nav.advance,
    paint,
    sync,
    refreshPiece,
    previewSizes,
    syncEquipment,
    connect,
    glb,
    snap,
    cameraState,
    loadCamera,
    get active() {
      return active
    },
    dirty() {
      dirty = true
      invalidate()
    },
    update: invalidate,
    resetTape() {
      anchors = []
      hover = null
      invalidate()
    },
    get paths() {
      return whole
    },
    get inside() {
      return camera === persp
    },
  }
}

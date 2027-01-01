import {
  variants,
  initialRoom,
  chair,
  label,
  moveItem,
  mount,
  normalizeRoom,
  releaseChildren,
  rotateItem,
  replaceItem,
  constrain,
  follow,
  checkRoom,
  arrange,
  syncGeometry,
  centerSeat,
  fixedItems,
} from '../model/space.js'
import { worldStage } from '../scene/home-scene.js'
import { limit, visible, clamp, round, info } from '../model/state.js'
import { placeItem } from '../model/placement.js'

import { icon as i } from './icons.js'
import { housePanels, listKinds } from './house-panels.js'
export const defaultHouse = {
  active: true,
  tab: 'place',
  selected: 'seat',
  mark: false,
  cam: 'overview',
  tool: 'move',
  cutWalls: false,
  hideCab: false,
  library: 'digital',
  newKind: 'controller',
  shelf: false,
}
const $ = s => document.querySelector(s)
export function createHouse({
  get,
  stage,
  lightChange,
  remember,
  message,
  icons,
  press,
  paintUI,
  changeDim,
  run,
  load,
  bookmarks,
  savedCamera,
}) {
  const panel = $('#wholePanel')
  const addable = new Set(Object.values(listKinds).flat())
  const drafts = new Map()
  panel.addEventListener('input', event => {
    if (!event.target.hasAttribute('data-add-dim')) return
    drafts.set(
      get().h.newKind,
      Array.from(panel.querySelectorAll('[data-add-dim]'), el => el.value),
    )
  })
  let lastTab = '',
    tape = null,
    world,
    scrolls = {}
  const actions = {
    before: remember,
    select: (k, device) => select(device || k),
    moveDevice(k, x, z) {
      moveDevice(k, x, z, true)
    },
    endDevice() {
      refresh()
      world.update()
    },
    moving(k) {
      const { r } = get(),
        o = r.o[k]
      for (let t of ['x', 'z', 'y', 'ox', 'oz']) {
        const e = $('[data-hnum="o.' + t + '"]')
        if (e) e.value = round(o[t])
      }
    },
    finish(k) {
      changed({ layout: true })
    },
    ruler(value) {
      tape = value.length === 2 ? round(value[0].distanceTo(value[1])) : 0
      hint()
    },
  }
  world = stage.attach(config => worldStage(config, actions))
  function switchMode(home) {
    const { h, ui, g } = get()
    h.active = home
    document.body.classList.toggle('in-house', home)
    press('[data-home]', e => (e.dataset.home === 'room') === home)
    $('.brand span').textContent = home ? '全屋布局 · 3D' : '书桌布局 · 3D'
    if (!home && g.noPiano && ['corner', 'gap'].includes(ui.view)) stage.view('angle')
    if (home && ['outlet', 'xiView', 'phonesView', 'psFront', 'psBack'].includes(ui.view))
      stage.view('angle')
    stage.activate(home)
    paintUI()
  }
  function moveDevice(k, x, z, live = false) {
    const { s, g, h } = get(),
      p = s.poses[k]
    p.x = round(x)
    p.z = round(z)
    limit(p, g, k, s.pad)
    stage.syncDevice()
    if (live) {
      for (let name of ['x', 'z']) {
        const el = $('[data-hnum="dev.' + name + '"]')
        if (el) el.value = p[name]
      }
    } else {
      h.mark = true
      refresh()
    }
  }
  function select(k) {
    const { h, r, s, ui } = get()
    const device = s.poses[k] && visible(s, k) ? k : null
    if (!device && !r.o[k]) return
    if (device) ui.selected = device
    h.device = device
    h.selected = device ? 'desk' : k
    h.mark = true
    h.tab = 'place'
    if (['focus', 'axBack'].includes(h.cam)) world.view('focus')
    refresh(true)
    world.update()
  }
  function hint() {
    const { h } = get()
    const inside = ['sitting', 'music', 'frontDoor', 'opposite', 'walk'].includes(h.cam)
    const str =
      h.tool === 'tape'
        ? tape == null
          ? '点选第一个表面'
          : tape === 0
            ? '再点另一处表面'
            : '直线距离 ' + tape + ' cm · 点击重测'
        : inside
          ? '拖动转头　·　WASD 移动　·　Q / E 升降'
          : h.tool === 'orbit'
            ? '拖动旋转　·　滚轮缩放　·　右键平移'
            : '拖动物品摆放　·　拖空白旋转　·　滚轮缩放'
    $('#homeHint').innerHTML =
      i(h.tool === 'tape' ? 'Ruler' : inside ? 'Eye' : 'MousePointer2') + '<span>' + str + '</span>'
    icons($('#homeHint'))
    document.body.classList.toggle('measuring', h.tool === 'tape')
  }
  function pickTab(key) {
    const { h } = get()
    h.tab = key
    refresh(true)
    world.update()
  }
  function changed({ build = false, layout = false, fit = false, reset = false, shape = true } = {}) {
    const { r, g, h } = get()
    if (layout) r.modified = true
    normalizeRoom(r)
    const before = JSON.stringify(g)
    syncGeometry(r, g)
    if (build || JSON.stringify(g) !== before) stage.build()
    if (shape) world.dirty()
    else world.sync(true)
    if (fit) world.view(h.cam)
    paintUI()
    if (reset) panel.scrollTop = 0
  }
  const { status, sectionAdd, sectionItem, sectionCheck, roomSettings } = housePanels({
    get,
    stage,
    bookmarks,
  })
  function refresh(reset = false) {
    const { r, h, g, s, ui } = get()
    if (!h.active) return
    if (get().viewing) return paintUI()
    if (!r.o[h.selected]) {
      h.selected = 'seat'
      h.mark = false
    }
    if (h.selected !== 'desk' || !s.poses[h.device] || !visible(s, h.device)) h.device = null
    if (!addable.has(h.newKind)) h.newKind = defaultHouse.newKind
    const check = checkRoom(r, g, s, ui)
    check.notes = [...new Set([...info(s, g, ui.route).warnings, ...check.notes])]
    if (lastTab) scrolls[lastTab] = panel.scrollTop
    const scroll = reset ? 0 : scrolls[h.tab] || 0
    lastTab = h.tab
    document.body.classList.toggle('inside', world.inside)
    press('[data-layout]', q => q.dataset.layout === (r.layout || 'video') && !r.modified)
    press('[data-htab]', q => q.dataset.htab === h.tab)
    press('[data-look]', q => q.dataset.look === h.cam)
    press(
      '.roomtools button',
      q =>
        ({
          move: h.tool === 'move',
          orbit: h.tool === 'orbit',
          tape: h.tool === 'tape',
          measure: r.measure,
          doorPath: r.doorPath,
          drawers: ui.drawers,
          wire: !['off', 'normal'].includes(r.wire),
          expand: document.body.classList.contains('expanded'),
        })[q.dataset.hact] === true,
    )
    const expand = $('[data-hact="expand"]'),
      big = document.body.classList.contains('expanded')
    expand.title = big ? '还原面板' : '展开模型区'
    expand.innerHTML = i(big ? 'Minimize2' : 'Maximize2')
    icons(expand)
    const badge = $('[data-htab="check"]')
    badge.classList.toggle('warning', check.notes.length > 0)
    status(check)
    panel.innerHTML =
      h.tab === 'place'
        ? sectionItem(check)
        : h.tab === 'size'
          ? roomSettings()
          : h.tab === 'add'
            ? sectionAdd()
            : sectionCheck(check)
    if (h.tab === 'add' && drafts.has(h.newKind)) {
      const fields = panel.querySelectorAll('[data-add-dim]')
      drafts.get(h.newKind).forEach((v, i) => {
        fields[i].value = v
      })
    }
    icons(panel)
    panel.scrollTop = scroll
    hint()
  }
  function add(kind, from = null, custom = null) {
    const ctx = get(),
      { r, h } = ctx
    if (ctx.viewing || !Object.hasOwn(variants, kind)) return
    if (Object.keys(r.o).length > 88) return message('物件较多，请先移除一些闲置物品')
    remember()
    const id = 'new' + r.next++
    const note = placeItem(ctx, id, kind, from, custom)
    Object.assign(h, { selected: id, device: null, tab: 'place', mark: true })
    if (h.cam === 'axBack') h.cam = 'focus'
    changed({ layout: true, reset: true, fit: h.cam === 'focus' })
    message('已添加' + label(r.o[id]) + (note ? ' · ' + note : ''))
  }
  const showProduct = kind => stage.inspectProduct(kind, null, key => add(key))
  function modify(key, val) {
    const { r, h, s, ui } = get(),
      k = h.selected,
      o = r.o[k]
    if (key === 'time' || key === 'lightOn') {
      lightChange(key, val)
      return
    }
    if (key === 'object') {
      select(val)
      return
    }
    if (key.startsWith('dev.') && h.device) {
      if (o.lock) return
      remember()
      const p = s.poses[h.device]
      moveDevice(h.device, key === 'dev.x' ? val : p.x, key === 'dev.z' ? val : p.z)
      return
    }
    if (key === 'library') {
      h.library = val
      refresh()
      return
    }
    if (key === 'newKind') {
      h.newKind = val
      refresh()
      return
    }
    if (key === 'cutWalls' || key === 'hideCab' || key === 'showDoor') {
      h[key] = val
      refresh()
      world.update()
      return
    }
    if (key === 'step') {
      r.step = Number(val)
      refresh()
      return
    }
    if ((['kind', 'mount'].includes(key) || key.startsWith('o.')) && o.lock) {
      message('请先解锁物件')
      return
    }
    remember()
    let shape = true,
      build = false,
      fit = false,
      layout = false
    if (key === 'drawers') {
      ui.drawers = val
      stage.openDrawers(false)
      shape = false
    } else if (key === 'net') {
      ui.net = val
      stage.drawWires()
      shape = false
    } else if (key === 'kind') {
      replaceItem(r, k, val)
      layout = true
      h.mark = true
      if (h.cam === 'axBack') world.view('focus')
      if (k === 'desk' && val === 'simple') ui.drawers = false
      if (k === 'ap' && val === 'disk') mount(r, k, 'ceiling')
      if (k === 'ap' && val !== 'disk' && o.mount === 'ceiling')
        mount(r, k, r.o.stand.hidden ? 'desk' : 'stand')
    } else if (key === 'mount') {
      mount(r, k, val)
      layout = true
      h.mark = true
    } else if (['boardT', 'drawerH', 'u', 'gap'].includes(key)) {
      changeDim(key, val)
      shape = true
      layout = true
    } else if (key.startsWith('o.')) {
      const q = key.slice(2)
      layout = true
      h.mark = true
      if (k === 'desk' && ['w', 'h', 'd'].includes(q)) changeDim(q, val)
      else if (q === 'a') rotateItem(r, k, val)
      else {
        o[q] = val
        if (q === 'y' && o.mount === 'floor') o.mount = 'free'
        if (q === 'sit' || q === 'h') if (chair(o)) o.arm = Math.max(o.sit + 6, Math.min(o.h - 9, o.arm))
        constrain(r, o)
        follow(r)
      }
      fit = h.cam === 'focus'
    } else if (key.includes('.')) {
      const [p, prop] = key.split('.')
      if (p === 'panel') {
        const a = r.power.panel,
          old = a[prop]
        if (prop === 'along') r.power.x += val - old
        if (prop === 'bottom') r.power.h += val - old
        a[prop] = val
      } else r[p][prop] = val
    } else {
      r[key] = key === 'snap' ? Number(val) : key === 'pianoCable' && val === 'off' ? false : val
      if (
        [
          'measure',
          'doorPath',
          'seatSpace',
          'boxes',
          'tags',
          'grid',
          'align',
          'collision',
          'snap',
          'step',
          'margin',
          'wire',
          'swing',
          'ceiling',
          'pianoCable',
          'poe',
        ].includes(key)
      )
        shape = false
      fit = ['L', 'D', 'H'].includes(key) || (key === 'measure' && h.cam === 'top')
    }
    changed({ shape, layout, build, fit })
  }
  function swapLayout(id) {
    const { r, g, h, s, ui } = get()
    remember()
    arrange(r, g, s, id)
    ui.drawers = false
    Object.assign(r, { layout: id, modified: false })
    Object.assign(h, { selected: 'seat', tab: 'place', mark: false, tool: 'move' })
    if (['focus', 'axBack'].includes(h.cam)) world.view('overview')
    if (['music', 'sitting'].includes(h.cam)) world.view(h.cam)
    changed({ build: true, reset: true })
    message(
      {
        video: '保留视频里的三张凳子和 AP 位置',
        ergo: '工学椅正对屏幕，琴凳移至键盘前',
        wall: '钢琴移到对墙，AP 放在壁板上',
        swap: '书桌靠阳台，椅子让开门区，原墙插与吊柜不动',
      }[id],
    )
  }
  function action(key) {
    const { r, g, h, s, ui } = get(),
      k = h.selected,
      o = r.o[k]
    if (key === 'resetPanel') {
      remember()
      r.power = { wall: 'north', x: 81, h: 94.5 }
      changed({ build: true })
      return
    }
    if (key === 'inspect') return stage.inspectProduct(o.kind, o)
    if (key === 'sizeEntry') {
      const form = $('[data-add-form]')
      form.scrollIntoView({ block: 'center' })
      form.querySelector('select').focus({ preventScroll: true })
      return
    }
    if (key === 'resetEntry') {
      drafts.delete(h.newKind)
      refresh()
      return
    }
    if (key === 'createSized') {
      if (!addable.has(h.newKind)) return
      const dims = {}
      for (const field of panel.querySelectorAll('[data-add-dim]')) {
        if (!field.reportValidity()) return
        dims[field.dataset.addDim] = field.valueAsNumber
      }
      if (Object.keys(dims).length === 3) add(h.newKind, null, dims)
      return
    }
    if (key === 'deskBody') return select('desk')
    if (key === 'drawers') {
      if (g.deskLook === 'simple') return message('当前是开放书桌，请先换回三抽书桌')
      modify('drawers', !ui.drawers)
      return
    }
    if (key === 'desk' || key === 'deskWire') {
      if (h.device) ui.selected = h.device
      switchMode(false)
      if (key === 'desk' && h.device) {
        $('[data-tab="layout"]').click()
        stage.view('angle')
        ui.mark = true
        stage.selectedBounds()
        paintUI(true)
      }
      if (key === 'deskWire') $('[data-tab="wiring"]').click()
      return
    }
    if (key === 'report' || key === 'add') return pickTab(key === 'add' ? 'add' : 'check')
    if (key === 'axBack') {
      h.mark = false
      world.view('axBack')
      refresh()
      return
    }
    if (key === 'focus' || key === 'fit') {
      if (k === 'ap') h.mark = false
      world.view(key === 'focus' ? 'focus' : 'overview')
      refresh()
      return
    }
    if (key === 'chair') {
      select('seat')
      return
    }
    if (key === 'expand') {
      run('expand')
      refresh()
      return
    }
    if (key === 'duplicate') {
      add(o.kind, o)
      return
    }
    if (key === 'saveState') return run('addSnapshot')
    if (key.startsWith('recall')) return run('readSnapshot' + key.slice(6))
    if (key.startsWith('drop')) return run('dropSnapshot' + key.slice(4))
    if (['move', 'orbit', 'tape'].includes(key)) {
      h.tool = key === 'tape' && h.tool === 'tape' ? 'move' : key
      if (key === 'move' && world.inside) world.view('overview')
      world.resetTape()
      tape = null
      refresh()
      world.update()
      return
    }
    if (key === 'wire' || key === 'apWire') {
      if (key === 'apWire') {
        h.tab = 'check'
        r.wire = 'net'
      } else {
        r.wire = ['off', 'normal'].includes(r.wire) ? 'all' : 'normal'
        if (r.wire === 'all') h.tab = 'check'
      }
      changed({ shape: false, reset: true })
      if (key === 'apWire') $('.hpaths')?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (key === 'plan') {
      r.boxes = r.doorPath = r.seatSpace = true
      world.view('top')
      refresh()
      world.update()
      return
    }
    if (['measure', 'doorPath'].includes(key)) {
      modify(key, !r[key])
      return
    }
    if (key === 'doorClose' || key === 'doorOpen') return modify('swing', key === 'doorClose' ? 0 : 90)
    if (o.lock && ['ccw', 'cw', 'pianoWall', 'pianoOpp', 'center', 'defaults'].includes(key)) return
    remember()
    if (key === 'lock') {
      o.lock = !o.lock
      refresh()
      return
    }
    if (key === 'hide') {
      if (k === 'desk') return
      o.hidden = !o.hidden
      if (o.hidden) releaseChildren(r, k)
      else if (r.alpha) delete r.alpha[k]
    }
    if (key === 'center') centerSeat(r, g, s)
    if (key === 'delete' && !fixedItems.includes(k)) {
      releaseChildren(r, k)
      delete r.o[k]
      if (r.alpha) delete r.alpha[k]
      h.selected = 'seat'
      h.mark = false
    }
    if (key === 'defaults') {
      const v = variants[o.kind]
      o.w = v[1]
      o.d = v[2]
      o.h = v[3]
      if (chair(o)) Object.assign(o, { sit: 46, arm: 65 })
      constrain(r, o)
    }
    if (key === 'resetSize') {
      const basic = initialRoom(g)
      for (const f of [
        'L',
        'D',
        'H',
        'doorAt',
        'doorW',
        'doorH',
        'hinge',
        'swing',
        'glass',
        'glassW',
        'glassH',
        'curtains',
        'curtainReach',
      ])
        r[f] = basic[f]
    }
    if (key === 'ccw' || key === 'cw') {
      rotateItem(r, k, o.a + (key === 'ccw' ? r.step : -r.step))
      h.mark = true
    }
    if (key === 'pianoWall' || key === 'pianoOpp') {
      const wall = key === 'pianoOpp'
      Object.assign(o, {
        a: wall ? 180 : 0,
        x: wall ? r.L - o.w / 2 - 23 : g.w + g.gap + o.w / 2,
        z: wall ? r.D - o.d / 2 - 1 : o.d / 2,
      })
      constrain(r, o)
      h.mark = true
    }
    changed({ layout: true, fit: key === 'resetSize' })
  }
  function keydown(e) {
    const { r, h } = get(),
      o = r.o[h.selected]
    if (e.key === 'Escape') {
      world.stopWalk()
      h.mark = false
      h.tool = 'move'
      world.resetTape()
      refresh()
      world.update()
      return
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (world.walk(e)) {
      e.preventDefault()
      return
    }
    if (h.device && e.key.startsWith('Arrow') && !o.lock) {
      e.preventDefault()
      remember()
      const n = e.shiftKey ? 5 : 1,
        p = get().s.poses[h.device]
      moveDevice(
        h.device,
        p.x + (e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0),
        p.z + (e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0),
      )
      return
    }
    if (h.device && e.key.toLowerCase() === 'r') {
      if (h.device === 'pc' && !o.lock) run('rotate')
      return
    }
    if (e.key.toLowerCase() === 'r') {
      action(e.shiftKey ? 'ccw' : 'cw')
      return
    }
    if (!e.key.startsWith('Arrow') || !o || o.lock || o.hidden || h.tool === 'orbit') return
    e.preventDefault()
    const n = e.shiftKey ? 5 : 1
    remember()
    moveItem(
      r,
      h.selected,
      o.x + (e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0),
      o.z + (e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0),
    )
    h.mark = true
    changed({ layout: true, shape: false })
  }
  document.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (!btn) return
    let { home, htab, look, hact, hopt, choice, layout, object, kind, create } = btn.dataset
    const { h } = get()
    if (home) {
      if (h.active !== (home === 'room')) switchMode(home === 'room')
      return
    }
    if (!h.active) return
    if (btn.dataset.return) {
      const k = btn.dataset.return,
        r = get().r,
        o = r.o[k]
      if (!o) return
      remember()
      o.hidden = false
      if (r.alpha) delete r.alpha[k]
      h.selected = k
      h.device = null
      h.mark = true
      changed({ layout: true })
      return
    }
    if (htab) pickTab(htab)
    else if (look) {
      h.mark = false
      world.view(look)
      refresh()
    } else if (hact) action(hact)
    else if (hopt) modify(hopt, choice)
    else if (layout) swapLayout(layout)
    else if (object) select(object)
    else if (kind) modify('kind', kind)
    else if (create) add(create)
    else if (btn.dataset.previewKind) showProduct(btn.dataset.previewKind)
  })
  document.addEventListener('change', e => {
    const t = e.target,
      { hnum, hselect, htoggle } = t.dataset
    if (hselect) modify(hselect, t.value)
    if (htoggle) modify(htoggle, t.checked)
    if (hnum) {
      const v = t.valueAsNumber
      if (!Number.isFinite(v)) {
        refresh()
        return
      }
      modify(hnum, round(clamp(v, Number(t.min), Number(t.max))))
    }
  })
  const init = () => {
    const { h } = get()
    switchMode(h.active)
    if (savedCamera) world.loadCamera(savedCamera)
    refresh()
  }
  return {
    world,
    showProduct,
    init,
    refresh,
    keydown,
    changed,
    switchMode,
    select,
    action,
    pickTab,
    clearTape() {
      world.resetTape()
      tape = null
    },
  }
}

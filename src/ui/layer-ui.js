import {
  equipment,
  smallLabels,
  parentLayer,
  level,
  putLevel,
  hasLayers,
  presets,
  objectLayers,
} from '../model/layers.js'
import { label } from '../model/space.js'

const $ = q => document.querySelector(q),
  $$ = q => [...document.querySelectorAll(q)]
const icon = k => '<i data-i="' + k + '"></i>'
const btn = (key, text, ic = '') =>
  '<button type="button" class="outlined" data-layer-op="' +
  key +
  '">' +
  (ic ? icon(ic) : '') +
  text +
  '</button>'
const groupNames = {
  added: '新增',
  bookshelf: '书籍',
  desktop: '设备',
  outlets: '插座',
  wood: '桌琴',
  room: '家具',
  walls: '门窗',
  runs: '线缆',
}
export function quickOpacity(r, k) {
  const v = level(r, k)
  return (
    '<div class="quickAlpha"><small>显示</small><div class="switches">' +
    [
      [100, '正常'],
      [20, '半透明'],
      [0, '隐藏'],
    ]
      .map(
        ([a, l]) =>
          '<button data-alpha-quick="' +
          k +
          '" data-to="' +
          a +
          '" aria-pressed="' +
          (v === a || (a === 20 && v > 0 && v < 100)) +
          '">' +
          l +
          '</button>',
      )
      .join('') +
    '</div><button class="link" data-layer-jump="' +
    k +
    '">显隐</button></div>'
  )
}
function pair(r, who, name, depth = 0) {
  const v = level(r, who)
  return (
    '<div class="alphaRow" data-row="' +
    who +
    '" data-depth="' +
    depth +
    '" data-dim="' +
    (v < 100) +
    '">' +
    '<button type="button" class="icon" aria-label="' +
    (v ? '隐藏' : '显示') +
    name +
    '" title="' +
    (v ? '隐藏' : '显示') +
    name +
    '" data-eye="' +
    who +
    '">' +
    icon(v ? 'Eye' : 'EyeOff') +
    '</button>' +
    '<span title="' +
    name +
    '">' +
    name +
    '</span>' +
    '<input type="range" aria-label="' +
    name +
    '不透明度" min="0" max="100" step="1" data-alpha="' +
    who +
    '" value="' +
    v +
    '" style="--v:' +
    v +
    '%">' +
    '<button type="button" class="alphaStep" title="切换正常、半透明与隐藏" data-cycle="' +
    who +
    '">' +
    v +
    '%</button></div>'
  )
}
export function layerUI({ get, stage, house, icons, remember, paintUI, message, run }) {
  let panel = $('#layerSide'),
    filters = 'all',
    query = '',
    lastSelected = '',
    dragging = null,
    brush = false,
    details = false,
    tap = null,
    changedOnly = false
  const opened = () => document.body.classList.contains('layers-on')
  function options() {
    const { h } = get()
    return objectLayers(get(), h.active ? house.world.paths : [], stage.paths())
  }
  function parents(key) {
    let k = key,
      res = []
    if (k.startsWith('book:')) {
      res.push('books')
      k = 'books'
    }
    if (k === 'socketPhotoL') res.push('socketL')
    if (k === 'socketPhotoR') res.push('socketR')
    if (k.startsWith('wire:')) {
      const lines = options().find(g => g.id === 'runs').items
      for (let i = lines.findIndex(([n]) => n === k) - 1; i >= 0; i--)
        if (lines[i][0].startsWith('cat:')) {
          k = lines[i][0]
          res.push(k)
          break
        }
    }
    if (k.startsWith('cat:')) res.push('wires')
    while (parentLayer[k]) {
      k = parentLayer[k]
      res.push(k)
    }
    return res
  }
  function badge() {
    const { r } = get(),
      enabled = hasLayers(r)
    const shortcut = $('[data-layer-op="toggle"]')
    shortcut.setAttribute('aria-pressed', String(opened()))
    shortcut.classList.toggle('has-opacity', enabled)
    const head = $('#layerIndicator')
    head.hidden = !enabled || opened() || (get().ui.view === 'outlet' && innerWidth < 1070)
    if (!head.hidden) head.textContent = '恢复显隐 · ' + Object.keys(r.alpha || {}).length
  }
  function setBrush(v) {
    brush = v
    if (!v) details = false
    tap = null
    document.body.classList.toggle('hide-pick', brush)
    if (brush) {
      get().h.mark = false
      get().ui.mark = false
      stage.selectedBounds()
      stage.invalidate()
    }
  }
  function open(active, key) {
    if (!active) setBrush(false)
    changedOnly = false
    if (active && document.body.classList.contains('expanded')) run('expand')
    document.body.classList.toggle('layers-on', active)
    if (active) {
      const tab = options().find(tab => tab.items.some(([k]) => k === key))
      filters = tab?.id || 'all'
      query = ''
      lastSelected = key || ''
      render(true)
      if (key)
        requestAnimationFrame(() => {
          const row = $('[data-row="' + key + '"]')
          if (row) {
            const pane = $('#alphaList')
            pane.scrollTop = Math.max(0, row.offsetTop - pane.offsetTop - pane.clientHeight * 0.3)
            row.classList.add('lit')
          }
        })
    } else {
      lastSelected = ''
      paintUI()
      panel.innerHTML = ''
    }
    badge()
    stage.invalidate()
  }
  function rows() {
    if (!opened()) return
    const { r } = get()
    const list = $('#alphaList')
    const groups = options().filter(g => filters === 'all' || g.id === filters || query || changedOnly)
    list.innerHTML =
      groups
        .map(g => {
          const items = g.items.filter(
            ([k, n]) =>
              (!changedOnly || level(r, k) < 100) &&
              (!query ||
                (
                  n +
                  ' ' +
                  (k === 'pc' ? '主机 电脑 金河田 台式机' : k === 'screen' ? '显示屏 屏幕' : '')
                )
                  .toLowerCase()
                  .includes(query.toLowerCase())),
          )
          if (!items.length) return ''
          return (
            '<section><div class="row space"><h3>' +
            g.caption +
            '</h3><button class="link" data-pack-alpha="' +
            g.id +
            '">切换整组</button></div>' +
            items.map(t => pair(r, ...t)).join('') +
            '</section>'
          )
        })
        .join('') || '<div class="alphaEmpty">没有匹配的物件</div>'
    icons(list)
  }
  function render(reset = false) {
    badge()
    if (!opened()) return
    const { r, h } = get()
    const st = reset ? 0 : $('#alphaList')?.scrollTop || 0
    const cats = options()
    if (!cats.some(g => g.id === filters)) filters = 'all'
    const count = Object.keys(r.alpha || {}).length
    panel.innerHTML =
      '<div class="alphaTop"><div class="row space"><h2>显隐与透明度</h2>' +
      '<div class="alphaTools"><button type="button" data-layer-op="brush" class="brushBtn" aria-pressed="' +
      brush +
      '" title="直接点模型逐件隐藏。拖动画面仍可转动视角">' +
      icon('MousePointer2') +
      (brush ? '退出点选' : '点选隐藏') +
      '</button><button class="icon" data-layer-op="close" title="关闭" aria-label="关闭显隐面板">' +
      icon('X') +
      '</button></div></div>' +
      '<div class="alphaPreset">' +
      btn('reset', '全部显示', 'Eye') +
      btn('zero', '全部隐藏', 'EyeOff') +
      btn('clear', '透视走线', 'Cable') +
      btn('outlet', '近看插座', 'Plug') +
      '</div>' +
      (brush
        ? '<div class="brushOptions"><span>点击物品隐藏</span><label class="toggle">细分部件<input id="detailPick" type="checkbox" ' +
          (details ? 'checked' : '') +
          '></label></div>'
        : '<small>拖动滑杆调整透明度，0% 隐藏。隐藏保留物件位置和占地。</small>') +
      '<div class="alphaFilters">' +
      [['all', '全部'], ...cats.map(g => [g.id, groupNames[g.id]])]
        .map(
          ([k, n]) =>
            '<button data-lcat="' + k + '" aria-pressed="' + (filters === k) + '">' + n + '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="visibilityFilter"><label class="searchRow">' +
      icon('Search') +
      '<input aria-label="搜索物件或线缆" id="layerSearch" placeholder="搜索物件或线缆" type="search"></label><button type="button" data-layer-op="changed" title="只看隐藏或半透明的物件" aria-pressed="' +
      changedOnly +
      '">已调整 <b id="changedCount">' +
      count +
      '</b></button></div></div>' +
      '<div id="alphaList"></div><div class="alphaFoot">' +
      '<label class="toggle">可穿过半透明物件点选<input type="checkbox" id="pickThrough" ' +
      (r.pierce !== false ? 'checked' : '') +
      '></label>' +
      '<label class="toggle">隐藏设备时一并隐藏接线<input type="checkbox" data-tie-cables ' +
      (r.tieWires ? 'checked' : '') +
      '></label></div>'
    $('#layerSearch').value = query
    icons(panel)
    rows()
    $('#alphaList').scrollTop = st
  }
  function repaint() {
    if (opened()) {
      render()
      stage.invalidate()
      return
    }
    paintUI()
    stage.invalidate()
    badge()
  }
  function value(k, v) {
    const { r } = get()
    putLevel(r, k, v)
    if (v)
      for (const parent of parents(k))
        if (!level(r, parent)) {
          putLevel(r, parent, 100)
          updateSlider(parent, 100)
        }
    if (k === 'cab' && v > 0) {
      get().ui.noCab = false
      get().h.hideCab = false
    }
  }
  function updateSlider(k, val) {
    const row = $('[data-row="' + k + '"]')
    if (!row) return
    const input = row.querySelector('input'),
      b = row.querySelector('button'),
      tag = row.querySelector('.alphaStep')
    row.dataset.dim = String(val < 100)
    input.value = val
    input.style.setProperty('--v', val + '%')
    tag.textContent = val + '%'
    b.innerHTML = icon(val ? 'Eye' : 'EyeOff')
    icons(b)
    b.title = (val ? '隐藏' : '显示') + row.querySelector('span').textContent
    b.setAttribute('aria-label', b.title)
  }
  function set(k, v) {
    remember()
    value(k, v)
    repaint()
  }
  function preset(key) {
    const { r, h, ui } = get()
    remember()
    if (key === 'reset') {
      if (r.prevWire) {
        if (ui.wire === 'all') ui.wire = r.prevWire.desk
        if (r.wire === 'all') r.wire = r.prevWire.room
        delete r.prevWire
      }
      r.alpha = {}
      ui.noCab = false
      h.hideCab = false
      h.cutWalls = false
      ui.lidOff = false
      if (r.wire === 'off') r.wire = 'normal'
      if (ui.wire === 'off') ui.wire = 'normal'
      stage.drawWires()
    } else if (key === 'zero') {
      r.alpha = {}
      for (const g of [...options(), ...objectLayers({ ...get(), h: { ...h, active: true } })])
        for (const [k, , depth] of g.items) if (!depth) putLevel(r, k, 0)
      putLevel(r, 'legGuide', 0)
      for (const k of ['ps', 'left', 'right', 'bar', 'hub', 'pad']) putLevel(r, k, 0)
      h.mark = false
      ui.mark = false
    } else {
      r.alpha = { ...presets[key] }
      if (key === 'clear') {
        r.prevWire ??= { desk: ui.wire, room: r.wire }
        if (h.active) {
          r.wire = 'all'
          house.world.sync(true)
        } else {
          ui.wire = 'all'
          stage.drawWires()
          if (ui.view === 'outlet') stage.view('back')
        }
      }
    }
    repaint()
  }
  function outlet() {
    if (opened()) open(false)
    if (get().h.active) $('[data-home="desk"]').click()
    run('outlet')
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'layerSearch') {
      query = e.target.value
      rows()
      $('#alphaList').scrollTop = 0
      return
    }
    const k = e.target.dataset.alpha
    if (!k) return
    if (dragging !== k) {
      remember()
      dragging = k
    }
    const v = e.target.valueAsNumber
    value(k, v)
    updateSlider(k, v)
    stage.invalidate()
    badge()
  })
  document.addEventListener('change', e => {
    if (e.target.hasAttribute('data-tie-cables')) {
      remember()
      get().r.tieWires = e.target.checked
      repaint()
      return
    }
    if (e.target.id === 'detailPick') {
      details = e.target.checked
      return
    }
    if (e.target.id === 'pickThrough') {
      get().r.pierce = e.target.checked
      return
    }
    if (e.target.dataset.alpha) {
      dragging = null
      badge()
      stage.invalidate()
      if ($('#changedCount')) $('#changedCount').textContent = Object.keys(get().r.alpha || {}).length
    }
  })
  document.addEventListener('click', e => {
    const el = e.target.closest('button')
    if (!el) return
    const {
      layerOp: op,
      lcat,
      alphaQuick,
      layerJump,
      eye,
      cycle,
      to,
      packAlpha,
      home,
      look,
      layout,
      hact,
      camera,
      action,
    } = el.dataset
    const { r, s } = get()
    if (el.dataset.visibility) {
      const k = el.dataset.visibility
      if (k === 'wires' && get().h.active && r.wire === 'off') {
        remember()
        r.wire = 'normal'
        house.world.sync(true)
        value(k, 100)
        repaint()
        return
      }
      return set(k, level(r, k) > 0 ? 0 : 100)
    }
    if (el.dataset.suite) {
      remember()
      const all = equipment(s),
        opacity = all.every(k => !level(r, k)) ? 100 : 0
      for (const k of all) value(k, opacity)
      repaint()
      return
    }
    if (layerJump !== undefined) return open(true, layerJump)
    if (alphaQuick !== undefined) return set(alphaQuick, Number(to))
    if (eye) return set(eye, level(r, eye) > 0 && parents(eye).every(k => level(r, k)) ? 0 : 100)
    if (cycle) {
      const v = level(r, cycle)
      return set(cycle, v === 100 ? 20 : v > 0 ? 0 : 100)
    }
    if (op === 'brush') {
      setBrush(!brush)
      render()
      return
    }
    if (op === 'changed') {
      changedOnly = !changedOnly
      filters = 'all'
      query = ''
      render(true)
      return
    }
    if (op === 'toggle') return open(!opened())
    if (op === 'close') return open(false)
    if (op === 'outlet') return outlet()
    if (op) return preset(op === 'restore' ? 'reset' : op)
    if (lcat) {
      changedOnly = false
      filters = lcat
      query = ''
      render(true)
      return
    }
    if (packAlpha) {
      const group = options().find(g => g.id === packAlpha)
      if (!group) return
      remember()
      const show = group.items.some(([k]) => level(r, k) < 100)
      if (group.id === 'bookshelf') value('books', level(r, 'books') ? 0 : 100)
      else for (const [k, , depth] of group.items) if (show || !depth) value(k, show ? 100 : 0)
      repaint()
      return
    }
    if (opened() && (home || hact === 'expand' || action === 'expand')) open(false)
  })
  const viewport = $('#view')
  viewport.addEventListener(
    'pointerdown',
    e => {
      if (!brush || !e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey) {
        tap = null
        return
      }
      tap = { id: e.pointerId, x: e.clientX, y: e.clientY }
    },
    true,
  )
  viewport.addEventListener(
    'pointermove',
    e => {
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 4) tap = null
    },
    true,
  )
  viewport.addEventListener('pointercancel', () => (tap = null), true)
  viewport.addEventListener(
    'pointerup',
    e => {
      const prev = tap
      tap = null
      if (
        !brush ||
        !prev ||
        e.pointerId !== prev.id ||
        Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 4
      )
        return
      const k = stage.layerAt(e, details || e.shiftKey)
      if (!k) return
      const name = options()
        .flatMap(row => row.items)
        .find(([n]) => n === k)?.[1]
      set(k, 0)
      message('已隐藏' + (name ? '「' + name + '」' : '物品') + ' · 可撤销', 1180)
    },
    true,
  )
  document.addEventListener(
    'keydown',
    e => {
      if (e.key === 'Escape' && opened() && $('#snapshotMenu').hidden) {
        e.stopImmediatePropagation()
        if (brush) {
          setBrush(false)
          render()
        } else open(false)
      }
    },
    true,
  )
  return { render, open, badge, opened, set, preset }
}

export function equipmentPanel(r, s) {
  const all = equipment(s),
    keys = [...all, 'outlet', 'wires'],
    off = all.every(k => !level(r, k))
  const list = keys
    .map(k => {
      const name = smallLabels[k],
        v = level(r, k),
        title = (v ? '隐藏' : '显示') + name
      return (
        '<button type="button" class="eqEye" data-visibility="' +
        k +
        '" aria-label="' +
        title +
        '" title="' +
        title +
        '" aria-pressed="' +
        !!v +
        '" data-soft="' +
        (v < 100 && v > 0) +
        '">' +
        icon(v ? 'Eye' : 'EyeOff') +
        '<span>' +
        name +
        '</span></button>'
      )
    })
    .join('')
  return (
    '<section class="stack deviceVis"><div class="row space"><h3>电脑与外设</h3><div class="eqCmd"><button class="link" data-suite="all">' +
    (off ? '恢复整套' : '隐藏整套') +
    '</button><button class="link" data-layer-jump="pc">调透明度</button></div></div><div class="eqList">' +
    list +
    '</div><label class="toggle tieCables">隐藏设备时一并隐藏接线<input type="checkbox" data-tie-cables ' +
    (r.tieWires ? 'checked' : '') +
    '></label></section>'
  )
}

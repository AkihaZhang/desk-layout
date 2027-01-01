import { axes, metrics, resizeObject } from '../model/measurements.js'
import { copy, clamp, labels, info } from '../model/state.js'
import { label, checkRoom } from '../model/space.js'

const names = { w: '宽', d: '深', h: '高' }
const readable = (v, m) => Math.round(v * m * 1000) / 1000
const objectLabel = (ctx, k) => labels[k] || label(ctx.r.o[k])
export function sizeEditor(ctx, key) {
  const { current, range, device, locked } = metrics(ctx, key)
  const factor = device ? 10 : 1,
    unit = device ? 'mm' : 'cm',
    disabled = locked ? ' disabled' : ''
  const label = objectLabel(ctx, key)
  const rows = axes
    .map(axis => {
      const { min, max, low, high } = range[axis],
        val = readable(current[axis], factor)
      const attr =
        'aria-label="' + label + names[axis] + '（' + unit + '）" step="' + (device ? 0.1 : 0.001) + '"'
      const link = device ? '' : ' data-hnum="o.' + axis + '"'
      return (
        '<div class="sizeAxis"><span>' +
        names[axis] +
        '</span>' +
        '<input type="range" data-resize="' +
        axis +
        '" aria-label="拖动调节' +
        label +
        names[axis] +
        '" step="0.1" min="' +
        readable(min, factor) +
        '" max="' +
        readable(max, factor) +
        '" value="' +
        val +
        '"' +
        disabled +
        '>' +
        '<span class="field"><input type="number" inputmode="decimal" data-resize-value="' +
        axis +
        '"' +
        link +
        ' ' +
        attr +
        ' min="' +
        readable(low, factor) +
        '" max="' +
        readable(high, factor) +
        '" value="' +
        val +
        '"' +
        disabled +
        '><small>' +
        unit +
        '</small></span></div>'
      )
    })
    .join('')
  const note = locked
    ? '物件已锁定。先解锁' + (device ? '书桌' : '物件') + '再校正。'
    : key === 'ps'
      ? '机身宽度不含圆环，整机高度含竖放支架。'
      : key === 'screen'
        ? '总深包含底座，整机高度随屏体下限调整。'
        : key === 'desk'
          ? '桌面设备随桌高变化，墙固木板和插座留在原位。'
          : key === 'pc'
            ? '机箱本体不含托板。托板、接线与净空会联动。'
            : device
              ? '以设备正面为准，三个桌面方案共用尺寸。'
              : '拖动滑块或输入实测值，仅调整当前物件。'
  return (
    '<section class="stack sizeEditor" data-editor="' +
    key +
    '"><div class="row space"><h3>外形尺寸</h3>' +
    '<button class="link" type="button" data-reset-size="' +
    key +
    '"' +
    disabled +
    '><i data-i="RotateCcw"></i>恢复默认</button></div>' +
    rows +
    '<small class="sizeNote">' +
    note +
    '</small></section>'
  )
}
// One gesture = one undo entry. Recompute from the same baseline so narrowing
// and expanding an object never accumulates rounding error or moves its children.
export function bindSizeEditor({ get, stage, house, remember, paintUI, message }) {
  let active = null,
    frame = 0
  function sameState(ctx, original) {
    const { r, g, plans } = copy(original)
    for (const k of Object.keys(ctx.g)) if (!Object.hasOwn(g, k)) delete ctx.g[k]
    Object.assign(ctx.g, g)
    Object.assign(ctx.r, r)
    for (const name in plans) Object.assign(ctx.plans[name], plans[name])
  }
  function begin(el) {
    const editor = el.closest('[data-editor]'),
      key = editor.dataset.editor,
      ctx = get()
    const { device, locked } = metrics(ctx, key)
    if (locked) return
    if (active && active.el !== el) commit()
    if (active) return
    remember()
    active = {
      el,
      editor,
      key,
      device,
      axis: el.dataset.resize || el.dataset.resizeValue,
      factor: device ? 10 : 1,
      base: copy({ g: ctx.g, r: ctx.r, plans: ctx.plans }),
    }
  }
  function apply(live) {
    frame = 0
    if (!active) return
    const { el, editor, key, device, axis, factor, base } = active
    const v = el.valueAsNumber
    const ctx = get()
    sameState(ctx, base)
    if (!Number.isFinite(v)) return
    if (el.type === 'number' && !el.validity.valid) return
    const n = clamp(v, +el.min, +el.max) / factor
    const result = resizeObject(ctx, key, { [axis]: n })
    if (!result) return
    for (const q of axes)
      for (const field of editor.querySelectorAll(
        '[data-resize="' + q + '"],[data-resize-value="' + q + '"]',
      )) {
        if (field !== el || !live) field.value = readable(result[q], factor)
      }
    if (!live) return
    if (device || key === 'desk') stage.previewDevice(base.g, key)
    else house.world.previewSizes(base)
    if (key === 'desk') house.world.previewSizes(base)
    const { r, s, g, ui } = ctx
    const check = device ? info(s, g, ui.route) : checkRoom(r, g, s, ui)
    const note = editor.querySelector('.sizeNote')
    const warning = device ? check.conflicts.has(key) : check.bad.has(key)
    note.classList.toggle('warn', warning)
    note.textContent =
      axes.map(q => readable(result[q], factor)).join(' × ') +
      (device ? ' mm' : ' cm') +
      (warning ? ' · 请核对重叠或余量' : '')
  }
  function finalize(key, device) {
    const { ui, h } = get()
    if (['desk', 'screen', 'cab', 'piano'].includes(key)) stage.build()
    else if (device) stage.syncDevice()
    else house.world.refreshPiece(key)
    if (h.active && ['focus', 'axBack'].includes(h.cam)) house.world.view(h.cam)
    if (!h.active && ['psFront', 'psBack'].includes(ui.view)) stage.view(ui.view, true)
    paintUI()
  }
  function commit() {
    if (!active) return
    cancelAnimationFrame(frame)
    const { key, device, el } = active
    if (el.type === 'number' && !el.validity.valid)
      message('请输入 ' + el.min + ' 至 ' + el.max + (device ? ' mm' : ' cm') + ' 之间的有效尺寸')
    apply(false)
    active = null
    finalize(key, device)
  }
  const selector = 'input[data-resize],input[data-resize-value]'
  document.addEventListener('input', e => {
    const el = e.target
    if (!el.matches(selector) || !Number.isFinite(el.valueAsNumber)) return
    if (el.type === 'number' && (el.valueAsNumber < +el.min || el.valueAsNumber > +el.max)) return
    begin(el)
    if (!frame) frame = requestAnimationFrame(() => apply(true))
  })
  document.addEventListener(
    'change',
    e => {
      const el = e.target
      if (!el.matches(selector)) return
      e.stopImmediatePropagation()
      if (!active && (!Number.isFinite(el.valueAsNumber) || !el.validity.valid)) {
        message('尺寸无效，已保留原值。允许范围为 ' + el.min + ' 至 ' + el.max)
        paintUI()
        return
      }
      begin(el)
      commit()
    },
    true,
  )
  document.addEventListener('focusout', e => {
    if (active?.el === e.target) commit()
  })
  document.addEventListener('pointercancel', e => {
    if (active?.el === e.target) commit()
  })
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-reset-size]')
    if (!btn) return
    const ctx = get(),
      key = btn.dataset.resetSize,
      { device, locked } = metrics(ctx, key)
    if (locked) return
    remember()
    resizeObject(ctx, key, {}, true)
    finalize(key, device)
    message(objectLabel(ctx, key) + '已恢复默认尺寸')
  })
  return { commit }
}

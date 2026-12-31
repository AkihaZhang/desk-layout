import { sizeEditor } from './size-ui.js'
import { psOptions } from './console-panel.js'
import { equipmentPanel, quickOpacity } from './layer-ui.js'
import { level, hardwareOptions, itemName } from '../model/layers.js'
import {
  variants,
  edges,
  roomToLocal,
  chair,
  chairTest,
  clearanceToDoor,
  type,
  idNames,
  optionsFor,
  supports,
  wallNames,
  fixedItems,
} from '../model/space.js'
import { wireRoom } from '../scene/house-wires.js'
import { labels, size, round, info, schemes, COLORS, netNames } from '../model/state.js'

import { icon as i, icons } from './icons.js'
const b = (key, name, icon = '', cl = 'outlined', more = '') =>
  '<button class="' +
  cl +
  '" data-hact="' +
  key +
  '" ' +
  more +
  '>' +
  (icon ? i(icon) : '') +
  name +
  '</button>'
const switcher = (key, options, val) =>
  '<div class="switches">' +
  Object.entries(options)
    .map(
      ([k, t]) =>
        '<button data-hopt="' +
        key +
        '" data-choice="' +
        k +
        '" aria-pressed="' +
        (k === String(val)) +
        '">' +
        t +
        '</button>',
    )
    .join('') +
  '</div>'
const toggle = (key, title, val, disabled = false) =>
  '<label class="toggle">' +
  title +
  '<input type="checkbox" data-htoggle="' +
  key +
  '" ' +
  (val ? 'checked' : '') +
  (disabled ? ' disabled' : '') +
  '></label>'
const pick = (key, ops, val, disabled = false, title = '') =>
  '<select class="selector" aria-label="' +
  (title || key) +
  '" data-hselect="' +
  key +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  Object.entries(ops)
    .map(
      ([k, t]) => '<option value="' + k + '" ' + (k === val ? 'selected' : '') + '>' + t + '</option>',
    )
    .join('') +
  '</select>'
const entry = (k, t, v, lo = 0.5, hi = 750, unit = 'cm', disabled = false, step = 0.1) =>
  '<label>' +
  t +
  '<span class="field"><input aria-label="' +
  t +
  '" data-hnum="' +
  k +
  '" type="number" step="' +
  step +
  '" inputmode="decimal" min="' +
  lo +
  '" max="' +
  hi +
  '" value="' +
  round(v) +
  '" ' +
  (disabled ? 'disabled' : '') +
  '><small>' +
  unit +
  '</small></span></label>'
const infoBox = (text, warn = false) =>
  '<div class="notice' +
  (warn ? ' amber' : '') +
  '">' +
  i(warn ? 'TriangleAlert' : 'Info') +
  '<span>' +
  text +
  '</span></div>'
const sub = t => '<small>' + t + '</small>',
  pair = t => '<div class="pair">' + t + '</div>',
  row = t => '<div class="row space">' + t + '</div>',
  title = t => '<h3>' + t + '</h3>',
  flag = t => '<span class="flag">' + t + '</span>'
const sec = t => '<section class="stack">' + t + '</section>'
const dims = o => [o.w, o.d, o.h].join(' × ') + ' cm'
const named = (r, k) => {
  let o = r.o[k]
  return (
    (fixedItems.includes(k) ? idNames(r, k) + ' · ' : '') +
    itemName(r, k) +
    (o.hidden
      ? '（已移出）'
      : !level(r, k)
        ? '（已隐藏）'
        : level(r, k) < 100
          ? '（' + level(r, k) + '%）'
          : o.lock
            ? '（锁定）'
            : '')
  )
}
const objOpts = list => Object.fromEntries(list.map(k => [k, variants[k][0]]))
export const listKinds = {
  digital: ['chargeDock', 'cdPlayer', 'wallStrip', 'deskRack', 'chargeStation', 'controller'],
  seat: ['ergo', 'mist', 'bench', 'red', 'stool', 'low'],
  floor: ['shelf', 'cart', 'rack', 'custom', 'ledge', 'carpet', 'floorLamp', 'pot'],
  small: ['plant', 'book', 'cup', 'headphones'],
}
export const iconsBy = {
  chargeDock: 'Cable',
  cdPlayer: 'Disc3',
  wallStrip: 'PlugZap',
  deskRack: 'PackageOpen',
  chargeStation: 'BatteryCharging',
  controller: 'Gamepad2',
  ergo: 'Armchair',
  mist: 'Armchair',
  red: 'Square',
  low: 'Box',
  stool: 'Circle',
  bench: 'Piano',
  ledge: 'PanelTop',
  carpet: 'RectangleHorizontal',
  rack: 'Library',
  custom: 'Box',
  pot: 'Sprout',
  plant: 'Sprout',
  floorLamp: 'LampFloor',
  cart: 'Archive',
  shelf: 'Table2',
  cup: 'CupSoda',
  headphones: 'Headphones',
  book: 'BookOpen',
  antenna: 'Wifi',
  pod: 'Wifi',
  disk: 'Wifi',
  desk: 'Monitor',
  oak: 'Monitor',
  simple: 'Monitor',
  glass: 'PanelTop',
  doors: 'PanelTop',
  open: 'PanelTop',
  covered: 'Piano',
  white: 'Piano',
  black: 'Piano',
  rings: 'Lightbulb',
  flat: 'Lightbulb',
}

const iconFor = o => iconsBy[o.kind] || 'Box'

const $ = s => document.querySelector(s)
export function housePanels({ get, stage, bookmarks }) {
  function status(check) {
    const notes = check.notes
    const target = $('#checkHint')
    target.innerHTML = notes.length
      ? b('report', notes.length + ' 处待复核', 'TriangleAlert', 'attention')
      : ''
    icons(target)
    if (!notes.length) return ''
    return (
      '<div class="small-alert">' +
      infoBox(notes.slice(0, 2).join('<br>'), true) +
      b('report', '查看全部检查', 'ArrowRight', 'link') +
      '</div>'
    )
  }
  function sectionDevice(check, opts) {
    const { h, r, g, s } = get(),
      k = h.device,
      dev = s.poses[k]
    const [w, y, d] = size(k, g),
      name = k === 'pc' ? '电脑主机 · 白色墨屿' : labels[k]
    const mm = n => Math.round(n * 100) / 10
    const detail = dev.rot % 2 ? [d, w, y] : [w, d, y]
    const vis = level(r, k),
      state = vis === 0 ? '已隐藏' : vis === 100 ? '正常显示' : vis + '%'
    const meta = k === 'screen' ? (g.m === 61.43 ? 'P2710R2 · 27″ · ' : '自定义显示器 · ') : ''
    return (
      sec(
        row('<h2>设备摆放</h2>' + b('focus', '定位', 'Scan', 'link')) +
          pick('object', opts, k, false, '选择室内物件') +
          '<div class="selectedtitle"><div class="glyph">' +
          i(k === 'mouse' ? 'MousePointer2' : k === 'screen' ? 'Monitor' : 'Box') +
          '</div><div><strong>' +
          name +
          '</strong>' +
          sub(meta + detail.map(mm).join(' × ') + ' mm') +
          '</div>' +
          '<button class="icon" data-eye="' +
          k +
          '" title="' +
          (vis ? '隐藏' : '显示') +
          name +
          '" aria-label="' +
          (vis ? '隐藏' : '显示') +
          name +
          '">' +
          i(vis ? 'Eye' : 'EyeOff') +
          '</button></div>' +
          quickOpacity(r, k) +
          sub('单件' + state + '。点模型或用上面的清单换物件，按 H 切换显隐。'),
      ) +
      (k === 'ps' ? psOptions(g) : '') +
      sizeEditor(get(), k) +
      equipmentPanel(r, s) +
      sec(
        row(title('设备位置') + sub('相对于书桌')) +
          pair(
            entry('dev.x', '中心距桌左', dev.x, 0, g.w, 'cm', r.o.desk.lock) +
              entry('dev.z', '中心距桌后', dev.z, 0, g.d, 'cm', r.o.desk.lock),
          ) +
          pair(b('desk', '精调设备', 'Monitor') + b('deskWire', '查看走线', 'Cable')) +
          b('deskBody', '选择书桌本体', 'Table2', 'link') +
          status(check),
      ) +
      itemsList()
    )
  }
  function sectionItem(check) {
    const { r, g, s, h } = get(),
      k = h.selected,
      o = r.o[k],
      t = type(o),
      keys = Object.keys(r.o)
    const opts = { ...Object.fromEntries(keys.map(j => [j, named(r, j)])), ...hardwareOptions(r, s) }
    if (h.device) return sectionDevice(check, opts)
    const movable = !o.lock,
      blocked = !movable
    const variantsK = optionsFor(k, t)
    let text = sec(
      row('<h2>物件摆放</h2>' + b('focus', '定位', 'Scan', 'link')) +
        pick('object', opts, k, false, '选择室内物件') +
        '<div class="selectedtitle"><div class="glyph">' +
        i(iconFor(o)) +
        '</div><div><strong>' +
        itemName(r, k) +
        '</strong>' +
        sub(dims(o)) +
        '</div>' +
        b(
          'lock',
          '',
          o.lock ? 'Lock' : 'LockOpen',
          'icon lock',
          'aria-label="' +
            (o.lock ? '解锁' : '锁定') +
            '" title="' +
            (o.lock ? '解锁以便移动' : '锁定摆放') +
            '" aria-pressed="' +
            o.lock +
            '"',
        ) +
        '<button class="icon" data-eye="' +
        k +
        '" title="' +
        (level(r, k) ? '隐藏物件' : '显示物件') +
        '" aria-label="' +
        (level(r, k) ? '隐藏物件' : '显示物件') +
        '">' +
        i(level(r, k) ? 'Eye' : 'EyeOff') +
        '</button></div>' +
        quickOpacity(r, k) +
        (blocked ? sub('已锁定，点锁形按钮后可以移动和替换。') : '') +
        (o.hidden ? b('hide', '放回房间', 'Eye') : '') +
        (k === 'desk' ? b('desk', '编辑主机、屏幕、音箱及走线', 'Monitor', 'primary') : '') +
        (variantsK.length > 1
          ? row(title('替换款式') + sub(t === 'seat' ? '可保留原位试坐' : '选中后立即替换')) +
            pick('kind', objOpts(variantsK), o.kind, blocked, '替换款式')
          : '') +
        (t === 'seat' && movable
          ? '<div class="quickKinds">' +
            ['red', 'ergo', 'mist', 'bench']
              .map(
                z =>
                  '<button data-kind="' +
                  z +
                  '" aria-pressed="' +
                  (z === o.kind) +
                  '">' +
                  i(iconsBy[z]) +
                  { red: '红凳', ergo: '工学椅', mist: '网椅', bench: '琴凳' }[z] +
                  '</button>',
              )
              .join('') +
            '</div>'
          : '') +
        (o.kind === 'antenna'
          ? pair(b('focus', '看正面', 'Wifi') + b('axBack', '看背面', 'Plug')) +
            sub('原型机身 225 × 172 × 51 mm，天线竖起总高 208.8 mm。背面有四个自适应网口和独立电源口。')
          : '') +
        (k === 'seat' && movable && t === 'seat' ? b('center', '移到显示器正前方', 'AlignCenter') : '') +
        (t === 'piano' && !g.noPiano
          ? pair(
              entry('gap', '琴桌净缝', g.gap, 0, 40, 'cm', blocked) + b('deskWire', '查看走线', 'Cable'),
            ) + sub('这条缝用来理线。默认按 6 cm 模拟，可直接输入实测净宽。')
          : '') +
        (t === 'piano'
          ? pair(
              b('pianoWall', '贴书桌墙', 'PanelTop', 'outlined', blocked ? 'disabled' : '') +
                b('pianoOpp', '移到对墙', 'Move', 'outlined', blocked ? 'disabled' : ''),
            )
          : '') +
        (r.layout === 'swap' && !r.modified
          ? infoBox('电脑位靠阳台，原吊柜在琴上方。原墙插仍在入口侧，需重新核对供电走线。')
          : '') +
        status(check),
    )
    text += sizeEditor(get(), k) + equipmentPanel(r, s)
    const isMounted = t === 'ap' || t === 'small' || t === 'cab' || t === 'wallGear'
    if (isMounted) {
      const surfaces = Object.fromEntries(
        keys
          .filter(n => n !== k && !r.o[n].hidden && supports.includes(r.o[n].kind))
          .map(n => [n, named(r, n)]),
      )
      const opts =
        t === 'cab' || t === 'wallGear'
          ? { free: '自由定位', ...wallNames }
          : {
              ...surfaces,
              free: '自由定位',
              floor: '地面',
              ...wallNames,
              ...(t === 'ap' ? { ceiling: '天花板' } : {}),
            }
      const loc = o.parent || o.wall || o.mount || 'free'
      text += sec(
        title(t === 'cab' ? '依附墙面' : '放置位置') +
          pick('mount', opts, loc, blocked, '放置位置') +
          (t === 'ap'
            ? sub('选凳面或边几后会随它移动。拖离支撑面可独立摆放，供电和网线会跟随 AP。') +
              b('apWire', '查看 AP 连线', 'Cable')
            : ''),
      )
    }
    const ud = t === 'lamp' || t === 'table' || o.mount === 'ceiling' || o.parent
    const coord = o.parent
      ? entry('o.ox', '左右偏移', o.ox, -450, 450, 'cm', blocked) +
        entry('o.oz', '前后偏移', o.oz, -450, 450, 'cm', blocked)
      : entry('o.x', '中心 X', o.x, 0, r.L, 'cm', blocked || ['east', 'west'].includes(o.wall)) +
        entry('o.z', '中心 Z', o.z, 0, r.D, 'cm', blocked || ['north', 'south'].includes(o.wall))
    const clearance = edges(r, o)
    text += sec(
      row(title('位置与朝向') + sub(o.parent ? '相对支撑面中心' : '原点在书桌墙左角')) +
        pair(
          coord +
            entry('o.y', '底面离地', o.y, 0, r.H, 'cm', !!ud || blocked) +
            entry('o.a', '旋转角度', o.a, -360, 360, '°', !!o.wall || blocked, 1),
        ) +
        (!o.wall && !blocked
          ? '<div class="turn">' +
            b('ccw', '逆时针', 'RotateCcw') +
            pick(
              'step',
              { 5: '5°', 15: '15°', 45: '45°', 90: '90°' },
              String(r.step),
              false,
              '旋转步长',
            ) +
            b('cw', '顺时针', 'RotateCw') +
            '</div>'
          : '') +
        sub(
          '离墙距离约 ' +
            clearance.map((v, j) => ['左 ', '后 ', '右 ', '前 '][j] + v).join('　') +
            ' cm',
        ),
    )
    text += sec(
      row(title('物件设置') + flag('可校正')) +
        (chair(o)
          ? pair(
              entry('o.sit', '坐面高度', o.sit, 36, 58, 'cm', blocked) +
                entry(
                  'o.arm',
                  '扶手高度',
                  o.arm,
                  Math.max(46, o.sit + 6),
                  Math.min(o.h - 9, 89),
                  'cm',
                  blocked,
                ),
            ) + sub('抽屉底约 ' + g.u + ' cm。扶手能否调到这个高度，需要对照实物。')
          : '') +
        (k === 'desk'
          ? pair(
              entry('boardT', '桌板厚度', g.boardT, 1, 5, 'cm', blocked) +
                entry('drawerH', '抽屉高度', g.drawerH, 5, 35, 'cm', blocked || o.kind === 'simple'),
            ) +
            sub(
              '桌面离地约 76–77 cm，默认 76.5 cm。桌板厚暂估 1.8 cm。' +
                (o.kind === 'simple' ? '桌板下净高 ' + round(g.h - g.boardT) : '抽屉下净高 ' + g.u) +
                ' cm。改动会同步 A、B、C。',
            )
          : '') +
        (k !== 'desk' && !o.hidden ? b('hide', '移出房间，取消占地', 'Archive', 'link') : '') +
        (k === 'lamp'
          ? toggle('lightOn', '顶灯照明', r.lightOn) + toggle('ceiling', '全景显示灯具', r.ceiling)
          : '') +
        (!['desk', 'piano', 'ap', 'cab', 'lamp'].includes(k)
          ? row(
              b('duplicate', '复制一件', 'Copy') +
                (!fixedItems.includes(k) ? b('delete', '移除', 'Trash2', 'link') : ''),
            )
          : ''),
    )
    return text + itemsList()
  }
  function itemsList() {
    const { r, h } = get()
    const order = Object.entries(r.o).sort(
      ([a], [b]) => Number(b.startsWith('new')) - Number(a.startsWith('new')),
    )
    return sec(
      row(title('室内物件') + b('add', '添置', 'Plus', 'link')) +
        '<div class="objlist">' +
        order
          .map(([k, o]) => {
            const shown = !!level(r, k),
              cmd = o.hidden ? '放回房间' : shown ? '隐藏' : '显示',
              name = itemName(r, k)
            return (
              '<div class="objRow"><button data-object="' +
              k +
              '" aria-pressed="' +
              (h.selected === k && !h.device) +
              '">' +
              i(iconFor(o)) +
              '<span>' +
              named(r, k) +
              '</span>' +
              i(o.hidden ? 'Archive' : o.lock ? 'Lock' : 'ChevronRight') +
              '</button>' +
              '<button aria-label="' +
              cmd +
              name +
              '" title="' +
              cmd +
              name +
              '" ' +
              (o.hidden
                ? 'data-return="' + k + '"'
                : 'data-visibility="' + k + '" aria-pressed="' + shown + '"') +
              ' class="objEye">' +
              i(o.hidden ? 'Plus' : shown ? 'Eye' : 'EyeOff') +
              '</button></div>'
            )
          })
          .join('') +
        '</div>',
    )
  }

  function sectionAdd() {
    const { h } = get(),
      t = h.library
    const manualKind = Object.hasOwn(variants, h.newKind) ? h.newKind : 'chargeDock'
    const [, dw, dd, dh] = variants[manualKind]
    const kindOptions = Object.fromEntries(
      Object.values(listKinds)
        .flat()
        .map(k => [k, variants[k][0]]),
    )
    const sizeEntry = (axis, title, value) => {
      const native = axis === 'w' ? dw : axis === 'd' ? dd : dh
      const low = Math.max(0.5, Math.round(native * 0.45 * 100) / 100)
      const high = Math.min(axis === 'd' ? 60 : 120, Math.round(native * 2.4 * 100) / 100)
      return (
        '<label>' +
        title +
        '<span class="field"><input type="number" inputmode="decimal" step="0.1" data-add-dim="' +
        axis +
        '" aria-label="新增物件' +
        title +
        '（厘米）" min="' +
        low +
        '" max="' +
        high +
        '" value="' +
        value +
        '"><small>cm</small></span></label>'
      )
    }
    return (
      sec(
        row('<h2>添置物件</h2>' + flag('尺寸可调')) +
          switcher('library', { digital: '数码', seat: '座椅', floor: '家具', small: '小物' }, t) +
          '<div class="catalog">' +
          listKinds[t]
            .map(k => {
              const [name, w, d, h] = variants[k]
              return (
                '<button data-create="' +
                k +
                '"><div class="glyph">' +
                i(iconsBy[k]) +
                '</div><strong>' +
                name +
                '</strong>' +
                sub(w + ' × ' + d + ' × ' + h) +
                '</button>'
              )
            })
            .join('') +
          '</div>' +
          sub(
            '点击添加，单位为厘米。桌面数码会优先放到桌面空位；挂墙插排会固定在书桌右侧墙面，可再改挂墙位置。小物件可以放在桌面和边几上。',
          ),
      ) +
      sec(
        row(title('按尺寸添置') + flag('手动')) +
          '<div class="manualAdd" data-add-form>' +
          pick('newKind', kindOptions, manualKind, false, '按尺寸添置的模型') +
          '<div class="triple">' +
          sizeEntry('w', '宽 W', dw) +
          sizeEntry('d', '深 D', dd) +
          sizeEntry('h', '高 H', dh) +
          '</div>' +
          '<button class="primary manualAddBtn" data-hact="createSized" type="button">' +
          i('Plus') +
          '按设定尺寸添置</button>' +
          '</div>' +
          sub(
            '先选模型并手动填写宽、深、高，再按设定尺寸添加到桌面或房间。添加后可在「摆放」里继续用「外形尺寸」微调。',
          ),
      ) +
      itemsList()
    )
  }
  function roomSettings() {
    const { r, h } = get()
    const n = (key, t, min, max, unit = 'cm') => entry(key, t, r[key], min, max, unit)
    const sectionOne = sec(
      row('<h2>房间尺寸</h2>' + flag('视频估算')) +
        '<div class="triple">' +
        n('L', '长 X', 180, 950) +
        n('D', '深 Z', 145, 800) +
        n('H', '层高', 190, 500) +
        '</div>' +
        sub('沿书桌墙从入口到阳台为 X，向对面墙为 Z。改房间尺寸不会拉伸家具。') +
        row(b('fit', '适合窗口', 'Scan') + b('saveState', '存一个快照', 'Camera')) +
        (bookmarks.length
          ? '<div class="snapshots">' +
            bookmarks
              .map((m, j) =>
                row(
                  b('recall' + j, '恢复 ' + m.name, 'RotateCcw', 'link') +
                    b('drop' + j, '', 'Trash2', 'icon', 'title="删除这个快照" aria-label="删除快照"'),
                ),
              )
              .join('') +
            '</div>'
          : sub('快照可随 HTML 保存，最多 12 份。')),
    )
    return (
      sectionOne +
      sec(
        row(title('门的位置与开启') + flag(r.swing + '°')) +
          pair(
            n('doorAt', '距书桌墙', 4, r.D - r.doorW - 4) +
              n('doorW', '门宽', 48, r.D - 9) +
              n('doorH', '门高', 165, r.H - 7) +
              n('swing', '打开角度', 0, 90, '°'),
          ) +
          switcher('hinge', { near: '铰链靠书桌', far: '铰链靠对墙' }, r.hinge) +
          pair(b('doorClose', '关上门', 'DoorClosed') + b('doorOpen', '完全打开', 'DoorOpen')) +
          toggle('doorPath', '门扇扫过的范围', r.doorPath) +
          toggle('showDoor', '剖开入口墙时保留门板', h.showDoor),
      ) +
      sec(
        title('阳台推拉门与窗帘') +
          pair(
            n('glassW', '洞口宽', 72, r.D - 8) +
              n('glassH', '洞口高', 120, r.H - 8) +
              n('glass', '推开比例', 0, 100, '%') +
              n('curtains', '每侧帘宽占比', 0, 50, '%') +
              n('curtainReach', '帘布离墙最远', 7, 25),
          ) +
          sub('按帘布和帘头各自高度检查。初始帘布向室内伸入约 8 cm，可按实测校正。') +
          switcher('shade', { oat: '米杏', cloud: '云白', fog: '雾蓝', olive: '苔绿' }, r.shade),
      ) +
      sec(
        title('材质与光照') +
          switcher('time', { auto: '自动', light: '白天', dusk: '黄昏', night: '夜间' }, r.dayMode) +
          toggle('lightOn', '打开室内灯', r.lightOn) +
          toggle('ceiling', '全景显示灯具', r.ceiling) +
          row(
            sub('地板') + switcher('floor', { natural: '浅橡', light: '白蜡', nut: '胡桃' }, r.floor),
          ) +
          row(
            sub('墙色') +
              switcher('paint', { ivory: '暖白', sand: '米灰', mist: '浅蓝', sage: '青灰' }, r.paint),
          ) +
          toggle('cutWalls', '全景隐藏墙面', h.cutWalls) +
          toggle('hideCab', '全景隐藏吊柜', h.hideCab),
      ) +
      sec(
        title('墙面接线点') +
          '<button class="outlined" data-layer-op="outlet">' +
          i('Plug') +
          '近看屏后双联插座</button>' +
          ['power', 'supply']
            .map((key, j) => {
              let inp = r[key]
              const long = ['north', 'south'].includes(inp.wall)
              return (
                sub(j ? 'AP 供电与网络点（待确认）' : '显示器后方电源') +
                pick(key + '.wall', wallNames, inp.wall, false, j ? 'AP 所在墙面' : '供电墙面') +
                pair(
                  entry(
                    key + '.x',
                    long ? '沿 X 距入口墙' : '沿 Z 距书桌墙',
                    inp.x,
                    9,
                    (long ? r.L : r.D) - 9,
                  ) + entry(key + '.h', '离地高度', inp.h, 6, r.H - 6),
                )
              )
            })
            .join(''),
      ) +
      sec(
        row(title('屏后墙固木板') + flag('估算')) +
          '<div class="triple">' +
          entry('panel.w', '板宽', r.power.panel.w, 20, r.L) +
          entry('panel.h', '板高', r.power.panel.h, 11, 90) +
          entry('panel.t', '板厚', r.power.panel.t, 0.6, 4) +
          '</div>' +
          pair(
            entry('panel.along', '沿墙中心', r.power.panel.along, 0, Math.max(r.L, r.D)) +
              entry('panel.bottom', '板底离地', r.power.panel.bottom, 8, r.H - 11),
          ) +
          sub('插座装在板面上。位置受墙面、开口和板边余量限制，移动或更换书桌时保持固定。') +
          b('resetPanel', '恢复木板和插座', 'RotateCcw', 'link'),
      ) +
      sec(
        title('编辑习惯') +
          switcher('snap', { 0: '自由', 1: '1 cm', 5: '5 cm', 10: '10 cm' }, r.snap) +
          toggle('align', '接近墙面自动贴齐', r.align) +
          toggle('collision', '拖动时阻止碰撞', r.collision) +
          sub('按住 Alt 拖动可临时跳过吸附和阻挡。') +
          toggle('tags', '显示物件名称', r.tags) +
          toggle('grid', '显示 10 cm 参考网格', r.grid) +
          b('resetSize', '还原房间估算尺寸', 'RotateCcw'),
      )
    )
  }

  function sectionCheck(check) {
    const { r, g, s, ui } = get()
    let paths = wireRoom(r, g, s, ui, stage.paths())
    const report = info(s, g, ui.route)
    const list = [...new Set([...check.notes, ...report.warnings])]
    const text = list.length
      ? list.map(t => infoBox(t, true)).join('')
      : infoBox('当前摆放未发现明显重叠。')
    const seat = r.o.seat,
      d = r.o.desk,
      offset = roomToLocal(d, seat.x, seat.z).x + g.w / 2 - s.poses.screen.x
    const dist = chairTest(r, seat),
      door = clearanceToDoor(r, seat)
    const swept = door.first <= r.margin,
      now = door.now <= r.margin
    const together = now
      ? door.now === 0
        ? '当前门板已与座椅重叠。'
        : '按当前开度，后退约 ' + door.now + ' cm 会遇到门板。'
      : '门开 ' + r.swing + '° 时，后退 ' + r.margin + ' cm 不碰当前门板。'
    const advice = !swept
      ? '在这段后退距离内，门扇转动也能避开椅子。'
      : door.first === 0
        ? '座椅已经进入开门区。'
        : '后退约 ' + door.first + ' cm 就会进入门扇扫过的范围。'
    const doorText = seat.hidden ? '' : infoBox(together + advice, swept)
    const all = Object.entries(netNames)
      .map(([k, n]) => '<span><i class="dot" style="--dot:' + COLORS[k] + '"></i>' + n + '</span>')
      .join('')
    return (
      sec(
        row('<h2>空间检查</h2>' + flag(list.length ? list.length + ' 条提醒' : '估算')) +
          text +
          doorText +
          sub('以家具外廓和门扇扫过的区域粗查。抽屉、背板和实物五金需要现场复核。') +
          toggle('boxes', '突出冲突物件', r.boxes) +
          toggle('doorPath', '入户门打开轨迹', r.doorPath) +
          toggle('drawers', '拉开抽屉约 28 cm', ui.drawers, r.o.desk.kind === 'simple') +
          pair(b('plan', '俯视检查', 'Scan') + b('tape', '两点测距', 'Ruler')),
      ) +
      sec(
        row(title('就座与后退') + b('chair', '选中电脑椅', 'ArrowRight', 'link')) +
          pair(
            entry('margin', '模拟后退', r.margin, 5, 180) +
              entry('u', '抽屉底净高', g.u, 20, round(g.h - g.boardT - 5)),
          ) +
          sub(
            '座椅中心与屏幕中心横向相差 ' +
              round(Math.abs(offset)) +
              ' cm。' +
              (chair(seat) && r.o.desk.kind !== 'simple'
                ? '扶手与抽屉底高度差 ' + round(g.u - seat.arm) + ' cm。'
                : '') +
              '后退后距最近墙面约 ' +
              round(dist.wallGap) +
              ' cm。',
          ) +
          toggle('seatSpace', '预览后退位置', r.seatSpace) +
          toggle('measure', '显示家具和房间尺寸', r.measure) +
          toggle('tags', '显示物件名称', r.tags),
      ) +
      sec(
        row(title('全屋走线') + b('deskWire', '桌面逐根查看', 'ArrowRight', 'link')) +
          '<button class="outlined" data-layer-op="outlet">' +
          i('Plug') +
          '近看屏后双联插座</button>' +
          switcher(
            'wire',
            { normal: '日常', off: '隐藏', all: '全部', power: '电源', net: '网络' },
            r.wire,
          ) +
          '<div class="hlegend">' +
          all +
          '</div>' +
          toggle('net', '预留主机直连 AP 网线', ui.net) +
          (r.o.ap.kind === 'antenna'
            ? sub('小米 AX3000T 使用独立电源，示意接入第一个网口。')
            : toggle('poe', 'AP 采用 PoE 供电', r.poe)) +
          sub('钢琴电源去向') +
          pick(
            'pianoCable',
            { off: '暂不模拟', north: '显示器后电源', south: 'AP 侧电源' },
            r.pianoCable || 'off',
            false,
            '钢琴供电点',
          ) +
          '<div class="hpaths">' +
          paths
            .map(
              v =>
                '<div>' +
                row(
                  '<span><i class="dot" style="--dot:' +
                    COLORS[v.type] +
                    '"></i>' +
                    v.name +
                    '</span><b>' +
                    ((v.length + v.extra) / 100).toFixed(2) +
                    ' m</b>',
                ) +
                sub(v.desc) +
                '</div>',
            )
            .join('') +
          '</div>' +
          sub(
            '估算含活动余量。墙插位置在「房间」里改。线长按图示折线路径计算，未验证线路通道、网口类型和可用插座数量。',
          ),
      ) +
      sec(
        title('桌面设备') +
          sub('当前采用 ' + s.which + ' · ' + schemes[s.which].name + '，保留屏后供电、音箱和机箱。') +
          b('desk', '进入书桌编辑', 'Monitor', 'primary'),
      )
    )
  }
  return { status, sectionAdd, sectionItem, sectionCheck, roomSettings }
}

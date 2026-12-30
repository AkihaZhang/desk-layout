import { monitorDims } from '../model/measurements.js'
import { sizeEditor } from './size-ui.js'
import { psOptions } from './console-panel.js'

import { equipmentPanel, quickOpacity } from './layer-ui.js'
import {
  dimensions,
  schemes,
  initial,
  info,
  bounds,
  size,
  visible,
  round,
  labels,
  COLORS,
  netNames,
  boreCheck,
} from '../model/state.js'
import { portControls, compareRoutes } from './port-controls.js'

import { icon } from './icons.js'
export const dims = [
  ['w', '桌面宽', 95, 220],
  ['d', '桌面深', 43, 100],
  ['h', '桌面离地', 40, 110],
  ['u', '抽屉下净高', 20, 101],
  ['s', '桌面到吊柜底', 32, 100],
  ['boardT', '桌板厚度', 1, 5],
  ['drawerH', '抽屉高度', 5, 35],
  ['p', '薄托板高度', 0, 13],
  ['seat', '腿部预留宽', 36, 86],
  ['pass', '后沿孔距左端', 6, 215],
  ['plug', '供电点距左端', 5, 215],
]
export const dot = k => '<i class="dot" style="--dot:' + COLORS[k] + '"></i>'
export function deskPanels(ctx, stage) {
  const { s, g, r, ui, which, focusWire } = ctx
  const inspectingPS = () => ['psFront', 'psBack'].includes(ui.view)
  const tag = (k, t = '') => '<span class="flag">' + (t || schemes[k].tag) + '</span>'
  const action = (k, l, ic = '', cl = 'outlined') =>
    '<button type="button" class="' +
    cl +
    '" data-action="' +
    k +
    '">' +
    (ic ? icon(ic) : '') +
    l +
    '</button>'
  const sw = (kind, ops, val) =>
    '<div class="switches">' +
    Object.entries(ops)
      .map(
        ([k, l]) =>
          '<button type="button" data-set="' +
          kind +
          '" data-val="' +
          k +
          '" aria-pressed="' +
          (val === k) +
          '">' +
          l +
          '</button>',
      )
      .join('') +
    '</div>'
  const tog = (id, l, val) =>
    '<label class="toggle">' +
    l +
    '<input type="checkbox" data-toggle="' +
    id +
    '" ' +
    (val ? 'checked' : '') +
    '></label>'
  const input = (name, label, value, min = 0, max = 320, step = 0.1) =>
    '<label>' +
    label +
    '<span class="field"><input ' +
    ((g.noPiano && ['gap', 'piano'].includes(name)) ||
    (g.noCabinet && name === 's') ||
    (g.remotePlug && name === 'plug')
      ? 'disabled '
      : '') +
    'aria-label="' +
    label +
    '" type="number" inputmode="decimal" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" data-field="' +
    name +
    '" value="' +
    value +
    '"><small>cm</small></span></label>'
  const mm = x => Math.round(x * 100) / 10

  const monitorInfo = () =>
    monitorDims.every(([k]) => dimensions[k] === g[k]) ? 'P2710R2 · 27″' : '自定义显示器'
  function notice(warn, t) {
    return (
      '<div class="notice ' +
      (warn ? 'amber' : '') +
      '">' +
      icon(warn ? 'TriangleAlert' : 'Info') +
      '<span>' +
      t +
      '</span></div>'
    )
  }
  function status() {
    const { back, topSpace, legs, warnings } = info(s, g, ui.route)
    let space =
      '<div class="stats">' +
      [
        [topSpace, '顶部余量', 10],
        [back, '后方余量', 10],
        [legs, '腿部净宽', 68],
      ]
        .map(
          ([v, l, low]) =>
            '<div class="stat"><small>' +
            l +
            '</small><b class="' +
            (v < low ? 'warn' : '') +
            '">' +
            v +
            '</b><i>cm</i></div>',
        )
        .join('') +
      '</div>'
    if (g.remotePlug) space += notice(false, '墙插已离开屏幕后方，供电线长请看「全屋 → 检查」。')
    if (g.noPiano || g.noCabinet)
      space += notice(
        false,
        (g.noPiano && g.noCabinet ? '钢琴与吊柜' : g.noPiano ? '钢琴' : '吊柜') +
          '已移出书桌区域，可在「全屋」查看实际位置。',
      )
    if (warnings.length) space += notice(true, [...new Set(warnings)].join('<br>'))
    return space
  }
  function overview() {
    const p = s.poses.pc,
      sc = schemes[which],
      d = initial(which, g),
      a = d.poses.pc
    const { warnings, seat } = info(s, g, ui.route)
    const done = JSON.stringify(s) !== JSON.stringify(d)
    const normal =
      p.top === a.top &&
      p.rot === a.rot &&
      Math.abs(p.x - a.x) < 0.11 &&
      Math.abs(p.z - a.z) < 0.11 &&
      s.audio === d.audio &&
      s.pad === d.pad
    const actual =
      (p.top ? '桌面' : '桌下') + (p.x < g.w * 0.39 ? '左侧' : p.x > g.w * 0.61 ? '右侧' : '中间')
    const about = normal
      ? which === 'A'
        ? sc.about.split('线束从')[0] +
          (ui.route === 'bore'
            ? g.noPiano
              ? '线束从右侧孔引到桌面。'
              : boreCheck(s, g).nearPiano
                ? '走线从右立板侧孔进入琴桌缝，沿桌边绕到屏后。'
                : '侧孔在琴身前方，线束沿桌边回到屏后。'
            : '先复核桌边的下线路径。')
        : sc.about
      : '机箱' +
        (p.top ? '放在桌面' : s.pad && g.p ? '放在桌下托板上' : '落地摆放') +
        '，' +
        ['网面朝前', '网面朝右', '网面朝后', '网面朝左'][p.rot] +
        '。' +
        (s.audio === 'pair' ? '为一对音箱留位。' : '使用屏下条形音箱。')
    const changed = ['w', 'd', 'h', 's', 'u', 'boardT', 'drawerH'].some(k => dimensions[k] !== g[k])
    const gap = seat.fit.gap
    const seatInfo =
      ui.view === 'floor'
        ? '<div class="seatblock"><div class="quiet ' +
          (gap < 0 ? 'warn' : '') +
          '">以屏幕中心为准，预留 ' +
          g.seat +
          ' cm 宽。' +
          (gap < 0 ? '超出净空 ' + round(-gap) + ' cm。' : '较窄一边还剩 ' + gap + ' cm。') +
          ' 小凳仅标示座位。</div></div>'
        : ''
    return (
      '<div class="row space"><h2>' +
      which +
      ' · ' +
      (normal ? sc.name : actual) +
      '</h2><span class="flag" data-warn="' +
      !!warnings.length +
      '">' +
      (warnings.length ? '请复核' : done ? '已调整' : sc.tag) +
      '</span></div>' +
      '<p class="copy">' +
      (g.noPiano ? about.replace('避开琴罩', '可在走线中调整') : about) +
      '</p><div class="subdim"><small>' +
      (changed ? '当前' : '书桌') +
      ' ' +
      g.w +
      ' × ' +
      g.d +
      ' × ' +
      g.h +
      ' cm</small>' +
      action('editSize', '校正尺寸', 'Ruler', 'link') +
      '</div>' +
      '<div id="checks">' +
      status() +
      '</div>' +
      seatInfo +
      (!p.top
        ? '<button type="button" class="portcall" data-action="port">' +
          icon('Cable') +
          (ui.route === 'bore' ? '右侧板开孔 · Ø' + g.bore + ' mm' : '试试右侧板开孔') +
          '<span>查看孔位 ' +
          icon('ArrowRight') +
          '</span></button>'
        : '')
    )
  }
  function layout() {
    const p = s.poses.pc,
      sc = schemes[which],
      key = ui.selected,
      pc = key === 'pc',
      q = s.poses[key],
      a = bounds(s, g, key),
      m = size(key, g)
    const dim = m.map((x, i) => round(x) + [' 宽', ' 高', ' 深'][i]).join(' × ')
    const hint = pc
      ? [
          '网面朝人，玻璃与按键在左。',
          '网面朝右，玻璃与按键朝人。',
          '网面朝墙，玻璃与按键在右。',
          '网面朝左，玻璃与按键朝墙。',
        ][p.rot]
      : '以设备中心在桌面上的投影定位。'
    return (
      (key === 'ps' || inspectingPS() ? psOptions(g) : '') +
      (inspectingPS() ? sizeEditor(ctx, 'ps') : '<section id="overview">' + overview() + '</section>') +
      '<section class="stack"><div class="row space"><h3>调整位置</h3>' +
      action('measure', ui.measure ? '收起标尺' : '显示标尺', 'Ruler', 'link') +
      '</div>' +
      '<select class="selector" aria-label="选择要调整的设备" id="object">' +
      Object.entries(labels)
        .filter(([id]) => visible(s, id))
        .map(
          ([id, l]) =>
            '<option value="' + id + '" ' + (key === id ? 'selected' : '') + '>' + l + '</option>',
        )
        .join('') +
      '</select>' +
      '<div class="quiet">' +
      (key === 'screen'
        ? monitorInfo() + ' · ' + mm(g.m) + ' × ' + mm(g.displayH) + ' × ' + mm(g.totalD) + ' mm'
        : dim + ' cm') +
      '</div>' +
      quickOpacity(r, key) +
      (pc
        ? '<div class="row">' +
          sw('level', { bottom: '桌下', top: '桌面' }, p.top ? 'top' : 'bottom') +
          action('rotate', '转 90°', 'RotateCw') +
          '</div>'
        : '') +
      '<div class="pair">' +
      input('x', '中心距左侧', q.x, 0, g.w, 0.5) +
      input('z', '中心距后墙', q.z, 0, g.d, 0.5) +
      '</div>' +
      '<small>' +
      hint +
      '</small>' +
      (pc && !p.top ? tog('pad', '使用 ' + g.p + ' cm 薄托板', s.pad) : '') +
      '</section>' +
      (inspectingPS() ? '' : sizeEditor(ctx, key)) +
      equipmentPanel(r, s) +
      '<section class="stack"><h3>音响与桌面</h3>' +
      sw('audio', { pair: '左右 2.0 音箱', bar: '屏下条形音箱' }, s.audio) +
      '<small>' +
      (s.audio === 'pair'
        ? '左、右音箱宽度为 ' +
          size('left', g)[0] +
          ' 和 ' +
          size('right', g)[0] +
          ' cm，另给接头留空间。'
        : '按宽 ' +
          size('bar', g)[0] +
          '、高 ' +
          size('bar', g)[1] +
          '、深 ' +
          size('bar', g)[2] +
          ' cm 预留，避开屏幕底座。') +
      '</small>' +
      tog('ps', '保留左侧 PS5', s.ps) +
      tog('hub', '键鼠共用 USB 集线器', s.hub) +
      '</section>' +
      '<section class="stack"><h3>检查遮挡</h3>' +
      action('outlet', '近看屏后双联插座', 'Plug') +
      tog('drawers', '拉开三只抽屉', ui.drawers) +
      (ui.drawers && g.h - g.u >= 13.92
        ? '<small>左边留给视频里的有线耳机，线收回抽屉内。屏幕耳机口接音箱后，耳机可接电脑耳机口或 PS5 手柄。</small>'
        : '') +
      tog('noCab', '隐藏吊柜', ui.noCab) +
      '<small>桌高暂取 76.5 cm，桌板厚暂估 1.8 cm。腿部净宽按未被机箱或托板占用的较宽一侧计算。柜下高度保守按整段计算。</small>' +
      action('guide', '尺寸依据与操作说明', 'CircleHelp', 'link') +
      '</section>' +
      action('reset', '恢复方案 ' + which + ' 的摆放', 'RotateCcw', 'reset')
    )
  }
  function wireContent() {
    const top = s.poses.pc.top,
      active = ui.wire
    let networks = Object.keys(COLORS).filter(k => ui.net || k !== 'net')
    const pathMsg = top
      ? '机箱在桌面，DP、主机电源和键鼠线沿后缘直接接入，不需要穿桌。'
      : {
          rear: '先确认背后有连续通道，且插头能穿过。图中长方孔只是预留示意。可在「尺寸」移动过线位。',
          side: '从右桌边下线，沿立板外侧绕到抽屉下方的前缘，再折回桌内。须实测琴桌缝和抽屉行程，不能夹线。',
          none: '主机暂不接线。请改用桌面方案 B，或先确认一条能让插头通过的路径。',
        }[ui.route]
    let list = stage.paths().filter(w => active === 'all' || active === 'normal' || w.type === active)
    const captions = {
      power: '墙插在屏幕后。排插同放后排，电脑、音箱、显示器和 PS5 分别取电，不要串接插排。',
      display: '台式机接显卡 DP，PS5 接 HDMI。先用现有耳机插屏幕，切两路测试声音。',
      sound: '显示器 3.5 mm 耳机口接有源音箱 AUX。用独立供电，电脑关机也能听 PS5。',
      usb: s.hub
        ? '键鼠进桌面集线器，一根 USB 上行线到主机。无线鼠标改用接收器即可。'
        : '有线键鼠直连主板 USB。如线长不够，切到桌面集线器。',
      net: '这里画到桌后，通往路由器的后半段在「全屋 → 检查」查看。沿墙绕开门口、推拉轨道和踏板。',
      all: '彩线透过家具显示连接关系。只看一组线时，点上方的分类。插口位置为示意。',
      normal: '普通模式保留真实遮挡，选择线路查看穿过家具背后的路径。',
    }
    return (
      '<section class="stack routeblock">' +
      action('outlet', '近看屏后双联插座', 'Plug') +
      '<div class="row space"><h2>' +
      (top ? '桌面接线' : '从屏后到主机') +
      '</h2>' +
      tag(which, which + ' 方案') +
      '</div>' +
      (top
        ? ''
        : '<div class="routeChoice">' +
          sw('route', { bore: '右侧孔', rear: '后沿孔', side: '绕前缘', none: '无通道' }, ui.route) +
          '</div>') +
      (top || ui.route !== 'bore'
        ? '<p class="routehint">' + pathMsg + '</p>' + action('back', '查看背面', 'Box', 'link')
        : portControls(s, g, ui, input, sw, action, tog)) +
      (!top ? compareRoutes(s, g, ui) : '') +
      '</section>' +
      '<section class="stack"><div class="row space"><h3>按线缆查看</h3></div><div class="chips">' +
      Object.entries({
        all: '全部',
        ...Object.fromEntries(networks.map(k => [k, netNames[k]])),
        normal: '原色',
      })
        .map(
          ([k, t]) =>
            '<button data-set="wire" data-val="' +
            k +
            '" aria-pressed="' +
            (active === k) +
            '">' +
            (COLORS[k] ? dot(k) : '') +
            t +
            '</button>',
        )
        .join('') +
      '</div><p class="routehint">' +
      (captions[active] || captions.all) +
      '</p>' +
      tog('net', '附加网线预留', ui.net) +
      '</section>' +
      '<section><div class="row space"><h3>线长估算</h3><small>路径 / 含余量</small></div>' +
      '<div class="wirelist">' +
      list
        .sort(
          (a, b) =>
            Number(!a.name.match(/主机|显卡|上行/)) - Number(!b.name.match(/主机|显卡|上行/)) || 0,
        )
        .map(
          r =>
            '<div class="wire"><button data-wire-name="' +
            r.name +
            '" aria-expanded="' +
            (focusWire === r.name) +
            '"><span class="legenditem">' +
            dot(r.type) +
            r.name +
            '</span><span class="amount"><span class="wlen">' +
            (r.length / 100).toFixed(2) +
            ' /</span><strong>' +
            ((r.length + r.extra) / 100).toFixed(2) +
            ' m</strong></span></button>' +
            (focusWire === r.name ? '<small>' + r.desc + ' 已留 ' + r.extra + ' cm。</small>' : '') +
            '</div>',
        )
        .join('') +
      '</div>' +
      '<small>点一行只看这根线和两端接口，再点恢复。长度随位置更新，含余量一列已加插拔松量。采购前用绳子按实地路径复量。</small></section>' +
      '<section class="stack"><h3>两台设备共用一套音箱</h3><p>Windows 声音输出选显示器，PS5 输出选 HDMI。先用耳机分别测试两路，再将屏幕 3.5 mm 输出接有源音箱 AUX。是否随画面切换取决于显示器。</p><p>若 DP 不出声或有底噪，用带 USB 音频和 AUX 双输入的音箱。电脑走 USB，PS5 的声音走显示器耳机口，手动切换输入。</p>' +
      action('guide', '布线与用电检查', 'CircleHelp', 'link') +
      '</section>'
    )
  }
  function sizing() {
    return (
      '<section><div class="row space"><h2>按实测校正</h2><span class="flag">单位 cm</span></div><p class="copy">书桌 150 × 50 cm，离地约 76–77 cm。抽屉高 15 cm，桌板另计，厚度暂估 1.8 cm。三套方案共用尺寸。</p></section>' +
      '<section class="stack"><div class="row space"><h3>桌面离地</h3><small>快速比较 · mm</small></div><div class="switches">' +
      [76, 76.5, 77]
        .map(
          v =>
            '<button type="button" data-set="height" data-val="' +
            v +
            '" aria-pressed="' +
            (v === g.h) +
            '">' +
            mm(v) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="pair">' +
      dims
        .slice(0, 7)
        .map(([k, l, min, max]) => input(k, l, g[k], min, k === 'u' ? round(g.h - g.boardT - 5) : max))
        .join('') +
      '</div>' +
      '<small>' +
      (g.deskLook === 'simple'
        ? '开放书桌仅扣除桌板厚度，当前桌板下净高 ' + round(g.h - g.boardT) + ' cm。'
        : '桌高减去板厚和抽屉高，净高为 ' + g.u + ' cm。直接改净高可反算抽屉高。') +
      '</small></section><section class="stack">' +
      '<h3 style="margin-top:8px">桌下空间与屏后接线</h3><div class="pair">' +
      dims
        .slice(7)
        .map(([k, l, min, max]) =>
          input(k, l, g[k], min, ['pass', 'plug'].includes(k) ? g.w - min : max),
        )
        .join('') +
      '</div>' +
      '<small>过线位和供电点用桌左端作零点。腿位以显示器中心对齐，默认预留 56 cm，按你的坐姿调整。后沿孔只在选择此路径时使用。侧孔坐标、板厚和琴桌间距可在「走线」校正。</small>' +
      tog('measure', '在模型上显示标尺', ui.measure) +
      '</section>' +
      '<section class="stack"><div class="row space"><h3>' +
      monitorInfo() +
      '</h3><span class="flag">单位 mm</span></div><div class="pair">' +
      monitorDims
        .map(([k, l, min, max]) => input(k, l, mm(g[k]), min, max).replace('<small>cm', '<small>mm'))
        .join('') +
      '</div><small>整机高和总深含支架，位置按底座中心计算。底座深度不可大于总深。</small>' +
      action('resetScreen', '恢复 P2710R2 尺寸', 'RotateCcw', 'link') +
      '</section>' +
      (!s.poses.pc.top
        ? '<section class="stack"><h3>侧板与钢琴</h3><div class="pair">' +
          input('gap', '琴桌净缝', g.gap, 0, 40) +
          input('piano', '琴罩前沿距墙', g.piano, 26, 75) +
          input('thick', '侧板厚度', g.thick, 1, 4) +
          input('setback', '立板前沿内缩', g.setback, 0.5, 8) +
          '</div>' +
          action('port', '调整右侧孔和护圈', 'Cable') +
          '</section>'
        : '') +
      '<section><h3>金河田墨屿 · 白色标准版</h3><p class="copy">机箱当前宽 ' +
      size('pc', g)[0] +
      '、深 ' +
      size('pc', g)[2] +
      '、高 ' +
      size('pc', g)[1] +
      ' cm。在「摆放」选中机箱即可校正。桌下按托板 ' +
      g.p +
      ' cm、上方余量 10 cm 规划，建议净高至少 ' +
      round(size('pc', g)[1] + 10 + g.p) +
      ' cm。正放时净深建议约 ' +
      round(size('pc', g)[2] + 15) +
      ' cm，另核对前后挡板。</p>' +
      status() +
      '</section>' +
      action('dimensions', '恢复提供的桌琴尺寸', 'RotateCcw', 'reset') +
      action('guide', '查看资料来源', 'Info', 'link fill')
    )
  }
  function drawerInfo() {
    const xi = ui.view === 'xiView',
      id = xi ? 'xi' : 'phones',
      size = stage.collectibleSize()
    return (
      '<section class="stack collectionInfo">' +
      '<div class="row space"><span class="flag">' +
      icon(xi ? 'Box' : 'Headphones') +
      (xi ? '中抽屉 · 02' : '左抽屉 · 01') +
      '</span>' +
      action('leaveCollection', '返回原视角', 'Undo2', 'link') +
      '</div>' +
      '<h2>' +
      (xi ? '柯西高达' : '有线耳机') +
      '</h2>' +
      (xi ? '<div class="modelCode">RX-105　/　Ξ GUNDAM</div>' : '') +
      quickOpacityRow(id, xi ? '摆件' : '耳机') +
      (xi ? quickOpacityRow('xiTray', '托盘') : '') +
      '<p class="copy">' +
      (xi
        ? '模型面朝上平放，收在中抽屉的深色托盘里。调整书桌或抽屉尺寸时，会自动缩小到可用空间。'
        : '耳机线盘在耳罩之间。屏幕的 3.5 mm 接口接音箱时，耳机也可以接电脑或 PS5 手柄。') +
      '</p>' +
      '</section><section class="stack"><h3>收纳尺寸</h3>' +
      (xi && size
        ? '<small>摆件外廓按宽、长、厚计</small><div class="stats">' +
          size
            .map(
              (v, j) =>
                '<div class="stat"><small>' +
                ['宽', '长', '厚'][j] +
                '</small><b>' +
                v +
                '</b> mm</div>',
            )
            .join('') +
          '</div>'
        : '') +
      '<small>抽屉高 ' +
      Math.round(g.drawerH * 10) +
      ' mm，底板上方约 ' +
      Math.round((g.drawerH - 1.74) * 10) +
      ' mm。' +
      (xi ? '仅供摆位参考，模型未按套件原比例制作。' : '') +
      '</small>' +
      action('editSize', '调整抽屉尺寸', 'Ruler', 'outlined') +
      '</section><section class="stack"><h3>近看操作</h3><small>拖动旋转，滚轮缩放。按 H 隐藏或显示' +
      (xi ? '摆件' : '耳机') +
      '，按 Esc 返回原视角。</small></section>'
    )
  }
  function socketInfo() {
    return (
      '<section class="stack"><div class="row space"><h2>屏后双联插座</h2>' +
      tag('B', '照片参照') +
      '</div>' +
      '<p class="copy">两片香槟金面板，每片约 86 × 86 mm。上方双竖孔中心距 12.7 mm。下方按 10 A 三孔图样，地孔在上，两斜孔上端向外，中心距约 13.7 mm。</p>' +
      '<small>用画面上的三个选项切换插头占位。大适配器可能遮到下方孔位，按实物核对。</small>' +
      action('socketMeasure', ui.socketMeasure ? '收起孔距标注' : '正视标注孔距与角度', 'Ruler') +
      action('socketSide', ui.socketSide ? '回到正视' : '斜看木板与面板贴合', 'PanelTop') +
      '<small>墙面 → 固定木板 → 双联插座。木板暂按 ' +
      mm(g.mount.w) +
      ' × ' +
      mm(g.mount.h) +
      ' × ' +
      mm(g.mount.t) +
      ' mm 估算，移动书桌时留在原墙。</small>' +
      quickOpacityRow('backRail', '木板') +
      quickOpacity(r, 'outlet') +
      quickOpacityRow('socketL', '左五孔') +
      quickOpacityRow('socketR', '右五孔') +
      (g.remotePlug
        ? notice(false, '当前墙插已离开屏幕后方。这里仅查看插座外观，请在全屋复核供电路径。')
        : '') +
      '<button data-layer-jump="outlet" class="outlined">' +
      icon('Layers') +
      '调整局部不透明度</button>' +
      action('endOutlet', '返回原视角', 'ArrowRight', 'primary') +
      '</section>' +
      '<section class="stack"><h3>接口分配</h3><p>白色主机的显卡接 DP，PS5 接 HDMI。有源音箱从显示器 3.5 mm 耳机口取音频。插排在右侧三脚孔取电，左片留空。</p>' +
      '<small>面板只模拟插头占位。AP 供电和工作区负载请按实物铭牌及实际线路核对。</small></section>'
    )
  }
  function quickOpacityRow(k, label) {
    return quickOpacity(r, k).replace('>显示<', '>' + label + '<')
  }
  return { overview, layout, sizing, drawerInfo, socketInfo, wireContent }
}

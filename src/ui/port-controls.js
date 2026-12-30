import { boreCheck, boreGeometry, candidateInset, round } from '../model/state.js'
import { wirePaths } from '../scene/wires.js'

export function portResult(s, g) {
  const k = boreCheck(s, g),
    warn = k.warnings.length > 0
  const room = g.noPiano
    ? '全屋里的钢琴已移开。检查实际摆位请切到全屋。'
    : k.pianoMargin < 0 && !k.nearPiano
      ? '护圈位置高于琴身，请确认线束最低点。'
      : k.nearPiano
        ? '线束藏在琴桌缝里。净宽 ' +
          g.gap +
          ' cm，线夹和外弯占约 5 cm。' +
          (k.room >= 0 ? '模型余 ' + k.room + ' cm。' : '')
        : '护圈位于琴罩前方，前后错开约 ' + k.pianoMargin + ' cm。'
  const text = ['孔心离地 ' + k.y + ' cm', '护圈距抽屉底 ' + k.railMargin + ' cm']
  if (k.topGap !== null)
    text.push(
      k.topGap >= 0
        ? '护圈与机顶相距 ' + k.topGap + ' cm'
        : '护圈下沿低于机顶 ' + Math.abs(k.topGap) + ' cm',
    )
  return (
    '<div class="port-stat' +
    (warn ? ' danger' : '') +
    '"><div>' +
    text.join('　') +
    '</div><p>' +
    room +
    '</p>' +
    (warn ? '<strong>' + k.warnings.join('<br>') + '</strong>' : '') +
    (k.nearPiano && k.room < 0
      ? '<button class="gap-try" data-action="widen">模拟留出 7 cm 净缝 →</button>'
      : '') +
    '</div>'
  )
}
export function compareRoutes(s, g, ui) {
  const row = (label, route, gg, active) => {
    const list = wirePaths(s, gg, route, ui.net)
    const find = name => {
      const v = list.find(w => w.name === name)
      return v ? ((v.length + v.extra) / 100).toFixed(2) : '—'
    }
    return (
      '<tr class="' +
      (active ? 'on' : '') +
      '"><th>' +
      label +
      '</th><td>' +
      find('主机电源') +
      '</td><td>' +
      find('显卡 → DP') +
      '</td><td>' +
      find(s.hub ? 'USB 上行' : '键盘直连') +
      '</td></tr>'
    )
  }
  const near = { ...g, inset: candidateInset(g, 'open') },
    deep = { ...g, inset: candidateInset(g, 'deep') }
  const label = (name, z) => name + (boreCheck(s, z).warnings.length ? ' *' : '')
  return (
    '<details data-section="compare" ' +
    (ui.compare ? 'open' : '') +
    '><summary>比较走线长度 · 含余量，米</summary><table class="comp"><thead><tr><th>路径</th><th>电源</th><th>DP</th><th>' +
    (s.hub ? 'USB' : '键盘') +
    '</th></tr></thead><tbody>' +
    (g.inset !== deep.inset && g.inset !== near.inset
      ? row(label('自定侧孔', g), 'bore', g, ui.route === 'bore')
      : '') +
    row(label('侧孔 · 琴前', near), 'bore', near, ui.route === 'bore' && g.inset === near.inset) +
    row(label('侧孔 · 靠后', deep), 'bore', deep, ui.route === 'bore' && g.inset === deep.inset) +
    row('桌面后孔', 'rear', g, ui.route === 'rear') +
    row('绕板前缘', 'side', g, ui.route === 'side') +
    '</tbody></table><small>* 模型提示有干涉风险。琴前和靠后用预设位置，保持当前孔高。穿孔前用软绳复量。</small></details>'
  )
}
export function portControls(s, g, ui, input, sw, action, tog) {
  const k = boreGeometry(g)
  const mm = (key, name, n, min, max) => input(key, name, n, min, max, 1).replace('>cm<', '>mm<')
  const point = ['port', 'corner', 'gap'].includes(ui.view)
  const pose =
    g.inset === candidateInset(g, 'open') ? 'open' : g.inset === candidateInset(g, 'deep') ? 'deep' : ''
  return (
    '<div class="port-module">' +
    '<div class="cam-pair"><button data-action="port" aria-pressed="' +
    (ui.view === 'port') +
    '">看侧孔</button><button data-action="corner" aria-pressed="' +
    (ui.view === 'corner') +
    '">连琴查看</button><button data-action="gap" aria-pressed="' +
    (ui.view === 'gap') +
    '">琴桌缝</button><button data-action="back" aria-pressed="' +
    (ui.view === 'back') +
    '">看背面</button></div>' +
    '<div class="row space"><h3>右侧立板</h3><small>孔心坐标 · cm</small></div>' +
    sw('portPose', { deep: '靠后藏线', open: '错开琴身' }, pose) +
    '<div class="pair">' +
    input('inset', '距立板前沿', g.inset, round(k.outer + 0.4), k.maxInset) +
    input('drop', '低于抽屉底', g.drop, 0.5, round(g.u - k.outer - 1)) +
    '</div>' +
    '<small>' +
    (ui.view === 'port'
      ? '拖动圆环改孔位。左边是桌前，虚线标出琴罩前沿。钢琴暂时隐藏。'
      : ui.view === 'gap'
        ? '正对桌侧与钢琴的间隙。线夹与实物弯曲量需实测。'
        : ui.view === 'corner'
          ? '已显示钢琴，检查外侧线弯与琴罩的位置。'
          : '点「看侧孔」可在模型上拖动圆环。') +
    '</small>' +
    '<div id="portResult" aria-live="polite">' +
    portResult(s, g) +
    '</div>' +
    (point && k.z > 20 ? tog('lidOff', '移开桌边线槽盖', ui.lidOff) : '') +
    '<details data-section="parts" ' +
    (ui.parts ? 'open' : '') +
    '><summary>护圈与实测间隙 · Ø' +
    g.bore +
    ' mm</summary>' +
    '<div class="pair">' +
    input('gap', '琴桌净缝', g.gap, 0, 40) +
    input('piano', '琴罩前沿距墙', g.piano, 26, 75) +
    input('thick', '侧板厚度', g.thick, 1, 4) +
    input('setback', '立板前沿内缩', g.setback, 0.5, 8) +
    '</div>' +
    '<small>从桌面前缘量到立板前沿，记录内缩量。琴桌净缝按最窄处量，含琴罩。</small>' +
    '<h3>开孔直径</h3>' +
    sw('diameter', { 50: 'Ø50', 60: 'Ø60', 80: 'Ø80' }, String(g.bore)) +
    '<div class="pair">' +
    mm('clear', '实际过线净径', g.clear, 31, g.bore - 2) +
    mm('plugDia', '插头所需净径', g.plugDia, 0, 120) +
    '</div>' +
    '<small>插头填 0 表示未量。请用纸板试穿最大插头，逐根确认，考虑盖板和其余线束。可拆供电线先拔下再穿。</small>' +
    action('paper', '下载 A4 试穿纸样 · 净径 ' + g.clear + ' mm', 'Download', 'outlined fill') +
    '<p class="routehint">孔径和护圈是试摆示例。先核对板厚、板芯、紧固件、滑轨和承重，让家具师傅确认能否开孔。切边需防磨，线束要留弯，不能被琴身夹住。</p>' +
    action('guide', '查看孔位依据与注意事项', 'CircleHelp', 'link') +
    '</details></div>'
  )
}

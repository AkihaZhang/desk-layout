const $ = s => document.querySelector(s)
const tools = {
  move: ['拖动摆放', '拖动物件调整位置，拖动空白处旋转视角。按住 Alt 暂停吸附。'],
  orbit: ['只转视角', '拖动查看不同角度，不会移动家具。滚轮缩放，右键平移。'],
  tape: ['两点测距', '依次点两个表面，查看两点之间的直线距离。按 Esc 退出。'],
  measure: ['尺寸标注', '显示或收起尺寸，方便检查间距和可用空间。'],
  doorPath: ['门扇轨迹', '查看开门时扫过的区域，检查凳子、钢琴或走线是否挡门。'],
  drawers: ['打开抽屉', '拉出三只抽屉。点「左抽屉」或「中抽屉」可近看里面的物件。'],
  cab: ['吊柜显隐', '暂时移开上方遮挡，方便检查屏幕后方与桌面。'],
  wire: ['全屋接线', '用颜色区分电源、网线和桌面信号线。再点一次还原线色。'],
  deskWire: ['桌面走线', '查看主机、显示器、PS5 和音箱的接线，按线种查看长度。'],
  expand: ['展开模型区', '收起设置面板，留出更大空间查看模型。'],
  guide: ['操作帮助', '打开快捷键、使用说明、尺寸依据和模型资料。'],
}
const models = {
  ps: ['PS5 Slim', '双 USB-C 位于正面，HDMI 与电源线从背面引出。选中后可看正反面。'],
  backRail: ['屏后墙固木板', '紧贴墙面。移动书桌不会改变木板和双联插座的安装位置。'],
  outlet: ['香槟金双联插座', '面板贴装在墙固木板上，每片有二孔和三孔各一组。'],
  phones: ['有线耳机 · 左抽屉', '耳机线盘在耳罩之间。可接电脑耳机口或 PS5 手柄。'],
  xi: ['柯西高达 · RX-105', '中抽屉里的静态摆件。可在「显隐」中单独隐藏或调整透明度。'],
  xiTray: ['模型托盘', '托盘和摆件可以分别隐藏。'],
  ap: ['小米 AX3000T', '四天线路由器。选中后点「看背面」，查看网口和电源。'],
  axPorts: ['AX3000T · 背面', '从左到右是复位孔、电源、四个自适应网口和 Mesh 按键。'],
}
let active = null,
  bound = null
function hide() {
  if (!active) return
  const el = $('#functionTip')
  el.hidden = true
  if (bound) bound.removeAttribute('aria-describedby')
  active = bound = null
}
function place(id, info, x, y, node = null) {
  const tip = $('#functionTip')
  if (active !== id || bound !== node) {
    hide()
    active = id
    bound = node
    if (node) node.setAttribute('aria-describedby', tip.id)
    tip.querySelector('strong').textContent = info[0]
    tip.querySelector('span').textContent = info[1]
    tip.hidden = false
  }
  const w = tip.offsetWidth,
    h = tip.offsetHeight
  if (node) {
    const r = node.getBoundingClientRect(),
      below = node.closest('.brand') || node.closest('#drawerSwitcher')
    x = r.right + 11
    y = r.top + (r.height - h) * 0.5
    if (r.top > innerHeight * 0.68 || below || x + w > innerWidth - 6) {
      x = r.left + (r.width - w) / 2
      y = r.top > h + 16 ? r.top - h - 10 : r.bottom + 10
    }
  } else {
    x = x + w + 20 < innerWidth ? x + 17 : x - w - 17
    y = y + h + 22 < innerHeight ? y + 16 : y - h - 12
  }
  tip.style.left = Math.round(Math.max(8, Math.min(x, innerWidth - w - 8))) + 'px'
  tip.style.top = Math.round(Math.max(8, Math.min(y, innerHeight - h - 8))) + 'px'
}
export function sceneTip(e, obj) {
  if (e.buttons || e.pointerType !== 'mouse' || document.body.classList.contains('hide-pick')) {
    hide()
    return
  }
  for (let node = obj; node; node = node.parent) {
    const key = node.userData?.tip
    if (key && models[key]) {
      place(key, models[key], e.clientX, e.clientY)
      return
    }
  }
  hide()
}
export function enableHints() {
  const selector = '.roomtools button,.toolbar button,.insignia,#drawerSwitcher button'
  function show(node) {
    if (!node || node.disabled) return hide()
    const on = node.getAttribute('aria-pressed') === 'true'
    let key = node.dataset.hact || node.dataset.action
    if (key === 'wire' && !node.dataset.hact) key = 'deskWire'
    let info = tools[key]
    if (key === 'drawers' && on) info = ['合上抽屉', '收起三只抽屉，回到书桌摆放。']
    if (key === 'expand' && on) info = ['还原面板', '重新显示右侧设置和功能搜索。']
    if (key === 'phonesView') info = ['左抽屉', '近看收纳的耳机和耳机线。']
    if (key === 'xiView') info = ['中抽屉', '近看藏在抽屉里的收藏品。']
    if (key === 'leaveCollection') info = ['返回原视角', '回到近看抽屉之前的画面，也可以按 Esc。']
    if (info) place(key + on, info, 0, 0, node)
  }
  for (const el of document.querySelectorAll(selector)) {
    el.removeAttribute('title')
    el.addEventListener('pointerenter', e => {
      el.removeAttribute('title')
      if (e.pointerType === 'mouse' && !e.buttons) show(el)
    })
    el.addEventListener('pointerleave', hide)
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) show(el)
    })
    el.addEventListener('blur', hide)
  }
  $('#view canvas').addEventListener('pointerleave', hide)
  for (const k of ['pointerdown', 'wheel', 'keydown', 'resize', 'blur'])
    window.addEventListener(k, hide, { capture: true, passive: true })
}

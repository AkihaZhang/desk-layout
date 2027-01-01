import { itemName, objectLayers, level, smallLabels, equipment } from '../model/layers.js'
import { idNames, variants, optionsFor, type } from '../model/space.js'
import catalog from '../model/accessories.json' with { type: 'json' }
import { iconsBy, listKinds } from './house-panels.js'

const $ = s => document.querySelector(s)
const norm = s =>
  String(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[·\s\-_／/→，。:：''（）()]+/g, '')
const tags = {
  pc: '台式机 电脑主机 金河田 机箱 墨屿 主机 白色 pc desktop',
  screen: '屏幕 显示器 monitor p2710r2 27寸',
  keyboard: '键盘 keyboard',
  mouse: '鼠标 mouse',
  left: '左音响 音箱 扬声器 speaker',
  right: '右音响 音箱 扬声器 speaker',
  bar: '音响 回音壁',
  ps: 'ps5 索尼 游戏机 playstation5',
  hub: 'USB 分线器 hub 集线器',
  strip: '插座 电源插排 排插',
  ap: 'wifi 无线 AP 小米 ax3000t 路由器 路由 xiaomi router 天线',
  stand: 'ap凳 路由器架',
  seat: '工程椅 工学椅 椅子 凳子 座椅',
  desk: '电脑桌 书桌 桌子',
  cab: '上柜 吊柜 柜子',
  piano: '电钢琴 琴架 键盘 钢琴 piano',
  low: '琴凳 小凳',
  drawer: '抽屉 抽屉柜',
  xi: '高达 柯西高达 克西高达 彩蛋 Ξ gundam rx105 手办 模型 机甲 中抽屉 摆件',
  phones: '左边 耳机 头戴式 收纳 彩蛋 耳麦 左抽屉',
  outlet: '插座 墙插 五孔 二孔 三孔 屏后 供电',
  bore: '开孔 侧面打孔 侧板 走线',
  wallpaper: 'win10 壁纸 Windows10 桌面',
}
const tipName = { ap: '路由器', xi: '柯西高达', phones: '耳机' }
const picks = ['快照', '显隐', '抽屉', '路由器', '走线', '尺寸', '漫游', '画质', '添置']
function index(ctx) {
  const {
    get,
    house,
    stage,
    run,
    layers,
    shots,
    bookmarks,
    paintUI,
    message,
    dims,
    monitorDims,
    setTab,
  } = ctx
  const { g, r, h, s, ui } = get()
  const list = []
  const add = (name, place, icon, words, go, fav = '') =>
    list.push({
      name,
      place,
      icon,
      go,
      fav,
      key: norm(name),
      where: norm(place),
      words: String(words || '')
        .split(/\s+/)
        .filter(Boolean)
        .map(norm),
    })
  const focus = sel => {
    const el = $(sel)
    if (!el) return false
    const box = el.closest('label') || el
    box.scrollIntoView({ block: 'center', inline: 'nearest' })
    box.setAttribute('data-found', '')
    setTimeout(() => box.removeAttribute('data-found'), 1900)
    if (!el.disabled) el.focus({ preventScroll: true })
    return true
  }
  const reopen = () => {
    if (document.body.classList.contains('expanded')) run('expand')
    if (layers.opened()) layers.open(false)
  }
  const room = (tab, selector) => {
    reopen()
    if (!h.active) house.switchMode(true)
    if (tab) house.pickTab(tab)
    if (selector) focus(selector)
  }
  const desk = (tab, selector) => {
    reopen()
    if (h.active) house.switchMode(false)
    if (tab) setTab(tab)
    if (selector) focus(selector)
  }
  const obj = (k, mode = 'focus') => {
    room()
    const o = r.o[k]
    h.tool = 'move'
    house.select(k)
    house.clearTape()
    if (o?.hidden) {
      message('物件已移出房间，可在右侧点「放回房间」')
      return
    }
    if (!level(r, k)) {
      layers.open(true, k)
      message('物件已隐藏，点眼睛可以显示')
      return
    }
    h.mark = !['ap', 'lamp'].includes(k)
    house.world.view(mode)
    house.refresh(true)
  }
  const axView = back => {
    if (r.o.ap.kind !== 'antenna') {
      room()
      house.select('ap')
      focus('[data-hselect="kind"]')
      message('请在「替换款式」选择小米 AX3000T')
      return
    }
    obj('ap', back ? 'axBack' : 'focus')
  }
  const roomView = k => {
    room()
    h.mark = false
    h.tool = 'move'
    house.clearTape()
    house.world.view(k)
    house.refresh()
  }
  const deskView = k => {
    desk()
    ui.mark = false
    stage.view(k)
    stage.selectedBounds()
    paintUI()
  }
  const layer = k => {
    if (k && !h.active && !onDesk.has(k)) house.switchMode(true)
    layers.open(true, k)
  }
  const openLayer = key => {
    layers.open(true)
    $('[data-layer-op="' + key + '"]')?.click()
  }
  const action = key => () => run(key)
  add(
    '读取与恢复快照',
    '顶部 · 快照',
    'FolderOpen',
    '快照 读取快照 恢复快照 导入快照 加载快照 打开快照 读取 导入 快照文件 存档 打开 恢复 方案 json html snapshot',
    () => shots.open(true),
    '快照',
  )
  add('存快照', '顶部 · 快照', 'Camera', '新建 保存快照 记录 备份 当前摆放 拍照', () => shots.add())
  add('导出快照文件', '顶部 · 快照', 'Download', '保存快照 json 下载 打包 备份', () => {
    shots.open(true)
    focus('[data-shot="download"]')
  })
  bookmarks.forEach((m, i) =>
    add('恢复「' + m.name + '」', '已存快照', 'RotateCcw', '快照 载入 ' + m.name, () => shots.go(i)),
  )
  add(
    '显隐与透明度',
    '物件管理',
    'Layers',
    '隐藏 显示 透明 半透明 显隐 部件 单独隐藏',
    () => layer(),
    '显隐',
  )
  add('点选隐藏', '显隐 · 选取', 'MousePointer2', '点击隐藏 点击物品 逐件隐藏 细分部件', () => {
    if (!document.body.classList.contains('hide-pick')) openLayer('brush')
    else layer()
  })
  add('已隐藏或半透明的物件', '显隐 · 已调整', 'EyeOff', '找回 已隐藏 找不到 已调整', () =>
    openLayer('changed'),
  )
  add('全部显示', '显隐 · 恢复', 'Eye', '恢复显隐 显示全部 取消隐藏 取消透明 显示所有', () =>
    layers.preset('reset'),
  )
  add('全部隐藏', '显隐 · 可撤销', 'EyeOff', '隐藏全部 隐藏所有', () => layers.preset('zero'))
  add('透视走线', '显隐 · 线缆', 'Cable', '布线 线材 查看线缆 透视', () => layers.preset('clear'))
  if (g.deskLook !== 'simple') {
    add(
      ui.drawers ? '合上抽屉' : '拉开抽屉',
      '书桌 · 三只抽屉',
      'Archive',
      '抽屉 开合 打开抽屉 收纳 查看抽屉 关闭',
      () => {
        if (h.active) house.action('drawers')
        else run('drawers')
      },
      '抽屉',
    )
    add(
      '中抽屉 · 柯西高达',
      '近看藏品',
      'Box',
      tags.xi + ' 玩具 查看中抽屉 打开中抽屉',
      action('xiView'),
    )
    if (g.drawerH >= 11.8)
      add(
        '左抽屉 · 有线耳机',
        '近看收纳',
        'Headphones',
        tags.phones + ' 查看左抽屉 打开左抽屉',
        action('phonesView'),
      )
  } else
    add(
      '选择带抽屉的书桌',
      '全屋 · 款式',
      'Archive',
      '抽屉 彩蛋 高达 耳机 收纳',
      () => {
        room()
        house.select('desk')
        focus('[data-hselect="kind"]')
      },
      '抽屉',
    )
  add('小米 AX3000T', '全屋 · 路由器', 'Wifi', tags.ap + ' 正面 网络', () => axView(false), '路由器')
  add(
    '路由器背面 · 接口',
    '全屋 · 路由器',
    'Plug',
    '接口 背板 网口 路由器背面 ap背面 ax3000t背面 小米背面 网络 WAN LAN Mesh DC reset',
    () => axView(true),
  )
  add(
    'AP 供电与网线',
    '全屋 · 检查',
    'Cable',
    '路由器走线 ap走线 小米网线 主机直连 网线预留 以太网 网线 网线长度',
    () => {
      room()
      house.action('apWire')
      focus('[data-htoggle="net"]')
    },
  )
  add(
    '桌面走线与线长',
    '书桌 · 走线',
    'Cable',
    '走线 理线 线缆 电源线 插头 布线 接线 线长 DP HDMI 3.5 音频 USB',
    () => desk('wiring'),
    '走线',
  )
  add(
    'PS5 Slim',
    '近看正面',
    'Box',
    '主机正面 PS5 PS5正面 ps5slim 索尼 数字版 光驱版 游戏机 正面 接口',
    action('psFront'),
  )
  add(
    'PS5 Slim 背面',
    '近看接口',
    'Plug',
    'PS5 PS5背面 ps5slim 机背 端口 HDMI AC 背面 接口',
    action('psBack'),
  )
  add(
    '屏后木板与插座',
    '书桌 · 侧看安装',
    'PanelTop',
    '木板 墙板 背板 固定板 屏后挡板 贴墙 插座安装 墙固木板',
    () => {
      desk()
      run('outlet')
      run('socketSide')
    },
  )
  add('调整墙固木板尺寸', '全屋 · 房间', 'Ruler', '木板尺寸 墙板尺寸 板宽 板厚 木板高度 木板位置', () =>
    room('size', '[data-hnum="panel.w"]'),
  )
  add(
    '屏后双联五孔插座',
    '书桌 · 近看',
    'Plug',
    tags.outlet + ' 插座孔位 插头 适配器 显示器后插座',
    () => {
      desk()
      run('outlet')
    },
  )
  if (!s.poses.pc.top) {
    add(
      '右立板侧孔',
      '书桌 · 走线',
      'Circle',
      '侧孔 孔位 侧面开孔 打孔 线孔 侧板 走线孔 孔径 理线 过线',
      () => {
        desk()
        run('port')
      },
    )
    add('过线孔试穿纸样', '书桌 · 走线', 'FileCode2', '打印 A4 纸样 手工 插头尺寸', () => {
      desk()
      run('port')
      focus('[data-action="paper"]')
    })
    if (!g.noPiano)
      add('琴桌缝走线', '书桌 · 走线', 'Cable', '侧后 钢琴和桌子 缝隙 理线 净缝', () => {
        desk()
        run('gap')
      })
  }
  for (let [id, name, terms] of [
    ['display', '显示器信号线', 'dp hdmi ps5 视频'],
    ['power', '设备电源线', '供电 插排'],
    ['usb', '键鼠连接线', 'usb 集线器'],
    ['sound', '音响接线', '耳机接口 AUX 3.5mm 音箱'],
  ]) {
    add(name, '书桌 · 走线', 'Cable', terms, () => {
      desk('wiring')
      $('[data-set="wire"][data-val="' + id + '"]')?.click()
    })
  }
  add(
    '音响与桌面设备',
    '书桌 · 摆放',
    'SlidersHorizontal',
    '音箱 双声道 条形音箱 回音壁 ps5 集线器',
    () => desk('layout', '[data-set="audio"]'),
  )
  add(
    '房间尺寸',
    '全屋 · 房间',
    'House',
    '长宽高 净长 净宽 层高 房间大小 调整房间 房间尺寸',
    () => room('size', '[data-hnum="L"]'),
    '尺寸',
  )
  add(
    '桌面尺寸',
    '书桌 · 尺寸',
    'Ruler',
    '桌子尺寸 长宽高 桌子高度 桌深 桌宽 桌高 板厚 书桌尺寸 校正',
    () => desk('size', '[data-field="w"]'),
  )
  for (const [k, t, alias] of [
    ['doorAt', '门的位置与开启', '门宽 门高 开门 关门 铰链 角度 门扇 开合 入口'],
    ['glassW', '阳台推拉门与窗帘', '窗户 窗帘 阳台 颜色 玻璃门 开度'],
    ['power.h', '屏后插座位置', '供电点 电源高度 插座高度 移动插座 插座位置'],
    ['supply.h', 'AP 墙面接线点', '网络点 网线 路由器电源 墙插'],
  ]) {
    add(t, '全屋 · 房间', 'Settings2', alias, () => room('size', '[data-hnum="' + k + '"]'))
  }
  for (const [mode, title, alias] of [
    ['auto', '跟随本地时间', '自动昼夜 本地 实时 自动时间 时钟'],
    ['light', '白天预览', '白天 日光 浅色'],
    ['dusk', '黄昏预览', '黄昏 傍晚 日落'],
    ['night', '夜间预览', '夜晚 夜间 夜景 深色 暗色 黑夜'],
  ]) {
    add(
      title,
      '昼夜模式',
      mode === 'auto' ? 'Clock3' : mode === 'light' ? 'Sun' : mode === 'dusk' ? 'Sunset' : 'Moon',
      alias,
      () => ctx.sky.change('time', mode),
    )
  }
  add('开灯', '手动控制', 'Lightbulb', '顶灯 开灯 灯光 打开室内灯', () =>
    ctx.sky.change('lightOn', true),
  )
  add('关灯', '手动控制', 'Lightbulb', '顶灯 关灯 灯光 关闭室内灯', () =>
    ctx.sky.change('lightOn', false),
  )
  add('夜间自动开灯', '跟随场景', 'Lightbulb', '恢复自动 自动开灯 自动灯光', () =>
    ctx.sky.change('lampMode', 'auto'),
  )
  for (const [sel, t, alias] of [
    ['[data-hopt="time"]', '材质和光照', '灯光 光线 黄昏 夜间 白天 颜色 换色 顶灯 材质 日光 开灯'],
    ['[data-hopt="floor"]', '地板和墙色', '墙面 木纹 胡桃木 浅蓝'],
    ['[data-hopt="snap"]', '吸附和碰撞设置', '贴齐 靠墙 阻止碰撞 拖动 吸附'],
    ['[data-htoggle="grid"]', '参考网格和物件名称', '标签 网格 辅助线'],
  ]) {
    add(t, '全屋 · 房间', 'Settings2', alias, () => room('size', sel))
  }
  for (const [id, t] of [
    ...dims,
    ...monitorDims.map(([k, l]) => [k, '显示器' + l]),
    ...(!s.poses.pc.top
      ? [
          ['gap', '琴桌净缝'],
          ['piano', '琴罩前沿距墙'],
          ['thick', '立板厚度'],
          ['setback', '立板前沿内缩'],
        ]
      : []),
  ]) {
    const alias = {
      h: '桌高 桌子高度',
      s: '吊柜距离 柜子高度',
      drawerH: '抽屉高',
      u: '腿部空间',
      m: '屏幕尺寸 显示器尺寸',
    }[id]
    add(t, '书桌 · 尺寸', 'Ruler', alias, () => desk('size', '[data-field="' + id + '"]'))
  }
  add(
    '漫游与室内走动',
    '全屋 · 第一人称',
    'Orbit',
    '移动 走路 视角 移动视角 第一人称 wasd 门口',
    () => roomView('frontDoor'),
    '漫游',
  )
  add(
    '移动画质与帧率',
    '画面 · 性能',
    'Settings2',
    '画质 画面 设置 优化 帧数 性能 流畅 原画 fps 60帧 低帧 卡顿',
    () => {
      if ($('#motionMenu').hidden) $('#motionControl').click()
    },
    '画质',
  )
  add(
    '添置物件',
    '全屋 · 添置',
    'Plus',
    '新增 添加 增加 家具 新物件 数码 配件',
    () => room('add'),
    '添置',
  )
  add('按尺寸添置', '全屋 · 添置', 'Ruler', '手动尺寸 自定义尺寸 宽 深 高', () =>
    room('add', '[data-hselect="newKind"]'),
  )
  add('碰撞、门扇和座椅检查', '全屋 · 检查', 'Scan', '检查 重叠 门口 后退 位置 碰撞 门扇轨迹', () =>
    room('check'),
  )
  add('两点测距', '全屋 · 尺寸', 'Ruler', '测量 测距 尺子 距离 量尺寸', () => {
    room()
    if (h.tool !== 'tape') house.action('tape')
  })
  add('拖动摆放', '全屋 · 工具', 'Move', '拖动 移动家具 选择物件', () => {
    room()
    house.action('move')
  })
  add('只旋转视角', '全屋 · 工具', 'Orbit', '旋转 环绕 转动 轨道', () => {
    room()
    house.action('orbit')
  })
  add('显示尺寸标注', '模型 · 工具', 'Scaling', '显示尺寸 家具尺寸 开关尺寸 标尺', () =>
    h.active ? house.action('measure') : run('measure'),
  )
  add('开关门扇轨迹', '全屋 · 工具', 'DoorOpen', '开门 门扇 范围 开关 轨迹', () => {
    room()
    house.action('doorPath')
  })
  add('全屋接线', '全屋 · 工具', 'Cable', '线路 全屋走线 电源 网络 接线 开关', () => {
    room()
    house.action('wire')
  })

  for (const [k, name] of Object.entries({
    overview: '全景',
    top: '俯视',
    frontDoor: '门口',
    sitting: '入座',
    music: '琴前',
    opposite: '对墙',
    reverse: '反向',
  })) {
    add(
      '全屋 · ' + name,
      '切换视角',
      'House',
      name + ' 视角 ' + (k === 'sitting' ? '坐姿 坐下 坐到桌前' : ''),
      () => roomView(k),
    )
  }
  for (const [k, name] of Object.entries({
    angle: '立体',
    front: '正面',
    top: '俯视',
    under: '桌下',
    floor: '腿位',
    back: '背面',
    room: '全景',
  })) {
    add('书桌 · ' + name, '切换视角', 'Monitor', name + ' 视角', () => deskView(k))
  }
  for (const [k, l] of Object.entries({
    video: '视频摆位',
    ergo: '工学椅',
    wall: '钢琴换墙',
    swap: '琴桌互换',
  })) {
    add('全屋方案 · ' + l, '定位切换按钮', 'House', '布局 方案 ' + l, () =>
      room('place', '[data-layout="' + k + '"]'),
    )
  }
  for (const [k, l] of Object.entries({ A: '桌下右侧', B: '桌面右端', C: '桌下左侧' })) {
    add('书桌方案 ' + k + ' · ' + l, '定位切换按钮', 'Monitor', '机箱布局 方案' + k + ' ' + l, () =>
      desk('layout', '[data-scheme="' + k + '"]'),
    )
  }
  for (let [tab, keys] of Object.entries(listKinds))
    for (let k of keys) {
      const name = variants[k][0],
        product = catalog[k]
      add(
        '添置' + name,
        product?.model || '定位到物件库',
        iconsBy[k] || 'Plus',
        '增加 新增 添加' +
          name +
          ' ' +
          name +
          ' ' +
          (product?.keywords || (k === 'ergo' ? '工程椅 工学椅' : '')),
        () => {
          h.library = tab
          h.newKind = k
          room('add', '[data-create="' + k + '"]')
        },
      )
    }
  for (let [k, o] of Object.entries(r.o)) {
    const name = itemName(r, k),
      title = idNames(r, k),
      sub = k.startsWith('new') ? name : title === name ? title : title + ' · ' + name
    if (!(k === 'ap' && o.kind === 'antenna'))
      add(
        sub + (o.hidden ? '（移出）' : ''),
        '全屋 · 定位',
        iconsBy[o.kind] || 'Box',
        (tags[k] || catalog[o.kind]?.model || '') + ' ' + name + ' ' + title + ' 移动 定位',
        () => obj(k),
      )
    if (!k.startsWith('new') && optionsFor(k, type(o)).length > 1)
      add(
        '替换' + title,
        '全屋 · 款式',
        iconsBy[o.kind] || 'Box',
        '换款 更换 替换' +
          name +
          ' ' +
          (tags[k] || '') +
          ' ' +
          optionsFor(k, type(o))
            .map(v => variants[v][0])
            .join(' '),
        () => {
          room()
          house.select(k)
          focus('[data-hselect="kind"]')
        },
      )
  }
  for (let k of equipment(s))
    if (k in s.poses)
      add(
        k === 'pc' ? '电脑主机 · 墨屿白色' : smallLabels[k],
        '设备 · 定位',
        k === 'screen' ? 'Monitor' : k === 'mouse' ? 'MousePointer2' : 'Box',
        tags[k] + ' 定位 摆放 位置',
        () => obj(k),
      )
  const sizeTarget = k => {
    room()
    house.select(k)
    const el = $('#wholePanel [data-editor="' + k + '"]')
    if (!el) return
    el.scrollIntoView({ block: 'nearest' })
    el.setAttribute('data-found', '')
    setTimeout(() => el.removeAttribute('data-found'), 1700)
  }
  for (const k of [...Object.keys(r.o), ...equipment(s).filter(k => k in s.poses)]) {
    const title = r.o[k] ? idNames(r, k) : smallLabels[k]
    const aliases = [
      title,
      ...(tags[k] || '').split(' '),
      ...(k === 'desk' ? ['桌子'] : []),
      ...(k === 'pc' ? ['电脑主机', '机箱'] : []),
      ...(k === 'piano' ? ['钢琴'] : []),
    ].filter(Boolean)
    add(
      title + '尺寸',
      '全屋 · 调整宽深高',
      'Scaling',
      aliases
        .flatMap(x => [x + '尺寸', x + '大小', x + '宽度', x + '高度', x + '深度', '修改' + x + '尺寸'])
        .join(' ') + ' 调节 调整 缩放 外形尺寸 恢复默认',
      () => sizeTarget(k),
    )
  }
  const deskLayers = objectLayers({ ...get(), h: { ...h, active: false } }, [], stage.paths())
  const onDesk = new Set(deskLayers.flatMap(gr => gr.items.map(([key]) => key)))
  const roomLayers = objectLayers(
    { ...get(), h: { ...h, active: true } },
    house.world.paths,
    stage.paths(),
  )
  const indexed = new Set()
  for (let gr of [...roomLayers, ...deskLayers])
    for (let [k, name] of gr.items) {
      if (indexed.has(k)) continue
      indexed.add(k)
      const title = tipName[k] || smallLabels[k] || name
      const terms = [title, ...(tags[k] || '').split(' '), name].filter(Boolean)
      add(
        name,
        '显隐 · ' + (level(r, k) ? level(r, k) + '%' : '已隐藏'),
        level(r, k) ? 'Eye' : 'EyeOff',
        terms.join(' ') + ' ' + terms.flatMap(t => [t + '透明度', t + '显隐', '透明度' + t]).join(' '),
        () => layer(k),
      )
      const v = level(r, k) ? 0 : 100
      for (const [word, z] of [
        ['隐藏', 0],
        ['显示', 100],
        ['半透明', 20],
      ]) {
        if (z === level(r, k) && z !== 100) continue
        const variants = terms.flatMap(t => [word + t, t + word]).join(' ')
        const cmd = word + title
        const term = {
          name: cmd,
          place: z === v ? '逐件显隐' : '调整显隐',
          icon: z === 0 ? 'EyeOff' : 'Eye',
          go: () => {
            if (!h.active && !onDesk.has(k)) house.switchMode(true)
            layers.set(k, z)
            message('已' + cmd + ' · 可撤销')
          },
          key: norm(cmd),
          words: variants.split(' ').map(norm),
          where: '',
          verb: word,
        }
        list.push(term)
      }
    }
  add(
    '保存当前交互模型',
    '顶部 · 本地文件',
    'FileCode2',
    '离线 导出 保存 html 存档 模型',
    action('save'),
  )
  add('导出三维模型', '顶部 · 保存', 'Box', 'glb 模型导出 3d 封闭 四墙 天花板', () => {
    run('exports')
    focus('[data-action="glb"]')
  })
  add('保存当前视角', '顶部 · 图片', 'Camera', '截图 png 导出图片 快照图片', action('snap'))
  add('操作帮助与资料', '使用说明', 'CircleHelp', '快捷键 帮助 说明 来源 指南 操作方法', action('guide'))
  add('撤销', '编辑', 'Undo2', '返回上一步 恢复 undo', action('undo'))
  add('重做', '编辑', 'Redo2', 'redo', action('redo'))
  add('重置视角', '视角', 'Scan', '复位 回正 居中', action('recenter'))
  add(
    document.body.classList.contains('expanded') ? '还原侧栏' : '展开模型区',
    '视角',
    'Maximize2',
    '放大 展开 还原面板',
    action('expand'),
  )
  add('观赏模式', '顶部 · 只读浏览', 'ScanEye', '只读 浏览 观赏 隐藏编辑工具 观看 漫游 锁定布局', () =>
    $('#viewToggle').click(),
  )
  add(
    $('#fullscreenToggle').getAttribute('aria-label'),
    '顶部 · 全屏',
    'Maximize',
    '全屏 fullscreen 退出全屏 铺满',
    () => $('#fullscreenToggle').click(),
  )
  return list
}
function rank(command, text) {
  if (!text.length) return command.fav ? picks.length - picks.indexOf(command.fav) : 0
  const { key, where, words, verb } = command
  if (verb && (!text.join('').includes(verb) || text.join('').length <= verb.length)) return 0
  let score = 0
  for (let q of text) {
    if (verb && q === verb) {
      score += 8
      continue
    }
    if (key === q) score += 128
    else if (words.includes(q)) score += 92
    else if (key.startsWith(q)) score += 64
    else if (key.includes(q)) score += 51
    else if (words.some(t => t.includes(q))) score += 26
    else if (where.includes(q)) score += 10
    else return 0
  }
  if (
    [
      '中抽屉',
      '左抽屉',
      '耳机',
      '有线耳机',
      '高达',
      '模型',
      '彩蛋',
      '打开左抽屉',
      '打开中抽屉',
    ].includes(text.join('')) &&
    command.place.startsWith('近看')
  )
    score += 54
  if (text.join('') === '彩蛋' && command.place === '近看藏品') score += 10
  if (text.join('') === 'ps5' && command.place === '近看正面') score += 54
  if (verb === '显示' && text.join('').startsWith('显示器') && !text.join('').endsWith('显示')) return 0
  return score + (command.fav ? 5 : 0) + (verb ? 3 : 0)
}
export function featureFind(ctx) {
  const input = $('#featureSearch'),
    panel = $('#featurePanel'),
    dock = $('#featureDock'),
    results = $('#featureResults'),
    closeBtn = $('#featureClose'),
    kbd = $('#featureShortcut')
  let options = [],
    matches = [],
    selected = 0,
    composing = false,
    from = null
  const fullHint = input.placeholder
  const compact = matchMedia('(min-width: 540px) and (max-width: 650px) and (max-height: 540px)')
  const updateHint = () => {
    input.placeholder = compact.matches ? '搜索' : fullHint
  }
  compact.addEventListener('change', updateHint)
  updateHint()
  kbd.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  const height = () => {
    if (!panel.hidden)
      dock.style.setProperty('--findHeight', (window.visualViewport?.height || innerHeight) + 'px')
  }
  window.visualViewport?.addEventListener('resize', height)
  function select(n, scroll = false) {
    if (!matches.length) return
    results.children[selected]?.setAttribute('aria-selected', 'false')
    selected = (n + matches.length) % matches.length
    const row = results.children[selected]
    row.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', row.id)
    if (scroll) row.scrollIntoView({ block: 'nearest' })
  }
  function filter() {
    const terms = input.value.trim().split(/\s+/).map(norm).filter(Boolean)
    const rows = options
      .map(cmd => ({ cmd, score: rank(cmd, terms) }))
      .filter(v => v.score > 0)
      .sort((a, b) => b.score - a.score)
    matches = rows.map(a => a.cmd)
    $('#featureTitle').textContent = terms.length
      ? matches.length
        ? matches.length + ' 个结果'
        : '没有匹配结果'
      : '常用功能'
    selected = 0
    results.replaceChildren()
    input.removeAttribute('aria-activedescendant')
    if (!matches.length) {
      const msg = document.createElement('p')
      msg.textContent = '可以试试「走线」「抽屉」「路由器背面」或「隐藏鼠标」。'
      results.append(msg)
      return
    }
    const frag = document.createDocumentFragment()
    for (const [i, { name, place, icon }] of matches.entries()) {
      const el = document.createElement('button')
      el.type = 'button'
      el.tabIndex = -1
      el.id = 'match-' + i
      el.dataset.pick = i
      el.setAttribute('role', 'option')
      el.setAttribute('aria-selected', 'false')
      const ic = document.createElement('i'),
        label = document.createElement('span'),
        detail = document.createElement('small')
      ic.dataset.i = icon
      label.textContent = name
      detail.textContent = place
      el.append(ic, label, detail)
      frag.append(el)
    }
    results.append(frag)
    ctx.icons(results)
    select(0)
    results.scrollTop = 0
  }
  function close(restore = false) {
    if (panel.hidden) return
    panel.hidden = closeBtn.hidden = true
    kbd.hidden = false
    input.value = ''
    dock.classList.remove('finding')
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    results.replaceChildren()
    matches = []
    options = []
    composing = false
    if (dock.contains(document.activeElement)) document.activeElement.blur()
    if (restore && from && !dock.contains(from) && from.isConnected) from.focus({ preventScroll: true })
    from = null
  }
  function open(e) {
    if (!panel.hidden) return
    from = e?.relatedTarget || document.activeElement
    ctx.house.world.stopWalk()
    ctx.shots.open(false)
    if (!$('#exports').hidden) ctx.run('exports')
    if (!$('#motionMenu').hidden) $('#motionControl').click()
    options = index(ctx)
    input.setAttribute('aria-expanded', 'true')
    panel.hidden = closeBtn.hidden = false
    kbd.hidden = true
    dock.classList.add('finding')
    height()
    filter()
  }
  function pick(i) {
    const command = matches[i]
    if (!command) return
    close()
    command.go()
  }
  input.addEventListener('focus', open)
  input.addEventListener('input', () => {
    if (panel.hidden) open()
    else if (!composing) filter()
  })
  input.addEventListener('compositionstart', () => (composing = true))
  input.addEventListener('compositionend', () => {
    composing = false
    filter()
  })
  dock.addEventListener('click', e => {
    e.stopPropagation()
    const row = e.target.closest('[data-pick]')
    if (row) pick(+row.dataset.pick)
    else if (closeBtn.contains(e.target)) close(true)
    else if (e.target.closest('.featureBox')) input.focus({ preventScroll: true })
  })
  dock.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && results.contains(e.target)) e.preventDefault()
  })
  results.addEventListener('pointermove', e => {
    const el = e.target.closest('[data-pick]')
    if (el && e.pointerType === 'mouse' && selected !== +el.dataset.pick) select(+el.dataset.pick)
  })
  document.addEventListener(
    'pointerdown',
    e => {
      if (!dock.contains(e.target) || e.target.closest?.('#skyTools')) close()
    },
    true,
  )
  document.addEventListener(
    'focusin',
    e => {
      if (!dock.contains(e.target) || e.target.closest?.('#skyTools')) close()
    },
    true,
  )
  window.addEventListener(
    'keydown',
    e => {
      if (ctx.get().viewing || $('dialog[open]') || e.isComposing || composing || e.keyCode === 229)
        return
      const typing = e.target.matches?.('input,textarea,select,[contenteditable="true"]')
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
        (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)
      ) {
        e.preventDefault()
        e.stopImmediatePropagation()
        input.focus({ preventScroll: true })
        input.select()
        return
      }
      if (panel.hidden) return
      if (e.key === 'Tab') {
        close()
        return
      }
      e.stopImmediatePropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        close(true)
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        if (!e.repeat) pick(selected)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        select(selected + (e.key === 'ArrowDown' ? 1 : -1), true)
      }
    },
    true,
  )
}

import { copy } from '../model/state.js'
import { variants, fixedItems } from '../model/space.js'

const $ = q => document.querySelector(q)
const limit = 12
const fileFormat = 'desk-layout/snapshots-1'
const readableFormats = new Set([fileFormat, 'moyu-room-layouts/1'])
const places = { video: '视频摆位', ergo: '工学椅', wall: '钢琴换墙', swap: '琴桌互换' }
const views = {
  psFront: '主机正面',
  psBack: '主机背面',
  axBack: '路由器背面',
  xiView: '中抽屉',
  phonesView: '左抽屉',
  overview: '全景',
  top: '俯视',
  frontDoor: '门口',
  sitting: '入座',
  music: '琴前',
  opposite: '对墙',
  reverse: '反向',
  focus: '近看',
  walk: '漫游',
  angle: '斜视',
  front: '正面',
  back: '屏后',
  floor: '脚下',
  under: '桌下',
  port: '侧孔',
  corner: '侧后',
  gap: '琴桌缝',
  room: '书桌全景',
  outlet: '插座',
}
const encode = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const id = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9)
const safeName = s =>
  String(s || '布局快照')
    .replace(/[<>&"']/g, '')
    .trim()
    .slice(0, 38) || '布局快照'
const timeLabel = () =>
  new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
const meta = m => {
  const room = m.h?.active !== false
  const pos = room ? m.h?.cam : m.state.ui.view
  const hidden = Object.values(m.state.r.alpha || {}).filter(n => n === 0).length
  return (
    (room ? '全屋' : '书桌 ' + m.state.which) +
    ' · ' +
    (views[pos] || '自选视角') +
    (hidden ? ' · 隐藏 ' + hidden + ' 项' : '')
  )
}
function normalize(data) {
  const m = copy(data)
  m.name = safeName(m.name)
  if (!/^[a-z0-9-]{1,55}$/.test(m.id || '')) m.id = id()
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{15,150000}$/.test(m.thumb || '')) delete m.thumb
  const { r, g, ui, plans, which } = m.state || {}
  if (!r?.o || !g || !ui || !plans || !['A', 'B', 'C'].includes(which)) throw Error('格式不匹配')
  if (![g.h, g.w, g.d, r.L, r.D, r.H].every(v => Number.isFinite(v) && v >= 10 && v <= 1100))
    throw Error('无效尺寸')
  if (!fixedItems.every(k => r.o[k]) || Object.keys(r.o).length > 100) throw Error('物件不完整')
  for (const [k, o] of Object.entries(r.o)) {
    if (
      !/^([a-zA-Z][a-zA-Z0-9]{0,25})$/.test(k) ||
      !Object.hasOwn(variants, o.kind) ||
      ![o.x, o.y, o.z, o.w, o.d, o.h, o.a].every(Number.isFinite)
    )
      throw Error('物件不匹配')
  }
  if (!['A', 'B', 'C'].every(k => plans[k]?.poses?.screen && plans[k].poses.pc))
    throw Error('桌面方案不完整')
  const s = JSON.stringify({ ...m, thumb: null })
  if (
    s.length > 190000 ||
    /[<>&]|"(__proto__|constructor|prototype)"\s*:/.test(s) ||
    s.includes('\\"') ||
    s.includes("'")
  )
    throw Error('无法读取此数据')
  return m
}
export function snapshots({
  bookmarks,
  get,
  capture,
  restore,
  preview,
  icons,
  saveData,
  message,
  repaint,
}) {
  const panel = $('#snapshotMenu'),
    toggle = $('#snapshotToggle'),
    file = $('#snapshotInput')
  // Keep different downloaded copies independent, including intentional removal
  // of their last saved snapshot. Never overwrite the user's HTML on disk.
  const initialIds = bookmarks.map(m => m.id || m.name).join('|')
  const suffix = initialIds ? '#' + initialIds : ''
  const key = 'desk-layout-snapshots-3:' + location.pathname + suffix
  // The old and new Pages paths share an origin. Read the previous key once,
  // and leave it intact. An empty array in the new key is intentional.
  function readLocal() {
    let raw = localStorage.getItem(key)
    if (raw !== null) return { raw, legacy: false }
    const paths = new Set([
      location.pathname,
      location.pathname.replace(/^\/desk-layout\//, '/moyu-room/'),
    ])
    for (const path of paths) {
      raw = localStorage.getItem('moyu-room-snapshots-3:' + path + suffix)
      if (raw !== null) return { raw, legacy: true }
    }
    return { raw: null, legacy: false }
  }
  let local = true,
    confirm = '',
    renaming = '',
    lastId = ''
  const rememberLocal = () => {
    try {
      localStorage.setItem(key, JSON.stringify(bookmarks))
      local = true
    } catch {
      local = false
    }
  }
  try {
    const { raw, legacy } = readLocal()
    const saved = JSON.parse(raw || 'null')
    if (Array.isArray(saved)) {
      const rows = saved.slice(-limit).map(normalize)
      // A downloaded project includes a portable copy, and may also have newer
      // edits in this browser. The on-disk copy always exists as a backup.
      bookmarks.splice(0, bookmarks.length, ...rows)
      if (legacy) rememberLocal()
    }
  } catch {
    local = false
  }
  for (let m of bookmarks) {
    m.id ??= id()
    m.name = safeName(m.name)
  }
  function row(m, j) {
    const desc = meta(m)
    const img = m.thumb ? '<img alt="" src="' + m.thumb + '">' : '<i data-i="Box"></i>'
    return (
      '<div class="savedRow' +
      (lastId === m.id ? ' recent' : '') +
      '">' +
      '<button class="thumb" data-shot="go" data-index="' +
      j +
      '" title="恢复 ' +
      encode(m.name) +
      '">' +
      img +
      '</button>' +
      '<div class="savedInfo">' +
      (renaming === m.id
        ? '<input id="renameShot" maxlength="38" aria-label="快照名称" data-index="' +
          j +
          '" value="' +
          encode(m.name) +
          '">'
        : '<button class="shotTitle" title="点此改名" data-shot="name" data-index="' +
          j +
          '">' +
          encode(m.name) +
          '<i data-i="Pencil"></i></button>') +
      '<small>' +
      encode(desc) +
      '</small></div>' +
      (confirm === m.id
        ? '<button class="sure" data-shot="remove" data-index="' +
          j +
          '">确认删除</button><button data-shot="cancel" class="miniIcon" title="取消删除"><i data-i="X"></i></button>'
        : '<button class="recallBtn" data-shot="go" data-index="' +
          j +
          '">恢复</button><button class="miniIcon" data-shot="drop" data-index="' +
          j +
          '" aria-label="删除 ' +
          encode(m.name) +
          '" title="删除"><i data-i="Trash2"></i></button>') +
      '</div>'
    )
  }
  function render() {
    const n = bookmarks.length
    $('#snapshotCount').textContent = String(n)
    toggle.title = '读取与恢复快照 · ' + n + ' 份'
    $('#shotCreate').title = n >= limit ? '快照已满，可先导出或删除' : '保存当前摆放、显隐、尺寸和镜头'
    const old = $('#savedList')?.scrollTop || 0
    panel.innerHTML =
      '<div class="row space"><div class="shotHead"><h2>布局快照</h2><small>' +
      n +
      ' / ' +
      limit +
      '</small></div><button data-shot="close" class="miniIcon" aria-label="关闭快照"><i data-i="X"></i></button></div>' +
      '<div class="shotActions"><button class="outlined" data-shot="add"><i data-i="Plus"></i>存当前快照</button><button class="outlined" data-shot="read"><i data-i="FolderOpen"></i>读取文件</button></div>' +
      '<div id="savedList">' +
      (n
        ? bookmarks.map(row).reverse().join('')
        : '<div class="noState"><i data-i="Camera"></i><strong>还没有布局快照</strong><small>保存家具位置、显隐、尺寸和当前视角，随时回来对比。</small></div>') +
      '</div>' +
      '<div class="shotBottom"><small>' +
      (local
        ? '快照保存在本机浏览器，也随交互 HTML 保存。'
        : '当前浏览器无法持久保存。请下载快照或交互 HTML。') +
      '</small><button class="link" data-shot="download" ' +
      (!n ? 'disabled' : '') +
      '><i data-i="Download"></i>导出快照</button></div>'
    icons(panel)
    $('#savedList').scrollTop = old
  }
  function open(v) {
    confirm = ''
    renaming = ''
    panel.hidden = !v
    toggle.setAttribute('aria-expanded', String(v))
    if (v) render()
  }
  function updated() {
    rememberLocal()
    render()
    repaint()
  }
  function add() {
    if (bookmarks.length >= limit) {
      open(true)
      message('已有 12 份快照，先导出或删除不需要的版本')
      return
    }
    const { r, h } = get(),
      cap = capture()
    let thumb = ''
    try {
      thumb = preview()
    } catch {
      /* Thumbnail is optional on memory-limited browsers. */
    }
    const name =
      (h.active ? places[r.layout] || '视频摆位' : '书桌 ' + cap.state.which) + ' ' + timeLabel()
    const m = { ...cap, id: id(), name, thumb }
    lastId = m.id
    bookmarks.push(m)
    confirm = renaming = ''
    updated()
    $('#savedList').scrollTop = 0
    message('已存快照「' + name + '」' + (local ? '' : ' · 请下载备份'))
  }
  function go(j) {
    const m = bookmarks[j]
    if (!m) return
    lastId = m.id
    open(false)
    try {
      restore(m)
      message('已恢复「' + m.name + '」 · 可撤销')
    } catch {
      message('该快照内容不完整，已保留当前布局')
    }
  }
  function remove(j) {
    if (!bookmarks[j]) return
    if (confirm !== bookmarks[j].id) {
      if (panel.hidden) open(true)
      confirm = bookmarks[j].id
      render()
      return
    }
    bookmarks.splice(j, 1)
    confirm = ''
    updated()
    message('已删除快照')
  }
  function saveName(el) {
    const m = bookmarks[Number(el.dataset.index)]
    if (!m || m.id !== renaming) return
    const val = safeName(el.value || m.name)
    renaming = ''
    m.name = val
    updated()
  }
  async function readFile(f) {
    if (!f) return
    try {
      if (f.size > 5500000) throw Error()
      const raw = await f.text()
      if (get().viewing) return
      // Read only the application's inert JSON payload, never parse HTML as a document.
      const match = raw.match(/<script type="application\/json" id="saved">([\s\S]*?)<\/script>/)
      const pack = JSON.parse(match ? match[1] : raw)
      let list = readableFormats.has(pack?.format) ? pack.bookmarks : null
      if (!list && pack?.r && pack?.plans) {
        const { r, g, plans, which, ui, h, roomCamera, camera } = pack
        const coming = pack.bookmarks || []
        list =
          coming.length >= limit
            ? coming
            : [
                ...coming,
                {
                  id: id(),
                  state: { r, g, plans, which, ui },
                  h,
                  camera: roomCamera,
                  deskCamera: camera,
                  name: '文件布局 ' + timeLabel(),
                },
              ]
      }
      if (!Array.isArray(list) || !list.length || list.length > limit + 1) throw Error()
      const parsed = list.map(normalize).filter(m => !bookmarks.some(a => a.id === m.id))
      if (parsed.length > limit - bookmarks.length) {
        message('快照栏空间不足，需再腾出 ' + (parsed.length - limit + bookmarks.length) + ' 个位置')
        return
      }
      if (parsed.length) {
        bookmarks.push(...parsed)
        lastId = parsed.at(-1).id
        updated()
        message('已读取 ' + parsed.length + ' 份快照，点「恢复」切换')
      } else message('这些快照已在列表中')
      open(true)
      $('#savedList').scrollTop = 0
    } catch {
      message('请选择本模型导出的快照 JSON 或已保存的互动 HTML')
    }
  }
  file.addEventListener('change', () => {
    const f = file.files[0]
    file.value = ''
    readFile(f)
  })
  panel.addEventListener('change', e => {
    if (e.target.id === 'renameShot') saveName(e.target)
  })
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-shot]')
    if (!el) {
      if (
        !panel.hidden &&
        !panel.contains(e.target) &&
        e.target !== file &&
        !e.target.closest('a[download]')
      )
        open(false)
      return
    }
    const op = el.dataset.shot,
      j = Number(el.dataset.index)
    if (op === 'toggle') return open(panel.hidden)
    if (op === 'close') return open(false)
    if (op === 'add') return add()
    if (op === 'read') {
      file.click()
      return
    }
    if (op === 'download') {
      const data = JSON.stringify({ format: fileFormat, bookmarks })
      saveData(new Blob([data], { type: 'application/json' }), 'json', '桌面布局规划-布局快照')
      message('快照已打包，可在「恢复」中读取')
      return
    }
    if (op === 'go') return go(j)
    if (op === 'remove' || op === 'drop') return remove(j)
    if (op === 'cancel') {
      confirm = ''
      render()
      return
    }
    if (op === 'name' && bookmarks[j]) {
      renaming = bookmarks[j].id
      confirm = ''
      render()
      $('#renameShot').select()
    }
  })
  document.addEventListener(
    'keydown',
    e => {
      if (panel.hidden) return
      if (e.target.id === 'renameShot' && e.key === 'Enter') {
        e.preventDefault()
        e.stopImmediatePropagation()
        saveName(e.target)
        return
      }
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        if (renaming || confirm) {
          renaming = confirm = ''
          render()
        } else open(false)
      }
    },
    true,
  )
  render()
  return { open, add, go, remove }
}

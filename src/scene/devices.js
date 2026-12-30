import * as T from 'three'
import {
  PI,
  canvasTexture,
  make,
  meshMat,
  panorama,
  group,
  part,
  box,
  panel,
  cyl,
  roundel,
  ball,
  pipe,
  patch,
  pack,
  black,
  edgeb,
  ivory,
  darker,
  trim,
  linen,
  silver,
} from './parts.js'
import { console5 } from './slim.js'

const glass = make('#7d939d', {
  metalness: 0.08,
  roughness: 0.18,
  transparent: true,
  opacity: 0.23,
  depthWrite: false,
  side: T.DoubleSide,
})
const trimGrey = '#d0d2d3',
  ventilation = '#6a7079',
  gpuGrey = '#3d4348'
function fan(g, x, y, z, rot = 0) {
  const hub = group(g, '风扇', x, y, z)
  hub.rotation.y = rot
  hub.userData.layer = 'fan' + g.children.length
  box(hub, '#b1bec2', 0, 0, 0, 11.9, 11.9, 1.2, 0.6)
  cyl(hub, '#788489', 0, 0, 0.58, 5.4, 0.35, 'z')
  roundel(hub, ivory, 0, 0, 1, 5.52, 0.26)
  for (let i = 0; i < 8; i++) {
    let t = (PI * i) / 4
    const v = ball(hub, '#dee4e5', 3.2 * Math.sin(t), 3.2 * Math.cos(t), 1, 1.14, 2.2, 0.17, 12)
    v.rotation.z = -t + 0.59
  }
  cyl(hub, '#f0f3f3', 0, 0, 1.18, 1.8, 0.35, 'z')
  pack(hub)
}
export function computer(parent) {
  const g = group(parent, '墨屿 · 箱体与五金')
  const metal = make('#f1f2f2', { roughness: 0.51, metalness: 0.075 })
  const foot = '#444952'
  for (let i of [-1, 1])
    for (let k of [-1, 1]) {
      cyl(g, foot, 8.4 * i, 0.45, 15.5 * k, 1.42, 0.9)
      cyl(g, trim, 8.4 * i, 1, 15.5 * k, 1.46, 0.6)
    }
  box(g, metal, 0, 1.65, 0, 22, 1, 36.5, 0.26)
  box(g, metal, 0, 40.4, 0, 22, 0.8, 36.8, 0.32)
  box(g, metal, 10.69, 20.8, 0, 0.62, 38.7, 35.3, 0.25)
  box(g, metal, 0, 20.8, -18.16, 21.6, 38.8, 0.68, 0.2)
  const front = group(g, '前面板')
  front.userData.layer = 'frontPanel'
  box(front, metal, 0, 20.7, 17.46, 22, 39.65, 1.72, 0.76, 3)
  box(front, '#a7aeb2', 0, 20.84, 18.351, 20.92, 38.5, 0.08, 0.04)
  const grille = meshMat('frontmesh', '#ffffff', '#515d63', [35, 64], 0.307)
  box(front, grille, 0, 20.87, 18.448, 20.3, 37.99, 0.104, 0.04)
  panel(
    g,
    meshMat('topmesh', '#f2f5f4', '#6d787e', [38, 62], 0.265),
    0,
    40.851,
    -0.7,
    18.6,
    31.6,
    'y',
  ).userData.layer = 'filter'
  box(g, metal, -10.7, 4.04, -0.36, 0.57, 5.84, 35.2, 0.18)
  for (let j of [-17.35, 16.62]) box(g, metal, -10.71, 23, j, 0.56, 34, 1, 0.09)
  box(g, metal, -10.75, 39.85, -0.4, 0.5, 1.2, 34, 0.12)
  box(g, glass, -10.77, 23.05, -0.45, 0.22, 32.2, 33.2).userData.layer = 'sideGlass'
  box(g, metal, 0.4, 6.5, 0.0, 20.1, 9, 34.4, 0.3)
  for (const z of [-16.3, 15.55])
    for (const y of [8.25, 38.25]) {
      cyl(g, silver, -10.963, y, z, 0.31, 0.17, 'x', 16)
      box(g, '#666d72', -11.055, y, z, 0.04, 0.065, 0.31)
    }
  box(g, '#c4cbcf', 0.3, 11.2, 0.1, 19.3, 0.3, 33)
  for (let j = 0; j < 2; j++) {
    box(g, edgeb, -10.98, 4.35, 3.15 + j * 3, 0.04, 0.63, 1.56)
    box(g, j === 0 ? '#338ecc' : '#c2c3c8', -11, 4.25, 3.15 + j * 3, 0.025, 0.23, 1.31)
  }
  cyl(g, black, -10.992, 4.35, 8.47, 0.29, 0.045, 'x', 16)
  for (let j = 0; j < 2; j++) {
    box(g, silver, -10.97, 4.35, 10.45 + j * 1.8, 0.1, 1.06, 1.06, 0.05)
    box(g, ivory, -11.03, 4.35, 10.45 + j * 1.8, 0.04, 0.91, 0.91, 0.02)
  }
  roundel(g, ventilation, -11.08, 4.35, 12.25, 0.28, 0.04, 'x')
  box(g, '#bfc9ce', 7.99, 24, -4, 0.8, 25, 23).userData.layer = 'mainboard'
  const memory = group(g, '内存条')
  memory.userData.layer = 'memory'
  for (let i = 0; i < 4; i++)
    box(memory, i % 2 ? '#acbac2' : '#41454b', 6.6, 28, 0.72 + 0.83 * i, 1.6, 11, 0.64, 0.15)
  const fans = group(g, '机箱风扇')
  fans.userData.layer = 'fans'
  for (let i = 0; i < 3; i++) fan(fans, 0.3, 8.6 + 12 * i, 15.46, PI)
  fan(fans, -2.5, 32.8, -16.48)
  const sink = group(g, '散热器')
  sink.userData.layer = 'cpuCooler'
  box(sink, trim, 1, 29, -6, 13, 12, 8, 0.48)
  for (let j = 0; j < 12; j++) box(sink, '#9cafb6', -5.6, 24 + j * 0.9, -6, 0.18, 0.13, 7.6, 0.04)
  fan(fans, 1, 29, -1.4)
  pack(sink)
  pack(memory)
  const gpu = group(g, '显卡')
  gpu.userData.layer = 'gpu'
  box(gpu, '#e4e6e6', -0.3, 17.63, -3.03, 15.2, 4.33, 27.45, 0.35)
  box(gpu, gpuGrey, -8.04, 17.64, -3.04, 0.34, 2.6, 26.3, 0.15)
  for (let j = 0; j < 8; j++) box(gpu, trim, -8.27, 17.5, -15.1 + j * 1.05, 0.1, 1.7, 0.16, 0.01)
  for (let i = 0; i < 3; i++)
    pipe(
      gpu,
      '#eef0f4',
      [
        [-8, 17.7, 4 + i * 0.48],
        [-9, 16, 4 + i * 0.5],
        [-9.1, 12.6, 1 + i],
        [-4, 12.2, i],
      ],
      0.18,
    )
  pack(gpu)
  const backmat = meshMat('reargrille', '#c6cdd0', '#404b55', [20, 20], 0.32)
  panel(g, backmat, -2.5, 32.4, -18.51, 11.7, 11.7, '-z')
  box(g, '#77808b', 6.2, 30.65, -18.45, 5.1, 15.8, 0.18, 0.08)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      box(g, j === 1 ? '#153e59' : edgeb, 5.15 + j * 1.9, 26 + i * 3, -18.59, 1.5, 0.92, 0.13)
  for (let i = 0; i < 4; i++) {
    box(g, silver, -1, 12.5 + i * 2.25, -18.51, 15, 1.85, 0.18)
    for (let j = 0; j < 3; j++)
      box(g, gpuGrey, -5.54 + j * 3.6, 12.5 + i * 2.25, -18.64, 2.4, 0.76, 0.17)
  }
  box(g, black, 0, 6.1, -18.47, 15.3, 8, 0.2, 0.095)
  box(g, '#5f656c', 0.1, 5.63, -18.62, 2.99, 2.3, 0.23, 0.075)
  const bb = new T.Box3().setFromObject(g, true),
    sz = bb.getSize(new T.Vector3())
  g.scale.set(22 / sz.x, 40.8 / sz.y, 37 / sz.z)
  g.position.set(-11 - bb.min.x * g.scale.x, -bb.min.y * g.scale.y, -18.5 - bb.min.z * g.scale.z)
  return pack(g)
}
export function monitor(g, w, conf = {}) {
  const cfg = conf,
    wide = cfg.footW || 20.5,
    deep = cfg.footD || 20.5,
    total = cfg.displayH || 45.09
  const shellD = cfg.displayD || 5.72,
    full = Math.max(deep, cfg.totalD || 21.85),
    back = deep / 2 - full
  const v = Math.min(total - 3.4, (35.88 * w) / 61.43),
    gap = total - v
  const foot = group(g, 'P2710R2 · 底座与支架')
  foot.userData.layer = 'base'
  const casing = group(g, 'P2710R2 · 屏体')
  casing.userData.layer = 'panel'
  const matte = make('#22262b', { roughness: 0.61 }),
    border = make('#10161b', { roughness: 0.44 })
  const sole = group(foot, 'P2710R2 · 方形底座')
  sole.userData.layer = 'sole'
  patch(sole, 0, 0, wide * 1.6, deep * 1.58)
  box(sole, '#14191c', 0, 0.36, 0, wide, 0.72, deep, 0.31, 4)
  box(sole, matte, 0, 0.775, 0, wide - 0.32, 0.57, deep - 0.32, 0.21, 4)
  box(sole, '#34383d', 0, 1.066, 0, wide - 0.72, 0.08, deep - 0.72, 0.04, 2)
  box(sole, '#161c23', 0, 0.57, deep / 2 - 0.035, wide - 1, 0.076, 0.064, 0.026)
  box(foot, black, 0, 1.44, back + 4.95, 6.8, 1.43, 7.51, 0.47, 3)
  box(foot, edgeb, 0, 2.53, back + 3.2, 5.96, 2.68, 5.85, 0.43, 3)
  const hingeY = total - v * 0.46,
    rearZ = 1.15 - shellD
  box(foot, darker, 0, hingeY * 0.51 + 0.97, back + 2.47, 4.84, hingeY - 1.15, 4.94, 0.64, 4)
  box(foot, '#12171b', 0, hingeY * 0.52 + 2, back + 0.21, 2.73, hingeY * 0.75, 0.39, 0.16, 3)
  box(foot, '#584443', 0, hingeY * 0.52 + 2, back + 0.024, 0.34, hingeY * 0.65, 0.045, 0.02)
  const thick = rearZ - (back + 2.5)
  if (thick > 0) box(foot, matte, 0, hingeY, (rearZ + back + 2.5) / 2, 5.57, 4.34, thick, 0.46, 3)
  cyl(foot, '#3e444a', 0, hingeY, back + 3.74, 1.92, 6.55, 'x')
  const bevel = Math.min(shellD * 0.33, 1.59)
  box(casing, border, 0, gap + v / 2, 1.067 - bevel / 2, w, v, bevel, 0.326, 4)
  box(
    casing,
    matte,
    0,
    gap + v * 0.48,
    (rearZ + 1.067 - bevel) / 2,
    w * 0.735,
    v * 0.68,
    Math.max(0.15, shellD - bevel - 0.083),
    1.18,
    4,
  )
  box(casing, '#24282b', 0, gap + v * 0.48, rearZ + 0.12, w * 0.576, v * 0.55, 0.24, 0.104)
  const body = group(casing, '后部散热格栅')
  for (let j = -30; j <= 30; j++)
    box(body, '#12171b', j * 0.52, gap + v * 0.764, rearZ + 0.603, 0.19, 0.12, 1.2, 0.048)
  const screen = panel(
    casing,
    panorama(),
    0,
    gap + v * 0.515,
    1.136,
    w * 0.97295,
    (w * 0.97295 * 9) / 16,
  )
  screen.name = 'Windows 10 · Windows Light'
  screen.userData.layer = 'wallpaper'
  box(casing, '#0d1219', 0, gap + 0.63, 1.077, w - 0.55, 0.85, 0.076, 0.036, 2)
  box(casing, '#8b9499', 0, gap + 0.642, 1.1195, 1.84, 0.15, 0.061, 0.024)
  cyl(casing, '#84eff0', w / 2 - 1.6, gap + 0.597, 1.1265, 0.083, 0.047, 'z', 12)
  const ports = group(casing, 'HDMI × 2 · DP × 2 · 耳机口')
  ports.userData.layer = 'displayPorts'
  const py = gap + 5.42,
    baseZ = rearZ + 0.91
  box(ports, '#101418', 0, py + 0.46, baseZ, 18.1, 1.01, 1.82, 0.21)
  for (let j of [-4.4, -2.28, 2.23, 6.53]) {
    box(ports, '#838c92', j, py - 0.081, baseZ, 1.77, 0.31, 1.02, 0.118)
    box(ports, '#151b22', j, py - 0.235, baseZ, 1.49, 0.119, 0.72, 0.048)
  }
  for (let j of [-6.62, 4.42]) {
    cyl(ports, '#626972', j, py - 0.154, baseZ, 0.45, 0.31, 'y')
    cyl(ports, '#060e11', j, py - 0.314, baseZ, 0.243, 0.05, 'y')
  }
  pack(body)
  pack(ports)
  pack(casing)
  pack(foot)
}
export function speaker(g, right) {
  patch(g, 0, 0, 16, 22)
  box(g, '#414845', 0, 0.24, 0, 8.9, 0.48, 13, 0.2)
  box(g, '#f3efe7', 0, 8.62, 0, 10, 16.36, 14.7, 0.72, 3)
  for (let [y, r] of [
    [5.85, 3.89],
    [12.79, 1.88],
  ]) {
    cyl(g, '#999996', 0, y, 7.275, r + 0.14, 0.21, 'z', 46)
    cyl(g, edgeb, 0, y, 7.378, r, 0.18, 'z', 46)
    roundel(g, black, 0, y, 7.49, r * 0.79, r * 0.1)
    cyl(g, '#4c4e50', 0, y, 7.49, r * 0.65, 0.23, 'z', 42, r * 0.8)
    ball(g, black, 0, y, 7.62, r * 0.36, r * 0.36, 0.14)
  }
  cyl(g, right ? '#089c80' : '#b2a58e', 0, 1.41, 7.36, 0.098, 0.06, 'z', 12)
  cyl(g, darker, 0, 10.3, -7.36, 1.94, 0.06, 'z')
  return pack(g)
}
export function bar(g) {
  patch(g, 0, 0, 42, 8)
  box(g, trim, 0, 2.25, 0, 29.3, 4.5, 5.3, 0.71, 3)
  panel(g, meshMat('barcloth', '#deddd9', '#666661', [129, 16]), 0, 2.25, 2.705, 28, 3.48)
  cyl(g, '#519888', 11.8, 2.2, 2.7, 0.17, 0.04, 'z')
  return pack(g)
}
const keyboardInk = new T.MeshBasicMaterial({
  map: canvasTexture('legends', 1152, 432, c => {
    c.clearRect(0, 0, 1152, 432)
    const rows = [
      'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Del Scr Pause Ins End',
      '~ 1 2 3 4 5 6 7 8 9 0 - + Back . Home PgUp Del',
      'Tab Q W E R T Y U I O P [ ] | . 7 8 9',
      "Caps A S D F G H J K L ; ' ↵ . . 4 5 6",
      'Shift Z X C V B N M , · / ↥ Shift . . 1 2 3',
      'Ctrl Win Alt . . . . . . . Alt Fn Ctrl ← ↓ → 0 .',
    ]
    c.font = 'bold 18px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    rows.forEach((row, i) =>
      row.split(' ').forEach((key, j) => {
        if (key === '.' || !key) return
        c.fillStyle = i === 0 ? '#a3c7db' : '#d9dfe5'
        c.fillText(key, (1.75 + j * 1.905 + (j > 14 ? 0.16 : 0)) * 32, 42 + i * 68, 40)
      }),
    )
  }),
  transparent: true,
  alphaTest: 0.23,
  depthWrite: false,
})
export function keyboard(g) {
  patch(g, 0, 0, 43, 19)
  box(g, edgeb, 0, 0.78, 0, 36, 1.53, 13.5, 0.56)
  const cols = ['#cb6375', '#c8886a', '#d8b869', '#54bd98', '#63b5ef', '#9683de']
  for (let i = 0; i < 6; i++) {
    const w = 1.905,
      y = 2.12,
      z = (i - 2.5) * 2.12
    for (let j = 0; j < 18; j++) {
      let count = 1
      if (i === 5 && j === 3) count = 7
      if (i === 4 && j === 12) count = 3
      if ((i === 3 && j === 12) || (i === 1 && j === 13)) count = 2
      if ((i === 3 && j === 14) || (i === 2 && j === 14)) continue
      const x = (j - 8.5 + (count - 1) / 2) * w + (j > 14 ? 0.16 : 0)
      box(g, cols[Math.floor(j / 3)], x, y - 0.48, z, w * count - 0.095, 0.27, 1.87)
      box(
        g,
        j === 0 && i === 0 ? '#945761' : i === 0 || j === 0 || j > 14 ? '#353944' : '#242b36',
        x,
        y,
        z,
        w * count - 0.19,
        1.02,
        1.78,
        0.16,
        2,
      )
      j += count - 1
    }
  }
  panel(g, keyboardInk, 0, 2.647, 0, 36, 13.5, 'y')
  return pack(g)
}
export function mouse(g) {
  patch(g, 0, 0, 9, 15)
  ball(g, darker, 0, 1.53, 0, 3.19, 1.53, 5.68)
  ball(g, ivory, 0, 1.98, 0, 3.25, 1.82, 5.8)
  box(g, trim, 0, 3.48, -1.9, 0.065, 0.11, 2.54)
  cyl(g, black, 0, 3.48, -1.9, 0.49, 0.63, 'x', 22)
  return pack(g)
}
export function strip(g) {
  box(g, linen, 0, 1.6, 0, 35, 3.2, 5.8, 0.5, 2)
  for (let i = 0; i < 6; i++) {
    let x = -14 + i * 4.96
    box(g, trimGrey, x, 3.21, 0, 4.34, 0.19, 4.3, 0.06)
    for (let j = 0; j < 2; j++) box(g, ventilation, x - 0.72 + j * 1.44, 3.34, -0.7, 0.29, 0.08, 0.76)
    box(g, ventilation, x, 3.34, 0.91, 0.31, 0.08, 0.74)
  }
  box(g, '#337d77', 14.75, 3.2, 0, 2.9, 0.48, 3.66, 0.22)
  return pack(g)
}
export function hub(g) {
  box(g, darker, 0, 0.85, 0, 10, 1.7, 3.8, 0.4)
  for (let i = 0; i < 4; i++) box(g, '#172130', -3.44 + i * 2.31, 0.85, 1.91, 1.58, 0.64, 0.058)
  return pack(g)
}
export const devices = {
  pc: computer,
  screen: monitor,
  ps: console5,
  left: g => speaker(g, false),
  right: g => speaker(g, true),
  bar,
  keyboard,
  mouse,
  strip,
  hub,
}

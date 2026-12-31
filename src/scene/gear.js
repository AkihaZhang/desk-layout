import * as T from 'three'
import {
  PI,
  make,
  group,
  pack,
  box,
  cyl,
  roundel,
  ball,
  panel,
  part,
  surface,
  canvasTexture,
} from './parts.js'

const pearl = make('#e3e6e5', { roughness: 0.4 }),
  pearlShade = make('#d3d9da', { roughness: 0.44 }),
  ink = make('#1c2025', { roughness: 0.48 }),
  softInk = make('#2c333b', { roughness: 0.62 }),
  rubber = make('#242a31', { roughness: 0.82 }),
  buttonShade = make('#c7d1d4', { roughness: 0.3 }),
  seam = make('#6d747d', { roughness: 0.44 }),
  chrome = make('#bfc5c9', { roughness: 0.24, metalness: 0.58 }),
  gold = make('#d9b56e', { roughness: 0.33, metalness: 0.62 }),
  glow = make('#67e8f0', { emissive: 0x38cedb, emissiveIntensity: 1.5, roughness: 0.32 }),
  glowSoft = make('#75dce2', { emissive: 0x2da4ac, emissiveIntensity: 0.7, roughness: 0.4 }),
  signalGreen = make('#83e4a8', { emissive: 0x40b76e, emissiveIntensity: 0.8, roughness: 0.4 }),
  warm = make('#eee9dd', { roughness: 0.56 }),
  warmShade = make('#cfc8b9', { roughness: 0.48 }),
  warmMetal = make('#b6aa93', { roughness: 0.3, metalness: 0.48 }),
  oak = surface('oak-rack', '#cfb99e', 5),
  walnut = surface('walnut', '#674c40', 7),
  sheenA = make('#cbaddd', {
    roughness: 0.26,
    metalness: 0.55,
    transparent: true,
    opacity: 0.46,
  }),
  sheenB = make('#9ad6e4', {
    roughness: 0.24,
    metalness: 0.55,
    transparent: true,
    opacity: 0.38,
  }),
  lidGlass = make('#bcd5df', {
    roughness: 0.12,
    metalness: 0.12,
    transparent: true,
    opacity: 0.23,
  })

let cdScreen = null
function cdDisplay() {
  if (cdScreen) return cdScreen
  const map = canvasTexture('cd-player-display', 320, 96, (ctx, w, h) => {
    ctx.fillStyle = '#13191d'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#edb060'
    ctx.font = '600 20px ui-monospace, Consolas, monospace'
    ctx.textBaseline = 'top'
    ctx.fillText('CD', 19, 16)
    ctx.font = '700 46px ui-monospace, Consolas, monospace'
    ctx.fillText('03:42', 70, 27)
    ctx.fillStyle = '#78cdd1'
    ctx.beginPath()
    ctx.arc(43, 71, 4, 0, PI * 2)
    ctx.fill()
    ctx.fillStyle = '#59636b'
    for (let i = 0; i < 9; i++) ctx.fillRect(248 + i * 6, 70 - i * 3, 3, 18 + i * 3)
  })
  cdScreen = make(0xffffff, {
    map,
    roughness: 0.28,
    emissive: 0xffb85e,
    emissiveMap: map,
    emissiveIntensity: 0.34,
  })
  return cdScreen
}

function smoothOutline(nodes) {
  const curve = new T.CatmullRomCurve3(
    nodes.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
    'centripetal',
  )
  return curve.getPoints(nodes.length * 5).map(p => [p.x, p.z])
}
function extrudedShape(g, material, outline, { baseY, depth, bevel }) {
  const shape = new T.Shape()
  outline.forEach(([x, z], index) => (index ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
  shape.closePath()
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 5,
  })
  geometry.rotateX(-PI * 0.5)
  return part(g, geometry, material, 0, baseY + bevel, 0)
}

// DualSense laid face-up. A continuous flared grip outline replaces the generic
// rounded blocks, with the black saddle, white touchpad and light bar on top.
function controller(g) {
  const half = [
    [0, -4.88],
    [2.8, -4.88],
    [4.5, -4.8],
    [5.6, -4.58],
    [6.45, -4.1],
    [7.05, -3.25],
    [7.35, -2.0],
    [7.45, -0.5],
    [7.45, 0.8],
    [7.3, 2.0],
    [7.0, 3.15],
    [6.5, 4.15],
    [5.75, 4.72],
    [4.85, 4.88],
    [4.0, 4.72],
    [3.4, 4.25],
    [2.95, 3.4],
    [2.7, 2.45],
    [2.55, 1.75],
    [2.05, 1.42],
    [1.2, 1.35],
    [0, 1.35],
  ]
  const outline = smoothOutline([
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, z]) => [-x, z]),
  ])
  extrudedShape(
    g,
    ink,
    outline.map(([x, z]) => [x * 0.965, z * 0.965]),
    { baseY: 0.12, depth: 0.2, bevel: 0.3 },
  )
  extrudedShape(g, pearl, outline, { baseY: 0.2, depth: 3.62, bevel: 0.4 })

  // Rear shoulder buttons and triggers.
  for (const sign of [-1, 1]) {
    const bumper = box(g, pearl, sign * 4.78, 4.28, -4.56, 3.35, 1.08, 1.16, 0.42, 5)
    bumper.rotation.z = sign * -0.05
    const trigger = box(g, softInk, sign * 4.8, 3.46, -4.88, 2.65, 1.5, 0.7, 0.34, 4)
    trigger.rotation.x = -0.22
    // Dark inner grip rim seen on the DualSense underside.
    const inner = box(g, softInk, sign * 3.0, 4.24, 2.62, 0.78, 0.96, 2.55, 0.38, 4)
    inner.rotation.y = sign * 0.3
  }

  // Tapered black centre saddle between the grips.
  const saddleHalf = [
    [0, -1.02],
    [2.4, -1.02],
    [3.1, -0.82],
    [3.28, -0.2],
    [3.2, 0.4],
    [2.75, 0.9],
    [2.0, 1.2],
    [1.05, 1.36],
    [0, 1.4],
  ]
  extrudedShape(
    g,
    ink,
    smoothOutline([
      ...saddleHalf,
      ...saddleHalf
        .slice(1, -1)
        .reverse()
        .map(([x, z]) => [-x, z]),
    ]),
    { baseY: 4.4, depth: 0.42, bevel: 0.22 },
  )

  // White touchpad inside a raised black bezel, with cyan light-bar slits.
  box(g, ink, 0, 4.88, -2.55, 6.65, 0.72, 3.5, 0.6, 5)
  box(g, pearl, 0, 5.25, -2.55, 5.75, 0.28, 3.0, 0.45, 5)
  for (const sign of [-1, 1]) box(g, glow, sign * 3.12, 5.25, -2.62, 0.15, 0.12, 2.25, 0.06, 2)

  // Light-grey D-pad with a dark centre mark.
  const padX = -4.82,
    padZ = -2.05
  cyl(g, buttonShade, padX, 4.7, padZ, 1.82, 0.22, 'y', 40)
  for (const dx of [-0.59, 0.59]) box(g, pearlShade, padX + dx, 4.95, padZ, 1.02, 0.32, 0.54, 0.17, 4)
  for (const dz of [-0.59, 0.59]) box(g, pearlShade, padX, 4.95, padZ + dz, 0.54, 0.32, 1.02, 0.17, 4)
  cyl(g, buttonShade, padX, 5.115, padZ, 0.17, 0.03, 'y', 18)

  // Face buttons: pale discs with the four dark PlayStation symbols.
  const faceX = 4.82,
    faceZ = -2.05
  cyl(g, buttonShade, faceX, 4.7, faceZ, 1.82, 0.22, 'y', 40)
  for (const [kind, dx, dz] of [
    ['triangle', 0, -0.72],
    ['circle', 0.72, 0],
    ['cross', 0, 0.72],
    ['square', -0.72, 0],
  ]) {
    const x = faceX + dx,
      z = faceZ + dz
    cyl(g, pearlShade, x, 4.97, z, 0.45, 0.32, 'y', 30)
    if (kind === 'triangle') {
      const marker = part(g, new T.CylinderGeometry(0.27, 0.27, 0.035, 3), softInk, x, 5.155, z)
      marker.rotation.y = 0.5
    } else if (kind === 'circle') {
      roundel(g, softInk, x, 5.16, z, 0.19, 0.042, 'y')
    } else if (kind === 'square') {
      const marker = part(g, new T.CylinderGeometry(0.22, 0.22, 0.035, 4), softInk, x, 5.155, z)
      marker.rotation.y = PI * 0.25
    } else {
      for (const angle of [-PI * 0.25, PI * 0.25]) {
        const marker = box(g, softInk, x, 5.155, z, 0.5, 0.035, 0.105, 0.04, 2)
        marker.rotation.y = angle
      }
    }
  }

  // Analog sticks, touchpad speaker holes, PS mark, mute button.
  for (const x of [-2.2, 2.2]) {
    cyl(g, ink, x, 5.33, 0.55, 1.1, 0.4, 'y', 32)
    cyl(g, rubber, x, 5.56, 0.55, 0.55, 0.24, 'y', 24)
    ball(g, rubber, x, 5.74, 0.55, 0.9, 0.43, 0.9, 28)
    roundel(g, seam, x, 6.02, 0.55, 0.62, 0.065, 'y')
  }
  for (let i = -2; i <= 2; i++) {
    for (const z of [-0.62, -0.46]) cyl(g, seam, i * 0.16, 5.255, z, 0.046, 0.025, 'y', 8)
  }
  cyl(g, ink, 0, 5.26, 0.02, 0.33, 0.22, 'y', 26)
  box(g, pearlShade, 0, 5.39, 0.02, 0.085, 0.026, 0.33, 0.04, 2)
  box(g, pearlShade, 0, 5.39, 0.08, 0.22, 0.026, 0.09, 0.04, 2)
  box(g, softInk, 0, 5.265, 0.9, 0.58, 0.14, 0.25, 0.11, 2)

  // Create/Options near the top shoulders, USB-C, charging contacts and audio jack.
  for (const sign of [-1, 1]) {
    const create = box(g, softInk, sign * 5.9, 4.72, -3.48, 0.78, 0.22, 0.32, 0.14, 2)
    create.rotation.y = sign * 0.32
    box(g, pearlShade, sign * 5.86, 4.84, -3.48, 0.16, 0.03, 0.12, 0.05, 2)
  }
  box(g, ink, 0, 3.08, -4.9, 0.95, 0.4, 0.3, 0.15, 2)
  for (const x of [-0.68, 0.68]) box(g, gold, x, 0.86, 1.36, 0.38, 0.13, 0.11, 0.05, 2)
  cyl(g, ink, 0, 1.64, 1.34, 0.28, 0.24, 'z', 20)
  roundel(g, seam, 0, 1.64, 1.47, 0.28, 0.05, 'z')
}

// Compact DualSense charging station (CFI-ZDS1): white wings, two black
// cradles running front-to-back and a narrow footprint.
function chargeDock(g) {
  for (const x of [-1.48, 1.48])
    for (const z of [-5.55, 5.55]) cyl(g, ink, x, 0.16, z, 0.38, 0.32, 'y', 20)
  box(g, pearlShade, 0, 0.43, 0, 4.45, 0.64, 15.35, 0.36, 4)
  box(g, pearl, 0, 0.74, 0, 4.18, 0.22, 14.95, 0.2, 4)
  for (const sign of [-1, 1]) {
    const wing = box(g, pearl, sign * 1.86, 2.62, 0, 0.55, 4.15, 15.35, 0.26, 5)
    wing.rotation.z = sign * -0.19
    box(g, pearlShade, sign * 1.62, 0.96, 0, 0.5, 0.34, 14.55, 0.14, 3)
  }
  box(g, pearlShade, 0, 0.55, 7.63, 3.4, 0.48, 0.28, 0.14, 3)
  box(g, pearlShade, 0, 0.55, -7.63, 3.4, 0.48, 0.28, 0.14, 3)
  cyl(g, glow, 0, 0.69, 7.79, 0.11, 0.08, 'z', 16)

  for (const z of [-3.75, 3.75]) {
    box(g, ink, 0, 1.3, z, 2.85, 1.65, 2.7, 0.45, 4)
    box(g, ink, 0, 3.55, z - 0.82, 2.65, 4.5, 0.72, 0.34, 4)
    box(g, softInk, 0, 2.14, z + 0.45, 1.72, 0.48, 1.58, 0.29, 3)
    box(g, seam, 0, 2.78, z + 0.16, 1.2, 1.38, 0.55, 0.24, 3)
    box(g, gold, 0, 3.42, z + 0.36, 0.72, 0.17, 0.17, 0.075, 2)
    for (const sign of [-1, 1]) {
      const cheek = box(g, ink, sign * 0.97, 4.2, z + 0.12, 0.86, 3.55, 2.34, 0.35, 4)
      cheek.rotation.x = -0.16
      const lowRim = box(g, softInk, sign * 0.72, 2.35, z + 0.92, 0.54, 0.46, 0.52, 0.2, 3)
      lowRim.rotation.x = -0.16
    }
  }
}

// Compact top-loading desktop CD player with wooden cheeks, display and speaker.
function cdPlayer(g) {
  for (const x of [-8.4, 8.4]) for (const z of [-5.7, 5.7]) cyl(g, ink, x, 0.22, z, 0.72, 0.44, 'y', 24)
  box(g, warmShade, 0, 0.57, 0, 20.2, 0.3, 14.0, 0.15, 3)
  box(g, warm, 0, 3.58, 0, 20.0, 6.3, 14.4, 1.12, 5)
  for (const sign of [-1, 1]) box(g, walnut, sign * 10.25, 3.58, 0, 0.8, 5.95, 14.0, 0.25, 3)
  box(g, warmShade, 0, 3.55, 7.22, 19.05, 5.2, 0.2, 0.48, 3)

  // Front display, source knob, indicator and circular speaker grille.
  box(g, ink, -4.3, 4.35, 7.35, 6.95, 2.0, 0.12, 0.25, 3)
  panel(g, cdDisplay(), -4.3, 4.35, 7.418, 6.48, 1.6, 'z')
  cyl(g, warmMetal, 1.9, 2.12, 7.43, 0.78, 0.86, 'z', 36)
  cyl(g, warmShade, 1.9, 2.12, 7.89, 0.38, 0.07, 'z', 28)
  cyl(g, signalGreen, 3.3, 4.32, 7.34, 0.13, 0.08, 'z', 18)
  cyl(g, softInk, 6.85, 3.55, 7.34, 2.58, 0.12, 'z', 48)
  for (const [r, d] of [
    [2.44, 0.065],
    [1.74, 0.045],
    [1.05, 0.04],
  ])
    roundel(g, warmMetal, 6.85, 3.55, 7.42, r, d, 'z')
  cyl(g, warmMetal, 6.85, 3.55, 7.43, 0.38, 0.07, 'z', 24)

  // Recessed glass disc lid with a visible reflective CD.
  const discX = -3.25,
    discZ = -1.45
  cyl(g, ink, discX, 6.72, discZ, 5.62, 0.06, 'y', 64)
  cyl(g, chrome, discX, 6.77, discZ, 4.76, 0.07, 'y', 64)
  roundel(g, sheenA, discX, 6.83, discZ, 3.35, 0.085, 'y')
  roundel(g, sheenB, discX, 6.84, discZ, 2.45, 0.075, 'y')
  roundel(g, ink, discX, 6.84, discZ, 1.08, 0.11, 'y')
  cyl(g, chrome, discX, 6.82, discZ, 1.02, 0.08, 'y', 32)
  cyl(g, lidGlass, discX, 6.93, discZ, 6.05, 0.24, 'y', 64)
  roundel(g, warmMetal, discX, 6.94, discZ, 6.05, 0.11, 'y')
  roundel(g, warmShade, discX, 6.94, discZ, 4.93, 0.035, 'y')
  cyl(g, warmMetal, discX, 6.85, -7.04, 0.34, 3.5, 'x', 24)
  box(g, warmShade, discX, 6.95, -6.8, 3.0, 0.45, 0.55, 0.18, 2)

  // Top controls on the right of the lid.
  for (const [x, w] of [
    [4.0, 1.0],
    [5.65, 1.85],
    [7.35, 1.0],
    [8.7, 0.82],
  ]) {
    const m = x === 5.65 ? warmShade : warm
    box(g, m, x, 6.82, 4.95, w, 0.2, 1.0, 0.32, 3)
  }
}

// Fixed five-hole wall strip. Back of the housing sits on the local wall plane.
function wallStrip(g) {
  box(g, seam, 0, 3.2, -2.42, 31.25, 5.35, 0.28, 0.25, 3)
  box(g, warm, 0, 3.2, -0.15, 30.6, 5.7, 4.1, 0.55, 3)
  box(g, pearl, 0, 3.2, 1.97, 30.25, 5.32, 0.38, 0.38, 3)
  for (const sign of [-1, 1]) {
    box(g, warmShade, sign * 15.22, 3.2, -0.3, 0.42, 5.15, 3.55, 0.2, 3)
    cyl(g, chrome, sign * 14.68, 3.2, 2.18, 0.21, 0.08, 'z', 20)
  }

  // Four five-hole socket modules, with a master rocker at the right end.
  for (const x of [-10.1, -3.37, 3.37, 10.1]) {
    box(g, pearl, x, 3.2, 2.21, 5.55, 3.95, 0.24, 0.55, 4)
    for (const dx of [-0.68, 0.68]) box(g, ink, x + dx, 4.26, 2.34, 0.26, 0.72, 0.1, 0.12, 2)
    box(g, ink, x, 3.37, 2.34, 0.27, 0.72, 0.1, 0.12, 2)
    for (const sign of [-1, 1]) {
      const slot = box(g, ink, x + sign * 0.84, 2.45, 2.34, 0.26, 1.1, 0.1, 0.12, 2)
      slot.rotation.z = sign * 0.56
    }
  }
  box(g, warm, 13.83, 3.18, 2.25, 1.82, 3.15, 0.38, 0.28, 3)
  box(g, ink, 13.83, 3.55, 2.46, 1.25, 0.4, 0.12, 0.12, 2)
  cyl(g, glow, 13.83, 5.22, 2.23, 0.17, 0.12, 'z', 20)
  roundel(g, seam, 13.83, 5.22, 2.2, 0.35, 0.07, 'z')
}

// Two-tier desktop storage rack with pull-out bins, books, a keepsake box and a plant.
function deskRack(g) {
  for (const x of [-13.56, 13.56])
    for (const z of [-7.0, 7.0]) cyl(g, softInk, x, 0.22, z, 0.48, 0.44, 'y', 20)
  for (const x of [-14.15, 14.15])
    for (const z of [-7.15, 7.15]) box(g, seam, x, 11.1, z, 0.78, 21.4, 0.78, 0.24, 3)
  for (const sign of [-1, 1])
    for (const y of [1.35, 10.85, 21.35]) box(g, seam, sign * 14.35, y, 0, 0.42, 0.48, 13.9, 0.15, 2)
  box(g, oak, 0, 1.35, 0, 27.8, 0.9, 14.4, 0.24, 3)
  box(g, oak, 0, 10.85, 0, 27.8, 0.72, 14.4, 0.2, 3)
  box(g, oak, 0, 21.35, 0, 28.4, 0.9, 14.7, 0.24, 3)
  for (const z of [-7.1, 7.1]) box(g, seam, 0, 21.9, z, 28.0, 0.18, 0.55, 0.1, 2)
  for (const x of [-13.95, 13.95]) box(g, seam, x, 21.9, 0, 0.55, 0.18, 13.8, 0.1, 2)

  // Fabric bins on the lower shelf.
  const linen = make('#e8e1d4', { roughness: 0.9 }),
    linenTrim = make('#d3c9b9', { roughness: 0.82 }),
    handle = make('#756c61', { roughness: 0.6 })
  for (const x of [-7.15, 7.15]) {
    box(g, linen, x, 5.43, 0.22, 11.75, 7.0, 11.75, 0.95, 4)
    box(g, linenTrim, x, 8.82, 0.22, 11.95, 0.24, 11.95, 0.22, 3)
    box(g, handle, x, 6.42, 6.1, 3.15, 0.55, 0.14, 0.26, 3)
  }

  // Upright books on the middle shelf.
  const hues = ['#76604e', '#b77958', '#4d6771', '#d0c3ab', '#728371', '#9b5b61']
  const widths = [0.95, 1.18, 0.82, 1.08, 0.92],
    heights = [5.7, 6.45, 5.15, 6.6, 5.95]
  let x = -12.25
  for (let i = 0; i < widths.length; i++) {
    box(
      g,
      hues[i],
      x + widths[i] / 2,
      11.21 + heights[i] / 2,
      0.15,
      widths[i],
      heights[i],
      8.25,
      0.08,
      2,
    )
    box(
      g,
      warmShade,
      x + widths[i] / 2,
      11.21 + heights[i] * 0.72,
      4.285,
      widths[i] * 0.66,
      0.48,
      0.08,
      0.04,
      1,
    )
    x += widths[i] + 0.2
  }
  // Small lidded keepsake box.
  box(g, pearlShade, -2.8, 13.25, 0.25, 5.55, 4.08, 9.2, 0.38, 3)
  box(g, warmShade, -2.8, 15.3, 0.25, 5.7, 0.42, 9.35, 0.2, 3)
  box(g, seam, -2.8, 13.5, 4.86, 1.5, 0.44, 0.12, 0.18, 2)
  // Potted plant on the right.
  cyl(g, warm, 9.9, 12.48, 1.2, 1.55, 2.42, 'y', 32, 1.18)
  roundel(g, pearlShade, 9.9, 13.66, 1.2, 1.6, 0.11, 'y')
  cyl(g, make('#4a382d', { roughness: 0.92 }), 9.9, 13.7, 1.2, 1.32, 0.12, 'y', 24)
  const greens = [make('#436957', { roughness: 0.62 }), make('#66876c', { roughness: 0.6 })]
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * PI * 2 + 0.3,
      reach = 1.1 + (i % 3) * 0.3,
      leaf = ball(
        g,
        greens[i % 2],
        9.9 + Math.cos(angle) * reach,
        14.7 + (i % 4) * 0.5,
        1.2 + Math.sin(angle) * reach,
        0.62,
        0.18,
        1.15,
        16,
      )
    leaf.rotation.y = -angle + PI * 0.5
    leaf.rotation.z = 0.35 - (i % 3) * 0.25
  }
}

// Three-in-one desktop charging station: phone stand, earbuds case and watch puck.
function chargeStation(g) {
  const shell = make('#2d343b', { roughness: 0.4, metalness: 0.28 }),
    pad = make('#1d2329', { roughness: 0.86 }),
    phoneGlass = make('#152029', { roughness: 0.2, metalness: 0.42 }),
    stone = make('#ededeb', { roughness: 0.42 })
  for (const x of [-9.4, 9.4]) for (const z of [-5.2, 5.2]) cyl(g, ink, x, 0.08, z, 0.4, 0.16, 'y', 20)
  box(g, shell, 0, 0.98, 0, 20.8, 1.6, 12.2, 0.74, 5)
  box(g, pad, 0, 1.84, 0.2, 20.0, 0.18, 11.4, 0.26, 3)
  // Front-facing USB-C and USB-A charging ports.
  for (const x of [3.05, 4.35]) box(g, ink, x, 1.05, 6.12, 0.76, 0.27, 0.12, 0.12, 2)
  box(g, ink, 6.15, 1.05, 6.12, 1.3, 0.44, 0.12, 0.1, 1)
  box(g, chrome, 5.67, 1.05, 6.08, 0.32, 0.16, 0.14, 0.05, 2)
  cyl(g, glow, -6.8, 1.05, 6.12, 0.14, 0.1, 'z', 18)

  // Tilted phone panel with a cyan charging coil.
  const stand = group(g, '无线充电面板', 0, 4.73, -1.25)
  stand.rotation.x = -0.18
  box(stand, phoneGlass, 0, 0, 0, 6.5, 6.8, 0.65, 0.72, 5)
  roundel(stand, glowSoft, 0, 0.05, 0.33, 1.5, 0.065, 'z')
  roundel(stand, glowSoft, 0, 0.05, 0.33, 1.05, 0.04, 'z')
  cyl(stand, glow, 0, -1.15, 0.34, 0.1, 0.04, 'z', 16)
  box(stand, ink, -2.02, 2.33, -0.37, 1.75, 1.75, 0.16, 0.42, 3)
  for (const [dx, dy] of [
    [-0.45, 0.45],
    [0.42, 0.45],
    [-0.45, -0.42],
  ])
    cyl(stand, shell, -2.02 + dx, 2.33 + dy, -0.47, 0.3, 0.11, 'z', 20)
  pack(stand)
  box(g, shell, 0, 2.18, -2.52, 4.45, 0.9, 2.3, 0.35, 3)
  box(g, shell, 0, 4.25, -2.75, 2.55, 4.75, 1.15, 0.42, 3)

  // Wireless earbuds case on the left.
  box(g, pad, -7.2, 2.0, 0.85, 5.75, 0.16, 4.7, 0.26, 3)
  box(g, stone, -7.2, 3.4, 0.85, 4.65, 2.86, 3.36, 0.92, 5)
  box(g, shell, -7.2, 3.4, 2.54, 4.34, 0.1, 0.06, 0.03, 1)
  cyl(g, signalGreen, -7.2, 3.72, 2.58, 0.11, 0.05, 'z', 18)

  // Watch charging puck on a short stalk at the right rear.
  box(g, shell, 7.15, 2.0, -4.35, 2.55, 0.38, 2.25, 0.25, 3)
  cyl(g, shell, 7.15, 3.95, -4.35, 0.52, 3.75, 'y', 28, 0.65)
  cyl(g, chrome, 7.15, 4.25, -4.35, 0.24, 4.15, 'y', 24)
  box(g, shell, 7.15, 6.0, -3.95, 1.55, 1.0, 1.35, 0.38, 3)
  cyl(g, stone, 7.15, 6.0, -3.25, 1.9, 0.82, 'z', 48)
  roundel(g, glowSoft, 7.15, 6.0, -2.81, 1.18, 0.065, 'z')
  roundel(g, chrome, 7.15, 6.0, -2.81, 0.56, 0.05, 'z')
}

const builders = { controller, chargeDock, cdPlayer, wallStrip, deskRack, chargeStation }

export function digitalAccessory(g, kind) {
  const build = builders[kind]
  if (!build) return false
  build(g)
  return true
}

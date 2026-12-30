import * as T from 'three'
import { group, make, part, box, panel, cyl, roundel, pack, canvasTexture, PI } from './parts.js'

// Housing in cm. X goes to the right seen from the front. Z is positive at the status light.
const resin = make('#f7f8f7', { roughness: 0.49 }),
  base = '#d9dee0',
  dark = '#293137',
  slate = '#506070'
const led = make('#73deff', { emissive: 0x2dbafc, emissiveIntensity: 0.67 })
const topSkin = make('#ffffff', {
  roughness: 0.56,
  map: canvasTexture('ax-vent', 1210, 616, (c, w, h) => {
    c.fillStyle = '#f7f8f7'
    c.fillRect(0, 0, w, h)
    // Dots on the sloped cover are a mipmapped print to avoid subpixel moire.
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 55; i++) {
        if (i >= 49 && i <= 53 && j >= 22 && j <= 24) continue
        const x = 11 + 22 * i,
          y = 12 + j * 23.7
        c.beginPath()
        c.arc(x, y, 4.05, 0, 2 * PI)
        c.fillStyle = '#ffffff'
        c.fill()
        c.beginPath()
        c.arc(x, y - 0.75, 3.6, 0, 2 * PI)
        c.fillStyle = j < 4 ? '#7d8489' : j < 12 ? '#9ca2a3' : '#babfc0'
        c.fill()
        c.beginPath()
        c.arc(x, y - 1.23, 2.53, 0, 2 * PI)
        c.fillStyle = j < 12 ? '#51585e' : '#989fa3'
        c.fill()
      }
    c.textAlign = 'center'
    c.fillStyle = '#979fa1'
    c.font = 'bold 16px Arial'
    c.fillText('NFC', 1133, 564)
    c.strokeStyle = '#afb4b5'
    c.lineWidth = 2
    for (const a of [-1, 1])
      for (const r of [21, 27]) {
        c.beginPath()
        c.arc(1133 + a * 16, 558, r, a === 1 ? -0.55 : PI - 0.55, a === 1 ? 0.55 : PI + 0.55)
        c.stroke()
      }
  }),
})
const ink = make('#ffffff', {
  map: canvasTexture('ax-ports', 1024, 48, (c, w, h) => {
    c.fillStyle = '#e9eced'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#65727a'
    c.font = 'bold 19px Arial'
    for (let [x, t] of [
      [-6.4, 'RESET'],
      [-4, 'DC'],
      [0, 'WAN / LAN'],
      [4, 'MESH'],
    ])
      c.fillText(t, w * (0.5 + x / 16), 31)
    for (let x of [344, 566]) c.fillRect(x, 23, 114, 2)
  }),
})
function hull(g, m, edges, w, bevel) {
  const profile = new T.Shape()
  for (let i = 0; i < edges.length; i++) profile[i ? 'lineTo' : 'moveTo'](-edges[i][0], edges[i][1])
  profile.closePath()
  const geo = new T.ExtrudeGeometry(profile, {
    depth: w - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  })
  geo.translate(0, 0, -w / 2 + bevel).rotateY(PI / 2)
  part(g, geo, m)
}
const shell = 'axBody',
  ports = 'axPorts'
export function ax3000t(g) {
  g.userData.tip = 'ap'
  const sub = (name, key) => {
    const q = group(g, name)
    q.userData.layer = key
    return q
  }
  const body = sub('AX3000T · 楔形机身', shell)
  for (let x of [-9, 9])
    for (let z of [-5.9, 6.6]) box(body, '#a7adaf', x, 0.135, z, 1.2, 0.27, 0.7, 0.09)
  hull(
    body,
    base,
    [
      [-6.72, 0.34],
      [6.75, 0.34],
      [8.03, 0.91],
      [7.42, 1.83],
      [-3, 4.29],
      [-6.72, 3.5],
    ],
    22.14,
    0.105,
  )
  hull(
    body,
    '#e9eced',
    [
      [-6.8, 0.35],
      [-5.25, 0.35],
      [-2.07, 4.85],
      [-6.8, 3.91],
    ],
    22.46,
    0.11,
  )
  hull(
    body,
    resin,
    [
      [-3.05, 4.975],
      [8.48, 2.82],
      [8.48, 1.3],
      [5.12, 1.42],
      [-3.05, 3.32],
    ],
    22.5,
    0.12,
  )
  const skin = panel(body, topSkin, 0, 4.034, 2.71, 22.25, 11.61, 'y')
  skin.rotation.x += Math.atan2(2.155, 11.53)
  box(body, '#c3cace', 0, 2.08, 8.585, 1.84, 0.163, 0.03, 0.014)
  box(body, led, 0, 2.08, 8.601, 1.68, 0.106, 0.016, 0.007)
  for (let s of [-1, 1])
    for (let j = 0; j < 20; j++) {
      const h = 1.53 - j * 0.062
      box(body, '#aeb5b6', s * 11.077, 1.29 - 0.026 * j, -3.9 + 0.5 * j, 0.037, h, 0.12)
    }
  pack(body)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 6.46,
      q = sub('扁平天线 ' + (j + 1), 'axA' + (j + 1))
    box(q, '#e2e6e7', x, 3.42, -7.46, 2.1, 1.42, 2.28, 0.19, 2)
    cyl(q, '#c1c9cc', x, 3.98, -7.83, 0.61, 1.94, 'x', 16)
    box(q, resin, x, 12.48, -7.83, 2.04, 16.8, 1.36, 0.19, 2)
    box(q, '#dbe0e2', x, 4.19, -7.83, 2.045, 0.055, 1.365, 0.025)
    pack(q)
  }
  const q = sub('电源 · 四个自适应网口 · Mesh', ports)
  body.add(q)
  q.userData.tip = 'axPorts'
  panel(q, ink, 0, 0.75, -6.932, 16, 0.61, '-z')
  cyl(q, dark, 6.4, 1.74, -6.942, 0.123, 0.055, 'z', 18)
  cyl(q, '#c4cbce', 4, 1.71, -6.965, 0.64, 0.11, 'z', 32)
  cyl(q, '#8d9497', 4, 1.71, -7.021, 0.32, 0.05, 'z', 26)
  cyl(q, '#121c20', 4, 1.71, -7.051, 0.236, 0.042, 'z', 24)
  cyl(q, '#d7bc85', 4, 1.71, -7.083, 0.062, 0.044, 'z', 12)
  box(q, '#737a7d', 0, 1.77, -6.942, 5.52, 1.14, 0.104, 0.048)
  for (let x of [2.04, 0.68, -0.68, -2.04]) {
    box(q, dark, x, 1.82, -7.01, 1.22, 0.81, 0.093, 0.035)
    box(q, '#141a22', x, 1.39, -7.014, 0.63, 0.22, 0.09)
    for (let i = 0; i < 8; i++)
      box(q, '#bc9756', x + (i - 3.5) * 0.126, 2.104, -7.064, 0.055, 0.183, 0.022)
  }
  cyl(q, '#b1b9bc', -4, 1.76, -6.95, 0.46, 0.11, 'z')
  cyl(q, '#f1f2f0', -4, 1.76, -7.041, 0.36, 0.13, 'z')
  roundel(q, slate, -4, 1.76, -7.116, 0.196, 0.024)
  box(q, slate, -4, 1.76, -7.13, 0.045, 0.39, 0.027)
  pack(q)
}

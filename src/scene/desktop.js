// A lightweight vector treatment of the Windows 10 Light desktop.
// Generated locally so the public page needs no remote image and works offline.
export function drawDesktop(ctx, w, h) {
  ctx.save()
  ctx.scale(w / 500, h / 281)
  const bg = ctx.createRadialGradient(77, 202, 18, 74, 201, 449)
  for (const [t, c] of [
    [0, '#02b7fa'],
    [0.3, '#01a7f6'],
    [0.54, '#038fee'],
    [0.78, '#0554c7'],
    [1, '#0a38b1'],
  ])
    bg.addColorStop(t, c)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 500, 281)
  const polygon = (pts, fill) => {
    ctx.beginPath()
    pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  const beam = (pts, a, b, c = '#44ceff') => {
    const g = ctx.createLinearGradient(0, 0, 402, 0)
    g.addColorStop(0, c + a)
    g.addColorStop(1, c + b)
    polygon(pts, g)
  }
  const halo = (x, y, rad, rgb, intensity) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    for (const [at, k] of [
      [0, 1],
      [0.28, 0.45],
      [1, 0],
    ])
      g.addColorStop(at, 'rgba(' + rgb + ',' + intensity * k + ')')
    ctx.fillStyle = g
    ctx.fillRect(x - rad, y - rad, 2 * rad, 2 * rad)
  }
  ctx.globalCompositeOperation = 'screen'
  halo(393, 133, 130, '0,77,235', 0.64)
  halo(396, 100, 49, '8,147,254', 0.67)
  halo(317, 172, 70, '5,123,255', 0.43)
  beam(
    [
      [0, -16],
      [401, 95],
      [401, 138],
      [0, 83],
    ],
    '00',
    '27',
    '#009aff',
  )
  beam(
    [
      [0, 215],
      [401, 161],
      [401, 185],
      [95, 281],
      [0, 281],
    ],
    '03',
    '33',
    '#068abc',
  )
  beam(
    [
      [0, 212],
      [401, 160],
      [401, 162],
      [0, 217],
    ],
    '00',
    '24',
  )
  beam(
    [
      [0, -18],
      [401, 95],
      [401, 96],
      [0, -17],
    ],
    '06',
    '24',
  )
  ctx.globalCompositeOperation = 'source-over'
  for (const [l, r] of [
    [311, 349.5],
    [351.4, 401.1],
  ]) {
    for (const upper of [true, false]) {
      const t = x => (upper ? 107.6 - (x - 311) * 0.143 : 141.65)
      const b = x => (upper ? 139.3 : 173.9 + (x - 311) * 0.144)
      const poly = [
        [l, t(l)],
        [r, t(r)],
        [r, b(r)],
        [l, b(l)],
      ]
      const g = ctx.createLinearGradient(l, t(l), l + 4, b(l))
      g.addColorStop(0, upper ? '#46d9ffa8' : '#22a4f5bd')
      g.addColorStop(0.56, upper ? '#2fbafaac' : '#32b6feac')
      g.addColorStop(1, '#37caff75')
      polygon(poly, g)
      ctx.strokeStyle = 'rgba(116,231,255,.34)'
      ctx.lineWidth = 0.65
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = 'screen'
  beam(
    [
      [0, 214],
      [401, 160],
      [401, 162],
      [0, 216],
    ],
    '00',
    '1c',
  )
  for (const [x, y] of [
    [401, 95],
    [311, 174],
    [401, 186],
  ]) {
    halo(x, y, 22, '0,157,255', 0.4)
    halo(x, y, 6, '17,206,245', 0.54)
  }
  ctx.restore()
}

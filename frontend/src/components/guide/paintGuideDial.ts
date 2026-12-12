// The dial stays independent of the logo, including while a custom image loads.
export function paintGuideDial(canvas: HTMLCanvasElement, slug: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const side = (navigator.hardwareConcurrency || 8) <= 4 ? 640 : 1160
  canvas.width = canvas.height = side
  ctx.scale(side / 560, side / 560)
  ctx.translate(280, 280)
  const turn = 2 * Math.PI

  // The same entry keeps the same sky when revisited.
  let seed = 1337
  for (const ch of slug) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  const stroke = (color: string | CanvasGradient, lineWidth: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }

  const glow = (x: number, y: number, rx: number, ry: number, color: string) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    fill.addColorStop(0, color)
    fill.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = fill
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  const star = (x: number, y: number, radius: number, aspect = 0.67) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(aspect * radius, radius)
    ctx.fillStyle = '#fff2cc'
    ctx.beginPath()
    ctx.moveTo(0, -1)
    ctx.quadraticCurveTo(0.078, -0.078, 1, 0)
    ctx.quadraticCurveTo(0.078, 0.078, 0, 1)
    ctx.quadraticCurveTo(-0.078, 0.078, -1, 0)
    ctx.quadraticCurveTo(-0.078, -0.078, 0, -1)
    ctx.fill()
    ctx.restore()
  }

  glow(0, 0, 267, 266, '#25528e66')
  glow(82, 112, 94, 100, '#478fd4a0')
  const disk = ctx.createRadialGradient(21, 5, 16, 0, 0, 151)
  disk.addColorStop(0, '#182e50')
  disk.addColorStop(0.83, '#0e2340')
  disk.addColorStop(0.984, '#15335b')
  disk.addColorStop(1, '#33557f')
  ctx.fillStyle = disk
  ctx.beginPath()
  ctx.arc(0, 0, 151, 0, turn)
  ctx.fill()
  ctx.save()
  ctx.rotate(-0.42)
  glow(-96, -97, 82, 34, '#9cbaf634')
  glow(12, 140, 87, 40, '#5faefe78')
  ctx.restore()

  for (let i = 0; i < 435; i++) {
    const a = turn * random()
    const r = 61 + 205 * random() ** 0.71
    ctx.globalAlpha = (0.18 + 0.72 * random()) * Math.min(1, (271 - r) / 49) * (r < 132 ? 0.52 : 1)
    ctx.fillStyle = random() < 0.33 ? '#ffe1a7' : '#ceebff'
    ctx.beginPath()
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 0.23 + random() ** 4 * 0.98, 0, turn)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const gold = ctx.createLinearGradient(-145, -186, 133, 202)
  gold.addColorStop(0, '#a5c3ec34')
  gold.addColorStop(0.21, '#ffedbadf')
  gold.addColorStop(0.41, '#dfbf7c55')
  gold.addColorStop(0.64, '#b9cde457')
  gold.addColorStop(0.84, '#ffdc99cc')
  gold.addColorStop(1, '#a5c3ec33')

  const rings = [
    [151, '#9bd4ff9d', 0.9],
    [162, gold, 1],
    [186, gold, 1.2],
    [190, '#d5dffa32', 0.67],
  ] as const
  for (const [radius, color, width] of rings) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, turn)
    stroke(color, width)
  }
  ctx.beginPath()
  ctx.arc(0, 0, 151, 0.58, 1.09)
  stroke('#fff6d0', 1.4)
  for (let i = 0; i < 120; i++) {
    if (i % 30 === 0) continue
    const angle = (turn * i) / 120
    const major = i % 10 === 0
    const inner = major ? 165 : i % 5 === 0 ? 170 : 175
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
    ctx.lineTo(Math.cos(angle) * 180, Math.sin(angle) * 180)
    stroke(major ? '#f4d295c4' : '#c7d9ef60', major ? 1.25 : 0.7)
  }

  // Clip the tilted orbit at its intersections with the 151-unit disk.
  for (const [rx, ry] of [[250, 55], [262, 59]] as const) {
    const arc = Math.acos(Math.sqrt((151 ** 2 - ry ** 2) / (rx ** 2 - ry ** 2)))
    for (const a of [0, Math.PI]) {
      ctx.beginPath()
      ctx.ellipse(0, 0, rx, ry, -0.47, a - arc, a + arc)
      stroke(rx === 250 ? gold : '#b9d6f344', rx === 250 ? 1.15 : 0.7)
    }
  }
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 2)
    ctx.translate(0, -187)
    ctx.beginPath()
    ctx.moveTo(0, -50)
    ctx.lineTo(0, -25)
    stroke('#e3cfa270', 0.8)
    star(0, -50, 3)
    ctx.beginPath()
    ctx.moveTo(0, -23)
    ctx.lineTo(12, 0)
    ctx.lineTo(0, 23)
    ctx.lineTo(-12, 0)
    ctx.closePath()
    stroke('#f7d296b0', 0.8)
    star(0, 0, i % 2 ? 14 : 19, 0.42)
    ctx.restore()
  }
  const accents = [
    [-177, -140, 6], [96, -186, 4], [-94, 199, 6], [191, 91, 4],
    [-124, 70, 4], [77, 129, 13], [223, -115, 6],
  ] as const
  for (const [x, y, radius] of accents) {
    glow(x, y, radius * 3, radius * 3, '#ffc7754f')
    star(x, y, radius)
  }
}

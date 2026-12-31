import { clamp, mix, random } from './space.ts'

export type Point = { x: number; y: number; t: number }
export type Stroke = Point[]
export function signature(): Stroke {
  const points: Stroke = []
  const arc = (a: number, b: number, c: number, d: number, t: number) => {
    const u = 1 - t
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
  }
  for (let i = 0; i <= 156; i++) {
    const t = i / 156,
      f = t <= 0.5 ? t * 2 : t * 2 - 1
    const x = t <= 0.5 ? arc(0.154, 0.198, 0.425, 0.482, f) : arc(0.482, 0.545, 0.844, 0.816, f)
    const y = t <= 0.5 ? arc(0.866, 0.687, 0.688, 0.5, f) : arc(0.5, 0.292, 0.374, 0.113, f)
    points.push({ x, y, t: t * 2.94 })
  }
  return points
}
export function pointAt(points: Stroke, time: number): Point {
  let i = 0,
    last = points.length - 1
  while (last - i > 1) {
    const mid = (i + last) >>> 1
    if (points[mid].t <= time) i = mid
    else last = mid
  }
  const a = points[i],
    b = points[i + 1]
  if (!b || time <= a.t) return a
  if (time >= b.t) return b
  const u = clamp((time - a.t) / (b.t - a.t))
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), t: time }
}
export function inPage(x: number, y: number) {
  return x > 0.018 && x < 0.982 && y > 0.024 && y < 0.976 && x + y > 0.353
}
export function duration(points: Stroke) {
  return points[points.length - 1].t
}

// Use regular arc-length samples to retain deliberate slowdowns in
// replay without making the width depend on pointer event frequency.
export function paintMark(context: CanvasRenderingContext2D, stroke: Stroke, time: number, width = 1) {
  const W = context.canvas.width
  context.clearRect(0, 0, W, W)
  if (!stroke.length || time < 0) return
  const points = [stroke[0]]
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1],
      b = stroke[i].t <= time ? stroke[i] : pointAt(stroke, time)
    const count = Math.min(120, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 170))
    for (let j = 1; j <= count; j++)
      points.push({ x: mix(a.x, b.x, j / count), y: mix(a.y, b.y, j / count), t: mix(a.t, b.t, j / count) })
    if (stroke[i].t > time) break
  }
  const shape = points.map((p, j) => {
    const a = points[Math.max(j - 2, 0)],
      b = points[Math.min(j + 2, points.length - 1)]
    const d = Math.max(0.000001, Math.hypot(b.x - a.x, b.y - a.y)),
      u = clamp(p.t / Math.max(0.01, duration(stroke)))
    const w = (0.12 + 0.94 * Math.sin(Math.PI * u) ** 0.64) / d
    return { x: p.x, y: p.y, nx: w * (a.y - b.y), ny: w * (b.x - a.x) }
  })
  const rand = random(731)
  context.save()
  context.scale(W, W)
  context.lineCap = 'round'
  if (points.length < 2) {
    context.beginPath()
    context.fillStyle = '#fcb858'
    context.arc(points[0].x, points[0].y, 0.012, 0, Math.PI * 2)
    context.fill()
  }
  for (let k = -29; k <= 29; k++) {
    const offset = k * 0.00148 * width
    const shade = 0.48 + 0.43 * rand() + rand() * 0.13
    context.strokeStyle =
      'rgb(' + Math.floor(259 * shade) + ',' + Math.floor(178 * shade) + ',' + Math.floor(37 * shade) + ')'
    context.lineWidth = (0.0019 + rand() * 0.001) * Math.max(0.54, width)
    context.globalAlpha = Math.abs(k) > 24 ? 0.62 : 0.94
    context.beginPath()
    for (let j = 0; j < points.length; j++) {
      const p = shape[j]
      const shift = offset + 0.00087 * Math.sin(j * 0.338 + k * 7.23)
      const x = p.x + shift * p.nx,
        y = p.y + shift * p.ny
      if (j === 0 || (Math.abs(k) > 23 && rand() < 0.04)) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.stroke()
  }
  context.restore()
}

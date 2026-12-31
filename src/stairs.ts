import * as T from 'three'
import { at, mod, mix, offset, midpoint, random, ease, clamp } from './space.ts'
import { Carve, type Paint, tint, PLASTER, brass } from './carve.ts'

// This model lives in a sheared basis. Each level is parallel to a
// horizon at -268 on the plate. Every flight climbs in local height.
// The final landing is nearer than the first on exactly the same rays.
export const flights = [
  [121, 406, 30, -10, 23, 14],
  [407, 328, 29, -10, 19, 12],
  [600, 475, 31, -13, 24, 14],
  [307, 582, 39, -16, 30, 18],
]
export const STEP = 3.94,
  N = 12,
  EDGE = 15,
  COUNT = 4 * EDGE,
  HORIZON = -268
const start = 854
function corner(i: number, a: number, b: number) {
  const [x, y, w, h, u, o] = flights[mod(i, 4)]
  return [x + w * a + u * b, y + h * a + o * b]
}
function approach(i: number, t: number, w: number) {
  const motion = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ][mod(i, 4)]
  return corner(i, motion[0] * t - motion[1] * w, motion[1] * t + motion[0] * w)
}
export function level(i: number, t: number) {
  return i * N + N * t
}
export function stairRay(x: number, y: number, h: number, delta = 0) {
  const d = (start - STEP * h) / (y - HORIZON)
  return offset(at(x, y, d), 0, delta)
}
export function tread(i: number, t: number, w: number, delta = 0) {
  const [x, y] = approach(i, 1, w),
    [X, Y] = approach(i + 1, w, 1)
  return stairRay(mix(x, X, t), mix(y, Y, t), level(i, t), delta)
}
export const returnJoin = (end: boolean, w: number) => {
  const [x, y] = approach(0, 1, w)
  return stairRay(x, y, end ? 4 * N : 0)
}
export function route(s: number, lane = 0) {
  const pos = mod(s, COUNT),
    i = Math.floor(pos / EDGE),
    t = pos - i * EDGE
  const u = clamp(t / N),
    flat = t >= N
  if (!flat) {
    const h = (Math.floor(t) + ease(t % 1, 0.18, 0.82) - t) * STEP
    return tread(i, u, lane, h)
  }
  const k = i + 1,
    [x, y] = approach(k, lane, 1),
    [X, Y] = approach(k, 1, lane)
  const [cx, cy] = approach(k, lane, lane)
  const r = (t - N) / (EDGE - N)
  return stairRay(mix(mix(x, cx, r), mix(cx, X, r), r), mix(mix(y, cy, r), mix(cy, Y, r), r), level(k, 0))
}

export function staircase(parent: T.Object3D, material: T.Material) {
  const c = new Carve(material),
    rand = random(87)
  const top: Paint = [0xf1ddc2, PLASTER],
    stone: Paint = 0xb1a494
  const riser: Paint = [0x908276, PLASTER]
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < N; j++) {
      const near = (w: number) => tread(i, j / N, w, STEP * 0.5)
      const far = (w: number) => tread(i, (j + 1) / N, w, -STEP * 0.5)
      const a = near(-1),
        b = far(-1),
        d = near(1),
        f = far(1)
      const h = 50 + (a.z / 1360 + 1) * 11
      const color = tint(top, 0.93 + rand() * 0.126)
      c.block(a, b, f, d, h, color, stone)
      // Proud limestone tread over a dark joint.
      c.block(
        offset(a, 0, 0.25),
        offset(b, 0, 0.25),
        offset(f, 0, 0.25),
        offset(d, 0, 0.25),
        1.45,
        color,
        riser,
      )
      c.quad(a, d, offset(d, 0, -STEP), offset(a, 0, -STEP), riser)
      c.rod(offset(a, 0, 0.49), offset(d, 0, 0.49), 0.81, 0.82, [0x645948, PLASTER])
      c.rod(offset(midpoint(a, b, 0.106), 0, 0.54), offset(midpoint(d, f, 0.106), 0, 0.54), 0.86, 0.77, [
        0xffeed9,
        PLASTER,
      ])
      for (let l = 0; l < 4; l++) {
        const x = rand() * 0.9
        c.rod(
          offset(midpoint(a, d, x), 0, 0.49),
          offset(midpoint(a, d, x + rand() * 0.085), 0, 0.49),
          0.42,
          0.43,
          [0x876f53, PLASTER],
        )
      }
      // Longitudinal stringers cover the seams below the steps.
      for (const w of [-1, 1]) {
        const p = near(w * 1.002),
          q = far(w * 1.002)
        c.quad(
          offset(p, 0, -4),
          offset(q, 0, -4),
          offset(q, 0, -h - 4),
          offset(p, 0, -h - 4),
          tint(stone, 0.94 + rand() * 0.11),
        )
      }
    }
    const ii = i + 1
    const point = (a: number, b: number) => {
      const [x, y] = corner(ii, a, b)
      return stairRay(x, y, N * ii)
    }
    const A = point(-1, -1),
      B = point(1, -1),
      C = point(1, 1),
      D = point(-1, 1)
    c.block(A, B, C, D, 54, top, stone)
    const u = point(-0.99, -0.99),
      w = point(0.99, -0.99),
      n = point(0.99, 0.99),
      r = point(-0.99, 0.99)
    // Tapered piers fading into the haze below the loop.
    if (ii !== 4)
      c.block(
        offset(u, 0, -51),
        offset(w, 0, -51),
        offset(n, 0, -51),
        offset(r, 0, -51),
        700,
        0x5a5350,
        ii === 3 ? 0x78716a : 0x4d4845,
      )
    if (ii === 3) {
      const path = [
        [0.03, 1],
        [0.13, 0.73],
        [0.05, 0.46],
        [0.32, 0.15],
        [0.23, 0.11],
        [0.08, -0.33],
        [0.1, -0.45],
      ]
      const pts = path.map(([a, b]) => offset(point(a, b), 0, 1))
      c.pipe(pts, (t) => 1.96 - 1.6 * t, [0x32291e, PLASTER], 18, 5)
      c.pipe(
        [pts[3], offset(point(0.53, 0.23), 0, 1), offset(point(0.63, 0.17), 0, 1)],
        0.63,
        0x66503a,
        5,
        4,
      )
      c.quad(
        point(-0.19, 1),
        point(0.19, 1),
        offset(point(0.03, 1), 0, -12, 1),
        offset(point(-0.19, 1), 0, -2, 1),
        0x42352f,
      )
      c.cyl(offset(point(-0.55, 0.51), 0, 0.19), offset(point(-0.55, 0.51), 0, 1.3), 5, brass, 10)
    }
  }
  return c.build(parent)
}

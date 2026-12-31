import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { v, group, TAU, clamp } from '../space.ts'
import { Carve, e, type Paint } from '../carve.ts'
import { type Atelier, marble, gold, brass, bronze, BONE } from './material.ts'
import { mirrorCentre } from './voyage.ts'
export { mirrorCentre }
export const ballRadius = 158

type Node = [x: number, y: number, z: number, r: number]
const fingers: Node[][] = [
  [
    [-30, -158, 8, 22],
    [-45, -131, 18, 19],
    [-62, -111, 25, 14],
    [-76, -91, 31, 12],
    [-83, -73, 37, 12.9],
    [-83, -59, 41.4, 11.25],
  ],
  [
    [-31, -123, -19, 15],
    [-44, -101, -47, 13.4],
    [-53, -74, -69, 11.5],
    [-52, -49, -86, 10],
    [-46, -37, -94, 9.7],
  ],
  [
    [-6, -114, -25, 14],
    [10, -98, -54, 12.9],
    [30, -71, -83, 12.6],
    [41, -44, -92, 11.8],
    [45, -23, -97, 10.6],
  ],
  [
    [22, -111, -19, 15],
    [51, -96, -38, 12.1],
    [76, -78, -36, 11.9],
    [94, -54, -24, 10.4],
    [103, -33, -9, 9.73],
    [104, -23, -2, 9.1],
  ],
  [
    [44, -119, -4, 13],
    [54, -93, 22, 10.6],
    [60, -80, 43, 10.5],
    [59, -65, 60, 9.3],
    [53, -55, 76, 8.68],
  ],
]
// Union bones and fleshy pads before extracting a single watertight skin.
// The negative of the sphere cuts each fingertip to the exact contact radius.
function skin(kit: Atelier) {
  const n = 106,
    size = 252,
    centre = v(0, -113, 0)
  const iso = new MarchingCubes(n, kit.material, false, false, 105000)
  iso.isolation = 0
  const d = size / n,
    field = iso.field
  field.fill(-100)
  function bone(a: Node, b: Node, k: number) {
    const [x, y, z, r] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z,
      dr = b[3] - r
    const den = 1 / Math.max(0.001, dx * dx + dy * dy + dz * dz)
    const border = Math.max(r, b[3]) + k + 6
    const mn = (i: number) =>
      Math.max(0, Math.floor((Math.min(a[i], b[i]) - border - centre.getComponent(i)) / d + n * 0.5))
    const mx = (i: number) =>
      Math.min(n - 1, Math.ceil((Math.max(a[i], b[i]) + border - centre.getComponent(i)) / d + n * 0.5))
    const x0 = mn(0),
      y0 = mn(1),
      z0 = mn(2),
      x1 = mx(0),
      y1 = mx(1),
      z1 = mx(2)
    for (let h = z0; h <= z1; h++)
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const index = i + j * n + h * n * n
          const X = (i - n * 0.5) * d - x,
            Y = (j - n * 0.5) * d - y + centre.y,
            Z = (h - n * 0.5) * d - z
          const t = clamp((X * dx + Y * dy + Z * dz) * den)
          const u = X - t * dx,
            w = Y - t * dy,
            o = Z - t * dz
          const value = r + t * dr - Math.sqrt(u * u + w * w + o * o)
          const old = field[index]
          const blend = Math.max(0, k - Math.abs(value - old)) / k
          field[index] = Math.max(old, value) + k * 0.25 * blend * blend
        }
  }
  bone([-7, -205, 0, 28], [-5, -173, 0, 31], 12)
  for (let k = 0; k < 4; k++) {
    const a = ((k - 1.5) * 2) / 3
    bone([-3 + 19 * a, -176, 0, 18], [5 + 38 * a, -127, 4 * a - 4, 17 - 1.2 * Math.abs(a)], 9)
    bone([5 + 38 * a, -127, 4 * a - 4, 17 - 1.2 * Math.abs(a)], fingers[k + 1][0], 7)
  }
  bone([-22, -169, 10, 16], [-37, -138, 12, 22], 10)
  bone([18, -168, 6, 13], [36, -134, 8, 14], 8)
  for (const points of fingers) {
    points.slice(1).forEach((p, i) => bone(points[i], p, i === 0 ? 4.6 : 1.54))
  }
  for (let h = 0; h < n; h++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i - n / 2) * d,
          y = (j - n / 2) * d + centre.y,
          z = (h - n / 2) * d
        const idx = i + n * j + h * n * n
        field[idx] = Math.min(field[idx], Math.sqrt(x * x + y * y + z * z) - 99.4)
      }
  iso.update()
  const geometry = new T.BufferGeometry()
  const a = iso.count
  geometry.setAttribute('position', new T.BufferAttribute(iso.positionArray.slice(0, a * 3), 3))
  geometry.setAttribute('normal', new T.BufferAttribute(iso.normalArray.slice(0, a * 3), 3))
  const cols = new Float32Array(a * 4)
  for (let i = 0; i < a; i++) {
    cols[i * 4] = 0.895
    cols[i * 4 + 1] = 0.84
    cols[i * 4 + 2] = 0.742
    cols[i * 4 + 3] = BONE
  }
  geometry.setAttribute('pigment', new T.BufferAttribute(cols, 4))
  geometry.scale(size / 2, size / 2, size / 2)
  geometry.translate(0, centre.y, 0)
  iso.geometry.dispose()
  return new T.Mesh(geometry, kit.material)
}

export function palm(arch: T.Scene, kit: Atelier) {
  const holder = group(arch, mirrorCentre, ballRadius / 100)
  const c = new Carve(kit.material)
  const flesh = skin(kit)
  holder.add(flesh)
  const keratin: Paint = [0xead6b8, BONE]
  c.oval(v(-87.7, -64, 50), 7.8, 12.13, 2.61, keratin, e(0.29, -0.48, -0.16), 24)
  c.oval(v(55.68, -59.39, 82.37), 6.27, 9.4, 2.26, keratin, e(0.69, 0.41, -0.19), 21)
  const vein: Paint = [0xc5a77c, BONE]
  for (const [i, y] of [-80, -83, -102, -106].entries()) {
    const a = i < 2 ? -78 : -66,
      z = i < 2 ? 44 : 39
    c.pipe([v(a + 8, y + 2, z - 3), v(a + 1, y, z + 1), v(a - 7, y - 3, z - 2)], 0.44, vein, 7, 5)
  }
  const cyan: Paint = [0xaff6ff, 8]
  c.cyl(v(-8, -241, 0), v(-6, -187, 0), 35, marble, 42, 28)
  // A brass and porcelain astrolabe surrounds the wrist.
  const p = (h: number) => v(-7, h, 0)
  for (const [y, h, r, m] of [
    [-250, 43, 38, bronze],
    [-247, 35, 39, brass],
    [-246, 5, 42, gold],
    [-218, 5, 42, bronze],
    [-214, 6, 40, gold],
    [-210, 2, 41, cyan],
    [-207, 9, 37, marble],
    [-199, 3, 39, gold],
    [-191, 1.8, 36, brass],
    [-182, 3, 36, gold],
  ] as const) {
    c.cyl(p(y), p(y + h), r, m, 60)
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64,
      h = i % 4 === 0 ? 19 : 9
    c.box(
      v(-7 + 39 * Math.sin(a), -239 + h * 0.5, 39 * Math.cos(a)),
      0.85,
      h,
      1.68,
      i % 4 === 0 ? cyan : bronze,
      e(0, a),
    )
  }
  for (let i = 0; i < 5; i++) {
    const y = -248 - i * 26
    c.cyl(p(y - 25), p(y - 1), 40 + i * 2, marble, 48, 38 + i * 2)
    c.cyl(p(y - 2), p(y + 1), 40 + i * 2, bronze, 48)
    c.cyl(p(y + 1), p(y + 2), 40 + i * 2, cyan, 48)
  }
  c.build(holder).name = 'Stargazer’s wrist'
  return holder
}

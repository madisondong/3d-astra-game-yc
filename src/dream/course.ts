import * as T from 'three'
import { mix, v, type V, clamp, mod, ease } from '../space.ts'

// Construction drawing in the oblique section of the water table.
// x and y live on the front glass. z measures depth along a sightline.
// Each station loses 4.8 units of head in the mill's gravity frame.
export const millPlane = 355,
  depthScale = 0.79
export const route = [
  [-489, 163],
  [-282, 209],
  [-421, 254],
  [-241, 304],
  [-383, 351],
  [-505, 346],
]
export const falls = v(-505, 346, millPlane)
export const millPoint = v(-374, 249, 300)
export const camber = (i: number) => 163 - 4.8 * i
export function race(i: number, s: number, side = 0, up = 0) {
  const [ax, ay] = route[i],
    [bx, by] = route[i + 1]
  const dirs: number[][] = [
    [-17, 9],
    [-35, 0.2],
    [-36, -0.3],
    [-38, -0.1],
    [-3, -9.5],
    [20, -3.4],
  ]
  const [dx, dy] = dirs[i],
    [ex, ey] = dirs[i + 1]
  const x = mix(ax, bx, s) + mix(dx, ex, s) * side
  const y = mix(ay, by, s) + mix(dy, ey, s) * side
  const z = millPlane + (camber(i + s) - y) * depthScale
  return v(x, y + up, z)
}
export const hydraulic = (p: V) => p.y + (p.z - millPlane) / depthScale
// Orthographic shear mounts the channel on the active eye's vanishing
// line. At the lip the two physical edges have distinct depths but one
// projection. Nothing is teleported or moved back up a visible run.
export function vanishing(eye: V) {
  const dz = Math.max(610, eye.z - falls.z)
  const x = clamp((eye.x - falls.x) / dz, -0.48, 0.62),
    y = clamp((eye.y - falls.y) / dz, -0.25, 0.47)
  return new T.Matrix4().set(1, 0, x, -x * millPlane, 0, 1, y, -y * millPlane, 0, 0, 1, 0, 0, 0, 0, 1)
}
export function drop(t: number, s = 0) {
  const x = -505 + s * 21 + 16 * t * t * t
  const y = 346 - 183 * t * t
  return v(x, y, millPlane + 47 * t - 47 * t ** 8)
}
export function waterLine(u: number, col = 0) {
  if (u <= 1) return drop(u, col)
  const f = Math.min(u - 1, 4.999999)
  return race(Math.floor(f), f % 1, col)
}
export const millPeriod = 9.6
export function dropAt(time: number) {
  const u = mod(time, millPeriod)
  if (u < 0.85)
    return { point: drop(u / 0.85).add(v(0, 0, 4 * ease(u, 0, 0.09) * ease(u, 0.85, 0.76))), falling: true }
  const f = Math.min(4.9999999, (u - 0.85) / 1.75)
  return { point: race(Math.floor(f), f % 1, 0, 6 * ease(f, 0, 0.13) * ease(f, 5, 4.86)), falling: false }
}

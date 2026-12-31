import * as T from 'three'

export const W = 1672,
  H = 941,
  F = 1360,
  TAU = Math.PI * 2,
  PERIOD = 80
export type V = T.Vector3
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const X = v(1, 0, 0),
  Y = v(0, 1, 0),
  Z = v(0, 0, 1)
export const at = (x: number, y: number, d = 1) => v((x - W / 2) * d, (H / 2 - y) * d, -F * d)
export const offset = (p: V, x = 0, y = 0, z = 0) => v(x, y, z).add(p)
export const midpoint = (a: V, b: V, t = 0.5) => a.clone().lerp(b, t)
export const mix = (a: number, b: number, x: number) => a + (b - a) * x
export const clamp = (t: number, l = 0, h = 1) => Math.max(l, Math.min(h, t))
export const frac = (t: number) => t - Math.floor(t)
export function mod(t: number, n: number) {
  // Avoid an extra roundoff from adding a whole cycle to positive remainders.
  const r = t % n
  return r === 0 ? 0 : r < 0 ? r + n : r
}
export const unit = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const smooth = (f: number) => f * f * (3 - 2 * f)
export const ease = (t: number, a = 0, b = 1) => smooth(unit(t, a, b))
export const gate = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) * (1 - ease(t, c, d))
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function group(parent: T.Object3D, p = v(), s = 1) {
  const g = new T.Group()
  g.position.copy(p)
  g.scale.setScalar(s)
  parent.add(g)
  return g
}

// Express a station on the perspective drawing as a physical location.
// Coordinates at different depths can share the same sightline.
export function framing(
  camera: T.PerspectiveCamera,
  width: number,
  height: number,
  x = W / 2,
  y = H / 2,
  zoom = 1,
  roll = 0,
  move = v(),
) {
  const aspect = width / height
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(H / (2 * F)))
  camera.aspect = aspect
  camera.zoom = zoom
  camera.position.copy(move)
  camera.rotation.set(0, 0, roll)
  camera.updateProjectionMatrix()
  // An off-axis lens lets us follow a detail without detaching perspective joins.
  const a = x - W / 2,
    b = H / 2 - y
  const c = Math.cos(roll),
    s = Math.sin(roll)
  camera.projectionMatrix.elements[8] = (2 * (a * c + b * s) * zoom) / (H * aspect)
  camera.projectionMatrix.elements[9] = (2 * (b * c - a * s) * zoom) / H
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld(true)
}

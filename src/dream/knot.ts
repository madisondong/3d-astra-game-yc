import { Matrix4, Quaternion } from 'three'
import { TAU, v, type V, mod, mix, Z } from '../space.ts'

// A space curve with a real overpass at the projected crossing. One rail
// becomes the other after a single lap. Positions repeat, frames reverse.
export const ribbonOrigin = v(-563, 762, 36)
export const width = 48
export function weave(t: number) {
  const p = v(120 * Math.sin(2 * t), 252 * Math.sin(t), 130 * Math.cos(t))
  const direction = v(240 * Math.cos(2 * t), 252 * Math.cos(t), -130 * Math.sin(t)).normalize()
  const across = v().crossVectors(direction, Z).normalize()
  const tilt = 0.5 * t + 0.69 * Math.cos(t) - 0.29 * Math.sin(2 * t)
  across.applyAxisAngle(direction, tilt)
  const normal = v().crossVectors(direction, across).normalize()
  return { p, direction, across, normal }
}
const scale = 1024
const distance = new Float64Array(scale + 1)
for (let j = 1; j <= scale; j++)
  distance[j] = distance[j - 1] + weave((j * TAU) / scale).p.distanceTo(weave(((j - 1) * TAU) / scale).p)
export const length = distance[scale]
export function track(d: number) {
  const s = mod(d, length)
  let low = 0,
    high = scale
  while (high - low > 1) {
    const m = (low + high) >> 1
    if (distance[m] < s) low = m
    else high = m
  }
  return (
    (Math.floor(d / length) +
      mix(low, high, (s - distance[low]) / (distance[high] - distance[low])) / scale) *
    TAU
  )
}
export const walkFrame = (s: number) => weave(track(s))
export function railPosition(s: number, offset = 0, lift = 0): V {
  const { p, across, normal } = walkFrame(s)
  return p.addScaledVector(across, offset).addScaledVector(normal, lift)
}
export function basis(s: number) {
  const { direction, normal, across } = walkFrame(s)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, normal, direction))
}
export const bars = 74
export const speed = length / 32
export const travel = (time: number, index = 0) => time * speed + length * (0.073 + (2 * index) / 9)

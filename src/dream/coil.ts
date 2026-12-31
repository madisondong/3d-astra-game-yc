import { v, ease, mix, TAU, Y, type V } from '../space.ts'
import { anatomy, section } from './anatomy.ts'

// A continuous strip. One face winds clockwise as the other unwinds.
// m counts turns, u goes across the strip and d goes under its skin.
// Heights and widths are eased into the cheek and dome independently.
const skull = [
  [542, 88, 109, 198],
  [566, 138, 153, 171],
  [620, 165, 180, 145],
  [693, 191, 206, 132],
  [797, 212, 224, 115],
  [870, 216, 231, 107],
  [946, 207, 221, 105],
  [988, 190, 206, 104],
  [1012, 173, 168, 102],
  [1044, 145, 136, 102],
  [1078, 102, 89, 104],
  [1093, 67, 69, 108],
  [1109, 26, 26, 108],
  [1114, 2, 2, 108],
]
export const foot = -3.048,
  summit = 3.22
export const twinsTarget = v(0, 590, 0),
  mnemosyne = v(0, 497, 198)
export const turn = (s: number) => -s * (s < 0 ? 0.655 : 0.782)
export const origin = (s: number) => v(s * 298, 611, 0)
export function orientHead(p: V, s: number) {
  return p
    .multiply(v(s < 0 ? 0.992 : 0.944, s < 0 ? 0.98 : 1.032, s < 0 ? 1.02 : 0.973))
    .applyAxisAngle(Y, turn(s))
    .add(origin(s))
}

export function spiralPoint(s: number, m: number, u: number, d = 0) {
  const a = TAU * s * m,
    b = Math.cos(a),
    l = Math.sin(a)
  const dome = ease(m, 1.45, 3.19),
    jaw = 1 - ease(m, -3, -1)
  const edge = ease(b, 0.16, 0.72)
  const tilt = (1 - b) * (8 + 21 * jaw - 8 * dome) + l * (15 * (1 - edge) + s * 3)
  const h = 822 + 82 * m + tilt + u * mix(22, 30.1, edge) * (1 - 0.25 * ease(m, 2.88, 3.26))
  const shape = section(skull, h),
    fore = section(skull, h, 2),
    pos = section(skull, h, 3)
  const x = shape * l
  const blend = ease(b, 0.18, 0.596) * (1 - ease(h, 962, 1009))
  const relief = blend > 0 ? anatomy(h, x) : 0
  const f = mix(pos + b * fore, relief, blend)
  return orientHead(v(x - l * d, h - 821, f - 131 - b * d), s)
}
// A curved seam continues both edges and their first derivatives below the
// chins. The half twist is concentrated at the waist, clear of either face.
export function bridge(t: number, u: number, d = 0) {
  const joint = (s: number) => spiralPoint(s, foot, u, d)
  const p = joint(-1),
    q = joint(1)
  const tangent = (s: number) =>
    joint(s)
      .sub(spiralPoint(s, foot + 0.0005, u, d))
      .multiplyScalar(120)
  const mid = v(0, 248 + u * 22, 96 - d + u * 28)
  const k = t <= 0.5 ? t * 2 : 2 - t * 2,
    s = t <= 0.5 ? -1 : 1
  const a = t <= 0.5 ? p : q
  const b = a.clone().add(tangent(s))
  const c = mid.clone().add(v(s * 66, s * 14, -s * 45))
  return a
    .multiplyScalar((1 - k) ** 3)
    .addScaledVector(b, 3 * k * (1 - k) ** 2)
    .addScaledVector(c, 3 * k * k * (1 - k))
    .addScaledVector(mid, k ** 3)
}

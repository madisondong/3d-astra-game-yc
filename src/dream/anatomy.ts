import { clamp, ease, mix, v } from '../space.ts'

// Monotone cubic interpolation for measured contours. Derivatives vanish
// where the curve turns, particularly around the alar rim and cupid's bow.
export function section(keys: number[][], y: number, col = 1) {
  let i = 0
  while (i < keys.length - 2 && y > keys[i + 1][0]) i++
  const a = keys[i],
    b = keys[i + 1],
    w = b[0] - a[0],
    t = clamp((y - a[0]) / w)
  const slope = (i: number) => (keys[i + 1][col] - keys[i][col]) / (keys[i + 1][0] - keys[i][0])
  function tangent(i: number) {
    if (i === 0) return slope(i)
    if (i === keys.length - 1) return slope(i - 1)
    const l = slope(i - 1),
      r = slope(i)
    return l * r > 0 ? (2 * l * r) / (l + r) : 0
  }
  return (
    mix(a[col], b[col], t * t * (3 - 2 * t)) + w * t * (1 - t) * ((1 - t) * tangent(i) - t * tangent(i + 1))
  )
}
const gauss = (u: number, w: number) => Math.exp((-u * u) / (w * w))
export const plane = [
  // Height, facial plane, nasal relief, nasal width, curvature, visible hemiface.
  [520, 167, 0, 1, 0.003, 54],
  [524, 194, 0, 1, 0.003, 72],
  [536, 218, 0, 1, 0.0032, 98],
  [547, 245, 0, 1, 0.003, 122],
  [550, 285, 0, 1, 0.0038, 134],
  [554, 317, 0, 1, 0.0045, 141],
  [562, 336, 0, 1, 0.004, 151],
  [574, 347, 0, 1, 0.0039, 160],
  [589, 350, 0, 1, 0.0032, 164],
  [605, 347, 0, 1, 0.00287, 163],
  [619, 340, 0, 1, 0.0027, 158],
  [627, 338, 0, 1, 0.00264, 150],
  [643, 343, 0, 1, 0.00265, 141],
  [658, 346, 0, 1, 0.00271, 140],
  [675, 349, 0, 1, 0.00278, 142],
  [695, 347, 0, 1, 0.00258, 146],
  [704, 346, 0, 1, 0.00234, 148],
  [709, 346, 11, 12, 0.0022, 152],
  [717, 345, 29, 20, 0.00214, 158],
  [722, 344, 46, 21, 0.002, 161],
  [728, 342, 57, 22, 0.00192, 159],
  [737, 339, 64, 24, 0.00184, 155],
  [746, 337, 62, 25, 0.0018, 147],
  [765, 335, 48, 25, 0.00184, 147],
  [797, 328, 32, 23, 0.0018, 151],
  [826, 324, 17, 24, 0.00195, 158],
  [842, 326, 11, 22, 0.00189, 156],
  [858, 336, 8, 20, 0.00198, 150],
  [879, 343, 4, 20, 0.00216, 144],
  [897, 344, 0, 20, 0.00227, 140],
  [917, 339, 0, 20, 0.0024, 127],
  [947, 330, 0, 20, 0.00252, 109],
  [968, 317, 0, 20, 0.0026, 92],
  [988, 297, 0, 20, 0.00273, 73],
  [1002, 279, 0, 20, 0.0027, 60],
  [1010, 257, 0, 20, 0.0028, 45],
]
const angle = 0.36
function local(f: number, y: number, s: number) {
  return v(Math.cos(angle) * f - Math.sin(angle) * s, y, Math.sin(angle) * f + Math.cos(angle) * s - 141)
}
export function anatomy(h: number, q: number) {
  const s = Math.abs(q)
  const side =
    section(
      [
        [520, 142],
        [544, 183],
        [568, 228],
        [604, 260],
        [645, 276],
        [697, 286],
        [740, 294],
        [777, 300],
        [806, 291],
        [830, 284],
        [867, 295],
        [886, 302],
        [932, 293],
        [980, 249],
        [1010, 203],
      ],
      h,
    ) -
    (s - 133) * 0.635
  let f =
    section(plane, h) +
    section(plane, h, 2) * gauss(s, section(plane, h, 3)) -
    section(plane, h, 4) * s * s -
    29 * gauss(s - 83, 54) * gauss(h - 837, 33) +
    15 * gauss(s - 78, 69) * gauss(h - 876 - (s - 80) * 0.026, 23) +
    12 * gauss(s - 105, 58) * gauss(h - 777, 35) -
    8 * gauss(s - 121, 50) * gauss(h - 693, 44) +
    12 * gauss(s - 76, 40) * gauss(h - 821, 22) +
    2.4 * gauss(s - 13, 7) * gauss(h - 696, 17) +
    2.3 * gauss(s, 49) * gauss(h - 657, 32) -
    6.4 * gauss(s - 58, 13) * gauss(h - 660, 9) +
    8 * gauss(s, 38) * gauss(h - 588, 27) -
    9 * gauss(s - 153, 39) * gauss(h - 913, 60)
  // Keep the zygomatic cut planar where the cheek becomes the gate.
  f -= ease(h, 953, 1010) * gauss(s - 92, 75) * 13
  return mix(f, side, ease(s, 38, 147) * 0.93)
}
export const facePoint = (s: number, y: number, offset = 0) => local(anatomy(y, s) + offset, y, s)

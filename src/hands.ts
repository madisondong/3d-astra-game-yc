import * as T from 'three'
import { v, group, offset, type V, mix } from './space.ts'
import { Carve, type Paint, tint, e, SKIN, brass, ebony } from './carve.ts'
import { skin, coat, tailor } from './figures.ts'

const nail: Paint = [0xd69469, SKIN]
const crease = tint(skin, 0.69)
function finger(c: Carve, ps: V[], r: number, mat: Paint) {
  c.pipe(ps, (t) => r * (1 - 0.18 * t + 0.045 * Math.sin(5.2 * Math.PI * t)), mat, 15, 10)
  c.oval(ps[0], r, r, r, mat, undefined, 10)
  const tip = ps[ps.length - 1]
  c.oval(tip, r * 0.84, r * 0.84, r * 0.84, mat, undefined, 12)
}
const pivot = v(-6.75, -2.66, 0.02)
function pinch(c: Carve, writing = false) {
  c.oval(v(-6.67, -2.62), 1.83, 1.56, 1.63, skin, e(0, 0, 0.26), 18)
  c.oval(v(-4.17, -1.94, -0.31), 3.64, 2.18, 1.414, skin, e(-0.13, 0.09, 0.46), 23)
  c.oval(v(-4.17, -1.39, 0.44), 2.62, 1.68, 1.04, tint(skin, 1.04), e(0.04, -0.1, 0.52), 19)
  for (let k = 0; k < 4; k++) {
    const y = 0.46 - k * 0.945
    const xx = k === 0 ? 2.83 : k === 1 ? 3.42 : k === 2 ? 2.7 : 1.92
    const knuckle = v(-2.61 - k * 0.27, y - 0.65, -0.74)
    const base = writing ? v(-1.03 - k * 0.52, y + 0.35, -1.57) : v(-0.87 - k * 0.36, y - 0.28, -1)
    const middle = writing ? v(0.66 - k * 0.69, y + 0.34, -1.03) : v(0.96 - k * 0.51, y - 0.16, -1.19)
    const tip = writing ? v(0.62 - k * 0.78, y - 0.4, 0.072 - 0.23 * k) : v(xx, y - 0.04 - 0.45 * k, -0.811)
    finger(c, [knuckle, base, middle, tip], 0.62 - k * 0.031, tint(skin, 1.01 - 0.052 * k))
    c.oval(offset(tip, -0.33, 0.04, -0.471), 0.56, 0.349, 0.102, nail, e(0, -0.19, -0.21), 9)
  }
  const thumb = [
    v(-4.41, -1.34, 0.66),
    v(-2.57, -0.23, 0.94),
    v(-1.52, 0.29, 1.1),
    v(-0.51, 0.47, 1.19),
    v(1.05, 0.318, 0.913),
  ]
  finger(c, thumb, 0.931, tint(skin, 1.063))
  c.oval(v(-2.65, -0.46, 1.11), 1.86, 1.11, 0.65, skin, e(-0.42, -0.08, 0.54), 16)
  c.oval(v(0.63, 0.38, 1.634), 0.768, 0.54, 0.13, nail, e(0.06, 0.239, -0.073), 14)
  c.pipe([v(-0.46, 0.86, 1.84), v(-0.7, 0.47, 2.01), v(-0.61, 0.14, 1.93)], 0.047, crease, 8, 4)
  c.pipe([v(-0.99, 0.94, 1.68), v(-1.06, 0.42, 1.95), v(-0.9, 0.15, 1.93)], 0.036, crease, 8, 4)
  c.pipe([v(-4.17, -1.18, 1.53), v(-3.49, -1.15, 1.846), v(-2.36, -1.21, 1.22)], 0.042, crease, 7, 4)
  c.pipe([v(-5.35, -0.34, 0.74), v(-4.02, 0.21, 0.902), v(-2.77, 0.054, 1.26)], 0.034, crease, 7, 4)
}

export function grip(parent: T.Group, material: T.Material, unit: number, side = 1, articulate = false) {
  const root = group(parent, v(), unit)
  const c = new Carve(material)
  pinch(c)
  const model = c.build(root)
  model.scale.x = side
  // Interpolate only between two fully modelled hand poses. The four
  // fingertips curl around the shaft until the printer changes grip.
  let curl = (_value: number) => {}
  if (articulate) {
    pinch(c, true)
    const bent = c.build().geometry
    const pairs = ['position', 'normal'].map((name) => {
      const a = model.geometry.getAttribute(name)
      return { a, lo: a.array.slice(), hi: bent.getAttribute(name).array }
    })
    let prior = 0
    curl = (value) => {
      if (value === prior) return
      prior = value
      for (const { a, lo, hi } of pairs) {
        for (let i = 0; i < lo.length; i++) a.array[i] = mix(lo[i], hi[i], value)
        a.needsUpdate = true
      }
    }
  }
  function place(pt: V, orient: T.Quaternion, angle = 0) {
    root.position.copy(pt)
    root.quaternion.copy(orient)
    root.rotateZ(angle)
    return v(pivot.x * side, pivot.y, pivot.z)
      .multiplyScalar(unit)
      .applyQuaternion(root.quaternion)
      .add(pt)
  }
  return { root, place, curl }
}

export function looseHand(parent: T.Group, material: T.Material, unit: number) {
  const c = new Carve(material)
  c.oval(v(0, -1.41), 2.19, 3.24, 1.3, skin, e(0.15, 0.1, 0.07), 18)
  for (let i = 0; i < 4; i++) {
    const x = 1.53 - i * 1.04
    const n = i === 0 ? 3.72 : i === 1 ? 4.03 : i === 2 ? 3.68 : 2.94
    finger(
      c,
      [v(x, -3, -0.03), v(x, -4.36, -0.13), v(x - 0.1, -4.9, -0.58), v(x - 0.21, -3 - n * 0.76, -1.29)],
      0.6 - 0.021 * i,
      skin,
    )
  }
  finger(
    c,
    [v(1.4, -0.62, 0), v(2.6, -1.89, -0.43), v(2.53, -3.38, -0.92), v(2.16, -4.02, -1.46)],
    0.73,
    skin,
  )
  const m = c.build(parent)
  m.scale.setScalar(unit)
  return m
}

export function stylus(parent: T.Group, material: T.Material) {
  const c = new Carve(material)
  c.cyl(v(), v(0, 12), 0.25, coat, 12, 2)
  c.cyl(v(0, 12), v(0, 23), 2.3, brass, 12, 2.66)
  c.cyl(v(0, 23), v(0, 152), 2.94, ebony, 16, 3.9)
  c.cyl(v(0, 152), v(0, 158), 3.9, brass, 16, 2.19)
  c.oval(v(0, 159), 2.52, 1.81, 2.52, brass)
  return c.build(parent)
}

// Seen from behind the printer. The four fingers fold behind the sheet,
// the thumb rests on its face and the wrist flows down to the rolled cuff.
export function holdingRight(parent: T.Group, material: T.Material, unit: number) {
  const root = group(parent, v(), unit)
  const c = new Carve(material)
  tailor(
    c,
    [
      [-6.98, 0.63, 0.82, -2.69, 0.88],
      [-6.64, 1.51, 1.31, -2.42, 0.9],
      [-6.28, 1.74, 1.49, -2.26, 0.98],
      [-5.66, 1.69, 1.41, -1.93, 1.12],
      [-4.84, 1.96, 1.38, -1.31, 1.13],
      [-4.03, 2.25, 1.35, -0.93, 1.17],
      [-3.45, 2.34, 1.3, -0.71, 1.16],
      [-2.83, 2.23, 1.26, -0.52, 1.27],
      [-2.09, 2.01, 1.16, -0.42, 1.18],
      [-1.55, 1.68, 0.83, -0.36, 0.99],
      [-1.09, 0.91, 0.49, -0.28, 0.81],
      [-0.88, 0.16, 0.2, -0.46, 0.78],
    ],
    skin,
    32,
    0.017,
  )
  for (let i = 0; i < 4; i++) {
    const a = -1.12 * i
    const x = 1.73 - 0.034 * i * i
    const base = v(0.17 + 0.107 * i, a - 1.84, 1.46 - 0.15 * i)
    const mid = v(x - 0.24, a - 0.93, 1.44 - 0.14 * i)
    const knuckle = v(x, a - 0.14, 0.55)
    const joint = v(x - 0.57, a + 0.27, -0.54)
    const tip = v(-0.87 - i * 0.26, a + 0.36, -1.12)
    const color = tint(skin, 1.01 - 0.028 * i)
    finger(c, [base, mid, knuckle, joint, tip], 0.719 - 0.025 * i, color)
    c.pipe(
      [
        v(x - 0.56, a - 0.67, 1.93 - 0.1 * i),
        v(x - 0.15, a - 0.66, 1.86 - 0.1 * i),
        v(x + 0.29, a - 0.59, 1.52 - 0.09 * i),
      ],
      0.027,
      crease,
      9,
      5,
    )
  }
  c.oval(v(-1.61, -3.05, 1.77), 1.46, 2.27, 1.08, skin, e(0.17, 0.07, -0.45), 24)
  const thumb = [
    v(-2.26, -3.91, 1.84),
    v(-2.23, -2.45, 2.14),
    v(-1.57, -1.22, 1.93),
    v(-0.98, -0.12, 1.31),
    v(-0.73, 0.98, 0.95),
  ]
  finger(c, thumb, 0.931, tint(skin, 1.051))
  c.oval(v(-0.671, 0.795, 1.678), 0.551, 0.724, 0.151, nail, e(-0.259, 0.09, -0.177), 20)
  c.pipe([v(-1.623, 0.082, 1.72), v(-1.036, -0.15, 2.103), v(-0.305, -0.234, 1.81)], 0.039, crease, 14, 5)
  c.pipe([v(-1.784, -0.143, 1.89), v(-1.122, -0.36, 2.219), v(-0.334, -0.443, 1.961)], 0.024, crease, 14, 5)
  c.pipe([v(-0.62, -2.05, 2.36), v(0.12, -2.97, 2.43), v(0.57, -3.49, 2.21)], 0.026, crease, 10, 4)
  c.build(root)
  function place(pt: V, orient: T.Quaternion, angle = 0) {
    root.position.copy(pt)
    root.quaternion.copy(orient)
    root.rotateZ(angle)
    return v(-2.52, -6.51, 0.96).multiplyScalar(unit).applyQuaternion(root.quaternion).add(pt)
  }
  return { root, place }
}

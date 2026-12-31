import * as T from 'three'
import { at, group, v, TAU, X, type V, midpoint } from './space.ts'
import {
  Carve,
  tint,
  iron,
  brass,
  dark,
  bright,
  lapis,
  e,
  type Paint,
  STEEL,
  BRASS,
  PLASTER,
} from './carve.ts'

export const wheelC = at(1101, 473, 1.13)
export const wheelR = 245
export const rollL = at(815, 580, 0.942),
  rollR = at(1265, 601, 0.86)
export const rollAxis = rollR.clone().sub(rollL).normalize()
export const rollerLength = rollR.distanceTo(rollL)
export const rollCenter = midpoint(rollL, rollR)

function wheel(parent: T.Group, material: T.Material) {
  const wheel = group(parent, wheelC, 1.13)
  wheel.rotation.set(0.03, -0.28, -0.044)
  const moving = group(wheel)
  const c = new Carve(material),
    bronze: Paint = [0x826239, BRASS]
  c.turn(
    v(),
    [
      [224, -18],
      [244, -18],
      [248, -16],
      [248, 14],
      [246, 17],
      [244, 18],
      [224, 18],
      [222, 16],
      [222, -16],
      [224, -18],
    ],
    bronze,
    140,
  )
  c.turn(
    v(),
    [
      [244, 15],
      [247, 17],
      [249, 15],
      [249, -15],
      [248, -17],
      [246, -17],
    ],
    lapis,
    142,
  )
  c.turn(
    v(),
    [
      [224, 18],
      [226, 20],
      [226, 21],
      [240, 21],
      [241, 20],
      [241, 17],
    ],
    brass,
    132,
  )
  for (const [r, z, w, tone] of [
    [224, 18, 2, 1],
    [229, 21, 1, 0.69],
    [239, 21, 0.87, 0.64],
    [244, 19, 1.56, 0.84],
    [247, -15, 1.6, 0.5],
    [224, -15, 1, 0.9],
  ]) {
    c.torus(v(0, 0, z), r, w, tint(bright, tone), 144, 6)
  }
  const count = 13
  for (let i = 0; i < count; i++) {
    c.place(v(), e(0, 0, (TAU * i) / count), 1, () => {
      // Flared ribs tenon into a double rim and the hub.
      const profile = [
        [32, 15, 12],
        [46, 12, 10],
        [59, 7.1, 7.7],
        [83, 5.1, 7],
        [171, 3.7, 6],
        [205, 5.1, 6.2],
        [214, 8.7, 8],
        [220, 15, 11],
        [225, 19, 14],
      ]
      c.grid(
        12,
        profile.length - 1,
        (u, t) => {
          const [r, h, d] = profile[Math.round(t * (profile.length - 1))]
          return v(r, Math.cos(u * TAU) * h, Math.sin(u * TAU) * d)
        },
        brass,
        true,
      )
      c.pipe(
        profile.map(([r, h, d]) => v(r, -h * 0.49, d * 0.893)),
        0.75,
        bright,
        12,
        5,
      )
      c.pipe(
        profile.map(([r, h, d]) => v(r, h * 0.55, d * 0.875)),
        0.84,
        bronze,
        12,
        5,
      )
      c.cyl(v(233, 0, 21), v(233, 0, 23.5), 2.4, bronze, 6)
      for (let k = 0; k < 5; k++) {
        const a = (TAU * (k + 0.5)) / (count * 5)
        c.cyl(
          v(232 * Math.cos(a), 232 * Math.sin(a), 21),
          v(232 * Math.cos(a), 232 * Math.sin(a), 22.4),
          1.18,
          tint(brass, 0.79),
          6,
        )
      }
    })
  }
  c.turn(
    v(),
    [
      [0, -56],
      [31, -56],
      [36, -42],
      [36, -19],
      [43, -17],
      [44, -14],
      [44, 14],
      [42, 18],
      [37, 19],
      [35, 26],
      [29, 28],
      [28, 36],
      [22, 39],
      [0, 39],
    ],
    brass,
    72,
  )
  for (const r of [30, 35, 43]) c.torus(v(0, 0, 19), r, 1.25, bright)
  for (let i = 0; i < 13; i++) {
    const a = (i * TAU) / 13
    c.cyl(
      v(39 * Math.cos(a), 39 * Math.sin(a), 16),
      v(39 * Math.cos(a), 39 * Math.sin(a), 21),
      1.86,
      dark,
      6,
    )
  }
  c.build(moving)
  c.turn(
    v(),
    [
      [22, 29],
      [22, 48],
      [31, 49],
      [33, 55],
      [32, 65],
      [24, 68],
      [24, 82],
      [18, 84],
      [16, 86],
      [0, 86],
    ],
    iron,
    58,
  )
  c.turn(
    v(),
    [
      [16, 84],
      [14, 88],
      [7, 88],
      [6, 87],
      [0, 87],
    ],
    brass,
    36,
  )
  c.cyl(v(0, 0, 86), v(0, 0, 93), 8, dark, 6)
  for (let i = 0; i < 3; i++) {
    const z = [55, 74, -66][i],
      w = 19 - 4 * i
    const a = v(-w * 2, -148, z),
      b = v(-w, -2, z),
      d = v(w, -2, z),
      f = v(w * 2, -148, z)
    c.block(a, b, d, f, 0, i ? bronze : iron, iron, v(0, 0, -10))
    c.cyl(v(0, 0, z - 12), v(0, 0, z + 1), w + 5, i ? bronze : iron, 32)
  }
  c.cyl(v(0, 0, -38), v(0, 0, -230), 19, dark, 28)
  c.build(wheel)
  return moving
}

export function roller(c: Carve, length: number, r: number, res = 64) {
  const l = length * 0.5
  const body: Paint = [0x343337, STEEL]
  c.turn(
    v(),
    [
      [0, -l],
      [r - 3, -l],
      [r, -l + 3],
      [r, l - 3],
      [r - 3, l],
      [0, l],
    ],
    body,
    res,
  )
  for (const s of [-1, 1]) {
    const side = (z: number) => v(0, 0, (l + z) * s)
    c.cyl(side(0), side(82), r * 0.58, iron, 36)
    c.cyl(side(6), side(13), r * 0.93, dark, res, r * 0.92)
    c.cyl(side(11), side(19), r * 0.8, iron, res, r * 0.74)
    c.cyl(side(24), side(33), r * 0.69, brass, res)
    c.torus(side(-10), r, 0.73, tint(iron, 1.32), res, 5)
    c.torus(side(-4), r, 0.86, iron, res, 5)
    c.torus(side(3), r * 0.98, 1.4, dark, res, 6)
  }
}
function bracket(c: Carve, p: V, s: number) {
  c.place(p, undefined, 1, () => {
    const block: Paint = [0x4a423c, PLASTER]
    c.box(v(0, -108, -12), 68, 334, 126, block)
    c.box(v(0, -159, 57), 68, 315, 72, tint(block, 1.09))
    c.box(v(0, -157, 100), 66, 263, 18, block)
    c.box(v(0, -123, -91), 67, 351, 33, block)
    c.box(v(0, 47, -40), 61, 81, 64, block)
    c.box(v(0, 84, -17), 42, 22, 39, block)
    for (const [y, z, w, d] of [
      [94, -22, 44, 38],
      [60, 19, 69, 42],
      [-5, 59, 69, 65],
      [-28, 103, 70, 21],
    ]) {
      c.box(v(0, y, z), w, 4, d, tint(iron, 1.38))
    }
    c.cyl(v(s * 31, 0, 0), v(s * 41, 0, 0), 34, dark, 40)
    c.cyl(v(s * 38, 0, 0), v(s * 44, 0, 0), 22, iron, 40)
    c.cyl(v(s * 44, 0, 0), v(s * 52, 0, 0), 13, brass, 8)
    for (let i = 0; i < 5; i++) {
      c.box(v((i - 2) * 13, -156, 112), 2.5, 248, 3, iron)
      for (const h of [-45, -139, -265])
        c.cyl(v((i - 2) * 13, h, 112), v((i - 2) * 13, h, 115), 2.4, brass, 6)
    }
  })
}
export function machinery(parent: T.Group, material: T.Material) {
  const flywheel = wheel(parent, material)
  const frame = group(parent, rollCenter)
  frame.quaternion.setFromUnitVectors(X, rollAxis)
  const c = new Carve(material)
  const drums = [0, 1].map((i) => {
    const spin = group(frame, v(0, i ? -85 : 0, 0))
    const g = group(spin)
    g.rotation.y = 1.570796
    roller(c, rollerLength + 36, i ? 44 : 39, 100)
    c.build(g)
    return spin
  })
  for (const s of [-1, 1]) bracket(c, v(s * (rollerLength * 0.5 + 76), 0, 0), s)
  c.box(v(0, -213, -4), rollerLength + 123, 174, 175, iron)
  c.box(v(0, -390, 13), rollerLength + 82, 294, 134, dark)
  c.build(frame)
  return {
    flywheel,
    frame,
    update(t: number) {
      flywheel.rotation.z = (-TAU * t) / 20
      drums[0].rotation.x = (-TAU * t) / 8
      drums[1].rotation.x = (TAU * t) / 8
    },
  }
}

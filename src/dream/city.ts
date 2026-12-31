import * as T from 'three'
import { Carve, e, tint, type Paint } from '../carve.ts'
import { v, TAU, offset } from '../space.ts'
import { column, cornice, flight, vault } from './masonry.ts'
import { passages, treePoint } from './plan.ts'
import { rock, marble, brass, CUT, BRICK, type Atelier } from './material.ts'
import { section } from './anatomy.ts'
const base: Paint = [0x988672, BRICK]
function core(c: Carve) {
  // A barrel of carved stone changes from the neck to the back of the skull.
  const cross = [
    [-130, 345, 202, -2, -75],
    [20, 339, 195, -4, -86],
    [133, 308, 185, -11, -94],
    [223, 259, 184, -11, -114],
    [320, 163, 155, -35, -129],
    [440, 143, 148, -36, -145],
    [497, 159, 152, -38, -134],
    [564, 210, 144, -32, -158],
    [622, 250, 162, -32, -161],
    [780, 308, 179, -21, -130],
    [871, 298, 172, -12, -131],
    [950, 269, 146, -8, -124],
    [1047, 193, 96, -4, -91],
    [1092, 139, 66, -34, -77],
    [1126, 43, 19, -44, -64],
    [1128, 2, 1, -45, -63],
  ]
  c.grid(
    85,
    104,
    (u, w) => {
      const y = -130 + 1258 * w,
        t = TAU * u
      return v(
        section(cross, y, 3) + section(cross, y) * Math.sin(t),
        y,
        section(cross, y, 4) + section(cross, y, 2) * Math.cos(t),
      )
    },
    [0x71614f, CUT],
    true,
  )
  // Split the deep elevations into arcaded courtyards.
  for (const [x, y, z, n, w, h] of [
    [-250, 634, 20, 5, 80, 155],
    [-205, 774, -20, 5, 80, 142],
    [-120, 919, -48, 4, 75, 111],
    [-146, 468, -18, 4, 71, 151],
    [-258, 65, 63, 7, 80, 139],
    [-157, 232, 48, 4, 74, 125],
  ]) {
    for (let i = 0; i < n; i++)
      vault(c, x + i * w, y, z - 14 * Math.abs(n * 0.5 - i), w - 12, h, 69, {
        fill: h,
        span: 7,
        stone: base,
        noTrim: true,
        blocks: 11,
      })
  }
}

function litAlcove(c: Carve, a: Atelier, x: number, y: number, z: number, w: number, h: number, s = 1) {
  const r = w * 0.5
  const col: Paint = [0xffb23e, 3]
  const pos = (t: number, f: number) => v(x + r * Math.cos(t), y + h - r + r * Math.sin(t), z - f)
  c.quad(v(x - r, y, z), v(x + r, y, z), pos(0, 0), pos(Math.PI, 0), col)
  for (let i = 1; i <= 2; i++) {
    const a = x - r + (i * w) / 3
    c.box(v(a, y + h * 0.395, z + 1.1), 1.85, h * 0.79, 3, brass)
  }
  c.box(v(x, y + h - r, z + 1.1), w, 1.55, 3, brass)
  for (let i = 0; i < 14; i++) {
    const t = (Math.PI * i) / 14,
      q = t + Math.PI / 14
    c.quad(v(x, y + h - r, z), pos(t, 0), pos(q, 0), v(x, y + h - r, z - 1), col)
  }
  vault(c, x, y, z + 18, w, h + 6, 23, { span: 6, pier: 'plain', stone: base })
  a.glow(v(x, y + h * 0.53, z + 11), w * 2.75 * s)
}
function crown(c: Carve, a: Atelier) {
  // Royal garden and the upper louver, built into the curve of the skull.
  vault(c, 85, 809, 116, 135, 161, 99, { span: 14, pier: 'fluted', fill: 161 })
  vault(c, 96, 813, 17, 115, 148, 118, { pier: 'plain', span: 13, fill: 155, stone: base })
  cornice(c, 83, 974, 127, 174, 201, 9)
  c.cyl(treePoint, offset(treePoint, 0, 5), 46, marble, 36, 48)
  c.cyl(offset(treePoint, 0, 4), offset(treePoint, 0, 8), 42, brass, 36)
  c.cyl(offset(treePoint, 0, 7), offset(treePoint, 0, 8.5), 41, [0x3e3024, 5], 36)
  for (let i = 0; i < 3; i++) {
    c.place(v(139 + i * 39, 906, 116 - i * 31), e(0, 0.64), 1, () => {
      vault(c, 0, 0, 0, 36, 99 - 2 * i, 62, { pier: 'plain', span: 6, rise: 23 })
      cornice(c, 0, 0, 0, 51, 62, 8)
    })
  }
  vault(c, -52, 938, 28, 110, 177, 124, { span: 17, pier: 'fluted', rise: 61 })
  vault(c, -53, 948, -16, 92, 151, 83, { span: 13, pier: 'plain' })
  litAlcove(c, a, -47, 1002, 13, 60, 85, 1.43)
  vault(c, -152, 854, 59, 74, 164, 103, { span: 15, fill: 164, pier: 'plain' })
  cornice(c, -61, 937, 85, 179, 91, 11)
  cornice(c, -135, 937, 151, 37, 67, 11)
  vault(c, -99, 715, 123, 137, 215, 72, { span: 17, fill: 215, pier: 'fluted', rise: 86 })
  vault(c, -238, 855, 12, 50, 132, 75, { span: 11, fill: 135 })
  litAlcove(c, a, -226, 901, -9, 35, 78, 1.55)
  cornice(c, -210, 852, 136, 83, 187)
  vault(c, -266, 650, 66, 88, 202, 90, { span: 13, fill: 202, pier: 'plain' })
  litAlcove(c, a, -285, 688, 18, 39, 115)
  vault(c, -298, 667, 31, 61, 108, 68, { span: 12 })
  cornice(c, -269, 639, 117, 94, 121)
  vault(c, -203, 515, 70, 139, 126, 100, { rise: 71, span: 14, fill: 127, pier: 'plain' })
  // Inset colonnade between the temple and the orbital ridge.
  for (const [x, y, z, w, h] of [
    [196, 734, 127, 48, 89],
    [146, 676, 113, 48, 110],
    [188, 665, 120, 41, 63],
    [111, 729, 165, 40, 106],
  ]) {
    vault(c, x, y, z, w, h, 93, { span: 7, pier: 'plain' })
  }
  vault(c, 84, 708, 163, 72, 119, 87, { span: 11, pier: 'plain', fill: 119 })
  litAlcove(c, a, 98, 727, 67, 16, 66, 0.87)
  c.box(v(49, 748, 134), 38, 72, 8, base)
}
function throat(c: Carve, a: Atelier) {
  // Three versions of the same arch align through a dark central well.
  for (const [x, y, z, w, h, depth] of [
    [-14, 470, 183, 216, 237, 73],
    [-16, 480, 109, 186, 210, 68],
    [-16, 476, 39, 149, 199, 72],
  ]) {
    vault(c, x, y, z, w, h, depth, { span: 17, fill: h, rise: w * 0.5, pier: 'fluted' })
  }
  cornice(c, 57, 709, 236, 122, 89, 9)
  cornice(c, -53, 709, 172, 101, 26, 9)
  cornice(c, -12, 709, 234, 20, 61, 9)
  cornice(c, -114, 715, 134, 165, 84, 9)
  vault(c, -112, 596, 120, 136, 111, 115, { spring: 21, rise: 76, fill: 112, pier: 'plain' })
  // Solid stone behind the loggia fills the angular cut on the cheek.
  vault(c, 185, 659, 111, 60, 157, 93, { span: 14, fill: 162 })
  cornice(c, 174, 734, 153, 97, 115, 9)
  cornice(c, 161, 663, 135, 119, 95, 10)
  cornice(c, 86, 809, 137, 164, 138, 9)
  vault(c, 187, 811, 102, 34, 95, 112, { span: 12, fill: 95, pier: 'plain' })
  cornice(c, 165, 906, 129, 132, 102, 8)
  cornice(c, 17, 803, 121, 109, 108, 7)
  column(c, v(12, 708, 95), 103, 7.41)
  cornice(c, 136, 373, 91, 83, 114, 8)
  cornice(c, 146, 654, 125, 99, 93, 6)
  vault(c, 157, 547, 101, 64, 109, 116, { rise: 43, span: 10, pier: 'fluted', fill: 109 })
  cornice(c, 115, 539, 139, 103, 144)
  c.box(v(123, 408, 19), 73, 68, 38, base)
  c.box(v(-80, 1071, 13), 51, 15, 23, marble)
  vault(c, 9, 703, 110, 96, 97, 64, { span: 15, pier: 'plain', fill: 99 })
  vault(c, -12, 475, 134, 93, 93, 96, { span: 8, rise: 60, pier: 'plain' })
  vault(c, 160, 540, 103, 89, 127, 121, { span: 13, fill: 127, pier: 'plain' })
  cornice(c, 139, 670, 132, 137, 115, 8)
  vault(c, 127, 372, 67, 63, 171, 85, { span: 12, pier: 'fluted', fill: 171 })
  litAlcove(c, a, 124, 427, 8, 28, 99)
  // A quarter barrel carries the projecting chin down into the neck.
  const sweep = (t: number, s: number, d: number) =>
    v(246 - (100 + s) * Math.cos(t), 457 + (104 + s * 0.62) * Math.sin(t), d + Math.sin(t) * 12)
  for (let i = 0; i < 26; i++) {
    const ah = (Math.PI * i) / 52,
      bh = (Math.PI * (i + 1)) / 52
    for (const d of [42, -114])
      c.quad(sweep(ah, 0, d), sweep(bh, 0, d), sweep(bh, 97, d), sweep(ah, 97, d), marble)
    c.quad(sweep(ah, 0, 42), sweep(bh, 0, 42), sweep(bh, 0, -114), sweep(ah, 0, -114), tint(marble, 0.77))
  }
  vault(c, 126, 322, 88, 61, 150, 108, { span: 16, fill: 152, stone: rock })
  cornice(c, 123, 375, 88, 97, 128, 9)
  cornice(c, 146, 541, 116, 108, 128, 13)
  vault(c, 150, 398, 58, 35, 145, 65, { span: 12, pier: 'plain', fill: 144 })
  vault(c, 108, 189, 246, 71, 134, 130, { span: 11, fill: 135, pier: 'none' })
  vault(c, 16, 328, 135, 145, 153, 123, { span: 13, fill: 153, pier: 'plain' })
  cornice(c, -3, 475, 196, 262, 89, 13)
  cornice(c, -211, 519, 99, 158, 123, 8)
  vault(c, -197, 404, 136, 122, 125, 109, { span: 17, fill: 125 })
  vault(c, -241, 535, 106, 105, 103, 101, { span: 16, fill: 104 })
  vault(c, -145, 412, 174, 104, 196, 105, { span: 14, pier: 'plain', rise: 70 })
  vault(c, -143, 417, 104, 85, 178, 79, { span: 13, stone: base })
  vault(c, -28, 283, 155, 81, 162, 119, { span: 14, pier: 'fluted', fill: 162 })
  litAlcove(c, a, -26, 335, 78, 44, 88)
  cornice(c, -23, 444, 177, 90, 125, 12)
  vault(c, -149, 231, 235, 131, 175, 89, { span: 16, fill: 175, pier: 'plain' })
  cornice(c, -160, 405, 309, 122, 113, 18)
  column(c, v(-197, 220, 276), 166, 12, true)
  litAlcove(c, a, -141, 271, 124, 57, 110)
  cornice(c, 3, 522, 113, 121, 139, 10, base)
  vault(c, 9, 519, 80, 75, 116, 42, { span: 10, pier: 'fluted' })
}

function torso(c: Carve, a: Atelier) {
  vault(c, 39, -12, 255, 151, 223, 121, { span: 20, rise: 80, pier: 'fluted', fill: 222 })
  vault(c, 43, -12, 144, 132, 204, 54, { span: 18, rise: 76, stone: base })
  vault(c, 158, -9, 174, 76, 218, 148, { span: 14, pier: 'plain', fill: 218 })
  vault(c, 93, 199, 162, 123, 127, 96, { span: 20, rise: 78, pier: 'fluted', fill: 128 })
  cornice(c, 127, 332, 133, 107, 167, 12)
  litAlcove(c, a, 114, 229, 107, 35, 74)
  cornice(c, 107, 190, 286, 83, 88, 14)
  vault(c, 195, 32, 92, 103, 214, 104, { span: 18, fill: 214, pier: 'plain' })
  vault(c, 280, 10, 64, 106, 151, 111, { span: 14, pier: 'fluted', fill: 151 })
  for (let i = 0; i < 3; i++) {
    const x = 203 + i * 47
    vault(c, x, 14, 199 - i * 42, 39, 138 - i * 23, 76, { pier: 'plain', span: 6, fill: 145 - i * 23 })
  }
  vault(c, -104, -37, 236, 89, 194, 116, { span: 13, pier: 'fluted', fill: 194 })
  vault(c, -113, 102, 156, 100, 127, 96, { span: 12, fill: 127 })
  cornice(c, -119, 233, 177, 107, 167)
  vault(c, -235, 20, 137, 101, 222, 146, { span: 15, pier: 'plain', fill: 222 })
  vault(c, -288, 31, 122, 77, 134, 120, { span: 12, fill: 134 })
  litAlcove(c, a, -293, 66, 91, 32, 80)
  for (let i = 0; i < 3; i++)
    vault(c, -166 + 70 * i, -144, 266 - i * 13, 56, 168, 80, { span: 9, pier: 'plain', fill: 169 })
}

export function city(parent: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  core(c)
  crown(c, kit)
  throat(c, kit)
  torso(c, kit)
  cornice(c, -144, 225, 269, 139, 140)
  cornice(c, -210, 397, 266, 85, 211)
  cornice(c, -289, 635, 121, 77, 137)
  cornice(c, 239, 66, 199, 160, 116, 8)
  cornice(c, 11, 186, 234, 115, 121)
  cornice(c, 125, 331, 170, 103, 156)
  vault(c, -154, 110, 236, 80, 114, 144, { span: 16, fill: 115 })
  c.box(v(-265, 570, 7), 31, 101, 78, rock)
  c.box(v(125, 176, 104), 46, 31, 140, rock)
  cornice(c, 96, -9, 311, 636, 380, 21)
  for (let i = 0; i < 7; i++) {
    const x = -148 + i * 81
    vault(c, x, -190, 270 - i * 2, 73, 168, 180, { span: 11, fill: 170, pier: 'plain' })
  }
  c.build(parent).name = 'Colonnade'
  for (const passage of passages) flight(c, passage)
  c.build(parent).name = 'Switchbacks'
}

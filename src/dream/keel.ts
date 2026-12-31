import * as T from 'three'
import { v, random, TAU } from '../space.ts'
import { Carve, e, type Paint } from '../carve.ts'
import { type Atelier, brass, gold, bronze, rock, marble, CUT, METAL, GLOW } from './material.ts'
import { cornice, vault } from './masonry.ts'
import { flare } from './cosmos.ts'

const blue: Paint = [0x7deaff, GLOW],
  honey: Paint = [0xffbb61, GLOW]
const slate: Paint = [0x395667, CUT],
  steel: Paint = [0x335168, METAL]
export const heart = v(-47, -509, 133)

// A floating keystone. Thin stepped ribs carry the bridge and taper to an
// inverted orrery. It comes into view in portrait orientation or on zoom out.
export function keel(arch: T.Scene, scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  const rng = random(53479)
  for (let i = 0; i < 4; i++) {
    vault(c, 352 + 65 * i, -196, 175, 52, 167, 124, { pier: 'plain', span: 11, fill: 167 })
    c.cyl(v(320 + 65 * i, -191, 165), v(320 + 65 * i, -47, 165), 8, rock, 10)
  }
  cornice(c, 459, -24, 218, 288, 230, 13)
  c.cyl(v(508, -29, 114), v(508, -15, 114), 100, bronze, 56, 83)
  c.cyl(v(508, -17, 114), v(508, -11, 114), 85, brass, 56, 76)
  for (const [x, y, z, w] of [
    [-416, -150, 276, 433],
    [72, -180, 150, 526],
    [447, -180, 108, 323],
  ]) {
    cornice(c, x, y, z + 139, w, 258, 24)
    c.box(v(x, y - 28, z), w - 18, 23, 245, slate)
  }
  const layers: [number, number, number, number, Paint][] = [
    [-195, -208, 617, 625, bronze],
    [-207, -211, 625, 625, blue],
    [-211, -225, 626, 614, brass],
    [-223, -284, 613, 432, slate],
    [-270, -281, 493, 490, gold],
    [-282, -322, 430, 335, steel],
    [-322, -326, 339, 335, honey],
    [-326, -337, 347, 334, bronze],
    [-337, -378, 321, 181, slate],
    [-378, -385, 192, 188, gold],
    [-385, -401, 185, 173, marble],
    [-401, -408, 174, 153, blue],
    [-408, -437, 142, 79, steel],
    [-431, -444, 83, 72, gold],
  ]
  c.place(v(-9, 0, 143), undefined, v(1, 1, 0.645), () => {
    for (const [top, bottom, r1, r2, m] of layers) c.cyl(v(0, top), v(0, bottom), r1, m, 97, r2)
    for (let i = 0; i < 96; i++) {
      const a = (i * TAU) / 96
      c.place(v(), e(0, a), 1, () => {
        const major = i % 4 === 0
        const w = major ? 21 : 6
        c.rod(v(0, -225, 614), v(0, -281, 463), w, 11, major ? brass : steel)
        if (major) c.rod(v(0, -282, 438), v(0, -329, 342), 4, 6, blue)
        c.box(v(0, -218, 621), 3, 17, 7, major ? honey : gold)
        c.rod(v(0, -333, 339), v(0, -375, 192), w * 0.9, 9, i % 3 ? bronze : brass)
      })
    }
  })
  for (let i = 0; i < 52; i++) {
    const a = (i * TAU) / 52
    const r = 345 + 223 * rng(),
      x = r * Math.cos(a) - 11,
      z = r * 0.635 * Math.sin(a) + 114
    const y = -222 - (614 - r) * 0.286
    const length = 22 + rng() ** 2 * 187,
      w = 4 + 12 * rng()
    c.cyl(v(x, y + 60, z), v(x, y - 27, z), w * 1.46, steel, 8, w)
    c.cyl(v(x, y - 18, z), v(x, y - 20 - length * 0.64, z), w, bronze, 8, w * 0.8)
    c.cyl(v(x, y - 20 - length * 0.64, z), v(x, y - 25 - length, z), w * 0.8, brass, 8, 1.73)
    c.cyl(v(x, y - 26 - length, z), v(x, y - 31 - length, z), 1.64, i % 3 ? blue : honey, 6, 1)
    for (let j = 0; j < 3; j++) {
      const h = y - 16 - j * (length * 0.186)
      c.cyl(v(x, h, z), v(x, h - 3, z), w * 1.13, j === 1 && i % 2 ? honey : gold, 7)
    }
  }
  c.cyl(v(-12, -423, 138), heart, 27, brass, 26, 11)
  c.oval(heart, 58, 58, 58, blue, undefined, 48)
  c.torus(heart, 82, 3.8, brass, 87, 7)
  c.torus(heart, 94, 0.91, gold, 87, 7)
  c.cyl(heart, v(-47, -649, 133), 29, bronze, 16, 4.8)
  c.cyl(v(-47, -642, 133), v(-47, -681, 133), 4.8, blue, 12, 0.47)
  c.build(arch).name = 'The inverted observatory'
  const rotor = new Carve(kit.material)
  for (const [r, t] of [
    [128, 0.18],
    [142, 0.25],
    [227, -0.17],
  ]) {
    rotor.place(v(), e(1.19, t, t), 1, () => {
      rotor.torus(v(), r, 2.4, gold, 105, 7)
      rotor.torus(v(), r + 6, 0.98, blue, 119, 5)
      rotor.oval(v(0, r), 10, 10, 10, brass)
      rotor.oval(v(0, -r), 6, 6, 6, honey)
    })
  }
  const rings = rotor.build(scene)
  rings.position.copy(heart)
  flare(scene, heart.clone().add(v(0, 0, 61)), 868, 'blue', 1.5, 1.4)
  return (t: number) => (rings.rotation.y = t * 0.13)
}

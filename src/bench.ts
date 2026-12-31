import * as T from 'three'
import { v, offset, group, random, type V } from './space.ts'
import { Carve, e, tint, type Paint, iron, brass, dark, ebony, ivory, lapis, WOOD } from './carve.ts'
import { arch, fascia, type Bay } from './arcades.ts'
import { roller } from './press.ts'

function stack(c: Carve, p: V, n: number, scale = 1) {
  const r = random(n * 32)
  c.place(p, undefined, scale, () => {
    for (let i = 0; i < n; i++) {
      c.box(
        v(1.4 * r(), 1.56 * i, 1.7 * r()),
        148,
        1.57,
        131,
        tint(ivory, 0.78 + 0.24 * r()),
        e(0, 0.03 * (r() - 0.5)),
      )
    }
  })
}
function pot(c: Carve, p: V, s: number) {
  c.place(p, e(Math.PI / 2), s, () => {
    c.turn(
      v(),
      [
        [0, 0],
        [22, 0],
        [29, -5],
        [34, -14],
        [39, -30],
        [37, -32],
        [33, -31],
        [29, -20],
        [0, -20],
      ],
      iron,
      36,
    )
    c.torus(v(0, 0, -31), 37.5, 1.47, brass, 42, 5)
    c.cyl(v(0, 0, -25), v(0, 0, -27), 32, lapis, 36)
    c.cyl(v(-2, 1, -26), v(62, 14, -64), 1.91, ebony, 14, 2.79)
    c.cyl(v(56, 13, -61), v(61, 14, -64), 2.85, brass, 14)
  })
}

function table(c: Carve, p: V, w: number, h: number, d: number) {
  const finish: Paint = [0x674936, WOOD]
  c.place(p, undefined, 1, () => {
    for (let i = 0; i < 6; i++) {
      c.box(v(0, h - 9, d * ((i + 0.5) / 6 - 0.5)), w, 18, d / 6 - 0.46, tint(finish, 0.9 + i * 0.037))
    }
    for (const a of [-1, 1]) {
      c.box(v(0, h - 28, a * d * 0.36), w - 36, 20, 23, ebony)
      for (const b of [-1, 1]) {
        const x = a * (w * 0.5 - 26),
          z = b * (d * 0.5 - 29)
        c.box(v(x, h / 2 - 12, z), 23, h - 24, 23, ebony)
        c.box(v(x, 7, z), 29, 14, 29, finish)
        c.cyl(v(x, h - 29, z), v(x, h - 29, z + 16 * b), 3, brass, 7)
      }
      c.box(v(a * (w * 0.5 - 27), h - 32, 0), 25, 30, d - 30, finish)
      c.box(v(a * (w * 0.5 - 27), 46, 0), 25, 23, d - 51, finish)
    }
    c.box(v(0, 42, 0), w - 54, 12, d - 63, finish)
  })
}
function smallPress(c: Carve, p: V) {
  c.place(p, undefined, 1, () => {
    c.box(v(0, 15), 300, 30, 123, iron)
    c.box(v(0, 31), 316, 5, 145, ebony)
    for (const side of [-1, 1]) {
      c.box(v(side * 136, 83), 21, 166, 46, dark)
      c.cyl(v(side * 136, 150), v(side * 136, 229), 8.56, brass, 16)
      c.cyl(v(side * 136, 221), v(side * 136, 233), 18, iron, 16)
      c.cyl(v(side * 136, 235), v(side * 136 + 47, 235), 4.2, brass, 12)
      c.oval(v(side * 136 + 47, 235), 6, 6, 6, brass)
      for (let j = 0; j < 10; j++)
        c.cyl(v(side * 136, 165 + 5 * j), v(side * 136, 167 + 5 * j), 11, dark, 14)
    }
    c.box(v(0, 151), 299, 14, 49, iron)
    c.place(v(0, 83), e(0, Math.PI / 2), 1, () => roller(c, 220, 44, 40))
  })
}

function stool(c: Carve, p: V) {
  c.place(p, undefined, 1, () => {
    c.cyl(v(0, 143), v(0, 159), 49, ebony, 32)
    c.cyl(v(0, 158), v(0, 161), 47, [0x8f6741, WOOD], 32)
    for (let k = 0; k < 4; k++) {
      c.place(v(), e(0, (k * Math.PI) / 2 + 0.39), 1, () => {
        c.cyl(v(37, 1, 0), v(29, 147, 0), 6.3, ebony)
        c.cyl(v(33, 42, 0), v(0, 42, 33), 3.5, ebony)
      })
    }
  })
}

export function studio(parent: T.Group, material: T.Material) {
  const c = new Carve(material)
  const floor = -410
  const a = v(-1380, floor, -559),
    b = v(-364, floor, -559),
    d = v(343, floor, 460)
  c.block(a, b, d, v(-1380, floor, 460), 92, 0xb4a693, 0x4c4947)
  c.block(offset(b, -8, 1), offset(d, -8, 1), offset(d, 5, 1), offset(b, 5, 1), 23, 0xd5bfa5)
  const p: Bay = (u, h, z) => v(-1394 + u * 792, h + floor, -595 + z)
  arch(
    c,
    p,
    -1,
    0.62,
    0,
    1127,
    502,
    16,
    246,
    { wall: 0x898073, crown: 0xcbbb9e, reveal: 0x4c4742 },
    2,
    0.124,
  )
  c.box(v(-978, 102, -414), 244, 1183, 450, 0x463d34)
  c.box(v(-887, 321, -364), 282, 54, 526, 0x847565)
  c.box(v(-887, 281, -364), 272, 23, 517, 0x51473e)
  table(c, v(-784, floor, -4), 538, 309, 278)
  stack(c, v(-720, -99, 71), 19, 1.21)
  stack(c, v(-697, floor + 51, 37), 39, 1.27)
  stack(c, v(-816, floor + 51, 14), 32, 1.27)
  smallPress(c, v(-780, -101, -64))
  pot(c, v(-573, -99, -32), 1)
  // The second workshop is rotated as one rigid frame, down to the stool.
  const right = group(parent, v(682, 0, 0))
  right.rotation.z = Math.PI / 2
  const w = new Carve(material)
  w.box(v(0, -39, -153), 1875, 78, 1328, 0xb6a896)
  for (let i = -4; i <= 4; i++) {
    for (let j = -5; j <= 2; j++) {
      w.box(
        v((i + 0.5 * (j % 2)) * 191, 0.5, j * 145),
        190,
        3.8,
        144,
        tint(0xe3ccaf, 1 + 0.034 * Math.sin(i * 41 + j * 14)),
      )
    }
  }
  table(w, v(-122, 3, -200), 292, 143, 127)
  stack(w, v(-121, 150, -184), 2, 0.74)
  pot(w, v(-40, 150, -194), 0.69)
  stool(w, v(-211, 3, 76))
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.39
    w.oval(v(-211 + 37 * Math.cos(a), 2.68, 76 - 37 * Math.sin(a)), 11, 0.63, 13, 0x524434)
  }
  for (let i = 0; i < 4; i++) {
    const t = 410 + i * 115
    w.box(v(t, 4, -217), 89, 8, 113, ebony)
    w.box(v(t, 9, -217), 76, 3, 96, ivory)
  }
  w.build(right)
  // Long arcade with its axis perpendicular to the gallery floor.
  const hall: Bay = (u, h, z) => v(627 + u * 259 - z * 0.23, h - 210, -584 + z)
  for (let i = 0; i < 12; i++) {
    const z = -i * 260
    arch(
      c,
      hall,
      -0.4,
      0.81,
      0,
      979,
      152,
      z,
      99,
      { wall: 0x514a45, crown: 0x998b7d, reveal: 0x373537 },
      2,
      0.104,
    )
    fascia(c, hall, -0.4, 0.81, -1254, 0, z + 1, 267, 0x544e47, 0x978779)
  }
  return c.build(parent)
}

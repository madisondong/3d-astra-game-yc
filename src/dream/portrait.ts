import * as T from 'three'
import { mix, v, type V, random, TAU } from '../space.ts'
import { Carve, tint, type Paint } from '../carve.ts'
import { marble, lip, gold, brass, SCULPT, type Atelier } from './material.ts'

import { facePoint, section, plane } from './anatomy.ts'
const gauss = (u: number, w: number) => Math.exp((-u * u) / (w * w))
const crease: Paint = [0x594437, SCULPT]
function features(c: Carve, side: number) {
  const pt = (s: number, y: number, a: number) => facePoint(side * s, y, a)
  const eyelid = (u: number, t: number) => {
    const h = Math.max(0, 4 * u * (1 - u))
    const s = 34 + 94 * u
    const edge = 817 + 10 * u - 6.5 * h
    const y = edge + Math.sin(t * 1.58) * Math.pow(h, 0.65) * (t >= 0 ? 30 : 13)
    const offset =
      -1 +
      Math.pow(h, 0.83) *
        (t >= 0 ? 5 + 11.6 * Math.sin(t * 3.18) - 4.1 * t : 3 + 3.8 * Math.sin(-t * 3.23) + 2 * t)
    return pt(s, y, offset)
  }
  c.grid(52, 23, (u, t) => eyelid(u, t), marble)
  c.grid(52, 16, (u, t) => eyelid(u, -t), tint(marble, 0.973))
  const curve = (f: (u: number) => V, w: number, paint: Paint) => {
    c.pipe(
      Array.from({ length: 22 }, (_, i) => f(i / 21)),
      (t) => w * Math.pow(0.0001 + 4 * t * (1 - t), 0.54),
      paint,
      42,
      8,
    )
  }
  curve((u) => eyelid(u, 0.001), 1.56, crease)
  curve((u) => eyelid(u, 0.75), 0.84, tint(marble, 0.66))

  // The wing, nostril and columella are separate continuous bands.
  const wing = (u: number, t: number) => {
    const s = 11 + 41 * u,
      w = Math.max(0, 4 * u * (1 - u))
    const h = 715 + 7 * u + 5 * Math.sin(u * 5.5) + 31 * t * Math.sqrt(w)
    return pt(s, h, -3 + Math.pow(w, 0.77) * (12.7 + 9 * Math.sin(4.15 * t + 0.16)))
  }
  c.grid(40, 23, wing, marble)
  c.grid(
    40,
    10,
    (u, t) => {
      const a = wing(u, 0),
        b = pt(14 + 45 * u, 710 + 10 * u, -2)
      return a.lerp(b, Math.pow(t, 0.57))
    },
    tint(marble, 0.58),
  )
  c.grid(
    28,
    12,
    (u, t) => {
      const s = 14 + 31 * u
      const h = 714 + 10 * Math.sin(u * 2.7) + t * 4.32 * Math.sin(u * Math.PI)
      return pt(s, h, 5.3 + 12 * Math.sin(Math.PI * u))
    },
    crease,
  )
  curve((u) => wing(u, 0.02), 1.7, tint(lip, 0.88))
}

function mouth(c: Carve) {
  function lipPoint(u: number, t: number, top: boolean) {
    const s = 64 * (u * 2 - 1),
      l = Math.abs(2 * u - 1),
      w = Math.max(0, 1 - Math.pow(l, 1.7))
    const joint = 658.3 - 1.91 * gauss(l, 0.143) + 1.02 * gauss(l - 0.31, 0.23) - 4.2 * l * l
    const high = 18.7 + 4.6 * gauss(l - 0.28, 0.19) - 2.4 * gauss(l, 0.12)
    const dy = top ? 0.84 * w + high * t * w : -1.21 * w - 20.34 * t * w
    const relief = top
      ? 9.4 * Math.cos(1.57 * t) + 7.7 * Math.sin(t * 3.6)
      : 7.6 * Math.cos(1.57 * t) + 10.41 * Math.sin(3.36 * t)
    return facePoint(s, joint + dy, (relief + 2) * Math.pow(w, 0.81) - 1.7)
  }
  c.grid(90, 26, (u, t) => lipPoint(u, t, true), lip)
  c.grid(90, 25, (u, t) => lipPoint(u, t, false), tint(lip, 1.065))
  c.grid(90, 3, (u, t) => lipPoint(u, 0, true).lerp(lipPoint(u, 0, false), t), crease)
}
export function expression(c: Carve) {
  features(c, 1)
  features(c, -1)
  mouth(c)
}
export function face(arch: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  const skin = (u: number, w: number) => {
    const h = 520 + 490 * w
    const b = section(plane, h, 5) + 24
    const side = mix(-214, b, u)
    return facePoint(side, h)
  }
  c.grid(201, 300, skin, marble)
  // The carved inside has thickness and stone returns. It is visible while orbiting.
  const inner = (u: number, w: number) => {
    const p = skin(u, w)
    return p.lerp(v(115, 512 + 490 * w, -122), 0.46)
  }
  c.grid(51, 91, inner, tint(marble, 0.56))
  for (const edge of [0, 1]) {
    c.grid(300, 3, (w, t) => skin(edge, w).lerp(inner(edge, w), t), tint(marble, 0.78))
    c.grid(201, 2, (u, t) => skin(u, edge).lerp(inner(u, edge), t), tint(marble, 0.8))
  }
  expression(c)
  const mesh = c.build(arch)
  mesh.name = 'The countenance'
  return mesh
}

export function coronet(arch: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material),
    rand = random(3135)
  // The locks are ridged sweeps with splayed terminals, an Ionic volute in profile.
  const hair = (coords: number[][], r: number, phase: number, highlight = false) => {
    const spline = new T.CatmullRomCurve3(coords.map((a) => v(...a)))
    const count = 42
    const frame = spline.computeFrenetFrames(count, false)
    const centres = spline.getSpacedPoints(count)
    const pos = (u: number, t: number, extra = 0) => {
      const k = Math.round(t * count)
      const a = u * TAU + phase + t * 2
      const radius =
        extra +
        r *
          Math.max(0.01, Math.pow(Math.sin(t * Math.PI), 0.61)) *
          (1 + 0.1 * Math.cos(u * 5 * TAU) + 0.028 * Math.sin(u * 10 * TAU))
      return centres[k]
        .clone()
        .addScaledVector(frame.normals[k], radius * Math.cos(a))
        .addScaledVector(frame.binormals[k], radius * Math.sin(a))
    }
    c.grid(30, count, pos, tint(marble, 0.77 + rand() * 0.22), true)
    if (highlight) {
      const line = Array.from({ length: count + 1 }, (_, i) => pos(0.4, i / count, 0.22))
      c.pipe(line, (t) => 0.24 + 1.52 * Math.sin(t * Math.PI), gold, 52, 5)
    }
  }
  const back = [
    [
      [-164, 594, -58],
      [-218, 556, -79],
      [-231, 594, -112],
      [-276, 638, -107],
      [-255, 725, -99],
    ],
    [
      [-197, 580, -63],
      [-259, 623, -18],
      [-275, 675, 2],
      [-329, 732, -12],
      [-304, 823, -16],
    ],
    [
      [-230, 598, -76],
      [-301, 650, -78],
      [-305, 739, -39],
      [-346, 798, -22],
      [-315, 877, -18],
      [-266, 936, -38],
    ],
    [
      [-297, 665, -39],
      [-345, 693, -60],
      [-329, 768, -89],
      [-350, 808, -88],
      [-319, 872, -101],
      [-298, 896, -23],
    ],
    [
      [-300, 716, -56],
      [-326, 838, -53],
      [-279, 929, -39],
      [-241, 986, -21],
      [-172, 1056, -36],
      [-86, 1068, -34],
    ],
    [
      [-182, 1022, -30],
      [-115, 1084, -46],
      [-26, 1095, -73],
      [33, 1091, -38],
      [112, 1098, -49],
      [150, 1033, -22],
    ],
    [
      [90, 1033, -124],
      [128, 1075, -82],
      [186, 1054, -53],
      [223, 1027, -30],
      [215, 970, 12],
    ],
    [
      [158, 1005, -116],
      [193, 1053, -101],
      [247, 1034, -76],
      [268, 997, -69],
      [259, 949, -34],
    ],
    [
      [171, 1042, -56],
      [218, 1021, -12],
      [230, 987, 13],
      [257, 961, 3],
      [260, 922, -48],
    ],
    [
      [189, 1006, -40],
      [199, 1028, -4],
      [233, 1014, 16],
      [248, 979, 23],
      [235, 952, 18],
    ],
  ]
  for (const [i, curve] of back.entries()) hair(curve, i < 5 ? 30 : 22, rand() * TAU, i % 3 === 0)
  for (let i = 0; i < 5; i++) {
    const a = i * 0.152 + 0.09
    const chain = Array.from({ length: 12 }, (_, j) => {
      const t = (j / 11) * Math.PI
      return [
        309 * Math.sin(t - 0.91) * Math.cos(a) - 11,
        784 + 310 * Math.cos(t - 0.91) * Math.cos(a),
        -92 - 235 * Math.sin(a),
      ]
    })
    hair(chain, 27, rand() * 6.28)
  }
  c.place(v(226, 978, 64), euler(0, 0.84, 0.12), 1, () => {
    c.torus(v(), 50, 3.7, brass, 66, 9)
    c.torus(v(0, 0, 3.1), 45, 1.04, gold, 60, 5)
  })
  c.build(arch).name = 'Volutes'
}
function euler(x: number, y: number, z: number) {
  return new T.Euler(x, y, z)
}

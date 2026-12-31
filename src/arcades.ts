import * as T from 'three'
import { TAU, at, v, midpoint, mix, offset, random, type V } from './space.ts'
import { Carve, tint, type Paint, e, ivory, ebony, iron, brass, GLASS, WOOD } from './carve.ts'

export type Bay = (u: number, y: number, z: number) => V
type Palette = { wall: Paint; crown: Paint; reveal: Paint }
const recess: Palette = { wall: 0x655f5e, crown: 0xa0988b, reveal: 0x39393c }
const stone: Palette = { wall: 0x928878, crown: 0xc5b8a3, reveal: 0x565252 }
const night: Palette = { wall: 0x3e4044, crown: 0x67615e, reveal: 0x212733 }

export function fascia(
  c: Carve,
  p: Bay,
  u: number,
  w: number,
  lo: number,
  hi: number,
  z: number,
  d: number,
  paint: Paint,
  top: Paint = paint,
) {
  const a = p(u, lo, z),
    b = p(w, lo, z),
    g = p(u, hi, z),
    h = p(w, hi, z)
  c.quad(a, b, h, g, paint)
  if (!d) return
  const l = p(u, lo, z - d),
    r = p(w, lo, z - d),
    s = p(u, hi, z - d),
    t = p(w, hi, z - d)
  c.quad(l, s, t, r, paint)
  c.quad(a, g, s, l, paint)
  c.quad(b, r, t, h, paint)
  c.quad(g, h, t, s, top)
  c.quad(a, l, r, b, paint)
}

// A barrel vault with an actual void, a ring of dressed wedge stones,
// two piers, a keystone and a projecting impost.
export function arch(
  c: Carve,
  p: Bay,
  i: number,
  j: number,
  y: number,
  h: number,
  rise: number,
  z: number,
  depth: number,
  pal: Palette = recess,
  quality = 1,
  f = 0.094,
) {
  const frame = pal.crown
  const thick = rise * 0.139
  const start = y + h - rise - thick * 1.22
  const sections = quality >= 2 ? 17 : quality ? 11 : 8
  const pt = (a: number, r: number, d = 0) =>
    p(mix(i, j, 0.5 - (0.5 - f) * Math.cos(a) * r), start + Math.sin(a) * r * rise, z + d)
  const pier = (a: number, b: number) => {
    fascia(c, p, a, b, y, start, z, depth, pal.wall)
    if (!quality) return
    const dx = (b - a) * 0.14
    fascia(
      c,
      p,
      a - dx,
      b + dx,
      start - thick * 0.36,
      start + thick * 0.12,
      z + thick * 0.33,
      depth + thick * 0.33,
      frame,
    )
    if (quality > 1) {
      fascia(
        c,
        p,
        a - dx * 0.7,
        b + dx * 0.7,
        y,
        y + h * 0.06,
        z + thick * 0.26,
        depth + thick * 0.26,
        pal.wall,
      )
      fascia(
        c,
        p,
        a - dx * 0.8,
        b + dx * 0.8,
        start - thick * 0.64,
        start - thick * 0.39,
        z + thick * 0.15,
        depth + thick * 0.15,
        frame,
      )
    }
  }
  pier(i, mix(i, j, f))
  pier(mix(i, j, 1 - f), j)
  for (let k = 0; k < sections; k++) {
    const a = (k * Math.PI) / sections,
      b = ((k + 1) * Math.PI) / sections
    const q1 = pt(a, 1),
      q2 = pt(b, 1),
      e1 = pt(a, 1, -depth),
      e2 = pt(b, 1, -depth)
    const l = mix(i, j, 0.5 - (0.5 - f) * Math.cos(a)),
      r = mix(i, j, 0.5 - (0.5 - f) * Math.cos(b))
    c.quad(q1, q2, p(r, y + h, z), p(l, y + h, z), pal.wall)
    c.quad(e1, e2, q2, q1, pal.reveal)
    c.quad(e2, e1, p(l, y + h, z - depth), p(r, y + h, z - depth), pal.wall)
    if (!quality) continue
    const key = k === (sections - 1) * 0.5 && quality >= 2
    const w = key ? 1.163 : 1.123,
      d = (key ? 0.34 : 0.2) * thick
    const left = a + 0.003,
      right = b - 0.003
    const material = tint(frame, 1 + 0.052 * Math.sin(k * 73 + i))
    c.quad(pt(left, 1, d), pt(right, 1, d), pt(right, w, d), pt(left, w, d), material)
    c.quad(pt(left, 1, d), pt(right, 1, d), pt(right, 1), pt(left, 1), pal.reveal)
    if (quality >= 2) c.quad(pt(left, w, d), pt(right, w, d), pt(right, w), pt(left, w), frame)
  }
  for (const [u, w] of [
    [i, mix(i, j, f)],
    [mix(i, j, 1 - f), j],
  ]) {
    fascia(c, p, u, w, start, y + h, z, depth, pal.wall)
  }
  c.quad(p(i, y + h, z), p(j, y + h, z), p(j, y + h, z - depth), p(i, y + h, z - depth), frame)
}

function windowBay(
  c: Carve,
  p: Bay,
  i: number,
  j: number,
  y: number,
  h: number,
  w: number,
  z: number,
  tone: number,
  glass = true,
) {
  const mid = (i + j) * 0.5,
    a = mid - (j - i) * 0.37,
    b = mid + (j - i) * 0.37
  const pane: Paint = glass ? [tint(0xfff3df, tone)[0], GLASS] : 0x161d26
  const top = y + h,
    base = top - w * 0.5
  c.quad(p(a, y, z), p(b, y, z), p(b, base, z), p(a, base, z), pane)
  for (let k = 0; k < 6; k++) {
    const corner = (t: number) =>
      p(mix(a, b, 0.5 - 0.5 * Math.cos((Math.PI * t) / 6)), base + Math.sin((Math.PI * t) / 6) * w * 0.5, z)
    c.quad(corner(k), corner(k + 1), p(mid, base + 0.01, z), p(mid, base, z), pane)
  }
  fascia(c, p, a - 0.01, b + 0.01, y - w * 0.08, y, z + 4, 5, 0x7b7061)
  if (w > 25) {
    fascia(c, p, mid - (b - a) * 0.02, mid + (b - a) * 0.02, y, top, z + 1, 2, 0x403b36)
    fascia(c, p, a, b, base - 0.8, base + 1.2, z + 1, 2, 0x403b36)
  }
}

// Attached at two corners. Each individual sheet bows out from the line.
export function drying(
  c: Carve,
  a: V,
  b: V,
  count: number,
  h: number,
  depth = 0,
  drop = v(0, -1, 0),
  sag = 0.48,
  seed = 1,
) {
  const rand = random(seed),
    face = v().crossVectors(b.clone().sub(a), drop).normalize()
  const where = (t: number) =>
    a
      .clone()
      .lerp(b, t)
      .addScaledVector(drop, h * sag * 4 * (1 - t) * t)
  c.pipe(
    [where(0), where(0.25), where(0.5), where(0.75), where(1)],
    h * 0.011,
    [0x795d3a, WOOD],
    count * 3,
    5,
  )
  for (let i = 0; i < count; i++) {
    const length = (0.77 + 0.28 * rand()) * h,
      ang = rand() * 0.12 - 0.06,
      bow = 0.07 + 0.08 * rand(),
      lo = (i + 0.076) / count,
      hi = (i + 0.932) / count
    const p = where(lo),
      q = where(hi)
    c.grid(
      4,
      3,
      (t, s) =>
        midpoint(p, q, t)
          .addScaledVector(drop, s * length + 0.02 * h * Math.sin(TAU * t))
          .addScaledVector(
            face,
            depth + length * (Math.sin(Math.PI * s) * bow + s * (ang + 0.03 * Math.sin(t * 6 + i))),
          ),
      tint(ivory, 0.83 + rand() * 0.22),
    )
    for (const at of [lo, hi]) {
      const pin = where(at).addScaledVector(face, depth)
      c.cyl(
        pin.clone().addScaledVector(drop, -h * 0.04),
        pin.clone().addScaledVector(drop, h * 0.06),
        h * 0.013,
        ebony,
        4,
      )
    }
  }
}

export type Station = { p: V; scale: number; angle: number; side?: boolean }
export function workshop(c: Carve, p: V, scale: number, angle: number) {
  c.place(p, e(0, angle), scale, () => {
    c.box(v(0, 18), 86, 4, 31, ebony)
    for (const side of [-1, 1]) for (const d of [-1, 1]) c.box(v(side * 37, 8, d * 13), 3, 16, 3, ebony)
    c.box(v(-21, 21, 1), 29, 2.5, 24, ivory)
    c.cyl(v(12, 20), v(12, 23), 4, iron, 8, 5)
    c.cyl(v(12, 21), v(19, 30), 0.6, brass, 5)
    c.cyl(v(26, 24, -6), v(26, 24, 10), 4.7, ivory, 9)
  })
}

function galleries(c: Carve, side: number, stations: Station[]) {
  const right = side === 1
  const rand = random(187 + side)
  const start = right ? at(1840, 563, 1.58) : at(445, 337, 1.66)
  const end = right ? at(1290, 502, 4.37) : at(984, 461, 4.85)
  const count = right ? 11 : 13
  const h = right ? 306 : 289
  const origin = (t: number) => {
    const p = midpoint(start, end, t)
    const bell = Math.sin(t * Math.PI)
    p.y += bell * (right ? 21 : 9) - Math.sin(t * TAU + 0.22) * 27
    p.x += side * bell * (right ? 383 : 141)
    return p
  }
  const p: Bay = (u, y, z) => {
    const t = u / count,
      base = origin(t)
    const slope = origin(t + 0.001)
      .sub(base)
      .normalize()
    const dy = y + 0.000135 * y * y * (1 - t)
    return offset(base, side * z * slope.z + side * Math.max(0, y) * t * 0.4, dy, -side * z * slope.x)
  }
  const depth = 76
  for (let i = right ? -1 : 0; i < count; i++) {
    const b = i + 1,
      close = i < (right ? 8 : 7)
    const rise = p(i, 0, 0).distanceTo(p(b, 0, 0)) * 0.38
    for (let floor = -3; floor <= 3; floor++) {
      const y = floor * h
      const work = floor === 0 || floor === 1
      const k = close && work ? 2 : floor >= -2 && floor <= 2 ? 1 : 0
      const palette = work
        ? i % 5 === 1
          ? stone
          : { ...stone, wall: tint(0x817a6f, 0.98 + 0.08 * rand()) }
        : floor < 0
          ? recess
          : night
      arch(c, p, i, b, y, h - 18, Math.min(134, rise), 0, depth, palette, k)
      fascia(c, p, i, b, y - 18, y, 39, 242, tint(palette.wall, 1.13), work ? 0xc4b6a7 : palette.crown)
      if (k) fascia(c, p, i, b, y - 10, y - 5, 43, 10, palette.crown)
      if (floor >= -1) {
        fascia(c, p, i, b, y, y + h, -188, 0, work ? 0x2b2b2e : 0x353337)
        for (let z = 0; z < 3; z++) {
          const light = (floor >= 2 || rand() > 0.71) && floor > 0
          windowBay(
            c,
            p,
            i + 0.08 + z * 0.286,
            i + 0.34 + z * 0.286,
            y + (work ? 79 : 48),
            work ? 95 : 141,
            58,
            -183,
            0.76 + 0.24 * rand(),
            light,
          )
        }
      }
      if (work && rand() > 0.69) {
        drying(c, p(i + 0.08, y + 154, -8), p(i + 0.92, y + 152, -8), 5, 53, 0, v(0, -1, 0), 0.15, 27 + i)
      }
      if (work && i >= 0 && rand() > 0.17) {
        const base = p(i + 0.47, y + 1, 14)
        const angle = right ? 1.02 : 0.91
        if (rand() > 0.45) workshop(c, base, 1.42, angle)
        stations.push({
          p: p(i + (rand() > 0.5 ? 0.77 : 0.19), y + 1, 16),
          scale: 1.06 + rand() * 0.19,
          angle: rand() > 0.5 ? -1.95 : 1.03,
        })
      }
    }
  }
}

function oculus(c: Carve) {
  const origin = at(1179, 163, 5.75)
  const sun: Paint = [0xfff9ec, 5]
  c.place(origin, undefined, 5.75, () => {
    c.cyl(v(0, 0, -90), v(0, 0, -85), 161, sun, 104)
    c.turn(
      v(),
      [
        [151, -85],
        [150, -46],
        [152, -33],
        [153, 0],
        [157, 5],
        [162, 8],
        [178, 9],
        [191, 11],
        [206, 13],
        [224, 14],
        [262, 15],
        [1090, 10],
      ],
      0x363435,
      128,
    )
    for (let i = 0; i < 27; i++) {
      const r = 158 + 4 * i
      c.torus(
        v(0, 0, 11 + (i / 27) * 6),
        r,
        i % 4 === 0 ? 1.12 : 0.38,
        i % 5 === 0 ? 0x625a52 : 0x303038,
        116,
        4,
      )
    }
  })
  // Gallery bands rotate and expand as they wind around the light.
  // A dark enveloping drum is visible through the portals when the camera rolls.
  c.place(at(919, 363, 6.7), undefined, 6.7, () => {
    c.box(v(0, 0, -10), 3335, 2940, 3, 0x272933)
  })
  const rand = random(332)
  for (let l = 0; l < 4; l++) {
    const count = 29 + 6 * l
    const curve: Bay = (u, y, z) => {
      const t = u / count
      // The gallery spirals around the white disc while its windows keep
      // their own vertical. Raise the arcade into the ceiling on the right.
      const a = -1.06 + t * 3.15
      const r = 216 + l * 97 + (1 - t) * 66
      const x = 1174 - Math.cos(a) * r * 1.73 + (y - 5) * 0.24
      const sy = 155 - Math.sin(a) * r - 0.37 * (x - 1159) + l * 28 - 0.94 * y
      return at(x, sy, 4.78 - l * 0.47 - 0.171 * t - z * 0.00071)
    }
    for (let j = 0; j < count; j++) {
      fascia(c, curve, j, j + 1, -25, 98, 0, 0, 0x373435)
      fascia(c, curve, j, j + 1, -13, -8, 28, 30, 0x544e48)
      fascia(c, curve, j, j + 1, -8, 0, 20, 30, 0x655e56)
      fascia(c, curve, j, j + 1, 1, 6, 13, 20, 0x373133)
      windowBay(c, curve, j + 0.14, j + 0.86, 8, 36, 16, 4, 0.88 + 0.12 * rand(), rand() > 0.025)
      fascia(c, curve, j, j + 1, 56, 61, 12, 15, 0x4e463f)
    }
  }
}

function bindery(c: Carve, stations: Station[]) {
  const p: Bay = (u, y, z) => at(13 + u * 399, y, z * 0.001 + 1.51 + 0.24 * u)
  const wall = (t: number, h: number, z: number) => p(t, 402 - h, -z)
  const cream = 0xe6d8c4
  for (let i = -1; i <= 4; i++) {
    const a = i * 0.23,
      b = (i + 1) * 0.23
    fascia(c, wall, a, b, -880, 1005, 0, 51, tint(cream, 1 + 0.072 * Math.sin(4 * i)))
    fascia(c, wall, b - 0.015, b, -900, 990, 14, 23, i === 4 ? 0x534f4c : 0x88827a)
    for (const h of [-150, 382, 583, 780])
      windowBay(c, wall, a + 0.038, b - 0.038, h, 112, 37, 15, 0.25, false)
  }
  for (let i = 0; i < 4; i++) {
    const x = [110, 169, 112, 163][i],
      y = 294 - i * 88
    const a = at(x + 36, y, 1.391)
    c.box(a, 131, 19, 59, 0x5e554b)
    c.box(offset(a, 2, 10), 139, 4, 67, 0xe2cdb0)
    c.box(offset(a, -65, -7), 9, 65, 59, iron)
    c.box(offset(a, 0, 0, 33), 130, 6, 2, ebony)
    const end = offset(a, 68, 7)
    if (i === 1 || i === 3) {
      const ledge = offset(a, -53, 75, 19)
      // Foot rail on the wall, perpendicular to the workers below it.
      c.box(ledge, 8, 74, 63, 0x504437)
      c.box(offset(ledge, 6, 0, 0), 4, 79, 65, 0xbfaa8a)
      const s = offset(ledge, 9, 0, 6)
      stations.push({ p: s, scale: 1.28, angle: 1.22, side: true })
      const line = offset(s, 112, 3, 9)
      c.rod(offset(a, 61, 12, 13), line, 3, 3, ebony)
      drying(
        c,
        line,
        at(461, y + (i === 3 ? 117 : 16), 1.64),
        i === 3 ? 8 : 7,
        89,
        0,
        v(0, -1, 0),
        0.32,
        i + 1,
      )
    } else {
      stations.push({ p: offset(end, -9, 10, 31), scale: 1.16, angle: 1.51 })
    }
  }
}

export function galleryWorld(parent: T.Group, material: T.Material) {
  const c = new Carve(material),
    stations: Station[] = []
  oculus(c)
  c.build(parent)
  galleries(c, -1, stations)
  c.build(parent)
  galleries(c, 1, stations)
  c.build(parent)
  bindery(c, stations)
  c.build(parent)
  return stations
}

export function makeProscenium(parent: T.Group, material: T.Material) {
  const c = new Carve(material)
  // A cut stone frame and balustrade give the lens a near plane.
  for (const s of [-1, 1]) {
    const x = s < 0 ? -24 : 1690
    const pillar = at(x, 470, 0.52)
    c.box(pillar, 50, 346, 37, 0x36312d)
    for (const y of [-172, 155]) {
      c.box(offset(pillar, 0, y), 67, 14, 54, 0x4e453d)
      c.box(offset(pillar, 0, y - 10), 60, 10, 46, 0x443c35)
    }
    c.box(offset(pillar, 0, -401), 68, 450, 58, 0x332f2f)
    c.turn(
      offset(pillar, -s * 179, 148),
      [
        [146, -15],
        [146, 17],
        [151, 21],
        [155, 21],
        [157, 17],
        [284, 17],
      ],
      0x272625,
      26,
      s === 1 ? 0 : Math.PI * 0.5,
      s === 1 ? Math.PI * 0.5 : Math.PI,
    )
  }
  const left = at(874, 1032, 0.323),
    right = at(1791, 562, 0.667)
  const p: Bay = (u, y, z) => offset(midpoint(left, right, u / 11), -z * 0.83, y, z * 0.57)
  for (let j = 0; j < 11; j++) {
    arch(c, p, j, j + 1, -96, 104, 26, 0, 15, night, 2, 0.125)
    fascia(c, p, j, j + 1, 8, 16, 3, 38, 0x504941, 0xa49584)
    fascia(c, p, j, j + 1, -107, -96, 5, 126, 0x514b46, 0xb7a694)
    const l = p(j, -95, 6)
    c.box(l, 14, 5, 21, 0x363230, e(0, 0.94))
    fascia(c, p, j, j + 1, -320, -107, 0, 68, 0x2c2b2b)
  }
  const A = at(-300, 723, 0.393),
    B = at(915, 1035, 0.367)
  c.block(A, B, offset(B, 50, -12, 216), offset(A, -50, -12, 216), 45, 0x3e3934)
  // Shadow of the printer at the near balcony edge.
  const p1 = at(115, 851, 0.338),
    p2 = at(152, 854, 0.338)
  c.quad(p1, p2, at(-142, 1117, 0.249), at(-268, 1117, 0.249), 0x1b191d)
  return c.build(parent)
}

import { Carve, tint, type Paint } from '../carve.ts'
import { v, offset, type V, TAU, random } from '../space.ts'
import { gold, brass, bronze, pale, rock } from './material.ts'

export function column(c: Carve, p: V, h: number, r: number, fluted = false, material: Paint = rock) {
  const b = Math.min(r, h * 0.14)
  const bead = (a: number, l: number, r1: number, r2: number, paint: Paint, n = 14) =>
    c.cyl(offset(p, 0, a), offset(p, 0, a + l), r * r1, paint, n, r * r2)
  c.box(offset(p, 0, 0.17 * b), 2.94 * r, 0.34 * b, 2.94 * r, material)
  bead(0.32 * b, 0.34 * b, 1.4, 1.17, pale)
  bead(0.63 * b, 0.15 * b, 1.19, 1.19, brass)
  bead(0.75 * b, 0.37 * b, 1.24, 1.02, material)
  bead(1.05 * b, h - 2.59 * b, 1, 0.844, material, fluted ? 20 : 13)
  if (fluted)
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14,
        dx = Math.cos(a),
        dz = Math.sin(a)
      c.cyl(
        offset(p, 0.966 * dx * r, 1.07 * b, 0.966 * dz * r),
        offset(p, 0.82 * dx * r, h - 1.5 * b, 0.82 * dz * r),
        0.095 * r,
        material,
        5,
        0.079 * r,
        false,
      )
    }
  bead(h - 1.62 * b, 0.17 * b, 1, 1.02, brass)
  bead(h - 1.46 * b, 0.67 * b, 1.064, 1.37, material)
  bead(h - 0.8 * b, 0.24 * b, 1.38, 1.51, pale)
  c.box(offset(p, 0, h - 0.265 * b), 3.17 * r, 0.55 * b, 3.17 * r, material)
  if (fluted) {
    for (const a of [-1, 1])
      for (const d of [-1, 1]) {
        const point = offset(p, 1.13 * a * r, h - 1.03 * b, 1.13 * d * r)
        c.oval(point, 0.4 * r, 0.4 * r, 0.38 * r, pale, undefined, 9)
        c.cyl(point, offset(point, 0, 0, 0.4 * r * d), 0.21 * r, brass, 8)
      }
  }
}
type VaultOptions = {
  spring?: number
  rise?: number
  fill?: number
  piers?: number
  pier?: 'plain' | 'fluted' | 'none'
  stone?: Paint
  span?: number
  blocks?: number
  lip?: number
  noTrim?: boolean
}
// A barrel vault between two piers. The soffit, wedge-shaped voussoirs,
// front spandrel and parapet are independent even for a sloping bridge.
export function vault(
  c: Carve,
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  depth: number,
  o: VaultOptions = {},
) {
  const r = width * 0.5,
    stone = o.stone ?? rock,
    band = o.span ?? Math.max(4, r * 0.154),
    lift = o.rise ?? Math.min(h * 0.63, r * 0.95)
  const spring = o.spring ?? h - lift - band
  const b = o.blocks ?? Math.max(9, Math.floor(r / 8) * 2 + 1)
  const intrados = (t: number, s: number, d: number) =>
    v(x + (r + s) * Math.cos(t), y + spring + (lift + s) * Math.sin(t), z - d)
  for (let i = 0; i < b; i++) {
    const t = (i * Math.PI) / b,
      u = ((i + 1) * Math.PI) / b
    const forward = i === Math.floor(b / 2) ? 1.4 : i % 2 === 0 ? 0.23 : 0
    const color = tint(stone, 1.01 + 0.06 * Math.sin(i * 53.27))
    const lo = (t: number, f: number) => intrados(t, 0, f)
    const hi = (t: number, f: number) => intrados(t, band, f)
    const a = lo(t, -forward),
      d = lo(u, -forward),
      k = hi(t, -forward),
      l = hi(u, -forward)
    c.quad(a, k, l, d, color)
    c.quad(a, d, lo(u, depth), lo(t, depth), tint(color, 0.9))
    c.quad(lo(t, depth), lo(u, depth), hi(u, depth), hi(t, depth), color)
    if (i > 0) c.quad(a, lo(t, 2), hi(t, 2), k, tint(color, 0.84))
    if (o.fill !== undefined) {
      const top = (t: number, f: number) => v(hi(t, 0).x, y + o.fill!, z - f)
      c.quad(hi(t, 0), top(t, 0), top(u, 0), hi(u, 0), stone)
      c.quad(hi(t, depth), hi(u, depth), top(u, depth), top(t, depth), stone)
      c.quad(top(t, 0), top(t, depth), top(u, depth), top(u, 0), stone)
      if (i === 0 || i === b - 1) {
        const e = i === 0 ? t : u
        c.quad(hi(e, 0), hi(e, depth), top(e, depth), top(e, 0), stone)
      }
    } else {
      c.quad(k, hi(t, depth), hi(u, depth), l, tint(pale, 0.96))
      if (!o.noTrim) {
        const line = (t: number, f: number) => intrados(t, band + f, -1.11)
        c.quad(line(t, 0.31), line(u, 0.31), line(u, -2.2), line(t, -2.2), pale)
      }
    }
    if (!o.noTrim) {
      const rim = (t: number, n: number) => intrados(t, n, -forward - 0.4)
      c.quad(rim(t, 0), rim(t, 1.4), rim(u, 1.4), rim(u, 0), tint(pale, 0.91))
      const groove = (t: number) => intrados(t, band * 0.9, -forward - 0.21)
      c.quad(groove(t), rim(t, band), rim(u, band), groove(u), pale)
    }
  }
  if (spring <= 0.1 || o.pier === 'none') return
  for (const j of [-1, 1]) {
    const centre = x + j * (r + band * 0.5)
    if (o.pier) {
      const radius = band * 0.5
      column(c, v(centre, y, z - radius * 1.2), spring, radius, o.pier === 'fluted', stone)
      if (depth > band * 2.6) column(c, v(centre, y, z - depth + radius), spring, radius, false, stone)
    } else {
      const w = o.piers ?? band
      c.box(v(x + j * (r + w * 0.5), y + spring * 0.5, z - depth * 0.5), w, spring, depth, stone)
      if (!o.noTrim) {
        c.box(v(centre, y + spring - 1.1, z - depth * 0.5), band + 4, 3.7, depth + 3.4, tint(pale, 0.82))
        c.box(v(centre, y + spring - 3.56, z - depth * 0.5), band + 2, 1.5, depth + 2, brass)
      }
    }
  }
}

export function cornice(
  c: Carve,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  thickness = 14,
  stone: Paint = rock,
) {
  c.box(v(x, y - thickness * 0.5, z - depth * 0.5), width, thickness, depth, stone)
  c.box(v(x, y - 1.15, z - depth * 0.5), width + 5.2, 2.8, depth + 4.7, pale)
  if (thickness > 7) {
    c.box(v(x, y - 4.1, z + 0.73), width + 1.4, 0.92, 1.98, brass)
    c.box(v(x, y - thickness + 0.62, z - 1), width - 1, 2.9, 4.7, tint(stone, 0.82))
  }
}
export function lantern(c: Carve, p: V, s = 1) {
  c.place(p, undefined, s, () => {
    c.cyl(v(0, -10), v(0, -7), 5.2, brass, 8, 6.2)
    c.cyl(v(0, -7), v(0, 6), 4.6, [0xffcb65, 3], 8, 5.1)
    c.cyl(v(0, 6), v(0, 13), 7.1, brass, 8, 1)
    c.oval(v(0, 13), 1.68, 2.2, 1.68, gold, undefined, 8)
    for (let i = 0; i < 4; i++)
      c.cyl(v(i % 2 ? 4 : -4, -7, i > 1 ? 4 : -4), v(i % 2 ? 4 : -4, 6, i > 1 ? 4 : -4), 0.68, bronze, 4)
  })
}

export type Passage = {
  a: V
  b: V
  n: number
  w: number
  rail?: number
  underside?: boolean
  trim?: boolean
  stone?: Paint
  run?: number
}
export function flightAxes({ a, b, n, w }: Passage) {
  const step = b.clone().sub(a).divideScalar(n)
  const across = v(-step.z, 0, step.x).normalize()
  if (across.z < 0) across.negate()
  const axis = step.clone().setY(0).normalize()
  const position = (j: number, lane = 0) =>
    a
      .clone()
      .addScaledVector(step, j)
      .addScaledVector(across, lane * w * 0.5)
  return { step, axis, across, position }
}
export function flight(c: Carve, passage: Passage) {
  const { a, b, n, w, rail, underside, trim = true, stone = rock } = passage
  const { step, axis, position } = flightAxes(passage)
  const randomStone = random(Math.trunc(a.x * 59 + 317 * a.y))
  const h = step.y,
    len = step.dot(axis),
    thick = h + Math.min(w * 0.24, 16)
  const p = (j: number, s: number, dy = 0, dx = 0) =>
    position(j, s)
      .add(v(0, dy, 0))
      .addScaledVector(axis, dx)
  for (let i = 0; i < n; i++) {
    const q = (u: number, t: number, h = 0) => p(i + u, t, -u * step.y + h)
    const top = tint(pale, 0.925 + 0.13 * randomStone())
    const face = tint(stone, 0.874 + randomStone() * 0.115)
    const under = underside ? h * 2 : thick
    c.block(q(0, -1), q(0, 1), q(1, 1), q(1, -1), under, top, face)
    if (trim) {
      c.block(
        q(-0.076, -1.022, 0.16),
        q(-0.076, 1.022, 0.16),
        q(1, 1.022, 0.16),
        q(1, -1.022, 0.16),
        Math.min(h * 0.168, 1.7),
        top,
        top,
      )
      c.quad(
        q(-0.006, -1, -h * 0.15),
        q(-0.006, 1, -h * 0.15),
        q(-0.006, 1, -h * 0.21),
        q(-0.006, -1, -h * 0.21),
        tint(face, 0.69),
      )
    }
  }
  if (!underside) {
    for (const s of [-1, 1]) {
      const q = (j: number, t: number, z: number) => p(j, s * t, -z)
      c.quad(q(0, 1.003, 0.03), q(n, 1.003, 0.03), q(n, 1.003, thick + h), q(0, 1.003, thick + h), stone)
      c.quad(
        q(0, 1.003, thick + h),
        q(n, 1.003, thick + h),
        q(n, 0.75, thick + h),
        q(0, 0.75, thick + h),
        stone,
      )
      c.quad(q(0, 0.75, thick + h), q(n, 0.75, thick + h), q(n, 0.75, 0), q(0, 0.75, 0), stone)
      if (trim)
        c.quad(
          q(0, 1.004, thick + h - 4),
          q(n, 1.004, thick + h - 4),
          q(n, 1.004, thick + h - 0.22),
          q(0, 1.004, thick + h - 0.22),
          pale,
        )
    }
    c.quad(
      p(0, -0.9, -thick - h + 2),
      p(n, -0.9, -thick - h + 2),
      p(n, 0.9, -thick - h + 2),
      p(0, 0.9, -thick - h + 2),
      tint(stone, 0.73),
    )
  }
  if (rail) {
    for (const s of rail === 2 ? [1, -1] : [rail]) {
      const k = s * 0.932,
        H = Math.min(23, w * 0.355)
      const q = (j: number, dy = 0) => p(j, k, H + dy)
      for (let i = 0; i <= n; i++) {
        const start = p(i, k, -0.35),
          end = q(i)
        const main = i === 0 || i === n || i % 6 === 0
        c.cyl(start, end, main ? 1.58 : 0.75, bronze, 7, main ? 1.21 : 0.66)
        if (main) {
          c.oval(q(i, 1.45), 1.84, 2.67, 1.84, gold, undefined, 8)
          c.cyl(start, p(i, k, 2.6), 2.3, brass, 7, 1.78)
        }
      }
      c.cyl(q(0), q(n), 1.57, brass, 8)
      c.cyl(q(0, 1), q(n, 1), 0.67, gold, 7)
    }
  }
  return { a, b, len }
}

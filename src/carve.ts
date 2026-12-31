import * as T from 'three'
import { v, type V, Y, Z, TAU, offset } from './space.ts'

export const STONE = 0,
  BRASS = 1,
  STEEL = 2,
  LINEN = 3,
  PAPER = 4,
  LIGHT = 5,
  SKIN = 6,
  HAIR = 7,
  WOOD = 8,
  INK = 9,
  GLASS = 10,
  GOLD = 11,
  PLASTER = 12
export type Finish = readonly [hex: number, kind: number]
export type Paint = Finish | number
export const dark: Finish = [0x201f21, STEEL],
  iron: Finish = [0x433d38, STEEL],
  brass: Finish = [0xa8814c, BRASS],
  bright: Finish = [0xe1b873, BRASS],
  ebony: Finish = [0x45352c, WOOD],
  ivory: Finish = [0xfbead1, PAPER],
  onion: Finish = [0xfff4dd, LIGHT],
  lapis: Finish = [0x0e1826, INK]
export function tint(m: Paint, mul: number): Finish {
  const [n, kind] = typeof m === 'number' ? [m, STONE] : m
  const x = (c: number) => Math.max(0, Math.min(255, Math.round((c & 255) * mul)))
  return [(x(n >> 16) << 16) + (x(n >> 8) << 8) + x(n), kind]
}

const primitiveBox = new T.BoxGeometry()
const spheres = new Map<number, T.SphereGeometry>()
const a1 = v(),
  a2 = v(),
  a3 = v(),
  q = new T.Quaternion(),
  m = new T.Matrix4(),
  nm = new T.Matrix3()
const up = v(0, 1, 0)
const temp = v()
type ShapeFn = (u: number, w: number) => V

// Everything fixed to a common parent is carved into one indexed mesh.
// 'pigment' stores sRGB artist swatches plus a small surface identifier.
export class Carve {
  private xyz: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private ix: number[] = []
  private tx = new T.Matrix4()
  private nt = new T.Matrix3()
  readonly material: T.Material
  constructor(material: T.Material) {
    this.material = material
  }
  private vert(p: V, n: V, paint: Paint) {
    const [col, type] = typeof paint === 'number' ? [paint, STONE] : paint
    const t = temp.copy(p).applyMatrix4(this.tx)
    this.xyz.push(t.x, t.y, t.z)
    t.copy(n).applyMatrix3(this.nt).normalize()
    this.normals.push(t.x, t.y, t.z)
    this.colors.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, type)
  }
  place(pos: V, rot: T.Euler | T.Quaternion | undefined, scale: number | V, fn: () => void) {
    const prev = this.tx
    this.tx = prev
      .clone()
      .multiply(
        new T.Matrix4().compose(
          pos,
          rot instanceof T.Euler ? new T.Quaternion().setFromEuler(rot) : rot || new T.Quaternion(),
          typeof scale === 'number' ? v(scale, scale, scale) : scale,
        ),
      )
    this.nt.getNormalMatrix(this.tx)
    fn()
    this.tx = prev
    this.nt.getNormalMatrix(prev)
  }
  add(g: T.BufferGeometry, paint: Paint, pos: V, scale: V, rot?: T.Euler | T.Quaternion) {
    const start = this.xyz.length / 3
    m.compose(pos, rot instanceof T.Euler ? q.setFromEuler(rot) : rot || q.identity(), scale)
    nm.getNormalMatrix(m)
    const p = g.getAttribute('position'),
      norm = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      this.vert(
        a1.fromBufferAttribute(p, i).applyMatrix4(m),
        a2.fromBufferAttribute(norm, i).applyMatrix3(nm),
        paint,
      )
    }
    const idx = g.index
    for (let i = 0; i < (idx ? idx.count : p.count); i++) this.ix.push(start + (idx ? idx.getX(i) : i))
  }
  box(c: V, x: number, y: number, z: number, paint: Paint, rot?: T.Euler | T.Quaternion) {
    this.add(primitiveBox, paint, c, v(x, y, z), rot)
  }
  oval(c: V, x: number, y: number, z: number, paint: Paint, rot?: T.Euler | T.Quaternion, res = 14) {
    if (!spheres.has(res)) spheres.set(res, new T.SphereGeometry(1, res, Math.ceil(res * 0.72)))
    this.add(spheres.get(res)!, paint, c, v(x, y, z), rot)
  }
  rod(p: V, r: V, w: number, d: number, paint: Paint) {
    const dir = r.clone().sub(p)
    const len = dir.length()
    this.box(
      p.clone().lerp(r, 0.5),
      w,
      len,
      d,
      paint,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
  }
  quad(a: V, b: V, c: V, d: V, paint: Paint) {
    const i = this.xyz.length / 3
    const n = a3.crossVectors(a1.subVectors(b, a), a2.subVectors(d, a)).normalize()
    this.vert(a, n, paint)
    this.vert(b, n, paint)
    this.vert(c, n, paint)
    this.vert(d, n, paint)
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // The supplied vertices describe the upper face in winding order.
  block(a: V, b: V, c: V, d: V, h: number, paint: Paint, face: Paint = paint, delta = v(0, -h, 0)) {
    const l = a.clone().add(delta),
      o = b.clone().add(delta),
      p = c.clone().add(delta),
      r = d.clone().add(delta)
    this.quad(a, b, c, d, paint)
    this.quad(d, r, l, a, face)
    this.quad(a, l, o, b, face)
    this.quad(b, o, p, c, face)
    this.quad(c, p, r, d, face)
    this.quad(r, p, o, l, face)
  }
  grid(cols: number, rows: number, point: ShapeFn, paint: Paint, wrap = false) {
    const start = this.xyz.length / 3
    const pts: V[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pts.push(point(i / cols, j / rows))
    const stride = cols + 1
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * stride + i
        const a = pts[k + (i < cols ? 1 : wrap ? 1 - cols : 0)]
        const b = pts[k - (i > 0 ? 1 : wrap ? 1 - cols : 0)]
        const c = pts[k + (j < rows ? stride : 0)],
          d = pts[k - (j > 0 ? stride : 0)]
        this.vert(pts[k], a3.crossVectors(a1.subVectors(a, b), a2.subVectors(c, d)).normalize(), paint)
        if (j < rows && i < cols) {
          const h = k + start
          this.ix.push(h, h + 1, h + stride + 1, h, h + stride + 1, h + stride)
        }
      }
  }
  cyl(p: V, b: V, r: number, paint: Paint, res = 12, r2 = r, caps = true) {
    const dir = b.clone().sub(p).normalize()
    const s = v()
      .crossVectors(dir, Math.abs(dir.z) < 0.88 ? Z : Y)
      .normalize()
    const t = v().crossVectors(dir, s)
    const edge = (u: number, w: number) =>
      p
        .clone()
        .lerp(b, w)
        .addScaledVector(s, Math.cos(TAU * u) * (r + (r2 - r) * w))
        .addScaledVector(t, Math.sin(TAU * u) * (r + (r2 - r) * w))
    this.grid(res, 1, edge, paint, true)
    if (caps) {
      for (let j = 0; j <= 1; j++) {
        const center = j ? b : p,
          n = dir.clone().multiplyScalar(j ? 1 : -1),
          start = this.xyz.length / 3
        this.vert(center, n, paint)
        for (let i = 0; i < res; i++) this.vert(edge((j ? i : -i) / res, j), n, paint)
        for (let i = 0; i < res; i++) this.ix.push(start, start + i + 1, start + 1 + ((i + 1) % res))
      }
    }
  }
  torus(p: V, r: number, thickness: number, paint: Paint, segments = 72, sides = 8, from = 0, to = TAU) {
    this.grid(
      sides,
      segments,
      (u, w) => {
        const rad = r + thickness * Math.cos(TAU * u),
          a = from + (to - from) * w
        return offset(p, rad * Math.cos(a), rad * Math.sin(a), thickness * Math.sin(TAU * u))
      },
      paint,
      true,
    )
  }
  pipe(pts: V[], r: number | ((t: number) => number), paint: Paint, segments = pts.length * 3, sides = 6) {
    const path = new T.CatmullRomCurve3(pts)
    const frames = path.computeFrenetFrames(segments, false),
      centers = path.getSpacedPoints(segments)
    this.grid(
      sides,
      segments,
      (u, w) => {
        const i = Math.round(w * segments),
          d = typeof r === 'number' ? r : r(w)
        return centers[i]
          .clone()
          .addScaledVector(frames.normals[i], d * Math.cos(TAU * u))
          .addScaledVector(frames.binormals[i], d * Math.sin(TAU * u))
      },
      paint,
      true,
    )
  }
  // Axial cross-section around Z. Adjacent stations have distinct normals.
  turn(p: V, profile: [number, number][], paint: Paint, res = 72, from = 0, to = TAU) {
    for (let i = 1; i < profile.length; i++) {
      const [r, z] = profile[i - 1],
        [s, h] = profile[i]
      this.grid(
        res,
        1,
        (u, t) => {
          const a = from + u * (to - from),
            rad = Math.max(0.0001, r + (s - r) * t)
          return offset(p, Math.cos(a) * rad, Math.sin(a) * rad, z + t * (h - z))
        },
        paint,
        to - from > 6.28,
      )
    }
  }
  build(parent?: T.Object3D) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('pigment', new T.Float32BufferAttribute(this.colors, 4))
    g.setIndex(this.ix)
    this.xyz = []
    this.normals = []
    this.colors = []
    this.ix = []
    const mesh = new T.Mesh(g, this.material)
    if (parent) parent.add(mesh)
    return mesh
  }
}
export const e = (x = 0, y = 0, z = 0) => new T.Euler(x, y, z)
export const orient = (dir: V) => new T.Quaternion().setFromUnitVectors(Y, dir.clone().normalize())
export function between(a: V, b: V, c: V, d: V, u: number) {
  return [a.clone().lerp(b, u), c.clone().lerp(d, u)]
}

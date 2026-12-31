import * as T from 'three'
import { v, group, offset, TAU, mod, ease, type V } from '../space.ts'
import { Carve, e, type Finish, tint, type Paint } from '../carve.ts'
import { brass, bronze, gold, pale, METAL, VELVET, type Atelier } from './material.ts'
import { ribbonOrigin, width, length, bars, walkFrame, railPosition, basis, travel } from './knot.ts'

const steel: Finish = [0x637983, METAL],
  side: Finish = [0x283a45, METAL],
  line: Finish = [0xb4e6ee, 8]
function lattice(c: Carve) {
  // The three middle rails and two lip rails all share the same ruled surface.
  for (const t of [-1, -0.5, 0, 0.5, 1]) {
    const x = t * width
    const edge = Math.abs(t) === 1,
      w = edge ? 3.46 : 2.24
    const material = edge ? brass : steel
    const part = (dx: number, z: number, dx1: number, z1: number, m: Paint) => {
      c.grid(1, 3 * bars, (u, j) => railPosition(j * length, x + dx + (dx1 - dx) * u, z + (z1 - z) * u), m)
    }
    for (const s of [-1, 1]) {
      part(-w, s * 2, w, 2 * s, material)
      part(s * w, -2, s * w, 2, edge ? bronze : side)
      if (edge) part(-0.73, s * 2.15, 0.73, s * 2.15, pale)
    }
  }
  for (let j = 0; j < bars; j++) {
    const d = (j * length) / bars
    const point = (s: number, delta: number, h: number) => railPosition(d + delta, s, h)
    for (let k = 0; k < 4; k++) {
      const l = ((k - 2) * width) / 2,
        r = l + width / 2
      for (const s of [-1, 1]) {
        const a = (w: number) => point(w, -2.5, s * 1.89),
          b = (w: number) => point(w, 2.5, s * 1.89)
        c.quad(a(l), a(r), b(r), b(l), k % 3 ? steel : tint(steel, 1.14))
        c.quad(
          point(l, 2.5 * s, -2),
          point(r, 2.5 * s, -2),
          point(r, 2.5 * s, 2),
          point(l, 2.5 * s, 2),
          side,
        )
      }
    }
    for (const t of [-1, 1]) {
      const { p, across, normal } = walkFrame(d)
      const base = p.addScaledVector(across, t * width)
      c.cyl(
        base.clone().addScaledVector(normal, -2.91),
        base.clone().addScaledVector(normal, 2.91),
        1.87,
        j % 4 === 0 ? line : gold,
        6,
      )
    }
  }
}

const copper: Finish = [0xc15a24, METAL],
  dark: Finish = [0x4e241b, METAL]
function clockworkAnt(c: Carve, lead: boolean) {
  const shell = lead ? ([0xf69a32, METAL] as Finish) : copper
  c.oval(v(0, 0, -18), 10.4, 10.1, 14.3, dark, e(0.12, 0, 0), 18)
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.037
    c.oval(v(0, 1.46, -12.2 - i * 3.6), 9.8 * s, 9.32 * s, 6.43, shell, e(0.17), 15)
    c.torus(v(0, 1.29, -14.1 - i * 3.52), 9.65 * s, 0.63, bronze, 20, 4)
  }
  c.oval(v(0, 0.2, -5), 4.7, 4.9, 8, bronze, e(0.12))
  c.oval(v(0, 2, 3.7), 8.5, 9.5, 11.3, shell, e(-0.15), 17)
  c.oval(v(0, 2, 16.2), 5.1, 5.3, 8, dark)
  c.torus(v(0, 2, 15.4), 5.3, 0.9, gold, 18, 5)
  c.oval(v(0, 1, 22.8), 11.31, 10.57, 10.4, shell, e(0.14), 19)
  const glow: Paint = lead ? [0xd5faff, 3] : [0xffdc8e, 8]
  c.oval(v(0, 10.9, 4.9), 2.85, 1.46, 2.85, glow, undefined, 11)
  c.oval(v(0, 10.4, -17.9), 1.36, 1.22, 7.63, lead ? glow : gold, e(0.08), 10)
  for (const s of [-1, 1]) {
    c.oval(v(9.14 * s, 3.4, 26.38), 3.36, 4.5, 4.16, [0x090f1d, VELVET], e(0.5, s * 0.42), 13)
    c.oval(v(11.6 * s, 5.1, 27.36), 0.98, 1.13, 1.13, glow, undefined, 8)
    c.pipe(
      [v(6 * s, -1, 29), v(6.23 * s, -3, 33), v(4 * s, -6, 36), v(2 * s, -7, 35.6)],
      (t) => 2.75 * (1 - t) + 0.35,
      bronze,
      9,
      6,
    )
    const feeler = [
      v(s * 4, 6, 29),
      v(s * 8, 13, 33),
      v(s * 13, 16.1, 37),
      v(s * 18, 11, 43),
      v(s * 21, 8.4, 50),
    ]
    c.pipe(feeler, (t) => 1.41 - 0.65 * t, bronze, 15, 6)
    c.oval(feeler[4], 1.29, 1.34, 1.9, gold, undefined, 7)
    for (const a of [-5, 1, 7]) c.oval(v(7 * s, -1, a), 2.57, 2.99, 2.87, brass, undefined, 9)
  }
}
export function mobius(arch: T.Scene, scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  const frame = group(arch, ribbonOrigin)
  lattice(c)
  const mesh = c.build(frame)
  mesh.name = 'A single edge'
  const swarm = group(scene, ribbonOrigin)
  clockworkAnt(c, false)
  const other = c.build()
  clockworkAnt(c, true)
  const body = c.build()
  const ants = Array.from({ length: 9 }, (_, i) => {
    const ant = i ? other.clone() : body
    swarm.add(ant)
    return ant
  })
  // A unit strut runs along Y. Scale the end balls separately so that the
  // articulations stay circular when a foot steps across the moving web.
  c.cyl(v(), v(0, 1), 1, bronze, 7, 0.68, false)
  const leg = c.build()
  c.oval(v(), 1, 1, 1, copper, undefined, 7)
  const pin = c.build()
  const rods = new T.InstancedMesh(leg.geometry, kit.material, 9 * 6 * 3)
  const joints = new T.InstancedMesh(pin.geometry, kit.material, 9 * 6 * 3)
  for (const m of [rods, joints]) {
    swarm.add(m)
    m.frustumCulled = false
  }
  const mat = new T.Matrix4(),
    q = new T.Quaternion(),
    up = v(0, 1, 0),
    zero = new T.Quaternion()
  let count = 0
  function strut(a: V, b: V, r: number) {
    const dir = b.clone().sub(a)
    const len = dir.length()
    mat.compose(a, q.setFromUnitVectors(up, dir.normalize()), v(r, len, r))
    rods.setMatrixAt(count, mat)
    mat.compose(b, zero, v().setScalar(r * 1.26))
    joints.setMatrixAt(count++, mat)
  }
  function animate(t: number) {
    count = 0
    const stride = length / bars
    for (const [i, ant] of ants.entries()) {
      const d = travel(t, i)
      const phase = d / stride
      const sz = i ? 1.15 : 1.29
      ant.scale.setScalar(sz)
      ant.position.copy(railPosition(d, 0, 16.2 * sz + Math.cos(phase * TAU) * 1.31))
      ant.quaternion.copy(basis(d))
      ant.rotateZ(0.069 * Math.sin(phase * Math.PI))
      const local = (x: number, y: number, z: number) =>
        offset(ant.position.clone(), 0, 0, 0).add(
          v(x, y, z).multiplyScalar(sz).applyQuaternion(ant.quaternion),
        )
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const r = mod(phase + (s > 0 ? 1 : 0) + j, 2),
            f = Math.min(1, Math.max(0, r - 0.5))
          const plant = (j - 1) * 1.17 + 2 * ease(f) - r
          const target = railPosition(d + plant * stride, s * width * 0.5, 3.2 + 9 * Math.sin(f * Math.PI))
          const hip = local(s * 6.8, -1, 6 * j - 5)
          const knee = local(s * (j === 1 ? 25 : 20), 9 + 7 * Math.sin(f * Math.PI), (j - 1) * 18.36 + 3)
          const ankle = target
            .clone()
            .lerp(knee, 0.28)
            .addScaledVector(walkFrame(d).across, s * 4.4)
          strut(hip, knee, 2.09 * sz)
          strut(knee, ankle, 1.49 * sz)
          strut(ankle, target, 1.1 * sz)
        }
    }
    rods.instanceMatrix.needsUpdate = joints.instanceMatrix.needsUpdate = true
  }
  return { animate, mesh, ants }
}

import * as T from 'three'
import { v, Y, type V, ease, mod, clamp } from '../space.ts'
import { Carve, type Paint, e } from '../carve.ts'
import { tailor } from '../figures.ts'
import { passages } from './plan.ts'
import { type Passage, flightAxes } from './masonry.ts'
import { gold, type Atelier, VELVET, brass, marble } from './material.ts'

export type Gravity = 'sky' | 'ceiling' | 'east' | 'west'
// Endpoints are whole treads. A low landing can overhang the last few
// steps, so each gravity frame has different clearance limits.
type Pilgrim = [
  flight: number,
  up: Gravity,
  phase: number,
  size: number,
  side: number,
  first: number,
  last: number,
]
export const people: Pilgrim[] = [
  [0, 'sky', 0.015, 0.96, 0.31, 1, 17],
  [0, 'east', 0.496, 0.9, -0.33, 4, 19],
  [0, 'ceiling', 0.767, 0.881, 0.54, 7, 20],
  [1, 'sky', 0.59, 0.872, 0.36, 1, 12],
  [1, 'ceiling', 0.08, 0.79, -0.43, 7, 14],
  [2, 'sky', 0.37, 0.71, 0.22, 1, 10],
  [3, 'sky', 0.21, 0.79, 0.1, 1, 11],
  [4, 'sky', 0.652, 0.74, 0.29, 1, 10],
  [7, 'sky', 0.48, 0.89, 0.3, 4, 12],
  [7, 'east', 0.77, 0.81, 0.51, 5, 14],
  [1, 'east', 0.14, 0.75, 0.46, 5, 13],
  [9, 'sky', 0.71, 0.79, 0, 1, 8],
  [7, 'ceiling', 0.139, 0.74, -0.28, 8, 16],
  [13, 'sky', 0.261, 0.745, -0.36, 1, 7],
]
// The top and the reverse have matching sawtooth edges. In a different
// gravity frame a riser becomes a tread, and the adjacent tread a wall.
export function footFrame(path: Passage, gravity: Gravity = 'sky', lane = 0) {
  const { step, axis, position } = flightAxes(path),
    h = step.y
  const up =
    gravity === 'ceiling'
      ? v(0, -1, 0)
      : gravity === 'east'
        ? axis
        : gravity === 'west'
          ? axis.clone().negate()
          : v(0, 1, 0)
  const forward = gravity === 'east' || gravity === 'west' ? v(0, 1, 0) : axis
  const cross = v().crossVectors(up, forward).normalize()
  const foot = (j: number) => {
    switch (gravity) {
      case 'sky':
        return position(j + 0.5, lane).addScaledVector(Y, -h * 0.5)
      case 'ceiling':
        return position(j + 0.5, lane).addScaledVector(Y, -2.5 * h)
      case 'east':
        return position(j, lane).addScaledVector(Y, -2.5 * h)
      case 'west':
        return position(j, lane).addScaledVector(Y, -0.5 * h)
    }
  }
  return { up, forward, cross, step, foot }
}
export function walkers(scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  const cloth: Paint = [0x112233, VELVET],
    rust: Paint = [0xb35224, VELVET],
    steel: Paint = [0x354151, 2]
  const mask: Paint = [0x182535, 2],
    ray: Paint = [0xffda89, 3]
  const m = new T.Matrix4()
  function make(count: number) {
    const mesh = c.build()
    const instances = new T.InstancedMesh(mesh.geometry, kit.material, count)
    instances.frustumCulled = false
    scene.add(instances)
    return instances
  }
  function body(robe: Paint) {
    tailor(
      c,
      [
        [-9, 7.5, 5.2],
        [-4, 6.9, 5],
        [1, 5.8, 4.36],
        [10, 7.2, 4.4],
        [14, 8.4, 5],
        [17, 5.4, 4],
        [18, 3, 3],
      ],
      robe,
      14,
      0.07,
    )
    c.cyl(v(0, 14), v(0, 21), 2.5, steel, 9)
    c.cyl(v(0, 0.5), v(0, 1.61), 6.1, brass, 14)
    c.oval(v(0, 23, 1.1), 5.1, 5.74, 5.33, marble, undefined, 11)
    c.oval(v(0, 23, 3.71), 4.71, 4.36, 3.76, mask, undefined, 11)
    c.rod(v(-3.73, 23, 6.33), v(3.72, 23, 6.33), 1, 1, ray)
    c.torus(v(0, 23, -2.89), 7, 0.57, gold, 18, 5)
    c.box(v(0, 9, -4), 8, 12, 4, steel)
    c.box(v(0, 9, -6.17), 3, 10, 1.2, gold)
    c.box(v(0, 9, -7), 1.36, 7, 1, ray)
    for (const s of [-1, 1]) {
      c.oval(v(s * 7.3, 14), 2.9, 3.3, 3.1, robe, undefined, 8)
      c.oval(v(5 * s, 23, 0.4), 1.5, 2.2, 2.33, brass, undefined, 8)
      c.rod(v(s * 4, 1, 3.6), v(s * 6, 15, 3), 1.5, 1, brass)
    }
  }
  body(cloth)
  const bodies = make(people.length - 1)
  body(rust)
  const lead = make(1)
  c.cyl(v(), v(0, 1), 2.53, cloth, 8, 3.06)
  c.cyl(v(0, 0.48), v(0, 0.57), 2.95, steel, 8)
  const legs = make(people.length * 4)
  c.cyl(v(), v(0, 1), 1.95, cloth, 8, 2.64)
  c.cyl(v(0, 0.18), v(0, 0.29), 2.36, brass, 8)
  const arms = make(people.length * 4)
  c.oval(v(0, 1.87, 0.814), 2.47, 2.2, 4.91, cloth, e(0.13), 8)
  c.box(v(0, 1, 1), 4.79, 1.9, 8.67, steel)
  c.box(v(0, 0.98, 5.38), 4.06, 0.93, 0.49, brass)
  const feet = make(people.length * 2)
  c.oval(v(), 2.1, 2.01, 2.33, brass, undefined, 7)
  const hands = make(people.length * 2)
  c.oval(v(), 3, 3, 3, cloth, undefined, 6)
  const joints = make(people.length * 4)
  const contact = new T.InstancedMesh(
    new T.PlaneGeometry(17, 9).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;void main(){gl_FragColor=vec4(.035,.055,.057,.64*exp(-dot(q,q)*17.));}`,
    }),
    people.length * 2,
  )
  contact.frustumCulled = false
  scene.add(contact)
  const spin = new T.Quaternion()
  const scales = v()
  const segment = (asset: T.InstancedMesh, i: number, a: V, b: V, size: number) => {
    const dir = b.clone().sub(a)
    asset.setMatrixAt(
      i,
      m.compose(
        a,
        spin.setFromUnitVectors(Y, dir.clone().normalize()),
        scales.set(size, dir.length() + 0.33 * size, size),
      ),
    )
  }
  const actors = people.map(([which, mode, phase, size, lane, first, last], index) => {
    const path = passages[which],
      { up, forward, cross, foot } = footFrame(path, mode, lane)
    const steps = last - first
    return (t: number) => {
      const period = 2 * (steps + 2)
      const pos = mod(phase * period + t * (1.24 + 0.32 * Math.sin(phase * 44)), period)
      const back = pos >= steps + 2
      const forwardStep = mod(pos, steps + 2),
        k = Math.min(steps, forwardStep)
      const j = first + (back ? steps - k : k)
      const spinAngle = (back ? Math.PI : 0) + Math.PI * ease(forwardStep, steps + 0.15, steps + 1.89)
      const q = new T.Quaternion()
        .setFromRotationMatrix(new T.Matrix4().makeBasis(cross, up, forward))
        .multiply(new T.Quaternion().setFromAxisAngle(Y, spinAngle))
      const delta = (x: number, y: number, z: number) => v(x, y, z).multiplyScalar(size).applyQuaternion(q)
      const stride = Math.sin(j * Math.PI)
      const hip = foot(j).add(delta(0, 29.15 - 1.16 * Math.cos(j * 2 * Math.PI), 0))
      const point = (x: number, y: number, z: number) => delta(x, y, z).add(hip)
      const lean = new T.Quaternion().setFromEuler(e(0.17, 0.085 * stride, 0.04 * stride))
      const pose = m.compose(hip, q.clone().multiply(lean), scales.setScalar(size))
      if (index) bodies.setMatrixAt(index - 1, pose)
      else lead.setMatrixAt(0, pose)
      for (let l = 0; l < 2; l++) {
        const s = l * 2 - 1,
          f = mod(j + l, 2),
          u = clamp(f - 0.5)
        const planted = j - f + 2 * ease(u)
        const step = foot(clamp(planted, first, last))
        const lift = Math.sin(u * Math.PI) * Math.min(size * 12.6, path.b.y - path.a.y)
        step.addScaledVector(up, lift + 0.42 * size).add(delta(s * 3.61, 0, 0))
        const pelvis = point(s * 3.61, 0, 0)
        const ankle = step.clone().add(delta(0, 3.3, 0))
        const knee = pelvis
          .clone()
          .lerp(ankle, 0.51)
          .add(
            delta(0, 2, 3.05 + Math.sqrt(Math.max(0, 218 - (pelvis.distanceTo(ankle) / size) ** 2 * 0.25))),
          )
        const number = index * 2 + l
        segment(legs, number * 2, ankle, knee, size)
        segment(legs, number * 2 + 1, knee, pelvis, size)
        feet.setMatrixAt(number, m.compose(step, q, scales.setScalar(size)))
        const base = foot(clamp(Math.round(planted), first, last))
          .addScaledVector(up, 0.29)
          .add(delta(s * 3.61, 0, 0))
        contact.setMatrixAt(number, m.compose(base, q, scales.setScalar(size * clamp(1 - lift / 10))))
        const swing = (planted - j) * (back ? -1 : 1)
        const shoulder = point(7.46 * s, 14, 2.05)
        const elbow = point(s * 9, 2, 2 - 5 * swing)
        const wrist = point(s * 10, -8 + Math.abs(swing) * 3, 7 - 9 * swing)
        segment(arms, number * 2, elbow, shoulder, size)
        segment(arms, number * 2 + 1, wrist, elbow, size)
        hands.setMatrixAt(number, m.compose(wrist, q, scales.setScalar(size)))
        joints.setMatrixAt(number * 2, m.compose(knee, q, scales.setScalar(size)))
        joints.setMatrixAt(number * 2 + 1, m.compose(elbow, q, scales.setScalar(0.84 * size)))
      }
    }
  })
  return (t: number) => {
    actors.forEach((a) => a(t))
    for (const b of [contact, bodies, lead, legs, arms, feet, hands, joints])
      b.instanceMatrix.needsUpdate = true
  }
}

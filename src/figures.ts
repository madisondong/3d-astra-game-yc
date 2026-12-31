import * as T from 'three'
import {
  Carve,
  type Finish,
  type Paint,
  LINEN,
  HAIR,
  SKIN,
  GOLD,
  STEEL,
  e,
  ivory,
  orient,
  tint,
} from './carve.ts'
import { group, v, TAU, offset, mod, random, F, Y, clamp, ease } from './space.ts'
import { COUNT, EDGE, route } from './stairs.ts'
import { type Station } from './arcades.ts'

export const coat: Finish = [0x242327, LINEN],
  shadeCloth: Finish = [0x14171b, LINEN],
  linen: Finish = [0xd5c3a5, LINEN],
  skin: Finish = [0xb87849, SKIN],
  hair: Finish = [0x191515, HAIR],
  apron: Finish = [0xd59020, LINEN],
  stitch: Finish = [0xffca63, LINEN],
  shoe: Finish = [0x221d19, STEEL]
export type Contour = [y: number, width: number, depth: number, cx?: number, cz?: number]
export function tailor(
  c: Carve,
  contours: Contour[],
  mat: Paint,
  n = 10,
  waves = 0,
  freq = 4,
  from = 0,
  to = TAU,
) {
  c.grid(
    n,
    contours.length - 1,
    (u, t) => {
      const a = from + (to - from) * u
      const [h, w, d, x = 0, z = 0] = contours[Math.round((contours.length - 1) * t)]
      const f =
        1 +
        waves *
          (Math.sin(a * freq + t * 1.7) * 0.55 +
            0.35 * Math.sin(a * freq * 2 - 3 * t) +
            0.15 * Math.cos(a * freq * 3 + t))
      return v(x + w * f * Math.sin(a), h, z + d * f * Math.cos(a))
    },
    mat,
    to - from > 6.27,
  )
}
function smallBody(
  c: Carve,
  color: Paint,
  action: 'carry' | 'rest' | 'work' | 'reach',
  metal = false,
  hero = false,
) {
  const dark = tint(color, 0.82)
  tailor(
    c,
    [
      [24, 11, 7],
      [26, 11.5, 7.3],
      [45, 8.5, 6],
      [51, 7, 5],
      [62, 9, 6],
      [66, 7, 5],
      [68, 2, 3],
    ],
    color,
    10,
    0.09,
  )
  c.cyl(v(0, 64), v(0, 70), 3, skin, 7)
  c.oval(v(0, 72, 1.8), 4.4, 5.3, 4.8, skin, undefined, 8)
  c.oval(v(0, 74, 0.2), 5.25, 5.56, 5.2, hair, undefined, 10)
  c.oval(v(1.3, 75.8, 2), 4.6, 3.64, 4.3, hair, undefined, 8)
  c.oval(v(0, 71, 6), 0.88, 1.16, 1.6, skin, undefined, 5)
  c.cyl(v(0, 49, 0), v(0, 51, 0), 7.8, hero ? apron : dark, 10)
  if (hero) {
    tailor(
      c,
      [
        [24, 12, 8],
        [49, 8, 6],
        [64, 9, 7],
      ],
      apron,
      12,
      0.08,
      4,
      -1.62,
      1.62,
    )
    for (const s of [-1, 1]) {
      c.rod(v(s * 4, 49, -5.2), v(s * 6, 66, -4), 1.5, 1.5, apron)
      c.rod(v(0, 49, -6), v(s * 5, 33, -8), 1.7, 1.35, apron)
    }
  }
  for (const s of [-1, 1]) {
    const shoulder = v(7 * s, 62),
      elbow = v(9 * s, 48)
    const wrist = v(10 * s, 36, 3)
    if (action === 'carry') {
      elbow.set(s * 10, 51, 3)
      wrist.set(s * 7.4, 53, 12)
    }
    if (action === 'work') {
      elbow.set(s * 10, 50, 4)
      wrist.set(s * 5, 45, 14)
    }
    if (action === 'reach' && s === 1) {
      elbow.set(s * 8, 60, 13)
      wrist.set(s * 5, 63, 24)
    }
    c.oval(shoulder, 3.4, 3.95, 4, color, undefined, 6)
    c.cyl(shoulder, elbow, 3.6, color, 7, 2.7, false)
    c.oval(elbow, 2.87, 3.3, 2.7, dark, undefined, 6)
    c.cyl(elbow, wrist, 2.96, color, 7, 1.85)
    c.oval(wrist, 1.78, 2.5, 1.98, skin, undefined, 6)
  }
  if (action === 'carry') {
    c.box(v(0, 55, 11.2), 18, 17, 1, metal ? [0xcd7721, GOLD] : ivory, e(-0.19, 0, 0.068))
    if (metal) {
      c.box(v(0, 55, 11.9), 15.6, 14.8, 0.3, [0xe79534, GOLD], e(-0.19, 0, 0.068))
      c.torus(v(0, 55, 12.55), 4, 0.65, [0x713817, LINEN], 14, 4)
    }
  }
}

export function extras(parent: T.Group, material: T.Material, stations: Station[]) {
  const c = new Carve(material),
    rand = random(58)
  for (const { p, scale, angle, side } of stations) {
    const rot = side ? new T.Euler(0, angle, -Math.PI / 2, 'ZYX') : e(0, angle)
    c.place(p, rot, scale, () => {
      smallBody(c, rand() > 0.42 ? coat : shadeCloth, side ? 'reach' : rand() > 0.42 ? 'work' : 'rest')
      for (const s of [-1, 1]) {
        c.cyl(v(s * 4, 2, s * 3), v(s * 4, 31), 2.4, shadeCloth, 6, 3.9)
        c.oval(v(s * 4, 2, 3 + s * 3), 2.64, 2.45, 5.5, shoe, undefined, 6)
      }
    })
  }
  return c.build(parent)
}

// Both feet are planted at discrete contacts. Between two contacts
// each boot follows its own swing arc while the coat moves continuously.
export const copperTime = (t: number) => ((t - 38) * COUNT) / 16 + 3 * EDGE - 1.5
// Project the stride into the drawing first. A jump along the lens ray
// at the hidden join must never make a walker turn to face the camera.
export function bearing(pos: number, lane: number, direction: number) {
  const a = route(pos - 0.64, lane),
    b = route(pos + 0.64, lane)
  const dx = b.x / -b.z - a.x / -a.z
  const dy = b.y / b.z - a.y / a.z
  return Math.atan2(dx * direction, dy * direction * 0.9)
}
export function march(parent: T.Group, material: T.Material) {
  const actors: ((t: number) => void)[] = []
  for (const [i, offsetStep] of [0, 18, 39, 7, 23, 42].entries()) {
    const direction = i < 3 ? 1 : -1,
      lane = i === 0 ? -0.33 : i < 3 ? -0.38 : 0.39
    const person = group(parent)
    const c = new Carve(material)
    smallBody(c, i === 0 ? [0x38261b, LINEN] : i % 2 ? shadeCloth : coat, 'carry', i === 0, i === 0)
    const body = c.build(person)
    const legs = [-1, 1].map((s) => {
      c.cyl(v(), v(0, 1), 3.64, shadeCloth, 8, 4.1)
      const upper = c.build(person)
      c.cyl(v(0, 0.012), v(0, 1), 3.21, shadeCloth, 8, 3.7)
      const lower = c.build(person)
      c.oval(v(0, 2.1, 2.1), 3.3, 2.4, 6.5, shoe, e(-0.056), 8)
      c.box(v(0, 0.6, 2), 5.7, 1.1, 11.2, shadeCloth)
      const foot = c.build(person)
      return { s, upper, lower, foot }
    })
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 st;void main(){float r=length(st-.5);gl_FragColor=vec4(.045,.04,.071,(1.-smoothstep(.09,.49,r))*.52);}`,
      }),
    )
    parent.add(shadow)
    actors.push((t: number) => {
      const pos = copperTime(t) * direction + offsetStep,
        point = route(pos, lane)
      const yaw = bearing(pos, lane, direction)
      const scale = (-point.z / F) * (0.837 + (i === 0 ? 0.04 : 0) + Math.sin(i * 14) * 0.041)
      person.position.copy(point)
      person.scale.setScalar(scale)
      const roll = Math.sin(pos * Math.PI)
      const stride = mod(pos, 1)
      body.position.y = 0.92 * Math.sin(stride * 2 * Math.PI)
      body.rotation.set(0.061, yaw + 0.052 * roll, 0.022 * roll, 'YXZ')
      const spin = new T.Quaternion().setFromAxisAngle(Y, yaw)
      for (const { s, upper, lower, foot } of legs) {
        const f = mod(pos + (s === -1 ? 0 : 1), 2)
        const u = clamp(f - 0.5)
        const gap = 2 * ease(u) - f
        const local = v(s * 3.85, Math.sin(u * Math.PI) * 6.4, 18.4 * gap * direction).applyQuaternion(spin)
        local.y += clamp(gap * 2, -1, 1) * 2.4 + 1.25
        const knee = v(
          4 * s,
          22 + local.y * 0.5,
          3.7 + gap * 5.9 * direction + Math.sin(u * Math.PI) * 5,
        ).applyQuaternion(spin)
        const hip = v(4 * s, 39, 0).applyQuaternion(spin)
        const ankle = offset(local, 0, 2)
        for (const [obj, a, b] of [
          [upper, knee, hip],
          [lower, ankle, knee],
        ] as const) {
          obj.position.copy(a)
          obj.quaternion.copy(orient(b.clone().sub(a)))
          obj.scale.y = a.distanceTo(b) + 1.1
        }
        foot.position.copy(local)
        foot.rotation.set(0, yaw, 0)
      }
      shadow.position.copy(offset(point, -9 * scale, 2.5, 4 * scale))
      shadow.scale.set(45 * scale, 28 * scale, 1)
      shadow.rotation.set(-1.15, 0.17, -0.16)
    })
  }
  return (t: number) => actors.forEach((a) => a(t))
}

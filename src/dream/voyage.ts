import { Euler, Matrix4, Quaternion, type PerspectiveCamera } from 'three'
import { v, mix, ease, mod, gate, clamp, type V } from '../space.ts'
import { section } from './anatomy.ts'
import { ribbonOrigin, railPosition, travel, walkFrame } from './knot.ts'
import { mnemosyne } from './coil.ts'

export interface View {
  target: V
  range: number
  yaw: number
  pitch: number
  roll?: number
  mount?: Quaternion
  focal?: number
  focus?: number
  night?: boolean
  aperture?: number
  next?: View
}
export const TOUR = 96
export const mirrorCentre = v(519, 555, 114)
export const R = Math.PI / 180
export const MIN_APERTURE = 2.08
export function view(camera: PerspectiveCamera, shot: View, ratio: number) {
  const { target, range, yaw, pitch } = shot
  const focal = shot.focal ?? MIN_APERTURE
  camera.quaternion.setFromEuler(new Euler(-pitch, yaw, shot.roll || 0, 'YXZ'))
  if (shot.mount) camera.quaternion.premultiply(shot.mount)
  camera.position
    .set(0, 0, range * focal)
    .applyQuaternion(camera.quaternion)
    .add(target)
  camera.aspect = ratio
  camera.fov = (2 * Math.atan(0.5 / focal)) / R
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export const chapters = [
  { id: 'dreamer', name: 'The Dreamer', time: 0, point: v(0, 590, 0), radius: 0 },
  { id: 'time', name: 'The Hourglass', time: 10, point: v(40, 754, 211), radius: 97 },
  { id: 'gravity', name: 'Three Gravities', time: 19.7, point: v(-101, 570, 237), radius: 138 },
  { id: 'water', name: 'The Perpetual Mill', time: 27, point: v(-396, 247, 329), radius: 191 },
  { id: 'loop', name: 'One Surface', time: 40, point: ribbonOrigin, radius: 212 },
  { id: 'mirror', name: 'The Observer', time: 56, point: mirrorCentre, radius: 171 },
  { id: 'infinity', name: 'The Infinite Pair', time: 70.8, point: mnemosyne, radius: 87 },
]
export const indexAt = (t: number) => chapters.reduce((k, c, i) => (mod(t, TOUR) >= c.time ? i : k), 0)
export const cityTime = (t: number) => (t >= 72 ? t - TOUR : t)

// seconds, centre, frame height, yaw, pitch, roll in degrees, focus offset,
// minimum frame width. Narrow screens widen the lens only where necessary.
const approach = [
  [0, 0, 605, 0, 1280, -2.6, 1.1, 0, 0, 1510],
  [5, 0, 614, 5, 1210, 1.4, 0, 0, 0, 1460],
  [8, 14, 652, 60, 1005, 4.6, -2, 1, 0, 1070],
  [11, 72, 781, 177, 432, 8, -2.6, 3, -14, 465],
  [14.4, 39, 758, 213, 204, 1.3, 3.8, 1, -8, 184],
  [16.3, 22, 754, 206, 221, -5.6, 4.4, 0, -8, 198],
  [18, -1, 796, 178, 316, -11, 5, -5, -1, 287],
  [20, -60, 711, 201, 438, -9, -2, -12, 0, 335],
  [22.6, -97, 551, 249, 328, 5, -5, -18, 0, 258],
  [24.2, -118, 520, 260, 260, 11, -0.6, -8, 0, 211],
  [26, -170, 408, 252, 364, 15, 8, 0, 0, 294],
  [28.6, -470, 282, 349, 304, 5, 3, 3, -11, 253],
  [30, -440, 238, 310, 352, 2, 2, 1, -28, 337],
  [32.4, -392, 251, 292, 480, 3, 4, 0, 0, 429],
  [37.5, -380, 252, 301, 526, 8, 6, 0, -15, 446],
  [39.8, -412, 335, 240, 627, 5, 2, 0, 0, 466],
  [42.4, -541, 734, 66, 733, -4, -4, 0, -34, 467],
  [44.3, -556, 760, 61, 655, -6, -2, 1, -35, 435],
  [47, -638, 653, 120, 235, -10, -4, 6, 0, 188],
  [48.6, -648, 661, 140, 154, -7, -6, 10, 0, 153],
  [50.8, -560, 755, 167, 121, 9, -6, 8, 0, 128],
  [52.4, -524, 793, 171, 157, 15, -2, 4, 0, 148],
  [53.8, -425, 825, 88, 454, 5, 2, -3, -20, 377],
  [56.4, 26, 706, 30, 945, -5, 2, -4, -15, 1138],
  [59, 398, 579, 82, 767, -16, 2, -1, -119, 784],
  [62, 511, 523, 114, 540, -19, 4, 0, -137, 441],
  [65, 519, 553, 114, 383, -10, 1, 0, -154, 370],
  [67, 519, 555, 114, 255, -12, -2, 0, -158, 260],
  [68.65, 519, 555, 114, 157, -13.64, -3.7, 0, -158, 141],
  [72, 519, 555, 114, 104, -13.64, -3.7, 0, -158, 78],
]
const beyond = [
  [68.65, -2, 589, 0, 1195, -11, 4, -8, 0, 1512],
  [72, 0, 578, 0, 988, -7, 3, -3, 0, 1250],
  [76, 0, 588, 0, 911, -1, 1, 0, 0, 1186],
  [81, 0, 566, 12, 847, 6, -3, 0, -30, 1162],
  [84.65, 38, 592, 29, 728, 12, 3, 2, -45, 997],
  [87.55, 12, 539, 137, 542, 5, 2, 2, -107, 683],
  [90, 0, 497, 198, 287, -1.5, 1, 0, -77, 283],
  [91, 0, 497, 198, 205, 0, 0, 0, -77, 189],
  [94, 0, 497, 198, 78, 0, 0, 0, -77, 70],
]
const home = [
  [90.4, 0, 592, 0, 1540, -3.9, 1.8, 1, 0, 1650],
  [94, 0, 601, 0, 1328, -3.1, 1.4, 0, 0, 1560],
  approach[0].map((x, i) => (i ? x : TOUR)),
]

function lens(table: number[][], t: number, aspect: number, night = false): View {
  const value = (column: number) => section(table, t, column)
  const narrow = ease(aspect, 1.1, 0.6)
  // Near-square windows need room for the lattice to pass the edge as
  // the opening camera sways. Keep the close-ups at their intended scale.
  const inset = night ? 0 : ease(value(9), 1060, 1420) * ease(aspect, 1.43, 1.22) * ease(aspect, 0.51, 0.84)
  const range = Math.max(value(4), (value(9) * (1 + 0.05 * narrow + 0.087 * inset)) / aspect)
  const lift = night ? 0 : ease(range, 1400, 2570) * ease(1 / aspect, 1.03, 1.73) * 355
  return {
    target: v(value(1) - lift * 0.043 - 16 * inset, value(2) - lift, value(3)),
    range,
    yaw: value(5) * R,
    pitch: value(6) * R,
    roll: value(7) * R,
    focus: range * MIN_APERTURE + value(8),
    night,
  }
}
export function hero(aspect = 16 / 9) {
  return lens(approach, 0, aspect)
}
export function antTarget(t: number, i = 6) {
  return railPosition(travel(t, i), 0, 18).add(ribbonOrigin)
}
// Ride in the ant's moving frame. The camera, the treads and all six feet
// agree on local up even as the ant steps onto the underside of the arch.
// A wider lens keeps the eye clear of the other branch of the crossing.
export function ride(t: number, i: number, aspect: number): View {
  const { p, normal, direction, across } = walkFrame(travel(t, i))
  const target = p.add(ribbonOrigin).addScaledVector(normal, 19).addScaledVector(direction, 5)
  const eye = target
    .clone()
    .addScaledVector(normal, 1)
    .addScaledVector(direction, -0.69)
    .addScaledVector(across, 0.46)
  const mount = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye, target, normal))
  const range = Math.max(128, 105 / aspect)
  return { target, range, yaw: 0, pitch: 0, focal: 148 / range, mount }
}
export function shotAt(t: number, aspect = 16 / 9): View {
  t = mod(t, TOUR)
  if (t < 72) {
    const shot = lens(approach, t, aspect)
    if (t >= 44.3 && t <= 53.8) {
      const follow = gate(t, 44.3, 47.3, 52.1, 53.8)
      shot.target.lerp(antTarget(t), follow)
    }
    if (t > 68.65) {
      shot.aperture = ease(t, 68.65, 72)
      shot.next = lens(beyond, t, aspect, true)
    }
    return shot
  }
  if (t < 94) {
    const shot = lens(beyond, t, aspect, true)
    if (t > 90.4) {
      shot.aperture = ease(t, 90.4, 94)
      shot.next = lens(home, t, aspect)
    }
    return shot
  }
  return lens(home, t, aspect)
}

export function preset(index: number, aspect: number) {
  const times = [0, 15.3, 22, 34, 43.5, 62.9, 77]
  const a = shotAt(times[index] ?? 0, aspect)
  if (index === 2) {
    a.roll = 0
    a.range = Math.max(a.range, 426)
    a.focus = undefined
  }
  if (index === 5) {
    a.yaw = -0.209
    a.target.set(519, 522, 114)
  }
  if (index === 6) {
    a.yaw = 0
    a.roll = 0
  }
  return a
}
function depthOffset(v: View) {
  return v.focus === undefined ? 0 : v.focus - v.range * (v.focal ?? MIN_APERTURE)
}
export function interpolate(a: View, b: View, k: number, boarding?: Quaternion): View {
  const range = Math.exp(mix(Math.log(a.range), Math.log(b.range), k))
  // A rightward pan between two close details needs enough clearance
  // to pass the intervening towers, also when the trip is reversed.
  const travel = clamp(a.target.distanceTo(b.target) * 0.66 - Math.min(a.range, b.range) * 0.3, 0, 687)
  const height = range + Math.sin(k * Math.PI) * travel
  const focal = mix(a.focal ?? MIN_APERTURE, b.focal ?? MIN_APERTURE, k)
  let mount: Quaternion | undefined
  if (a.mount || b.mount) {
    // Choose the shorter arc once at boarding. The moving frame can cross
    // 180 degrees while the camera is still easing onto its shoulder.
    const base = boarding ?? b.mount ?? new Quaternion()
    mount = (a.mount?.clone() ?? new Quaternion()).slerp(base, k)
    if (boarding && b.mount) {
      const turn = boarding.clone().invert().multiply(b.mount)
      mount.multiply(new Quaternion().slerp(turn, k))
    }
  }
  return {
    target: a.target.clone().lerp(b.target, k),
    range: height,
    focal,
    mount,
    pitch: mix(a.pitch, b.pitch, k),
    yaw: mix(a.yaw, b.yaw, k),
    roll: mix(a.roll || 0, b.roll || 0, k),
    night: b.night,
    focus: height * focal + mix(depthOffset(a), depthOffset(b), k),
  }
}

import type { PerspectiveCamera, Quaternion } from 'three'
import { v, clamp, ease, mix, mod, TAU } from '../space.ts'
import {
  TOUR,
  R,
  preset,
  hero,
  interpolate,
  shotAt,
  cityTime,
  indexAt,
  ride,
  chapters,
  type View,
} from './voyage.ts'
import { millPoint, dropAt } from './course.ts'
import { travel, walkFrame } from './knot.ts'

export const primary = [
  '',
  'Reverse time',
  'Turn gravity',
  'Follow a drop',
  'Follow an ant',
  'Enter the mirror',
  'Enter the city',
]
const safe = (shot: View) => {
  const dest = shot.next && (shot.aperture ?? 0) > 0.35 ? shot.next : shot
  return { ...dest, target: dest.target.clone(), next: undefined, aperture: 0 }
}
function dissolve(from: View, to: View, p: number, aspect: number) {
  const start = from.night ? 90.4 : 68.65,
    end = from.night ? 94 : 72
  const first = shotAt(start, aspect)
  if (p <= 0.53) return interpolate(from, first, ease(p, 0, 0.53))
  const lens = shotAt(mix(start, end - 0.000001, (p - 0.53) / 0.47), aspect)
  return { ...lens, next: to }
}
type Journey = { from: View; elapsed: number; span: number; boarding?: Quaternion }
export class Pilot {
  aspect = 16 / 9
  reduced = false
  index = 0
  film = false
  frozen = false
  playhead = 0
  seconds = 3.9
  direction = 1
  frame = hero()
  goal = hero()
  changed = false
  gravity = 0
  tracking = false
  private ant = 0
  private move?: Journey
  private free = false
  get moving() {
    return (
      !!this.move ||
      (this.free &&
        (this.frame.target.distanceTo(this.goal.target) > 0.01 ||
          Math.abs(this.frame.range - this.goal.range) > 0.01 ||
          Math.abs(this.frame.yaw - this.goal.yaw) + Math.abs(this.frame.pitch - this.goal.pitch) >
            0.00002))
    )
  }
  get travelTime() {
    return this.film ? this.playhead : this.seconds
  }
  get worldTime() {
    return this.film ? cityTime(this.playhead) : this.seconds
  }
  get action() {
    return this.tracking
      ? 'Stop following'
      : this.index === 1 && this.direction < 0
        ? 'Run forward'
        : primary[this.index]
  }
  resize(aspect: number) {
    this.aspect = aspect
    if (this.film) {
      this.frame = shotAt(this.playhead, aspect)
      return
    }
    if (this.free) {
      this.goal.range = clamp(this.goal.range, 123, this.maxZoom)
      return
    }
    const next = preset(this.index, aspect)
    if (this.gravity) next.roll = (-this.gravity * Math.PI) / 2
    this.goal = next
    this.frame = safe(this.tracking ? this.track() : next)
    this.move = undefined
  }
  get maxZoom() {
    return Math.max(2300, 1800 / this.aspect)
  }
  get minZoom() {
    return this.frame.night ? 82 : this.index === 5 ? 106 : this.index === 4 ? 94 : 151
  }
  private travel(to: View, seconds = 1.42) {
    const from = safe(this.frame)
    this.goal = to
    const mirror = !!from.night !== !!to.night
    if (this.reduced) {
      if (to.roll === -TAU) to.roll = 0
      this.frame = safe(to)
      this.move = undefined
    } else this.move = { from, elapsed: 0, span: mirror ? 3.54 : seconds, boarding: to.mount }
  }
  choose(i: number, immediate = false) {
    this.resumeExploring()
    this.index = mod(i, chapters.length)
    this.free = false
    this.tracking = false
    this.gravity = 0
    this.changed = this.index !== 0
    const to = preset(this.index, this.aspect)
    if (immediate) {
      this.frame = to
      this.goal = safe(to)
      this.move = undefined
    } else this.travel(to)
  }
  act(antIndex?: number) {
    if (this.index === 1) {
      this.direction *= -1
      this.frozen = false
      return
    }
    if (this.index === 2) {
      const to = preset(2, this.aspect)
      this.gravity = (this.gravity + 1) % 3
      to.roll = (-this.gravity * Math.PI) / 2
      if (!this.gravity) to.roll = -TAU
      this.travel(to, 1.18)
      this.free = false
    } else if (this.index === 3 || this.index === 4) {
      this.tracking = !this.tracking
      if (this.tracking) {
        this.frozen = false
        this.ant = antIndex ?? this.nearestAnt()
      }
      this.free = false
      this.travel(this.tracking ? this.track() : preset(this.index, this.aspect), 1.32)
    } else if (this.index === 5 || this.index === 6) this.choose(this.index + 1)
  }
  // Prefer the front face of the track when entering the ride from the menu.
  private nearestAnt() {
    let best = -Infinity,
      winner = 0
    for (let i = 0; i < 9; i++) {
      const { p, normal } = walkFrame(travel(this.seconds, i))
      const rank = normal.z + p.z / 210 - (0.35 * this.direction * p.y) / 250
      if (rank > best) {
        best = rank
        winner = i
      }
    }
    return winner
  }
  private track(): View {
    const t = this.seconds
    if (this.index === 3) {
      // Average along the stream to round off the five sharp corners. Holding
      // depth steady across the optical fold keeps the chase camera continuous.
      const p = v()
      for (let i = -4; i <= 4; i++) {
        const { point } = dropAt(t + i * 0.075)
        p.add(v(point.x, point.y, 307))
      }
      const target = p.multiplyScalar(1 / 9).lerp(millPoint, 0.32)
      const range = Math.max(337, 268 / this.aspect)
      return { target, range, yaw: 0.022, pitch: 0.052, focus: range * 2.08 - 28 }
    }
    return ride(t, this.ant, this.aspect)
  }
  start(t = 0, play = true) {
    this.film = true
    this.frozen = !play
    this.tracking = this.free = false
    this.move = undefined
    this.gravity = 0
    this.direction = 1
    this.seek(t)
  }
  seek(t: number) {
    this.playhead = clamp(t, 0, TOUR - 0.001)
    this.index = indexAt(this.playhead)
    this.frame = shotAt(this.playhead, this.aspect)
  }
  resumeExploring() {
    if (!this.film) return
    this.frame = safe(this.frame)
    this.seconds = this.frame.night ? this.playhead : this.worldTime
    this.film = false
    this.frozen = this.frozen || this.reduced
    this.free = this.changed = true
    if (this.frame.night) this.index = 6
    else if (this.index === 6) this.index = this.playhead > 90 ? 0 : 5
    this.goal = safe(this.frame)
  }
  grab() {
    this.resumeExploring()
    if (this.free && !this.move) return
    this.move = undefined
    this.tracking = false
    this.goal = safe(this.frame)
    this.frame = safe(this.goal)
    this.free = true
    this.changed = true
  }
  orbit(dx: number, dy: number) {
    this.grab()
    this.goal.yaw = clamp(this.goal.yaw - dx * 1.57, -0.657, 0.657)
    this.goal.pitch = clamp(this.goal.pitch + dy * 1.18, -0.36, 0.445)
  }
  pan(camera: PerspectiveCamera, dx: number, dy: number) {
    this.grab()
    const p = this.goal.target
    p.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 0), -dx * this.goal.range)
    p.addScaledVector(v().setFromMatrixColumn(camera.matrixWorld, 1), dy * this.goal.range)
    p.clamp(v(-720, this.frame.night ? 185 : -363, -117), v(723, this.frame.night ? 918 : 1130, 363))
  }
  zoom(camera: PerspectiveCamera, ratio: number, x: number, y: number) {
    this.grab()
    const old = this.goal.range,
      now = clamp(old * ratio, this.minZoom, this.maxZoom)
    const amount = 1 - now / old
    this.pan(camera, -x * amount, y * amount)
    this.goal.range = now
    this.goal.focus = undefined
  }
  // Aim for the drifting pose while flying in so that releasing the
  // camera at the end of a journey doesn't snap it to a different angle.
  private idle() {
    const frame = safe(this.goal)
    if (this.frozen || this.reduced) return frame
    const p = this.seconds
    if (!this.index) {
      frame.yaw = (Math.sin(p * 0.182) * 3.1 - 1.1) * R
      frame.pitch = (1.1 + Math.sin(p * 0.17) * 1.2) * R
      frame.range *= 1 - 0.025 * Math.sin(p * 0.255)
    } else if (this.index !== 2) frame.yaw += 0.029 * Math.sin(p * 0.318)
    return frame
  }
  step(dt: number) {
    const actual = this.frozen ? 0 : dt * this.direction
    if (this.film) {
      if (!this.frozen) this.seek(mod(this.playhead + actual, TOUR))
      return
    }
    this.seconds += actual
    const next = this.tracking ? this.track() : this.free ? this.goal : this.idle()
    if (this.move) {
      this.move.elapsed += dt
      const { from, span, elapsed } = this.move,
        k = clamp(elapsed / span)
      this.frame =
        !!from.night === !!next.night
          ? interpolate(from, next, ease(k), this.move.boarding)
          : dissolve(from, next, k, this.aspect)
      if (k >= 1) {
        this.move = undefined
        if (next.roll === -TAU) next.roll = this.goal.roll = 0
        this.frame = safe(next)
      }
    } else if (this.free) {
      const k = this.reduced ? 1 : 1 - Math.exp(-dt * 15)
      const a = this.frame
      a.target.lerp(next.target, k)
      a.yaw = mix(a.yaw, next.yaw, k)
      a.pitch = mix(a.pitch, next.pitch, k)
      a.range = mix(a.range, next.range, k)
      a.focus = next.focus ?? a.range * (a.focal ?? 2.08)
    } else if (this.tracking || !this.frozen) this.frame = next
  }
}

import { mod, clamp, PERIOD, TAU } from './space.ts'
import { duration, signature, inPage, type Stroke } from './mark.ts'
import { signTime } from './direction.ts'

export const timestamp = (seconds: number) => {
  const n = Math.max(0, Math.floor(seconds))
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}

export function unwrapAngle(previous: number, next: number) {
  return Math.atan2(Math.sin(next - previous), Math.cos(next - previous))
}

export const rimSeconds = (angle: number) => (angle * 20) / TAU

export class Player {
  private absolute = 0
  speed = 1
  paused = false
  holding = false
  stroke: Stroke = signature()
  private previous: Stroke | null = null
  private recordedAt = Infinity
  get memory() {
    return this.absolute >= this.recordedAt ? this.previous : null
  }
  drawing: Stroke | null = null
  recordingTime = 0
  get t() {
    return mod(this.absolute, PERIOD)
  }
  get reel() {
    return this.absolute
  }
  get playing() {
    return !this.paused && !this.holding && !this.drawing
  }
  reset(reduced = false) {
    this.absolute = 0
    this.paused = reduced
    this.speed = 1
    this.previous = null
    this.recordedAt = Infinity
    this.stroke = signature()
    this.holding = false
    this.drawing = null
  }
  private set(t: number) {
    if (!Number.isFinite(t)) return
    // Remember the completed gesture once, even when a drag spans the seam.
    if (Math.floor(t / PERIOD) > Math.floor(this.absolute / PERIOD)) {
      this.previous = this.stroke
      this.recordedAt = Math.floor(t / PERIOD) * PERIOD
    }
    this.absolute = t
  }
  seek(t: number) {
    this.set(this.absolute - this.t + clamp(t, 0, PERIOD - 0.0001))
  }
  wind(seconds: number) {
    this.set(this.absolute + seconds)
  }
  advance(seconds: number) {
    if (this.playing) this.wind(this.speed * seconds)
  }
  startStroke(x: number, y: number, now: number) {
    if (!inPage(x, y)) return false
    this.drawing = [{ x, y, t: 0 }]
    this.recordingTime = now
    this.seek(signTime)
    return true
  }
  point(x: number, y: number, now: number) {
    const a = this.drawing
    if (!a || !inPage(x, y)) return
    const tail = a[a.length - 1],
      t = (now - this.recordingTime) / 1000
    if (Math.hypot(tail.x - x, tail.y - y) < 0.0017 && t - tail.t < 0.047) return
    if (a.length >= 4096) return
    // A pointer at rest sends no events. Hold its position until the next
    // movement, or interpolation would slowly erase every hesitation.
    if (t - tail.t > 0.082) a.push({ ...tail, t: t - 0.012 })
    if (a.length < 4096) a.push({ x, y, t: Math.max(tail.t, t) })
  }
  finishStroke() {
    const raw = this.drawing
    if (!raw) return
    if (raw.length > 1) this.stroke = raw
    this.drawing = null
    this.seek(17.91)
    this.speed = 1
  }
  // A mark of any duration fits the guided shot. The raw clock is retained
  // separately so the far printer can replay the unscaled timing.
  visibleTime() {
    return this.drawing ? Infinity : (this.t - signTime) * Math.max(1, duration(this.stroke) / 3.15)
  }
}

import { H, W, ease, gate, mix, mod, PERIOD, v, TAU } from './space.ts'
import { route } from './stairs.ts'
import { copperTime } from './figures.ts'
import { bubbleAt } from './ink.ts'

export const handView = v(74, 184, 704)
export const chapters = [
  { title: 'The press hall', at: 0 },
  { title: 'The gold stroke', at: 14.48 },
  { title: 'The handoff', at: 23.9 },
  { title: 'The ascent', at: 37.9 },
  { title: 'The impression', at: 62.9 },
]
export function chapterAt(t: number) {
  return chapters.reduce((last, c, i) => (t + 1e-8 >= c.at ? i : last), 0)
}
export const contact = [25, 27.5] as const
export const signTime = 14.65
export const turn = (t: number) => ease(t, 30, 34.28) * (1 - ease(t, 35.43, 36.28))

export function direction(time: number) {
  const t = mod(time, PERIOD)
  const chase = gate(t, 0.72, 4.22, 8.88, 11.34)
  const view = gate(t, 11.31, 14.25, 34.54, 36.31)
  const drawing = gate(t, 11.33, 14.39, 18.84, 24.29)
  const roll = turn(t)
  const stair = gate(t, 35.55, 37.65, 54.1, 56.69)
  const chasePress = gate(t, 54.12, 56.74, 57.53, 61.64)
  const align = gate(t, 56.65, 62.36, 74.81, 79.48)
  const dive = gate(t, 69.73, 75.1, 75.1, 79.99)
  const focus = gate(t, 38.82, 45.25, 50.27, 53.83)
  const drift = gate(t, 0, 8, 10.39, 11.52)
  const b = bubbleAt(t)
  let x = W / 2,
    y = H / 2,
    z = 1
  function frame(tx: number, ty: number, tz: number, f: number) {
    x = mix(x, tx, f)
    y = mix(y, ty, f)
    z = mix(z, tz, f)
  }
  frame(908, 447, 1.049, drift)
  frame(1106 + (b.x - 1106) * 0.55, 259 + (b.y - 195) * 0.52, 1.873, chase)
  frame(836, 470.5, 1.006, view)
  frame(664, 469.5, 3.32, drawing)
  frame(1101, 273, 1.14, roll)
  const endRoll = gate(t, 33.67, 35.43, 35.61, 36.31)
  frame(1034, 283, 1.61, endRoll)
  const climber = route(copperTime(t), -0.33)
  const sx = W / 2 - (1360 * climber.x) / climber.z,
    sy = H / 2 + (1360 * climber.y) / climber.z
  frame(
    356 + (sx - 356) * 0.179 * focus,
    420 + 12 * focus + (sy - 416) * 0.066 * focus,
    2.31 + 0.207 * focus,
    stair,
  )
  frame(1047, 653, 2.21, chasePress)
  frame(836, 470.5, 1, align)
  const through = ease(t, 74.45, 79.2)
  frame(mix(1008, 1141, through), mix(259, 217, through), 3.69, dive)
  const angle = TAU * 0.25 * roll + 0.207 * dive * Math.sin((t - 69.71) * 0.66)
  const eye = handView.clone().multiplyScalar(view)
  const breath = gate(t, 0, 3.6, 4.5, 6.32)
  eye.x += 17 * breath
  eye.y += 2.8 * breath
  eye.z += 14 * breath
  const clear = gate(t, 30.5, 35.57, 35.81, 36.71)
  const come = gate(t, 11.44, 14.01, 35.54, 36.04)
  const size = mix(0.2105, 1, come)
  const stage = {
    x: mix(133 + 404 * 0.2105, 836, come),
    y: mix(852 - 410 * 0.2105, H / 2, come),
    size,
    visible: t <= 35.79 || t >= 76.19,
    studio: t > 13.56 && t < 35.79,
  }
  const lean = gate(t, 11.37, 12.28, 12.95, 14.24)
  x += (stage.x - 836) * 0.48 * lean
  y += (stage.y - 470.5) * 0.26 * lean
  return {
    t,
    x,
    y,
    zoom: z,
    angle,
    eye,
    stage,
    align,
    drift,
    view,
    drawing,
    roll,
    stair,
    chasePress,
    dive,
    clear,
    immerse: ease(t, 73.78, 75.04),
    rim: 1 - gate(t, 11.45, 13.38, 77.02, 79.73),
    glow: gate(t, 34.83, 35.49, 35.91, 36.51),
    wing: gate(t, 56.65, 62.36, 74.81, 79.48),
  }
}
export type Direction = ReturnType<typeof direction>

export function lensZoom(d: Direction, aspect: number) {
  const fit = Math.min(1.08, (aspect * H) / W)
  return d.zoom * mix(fit, Math.min(1, aspect), d.drawing)
}

// Reserve room for the toolbar on short, wide screens. The offset is
// expressed in the rotating lens basis, so both floors stay in view.
export function frameControls(d: Direction, aspect: number, bottom: number) {
  if (bottom <= 0) return
  const hold = gate(d.t, 19.1, 23.44, 30.1, 33.36)
  const upright = gate(d.t, 31.28, 34.07, 34.69, 35.51)
  const pad = Math.min(0.198, bottom)
  if (hold > 0) {
    const current = lensZoom(d, aspect)
    const target = Math.min(current, 1.14 - pad * 1.47)
    d.zoom *= mix(1, target / current, hold)
    d.y += hold * Math.max(0, 440 - ((0.5 - pad) * H) / target)
  }
  if (upright > 0) {
    d.x += upright * Math.max(0, 421 - ((0.5 - pad) * H) / lensZoom(d, aspect))
  }
}

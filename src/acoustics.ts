import { gate } from './space.ts'

export const cues = [11.61, 16.87, 22.58, 26.91, 29.35, 33.74, 35.23, 54.1, 57.71, 60.14, 71.04, 74.42]

export function roomMix(t: number) {
  const near = gate(t, 0, 4.3, 9.4, 14.5)
  const stage = gate(t, 10, 16, 33, 37)
  const stairs = gate(t, 34, 38, 52, 55)
  const close = gate(t, 53, 55.8, 59, 65)
  const gain = [
    0.64 - 0.26 * stage - 0.31 * stairs + 0.29 * close,
    0.48 + 0.32 * near - 0.22 * stage - 0.17 * stairs,
  ]
  const pan = [0.26 - 0.64 * stage - 0.09 * close, 0.37 - 0.32 * near - 0.53 * stage]
  return { gain, pan }
}
export function flutter(i: number) {
  return {
    pan: (i % 2 ? 1 : -1) * 0.33,
    rate: 0.9 + (i % 3) * 0.082,
    offset: i % 2 ? 2.02 : 0,
    length: 1.91,
  }
}

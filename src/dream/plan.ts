import { v, type V } from '../space.ts'
import type { Passage } from './masonry.ts'

const stairs = (a: number[], b: number[], n: number, w: number, rail = 0, underside = false): Passage => ({
  a: v(...a),
  b: v(...b),
  n,
  w,
  rail,
  underside,
})
// Width is measured across, never along the diagonal. An open underside lets
// the figures carry their own local up direction around the switchback.
export const passages = [
  stairs([-180, 405, 278], [-18, 707, 203], 21, 70, -1, true), // pilgrim
  stairs([15, 707, 197], [-103, 931, 128], 16, 60, 0, true), // crossing
  stairs([-129, 931, 118], [-49, 1080, 39], 12, 48, -1), // roof
  stairs([-177, 405, 246], [-298, 636, 81], 16, 54, 1), // western arcade
  stairs([-298, 636, 80], [-195, 849, 116], 15, 47), // archive return
  stairs([-171, 851, 92], [-232, 1001, 3], 11, 43), // oculus
  stairs([20, 708, 192], [167, 812, 112], 10, 43), // bridge to the eye
  stairs([93, 190, 263], [-40, 443, 143], 18, 68, 1, true), // inverted bridge
  stairs([-26, 443, 143], [120, 668, 97], 16, 54, -1), // jaw
  stairs([239, 22, 292], [97, 190, 262], 14, 73, 0),
  stairs([252, 86, 85], [134, 332, 35], 18, 55, -1),
  stairs([12, 188, 230], [123, 331, 46], 14, 36), // inner spiral
  stairs([-281, 31, 114], [-139, 234, 54], 15, 51, 1),
  stairs([-157, 233, 68], [-209, 396, 181], 12, 52),
  stairs([316, 12, 107], [245, 131, -22], 10, 42),
  stairs([-198, 573, -32], [-134, 705, -115], 10, 41),
  stairs([-13, 561, -48], [-104, 752, -170], 14, 50),
  stairs([100, 803, -6], [37, 960, -52], 12, 46),
]
export const hallTarget = v(0, 708, 180)
export const islandTarget = v(12, 99, 123)
export const clockPoint = v(53, 755, 182)
export const treePoint = v(74, 974, 39)
export const archivePoint = v(-154, 760, 6)
export const pupil = v(249, 825, 42)
export const skyGate = v(-146, 548, 113)
export const bulb = v(0, 0, 0)
export function pitchOf(path: Passage) {
  const d = path.b.clone().sub(path.a)
  return (Math.atan2(Math.abs(d.y), Math.hypot(d.x, d.z)) * 180) / Math.PI
}
export const mid = (a: V, b: V) => a.clone().lerp(b, 0.5)

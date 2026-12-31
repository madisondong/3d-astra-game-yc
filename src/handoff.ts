import * as T from 'three'
import { group, v, at, offset, midpoint, TAU, Y, ease, mix, type V } from './space.ts'
import { type Etching } from './ground.ts'
import { printer } from './portrait.ts'
import { grip, looseHand, stylus } from './hands.ts'
import { Brush, leaf } from './leaf.ts'
import { studio } from './bench.ts'
import { type Direction, signTime } from './direction.ts'
import { pointAt, duration } from './mark.ts'

export const stageScale = 0.07
export function inFrame(p: V, obj: T.Object3D) {
  return p.clone().sub(obj.position).applyQuaternion(obj.quaternion.clone().invert()).divide(obj.scale)
}
export function exchange(scene: T.Scene, ink: Etching, mark: Brush) {
  const stage = group(scene, v(), stageScale)
  const shop = group(stage)
  studio(shop, ink.material)
  const first = printer(stage, ink.material, true),
    second = printer(shop, ink.material, false)
  const sender = first.root,
    receiver = second.root
  const left = 5.72,
    right = 5.11
  sender.position.set(-404, -410, 0)
  sender.scale.setScalar(left)
  receiver.position.set(679, 199, 0)
  receiver.rotation.z = Math.PI * 0.5
  receiver.scale.setScalar(right)
  const page = leaf(stage, ink, mark)
  const giver = grip(stage, ink.material, left, 1, true)
  const assist = grip(stage, ink.material, left * 0.95)
  const taker = grip(shop, ink.material, right, -1)
  const other = looseHand(receiver, ink.material, 1)
  const brush = stylus(stage, ink.material)
  other.position.set(-14.61, 53.08, 8.87)
  other.rotation.set(-0.06, 0.31, -0.47)
  function update(shot: Direction, strokeTime?: number) {
    const { t, eye, stage: art } = shot
    stage.visible = art.visible
    // The wipe and roller meshes share this texture with the handoff.
    // Seeking straight here must work even if the writer was never drawn.
    if (!stage.visible) {
      mark.show(Infinity)
      return
    }
    const distance = stageScale / art.size
    stage.position.copy(eye).add(at(art.x, art.y, distance))
    shop.visible = art.studio
    const rollT = t >= 76 ? t - 80 : t
    const lift = ease(rollT, 11.02, 13.94)
    const offer = ease(rollT, 18.67, 24),
      take = ease(rollT, 21.32, 25),
      release = ease(rollT, 27.5, 30),
      withdraw = ease(rollT, 29, 35)
    const breath = Math.sin((t * TAU) / 4)
    page.mesh.position.set(
      mix(-336, mix(-172, -34, offer), lift) + withdraw * 145,
      mix(-216, mix(1, 130, offer), lift) + withdraw * 84 + breath * 1.1,
      mix(-53, 9, lift) + withdraw * 98,
    )
    page.mesh.scale.set(163, 163, 163)
    page.mesh.rotation.set(
      -0.14 + 0.22 * withdraw,
      -0.18 + (1 - lift) * 1.12,
      0.032 - 0.053 * offer - 0.73 * withdraw - (1 - lift) * 1.043,
    )
    page.mesh.visible = lift > 0.05
    const rot = page.mesh.quaternion
    const write = strokeTime ?? rollT - signTime
    mark.show(write)
    const end = duration(mark.points)
    const pen = pointAt(mark.points, Math.min(write, end))
    const pull = 1 - ease(rollT, 18.21, 19.36)
    const ready = ease(rollT, 12.47, 14.62)
    const point = page.at(pen.x, pen.y)
    point.z += 0.8 + (1 - ready) * 34 + (1 - pull) * 16
    brush.position.copy(point)
    brush.quaternion.setFromUnitVectors(Y, v(-0.83, -0.42, 0.43).normalize())
    brush.visible = rollT > 12.56 && rollT < 19.1
    giver.curl(ready * pull)
    const hold = offset(point, -29, -15, 16)
    const rightGrip = midpoint(page.at(0.012, 0.646), v(-219, -86, 65), release)
    const a = midpoint(v(-329, -174, 26), midpoint(rightGrip, hold, pull), lift)
    const palm = giver.place(a, rot, 0.082 - 0.79 * release + 0.18 * pull - 0.96 * (1 - lift))
    const b = midpoint(
      v(-421, -176, -65),
      midpoint(page.at(0.065, 0.965), v(-229, -26, -93), release),
      lift,
    )
    const support = assist.place(b, rot, -0.092 - 0.89 * release - 1.01 * (1 - lift))
    const grab = taker.place(midpoint(v(235, 78, -26), page.at(0.993, 0.23), take), rot, -0.04)
    first.pose({
      waist: v(1.3 + 5 * lift + 2 * offer - 4 * release, 63.4 + 0.19 * breath, 0),
      lean: 0.028 + 0.053 * lift + 0.145 * offer - 0.154 * release,
      tilt: 0.015,
      yaw: mix(2.73, 2.25, lift),
      look: mix(2.21, 1.64, lift) + 0.197 * offer,
      nod: mix(-0.09, 0.29, lift) - 0.514 * offer + 0.13 * release,
      stance: [v(9 + 7.4 * lift, 0, 1), v(-8 - 4.36 * lift, 0, -2)],
      wrists: [inFrame(palm, sender), inFrame(support, sender)],
      poles: [v(-0.33, -0.51, 1), v(0.04, -1, -0.6)],
    })
    second.pose({
      waist: v(8.21, 63.6 + 0.11 * breath, 0),
      lean: 0.159 - 0.15 * withdraw,
      tilt: 0.018,
      yaw: -1.12,
      look: -1.295,
      nod: -0.69 + 0.04 * breath + 0.1 * withdraw,
      twist: 0.091,
      stance: [v(-9, 0, 0), v(14, 0, -4)],
      wrists: [inFrame(grab, receiver), other.position],
      poles: [v(0.33, -1, -0.35), v(-1, 0.36, 1)],
    })
  }
  return { stage, shop, first, second, page, update }
}

import * as T from 'three'
import { type Etching } from './ground.ts'
import { Brush, leaf } from './leaf.ts'
import { group, v, at, offset, gate, mix, Y, ease } from './space.ts'
import { Carve, brass, ebony } from './carve.ts'
import { printer } from './portrait.ts'
import { grip, stylus } from './hands.ts'
import { inFrame } from './handoff.ts'
import { type Direction } from './direction.ts'
import { duration, pointAt, type Stroke } from './mark.ts'

export function echoCamera(d: Direction, memory: Stroke | null) {
  if (!memory) return 0
  const rest = Math.min(9.18, Math.max(6.04, duration(memory) + 2.84))
  const watch = gate(d.t, 0.42, 1.94, rest, Math.max(rest + 2.14, 9.24))
  d.x = mix(d.x, 612, watch)
  d.y = mix(d.y, 272, watch)
  d.zoom = mix(d.zoom, 6.32, watch)
  return watch
}

// A physical workshop is present from the first frame. The first lap
// passes it at a distance. On later laps the camera catches its painter.
export function otherSide(world: T.Group, ink: Etching) {
  const station = group(world, at(588, 334, 1.32), 1.17)
  const c = new Carve(ink.material)
  c.box(v(35, -5), 151, 9, 65, 0x716451)
  c.box(v(35, -11, -87), 146, 8, 236, 0x62574a)
  c.box(v(35, 0.02), 156, 2, 68, 0xcfbea6)
  for (const x of [-26, 8, 67, 92]) {
    c.rod(v(x, -8, 14), v(x, -76, -268), 7.4, 9, 0x61584d)
    c.rod(v(x, -12, 7), v(x, -31, -84), 9, 10, 0x847366)
  }
  for (const x of [23, 65]) {
    c.box(v(x, 43, -6), 3, 86, 5, ebony)
    c.rod(v(x, 1, -23), v(x, 48, -6), 2, 2, ebony)
  }
  c.box(v(44, 45), 59, 3, 10, ebony)
  c.box(v(44, 71, -3), 56, 55, 4, ebony)
  c.box(v(44, 98, -2), 57, 3, 7, ebony)
  c.cyl(v(44, 94, 3), v(44, 99, 3), 1.74, brass, 10)
  c.build(station)
  const stroke = new Brush()
  const proof = leaf(station, ink, stroke)
  proof.mesh.position.set(44, 71, 1.1)
  proof.mesh.scale.set(49, 49, 46)
  const artist = printer(station, ink.material, true, false)
  const s = 1.12
  artist.root.position.set(0, 1, 16)
  artist.root.scale.setScalar(s)
  const right = grip(station, ink.material, s, 1, true),
    left = grip(station, ink.material, s)
  const brush = stylus(station, ink.material)
  brush.scale.setScalar(s / 5.72)
  brush.quaternion.setFromUnitVectors(Y, v(-0.8, -0.46, 0.51).normalize())
  right.curl(1)
  const q = new T.Quaternion()
  return (time: number, memory: Stroke | null) => {
    if (memory && stroke.points !== memory) stroke.set(memory)
    const t = time - 2.01
    const end = duration(stroke.points)
    const finish = Math.min(77, Math.max(9.35, end + 3.8))
    const engaged = memory ? gate(time, 0.44, 1.97, Math.max(6.74, Math.min(end + 2.58, 76.8)), finish) : 0
    stroke.show(memory && time < finish ? t : -1)
    const u = pointAt(stroke.points, t)
    const p = v(24, 45, 12).lerp(proof.at(u.x, u.y), engaged)
    brush.position.copy(p)
    const reach = ease(p.x, 20, 64)
    const a = right.place(offset(p, -6.1, -3.6, 3.92), q, 0.26)
    const b = left.place(v(21, 49, 1.91), q, 0.34)
    artist.pose({
      waist: v(4.62 + 5 * reach, 63.52 - 0.43 * reach, 0),
      lean: 0.11 + 0.26 * reach,
      tilt: 0.08,
      yaw: 2.44,
      look: 2.09,
      nod: 0.19 - 0.02 * (p.y - 65),
      stance: [v(10, 0, -1), v(-8, 0, 2)],
      wrists: [inFrame(a, artist.root), inFrame(b, artist.root)],
      poles: [v(0.3, -0.85, 0.72), v(-0.31, -1, -0.58)],
    })
  }
}

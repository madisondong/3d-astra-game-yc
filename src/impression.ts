import * as T from 'three'
import { v, TAU, midpoint, at, F, W, H, group, mix, ease, framing } from './space.ts'
import { Carve } from './carve.ts'
import { type Etching } from './ground.ts'
import { printer } from './portrait.ts'
import { grip, holdingRight } from './hands.ts'
import { Brush, leaf } from './leaf.ts'
import { plate } from './paper.ts'
import { inFrame } from './handoff.ts'
import { arch, fascia, type Bay, drying, workshop, type Station } from './arcades.ts'
import { type Direction } from './direction.ts'
import { duration, pointAt, type Stroke } from './mark.ts'
import { extras } from './figures.ts'

const printFrame = { w: 1364, h: 1024, x: 752, y: 476 }
const center = v(-34, 16, 0)
const span = 986,
  height = 902,
  skew = 0.116

// A brief closer look at the smaller print, then follow the visitor's
// own stroke through the texture. Ease the camera across quick gestures.
export function followMark(d: Direction, stroke: Stroke) {
  const t = d.t
  if (t < 65.54 || t > 75.4) return
  const approach = ease(t, 65.54, 68.38) * (1 - ease(t, 69.74, 72.67))
  const trace = ease(t, 69.74, 72.49) * (1 - ease(t, 73.81, 75.4))
  let x = 0,
    y = 0
  const end = duration(stroke)
  for (let i = -8; i <= 8; i++) {
    const point = pointAt(stroke, end * (mix(0.29, 0.94, ease(t, 69.74, 74.36)) + i * 0.021))
    x += point.x / 17
    y += point.y / 17
  }
  const tx = W * 0.5 + center.x + span * (x - 0.5) + skew * height * (0.5 - y)
  const ty = H * 0.5 - center.y + height * (y - 0.5)
  d.x = mix(mix(d.x, 625, approach), tx, trace * 0.87)
  d.y = mix(mix(d.y, 539, approach), ty, trace * 0.87)
  d.zoom = mix(d.zoom, 2.92, approach)
}

// Express the outer city's projective transform in the same coordinates as
// the UV border of the proof. The right-hand masonry continues across it.
export function alignCity(world: T.Group, f: number) {
  world.matrixAutoUpdate = false
  if (f === 0) {
    world.matrix.identity()
    world.matrixWorldNeedsUpdate = true
    return
  }
  const sx = (0.953 * span) / printFrame.w,
    sy = (0.891 * height) / printFrame.h
  const x = center.x + 0.0235 * span + (W / 2 - printFrame.x) * sx
  const y = center.y + height * 0.0015 + (printFrame.y - H / 2) * sy
  world.matrix.set(
    mix(1, sx, f),
    f * skew * sy,
    (-(x + skew * (y - center.y)) * f) / F,
    0,
    0,
    mix(1, sy, f),
    (-y * f) / F,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
  )
  world.matrixWorldNeedsUpdate = true
}

function annex(parent: T.Group, material: T.Material) {
  const c = new Carve(material)
  const stations: Station[] = []
  // These bays are outside the first camera's gate and emerge as the
  // printing plate contracts. Their stair runs lead back into the spiral.
  const p: Bay = (u, y, z) => {
    const a = u * 0.146
    return at(
      1384 + u * 133,
      906 - y - 72 * Math.sin(a * 1.3) - u * u * 3.9,
      1.213 - u * 0.044 - z * 0.0012,
    )
  }
  for (let row = -3; row < 4; row++) {
    const floor = row * 241
    for (let i = 0; i < 10; i++) {
      arch(
        c,
        p,
        i,
        i + 1,
        floor,
        232,
        63,
        0,
        94,
        { wall: 0x7f736a, crown: 0xb8a891, reveal: 0x443f3e },
        2,
        0.116,
      )
      fascia(c, p, i, i + 1, floor - 15, floor, 24, 213, 0x786e63, 0xd7bb93)
      fascia(c, p, i, i + 1, floor, floor + 232, -196, 5, 0x302f34)
      if (row !== 0 && i % 3 === 1) {
        drying(c, p(i + 0.06, floor + 130, -6), p(i + 1.85, floor + 130, -6), 6, 54, 0, v(0, -1, 0), 0.24)
        workshop(c, p(i + 0.56, floor, 9), 0.97, 0)
        stations.push({ p: p(i + 0.19, floor, 9), angle: 1.32, scale: 0.86 })
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 23; i++) {
      const u = 1.7 + i * 0.2,
        y = i * 10.5 + j * 244 - 70
      const a = p(u, y, 84),
        b = p(u + 0.2, y, 84),
        d = p(u + 0.2, y, 34),
        r = p(u, y, 34)
      c.block(a, b, d, r, 44, 0xddc9a7, 0x958a7e)
      if (i % 8 === 4) stations.push({ p: midpoint(a, d), angle: 1.41, scale: 0.91 })
    }
  }
  c.build(parent)
  extras(parent, material, stations)
}

function poseHolding(
  actor: ReturnType<typeof printer>,
  left: ReturnType<typeof grip>,
  right: ReturnType<typeof holdingRight>,
  page: ReturnType<typeof leaf>,
  lift: number,
  close: boolean,
  breath: number,
) {
  const q = page.mesh.quaternion
  const a = left.place(page.at(0.012, close ? 0.61 : 0.71), q, 0.29)
  const b = right.place(page.at(0.991, close ? 0.74 : 0.75), q, 0.18)
  actor.pose({
    waist: v(0, 63.24, 0),
    lean: 0.045,
    tilt: -0.032,
    yaw: close ? 2.47 : 2.68,
    look: close ? 2.57 : 2.18,
    nod: 0.248 - 0.204 * lift + breath * 0.009,
    twist: -0.088,
    stance: [v(10, 0, 2), v(-11, 0, -0.83)],
    wrists: [inFrame(b, actor.root), inFrame(a, actor.root)],
    poles: [v(0.23, -1, 0.56), v(-0.69, -1, 0.48)],
  })
}

export function impression(scene: T.Scene, world: T.Group, edge: T.Object3D, ink: Etching, mark: Brush) {
  const fine = new Brush()
  fine.width = 0.411
  const wing = group(world)
  annex(wing, ink.material)
  wing.visible = false
  const inset = group(scene, at(0 + W / 2, H / 2, 0.321), 0.321)
  const miniature = printer(inset, ink.material, true)
  const small = 4.86
  miniature.root.position.set(-507, -516, 0)
  miniature.root.scale.setScalar(small)
  const tinyLeft = grip(inset, ink.material, small, 1),
    tinyRight = holdingRight(inset, ink.material, small)
  const inside = leaf(inset, ink, fine)
  inside.mesh.position.set(-363, -92, -54)
  inside.mesh.scale.set(207, 174, 210)
  inside.mesh.rotation.set(-0.022, 0.04, -0.076)
  poseHolding(miniature, tinyLeft, tinyRight, inside, 1, false, 0)
  const c = new Carve(ink.material)
  c.block(
    v(-1704, -477, -423),
    v(-248, -477, -251),
    v(406, -477, 486),
    v(-1409, -477, 500),
    54,
    0xb7a792,
    0x7c6a53,
  )
  c.build(inset)
  inset.visible = false
  const rig = group(scene, at(W / 2, H / 2, 0.244), 0.244)
  const actor = printer(rig, ink.material, true)
  const unit = 32.35
  actor.root.position.set(-753, -2778, 232)
  actor.root.scale.setScalar(unit)
  const left = grip(rig, ink.material, unit * 0.76, 1),
    right = holdingRight(rig, ink.material, unit * 0.88)
  const page = leaf(rig, ink, fine)
  const mesh = page.mesh
  mesh.material.transparent = true
  mesh.material.depthWrite = true
  mesh.material.forceSinglePass = true
  mesh.renderOrder = 7
  const attr = mesh.geometry.getAttribute('position')
  for (let i = 0; i < attr.count; i++) {
    attr.setX(i, attr.getX(i) + ((skew * height) / span) * attr.getY(i))
    attr.setZ(i, 0)
  }
  mesh.geometry.computeVertexNormals()
  page.uniforms.align.value = 1
  rig.visible = false
  const target = plate(1800, 1350, 2)
  const nested = plate(652, 489)
  const smallest = plate(264, 198)
  const virtualCamera = new T.PerspectiveCamera(40, 1, 8, 12500)
  framing(virtualCamera, printFrame.w, printFrame.h, printFrame.x, printFrame.y, H / printFrame.h)
  let cached: unknown
  function develop(renderer: T.WebGLRenderer, force = false) {
    if (!force && mark.points === cached) return
    const last = renderer.getRenderTarget()
    const shown = scene.children.filter((o) => o.visible)
    const oldEdge = edge.visible
    for (const obj of shown) obj.visible = false
    world.visible = inset.visible = true
    edge.visible = false
    wing.visible = false
    alignCity(world, 0)
    fine.set(mark.points)
    inside.uniforms.inked.value = 0
    inside.uniforms.proof.value = null
    for (const rt of [smallest, nested, target]) {
      renderer.setRenderTarget(rt)
      renderer.render(scene, virtualCamera)
      inside.uniforms.inked.value = 1
      inside.uniforms.proof.value = rt.texture
    }
    renderer.setRenderTarget(last)
    page.uniforms.proof.value = target.texture
    page.uniforms.inked.value = 1
    cached = mark.points
    world.visible = inset.visible = false
    edge.visible = oldEdge
    for (const obj of shown) obj.visible = true
  }
  function pose(t: number, amount: number, enter = 0) {
    const lift = ease(t, 57.44, 63.63)
    const breath = Math.sin((t * TAU) / 5)
    const p = page.mesh
    p.position.copy(center)
    p.position.y -= (1 - lift) * (974 + breath * 2.2)
    p.position.x += (1 - lift) * 188
    p.rotation.set(-0.49 * (1 - lift), 0.18 * (1 - lift), 0.14 * (1 - lift))
    p.scale.set(span, height, height)
    // The left and right grips also inherit the small shear of the paper.
    const a = page.at(0.012 + ((0.5 - 0.56) * skew * height) / span, 0.56)
    const b = page.at(0.986 + ((0.5 - 0.737) * skew * height) / span, 0.737)
    const q = p.quaternion
    const wristA = left.place(a, q, 0.31)
    const wristB = right.place(b, q, -0.09)
    actor.pose({
      waist: v(0, 63.51, 0),
      lean: 0.027,
      tilt: -0.023,
      yaw: 3.21,
      look: 3.12,
      nod: 0.248 - 0.249 * lift + breath * 0.008,
      twist: -0.047,
      stance: [v(10, 0, 2), v(-11, 0, -0.83)],
      wrists: [inFrame(wristB, actor.root), inFrame(wristA, actor.root)],
      poles: [v(-0.18, -1, 0.23), v(-0.55, -1, 0.27)],
    })
    page.uniforms.immerse.value = enter
    page.uniforms.raw.value = enter
    page.uniforms.thin.value = enter
    alignCity(world, amount)
    rig.visible = t >= 56 && t < 75.2
    wing.visible = amount > 0.005
    rig.position.x = -0.244 * 1063 * (1 - ease(t, 56, 61.1))
  }
  return { rig, actor, page, inside, inset, wing, develop, pose, target }
}

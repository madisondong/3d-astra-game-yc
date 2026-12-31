import * as T from 'three'
import { W, H, v, group, framing, type V } from './space.ts'
import { etching } from './ground.ts'
import { galleryWorld, makeProscenium } from './arcades.ts'
import { machinery, wheelR } from './press.ts'
import { makeRibbon, plate } from './paper.ts'
import { inkworks } from './ink.ts'
import { Intaglio } from './finish.ts'
import { exchange } from './handoff.ts'
import { impression, followMark } from './impression.ts'
import { Shadows } from './shadows.ts'
import { Brush } from './leaf.ts'
import { extras, march } from './figures.ts'
import { staircase } from './stairs.ts'
import { echoCamera, otherSide } from './echo.ts'
import { type Stroke } from './mark.ts'
import { direction, lensZoom, frameControls } from './direction.ts'
import { motes, paperFlight } from './air.ts'

export function makeEngine(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.info.autoReset = false
  const scene = new T.Scene()
  scene.background = new T.Color(0x202532)
  const camera = new T.PerspectiveCamera(40, 1, 8, 12500)
  const ink = etching()
  const finish = new Intaglio(ink, innerWidth < 580 ? 0 : 2)
  const world = group(scene)
  const stations = galleryWorld(world, ink.material)
  const edge = makeProscenium(world, ink.material)
  const mechanism = machinery(world, ink.material)
  staircase(world, ink.material)
  const inkfall = inkworks(world, ink)
  extras(world, ink.material, stations)
  const updateMarch = march(world, ink.material)
  const paper = makeRibbon(world, ink)
  function mechanics(t: number, eye?: V) {
    mechanism.update(t)
    inkfall.update(t, eye)
    updateMarch(t)
    ink.uniforms.tick.value = t
  }
  mechanics(0)
  const capture = new T.PerspectiveCamera(40, 1, 8, 12500)
  framing(capture, W, H)
  edge.visible = false
  const one = plate(736, 414),
    two = plate(1584, 891, 2)
  for (const target of [one, two]) {
    renderer.setRenderTarget(target)
    renderer.render(scene, capture)
    renderer.setRenderTarget(null)
    paper.apply(target.texture)
  }
  one.dispose()
  edge.visible = true
  const shadows = new Shadows(ink, innerWidth < 740 ? 960 : 1536)
  const mark = new Brush()
  const handoff = exchange(scene, ink, mark)
  const print = impression(scene, world, edge, ink, mark)
  const drift = motes(world)
  const pages = paperFlight(scene, handoff.shop, ink, mark)
  const far = otherSide(world, ink)
  let width = 1,
    height = 1,
    bottom = 0
  function resize(w: number, h: number, toolbar = 0) {
    bottom = toolbar
    width = w
    height = h
    renderer.setSize(w, h, false)
    finish.size(w, h)
  }
  let developed: unknown
  function develop() {
    if (developed === mark.points) return
    const old = ink.uniforms.distant.value
    ink.uniforms.distant.value = 0
    shadows.clear()
    mechanics(1.8)
    drift(1.8)
    far(0, null)
    print.develop(renderer, true)
    ink.uniforms.distant.value = old
    developed = mark.points
  }
  function draw(time: number, strokeTime?: number, memory: Stroke | null = null) {
    renderer.info.reset()
    const d = direction(time),
      t = d.t,
      aspect = width / height
    echoCamera(d, memory)
    followMark(d, mark.points)
    frameControls(d, aspect, bottom)
    const zoom = lensZoom(d, aspect)
    framing(camera, width, height, d.x, d.y, zoom, d.angle, d.eye)
    if (t >= 55 && t < 76) develop()
    ink.uniforms.distant.value = d.view
    mechanics(t, d.eye)
    drift(t)
    far(t, memory)
    handoff.update(d, strokeTime)
    pages(d, aspect, zoom)
    edge.visible = d.rim > 0
    edge.position.set(0, -117 * (1 - d.rim), 365 * (1 - d.rim))
    print.pose(t, d.align, d.immerse)
    shadows.clear()
    if (d.stage.studio && d.stage.visible)
      shadows.expose(renderer, scene, handoff.stage, handoff.stage.position, 79, v(0.39, 0.82, -0.72))
    finish.draw(renderer, scene, camera)
  }
  const ray = new T.Raycaster()
  function findPage(nx: number, ny: number) {
    if (!handoff.page.mesh.visible || !handoff.stage.visible) return null
    ray.setFromCamera(new T.Vector2(nx, ny), camera)
    const uv = ray.intersectObject(handoff.page.mesh, false)[0]?.uv
    return uv || null
  }
  function wheel() {
    const c = mechanism.flywheel.localToWorld(v()).project(camera)
    const edge = mechanism.flywheel.localToWorld(v(0, wheelR)).project(camera)
    const r = Math.hypot(((edge.x - c.x) * width) / height, edge.y - c.y)
    return { x: c.x, y: c.y, r }
  }
  return {
    renderer,
    canvas,
    draw,
    resize,
    camera,
    mark,
    handoff,
    print,
    develop,
    world,
    mechanism,
    findPage,
    wheel,
  }
}
export type Engine = ReturnType<typeof makeEngine>

import * as T from 'three'
import stoneUrl from './textures/limestone.webp?inline'
import skyUrl from './textures/dawn.webp?inline'
import { atelier, expose } from './material.ts'
import { waterworks } from './mill.ts'
import { sanctuaries } from './sanctuary.ts'
import { walkers } from './walk.ts'
import { palm } from './palm.ts'
import { speculum } from './mirror.ts'
import { mobius } from './loop.ts'
import { city } from './city.ts'
import { keel } from './keel.ts'
import { cinema } from './film.ts'
import { cosmos } from './cosmos.ts'
import { infinity } from './ribbons.ts'
import { face, coronet } from './portrait.ts'

import { ease } from '../space.ts'
import { hero, view, type View } from './voyage.ts'
export async function dreaming(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  // A desktop side panel can be narrower than a phone in landscape.
  const compact = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700
  const kit = await atelier(stoneUrl, skyUrl)
  const arch = new T.Scene()
  face(arch, kit)
  coronet(arch, kit)
  city(arch, kit)
  const scene = new T.Scene()
  palm(arch, kit)
  const sacred = await sanctuaries(arch, scene, kit)
  const water = waterworks(arch, scene, kit)
  const pilgrims = walkers(scene, kit)
  const knot = mobius(arch, scene, kit)
  const base = keel(arch, scene, kit)
  const disposeShadow = expose(renderer, arch, kit, compact)
  scene.add(arch)
  const orbits = cosmos(scene, kit)
  const mirror = speculum(scene, kit, renderer, compact)
  const camera = new T.PerspectiveCamera((2 * Math.atan(0.5 / 2.08) * 180) / Math.PI, 1, 3, 16000)
  const film = cinema(renderer, compact)
  let ratio = 1,
    height = 1,
    animationTime = 0
  const resize = (w: number, h: number) => {
    ratio = w / h
    height = h
    renderer.setSize(w, h, false)
    film.resize(w, h)
  }
  const portalEye = camera.clone()
  const picture = new T.WebGLRenderTarget(compact ? 380 : 720, compact ? 380 : 720)
  const reveal = () => {
    const spiral = infinity(renderer, kit, picture.texture, compact)
    const spin = cosmos(spiral.scene, spiral.kit, true)
    return { ...spiral, spin }
  }
  let night: ReturnType<typeof reveal> | undefined
  let lastPicture = -Infinity,
    lastMirror = -Infinity,
    stats = { calls: 0, triangles: 0 }
  const preload = () => (night ??= reveal())
  const capture = (t: number, close: boolean) => {
    if (
      !isFinite(lastMirror) ||
      Math.abs(t - lastMirror) > 8.25 ||
      (close && Math.abs(t - lastMirror) > 0.63)
    ) {
      mirror.capture(t, true)
      lastMirror = t
    }
  }
  const render = (shot: View, t: number) => {
    view(camera, shot, ratio)
    if (shot.night) {
      const twin = preload()
      twin.kit.uniforms.tick.value = t
      if (Math.abs(animationTime - lastPicture) > (shot.range < 322 ? 1 / 24 : 1 / 10)) {
        lastPicture = animationTime
        view(portalEye, { ...hero(), range: 1530, yaw: -0.035 + 0.06 * Math.sin(t * 0.2) }, 1)
        water.animate(animationTime, portalEye.position)
        mirror.detail(0)
        capture(animationTime, false)
        renderer.setRenderTarget(picture)
        renderer.render(scene, portalEye)
      }
      twin.animate(t)
      twin.spin(t, ratio)
      renderer.setRenderTarget(film.raw)
      renderer.render(twin.scene, camera)
    } else {
      water.animate(t, camera.position)
      mirror.detail(shot.target.x > 256 ? ease(shot.range, 690, 350) : 0)
      capture(t, shot.target.x > 330 && shot.range < 680)
      renderer.setRenderTarget(film.raw)
      renderer.render(scene, camera)
    }
  }
  const draw = (shot: View, t: number, cityT = t) => {
    animationTime = kit.uniforms.tick.value = cityT
    base(cityT)
    orbits(cityT, ratio)
    knot.animate(cityT)
    pilgrims(cityT)
    sacred.turn(cityT)
    if (shot.next && shot.aperture) {
      render(shot.next, shot.next.night ? t : cityT)
      film.hold()
    }
    render(shot, shot.night ? t : cityT)
    const { triangles, calls } = renderer.info.render
    stats.triangles = triangles
    stats.calls = calls
    const focus = shot.focus ?? shot.range * (shot.focal ?? 2.08)
    const iris = Math.min(1, Math.max(0, (780 - shot.range) / 510)) * height * 0.0044
    film.print(t, !!shot.night, focus, iris, shot.aperture)
  }
  return { camera, renderer, resize, draw, kit, scene, disposeShadow, preload, stats }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { TAU, v, mod } from '../src/space.ts'
import { Carve } from '../src/carve.ts'
import { city } from '../src/dream/city.ts'
import { people, footFrame } from '../src/dream/walk.ts'
import { passages, pitchOf } from '../src/dream/plan.ts'
import { flight } from '../src/dream/masonry.ts'
import { race, drop, camber, hydraulic, vanishing, dropAt, millPeriod } from '../src/dream/course.ts'
import { eclipsePosition, moonRadius } from '../src/dream/cosmos.ts'
import {
  ribbonOrigin,
  length,
  walkFrame,
  railPosition,
  width,
  travel,
  track,
  weave,
} from '../src/dream/knot.ts'
import { bridge, foot, summit, spiralPoint } from '../src/dream/coil.ts'
import { Pilot } from '../src/dream/pilot.ts'
import { shotAt, view, ride, TOUR, indexAt, preset, cityTime } from '../src/dream/voyage.ts'

const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) < tol, `${a} should be close to ${b}`)
const vec = (p, q, tol) => near(p.distanceTo(q), 0, tol)
const eye = () => new T.PerspectiveCamera((2 * Math.atan(0.5 / 2.08) * 180) / Math.PI, 1, 3, 16000)

test('Each water run loses head and shares both edges with the next run', () => {
  for (let j = 0; j < 5; j++) {
    for (const lane of [-1, 0, 1]) {
      for (let i = 0; i <= 80; i++) near(hydraulic(race(j, i / 80, lane)), camber(j + i / 80))
      if (j < 4) vec(race(j, 1, lane), race(j + 1, 0, lane))
    }
    assert.ok(camber(j + 1) < camber(j))
  }
  vec(drop(1), race(0, 0))
  assert.ok(race(4, 1).distanceTo(drop(0)) > 150)
  for (const t of [-4.6, 0, 0.51, 0.85, 1.33, 9.59, 27.12, 91.1]) {
    vec(dropAt(t).point, dropAt(t + millPeriod).point, 0.00001)
  }
})

test('The aqueduct mouth and waterfall share a sightline at every 10 ms in the mill shot', () => {
  const camera = eye()
  for (const [w, h] of [
    [390, 844],
    [1280, 720],
    [1920, 720],
  ]) {
    for (let j = 2700; j <= 4040; j++) {
      view(camera, shotAt(j / 100, w / h), w / h)
      const lip = race(4, 1).applyMatrix4(vanishing(camera.position)).project(camera)
      const start = drop(0).project(camera)
      const pixels = Math.hypot((start.x - lip.x) * w, (start.y - lip.y) * h) / 2
      assert.ok(pixels < 0.01, 'Miss at ' + j / 100 + ' s on ' + w + ' × ' + h)
    }
  }
})

test('An ant reaches the reverse face after one lap and its original frame after two', () => {
  for (let i = 0; i < 9; i++)
    for (const t of [-271.44, 0, 12.76, 26.54, 44.17, 56.11, 96]) {
      const d = travel(t, i),
        a = walkFrame(d),
        b = walkFrame(travel(t + 32, i)),
        c = walkFrame(travel(t + 64, i))
      vec(a.p, b.p)
      vec(a.direction, b.direction)
      vec(a.across, b.across.negate())
      vec(a.normal, b.normal.negate())
      vec(a.p, c.p)
      vec(a.normal, c.normal)
      vec(a.across, c.across)
      vec(railPosition(d, width), railPosition(d + length, -width))
      near(a.across.dot(a.normal), 0)
      near(a.direction.dot(a.normal), 0)
      near(a.direction.length(), 1)
    }
})

test('The loop has a separated overpass and approximately constant arc speed', () => {
  const top = weave(0).p,
    bottom = weave(Math.PI).p
  near(top.x, bottom.x)
  near(top.y, bottom.y)
  assert.ok(top.z - bottom.z > 4 * width)
  for (let j = 0; j < 500; j++) {
    const d = (j * length) / 500
    near(railPosition(d).distanceTo(railPosition(d + 1)), 1, 0.02)
  }
  near(track(length), TAU)
})

test('Both surface edges of the ribbon continue into each chin without a gap', () => {
  for (const s of [-1, 1]) {
    for (const u of [-1, -0.5, 0, 0.5, 1])
      for (const d of [0, 9]) {
        vec(spiralPoint(s, foot, u, d), bridge(s < 0 ? 0 : 1, u, d))
        vec(bridge(0.5 - 1e-8, u, d), bridge(0.5 + 1e-8, u, d), 0.00001)
      }
    for (let j = 0; j < 240; j++) {
      const m = foot + ((summit - foot) * j) / 240
      const low = spiralPoint(s, m, -1),
        high = spiralPoint(s, m, 1)
      assert.ok(high.y - low.y > 30)
      if (m + 1 <= summit) assert.ok(spiralPoint(s, m + 1, -1).y > high.y)
    }
  }
})

test('A tread is a wall in the other frame on the steep stairway', () => {
  const main = passages[0]
  assert.ok(pitchOf(main) > 59)
  assert.ok(passages.filter((p) => pitchOf(p) > 57).length >= 5)
  const a = footFrame(main),
    b = footFrame(main, 'east'),
    c = footFrame(main, 'ceiling')
  vec(a.up, b.forward)
  vec(a.forward, b.up)
  vec(a.up, c.up.negate())
  for (const path of passages)
    for (const mode of ['sky', 'ceiling', 'east']) {
      const { up, forward, cross, foot, step } = footFrame(path, mode)
      near(cross.dot(up), 0)
      near(cross.dot(forward), 0)
      near(up.dot(forward), 0)
      vec(foot(4).sub(foot(3)), step)
    }
})

test('Traveler body clearance against the vaults, landings and neighboring flights', () => {
  const scene = new T.Scene(),
    material = new T.MeshBasicMaterial()
  city(scene, { material, glow() {} })
  const c = new Carve(material)
  const masonry = scene.getObjectByName('Colonnade')
  assert.ok(masonry?.isMesh)
  const pieces = [
    masonry,
    ...passages.map((p) => {
      flight(c, p)
      return c.build()
    }),
  ]
  // Broad phase around an entire route, then a test against the actual faces
  // at 1/4 step intervals. Exclude the tread the traveler is walking on.
  let samples = 0
  const probes = people.map(([which, gravity, , scale, lane, first, last], i) => {
    const path = passages[which]
    assert.ok(first >= 1 && last > first && last < path.n)
    const { foot, up, forward } = footFrame(path, gravity, lane)
    const region = new T.Box3(),
      steps = []
    for (let j = first; j <= last; j += 0.25) {
      const low = foot(j).addScaledVector(up, 22 * scale)
      const high = foot(j)
        .addScaledVector(up, 51 * scale)
        .addScaledVector(forward, 4 * scale)
      const box = new T.Box3().setFromPoints([low, high]).expandByScalar(scale * 7.91)
      region.union(box)
      steps.push(box)
      samples++
    }
    return { i, which, region, steps }
  })
  const tri = new T.Triangle(),
    bounds = new T.Box3()
  for (const [id, { geometry: g }] of pieces.entries()) {
    const a = g.getAttribute('position'),
      idx = g.index.array
    for (let j = 0; j < idx.length; j += 3) {
      tri.a.fromBufferAttribute(a, idx[j])
      tri.b.fromBufferAttribute(a, idx[j + 1])
      tri.c.fromBufferAttribute(a, idx[j + 2])
      bounds.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
      for (const { i, which, region, steps } of probes) {
        if (which === id - 1 || !region.intersectsBox(bounds)) continue
        for (const step of steps)
          if (step.intersectsBox(bounds) && step.intersectsTriangle(tri)) {
            assert.fail('Obstruction on path ' + which + ', traveler ' + i)
          }
      }
    }
  }
  assert.ok(samples > 450)
})

test('The camera loop returns to the same pose and never leaves a gap between scenes', () => {
  for (const ratio of [16 / 9, 390 / 844, 1, 2.45]) {
    const first = shotAt(0, ratio),
      last = shotAt(TOUR - 0.000001, ratio)
    vec(first.target, last.target, 0.001)
    near(first.yaw, last.yaw, 0.0001)
    near(first.range, last.range, 0.001)
    assert.deepEqual(shotAt(-22, ratio), shotAt(74, ratio))
    for (let f = 0; f < TOUR * 30; f++) {
      const t = f / 30,
        v = shotAt(t, ratio)
      assert.ok(v.target.toArray().every(Number.isFinite))
      assert.ok(v.range > 70 && v.focus > 10)
      if (v.aperture) {
        assert.ok(v.aperture >= 0 && v.aperture <= 1)
        assert.notEqual(v.night, v.next.night)
      }
    }
  }
  near(cityTime(96), 0)
  assert.equal(indexAt(0), indexAt(TOUR))
})

test('Every manual chapter can be reached, entered, reversed, and left', () => {
  const p = new Pilot()
  for (const ratio of [1.78, 0.48]) {
    p.resize(ratio)
    for (let i = 0; i < 7; i++) {
      p.choose(i)
      for (let f = 0; f < 144; f++) p.step(1 / 36)
      const target = preset(i, ratio)
      assert.equal(!!p.frame.night, i === 6)
      vec(p.frame.target, target.target)
      if (i === 3 || i === 4) {
        p.act()
        assert.ok(p.tracking)
        for (let f = 0; f < 32 * 10; f++) {
          p.step(0.1)
          assert.ok(Number.isFinite(p.frame.range + p.frame.target.x))
        }
        p.act()
        assert.equal(p.tracking, false)
      }
    }
    p.act()
    for (let f = 0; f < 144; f++) p.step(1 / 36)
    assert.equal(p.index, 0)
    assert.ok(!p.frame.night)
  }
  p.start(0.07)
  p.direction = -1
  p.step(0.2)
  near(p.playhead, mod(-0.13, TOUR))
  p.frozen = true
  const now = p.playhead
  p.step(1.5)
  near(now, p.playhead)
  p.seek(76)
  const start = p.frame.target.clone()
  p.grab()
  p.orbit(0.02, 0)
  p.step(0.3)
  assert.equal(p.film, false)
  assert.ok(p.frame.night)
  vec(start, p.frame.target)
})

test('Reduced motion and arbitrary zoom requests preserve valid camera bounds', () => {
  const p = new Pilot(),
    cam = eye()
  p.frozen = p.reduced = true
  p.choose(5)
  assert.equal(p.moving, false)
  view(cam, p.frame, p.aspect)
  const before = p.seconds
  for (const factor of [0.00001, 1, 6, 50000]) {
    p.zoom(cam, factor, 0, 0)
    p.step(0.03)
    assert.ok(p.frame.range >= p.minZoom && p.frame.range <= p.maxZoom)
  }
  near(p.seconds, before)
  vec(p.frame.target, v(519, 522, 114))
})

test('The chase camera stays over the same ant through a full two-sided trip', () => {
  const camera = eye()
  for (const ratio of [16 / 9, 390 / 844]) {
    for (let frame = 0; frame < 64 * 30; frame++) {
      const time = frame / 30
      const { normal } = walkFrame(travel(time, 0))
      const path = ride(time, 0, ratio)
      view(camera, path, ratio)
      const ray = camera.position.clone().sub(path.target)
      near(ray.length(), 148)
      assert.ok(normal.dot(ray.normalize()) > 0.73)
      const q = path.target.clone().project(camera)
      near(q.x, 0)
      near(q.y, 0)
      if (frame % 40 === 0) {
        const next = ride(time + 64, 0, ratio)
        near(Math.abs(path.mount.dot(next.mount)), 1)
        vec(path.target, next.target)
      }
    }
  }
})

test('Following the gold drop keeps the join aligned and the drop in the middle of the frame', () => {
  for (const aspect of [320 / 844, 390 / 844, 1280 / 720, 2.4]) {
    const p = new Pilot(),
      camera = eye()
    p.resize(aspect)
    p.choose(3, true)
    p.act()
    p.step(1.4)
    for (let i = 0; i < 960; i++) {
      p.step(0.01)
      view(camera, p.frame, aspect)
      const fold = vanishing(camera.position)
      const mouth = race(4, 1).applyMatrix4(fold).project(camera)
      const fall = drop(0).project(camera)
      near(mouth.x, fall.x)
      near(mouth.y, fall.y)
      const { point, falling } = dropAt(p.seconds)
      if (!falling) point.applyMatrix4(fold)
      point.project(camera)
      assert.ok(Math.abs(point.x) < 0.45 && Math.abs(point.y) < 0.45)
    }
  }
})

test('Orbiting a paused film preserves the instant, including inside either lens', () => {
  for (const [time, night] of [
    [22.31, false],
    [69.18, false],
    [71.27, true],
    [83, true],
    [92.93, false],
    [95.7, false],
  ]) {
    const p = new Pilot()
    p.start(time, false)
    p.grab()
    p.orbit(0.12, -0.04)
    p.step(0.3)
    assert.equal(p.frozen, true)
    assert.equal(!!p.frame.night, night)
    near(p.seconds, night ? time : cityTime(time))
    assert.equal(p.film, false)
    assert.equal(p.frame.next, undefined)
  }
})

test('Leaving the inverted stairs and docking with the city have no final camera snap', () => {
  const p = new Pilot(),
    camera = eye()
  p.choose(2, true)
  for (let i = 0; i < 3; i++) {
    p.act()
    p.step(1.18)
    near(p.frame.roll, (-((i + 1) % 3) * Math.PI) / 2)
  }
  for (const chapter of [0, 3, 4, 5, 0, 6, 0]) {
    p.choose(chapter)
    p.step(3.55)
    view(camera, p.frame, p.aspect)
    const before = camera.position.clone()
    p.step(0.001)
    view(camera, p.frame, p.aspect)
    assert.ok(camera.position.distanceTo(before) < 0.1)
  }
})

test('The complete moon and both edges of the strip stay in frame as the opening camera sways', () => {
  const camera = eye()
  const edges = Array.from({ length: 112 }, (_, i) => walkFrame((i * length) / 112)).flatMap(
    ({ p, across }) =>
      [-1, 1].map((s) =>
        p
          .clone()
          .add(ribbonOrigin)
          .addScaledVector(across, (width + 6) * s),
      ),
  )
  const pos = v()
  for (const ratio of [
    0.37, 0.46, 0.55, 0.625, 0.73, 0.86, 0.9, 1, 1.1, 1.2, 1.26, 1.31, 1.42, 1.55, 1.78, 2.25,
  ]) {
    const p = new Pilot()
    p.resize(ratio)
    const moon = eclipsePosition(ratio)
    for (let tick = 0; tick < 480; tick++) {
      p.step(0.5)
      view(camera, p.frame, ratio)
      // Half the apparent diameter, measured from the ray through the centre
      // to the tangent to the sphere in each principal camera plane.
      const c = pos.copy(moon).applyMatrix4(camera.matrixWorldInverse)
      const edge = (axis, focal) =>
        Math.tan(Math.atan2(axis, -c.z) + Math.asin(moonRadius / Math.hypot(axis, c.z))) * focal
      assert.ok(edge(c.x, camera.projectionMatrix.elements[0]) < 0.98)
      assert.ok(edge(c.y, camera.projectionMatrix.elements[5]) < 0.98)
      for (const x of edges) assert.ok(pos.copy(x).project(camera).x > -0.98)
    }
  }
})

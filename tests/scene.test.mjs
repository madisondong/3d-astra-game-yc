import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { W, H, F, at, v, framing, PERIOD } from '../src/space.ts'
import { direction, contact, turn, lensZoom, frameControls } from '../src/direction.ts'
import { beadPoint, bubbleAt, flowSample, bend, channelHorizon, channelPose } from '../src/ink.ts'
import { returnJoin, route, STEP, HORIZON, tread, COUNT, N, EDGE } from '../src/stairs.ts'
import { bearing, copperTime } from '../src/figures.ts'
import { alignCity, followMark } from '../src/impression.ts'
import { signature } from '../src/mark.ts'
import { ribbonPoint } from '../src/paper.ts'
import { inFrame, stageScale } from '../src/handoff.ts'
import { echoCamera } from '../src/echo.ts'

const near = (x, y, epsilon = 1e-7) => assert.ok(Math.abs(x - y) < epsilon, `${x} expected ${y}`)
const view = new T.PerspectiveCamera(40, 1, 8, 12500)
function lens(d, aspect = W / H) {
  framing(view, aspect, 1, d.x, d.y, lensZoom(d, aspect), d.angle, d.eye)
  return view
}
function visible(pt, cam, limit = 1) {
  const { x, y, z } = pt.clone().project(cam)
  assert.ok(Math.max(Math.abs(x), Math.abs(y)) <= limit && Math.abs(z) <= 1, `clipped (${x}, ${y}, ${z})`)
}
const heights = (p) => p.y - (H / 2 - HORIZON) * (-p.z / F)
const shapes = [1.34, 1.5, W / H, 1.94]

test('four positive climbs end on a closer landing, precisely on the starting rays', () => {
  for (const lane of [-1, -0.33, 0, 0.39, 1]) {
    const first = returnJoin(false, lane),
      last = returnJoin(true, lane)
    assert.ok(last.z > first.z)
    near(heights(last) - heights(first), STEP * N * 4)
    for (let side = 0; side < 4; side++) {
      near(heights(tread(side, 1, lane)) - heights(tread(side, 0, lane)), STEP * N)
    }
    for (const a of shapes) {
      const cam = lens(direction(43), a)
      const p = first.clone().project(cam),
        q = last.clone().project(cam)
      near(p.x, q.x)
      near(p.y, q.y)
    }
  }
})

test('the copper carrier steps onto exactly the same chip after one circuit', () => {
  near(copperTime(54) - copperTime(38), COUNT)
  for (let i = 0; i < 4; i++) {
    near(copperTime(42 + i * 4) - copperTime(38 + i * 4), EDGE)
  }
  const pos = (t) => route(copperTime(t), -0.33)
  near(pos(38).distanceTo(pos(54)), 0)
  for (const a of shapes) {
    const p = pos(38).project(lens(direction(38), a))
    const q = pos(54).project(lens(direction(54), a))
    near(p.distanceTo(q), 0)
  }
  for (const side of [-1, 1]) {
    near(bearing(-0.00001, 0.39, side), bearing(0.00001, 0.39, side), 0.001)
  }
})

test('the chip, carrier and silver bubble remain on screen throughout their shots', () => {
  for (const aspect of shapes) {
    const chip = route(copperTime(38), 0)
    for (let i = 3790; i <= 5408; i++) {
      const d = direction(i / 100),
        camera = lens(d, aspect),
        foot = route(copperTime(d.t), -0.33)
      visible(chip, camera, 0.89)
      visible(foot, camera, 0.96)
      visible(foot.add(v(0, (68 * -foot.z) / F)), camera, 0.98)
    }
    for (let i = 155; i <= 1155; i++) {
      visible(beadPoint(i / 100), lens(direction(i / 100), aspect), 0.89)
    }
  }
})

test('the bubble returns to the lip over the flywheel after a complete run', () => {
  const start = bubbleAt(1.55)
  near(start.x, 1282)
  near(start.y, 157)
  for (let i = 0; i <= 100; i++) near(beadPoint(i / 10).distanceTo(beadPoint(10 + i / 10)), 0)
})

test('the camera waits for release and lands at a right angle in both directions', () => {
  for (let i = 0; i <= 300; i++) near(turn(i / 10), 0)
  for (let i = 0; i <= 100; i++) {
    const t = 30 + (4.28 * i) / 100
    near(direction(t).angle, direction(t - PERIOD).angle)
  }
  near(direction(34.45).angle, Math.PI / 2)
  for (const aspect of shapes)
    for (const t of [...contact, 26]) {
      const d = direction(t),
        cam = lens(d, aspect)
      assert.ok(d.stage.studio)
      for (const [x, y, z] of [
        [-475, -410, 42],
        [-305, -410, 3],
        [679, 148, 0],
        [679, 270, -19],
      ]) {
        const shoe = v(x, y, z)
          .multiplyScalar(stageScale)
          .add(at(d.stage.x, d.stage.y, stageScale / d.stage.size))
          .add(d.eye)
        visible(shoe, cam)
      }
    }
})

test('the page, wall and stage can exchange coordinates without moving the grip', () => {
  const receiver = new T.Group()
  receiver.rotation.z = Math.PI / 2
  receiver.scale.setScalar(5.11)
  receiver.position.set(679, 199, 0)
  receiver.updateMatrix()
  for (const pt of [v(33, 160, -8), v(53, 47, 16)]) {
    near(inFrame(pt, receiver).applyMatrix4(receiver.matrix).distanceTo(pt), 0)
  }
})

test('the right edge of the impression and the city share a projection', () => {
  const city = new T.Group()
  alignCity(city, 1)
  for (const [u, vv] of [
    [0.966, 0.17],
    [0.99, 0.5],
    [0.984, 0.87],
    [0.1, 0.47],
  ]) {
    const x = 752 + ((u - 0.047) / 0.953 - 0.5) * 1364,
      y = 476 + ((vv - 0.053) / 0.891 - 0.5) * 1024
    const p = at(x, y, 1.83).applyMatrix4(city.matrix)
    const projected = p.clone().multiplyScalar(-F / p.z)
    near(projected.x, -34 + 986 * (u - 0.5) + 0.116 * 902 * (0.5 - vv))
    near(projected.y, 16 + 902 * (0.5 - vv))
  }
  alignCity(city, 0)
  assert.ok(city.matrix.equals(new T.Matrix4()))
})

test('the web leaves the press as an unbroken strip without folding over itself', () => {
  for (let j = 0; j <= 40; j++)
    for (let i = 0; i <= 24; i++) {
      const p = ribbonPoint(i / 24, j / 40)
      const q = ribbonPoint(i / 24 + 0.01, j / 40)
      const r = ribbonPoint(i / 24, j / 40 + 0.01)
      assert.ok(q.x / -q.z > p.x / -p.z)
      assert.ok(r.z > p.z)
      assert.ok(q.sub(p).cross(r.sub(p)).length() > 1)
    }
})

test('the opening is periodic, with the next visitor visible only after the seam', () => {
  const mark = signature()
  for (const t of [0, 3.12, 15.4, 26, 32.8, 38, 53.9, 59.41, 63, 68.2, 72.7, 76, 79.999]) {
    const a = direction(t),
      b = direction(t + PERIOD)
    followMark(a, mark)
    followMark(b, mark)
    for (const key of ['x', 'y', 'zoom', 'angle', 'align', 'view', 'rim']) near(a[key], b[key])
    near(a.eye.distanceTo(b.eye), 0)
  }
  const a = direction(0),
    b = direction(80)
  echoCamera(b, mark)
  assert.deepEqual(a, b)
  const echo = direction(83)
  echoCamera(echo, mark)
  assert.ok(echo.zoom > 4)
})

test('ink runs downhill on both aqueducts, with a hidden depth change at the upper bend', () => {
  const head = ({ y, d }) => (channelHorizon - y) * d
  for (const [start, stop] of [
    [0, bend],
    [bend, 23],
  ]) {
    let h = head(flowSample(start))
    for (let i = 1; i <= 800; i++) {
      const p = flowSample(start + ((stop - start) * i) / 800, stop === bend)
      assert.ok(head(p) < h)
      h = head(p)
    }
  }
  const far = flowSample(bend, true),
    nearSide = flowSample(bend)
  assert.ok(far.d > nearSide.d + 1)
  const cam = lens(direction(1.55 + (10 * bend) / 23))
  const a = at(far.x, far.y, far.d).project(cam),
    b = at(nearSide.x, nearSide.y, nearSide.d).project(cam)
  near(a.x, b.x)
  near(a.y, b.y)
  for (const t of [3.5, 8.07, 14.6, 26.3, 32.65]) {
    const d = direction(t),
      camera = lens(d)
    const p = at(far.x, far.y, far.d).project(camera)
    const q = at(nearSide.x, nearSide.y, nearSide.d).applyMatrix4(channelPose(d.eye)).project(camera)
    near(p.x, q.x)
    near(p.y, q.y)
  }
})

test('both printers clear the timeline during the handoff, including on a short phone', () => {
  for (const [aspect, pad] of [
    [1.94, 0.184],
    [1.78, 0.102],
    [1.42, 0.15],
    [1.34, 0],
  ]) {
    for (const t of [24, 25, 26.35, 27.5, 29.99]) {
      const d = direction(t)
      frameControls(d, aspect, pad)
      const cam = lens(d, aspect)
      for (const [x, y, z] of [
        [-476, -410, 28],
        [-309, -410, 19],
        [679, 142, -5],
        [679, 284, 19],
      ]) {
        const p = v(x, y, z)
          .multiplyScalar(stageScale)
          .add(at(d.stage.x, d.stage.y, stageScale / d.stage.size))
          .add(d.eye)
        visible(p, cam)
        assert.ok((1 - p.project(cam).y) / 2 < 1 - pad)
      }
    }
  }
})

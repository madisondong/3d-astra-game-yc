import test from 'node:test'
import assert from 'node:assert/strict'
import { Player, unwrapAngle, rimSeconds, timestamp } from '../src/player.ts'
import { PERIOD, mod, TAU } from '../src/space.ts'
import { duration, inPage, pointAt, signature } from '../src/mark.ts'
import { chapters, chapterAt, signTime } from '../src/direction.ts'

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, `${x} expected ${y}`)

test('the same chapter is selected after a jump on any lap', () => {
  const p = new Player()
  for (const t of [-159.99, 0, 22.725, 80.98, 639.99]) {
    p.wind(t - p.reel)
    for (const [i, c] of chapters.entries()) {
      p.seek(c.at)
      assert.equal(chapterAt(p.t), i)
      near(p.t, c.at)
    }
  }
  assert.equal(timestamp(0), '0:00')
  assert.equal(timestamp(79.9), '1:19')
  assert.equal(timestamp(PERIOD), '1:20')
})

test('play, reverse, drag, pause, resume and invalid input respect one clock', () => {
  const p = new Player()
  p.advance(4.5)
  p.paused = true
  p.advance(7)
  near(p.t, 4.5)
  p.wind(-5)
  near(p.t, 79.5)
  p.holding = true
  p.paused = false
  p.advance(9)
  p.wind(Number.NaN)
  p.wind(Number.POSITIVE_INFINITY)
  near(p.t, 79.5)
  p.holding = false
  p.speed = -1
  p.advance(2)
  near(p.t, 77.5)
  assert.equal(p.memory, null)
  p.wind(2.5)
  assert.equal(p.memory, p.stroke)
  near(p.t, 0)
  assert.equal(mod(-160, 80), 0)
})

test('a full wheel revolution takes twenty seconds in either direction, including across the angle wrap', () => {
  const angle = (t) => Math.atan2(Math.sin(t), Math.cos(t))
  for (const direction of [-1, 1]) {
    let spin = 0
    for (let k = 0; k < 80; k++)
      spin += rimSeconds(
        unwrapAngle(angle((k * direction * TAU) / 80), angle(((k + 1) * direction * TAU) / 80)),
      )
    near(spin, direction * 20)
  }
})

test('the idle brush stays on the deckled paper and finishes within the writing shot', () => {
  const a = signature()
  assert.ok(duration(a) > 2.5 && duration(a) < 3.16)
  for (const p of a) assert.ok(inPage(p.x, p.y))
  assert.ok(!inPage(0.052, 0.062))
  assert.ok(!inPage(1, 0.4))
  assert.ok(!inPage(-0.1, 0.5))
  assert.ok(inPage(0.28, 0.62))
})

test('a second pass retains the hand-drawn path, including an actual pause', () => {
  const p = new Player()
  assert.ok(!p.startStroke(0.06, 0.09, 100))
  assert.ok(p.startStroke(0.35, 0.36, 100))
  near(p.t, signTime)
  p.point(0.46, 0.42, 120)
  p.point(0.83, 0.77, 1100)
  p.point(0.98, 1.3, 1120)
  p.advance(15)
  near(p.t, signTime)
  p.finishStroke()
  const first = p.stroke
  near(duration(first), 1)
  const still = pointAt(first, 0.763)
  near(still.x, 0.46)
  near(still.y, 0.42)
  near(pointAt(first, 0.01).x, 0.405)
  assert.deepEqual(pointAt(first, 20), { x: 0.83, y: 0.77, t: 1 })
  p.wind(80 - p.t + 0.01)
  assert.equal(p.memory, first)
  assert.ok(p.startStroke(0.4, 0.35, 3200))
  p.point(0.41, 0.46, 3220)
  p.finishStroke()
  assert.notEqual(p.memory, p.stroke)
  assert.equal(p.memory, first)
  p.wind(80)
  assert.equal(p.memory, p.stroke)
})

test('a long drawing fits the short writing shot without changing its stored timing', () => {
  const p = new Player()
  p.startStroke(0.6, 0.3, 400)
  p.point(0.6, 0.7, 9100)
  p.finishStroke()
  near(duration(p.stroke), 8.7)
  assert.ok(p.visibleTime() >= duration(p.stroke))
  p.seek(signTime - 0.01)
  assert.ok(p.visibleTime() < 0)
  p.seek(signTime + 1.575)
  near(p.visibleTime(), 4.35)
})

test('winding backward through the loop hides the following lap’s replay', () => {
  const p = new Player()
  p.wind(83.1)
  const first = p.memory
  assert.equal(first, p.stroke)
  p.wind(-80)
  assert.equal(p.memory, null)
  p.wind(80)
  assert.equal(p.memory, first)
  p.reset(true)
  assert.equal(p.memory, null)
  assert.equal(p.playing, false)
})

test('the stereo mix returns to the same position without a jump at the seam', async () => {
  const { roomMix, cues, flutter } = await import('../src/acoustics.ts')
  assert.deepEqual(roomMix(0), roomMix(PERIOD))
  assert.ok(roomMix(7).gain[1] > roomMix(15).gain[1])
  assert.ok(roomMix(57).gain[0] > roomMix(38).gain[0])
  for (const [i, t] of cues.entries()) {
    const f = flutter(i)
    assert.ok(t >= 0 && t + f.length / f.rate < PERIOD)
    assert.ok(f.offset + f.length < 4)
  }
})

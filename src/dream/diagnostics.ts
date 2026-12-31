import type { dreaming } from './world.ts'
import { shotAt, cityTime, TOUR } from './voyage.ts'
import { Pilot } from './pilot.ts'

type Engine = Awaited<ReturnType<typeof dreaming>>
type Dimensions = [number, number]

export async function diagnose(engine: Engine, label: HTMLOutputElement) {
  const gl = engine.renderer.getContext()
  const sizes: Dimensions[] = [
    [768, 432],
    [360, 780],
    [862, 394],
  ]
  const log: string[] = []
  const failures: string[] = []
  let frames = 0,
    minimum = 255
  function read() {
    const pixels = new Uint8Array(4 * gl.drawingBufferWidth * gl.drawingBufferHeight)
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    const error = gl.getError()
    if (error !== gl.NO_ERROR || gl.isContextLost()) failures.push('WebGL ' + error)
    let low = 255,
      high = 0,
      total = 0
    for (let k = 0; k < pixels.length; k += 4) {
      const l = (pixels[k] + pixels[k + 1] * 2 + pixels[k + 2]) * 0.25
      low = Math.min(low, l)
      high = Math.max(high, l)
      total += l
    }
    if (high - low < 68 || total / pixels.length < 2) failures.push('Blank frame ' + frames)
    minimum = Math.min(minimum, high - low)
    frames++
    return pixels
  }
  function diff(a: Uint8Array, b: Uint8Array) {
    let total = 0
    for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i])
    return total / a.length
  }
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
  for (const [w, h] of sizes) {
    engine.resize(w, h)
    const take = (t: number) => {
      engine.draw(shotAt(t, w / h), t, cityTime(t))
      return read()
    }
    const start = take(0)
    for (const t of [
      8.1, 12, 15.28, 23.5, 29.25, 33, 43.3, 51.32, 53.6, 62.1, 67.3, 69.4, 70.14, 71.95, 72.1, 77, 86,
      90.3, 91.8, 93.8, 94.1,
    ]) {
      take(t)
      if (frames % 6 === 0) {
        label.textContent = 'Checked ' + frames + ' frames'
        await frame()
      }
    }
    const seam = diff(start, take(TOUR))
    const mirror = diff(take(71.999999), take(72))
    const exit = diff(take(93.999999), take(94))
    const hold = take(33.25)
    take(76)
    const replay = diff(hold, take(33.25))
    const turn = take(77.37)
    take(60.4)
    const repeat = diff(turn, take(77.37))
    if (Math.max(replay, seam, repeat, mirror, exit) > 1.1) failures.push('Replay at ' + w)
    log.push(
      w +
        ' × ' +
        h +
        ' · seam ' +
        seam.toFixed(3) +
        ' · mill ' +
        replay.toFixed(3) +
        ' · pair ' +
        repeat.toFixed(3) +
        ' · lenses ' +
        mirror.toFixed(3) +
        ' / ' +
        exit.toFixed(3),
    )
    const p = new Pilot()
    p.resize(w / h)
    for (let i = 1; i <= 6; i++) {
      p.choose(i, true)
      p.act()
      for (let j = 0; j < (i === 4 ? 37 : 5); j++) {
        p.step(i === 4 ? 64 / 37 : 0.7)
        engine.draw(p.frame, p.travelTime)
        read()
      }
      await frame()
    }
  }
  engine.resize(1280, 720)
  engine.draw(shotAt(0), 0)
  const summary = failures.length ? failures.slice(0, 8).join(', ') : 'PASS'
  label.style.whiteSpace = 'pre-wrap'
  label.textContent = [
    summary + ' · ' + frames + ' frames · min contrast ' + Math.round(minimum),
    ...log,
  ].join('\n')
  document.title = summary
}

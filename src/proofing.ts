import { type Engine } from './engine.ts'
import { type Stroke } from './mark.ts'
import { edition } from './edition.ts'
import { Player } from './player.ts'

const between = () => new Promise(requestAnimationFrame)

// Development fixture. Read back the final composited WebGL frame before
// presentation. All comparisons use the same device and context.
export async function verify(engine: Engine, host: HTMLElement, stats: HTMLElement) {
  const gl = engine.renderer.getContext()
  const failures: string[] = []
  let checks = 0
  function check(what: string, ok: boolean, comment = '') {
    const result = document.createElement('p')
    result.textContent = (ok ? 'PASS  ' : 'FAIL  ') + what + (comment ? ' · ' + comment : '')
    if (!ok) {
      failures.push(what)
      result.style.color = '#ff8d7b'
    }
    host.append(result)
    checks++
  }
  function pixels(t: number, memory: Stroke | null = null) {
    engine.draw(t, undefined, memory)
    const a = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, a)
    return a
  }
  function delta(a: Uint8Array, b: Uint8Array) {
    let total = 0,
      peak = 0,
      significant = 0
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(
        Math.abs(a[i] - b[i]),
        Math.abs(a[i + 1] - b[i + 1]),
        Math.abs(a[i + 2] - b[i + 2]),
      )
      total += d
      peak = Math.max(peak, d)
      if (d > 4) significant++
    }
    return { mean: (4 * total) / a.length, peak, significant }
  }
  const player = new Player()
  for (const [w, h] of [
    [896, 504],
    [390, 289],
    [844, 436],
  ]) {
    engine.resize(w, h)
    const name = w + ' × ' + h + '  '
    stats.textContent = 'Checking ' + name
    engine.mark.set(player.stroke)
    const start = pixels(0)
    const lit = start.filter((n, i) => i % 4 === 0 && n > 184).length / (w * h)
    check(name + 'illuminated hall', lit > 0.035 && lit < 0.55, (lit * 100).toFixed(1) + '% highlight')
    await between()
    for (const [contact, later] of [
      [26, 34.45],
      [31.68, 35.86],
      [38, 55.75],
      [56.21, 71.12],
      [64.4, 76.5],
      [68.7, 82.81],
    ]) {
      const a = pixels(contact)
      engine.draw(later, undefined, later >= 80 ? player.stroke : null)
      const b = pixels(contact)
      const d = delta(a, b)
      check(
        name + contact + ' → ' + later + ' → ' + contact,
        d.significant === 0 && d.mean < 0.001,
        'max difference ' + d.peak + ' / 255',
      )
      await between()
    }
    engine.draw(26)
    const signed = pixels(55.89)
    engine.draw(4.17)
    const skipped = delta(signed, pixels(55.89))
    check(name + 'seek from blank sheet directly to signed rollers', skipped.significant === 0)
    const d = delta(start, pixels(80, player.stroke))
    check(
      name + 'loop start vs end',
      d.significant === 0 && d.mean < 0.001,
      'max difference ' + d.peak + ' / 255',
    )
    const seam = delta(pixels(79.999), pixels(80.001, player.stroke))
    const regular = delta(pixels(0.01, player.stroke), pixels(0.012, player.stroke))
    check(
      name + 'across the seam',
      seam.mean < regular.mean * 1.55 + 0.1,
      'mean difference ' + seam.mean.toFixed(4) + ' / 255',
    )
    const proof = pixels(64)
    const stroke = [
      { x: 0.28, y: 0.46, t: 0 },
      { x: 0.59, y: 0.42, t: 0.9 },
      { x: 0.59, y: 0.42, t: 1.21 },
      { x: 0.72, y: 0.65, t: 1.56 },
    ]
    engine.mark.set(stroke)
    const custom = pixels(64)
    check(name + 'signature changes the nested render', delta(proof, custom).significant > 50)
    const far = pixels(3, stroke)
    const again = pixels(3.13, stroke)
    check(name + 'the distant painter is visible', delta(far, pixels(3)).mean > 8)
    check(
      name + 'arm follows the replay after seeking',
      delta(again, pixels(3.13, stroke)).significant === 0,
    )
    engine.draw(14.6)
    const uv = engine.findPage(0, 0)
    check(
      name + 'page raycast at the drawing position',
      !!uv && Math.abs(uv.x - 0.5) < 0.04 && Math.abs(uv.y - 0.5) < 0.04,
    )
    const frame = pixels(26)
    const print = await edition(engine, stroke)
    const picture = await createImageBitmap(print)
    check(
      name + 'PNG output',
      picture.width === Math.min(2400, engine.renderer.capabilities.maxTextureSize) &&
        picture.height === Math.round(picture.width * 0.906) &&
        print.type === 'image/png',
      picture.width + ' × ' + picture.height,
    )
    picture.close()
    check(name + 'export leaves handoff intact', delta(frame, pixels(26)).significant === 0)
    check(name + 'WebGL error check', gl.getError() === gl.NO_ERROR && !gl.isContextLost())
  }
  stats.textContent = checks - failures.length + ' / ' + checks + ' checks passed'
  document.title = stats.textContent
}

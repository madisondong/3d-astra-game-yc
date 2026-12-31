import { makeEngine } from './engine.ts'
import { verify } from './proofing.ts'

const canvas = document.createElement('canvas')
const engine = makeEngine(canvas)
const main = document.querySelector('main')!
const stats = document.querySelector('output')!
const options = new URLSearchParams(location.search)
const w = Number(options.get('w') || 640),
  h = Number(options.get('h') || 360)
const cols = Number(options.get('cols') || 4)
main.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)'
const times = (
  options.get('times') ||
  '0,5,10,12,13,14,16,18,20,23,26,29,31,32,33,34,35,36,37,38,45,53,55,56,58,59.5,61,63,66,69,71,72,73,75,77,79'
)
  .split(',')
  .map(Number)
engine.resize(w, h)
async function show() {
  if (options.has('benchmark')) {
    const data = []
    for (const t of times) {
      stats.textContent = 'Measuring ' + t + 's'
      const samples: number[] = []
      for (let i = 0; i < 25; i++) {
        const start = await new Promise<number>(requestAnimationFrame)
        engine.draw(t + i / 60, undefined, t >= 80 ? engine.mark.points : null)
        if (i >= 2) samples.push(start)
      }
      const count = samples.length - 1
      const ms = (samples[count] - samples[0]) / count
      const triangles = engine.renderer.info.render.triangles
      const calls = engine.renderer.info.render.calls
      data.push({ t, ms, triangles, calls })
      const label = document.createElement('p')
      label.textContent =
        t +
        's · ' +
        (1000 / ms).toFixed(1) +
        ' fps · ' +
        Math.round(triangles / 1000) +
        'k triangles · ' +
        calls +
        ' calls'
      main.append(label)
    }
    stats.textContent = data.length + ' shots measured at ' + w + ' × ' + h
    return
  }
  if (options.has('verify')) {
    main.style.display = 'block'
    main.style.padding = '20px'
    return verify(engine, main, stats)
  }
  let i = 0
  const start = performance.now()
  for (const t of times) {
    engine.draw(t, undefined, t >= 80 ? engine.mark.points : null)
    const a = document.createElement('a'),
      d = document.createElement('div'),
      b = new Image(),
      s = document.createElement('span')
    a.href = '/?at=' + t
    b.src = canvas.toDataURL('image/jpeg', 0.94)
    s.textContent = t.toFixed(2)
    d.append(b, s)
    a.append(d)
    main.append(a)
    stats.textContent =
      ++i +
      ' / ' +
      times.length +
      ' • ' +
      Math.round(engine.renderer.info.render.triangles / 1000) +
      'k triangles • ' +
      engine.renderer.info.render.calls +
      ' calls'
    await new Promise(requestAnimationFrame)
  }
  stats.textContent =
    'Rendered ' + i + ' frames in ' + ((performance.now() - start) / 1000).toFixed(2) + 's'
}
show().catch((err) => {
  stats.textContent = 'Error · ' + err.message
  console.error(err)
})

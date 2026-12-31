import { dreaming } from './world.ts'
import { hero, shotAt, cityTime, ride } from './voyage.ts'
import { diagnose } from './diagnostics.ts'
const options = new URLSearchParams(location.search)
const canvas = document.querySelector('canvas')!,
  label = document.querySelector('output')!
const num = (n: string, d: number) => (options.has(n) ? Number(options.get(n)) : d)
async function run() {
  const start = performance.now()
  const art = await dreaming(canvas)
  if (options.has('verify')) return diagnose(art, label)
  if (options.has('sheet')) {
    const width = Math.round(innerWidth),
      height = Math.round(innerHeight)
    const sheet = document.createElement('canvas')
    sheet.width = width
    sheet.height = height
    const output = sheet.getContext('2d')!
    const cols = Math.min(9, Math.max(1, Math.floor(num('cols', 5))))
    const rows = Math.min(9, Math.max(1, Math.floor(num('rows', 4))))
    const w = Math.floor(width / cols),
      h = Math.floor(height / rows)
    const subject = options.get('sheet')
    const count = rows * cols
    const interval = num('span', subject === 'ride' ? 64 : 96) / count
    const begin = num('t', 0)
    const render = (t: number) => {
      if (subject === 'ride') art.draw(ride(t, 0, w / h), t)
      else art.draw(shotAt(t, w / h), t, cityTime(t))
    }
    art.resize(w * 2, h * 2)
    canvas.hidden = true
    canvas.style.display = 'none'
    canvas.after(sheet)
    for (let i = 0; i < count; i++) {
      const time = begin + i * interval,
        x = (i % cols) * w,
        y = Math.floor(i / cols) * h
      render(time)
      output.drawImage(canvas, x, y, w, h)
      output.fillStyle = '#000b'
      output.fillRect(x + 2, y + h - 20, 49, 18)
      output.fillStyle = 'white'
      output.font = '12px monospace'
      output.fillText(time.toFixed(2), x + 6, y + h - 7)
      if (i % cols === cols - 1)
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
    label.textContent = ''
    document.title = 'Ready · ' + count + ' frames'
    sheet.onclick = ({ clientX, clientY }) => {
      const t = begin + (Math.floor(clientY / h) * cols + Math.floor(clientX / w)) * interval
      location.search = (subject === 'ride' ? '?ride' : '?tour') + '&t=' + t
    }
    return
  }
  const view = hero()
  view.roll = 0
  const { target } = view
  target.set(num('x', target.x), num('y', target.y), num('z', target.z))
  view.yaw = (num('a', 0) * Math.PI) / 180
  view.pitch = (num('p', 0) * Math.PI) / 180
  view.focus = options.has('focus') ? num('focus', 0) : undefined
  view.night = options.has('night')
  view.range = num('d', view.range)
  art.resize(num('w', innerWidth), num('h', innerHeight))
  const t = num('t', 3)
  const draw = (t: number) =>
    options.has('ride')
      ? art.draw(ride(t, 0, canvas.width / canvas.height), t)
      : options.has('tour')
        ? art.draw(shotAt(t, canvas.width / canvas.height), t, cityTime(t))
        : art.draw(view, t)
  draw(t)
  const ms = (performance.now() - start).toFixed()
  const inf = art.stats
  label.textContent = options.has('clean')
    ? ''
    : 'Ready · ' + ms + ' ms · ' + inf.triangles + ' tri · ' + inf.calls + ' calls'
  document.title = 'Ready · ' + inf.triangles + ' triangles'
  if (options.has('run')) {
    let mark = 0,
      count = 0
    function frame(now: number) {
      draw(t + (now - start) / 1000)
      if (++count >= 45) {
        label.textContent =
          String(Math.round((count * 1000) / (now - mark))) + ' fps · ' + inf.triangles + ' triangles'
        count = 0
        mark = now
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
}
run().catch((e) => {
  label.textContent = e.message
  console.error(e)
})

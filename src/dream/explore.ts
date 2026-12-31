import { v, mod, clamp, type V } from '../space.ts'
import { dreaming } from './world.ts'
import { Pilot } from './pilot.ts'
import { antTarget, chapters, TOUR } from './voyage.ts'
import { Score } from './score.ts'

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.getElementById(s) as T
const icon = (id: string, svg: string, name: string, key: string) => {
  const button = $(id)
  button.querySelector('use')!.setAttribute('href', '#' + svg + 'Icon')
  button.setAttribute('aria-label', name)
  button.title = name + ' (' + key + ')'
}
const two = (n: number) => ('0' + n).slice(-2)
const displayTime = (t: number) => Math.floor(t / 60) + ':' + two(Math.floor(t % 60))
const message = (s: string) => {
  const label = $('webglStatus')
  label.hidden = false
  label.textContent = s
}
function fallback() {
  message('This scene needs WebGL 2. Enable hardware acceleration or try another browser.')
}
export async function launch(parameters: URLSearchParams) {
  const canvas = $<HTMLCanvasElement>('observatory')
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    message('The graphics context was interrupted. Reload this page to resume the tour.')
  })
  try {
    const art = await dreaming(canvas)
    explore(parameters, art, canvas)
  } catch (error) {
    console.error(error)
    fallback()
  }
}

type Engine = Awaited<ReturnType<typeof dreaming>>
function explore(params: URLSearchParams, art: Engine, canvas: HTMLCanvasElement) {
  const root = $('cosmos'),
    guide = $<HTMLDialogElement>('skyGuide')
  const score = new Score(),
    pilot = new Pilot()
  const menu = $('directory'),
    toggle = $('listToggle'),
    feature = $('feature')
  const rail = $<HTMLInputElement>('cue'),
    bar = $('cueTrack')
  const cursor = $('cursorNote'),
    caption = $('caption')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const touch = matchMedia('(pointer: coarse)').matches
  let dpi = 1,
    width = 1,
    height = 1,
    limit = Math.min(1.8, devicePixelRatio)
  let slow = 0,
    fast = 0,
    lastSample = 0,
    sampled = 0,
    ready = false
  let then = 0,
    lastAction = 0,
    noticeEnd = 0,
    lastUI = '',
    hiding = false
  let soundChosen = false,
    scrubbing = false,
    wasPaused = false,
    capturing = false,
    dirty = true
  const closeMenu = () => {
    menu.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
  }
  function notify(text: string, ms = 1750) {
    caption.textContent = text
    noticeEnd = performance.now() + ms
  }
  function wake() {
    lastAction = performance.now()
    if (!hiding) root.classList.remove('quiet')
  }
  function toggleHud() {
    if (hiding) {
      hiding = false
      wake()
      return
    }
    closeMenu()
    hiding = true
    cursor.hidden = true
    root.classList.add('quiet')
    notify('Tap or press H to show controls', 1460)
  }
  function resize() {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    dpi = Math.min(limit, Math.sqrt(2220000 / (width * height)))
    art.resize(Math.round(width * dpi), Math.round(height * dpi))
    pilot.resize(width / height)
    dirty = true
  }
  pilot.reduced = pilot.frozen = still.matches
  resize()
  const selected = chapters.findIndex((c) => c.id === params.get('view'))
  if (selected >= 0) pilot.choose(selected, true)
  if (!pilot.reduced && params.has('follow') && (selected === 3 || selected === 4)) pilot.act()
  if (params.has('film')) {
    const time = Number(params.get('film'))
    pilot.start(Number.isFinite(time) ? time : 0, !pilot.reduced && !params.has('pause'))
  }
  if (params.has('clean')) {
    hiding = true
    root.classList.add('quiet')
  }
  if (!document.fullscreenEnabled) $('widen').hidden = true
  $('gestures').classList.toggle('touch', touch)
  const choices = chapters.map((chapter, index) => {
    const button = document.createElement('button')
    const n = document.createElement('b')
    n.textContent = two(index + 1)
    button.append(n, document.createTextNode(chapter.name))
    button.onclick = () => {
      choose(index)
      toggle.focus({ preventScroll: true })
    }
    menu.append(button)
    if (index) {
      const mark = document.createElement('i')
      mark.style.left = (100 * chapter.time) / TOUR + '%'
      bar.append(mark)
    }
    return button
  })

  function selectChapter() {
    const { index, film, changed, frozen, direction, action } = pilot
    const state = [
      index,
      film,
      changed,
      action,
      frozen,
      direction,
      score.enabled,
      !!document.fullscreenElement,
    ].join()
    if (lastUI !== state) {
      lastUI = state
      const c = chapters[index]
      $('ord').textContent = two(index + 1)
      $('chapterName').textContent = c.name
      $('compass').classList.toggle('film', film)
      $('filmTools').hidden = !film
      $('exploreTools').hidden = film
      $('navigator').hidden = film
      $('recenter').hidden = !changed
      $('gestures').hidden = changed
      feature.hidden = !action
      feature.querySelector('span')!.textContent = action
      choices.forEach((el, i) => el.setAttribute('aria-current', String(index === i)))
      icon('cinemaPlay', frozen ? 'play' : 'pause', frozen ? 'Resume film' : 'Pause film', 'Space')
      $('holdTime').hidden = film
      icon('holdTime', frozen ? 'play' : 'pause', frozen ? 'Resume motion' : 'Pause motion', 'P')
      icon('score', score.enabled ? 'sound' : 'mute', score.enabled ? 'Mute' : 'Turn sound on', 'M')
      $('score').setAttribute('aria-pressed', String(score.enabled))
      $('reverseTime').setAttribute('aria-pressed', String(direction < 0))
      $('reverseTime').title = (direction < 0 ? 'Run forward' : 'Reverse film') + ' (R)'
      icon(
        'widen',
        document.fullscreenElement ? 'contract' : 'expand',
        document.fullscreenElement ? 'Exit full screen' : 'Full screen',
        'F',
      )
    }
    if (film) {
      if (!scrubbing) rail.value = pilot.playhead.toFixed(2)
      const label = displayTime(pilot.playhead)
      if ($('timecode').textContent !== label) {
        $('timecode').textContent = label
        rail.setAttribute('aria-valuetext', label + ' of 1:36')
      }
      bar.style.setProperty('--elapsed', ((pilot.playhead * 100) / TOUR).toFixed(3) + '%')
    }
  }
  function choose(i: number) {
    closeMenu()
    pilot.choose(i)
    dirty = true
    cursor.hidden = true
    wake()
  }
  function action(ant?: number) {
    closeMenu()
    if (pilot.index === 6 || pilot.index === 5) art.preload()
    pilot.act(ant)
    dirty = true
    if (pilot.index === 1) notify(pilot.direction < 0 ? 'Time reversed' : 'Time running forward')
    cursor.hidden = true
    wake()
  }
  async function sound(on = !score.enabled) {
    soundChosen = true
    try {
      await score.set(on)
    } catch {
      await score.set(false)
      notify('Sound unavailable in this browser')
    }
  }
  function film() {
    closeMenu()
    if (!pilot.film) {
      pilot.start()
      if (!soundChosen) void sound(true)
    } else pilot.frozen = !pilot.frozen
    cursor.hidden = true
    wake()
    dirty = true
  }
  function freeze() {
    pilot.frozen = !pilot.frozen
    if (!pilot.film) notify(pilot.frozen ? 'Time paused' : 'Time running')
    wake()
  }
  function reverse() {
    pilot.direction *= -1
    pilot.frozen = false
    notify(pilot.direction < 0 ? 'Time reversed' : 'Time running forward')
    wake()
  }
  function leaveFilm() {
    pilot.resumeExploring()
    wake()
    dirty = true
  }
  function openHelp() {
    closeMenu()
    cursor.hidden = true
    score.stop()
    guide.showModal()
  }
  const full = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await root.requestFullscreen()
      else notify('Full screen is unavailable')
    } catch {
      notify('Full screen is unavailable')
    }
  }
  function draw() {
    art.draw(pilot.frame, pilot.travelTime, pilot.worldTime)
  }
  function save() {
    if (capturing) return
    capturing = true
    const ratio = Math.min(
      3840 / width,
      2600 / height,
      Math.sqrt((width < 700 ? 2320000 : 4290000) / (width * height)),
    )
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio)
    try {
      art.resize(w, h)
      draw()
      canvas.toBlob((blob) => {
        capturing = false
        if (!blob) {
          notify('Frame unavailable')
          return
        }
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download =
          'Escher-Universe-' +
          chapters[pilot.index].id +
          '-' +
          Math.floor(mod(pilot.travelTime, TOUR) * 100) +
          '.png'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        notify('Frame ready · ' + w + ' × ' + h)
      }, 'image/png')
    } catch {
      capturing = false
      notify('Frame unavailable')
    } finally {
      art.resize(Math.round(width * dpi), Math.round(height * dpi))
      draw()
    }
  }
  const on = (id: string, fn: () => void) => {
    $(id).onclick = () => {
      wake()
      if (id !== 'listToggle') closeMenu()
      fn()
    }
  }
  on('skyHome', () => choose(0))
  on('recenter', () => choose(0))
  on('prior', () => choose(pilot.index - 1))
  on('ahead', () => choose(pilot.index + 1))
  on('learn', openHelp)
  on('guideClose', () => guide.close())
  on('photo', save)
  on('holdTime', freeze)
  on('score', () => void sound())
  on('disappear', toggleHud)
  on('feature', () => action())
  on('widen', () => void full())
  on('filmStart', film)
  on('cinemaPlay', film)
  on('reverseTime', reverse)
  on('leaveFilm', leaveFilm)
  on('listToggle', () => {
    menu.hidden = !menu.hidden
    toggle.setAttribute('aria-expanded', String(!menu.hidden))
    if (!menu.hidden) choices[pilot.index].scrollIntoView({ block: 'nearest' })
  })
  guide.onclose = () => {
    wake()
    then = 0
    dirty = true
  }
  guide.onclick = (e) => {
    const b = guide.getBoundingClientRect()
    if (
      e.target === guide &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      guide.close()
  }
  guide.addEventListener('keydown', (e) => e.stopPropagation())
  rail.onpointerdown = () => {
    scrubbing = true
    wasPaused = pilot.frozen
    pilot.frozen = true
    score.stop()
    wake()
  }
  rail.oninput = () => {
    pilot.seek(Number(rail.value))
    dirty = true
    wake()
  }
  const released = () => {
    if (!scrubbing) return
    scrubbing = false
    pilot.frozen = wasPaused
    wake()
  }
  window.addEventListener('pointerup', released)
  window.addEventListener('pointercancel', released)
  document.addEventListener('fullscreenchange', wake)
  window.addEventListener('blur', released)
  window.addEventListener('pointermove', wake, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      score.stop()
      released()
    } else {
      then = 0
      lastSample = 0
      wake()
      dirty = true
    }
  })
  still.addEventListener('change', () => {
    pilot.reduced = still.matches
    if (still.matches) pilot.frozen = true
  })

  function under(x: number, y: number) {
    const eye = art.camera
    let best = 1,
      which = -1,
      ant: number | undefined
    const hit = (index: number, p: V, r: number, h = r, i?: number) => {
      const q = p.clone().project(eye)
      const d = p.clone().applyMatrix4(eye.matrixWorldInverse)
      if (q.z > 1 || q.z < -1 || d.z >= 0) return
      const size = (-height * eye.projectionMatrix.elements[5] * 0.5) / d.z
      const u = (x - (q.x + 1) * width * 0.5) / Math.max(21, r * size)
      const w = (y - (1 - q.y) * height * 0.5) / Math.max(21, h * size)
      const score = u * u + w * w
      if (score < best) {
        best = score
        which = index
        ant = i
      }
    }
    if (pilot.frame.night) {
      hit(6, chapters[6].point, 93)
    } else {
      for (const i of [1, 2, 3, 4, 5]) {
        const c = chapters[i]
        hit(i, c.point, c.radius, [0, 100, 201, 166, 280, 228][i])
      }
      hit(2, v(48, 320, 214), 104, 119)
      hit(2, v(-137, 910, 143), 131)
      hit(1, v(9, 1014, 87), 146, 90)
      hit(5, v(236, 761, 78), 115, 167)
      hit(3, v(-479, 212, 415), 80)
      hit(7, v(41, 80, 151), 62, 95)
      if (pilot.index === 4 && !pilot.tracking) {
        for (let i = 0; i < 9; i++) hit(4, antTarget(pilot.worldTime, i), 54, 54, i)
      }
    }
    const name =
      which < 0
        ? ''
        : which === 7
          ? 'Visit the Printworks'
          : which === pilot.index
            ? pilot.action
            : chapters[which].name
    return { which, name, ant }
  }
  const pointers = new Map<number, { x: number; y: number }>()
  let anchorX = 0,
    anchorY = 0,
    moved = false,
    pan = false,
    dismiss = false
  const pinch = () => {
    const [a, b] = [...pointers.values()]
    if (!b) return { x: a.x, y: a.y, span: 0 }
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      span: Math.max(5, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  const zoom = (x: number, y: number, factor: number) => {
    pilot.zoom(art.camera, factor, (x - width / 2) / height, (height / 2 - y) / height)
    dirty = true
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    dismiss = !menu.hidden || hiding || root.classList.contains('quiet')
    closeMenu()
    wake()
    cursor.hidden = true
    canvas.setPointerCapture(e.pointerId)
    if (!pointers.size) {
      anchorX = e.clientX
      anchorY = e.clientY
      moved = false
      pan = e.shiftKey || e.button === 2 || e.button === 1
    } else moved = true
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      const eligible = menu.hidden && !pilot.film && !hiding && e.pointerType !== 'touch'
      const item = eligible ? under(e.clientX, e.clientY) : undefined
      cursor.hidden = !item?.name
      canvas.classList.toggle('peek', !!item?.name)
      if (item?.name) {
        cursor.textContent = item.name
        cursor.style.left = Math.max(8, Math.min(width - cursor.offsetWidth - 12, e.clientX + 18)) + 'px'
        cursor.style.top = Math.max(8, e.clientY - 40) + 'px'
      }
      return
    }
    const before = pinch()
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (!moved && Math.hypot(e.clientX - anchorX, e.clientY - anchorY) < 4) return
    moved = true
    const now = pinch()
    canvas.classList.add('turn')
    const dx = (now.x - before.x) / height,
      dy = (now.y - before.y) / height
    if (pan || before.span) {
      if (before.span) zoom(now.x, now.y, before.span / now.span)
      pilot.pan(art.camera, dx, dy)
    } else pilot.orbit(dx, dy)
    dirty = true
  }
  const release = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId) || pointers.size) return
    canvas.classList.remove('turn')
    if (moved || e.type !== 'pointerup' || e.button !== 0) return
    if (hiding) {
      toggleHud()
      return
    }
    if (dismiss) return
    if (pilot.film) {
      film()
      return
    }
    cursor.hidden = true
    const { which, ant } = under(e.clientX, e.clientY)
    if (which === 7) {
      location.search = '?press'
      return
    }
    if (which < 0) {
      if (pilot.changed) choose(0)
      else notify(touch ? 'Pinch to zoom · Tap the mirror' : 'Scroll to zoom · Select the mirror')
    } else if (which === pilot.index) action(ant)
    else choose(which)
  }
  canvas.onpointerup = release
  canvas.onpointercancel = release
  canvas.onlostpointercapture = release
  canvas.onpointerleave = () => (cursor.hidden = true)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      wake()
      closeMenu()
      cursor.hidden = true
      const d = e.deltaY * (e.deltaMode === 1 ? 14 : e.deltaMode === 2 ? height : 1)
      zoom(e.clientX, e.clientY, Math.exp(clamp(d * (e.ctrlKey ? 0.009 : 0.0014), -0.38, 0.38)))
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || guide.open) return
    if (e.key === 'Tab') {
      hiding = false
      wake()
      return
    }
    if (
      e.target === rail &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)
    )
      return
    const k = e.key.toLowerCase()
    if (k === 'enter' && document.activeElement instanceof HTMLButtonElement) return
    if (e.repeat && !['arrowup', 'arrowdown', 'arrowleft', 'arrowright', '+', '-'].includes(k)) return
    wake()
    if (k === 'h') toggleHud()
    else if (k === 'escape') {
      if (hiding) toggleHud()
      else if (!menu.hidden) closeMenu()
      else if (pilot.film) leaveFilm()
      else choose(0)
    } else if (k === ' ') {
      film()
    } else if (k === 'f') void full()
    else if (k === 'm') void sound()
    else if (k === 'r') reverse()
    else if (k === 'p') freeze()
    else if (k === 's') save()
    else if (k === '?' || k === 'i') openHelp()
    else if (k === 'home') choose(0)
    else if (k === 'arrowleft' || k === 'arrowright') choose(pilot.index + (k === 'arrowleft' ? -1 : 1))
    else if (k === '+' || k === '=' || k === 'arrowup') zoom(width / 2, height / 2, 0.83)
    else if (k === '-' || k === 'arrowdown') zoom(width / 2, height / 2, 1.2)
    else if (/^[1-7]$/.test(k)) choose(Number(k) - 1)
    else if (k === 'enter' && !pilot.film && pilot.index) action()
    else return
    e.preventDefault()
  })
  const observer = new ResizeObserver(() => {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) resize()
  })
  observer.observe(canvas)
  function tick(now: number) {
    requestAnimationFrame(tick)
    if (document.hidden || guide.open || art.renderer.getContext().isContextLost()) return
    const dt = then ? clamp((now - then) / 1000, 0, 0.134) : 0
    then = now
    if (now > noticeEnd && caption.textContent) caption.textContent = ''
    const doze = pilot.film && !pilot.frozen && !scrubbing && menu.hidden && now - lastAction > 3080
    root.classList.toggle('quiet', hiding || doze)
    const moving = pilot.moving
    pilot.step(dt)
    if (!pilot.frozen || dirty || moving) {
      draw()
      dirty = false
    }
    selectChapter()
    score.sync(pilot.travelTime, pilot.frozen || scrubbing ? 0 : pilot.direction)
    if (!ready) {
      ready = true
      wake()
      $('morning').classList.add('awake')
      setTimeout(() => {
        $('morning').hidden = true
      }, 760)
    }
    // Keep the scene responsive on higher density displays. Only the drawing
    // buffer changes here, never the field of view or an in-progress gesture.
    if (!lastSample) lastSample = now
    if (!pilot.frozen && ++sampled >= 55) {
      const average = (now - lastSample) / sampled
      lastSample = now
      sampled = 0
      slow = average > 37 ? slow + 1 : 0
      fast = average < 18.6 ? fast + 1 : 0
      if ((slow >= 2 && dpi > 0.72) || (fast >= 4 && dpi < Math.min(devicePixelRatio, 1.7))) {
        limit = slow ? Math.max(0.7, dpi * 0.845) : Math.min(devicePixelRatio, 1.75, dpi * 1.09)
        dpi = Math.min(limit, Math.sqrt(2220000 / (width * height)))
        art.resize(Math.round(width * dpi), Math.round(height * dpi))
        fast = slow = 0
      }
    } else if (pilot.frozen) {
      sampled = 0
      lastSample = now
    }
  }
  tick(performance.now())
  window.setTimeout(() => {
    if (!document.hidden && !guide.open && menu.hidden) {
      art.preload()
      dirty = true
    }
  }, 1800)
}

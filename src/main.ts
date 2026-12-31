import './style.css'
import './dream/cosmos.css'
import { launch } from './dream/explore.ts'
import { makeEngine, type Engine } from './engine.ts'
import { PERIOD, clamp } from './space.ts'
import { brassDial } from './dial.ts'
import { Player, timestamp, rimSeconds, unwrapAngle } from './player.ts'
import { chapters, chapterAt, signTime } from './direction.ts'
import { edition } from './edition.ts'
import { RoomTone } from './audio.ts'

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
const canvas = $<HTMLCanvasElement>('hall'),
  dial = $<HTMLCanvasElement>('dial')
const theatre = $('theatre'),
  progress = $<HTMLInputElement>('time')
const help = $<HTMLDialogElement>('about'),
  proof = $<HTMLDialogElement>('proof')
const invite = $('invite'),
  hint = $('hint'),
  menu = $('chapters'),
  chapter = $('chapter')
const player = new Player(),
  sound = new RoomTone()
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)').matches
const button = (id: string, icon: string, name: string, key: string) => {
  const el = $(id),
    use = el.querySelector('use')!
  use.setAttribute('href', '#' + icon + 'Icon')
  el.setAttribute('aria-label', name)
  el.title = name + ' (' + key + ')'
}
function fail(text: string) {
  $('fallback').textContent = text
  $('fallback').hidden = false
  $('loading').hidden = true
}
const parameters = new URLSearchParams(location.search)
const visitingPrintworks = parameters.has('press') || parameters.has('at')
$('cosmos').hidden = visitingPrintworks
theatre.hidden = !visitingPrintworks
if (!visitingPrintworks) void launch(parameters)
else
  try {
    const engine = makeEngine(canvas)
    play(engine)
  } catch (e) {
    console.error(e)
    fail('The printworks needs WebGL 2. Open this page in a browser with hardware acceleration enabled.')
  }

function play(engine: Engine) {
  const spinDial = brassDial(dial)
  const selected = new URLSearchParams(location.search).get('at')
  if (selected !== null && Number.isFinite(Number(selected))) {
    player.wind(Number(selected))
    player.paused = true
  } else if (prefersStill) player.paused = true
  let dirty = true,
    stageReady = false,
    then = performance.now(),
    inputAt = then
  let drawingMode = false,
    drawWasPaused = false,
    transient = '',
    until = 0
  let seekPointer = false,
    dragSpeed = 0,
    lastMotion = 0
  let fpsTarget = Math.min(devicePixelRatio, 1.625),
    slow = 0,
    fast = 0,
    samples = 0
  const renderSize = () => {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    const ratio = Math.min(fpsTarget, Math.sqrt(2190000 / (w * h)))
    const bottom = (canvas.getBoundingClientRect().bottom - $('play').getBoundingClientRect().top + 12) / h
    engine.resize(Math.round(w * ratio), Math.round(h * ratio), Math.max(0, bottom))
    dirty = true
  }
  const resize = new ResizeObserver(renderSize)
  resize.observe(canvas)
  resize.observe($('transport'))
  renderSize()
  const open = () => help.open || proof.open
  function say(copy: string, ms = 2400) {
    transient = copy
    until = performance.now() + ms
  }
  const show = () => {
    inputAt = performance.now()
    theatre.classList.remove('still')
    canvas.classList.remove('hiddenCursor')
  }
  function seek(t: number) {
    player.seek(t)
    dirty = true
    show()
  }
  const updatePlayback = () => {
    const run = !player.paused
    button('play', run ? 'pause' : 'play', run ? 'Pause' : 'Play', 'Space')
    $('reverse').setAttribute('aria-pressed', String(player.speed < 0))
    $('reverse').setAttribute('aria-label', player.speed < 0 ? 'Play forward' : 'Play backward')
    $('reverse').title = (player.speed < 0 ? 'Play forward' : 'Play backward') + ' (R)'
    show()
  }
  const closeChapters = () => {
    menu.hidden = true
    chapter.setAttribute('aria-expanded', 'false')
  }
  const finishDrawing = (resume = false) => {
    drawingMode = false
    player.drawing = null
    invite.hidden = true
    if (resume) player.paused = false
    updatePlayback()
  }
  function toggle() {
    if (drawingMode) {
      finishDrawing(true)
      return
    }
    player.paused = !player.paused
    updatePlayback()
  }
  function reverse() {
    finishDrawing()
    player.speed = -player.speed
    player.paused = false
    updatePlayback()
    say(player.speed === 1 ? 'Forward' : 'Rewinding', 1250)
  }
  function jump(i: number) {
    closeChapters()
    finishDrawing()
    player.speed = 1
    seek(chapters[i].at)
    updatePlayback()
  }
  function drawMode() {
    closeChapters()
    if (!drawingMode) drawWasPaused = player.paused
    player.paused = true
    player.speed = 1
    drawingMode = true
    invite.hidden = false
    seek(signTime - 0.05)
    updatePlayback()
    until = 0
  }
  $('resume').onclick = () => finishDrawing(true)
  $('draw').onclick = drawMode
  $('play').onclick = toggle
  $('reverse').onclick = reverse
  $('info').onclick = () => {
    closeChapters()
    help.showModal()
    sound.hush()
    show()
  }
  chapter.onclick = () => {
    menu.hidden = !menu.hidden
    chapter.setAttribute('aria-expanded', String(!menu.hidden))
    show()
  }
  const selections = chapters.map(({ title, at }, i) => {
    const option = document.createElement('button'),
      time = document.createElement('span')
    time.textContent = timestamp(at)
    option.textContent = title
    option.append(time)
    option.onclick = () => jump(i)
    menu.append(option)
    if (i > 0) {
      const tick = document.createElement('div')
      tick.className = 'tick'
      tick.style.left = (at / PERIOD) * 100 + '%'
      $('rail').append(tick)
    }
    return option
  })
  document.addEventListener('pointerdown', (e) => {
    theatre.classList.remove('clean')
    show()
    if (!chapter.contains(e.target as Node) && !menu.contains(e.target as Node)) closeChapters()
  })
  document.addEventListener('pointermove', show, { passive: true })
  for (const dialog of [proof, help]) {
    dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
    dialog.addEventListener('close', () => {
      then = performance.now()
      dirty = true
      show()
    })
    dialog.addEventListener('click', (ev) => {
      if (ev.target !== dialog) return
      const r = dialog.getBoundingClientRect()
      if (ev.clientX < r.x || ev.clientX > r.right || ev.clientY < r.y || ev.clientY > r.bottom)
        dialog.close()
    })
  }
  $('redraw').onclick = () => {
    proof.close()
    drawMode()
  }
  let lastUrl = ''
  async function openPrint() {
    show()
    closeChapters()
    const save = $<HTMLAnchorElement>('download'),
      image = $<HTMLImageElement>('print-preview')
    $('printing').textContent = 'Pulling your print…'
    $('printing').hidden = false
    save.hidden = true
    image.hidden = true
    sound.hush()
    proof.showModal()
    try {
      const blob = await edition(engine, player.stroke)
      if (lastUrl) URL.revokeObjectURL(lastUrl)
      image.src = save.href = lastUrl = URL.createObjectURL(blob)
      await image.decode()
      save.hidden = false
      image.hidden = false
      $('printing').hidden = true
    } catch (e) {
      console.error(e)
      $('printing').textContent = 'This browser could not make the print. Please try again.'
    }
  }
  $('edition').onclick = openPrint
  async function audio() {
    try {
      const enable = !sound.enabled
      await sound.switch(enable)
    } catch {
      sound.enabled = false
      say('Sound could not start. Check audio access in your browser.')
    }
    button(
      'sound',
      sound.enabled ? 'sound' : 'mute',
      sound.enabled ? 'Turn sound off' : 'Turn sound on',
      'M',
    )
    $('sound').setAttribute('aria-pressed', String(sound.enabled))
    if (sound.enabled && player.paused) say('Press play to hear the room')
  }
  $('sound').onclick = audio
  const fullscreen = $('fullscreen')
  let native = Boolean(document.fullscreenEnabled)
  function focusMode(on: boolean) {
    theatre.classList.toggle('focused', on)
    closeChapters()
    button('fullscreen', on ? 'contract' : 'expand', on ? 'Exit focused view' : 'Enter focused view', 'F')
    show()
  }
  if (!native) focusMode(false)
  fullscreen.onclick = async () => {
    if (!native) {
      focusMode(!theatre.classList.contains('focused'))
      return
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Some embedded browsers advertise the API but decline all requests.
      native = false
      focusMode(true)
    }
  }
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement
    button('fullscreen', on ? 'contract' : 'expand', on ? 'Exit fullscreen' : 'Enter fullscreen', 'F')
    renderSize()
    show()
  })
  const scrub = (t: number) => {
    const now = performance.now()
    dragSpeed = clamp(((t - player.t) * 1000) / Math.max(8, now - lastMotion), -2.25, 2.25)
    lastMotion = now
    seek(t)
  }
  progress.onpointerdown = (ev) => {
    finishDrawing()
    player.holding = seekPointer = true
    progress.setPointerCapture(ev.pointerId)
  }
  progress.oninput = () => {
    if (drawingMode) finishDrawing()
    scrub(+progress.value)
  }
  progress.onpointerup =
    progress.onpointercancel =
    progress.onlostpointercapture =
      () => {
        player.holding = seekPointer = false
        show()
      }

  type Handle = {
    id: number
    source: HTMLCanvasElement
    x: number
    y: number
    moved: boolean
    kind: 'pen' | 'wheel' | 'drag'
    a: number
    ox: number
    oy: number
    sign: boolean
  }
  let active: Handle | null = null
  function userPoint(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 2 - 1,
      y = 1 - ((e.clientY - r.top) / r.height) * 2
    return engine.findPage(x, y)
  }
  const canDraw = () => player.t >= 13.85 && player.t <= 18.92
  const angle = (x: number, y: number, ox: number, oy: number) => Math.atan2(y - oy, x - ox)
  function begin(e: PointerEvent, target: HTMLCanvasElement) {
    if (active || open() || !e.isPrimary || e.button !== 0) return
    const now = performance.now(),
      r = target.getBoundingClientRect()
    let ox = r.left + r.width / 2,
      oy = r.top + r.height / 2
    const x = e.clientX,
      y = e.clientY
    const who: Handle = {
      id: e.pointerId,
      source: target,
      x,
      y,
      moved: false,
      kind: 'drag',
      a: 0,
      ox,
      oy,
      sign: drawingMode,
    }
    if (target === canvas && canDraw()) {
      const pt = userPoint(e)
      if (pt && player.startStroke(pt.x, pt.y, e.timeStamp)) {
        drawingMode = false
        invite.hidden = true
        who.kind = 'pen'
        dirty = true
      } else if (drawingMode) return
    }
    if (who.kind !== 'pen') {
      const wheel = engine.wheel()
      if (target === canvas) {
        ox += wheel.x * r.width * 0.5
        oy -= wheel.y * r.height * 0.5
      }
      const dist = Math.hypot(x - ox, y - oy)
      if (
        target === dial ||
        (dist > r.height * wheel.r * 0.14 &&
          dist < r.height * wheel.r * 0.59 &&
          (player.t < 11.7 || player.t > 73 || (player.t > 52 && player.t < 58)))
      ) {
        who.kind = 'wheel'
        who.a = angle(x, y, ox, oy)
        who.ox = ox
        who.oy = oy
      }
      if (drawingMode) finishDrawing()
      canvas.classList.add('active')
    }
    target.setPointerCapture(e.pointerId)
    active = who
    player.holding = true
    lastMotion = now
    dragSpeed = 0
  }
  function move(e: PointerEvent) {
    if (!active || e.pointerId !== active.id) return
    const a = active
    const x = e.clientX,
      y = e.clientY,
      now = performance.now()
    if (a.kind === 'pen') {
      const events = e.getCoalescedEvents?.()
      for (const sample of events?.length ? events : [e]) {
        const pt = userPoint(sample)
        if (pt) {
          player.point(pt.x, pt.y, sample.timeStamp)
          dirty = true
        }
      }
      return
    }
    if (!a.moved && Math.hypot(x - a.x, y - a.y) < 3.3) return
    a.moved = true
    let delta = ((x - a.x) / canvas.clientWidth) * 26
    if (a.kind === 'wheel') {
      const next = angle(x, y, a.ox, a.oy)
      delta = rimSeconds(unwrapAngle(a.a, next))
      a.a = next
    }
    a.x = x
    a.y = y
    dragSpeed = clamp((delta * 1000) / Math.max(8, now - lastMotion), -2, 2)
    lastMotion = now
    player.wind(delta)
    dirty = true
  }
  function end(e: PointerEvent) {
    if (!active || active.id !== e.pointerId) return
    const who = active
    active = null
    player.holding = false
    if (who.kind === 'pen') {
      if (e.type === 'pointerup') {
        const pt = userPoint(e)
        if (pt) player.point(pt.x, pt.y, e.timeStamp)
      }
      if (player.drawing && player.drawing.length > 1) {
        player.finishStroke()
        player.paused = who.sign ? false : player.paused
        finishDrawing()
        say('Your mark is on the sheet', 1700)
      } else {
        player.drawing = null
        drawMode()
      }
    } else if (!who.moved && e.type === 'pointerup') toggle()
    dirty = true
    canvas.classList.remove('active')
    show()
  }
  for (const item of [canvas, dial]) {
    item.onpointerdown = (ev) => begin(ev, item)
    item.onpointermove = move
    item.onpointerup = item.onpointercancel = item.onlostpointercapture = end
  }
  canvas.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey || drawingMode) return
    e.preventDefault()
    player.wind(clamp((e.deltaX + e.deltaY) * 0.007, -1.9, 1.9))
    dirty = true
    show()
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || open() || active) return
    if (e.key === 'Escape') {
      if (theatre.classList.contains('focused')) focusMode(false)
      theatre.classList.remove('clean')
      show()
      if (drawingMode) {
        finishDrawing()
        player.paused = drawWasPaused
        updatePlayback()
      }
      closeChapters()
      return
    }
    if (e.target === progress && ['ArrowUp', 'ArrowDown', 'End'].includes(e.key)) return
    if (e.key === ' ' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
    if (e.repeat && !e.key.startsWith('Arrow')) return
    const k = e.key.toLowerCase()
    if (k === 'h') {
      const hide = !theatre.classList.contains('clean') && !theatre.classList.contains('still')
      closeChapters()
      show()
      theatre.classList.toggle('clean', hide)
      return
    }
    theatre.classList.remove('clean')
    show()
    if (k === ' ' || k === 'k') toggle()
    else if (k === 'r') reverse()
    else if (k === 'f') fullscreen.click()
    else if (k === 'm') audio()
    else if (k === 'd') drawMode()
    else if (k === 'i') $('info').click()
    else if (k === 's') openPrint()
    else if (k === 'arrowleft' || k === 'arrowright') {
      finishDrawing()
      player.wind((k === 'arrowleft' ? -1 : 1) * (e.shiftKey ? 0.2 : 3))
      dirty = true
    } else if (/^[1-5]$/.test(k)) jump(+k - 1)
    else if (k === 'home') jump(0)
    else return
    e.preventDefault()
  })
  const rail = $('rail'),
    elapsed = $('elapsed')
  let current = -1,
    previousSecond = -1
  function chrome(now: number) {
    const t = player.t
    const index = chapterAt(t)
    if (current !== index) {
      selections.forEach((option, i) => option.setAttribute('aria-current', String(index === i)))
      previousSecond = -1
      current = index
      chapter.querySelector('span')!.textContent = chapters[index].title
    }
    if (!seekPointer) progress.value = String(t)
    if (previousSecond !== Math.floor(t)) {
      previousSecond = Math.floor(t)
      elapsed.textContent = timestamp(t)
      progress.setAttribute('aria-valuetext', timestamp(t) + ' of 1:20, ' + chapters[index].title)
    }
    rail.style.setProperty('--fill', (t / PERIOD) * 100 + '%')
    canvas.classList.toggle('sign', canDraw())
    const still = now - inputAt > 3900 && player.playing && menu.hidden && !open()
    if (still && !theatre.classList.contains('still')) {
      theatre.classList.add('still')
      canvas.classList.add('hiddenCursor')
    }
    let copy = now < until ? transient : ''
    if (!copy && player.playing) {
      if (player.reel > 0 && player.reel < 5.26) copy = 'Drag the wheel to wind time'
      if (canDraw() && t < 17.14) copy = 'Draw one stroke on the paper'
      if (player.memory && t > 1.48 && t < 5.85) copy = 'Watch the printer across the hall'
    }
    if (active || drawingMode || !menu.hidden || open() || theatre.classList.contains('clean')) copy = ''
    if (hint.textContent !== copy) hint.textContent = copy
    hint.classList.toggle('active', !!copy)
    const caption = $('wheel-caption')
    if (caption.textContent !== (copy || 'Turn the wheel to wind time'))
      caption.textContent = copy || 'Turn the wheel to wind time'
    spinDial(t)
  }
  function frame(now: number) {
    const dt = Math.max(0, (now - then) * 0.001)
    then = now
    requestAnimationFrame(frame)
    if (document.hidden || open()) return
    const run = player.playing
    player.advance(Math.min(0.11, dt))
    // Paused and idle views need no drawing, DOM writes or dial rotation.
    if (!dirty && !run && now > Math.max(until, inputAt, lastMotion) + 350) return
    if (dirty || run) {
      if (player.drawing) engine.mark.set(player.drawing)
      else if (engine.mark.points !== player.stroke) engine.mark.set(player.stroke)
      engine.draw(player.reel, player.visibleTime(), player.memory)
      dirty = false
      if (!stageReady) {
        stageReady = true
        theatre.classList.add('loaded')
        then = performance.now()
      }
      if (run && dt > 0) {
        samples++
        if (dt > 0.037) slow++
        if (dt < 0.022) fast++
        if (samples >= 80) {
          const previous = fpsTarget
          if (slow > 33) fpsTarget = Math.max(0.71, fpsTarget * 0.83)
          else if (fast > 75) fpsTarget = Math.min(Math.min(1.625, devicePixelRatio), fpsTarget * 1.09)
          if (Math.abs(previous - fpsTarget) > 0.01) renderSize()
          samples = slow = fast = 0
        }
      }
    }
    chrome(now)
    const scrub = player.holding && now - lastMotion < 145
    sound.update(player.reel, run ? player.speed : scrub ? dragSpeed : 0, scrub)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.hush()
    then = performance.now()
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    sound.hush()
    fail('The graphics context was interrupted. Waiting for your browser to restore it…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    location.reload()
  })
  updatePlayback()
  frame(then)
}

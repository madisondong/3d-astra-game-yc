import press from './sounds/press.mp3?inline'
import water from './sounds/ink.mp3?inline'
import paper from './sounds/page.mp3?inline'
import { cues, flutter, roomMix } from './acoustics.ts'
import { clamp, mod, PERIOD } from './space.ts'

// Three local stereo recordings. The reverse copies share the same timeline
// as the forward buffers, including when a player changes direction mid-drag.
type Clip = { forward: AudioBuffer; reverse: AudioBuffer }
const quiet = 0.00001

export class RoomTone {
  private ctx?: AudioContext
  private clips?: Clip[]
  private ready?: Promise<void>
  private master?: GainNode
  private bed: { src: AudioBufferSourceNode; level: GainNode; pan: StereoPannerNode }[] = []
  private sounds = new Set<AudioBufferSourceNode>()
  private sync = 0
  private last = 0
  private speed = 0
  enabled = false
  async switch(on: boolean) {
    this.enabled = on
    if (!on) {
      this.hush()
      return
    }
    const c = this.ctx ?? (this.ctx = new AudioContext())
    await c.resume()
    if (!this.master) {
      this.master = c.createGain()
      this.master.gain.value = quiet
      this.master.connect(c.destination)
    }
    this.ready ??= Promise.all(
      [press, water, paper].map(async (url) => {
        // Vite bundles these MP3s as data URLs, so local/offline playback
        // does not need a network request or a CSP connect-src exception.
        const data = url.startsWith('data:')
          ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (letter) => letter.charCodeAt(0)).buffer
          : await (await fetch(url)).arrayBuffer()
        const a = await c.decodeAudioData(data)
        const b = c.createBuffer(a.numberOfChannels, a.length, a.sampleRate)
        for (let k = 0; k < a.numberOfChannels; k++) {
          const reverse = b.getChannelData(k)
          reverse.set(a.getChannelData(k))
          reverse.reverse()
        }
        return { forward: a, reverse: b }
      }),
    ).then((clips) => {
      this.clips = clips
    })
    try {
      await this.ready
    } catch (e) {
      this.ready = undefined
      throw e
    }
  }
  hush() {
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(quiet, now, 0.028)
    for (const h of this.bed) {
      h.level.gain.setTargetAtTime(quiet, now, 0.026)
      h.src.stop(now + 0.18)
    }
    this.bed = []
    this.sounds.forEach((src) => src.stop(now + 0.15))
    this.sounds.clear()
    this.speed = 0
  }
  update(elapsed: number, rate: number, scrubbing = false) {
    const c = this.ctx,
      master = this.master,
      clips = this.clips
    if (!this.enabled || !c || !master || !clips) return
    if (!rate || document.hidden) {
      if (this.bed.length) this.hush()
      return
    }
    const t = mod(elapsed, PERIOD),
      now = c.currentTime
    const { gain, pan } = roomMix(t)
    if (
      Math.sign(this.speed) !== Math.sign(rate) ||
      Math.abs(elapsed - (this.sync + now * this.speed)) > 0.33
    ) {
      this.hush()
      this.sync = elapsed - now * rate
      this.speed = rate
      for (let i = 0; i < 2; i++) {
        const src = c.createBufferSource(),
          level = c.createGain(),
          pan = c.createStereoPanner()
        level.gain.value = quiet
        src.buffer = rate < 0 ? clips[i].reverse : clips[i].forward
        src.loop = true
        src.connect(level).connect(pan).connect(master)
        src.start(now, mod(rate < 0 ? -t : t, 10))
        this.bed.push({ src, level, pan })
      }
    }
    master.gain.setTargetAtTime(scrubbing ? 0.38 : 0.73, now, 0.032)
    this.bed.forEach((h, i) => {
      h.src.playbackRate.setTargetAtTime(clamp(Math.abs(rate), 0.32, 2.22), now, 0.04)
      h.level.gain.setTargetAtTime(gain[i], now, 0.036)
      h.pan.pan.setTargetAtTime(pan[i], now, 0.2)
    })
    if (!scrubbing && Math.abs(this.last - t) < 0.29) {
      for (const [j, cue] of cues.entries()) {
        if ((this.last - cue) * (t - cue) > 0 || this.last === t) continue
        const src = c.createBufferSource()
        const clip = clips[2]
        src.buffer = rate > 0 ? clip.forward : clip.reverse
        const pan = c.createStereoPanner()
        const effect = flutter(j)
        pan.pan.value = effect.pan
        src.playbackRate.value = effect.rate
        src.connect(pan).connect(master)
        src.start(now, effect.offset, effect.length)
        this.sounds.add(src)
        src.onended = () => this.sounds.delete(src)
      }
    }
    this.last = t
  }
}

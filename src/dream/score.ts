import track from './orrery.mp3?inline'
import { mod } from '../space.ts'
import { TOUR } from './voyage.ts'

// Decode once after a user gesture. Camera motion and score use the same
// playhead, including when a seek or direction change interrupts a phrase.
export class Score {
  enabled = false
  private context?: AudioContext
  private decoding?: Promise<AudioBuffer>
  private buffer?: AudioBuffer
  private reverse?: AudioBuffer
  private playing?: {
    source: AudioBufferSourceNode
    gain: GainNode
    offset: number
    start: number
    direction: number
  }
  async set(on: boolean) {
    this.enabled = on
    if (!on) {
      this.stop()
      return
    }
    const c = (this.context ??= new AudioContext())
    await c.resume()
    this.decoding ??= (async () => {
      const bytes = track.startsWith('data:')
        ? Uint8Array.from(atob(track.slice(track.indexOf(',') + 1)), (s) => s.charCodeAt(0)).buffer
        : await (await fetch(track)).arrayBuffer()
      return c.decodeAudioData(bytes)
    })()
    this.buffer = await this.decoding
  }
  stop() {
    if (!this.context || !this.playing) return
    const t = this.context.currentTime,
      { gain, source } = this.playing
    gain.gain.setTargetAtTime(0.00001, t, 0.025)
    source.stop(t + 0.18)
    this.playing = undefined
  }
  sync(time: number, direction: number) {
    const c = this.context,
      a = this.buffer
    if (!this.enabled || !c || !a) return
    if (!direction) {
      this.stop()
      return
    }
    const now = c.currentTime,
      offset = mod(direction * time, TOUR)
    if (this.playing) {
      const heard = this.playing.offset + now - this.playing.start
      const diff = mod(heard - offset + TOUR / 2, TOUR) - TOUR / 2
      if (this.playing.direction === direction && Math.abs(diff) < 0.24) return
      this.stop()
    }
    if (direction < 0 && !this.reverse) {
      const b = c.createBuffer(a.numberOfChannels, a.length, a.sampleRate)
      for (let k = 0; k < a.numberOfChannels; k++) {
        b.getChannelData(k).set(a.getChannelData(k))
        b.getChannelData(k).reverse()
      }
      this.reverse = b
    }
    const source = c.createBufferSource(),
      gain = c.createGain()
    source.buffer = direction > 0 ? a : this.reverse!
    source.loop = true
    source.loopEnd = Math.min(a.duration, TOUR)
    gain.gain.value = 0.00001
    gain.gain.setTargetAtTime(0.715, now, 0.072)
    source.connect(gain).connect(c.destination)
    source.start(now, offset)
    this.playing = { source, gain, offset, start: now, direction }
  }
}

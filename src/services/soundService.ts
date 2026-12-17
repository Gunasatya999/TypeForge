import type { SoundSettings } from '../types/typing'

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 0.6,
  errorSound: true,
  completionSound: true,
}

// 5 acoustic variation profiles for regular keys to prevent robotic repetition
const NORMAL_KEY_VARIATIONS = [
  { freqStart: 1020, freqEnd: 380, filterFreq: 1150, q: 3.2, duration: 0.024, clickGain: 0.38 },
  { freqStart: 940, freqEnd: 330, filterFreq: 1050, q: 3.5, duration: 0.026, clickGain: 0.36 },
  { freqStart: 1080, freqEnd: 410, filterFreq: 1250, q: 3.0, duration: 0.022, clickGain: 0.40 },
  { freqStart: 970, freqEnd: 350, filterFreq: 1080, q: 3.4, duration: 0.025, clickGain: 0.37 },
  { freqStart: 1050, freqEnd: 390, filterFreq: 1200, q: 3.1, duration: 0.023, clickGain: 0.39 },
]

class SoundService {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isUnlocked = false
  private variationCounter = 0
  private noiseBuffer: AudioBuffer | null = null

  /**
   * Initializes or resumes the Web Audio context on the first user interaction.
   */
  public unlockAudioContext(): void {
    if (this.isUnlocked && this.ctx && this.ctx.state === 'running') return

    try {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

      if (!AudioCtxClass) return

      if (!this.ctx) {
        this.ctx = new AudioCtxClass()
        this.masterGain = this.ctx.createGain()
        this.masterGain.connect(this.ctx.destination)
        this.noiseBuffer = this.createNoiseBuffer(this.ctx)
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {})
      }

      this.isUnlocked = true
    } catch {
      // Gracefully ignore environments that restrict audio
    }
  }

  /**
   * Generates a reusable micro-buffer of white noise for tactile switch transient clicks.
   */
  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = Math.floor(ctx.sampleRate * 0.01) // 10ms of noise
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const output = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  private getAudioContext(): { ctx: AudioContext; masterGain: GainNode } | null {
    if (!this.ctx) {
      this.unlockAudioContext()
    }
    if (!this.ctx || !this.masterGain) return null

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    return { ctx: this.ctx, masterGain: this.masterGain }
  }

  /**
   * NORMAL KEY:
   * Plays a crisp mechanical click with subtle acoustic variation across keystrokes.
   */
  public playKeySound(settings: SoundSettings): void {
    if (!settings.enabled || settings.volume <= 0) return
    const bundle = this.getAudioContext()
    if (!bundle) return
    const { ctx, masterGain } = bundle

    const now = ctx.currentTime

    // Cycle through variations with subtle jitter
    const profile = NORMAL_KEY_VARIATIONS[this.variationCounter % NORMAL_KEY_VARIATIONS.length]
    this.variationCounter = (this.variationCounter + 1) % NORMAL_KEY_VARIATIONS.length

    // 1. Tactile high transient snap (keycap impact)
    if (this.noiseBuffer) {
      const noiseSource = ctx.createBufferSource()
      noiseSource.buffer = this.noiseBuffer

      const noiseFilter = ctx.createBiquadFilter()
      noiseFilter.type = 'highpass'
      noiseFilter.frequency.setValueAtTime(2200, now)

      const noiseGain = ctx.createGain()
      const nVol = settings.volume * 0.18
      noiseGain.gain.setValueAtTime(nVol, now)
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.007)

      noiseSource.connect(noiseFilter)
      noiseFilter.connect(noiseGain)
      noiseGain.connect(masterGain)

      noiseSource.start(now)
      noiseSource.stop(now + 0.008)
    }

    // 2. Resonant mechanical switch body
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(profile.freqStart + (Math.random() * 20 - 10), now)
    osc.frequency.exponentialRampToValueAtTime(profile.freqEnd, now + profile.duration)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(profile.filterFreq, now)
    filter.Q.setValueAtTime(profile.q, now)

    const vol = settings.volume * profile.clickGain
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(masterGain)

    osc.start(now)
    osc.stop(now + profile.duration + 0.005)
  }

  /**
   * SPACE:
   * Deeper, thicker sound with heavy bottom-out resonance and low stabilizer thump.
   */
  public playSpaceSound(settings: SoundSettings): void {
    if (!settings.enabled || settings.volume <= 0) return
    const bundle = this.getAudioContext()
    if (!bundle) return
    const { ctx, masterGain } = bundle

    const now = ctx.currentTime

    // 1. Deep mechanical body (sub-thock)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()

    osc.type = 'sine'
    // Deep fundamental around 250Hz dropping to 110Hz for weight
    osc.frequency.setValueAtTime(260, now)
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(460, now)

    const thockVol = settings.volume * 0.55
    gain.gain.setValueAtTime(thockVol, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(masterGain)

    osc.start(now)
    osc.stop(now + 0.048)

    // 2. Stabilizer contact snap (crisp thick clack)
    const snapOsc = ctx.createOscillator()
    const snapFilter = ctx.createBiquadFilter()
    const snapGain = ctx.createGain()

    snapOsc.type = 'triangle'
    snapOsc.frequency.setValueAtTime(520, now)
    snapOsc.frequency.exponentialRampToValueAtTime(180, now + 0.035)

    snapFilter.type = 'bandpass'
    snapFilter.frequency.setValueAtTime(620, now)
    snapFilter.Q.setValueAtTime(2.0, now)

    const snapVol = settings.volume * 0.32
    snapGain.gain.setValueAtTime(snapVol, now)
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)

    snapOsc.connect(snapFilter)
    snapFilter.connect(snapGain)
    snapGain.connect(masterGain)

    snapOsc.start(now)
    snapOsc.stop(now + 0.038)
  }

  /**
   * BACKSPACE:
   * Distinct mechanical sound with higher snap and metallic return characteristic.
   */
  public playBackspaceSound(settings: SoundSettings): void {
    if (!settings.enabled || settings.volume <= 0) return
    const bundle = this.getAudioContext()
    if (!bundle) return
    const { ctx, masterGain } = bundle

    const now = ctx.currentTime

    // Distinct snappy return switch click
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    // Distinctive 1250Hz snap dropping sharply to 300Hz
    osc.frequency.setValueAtTime(1280, now)
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.024)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1400, now)
    filter.Q.setValueAtTime(4.2, now)

    const vol = settings.volume * 0.32
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(masterGain)

    osc.start(now)
    osc.stop(now + 0.026)
  }

  /**
   * ERROR:
   * Very short, soft error tone (gentle, unobtrusive, muted feedback).
   */
  public playErrorSound(settings: SoundSettings): void {
    if (!settings.enabled || !settings.errorSound || settings.volume <= 0) return
    const bundle = this.getAudioContext()
    if (!bundle) return
    const { ctx, masterGain } = bundle

    const now = ctx.currentTime

    // Pure soft sine tone, gentle muted low bloop (320Hz -> 220Hz over 35ms)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(320, now)
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035)

    const softVol = settings.volume * 0.22
    // Soft attack to avoid sharp click
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(softVol, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)

    osc.connect(gain)
    gain.connect(masterGain)

    osc.start(now)
    osc.stop(now + 0.038)
  }

  /**
   * FINISH:
   * Short, crisp, uplifting success chime (bright two-tone celebratory chime).
   */
  public playCompletionSound(settings: SoundSettings): void {
    if (!settings.enabled || !settings.completionSound || settings.volume <= 0) return
    const bundle = this.getAudioContext()
    if (!bundle) return
    const { ctx, masterGain } = bundle

    const now = ctx.currentTime
    // Uplifting two-tone chime: G5 (784Hz) -> C6 (1046.5Hz)
    const notes = [
      { freq: 783.99, delay: 0.0, dur: 0.11 },
      { freq: 1046.5, delay: 0.08, dur: 0.16 },
    ]

    notes.forEach(({ freq, delay, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + delay)

      const noteVol = settings.volume * 0.26
      gain.gain.setValueAtTime(0.0001, now + delay)
      gain.gain.linearRampToValueAtTime(noteVol, now + delay + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur)

      osc.connect(gain)
      gain.connect(masterGain)

      osc.start(now + delay)
      osc.stop(now + delay + dur + 0.01)
    })
  }
}

export const soundService = new SoundService()

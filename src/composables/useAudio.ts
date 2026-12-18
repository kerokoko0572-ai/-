import { onBeforeUnmount, ref } from 'vue'

/** All audio is synthesized here; no recordings, soundtrack, or network requests. */
export function useAudio() {
  const enabled = ref(false)
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let disposed = false
  let started = false
  let lastWriting = 0
  let crackleTimer: ReturnType<typeof setInterval> | undefined
  const sources = new Set<AudioScheduledSourceNode>()
  const ambience: AudioNode[] = []

  function register<T extends AudioScheduledSourceNode>(node: T): T {
    sources.add(node)
    node.addEventListener('ended', () => { sources.delete(node); node.disconnect() }, { once: true })
    return node
  }

  function noiseBuffer(seconds: number): AudioBuffer {
    const buffer = context!.createBuffer(1, Math.ceil(context!.sampleRate * seconds), context!.sampleRate)
    const data = buffer.getChannelData(0)
    // Smoothed noise keeps the atmosphere quiet and free of sharp high frequencies.
    let previous = 0
    for (let i = 0; i < data.length; i++) { previous = (previous + (Math.random() * 2 - 1) * .08) / 1.08; data[i] = previous * 3 }
    return buffer
  }

  function tone(frequency: number, duration: number, volume: number, delay = 0, endFrequency = frequency, type: OscillatorType = 'sine') {
    if (!context || !master || !enabled.value) return
    const time = context.currentTime + delay
    const oscillator = register(context.createOscillator())
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, time)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), time + duration)
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(volume, time + Math.min(.035, duration * .18))
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration)
    oscillator.connect(gain); gain.connect(master)
    oscillator.addEventListener('ended', () => gain.disconnect(), { once: true })
    oscillator.start(time); oscillator.stop(time + duration + .02)
  }

  function rustle(duration: number, volume: number, cutoff = 900) {
    if (!context || !master || !enabled.value) return
    const source = register(context.createBufferSource())
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = noiseBuffer(duration)
    filter.type = 'bandpass'; filter.frequency.value = cutoff; filter.Q.value = .7
    gain.gain.setValueAtTime(.0001, context.currentTime)
    gain.gain.linearRampToValueAtTime(volume, context.currentTime + Math.min(.07, duration / 3))
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + duration)
    source.connect(filter); filter.connect(gain); gain.connect(master)
    source.addEventListener('ended', () => { filter.disconnect(); gain.disconnect() }, { once: true })
    source.start(); source.stop(context.currentTime + duration)
  }

  function createAmbience() {
    if (!context || !master) return
    const wind = register(context.createBufferSource())
    const windFilter = context.createBiquadFilter()
    const windGain = context.createGain()
    wind.buffer = noiseBuffer(5); wind.loop = true
    windFilter.type = 'lowpass'; windFilter.frequency.value = 350
    windGain.gain.value = .12
    wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); wind.start()
    ambience.push(windFilter, windGain)
    for (const [frequency, volume] of [[110, .018], [164.81, .011], [220.23, .006]]) {
      const oscillator = register(context.createOscillator())
      const gain = context.createGain()
      oscillator.frequency.value = frequency!; gain.gain.value = volume!
      oscillator.connect(gain); gain.connect(master); oscillator.start(); ambience.push(gain)
    }
    crackleTimer = setInterval(() => {
      if (enabled.value && !document.hidden && Math.random() > .3) rustle(.035 + Math.random() * .08, .035, 650 + Math.random() * 1200)
    }, 780)
  }

  async function initialize() {
    if (disposed) return false
    if (!context) {
      const Constructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Constructor) return false
      context = new Constructor()
      master = context.createGain(); master.gain.value = 0; master.connect(context.destination)
      createAmbience()
    }
    if (context.state === 'suspended') await context.resume()
    return true
  }

  async function start() {
    // Replaying a letter must never undo the visitor's mute choice.
    if (started || disposed) return
    started = true
    try {
      if (await initialize()) {
        enabled.value = true
        master!.gain.setTargetAtTime(.42, context!.currentTime, .35)
      }
    } catch { enabled.value = false }
  }

  async function toggle() {
    if (disposed) return
    try {
      if (!await initialize()) return
      started = true; enabled.value = !enabled.value
      master!.gain.setTargetAtTime(enabled.value ? .42 : 0, context!.currentTime, .12)
    } catch { enabled.value = false }
  }

  function play(cue: string) {
    if (!enabled.value || !context || disposed) return
    if (cue === 'wing') { rustle(.65, .28, 460); rustle(.32, .10, 700) }
    else if (cue === 'owl') { tone(390, .36, .07, 0, 315); tone(365, .5, .055, .42, 300) }
    else if (cue === 'paper') { rustle(.75, .25, 1200) }
    else if (cue === 'seal') { rustle(.12, .4, 1650); tone(150, .12, .07, 0, 70) }
    else if (cue === 'writing') {
      if (context.currentTime - lastWriting < .14) return
      lastWriting = context.currentTime; rustle(.15, .055, 1800)
    } else if (cue === 'success') {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => tone(frequency, 1.5, .065, i * .13))
      rustle(.65, .05, 2400)
    } else { [880, 1318.5, 1760].forEach((frequency, i) => tone(frequency, .7, .035, i * .09)) }
  }

  function dispose() {
    if (disposed) return
    disposed = true; enabled.value = false
    if (crackleTimer) clearInterval(crackleTimer)
    sources.forEach(source => { try { source.stop() } catch { /* already ended */ } source.disconnect() })
    sources.clear(); ambience.forEach(node => node.disconnect()); master?.disconnect()
    void context?.close().catch(() => {})
  }
  onBeforeUnmount(dispose)
  return { enabled, start, toggle, play, dispose }
}

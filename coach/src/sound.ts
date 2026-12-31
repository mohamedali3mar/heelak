import { buzz } from './native'

let audio: AudioContext | null = null
/** A phone only allows sound that was started by a touch. */
export function wakeSound() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    audio = null
  }
}

function tone(at: number, long: number, pitch: number, loud: number, tremble = 0) {
  if (!audio) return
  const start = audio.currentTime + at
  const voice = audio.createOscillator()
  const gain = audio.createGain()
  voice.type = 'triangle'
  voice.frequency.value = pitch
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(loud, start + 0.015)
  gain.gain.setValueAtTime(loud, start + Math.max(0.016, long - 0.05))
  gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
  voice.connect(gain).connect(audio.destination)
  voice.start(start)
  voice.stop(start + long)
  if (!tremble) return
  const pea = audio.createOscillator()
  const swing = audio.createGain()
  pea.frequency.value = 38
  swing.gain.value = tremble
  pea.connect(swing).connect(voice.frequency)
  pea.start(start)
  pea.stop(start + long)
}

/** The whistle of the coach: short and then long. */
export function whistle() {
  buzz([200, 100, 400])
  tone(0, 0.16, 2650, 0.28, 170)
  tone(0.24, 0.55, 2650, 0.28, 170)
}
export function tick() {
  buzz(15)
  tone(0, 0.07, 880, 0.12)
}

// Synthesized with WebAudio: no audio files to download.
let ctx: AudioContext | null = null
let vol = 0.25
let muted = false

export function setSound(volume: number, mute: boolean) { vol = volume; muted = mute }

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'square', gain = 1) {
  if (muted) return
  ctx ??= new AudioContext()
  const t = ctx.currentTime + at
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(vol * gain * 0.2, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur)
}

export const sfx = {
  key: () => tone(1800 + Math.random() * 200, 0, 0.02, 'square', 0.15),
  win: (stars: number) => [523, 659, 784, 1047].slice(0, stars + 1).forEach((f, i) => tone(f, i * 0.07, 0.15)),
  fail: () => { tone(160, 0, 0.18, 'sawtooth'); tone(110, 0.1, 0.25, 'sawtooth') },
  error: () => tone(220, 0, 0.12, 'square', 0.6),
  combo: (n: number) => tone(440 * Math.pow(2, Math.min(n, 12) / 12), 0, 0.1, 'triangle'),
  boss: () => [196, 233, 262, 311, 392].forEach((f, i) => tone(f, i * 0.12, 0.3, 'sawtooth', 0.8)),
}

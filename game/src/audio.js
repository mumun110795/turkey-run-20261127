// Small WebAudio sound effects, synthesised in code (no audio files, nothing to load).
// The context is created lazily on the first user gesture, as browsers require; every
// call is a no-op until then, and a no-op forever where audio is unavailable.

let context = null;
let master = null;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
  } catch {
    context = null;
  }
  return context;
}

/** Call from a click or key handler so later sounds are allowed to play. */
export function unlockAudio() {
  const ac = ensureContext();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

/** One oscillator blip with an pitch glide and a quick decay. */
function blip({ type = 'square', from = 440, to = null, seconds = 0.12, delay = 0, volume = 1 }) {
  const ac = ensureContext();
  if (!ac || ac.state !== 'running' || master === null) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

/** A short filtered noise burst, for thuds and rustles. */
function noiseBurst({ seconds = 0.1, delay = 0, volume = 0.7, frequency = 400 }) {
  const ac = ensureContext();
  if (!ac || ac.state !== 'running' || master === null) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frequency;
  const gain = ac.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(t0);
}

export const sounds = {
  jump() {
    blip({ type: 'square', from: 300, to: 620, seconds: 0.11, volume: 0.5 });
  },
  squawk() {
    blip({ type: 'sawtooth', from: 880, to: 340, seconds: 0.16, volume: 0.8 });
    blip({ type: 'sawtooth', from: 990, to: 420, seconds: 0.14, delay: 0.07, volume: 0.6 });
  },
  corn() {
    blip({ type: 'sine', from: 740, seconds: 0.07, volume: 0.7 });
    blip({ type: 'sine', from: 1180, seconds: 0.1, delay: 0.06, volume: 0.7 });
  },
  nearMiss() {
    noiseBurst({ seconds: 0.16, volume: 0.5, frequency: 2400 });
    blip({ type: 'triangle', from: 1200, to: 1800, seconds: 0.1, volume: 0.4 });
  },
  thud() {
    noiseBurst({ seconds: 0.14, volume: 0.9, frequency: 300 });
    blip({ type: 'sine', from: 130, to: 60, seconds: 0.16, volume: 0.9 });
  },
  spotted() {
    blip({ type: 'square', from: 660, seconds: 0.08, volume: 0.7 });
    blip({ type: 'square', from: 660, seconds: 0.08, delay: 0.11, volume: 0.7 });
    blip({ type: 'square', from: 990, seconds: 0.16, delay: 0.22, volume: 0.8 });
  },
  knifeWhistle() {
    blip({ type: 'sine', from: 2100, to: 900, seconds: 0.22, volume: 0.25 });
  },
  flame() {
    noiseBurst({ seconds: 0.3, volume: 0.35, frequency: 900 });
  },
  caught() {
    blip({ type: 'sawtooth', from: 392, seconds: 0.18, volume: 0.7 });
    blip({ type: 'sawtooth', from: 370, seconds: 0.18, delay: 0.18, volume: 0.7 });
    blip({ type: 'sawtooth', from: 349, seconds: 0.18, delay: 0.36, volume: 0.7 });
    blip({ type: 'sawtooth', from: 262, seconds: 0.42, delay: 0.54, volume: 0.8 });
  },
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => blip({ type: 'triangle', from: f, seconds: 0.16, delay: i * 0.11, volume: 0.8 }));
    blip({ type: 'triangle', from: 1319, seconds: 0.34, delay: 0.46, volume: 0.8 });
  },
  click() {
    blip({ type: 'sine', from: 520, seconds: 0.05, volume: 0.5 });
  },
};

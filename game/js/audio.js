// audio.js — procedural WebAudio: ticks, clicks, dials, piano, chimes.
// No audio files; every sound is synthesized so the game plays offline.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.18, type = "sine", gain = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + when;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur = 0.12, gain = 0.1, freq = 1800, when = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + when;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

const NOTE_FREQ = { C: 261.63, D: 293.66, E: 329.63, G: 392.0, A: 440.0, "C′": 523.25 };

export function playPianoNote(note) {
  const f = NOTE_FREQ[note] ?? 330;
  tone(f, 0.9, "triangle", 0.22);
  tone(f * 2, 0.5, "sine", 0.07);
  tone(f * 3, 0.25, "sine", 0.03);
}

export function playSound(name, arg) {
  switch (name) {
    case "click": tone(880, 0.06, "square", 0.05); break;
    case "pickup": tone(660, 0.12, "triangle", 0.14); tone(990, 0.16, "triangle", 0.12, 0.07); break;
    case "unlock": noise(0.1, 0.14, 900); tone(220, 0.2, "square", 0.1, 0.05);
      tone(523, 0.3, "triangle", 0.14, 0.14); tone(784, 0.4, "triangle", 0.12, 0.24); break;
    case "clunk": tone(98, 0.35, "sine", 0.3, 0, 55); noise(0.16, 0.12, 300); break;
    case "buzz": tone(140, 0.28, "sawtooth", 0.1); tone(147, 0.28, "sawtooth", 0.08); break;
    case "sour": tone(311, 0.4, "triangle", 0.16); tone(330, 0.4, "triangle", 0.14); break;
    case "note": playPianoNote(arg); break;
    case "wind": for (let i = 0; i < 6; i++) noise(0.05, 0.1, 2400, i * 0.09); break;
    case "chime": [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, "sine", 0.13, i * 0.13)); break;
    case "moth": tone(1175, 0.3, "sine", 0.09); tone(1568, 0.45, "sine", 0.08, 0.1); break;
    case "tick": noise(0.03, 0.05, 3200); break;
    case "escape":
      [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.9, "triangle", 0.15, i * 0.16));
      noise(0.8, 0.05, 600, 0.2); break;
    case "owl": tone(392, 0.22, "sine", 0.1, 0, 349); tone(392, 0.3, "sine", 0.09, 0.3, 330); break;
    case "purr": for (let i = 0; i < 8; i++) tone(58, 0.09, "sine", 0.14, i * 0.11); break;
    default: break;
  }
}

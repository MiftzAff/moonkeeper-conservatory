// audio.js — procedural WebAudio: ticks, clicks, chimes, a low moon hum.
// No assets, no network; every sound is a few oscillators with envelopes.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.18, type = "sine", gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  click:  () => tone(620, 0.07, "triangle", 0.08),
  pickup: () => { tone(880, 0.16, "sine", 0.12); tone(1318, 0.24, "sine", 0.1, 0.09); },
  unlock: () => { tone(196, 0.12, "square", 0.05); tone(523, 0.2, "triangle", 0.12, 0.1); tone(784, 0.3, "sine", 0.12, 0.2); },
  denied: () => tone(160, 0.22, "sawtooth", 0.05, 0, -60),
  dial:   () => tone(340, 0.06, "square", 0.045),
  keypad: () => tone(1046, 0.09, "sine", 0.09),
  tick:   () => tone(1500, 0.03, "square", 0.018),
  creak:  () => tone(110, 0.7, "sawtooth", 0.035, 0, 70),
  win:    () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, "sine", 0.12, i * 0.14)),
};

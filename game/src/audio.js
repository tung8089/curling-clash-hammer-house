// Tiny WebAudio rink: granite clacks, ice hiss while sweeping, crowd pops.
let ctx = null, hiss = null;
export function wakeAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, gain, type = 'sine', slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const clack = (power) => { tone(1500 + power * 900, 0.09, 0.05 + power * 0.16, 'triangle', -700); tone(240, 0.07, power * 0.12, 'sine', -90); };
export const release = () => tone(320, 0.16, 0.05, 'sine', 180);
export const scoreChime = (good) => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(good ? f : f * 0.75, 0.22, 0.07, 'triangle'), i * 110)); };
export function setSweepHiss(on) {
  if (!ctx) return;
  if (on && !hiss) {
    const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.value = 0.045;
    src.connect(f).connect(g).connect(ctx.destination); src.start();
    hiss = { src, g };
  } else if (!on && hiss) {
    hiss.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    const h = hiss; hiss = null; setTimeout(() => { try { h.src.stop(); } catch {} }, 160);
  }
}

// Lantern Tide — synthesized WebAudio: no audio files, every sound is made here.
// Gentle water loop, cast whoosh, bite plip, strike sting, reel clicks, catch chime.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWater();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay = 0, type = 'lowpass') {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startWater() {
  // Looping filtered noise, breathing slowly — the river under everything.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast() { noise(0.45, 0.16, 1800, 0, 'bandpass'); tone(620, 0.4, 'sine', 0.05, 240); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 900); tone(210, 0.22, 'sine', 0.08, 90); },
  nibble() { tone(880, 0.09, 'sine', 0.07, 660); },
  bite() { tone(1320, 0.16, 'triangle', 0.22, 990); tone(1760, 0.22, 'triangle', 0.18, 1320, 0.07); noise(0.25, 0.2, 1100); },
  strike() { noise(0.3, 0.22, 2400, 0, 'bandpass'); tone(440, 0.18, 'triangle', 0.14, 880); },
  reelTick() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.028); },
  leap() { noise(0.4, 0.24, 1000); tone(520, 0.3, 'sine', 0.07, 980); },
  snap() { noise(0.18, 0.3, 3000, 0, 'highpass'); tone(160, 0.4, 'sawtooth', 0.1, 60, 0.03); },
  caught(rarity = 'Common') {
    const base = rarity === 'Legendary' ? 784 : rarity === 'Epic' ? 659 : rarity === 'Rare' ? 587 : 523;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.16, null, i * 0.09));
    noise(0.5, 0.18, 800, 0.02);
  },
  coin() { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.2, 'square', 0.06, null, 0.07); },
  buy() { tone(1047, 0.14, 'triangle', 0.14); tone(1568, 0.22, 'triangle', 0.14, null, 0.09); },
  deny() { tone(196, 0.22, 'square', 0.08, 147); },
  click() { tone(740, 0.06, 'triangle', 0.07); },
  dayEnd(met) { (met ? [523, 659, 784, 1047] : [392, 349, 330]).forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, null, i * 0.14)); },
};

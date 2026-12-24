// Tidebell Vale — every sound synthesised with WebAudio, no audio files.
// A soft pentatonic harp over water noise; beacons chime, the bell tolls.

let ctx = null, master = null, muted = false, harpTimer = 0;
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Water: looped filtered noise, breathing slowly.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480;
    const g = ctx.createGain(); g.gain.value = 0.10;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.045;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
  } catch { ctx = null; }
}

function tone(freq, t0, dur, vol, type = 'sine') {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}

export function tickAudio(dt, sailing) {
  if (!ctx || muted) return;
  harpTimer -= dt;
  if (harpTimer <= 0) {
    harpTimer = sailing ? 0.55 + Math.random() * 0.7 : 1.1 + Math.random() * 1.6;
    const n = SCALE[Math.floor(Math.random() * SCALE.length)];
    tone(n, ctx.currentTime, 1.8, 0.055, 'triangle');
    if (Math.random() < 0.35) tone(n * 2, ctx.currentTime + 0.12, 1.2, 0.02, 'sine');
  }
}

export const sfx = {
  step() { if (ctx) tone(140 + Math.random() * 40, ctx.currentTime, 0.07, 0.012, 'triangle'); },
  splash() { if (ctx) tone(320 + Math.random() * 160, ctx.currentTime, 0.16, 0.03, 'sine'); },
  board() { if (ctx) { tone(392, ctx.currentTime, 0.3, 0.05, 'triangle'); tone(523.25, ctx.currentTime + 0.09, 0.4, 0.05, 'triangle'); } },
  shell() { if (ctx) [880, 1174.66, 1567.98].forEach((f, i) => tone(f, ctx.currentTime + i * 0.07, 0.5, 0.045)); },
  talk() { if (ctx) tone(659.25, ctx.currentTime, 0.18, 0.04, 'triangle'); },
  beacon(i) {
    if (!ctx) return;
    const base = SCALE[i % SCALE.length];
    [1, 1.5, 2, 3].forEach((m, k) => tone(base * m, ctx.currentTime + k * 0.16, 2.4, 0.07));
  },
  bell() {
    if (!ctx) return;
    [0, 1.4, 2.8].forEach((off) => {
      tone(196, ctx.currentTime + off, 3.4, 0.16);
      tone(294, ctx.currentTime + off, 2.6, 0.07);
      tone(523.25, ctx.currentTime + off, 1.8, 0.035);
    });
  },
  win() { if (ctx) SCALE.forEach((f, i) => tone(f * 2, ctx.currentTime + i * 0.13, 1.6, 0.05, 'triangle')); },
};

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

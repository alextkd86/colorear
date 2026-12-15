// Mi Vida: música de fondo tranquila (hecha con notas, sin archivos) y algunos sonidos largos.
import { audioCtx } from './common.js';

const C = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88]; // do mayor
const PROG = [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]]; // Do, La menor, Fa, Sol
const PENTA = [0, 1, 2, 4, 5];
const MODES = {
  day: { beat: 0.3, wave: 'triangle', mel: 0.55, oct: 1, vol: 1 },
  night: { beat: 0.45, wave: 'sine', mel: 0.35, oct: 0.5, vol: 0.8 },
  town: { beat: 0.25, wave: 'triangle', mel: 0.65, oct: 1, vol: 1 },
  party: { beat: 0.19, wave: 'triangle', mel: 0.8, oct: 1, vol: 1.15 },
  xmas: { beat: 0.21, wave: 'triangle', mel: 0.5, oct: 1, vol: 1, song: true },
};

// Villancico de dominio público (Jingle Bells, J. L. Pierpont, 1857). [nota, corcheas]; 0 = silencio
const N = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
const HALF = [['E', 2], ['E', 2], ['E', 4], ['E', 2], ['E', 2], ['E', 4], ['E', 2], ['G', 2], ['C', 3], ['D', 1], ['E', 8],
  ['F', 2], ['F', 2], ['F', 3], ['F', 1], ['F', 2], ['E', 2], ['E', 2], ['E', 1], ['E', 1]];
const SONG = [...HALF, ['E', 2], ['D', 2], ['D', 2], ['E', 2], ['D', 4], ['G', 4], ...HALF, ['G', 2], ['G', 2], ['F', 2], ['D', 2], ['C', 8]];
const SONG_AT = new Map();
{ let p = 0; for (const [n, d] of SONG) { SONG_AT.set(p, [N[n], d]); p += d; } SONG_AT.len = p; }
const BASS = [0, 0, 0, 0, 3, 0, 4, 4, 0, 0, 0, 0, 3, 0, 4, 0]; // Do Do Do Do Fa Do Sol Sol...

let M = null;

function note(ac, out, freq, t, dur, wave, vol) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function tick() {
  if (!M) return;
  const ac = M.ac;
  const md = MODES[M.mode];
  while (M.next < ac.currentTime + 0.4) {
    const t = M.next;
    const b = M.beat;
    const v = md.vol;
    // Navidad: el villancico y luego un rato de música tranquila
    if (md.song && Math.floor(b / SONG_AT.len) % 2 === 0) {
      const p = b % SONG_AT.len;
      const ev = SONG_AT.get(p);
      if (ev) {
        note(ac, M.out, ev[0], t, md.beat * ev[1] * 0.95, 'sine', 0.05 * v);
        note(ac, M.out, ev[0] * 2, t, 0.12, 'triangle', 0.012 * v);
      }
      if (p % 4 === 0) {
        const root = C[BASS[Math.floor(p / 8) % 16]] / 2;
        note(ac, M.out, p % 8 === 0 ? root : root * 1.5, t, md.beat * 3.5, 'sine', 0.07 * v);
      }
      if (p % 2 === 1) note(ac, M.out, 2637, t, 0.05, 'square', 0.003 * v);
      M.beat++;
      M.next += md.beat;
      continue;
    }
    const chord = PROG[Math.floor(b / 8) % 4];
    if (b % 8 === 0) note(ac, M.out, (C[chord[0]] / 2) * md.oct, t, md.beat * 7, 'sine', 0.09 * v);
    if (b % 4 === 0) for (const k of chord) note(ac, M.out, C[k] * md.oct, t, md.beat * 3.5, md.wave, 0.018 * v);
    if (Math.random() < md.mel) {
      let idx = M.mel + Math.floor(Math.random() * 3) - 1;
      idx = Math.max(0, Math.min(PENTA.length * 2 - 1, idx));
      M.mel = idx;
      const deg = PENTA[idx % PENTA.length];
      const f = C[deg] * (idx >= PENTA.length ? 2 : 1) * md.oct;
      note(ac, M.out, f, t, md.beat * 1.6, md.wave, 0.04 * v);
    }
    M.beat++;
    M.next += md.beat;
  }
}

// mode: 'day' | 'night' | 'town' | null (parar)
export function setMusic(mode) {
  if (mode === (M?.mode ?? null)) return;
  if (!mode) {
    if (M) {
      const m = M;
      M = null;
      clearInterval(m.timer);
      try { m.out.gain.setTargetAtTime(0.0001, m.ac.currentTime, 0.3); setTimeout(() => m.out.disconnect(), 1500); } catch (_) { /* nada */ }
    }
    return;
  }
  const ac = audioCtx();
  if (!ac) return;
  if (M) { M.mode = mode; return; }
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, ac.currentTime);
  out.gain.setTargetAtTime(0.7, ac.currentTime, 0.8);
  out.connect(ac.destination);
  M = { ac, out, mode, next: ac.currentTime + 0.1, beat: 0, mel: 4 };
  M.timer = setInterval(tick, 100);
  tick();
}

// Ruido de agua (ducha, bañera).
let W = null;
export function setWater(on) {
  if (!on) {
    if (W) { const w = W; W = null; try { w.g.gain.setTargetAtTime(0.0001, w.ac.currentTime, 0.15); setTimeout(() => { try { w.src.stop(); } catch (_) { /* nada */ } }, 800); } catch (_) { /* nada */ } }
    return;
  }
  if (W) return;
  const ac = audioCtx();
  if (!ac) return;
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2500;
  f.Q.value = 0.6;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.setTargetAtTime(0.05, ac.currentTime, 0.2);
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
  W = { ac, src, g };
}

// Sonidos de mascota.
export function petSound(kind) {
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const s = (f1, f2, at, dur, wave, vol) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f1, t + at);
    o.frequency.exponentialRampToValueAtTime(f2, t + at + dur);
    g.gain.setValueAtTime(vol, t + at);
    g.gain.exponentialRampToValueAtTime(0.001, t + at + dur);
    o.connect(g).connect(ac.destination);
    o.start(t + at);
    o.stop(t + at + dur + 0.02);
  };
  if (kind === 'dog') { s(420, 260, 0, 0.12, 'square', 0.06); s(440, 270, 0.2, 0.12, 'square', 0.06); }
  else if (kind === 'cat') { s(600, 900, 0, 0.18, 'sine', 0.08); s(900, 550, 0.18, 0.3, 'sine', 0.08); }
  else if (kind === 'hamster') { s(2200, 2600, 0, 0.04, 'sine', 0.04); s(2300, 2700, 0.07, 0.04, 'sine', 0.04); s(2250, 2650, 0.14, 0.04, 'sine', 0.04); }
  else if (kind === 'chick') { s(2600, 1900, 0, 0.08, 'sine', 0.05); s(2700, 2000, 0.14, 0.08, 'sine', 0.05); }
  else if (kind === 'turtle') { s(300, 360, 0, 0.12, 'sine', 0.06); }
  else if (kind === 'pig') { s(180, 120, 0, 0.14, 'sawtooth', 0.04); s(200, 130, 0.18, 0.12, 'sawtooth', 0.04); }
  else if (kind === 'parrot') { s(1600, 2400, 0, 0.1, 'sine', 0.06); s(2400, 1500, 0.12, 0.12, 'sine', 0.06); s(1800, 2600, 0.28, 0.08, 'sine', 0.05); }
  else if (kind === 'pony') { s(900, 500, 0, 0.35, 'sawtooth', 0.03); s(700, 400, 0.3, 0.25, 'sawtooth', 0.025); }
  else if (kind === 'unicorn') { [1047, 1319, 1568, 2093].forEach((f, i) => s(f, f * 1.01, i * 0.07, 0.18, 'sine', 0.05)); }
  else if (kind === 'dragon') { s(160, 260, 0, 0.25, 'sawtooth', 0.04); s(900, 1400, 0.22, 0.12, 'triangle', 0.04); }
  else { s(1400, 1800, 0, 0.06, 'sine', 0.05); s(1500, 1900, 0.1, 0.06, 'sine', 0.05); }
}

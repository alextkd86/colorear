// Partes comunes del Dentista y del Médico: pacientes (animalitos dibujados), sala de espera,
// bandeja de herramientas, escenario con dedo/herramienta, partículas y sonidos.
import { $, el, audioCtx, tone, say, speak, speaking, getStars, openPlay, profile } from './common.js';
import { db } from './db.js';

// ---------------------------------------------------------------- pacientes
export const PATIENTS = [
  { id: 'oso', pitch: 1.0, name: 'Bruno', kind: 'bear', fur: '#a9744f', fur2: '#e2bf97', inner: '#e9a98f', nose: '#4e342e', lip: '#7b4a33', shirt: '#42a5f5' },
  { id: 'gata', pitch: 1.5, name: 'Mimí', kind: 'cat', fur: '#ffa94d', fur2: '#fff1dc', inner: '#f8a5c2', nose: '#f06292', lip: '#c9604f', shirt: '#ec407a', stripes: '#e07a22' },
  { id: 'coneja', pitch: 1.6, name: 'Lula', kind: 'bunny', fur: '#f4f1f8', fur2: '#ffffff', inner: '#f8bbd0', nose: '#f06292', lip: '#d36d8c', shirt: '#ab47bc', bow: '#ec407a' },
  { id: 'perro', pitch: 1.25, name: 'Toby', kind: 'dog', fur: '#dcae74', fur2: '#f6e3c6', ear: '#8d5a35', nose: '#3e2723', lip: '#9a6440', shirt: '#66bb6a' },
  { id: 'dino', pitch: 0.85, name: 'Rex', kind: 'dino', fur: '#43b59a', fur2: '#b5e8d8', spikes: '#ffb74d', nose: '#1d6b58', lip: '#2d8a73', shirt: '#ff7043', pointy: true },
  { id: 'unicornio', pitch: 1.55, name: 'Luna', kind: 'unicorn', fur: '#fbf7ff', fur2: '#ffffff', inner: '#f8bbd0', nose: '#f48fb1', lip: '#d983a8', shirt: '#f06292', mane: ['#f48fb1', '#ce93d8', '#90caf9', '#80deea', '#fff59d'] },
  { id: 'coco', pitch: 0.8, name: 'Croqui', kind: 'croc', fur: '#7cc05a', fur2: '#c8e6a8', nose: '#3f7a2a', lip: '#4e8f37', shirt: '#29b6f6', pointy: true },
  { id: 'panda', pitch: 1.3, name: 'Nube', kind: 'panda', fur: '#fbfbfb', fur2: '#ffffff', ear: '#2f3437', nose: '#2f3437', lip: '#6b6f72', shirt: '#26a69a' },
  { id: 'leon', pitch: 0.95, name: 'Leo', kind: 'lion', fur: '#ffcf4d', fur2: '#fff4d6', mane: '#e8771c', inner: '#f2a66a', nose: '#6d3a1f', lip: '#b8732f', shirt: '#7e57c2' },
  { id: 'hipo', pitch: 1.2, name: 'Pepa', kind: 'hippo', fur: '#a7a6e0', fur2: '#cbcaf2', inner: '#f3a9c4', nose: '#5b5aa8', lip: '#7d7cc4', shirt: '#ffca28' },
  { id: 'monstruo', pitch: 1.4, name: 'Blu', kind: 'monster', fur: '#8c6ff0', fur2: '#c6b6ff', horn: '#fff3c4', nose: '#5b3fc0', lip: '#6a4fd6', shirt: '#ff7a59', spots: '#a993ff' },
];

// ---------------------------------------------------------------- colores
export function hex2rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const A = hex2rgb(a); const B = hex2rgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${((c[0] << 16) | (c[1] << 8) | c[2]).toString(16).padStart(6, '0')}`;
}
export const shade = (h, f) => (f < 1 ? mix(h, '#000000', 1 - f) : mix(h, '#ffffff', f - 1));
export const rgba = (h, a) => { const [r, g2, b] = hex2rgb(h); return `rgba(${r},${g2},${b},${a})`; };

export function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); }
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------------------------------------------------------------- caras
// Ojos de dibujo animado. expr: normal, happy, pain, worried, surprised, sleepy
export function drawEyes(g, P, x, y, s, expr, t, look = { x: 0, y: 0 }) {
  const blink = expr === 'normal' || expr === 'worried' ? ((t % 4.2) < 0.13) : false;
  for (const side of [-1, 1]) {
    const ex = x + side * s * 0.36;
    g.save();
    g.translate(ex, y);
    if (P.kind === 'panda') { g.fillStyle = P.ear; ell(g, side * s * 0.02, s * 0.03, s * 0.17, s * 0.21, side * -0.5); g.fill(); }
    const ink = '#2b1d16';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (expr === 'happy' || blink || expr === 'sleepy') {
      g.strokeStyle = ink;
      g.lineWidth = s * 0.045;
      g.beginPath();
      if (expr === 'happy') g.arc(0, s * 0.04, s * 0.09, Math.PI * 1.1, Math.PI * 1.9);
      else { g.moveTo(-s * 0.09, 0); g.quadraticCurveTo(0, s * 0.05, s * 0.09, 0); }
      g.stroke();
    } else if (expr === 'pain') {
      g.strokeStyle = ink;
      g.lineWidth = s * 0.045;
      g.beginPath();
      g.moveTo(-side * s * 0.09, -s * 0.07); g.lineTo(side * s * 0.06, 0); g.lineTo(-side * s * 0.09, s * 0.07);
      g.stroke();
    } else {
      const big = expr === 'surprised' ? 1.18 : 1;
      g.fillStyle = '#ffffff';
      ell(g, 0, 0, s * 0.125 * big, s * 0.15 * big); g.fill();
      g.fillStyle = ink;
      const px = look.x * s * 0.03; const py = look.y * s * 0.03;
      ell(g, px, py + s * 0.01, s * 0.1 * (expr === 'surprised' ? 0.7 : 1), s * 0.125 * (expr === 'surprised' ? 0.75 : 1)); g.fill();
      g.fillStyle = '#ffffff';
      ell(g, px - s * 0.035, py - s * 0.04, s * 0.035, s * 0.04); g.fill();
      ell(g, px + s * 0.035, py + s * 0.05, s * 0.016, s * 0.016); g.fill();
      if (expr === 'worried') {
        g.fillStyle = 'rgba(120,190,255,0.85)';
        ell(g, side * s * 0.1, s * 0.17, s * 0.025, s * 0.04); g.fill();
      }
    }
    // cejas
    if (expr === 'worried' || expr === 'pain' || expr === 'surprised' || expr === 'happy') {
      g.strokeStyle = shade(P.kind === 'panda' ? '#555555' : P.fur, 0.55);
      g.lineWidth = s * 0.035;
      g.beginPath();
      const by = -s * (expr === 'surprised' ? 0.27 : 0.22);
      if (expr === 'worried' || expr === 'pain') { g.moveTo(-side * s * 0.02, by - s * 0.05); g.lineTo(side * s * 0.12, by + s * 0.01); }
      else { g.moveTo(-s * 0.08, by + s * 0.01); g.quadraticCurveTo(0, by - s * 0.04, s * 0.08, by + s * 0.01); }
      g.stroke();
    }
    g.restore();
  }
}

// Orejas y cosas de detrás de la cabeza (en un sistema de radio 100)
function headBack(g, P, t) {
  const k = P.kind;
  if (k === 'lion') {
    g.fillStyle = P.mane;
    g.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2; const r = i % 2 ? 128 : 148;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.95 + 4);
    }
    g.fill();
    g.fillStyle = shade(P.mane, 0.85);
    ell(g, 0, 6, 122, 116); g.fill();
  }
  if (k === 'unicorn') {
    P.mane.forEach((c, i) => {
      g.fillStyle = c;
      ell(g, -70 + i * 14, -60 + i * 18, 40, 70, 0.5); g.fill();
    });
  }
  if (k === 'bear' || k === 'panda' || k === 'lion' || k === 'hippo') {
    const r = k === 'hippo' ? 20 : 30;
    for (const s of [-1, 1]) {
      g.fillStyle = k === 'panda' ? P.ear : P.fur;
      ell(g, s * 70, -72, r, r); g.fill();
      if (k !== 'panda') { g.fillStyle = P.inner; ell(g, s * 70, -70, r * 0.58, r * 0.58); g.fill(); }
    }
  }
  if (k === 'cat' || k === 'unicorn') {
    for (const s of [-1, 1]) {
      g.fillStyle = P.fur;
      g.beginPath(); g.moveTo(s * 30, -80); g.quadraticCurveTo(s * 85, -150, s * 92, -40); g.closePath(); g.fill();
      g.fillStyle = P.inner;
      g.beginPath(); g.moveTo(s * 45, -76); g.quadraticCurveTo(s * 80, -122, s * 82, -52); g.closePath(); g.fill();
    }
  }
  if (k === 'bunny') {
    for (const s of [-1, 1]) {
      const sw = Math.sin(t * 2 + s) * 0.05;
      g.save(); g.translate(s * 38, -70); g.rotate(s * 0.18 + sw);
      g.fillStyle = P.fur; ell(g, 0, -70, 26, 78); g.fill();
      g.fillStyle = P.inner; ell(g, 0, -66, 13, 60); g.fill();
      g.restore();
    }
  }
  if (k === 'dino') {
    g.fillStyle = P.spikes;
    for (let i = -2; i <= 2; i++) {
      g.save(); g.translate(i * 32, -92 + Math.abs(i) * 10); g.rotate(i * 0.3);
      g.beginPath(); g.moveTo(-16, 10); g.lineTo(0, -26); g.lineTo(16, 10); g.closePath(); g.fill();
      g.restore();
    }
  }
  if (k === 'monster') {
    for (const s of [-1, 1]) {
      g.fillStyle = P.horn;
      g.beginPath(); g.moveTo(s * 40, -82); g.quadraticCurveTo(s * 70, -150, s * 92, -150); g.quadraticCurveTo(s * 78, -110, s * 70, -70); g.closePath(); g.fill();
    }
  }
  if (k === 'croc') {
    g.fillStyle = shade(P.fur, 0.9);
    for (const s of [-1, 1]) { ell(g, s * 46, -78, 24, 22); g.fill(); }
  }
}

function headFront(g, P, t) {
  const k = P.kind;
  if (k === 'dog') {
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 82, -40); g.rotate(s * -0.25 + Math.sin(t * 2.5 + s) * 0.05);
      g.fillStyle = P.ear; ell(g, 0, 40, 28, 62); g.fill();
      g.restore();
    }
  }
  if (k === 'unicorn') {
    g.save(); g.translate(0, -92);
    const gr = g.createLinearGradient(-14, 0, 14, -70);
    gr.addColorStop(0, '#ffd54f'); gr.addColorStop(1, '#fff8e1');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-16, 6); g.lineTo(0, -78); g.lineTo(16, 6); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(230,150,0,0.6)'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-16 + i * 4, 4 - i * 20); g.lineTo(16 - i * 4, -4 - i * 20); g.stroke(); }
    g.restore();
    g.fillStyle = P.mane[0]; ell(g, -20, -86, 30, 18, -0.4); g.fill();
    g.fillStyle = P.mane[1]; ell(g, 10, -90, 26, 14, 0.3); g.fill();
  }
  if (k === 'bunny') {
    g.save(); g.translate(48, -78);
    g.fillStyle = P.bow;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-24, -14); g.lineTo(-24, 14); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(24, -14); g.lineTo(24, 14); g.closePath(); g.fill();
    g.fillStyle = shade(P.bow, 0.8); ell(g, 0, 0, 7, 7); g.fill();
    g.restore();
  }
  if (k === 'cat') {
    g.strokeStyle = P.stripes; g.lineWidth = 7; g.lineCap = 'round';
    for (const x of [-16, 0, 16]) { g.beginPath(); g.moveTo(x, -92); g.lineTo(x * 0.8, -66); g.stroke(); }
  }
  if (k === 'monster') {
    g.fillStyle = P.spots;
    for (const [x, y, r] of [[-60, -40, 12], [62, -52, 9], [52, 50, 11], [-50, 58, 8]]) { ell(g, x, y, r, r); g.fill(); }
  }
  if (k === 'dog') { g.fillStyle = shade(P.fur, 0.85); ell(g, 36, -14, 30, 26); g.fill(); }
}

function mouthShape(g, expr, x, y, s, ink) {
  g.strokeStyle = ink; g.lineWidth = s * 0.04; g.lineCap = 'round';
  if (expr === 'happy' || expr === 'normal') {
    g.fillStyle = '#7a2b30';
    g.beginPath(); g.moveTo(x - s * 0.16, y); g.quadraticCurveTo(x, y + s * (expr === 'happy' ? 0.24 : 0.1), x + s * 0.16, y);
    if (expr === 'happy') { g.closePath(); g.fill(); g.fillStyle = '#f48fb1'; ell(g, x, y + s * 0.13, s * 0.07, s * 0.04); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x - s * 0.09, y, s * 0.18, s * 0.04); } else g.stroke();
  } else if (expr === 'pain' || expr === 'worried') {
    g.beginPath(); g.moveTo(x - s * 0.12, y + s * 0.07); g.quadraticCurveTo(x, y - s * 0.03, x + s * 0.12, y + s * 0.07); g.stroke();
  } else if (expr === 'surprised' || expr === 'open') {
    g.fillStyle = '#7a2b30'; ell(g, x, y + s * 0.05, s * 0.08, s * 0.1); g.fill();
  } else if (expr === 'sleepy') {
    g.beginPath(); g.moveTo(x - s * 0.06, y + s * 0.04); g.lineTo(x + s * 0.06, y + s * 0.04); g.stroke();
  }
}

// Cabeza completa centrada en (cx, cy) de radio R. o: { expr, t, fever, look, mouth }
export function drawHead(g, P, cx, cy, R, o = {}) {
  const t = o.t || 0; const expr = o.expr || 'normal';
  g.save();
  g.translate(cx, cy);
  g.scale(R / 100, R / 100);
  headBack(g, P, t);
  const gr = g.createRadialGradient(-30, -40, 10, 0, 0, 115);
  gr.addColorStop(0, shade(P.fur, 1.12)); gr.addColorStop(1, shade(P.fur, 0.92));
  g.fillStyle = gr;
  const k = P.kind;
  if (k === 'hippo') { ell(g, 0, -8, 96, 88); g.fill(); g.fillStyle = P.fur2; ell(g, 0, 44, 88, 58); g.fill(); }
  else if (k === 'croc' || k === 'dino') { ell(g, 0, 0, 98, 92); g.fill(); g.fillStyle = P.fur2; ell(g, 0, 46, 78, 46); g.fill(); }
  else {
    ell(g, 0, 0, 100, 94); g.fill();
    g.fillStyle = P.fur2; ell(g, 0, 38, k === 'bear' || k === 'dog' || k === 'lion' ? 52 : 46, 40); g.fill();
  }
  headFront(g, P, t);
  // mejillas
  g.fillStyle = o.fever ? 'rgba(244,67,54,0.55)' : 'rgba(255,120,150,0.35)';
  for (const s of [-1, 1]) { ell(g, s * 58, 26, o.fever ? 22 : 17, o.fever ? 14 : 10); g.fill(); }
  drawEyes(g, P, 0, -14, 100, expr, t, o.look);
  // nariz
  g.fillStyle = P.nose;
  if (k === 'hippo' || k === 'croc' || k === 'dino') { for (const s of [-1, 1]) { ell(g, s * 18, 22, 7, 5); g.fill(); } }
  else { g.beginPath(); g.moveTo(-12, 16); g.quadraticCurveTo(0, 12, 12, 16); g.quadraticCurveTo(0, 34, -12, 16); g.fill(); }
  if (k === 'cat' || k === 'bunny' || k === 'lion') {
    g.strokeStyle = 'rgba(80,60,60,0.45)'; g.lineWidth = 2.5;
    for (const s of [-1, 1]) for (const d of [-6, 4]) { g.beginPath(); g.moveTo(s * 34, 32 + d); g.lineTo(s * 80, 26 + d * 1.6); g.stroke(); }
  }
  mouthShape(g, o.mouth || expr, 0, k === 'hippo' ? 56 : 46, 100, shade(P.lip, 0.8));
  g.restore();
}

// ---------------------------------------------------------------- sonidos
let nbuf = null;
function noiseBuf(a) {
  if (!nbuf) {
    nbuf = a.createBuffer(1, a.sampleRate * 1.5, a.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return nbuf;
}
export function noise({ dur = 0.15, freq = 2000, q = 1, vol = 0.08, type = 'bandpass', when = 0, slide = 0 } = {}) {
  const a = audioCtx(); if (!a) return;
  try {
    const t = a.currentTime + when;
    const s = a.createBufferSource(); s.buffer = noiseBuf(a);
    const f = a.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  } catch (_) { /* sin sonido */ }
}
// Sonidos continuos (torno, lámpara, aspirador): uno a la vez
let loopNode = null;
export function loopStart(kind) {
  if (loopNode?.kind === kind) return;
  loopStop();
  const a = audioCtx(); if (!a) return;
  try {
    const out = a.createGain(); out.gain.setValueAtTime(0.0001, a.currentTime); out.gain.exponentialRampToValueAtTime(kind === 'drill' ? 0.05 : 0.04, a.currentTime + 0.08);
    out.connect(a.destination);
    const nodes = [];
    if (kind === 'drill' || kind === 'uv') {
      const o = a.createOscillator(); o.type = kind === 'drill' ? 'sawtooth' : 'sine'; o.frequency.value = kind === 'drill' ? 1450 : 220;
      const lfo = a.createOscillator(); lfo.frequency.value = kind === 'drill' ? 31 : 4; const lg = a.createGain(); lg.gain.value = kind === 'drill' ? 40 : 6;
      lfo.connect(lg).connect(o.frequency);
      const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'drill' ? 4000 : 800;
      o.connect(f).connect(out); o.start(); lfo.start(); nodes.push(o, lfo);
    } else {
      const s = a.createBufferSource(); s.buffer = noiseBuf(a); s.loop = true;
      const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = kind === 'suck' ? 500 : 2600; f.Q.value = kind === 'suck' ? 2 : 0.8;
      s.connect(f).connect(out); s.start(); nodes.push(s);
    }
    loopNode = { kind, out, nodes, a };
  } catch (_) { loopNode = null; }
}
export function loopStop() {
  if (!loopNode) return;
  const { out, nodes, a } = loopNode;
  try {
    out.gain.cancelScheduledValues(a.currentTime);
    out.gain.setValueAtTime(out.gain.value || 0.03, a.currentTime);
    out.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.08);
    for (const n of nodes) n.stop(a.currentTime + 0.1);
  } catch (_) { /* nada */ }
  loopNode = null;
}
export const csfx = {
  brush: () => noise({ dur: 0.12, freq: 3200, q: 0.7, vol: 0.06 }),
  spray: () => noise({ dur: 0.35, freq: 5000, q: 0.5, vol: 0.05, type: 'highpass' }),
  scrape: () => { noise({ dur: 0.05, freq: 4200, q: 3, vol: 0.08 }); tone(2200 + Math.random() * 600, 0.03, 'square', 0, 0.02); },
  pop: () => { tone(500, 0.08, 'sine', 0, 0.14, 1100); tone(900, 0.1, 'triangle', 0.05, 0.06); },
  poof: () => { noise({ dur: 0.25, freq: 900, q: 0.6, vol: 0.1, slide: 3000 }); tone(1200, 0.12, 'sine', 0.02, 0.06, 2400); },
  squish: () => { noise({ dur: 0.1, freq: 600, q: 2, vol: 0.06 }); tone(300, 0.08, 'sine', 0, 0.05, 180); },
  sparkle: () => [1568, 2093, 2637].forEach((f, i) => tone(f, 0.12, 'sine', i * 0.06, 0.05)),
  done: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', i * 0.08, 0.08)),
  beep: () => { tone(2000, 0.08, 'square', 0, 0.04); tone(2000, 0.08, 'square', 0.14, 0.04); },
  heart: () => { tone(70, 0.12, 'sine', 0, 0.35); tone(62, 0.14, 'sine', 0.18, 0.3); },
  ouch: () => tone(520, 0.25, 'triangle', 0, 0.1, 300),
  gulp: () => { tone(180, 0.1, 'sine', 0, 0.2, 90); tone(140, 0.1, 'sine', 0.12, 0.15, 70); },
  pull: () => { noise({ dur: 0.18, freq: 400, q: 1.5, vol: 0.12 }); tone(300, 0.15, 'triangle', 0, 0.1, 900); },
  click: () => tone(1300, 0.04, 'square', 0, 0.04),
  zip: () => tone(400, 0.15, 'sine', 0, 0.08, 1600),
};

// ---------------------------------------------------------------- partículas
export class Particles {
  constructor() { this.list = []; }
  add(o) { if (this.list.length < 400) this.list.push({ vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 10, rot: 0, vr: 0, ...o }); }
  burst(x, y, kind, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2; const sp = (o.speed || 200) * (0.4 + Math.random() * 0.8);
      this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), kind, life: (o.life || 0.8) * (0.7 + Math.random() * 0.6), size: (o.size || 12) * (0.6 + Math.random() * 0.8), color: o.colors ? o.colors[i % o.colors.length] : o.color, g: o.g || 0, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8 });
    }
  }
  update(dt) {
    for (const p of this.list) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.vx *= 0.985; }
    this.list = this.list.filter((p) => p.age < p.life);
  }
  draw(g) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, k * 1.6);
      const s = p.size;
      switch (p.kind) {
        case 'bubble': g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = s * 0.15; g.fillStyle = 'rgba(200,235,255,0.35)'; ell(g, 0, 0, s, s); g.fill(); g.stroke(); g.fillStyle = '#fff'; ell(g, -s * 0.35, -s * 0.35, s * 0.2, s * 0.2); g.fill(); break;
        case 'spark': drawSpark(g, 0, 0, s * (0.6 + 0.4 * k), p.color || '#fff59d'); break;
        case 'drop': g.fillStyle = p.color || 'rgba(120,200,255,0.85)'; g.rotate(-p.rot + Math.atan2(p.vy, p.vx) - Math.PI / 2); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.8, s * 0.3, 0, s * 0.8); g.quadraticCurveTo(-s * 0.8, s * 0.3, 0, -s); g.fill(); break;
        case 'chip': g.fillStyle = p.color || '#c9a26b'; g.beginPath(); g.moveTo(-s * 0.5, -s * 0.3); g.lineTo(s * 0.6, -s * 0.4); g.lineTo(s * 0.3, s * 0.5); g.closePath(); g.fill(); break;
        case 'mist': g.fillStyle = p.color || 'rgba(255,255,255,0.4)'; ell(g, 0, 0, s * (1.6 - k * 0.6), s * (1.6 - k * 0.6)); g.fill(); break;
        case 'heart': drawHeart(g, 0, 0, s, p.color || '#ff4f8b'); break;
        case 'star': drawStar(g, 0, 0, s, p.color || '#ffd54f'); break;
        case 'note': g.fillStyle = p.color || '#7e57c2'; g.font = `${s * 2}px sans-serif`; g.fillText('♪', -s * 0.5, s * 0.5); break;
        default: g.fillStyle = p.color || '#fff'; ell(g, 0, 0, s * 0.5, s * 0.5); g.fill();
      }
      g.restore();
    }
  }
}
export function drawSpark(g, x, y, s, c = '#fff59d') {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = i % 2 ? s * 0.25 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath(); g.fill();
}
export function drawStar(g, x, y, s, c = '#ffd54f') {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2; const r = i % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath(); g.fill();
}
export function drawHeart(g, x, y, s, c = '#ff4f8b') {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y + s * 0.8);
  g.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.5, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
  g.fill();
}

// Bocadillo de texto en el escenario
export function bubble(g, x, y, text, s = 1, view = null) {
  g.save();
  const x0 = (view ? view.x0 : 0) + 10; const x1 = (view ? view.x1 : 1000) - 10;
  g.font = `800 ${Math.round(34 * s)}px ui-rounded, system-ui, sans-serif`;
  let w = g.measureText(text).width + 40 * s;
  if (w > x1 - x0) { s *= (x1 - x0) / w; g.font = `800 ${Math.round(34 * s)}px ui-rounded, system-ui, sans-serif`; w = g.measureText(text).width + 40 * s; }
  const h = 58 * s;
  x = Math.max(x0 + 30, Math.min(x1 - 30, x));
  const bx = Math.max(x0, Math.min(x - w / 2, x1 - w));
  g.fillStyle = 'rgba(255,255,255,0.96)'; g.strokeStyle = 'rgba(43,35,64,0.18)'; g.lineWidth = 3 * s;
  rrect(g, bx, y - h, w, h, 24 * s); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - 12 * s, y - 2); g.lineTo(x, y + 18 * s); g.lineTo(x + 14 * s, y - 2); g.closePath(); g.fill();
  g.fillStyle = '#2b2340'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, bx + w / 2, y - h / 2 + 2);
  g.restore();
}

// ---------------------------------------------------------------- iconos de herramientas
// Cada herramienta se dibuja en una caja de 100x100 con la punta arriba a la izquierda (16,16)
// y el mango hacia abajo a la derecha, como si se sujetara con la mano derecha.
export const TIP = { x: 16, y: 16 };
const metal = (g, x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#f5f7fa'); gr.addColorStop(0.5, '#b0bec5'); gr.addColorStop(1, '#eceff1'); return gr; };
function stick(g, x0, y0, x1, y1, w, fill, stroke = 'rgba(0,0,0,0.25)') {
  const a = Math.atan2(y1 - y0, x1 - x0); const L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.fillStyle = fill; rrect(g, 0, -w / 2, L, w, w / 2); g.fill();
  g.strokeStyle = stroke; g.lineWidth = 2; g.stroke();
  g.restore();
}
export function drawTool(g, id, opt = {}) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const c = opt.color;
  switch (id) {
    case 'brush': {
      stick(g, 30, 30, 94, 94, 13, '#42a5f5');
      stick(g, 52, 52, 80, 80, 5, 'rgba(255,255,255,0.7)', 'transparent');
      stick(g, 12, 12, 36, 36, 12, '#e3f2fd');
      g.save(); g.translate(22, 22); g.rotate(-Math.PI / 4);
      for (let i = -2; i <= 2; i++) { g.fillStyle = i % 2 ? '#90caf9' : '#ffffff'; rrect(g, i * 3.4 - 1.6, -17, 3.2, 11, 1.5); g.fill(); }
      if (c === 'rainbow') { ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5'].forEach((cc, i) => { g.fillStyle = cc; ell(g, -6 + i * 4, -19, 4, 4.5); g.fill(); }); }
      else { g.fillStyle = c || '#ffffff'; ell(g, 0, -19, 10, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; ell(g, -3, -20, 4, 2); g.fill(); }
      g.restore();
      break;
    }
    case 'water': {
      stick(g, 40, 40, 94, 94, 15, metal(g, 40, 30, 60, 60));
      stick(g, 22, 22, 42, 42, 7, metal(g, 20, 20, 40, 30));
      stick(g, 12, 12, 24, 24, 4, '#90a4ae');
      g.fillStyle = '#26c6da'; rrect(g, 62, 54, 14, 8, 3); g.fill();
      g.fillStyle = 'rgba(100,190,255,0.9)'; for (const [x, y, r] of [[8, 6, 4], [4, 14, 3], [14, 4, 3]]) { ell(g, x, y, r, r); g.fill(); }
      break;
    }
    case 'suction': {
      g.strokeStyle = '#eceff1'; g.lineWidth = 13;
      g.beginPath(); g.moveTo(16, 16); g.quadraticCurveTo(28, 70, 94, 88); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = '#4fc3f7'; g.lineWidth = 13; g.beginPath(); g.moveTo(56, 76); g.lineTo(70, 82); g.stroke();
      g.fillStyle = '#b0bec5'; ell(g, 16, 16, 9, 6, 1.4); g.fill();
      g.fillStyle = '#455a64'; ell(g, 15, 14, 5, 3, 1.4); g.fill();
      break;
    }
    case 'scaler': {
      stick(g, 34, 34, 92, 92, 10, metal(g, 30, 30, 50, 60));
      for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(80,90,100,0.45)'; g.lineWidth = 2; const p = 52 + i * 6; g.beginPath(); g.moveTo(p - 5, p + 5); g.lineTo(p + 5, p - 5); g.stroke(); }
      g.strokeStyle = '#90a4ae'; g.lineWidth = 4.5;
      g.beginPath(); g.moveTo(36, 36); g.lineTo(22, 22); g.quadraticCurveTo(12, 12, 18, 8); g.stroke();
      break;
    }
    case 'drill': {
      stick(g, 34, 34, 96, 96, 17, metal(g, 30, 40, 60, 50));
      g.fillStyle = '#26a69a'; rrect(g, 60, 62, 18, 6, 3); g.fill();
      g.save(); g.translate(30, 30); g.rotate(-Math.PI / 4);
      g.fillStyle = metal(g, -10, 0, 10, 0); rrect(g, -11, -16, 22, 18, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke();
      g.restore();
      g.strokeStyle = '#ffca28'; g.lineWidth = 4; g.beginPath(); g.moveTo(26, 26); g.lineTo(13, 13); g.stroke();
      g.fillStyle = '#ffb300'; ell(g, 13, 13, 4, 4); g.fill();
      break;
    }
    case 'fill': {
      stick(g, 30, 30, 90, 90, 16, '#f5f5f5');
      g.fillStyle = c || '#ffffff'; rrect(g, 48, 44, 26, 10, 4); g.save(); g.translate(61, 49); g.rotate(Math.PI / 4); g.translate(-61, -49); g.fill(); g.restore();
      stick(g, 14, 14, 32, 32, 7, '#cfd8dc');
      g.fillStyle = c || '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; ell(g, 13, 13, 7, 7); g.fill(); g.stroke();
      stick(g, 72, 72, 96, 72, 8, '#ff7043');
      break;
    }
    case 'uv': {
      stick(g, 46, 46, 94, 94, 18, '#eceff1');
      g.fillStyle = '#ff9800'; rrect(g, 70, 60, 8, 22, 3); g.fill();
      stick(g, 16, 16, 50, 50, 9, '#7e57c2');
      g.fillStyle = 'rgba(120,160,255,0.35)'; ell(g, 14, 14, 16, 16); g.fill();
      g.fillStyle = '#82b1ff'; ell(g, 14, 14, 7, 7); g.fill();
      break;
    }
    case 'gel': {
      g.save(); g.translate(58, 58); g.rotate(-Math.PI / 4);
      g.fillStyle = '#e3f2fd'; rrect(g, -15, -30, 30, 62, 8); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#42a5f5'; g.fillRect(-15, -4, 30, 12);
      g.fillStyle = '#1e88e5'; rrect(g, -7, -44, 14, 16, 4); g.fill();
      g.restore();
      g.fillStyle = '#4fc3f7'; ell(g, 18, 18, 9, 7, 0.8); g.fill(); g.fillStyle = '#fff'; ell(g, 15, 15, 3, 2); g.fill();
      break;
    }
    case 'pliers': {
      g.strokeStyle = metal(g, 0, 0, 100, 100); g.lineWidth = 9;
      g.beginPath(); g.moveTo(14, 20); g.quadraticCurveTo(40, 40, 92, 80); g.stroke();
      g.beginPath(); g.moveTo(20, 14); g.quadraticCurveTo(40, 40, 80, 92); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(14, 20); g.quadraticCurveTo(40, 40, 92, 80); g.stroke();
      g.beginPath(); g.moveTo(20, 14); g.quadraticCurveTo(40, 40, 80, 92); g.stroke();
      g.fillStyle = '#78909c'; ell(g, 37, 37, 6, 6); g.fill();
      g.fillStyle = '#ef5350'; for (const [x, y] of [[86, 76], [76, 86]]) { ell(g, x, y, 9, 6, 0.8); g.fill(); }
      break;
    }
    case 'newtooth': {
      g.save(); g.translate(46, 46); g.scale(1.3, 1.3);
      toothIcon(g, c || '#ffffff');
      g.restore();
      drawSpark(g, 80, 22, 10, '#fff59d'); drawSpark(g, 20, 78, 7, '#fff59d');
      break;
    }
    case 'tweezers': {
      g.strokeStyle = metal(g, 0, 0, 100, 100); g.lineWidth = 7;
      g.beginPath(); g.moveTo(14, 17); g.lineTo(88, 80); g.stroke();
      g.beginPath(); g.moveTo(17, 14); g.lineTo(80, 88); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(14, 17); g.lineTo(88, 80); g.moveTo(17, 14); g.lineTo(80, 88); g.stroke();
      g.fillStyle = '#90a4ae'; ell(g, 86, 86, 9, 9); g.fill();
      break;
    }
    case 'floss': {
      g.strokeStyle = '#ab47bc'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(94, 94); g.lineTo(46, 46); g.moveTo(46, 46); g.lineTo(12, 30); g.moveTo(46, 46); g.lineTo(30, 12); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(10, 28); g.lineTo(28, 10); g.stroke();
      break;
    }
    case 'spray': case 'mint': case 'disinf': case 'throat': {
      const body = id === 'mint' ? '#66bb6a' : id === 'spray' ? '#26c6da' : id === 'throat' ? '#ffb74d' : '#ffffff';
      g.save(); g.translate(62, 62); g.rotate(-Math.PI / 4);
      g.fillStyle = body; rrect(g, -17, -18, 34, 52, 10); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#eceff1'; rrect(g, -10, -32, 20, 16, 4); g.fill(); g.stroke();
      g.fillStyle = '#90a4ae'; rrect(g, -4, id === 'throat' ? -58 : -44, 8, id === 'throat' ? 28 : 14, 3); g.fill();
      if (id === 'disinf') { g.fillStyle = '#e53935'; g.fillRect(-4, -4, 8, 22); g.fillRect(-11, 3, 22, 8); }
      if (id === 'mint') { g.fillStyle = '#c8e6c9'; ell(g, 0, 8, 7, 12, 0.5); g.fill(); }
      if (id === 'spray') { g.fillStyle = '#fff'; ell(g, -4, 6, 5, 5); g.fill(); ell(g, 5, 14, 4, 4); g.fill(); }
      g.restore();
      g.fillStyle = id === 'mint' ? 'rgba(165,214,167,0.9)' : 'rgba(178,235,242,0.9)';
      for (const [x, y, r] of [[10, 16, 4], [16, 9, 3.5], [6, 8, 3]]) { ell(g, x, y, r, r); g.fill(); }
      break;
    }
    case 'whiten': {
      stick(g, 34, 34, 90, 90, 15, 'rgba(225,245,254,0.95)');
      stick(g, 40, 40, 70, 70, 9, '#b3e5fc', 'transparent');
      stick(g, 82, 82, 98, 98, 18, '#0288d1');
      stick(g, 14, 14, 36, 36, 5, '#90a4ae');
      drawSpark(g, 14, 14, 11, '#ffffff'); drawSpark(g, 30, 10, 6, '#fff59d');
      break;
    }
    case 'xray': {
      stick(g, 52, 52, 94, 94, 16, '#37474f');
      g.fillStyle = '#263238'; ell(g, 30, 30, 26, 26); g.fill();
      g.fillStyle = '#4dd0e1'; ell(g, 30, 30, 20, 20); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(24, 20); g.lineTo(36, 40); g.moveTo(22, 26); g.lineTo(26, 20); g.moveTo(34, 40); g.lineTo(39, 35); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; ell(g, 22, 22, 7, 4, -0.7); g.fill();
      break;
    }
    case 'brackets': {
      g.save(); g.translate(50, 54); g.scale(1.2, 1.2); toothIcon(g, '#ffffff'); g.restore();
      g.fillStyle = '#b0bec5'; rrect(g, 38, 40, 24, 20, 4); g.fill(); g.strokeStyle = '#78909c'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = c || '#ec407a'; g.lineWidth = 5; ell(g, 50, 50, 8, 8); g.stroke();
      g.strokeStyle = '#90a4ae'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 50); g.lineTo(94, 50); g.stroke();
      break;
    }
    case 'gem': {
      drawGem(g, 50, 52, 34, opt.variant || 'diamante');
      break;
    }
    case 'thermo': {
      stick(g, 30, 30, 92, 92, 20, '#ffffff');
      g.save(); g.translate(64, 64); g.rotate(Math.PI / 4);
      g.fillStyle = '#c5e1a5'; rrect(g, -16, -7, 32, 14, 3); g.fill();
      g.fillStyle = '#33691e'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opt.label || '36,5', 0, 1);
      g.restore();
      g.fillStyle = '#1e88e5'; ell(g, 84, 84, 5, 5); g.fill();
      stick(g, 12, 12, 32, 32, 7, metal(g, 10, 10, 30, 30));
      break;
    }
    case 'syrup': {
      g.save(); g.translate(70, 64); g.rotate(-0.3);
      g.fillStyle = 'rgba(244,143,177,0.55)'; rrect(g, -15, -14, 30, 44, 8); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#ec407a'; g.fillRect(-15, 2, 30, 28);
      g.fillStyle = '#ffffff'; rrect(g, -10, 6, 20, 14, 3); g.fill(); drawHeart(g, 0, 13, 5, '#ec407a');
      g.fillStyle = '#5c6bc0'; rrect(g, -9, -26, 18, 13, 3); g.fill();
      g.restore();
      stick(g, 22, 22, 60, 36, 6, metal(g, 20, 20, 60, 40));
      g.fillStyle = metal(g, 0, 0, 30, 30); ell(g, 18, 20, 13, 9, -0.6); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.stroke();
      g.fillStyle = '#ec407a'; ell(g, 18, 20, 9, 5.5, -0.6); g.fill();
      break;
    }
    case 'cloth': {
      g.save(); g.translate(50, 50); g.rotate(-0.5);
      g.fillStyle = '#4fc3f7'; rrect(g, -34, -20, 68, 40, 10); g.fill();
      g.fillStyle = '#81d4fa'; rrect(g, -34, -20, 68, 14, 8); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * -9, 8 + Math.sin(a) * -9); g.lineTo(Math.cos(a) * 9, 8 + Math.sin(a) * 9); g.stroke(); }
      g.restore();
      g.fillStyle = 'rgba(100,190,255,0.9)'; for (const [x, y] of [[20, 80], [30, 88]]) { ell(g, x, y, 4, 5); g.fill(); }
      break;
    }
    case 'cotton': {
      stick(g, 30, 30, 90, 90, 6, metal(g, 30, 30, 90, 90));
      g.fillStyle = '#ffffff';
      for (const [x, y, r] of [[20, 22, 13], [30, 14, 10], [12, 32, 10], [26, 30, 9]]) { ell(g, x, y, r, r); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; ell(g, 22, 22, 18, 17); g.stroke();
      g.fillStyle = 'rgba(100,190,255,0.8)'; ell(g, 30, 34, 4, 5); g.fill();
      break;
    }
    case 'plaster': {
      g.save(); g.translate(50, 50); g.rotate(-Math.PI / 4);
      g.fillStyle = c || '#ffcc99'; rrect(g, -40, -14, 80, 28, 14); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; rrect(g, -13, -11, 26, 22, 5); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (const x of [-30, -22, 22, 30]) for (const y of [-5, 5]) { ell(g, x, y, 1.6, 1.6); g.fill(); }
      if (opt.deco === 'star') drawStar(g, 0, 0, 8, '#ffb300');
      if (opt.deco === 'heart') drawHeart(g, 0, 0, 6, '#ec407a');
      if (opt.deco === 'dino') { g.fillStyle = '#43a047'; ell(g, 0, 2, 8, 5); g.fill(); ell(g, 7, -3, 4, 3); g.fill(); }
      if (opt.deco === 'unicornio') { g.fillStyle = '#ffffff'; ell(g, 0, 2, 7, 6); g.fill(); g.fillStyle = '#ffd54f'; g.beginPath(); g.moveTo(-2, -3); g.lineTo(2, -11); g.lineTo(3, -2); g.closePath(); g.fill(); g.fillStyle = '#f48fb1'; ell(g, -6, -1, 3, 5); g.fill(); }
      if (opt.deco === 'coche') { g.fillStyle = '#e53935'; rrect(g, -9, -3, 18, 6, 2); g.fill(); rrect(g, -5, -7, 9, 5, 2); g.fill(); g.fillStyle = '#263238'; ell(g, -5, 4, 2.5, 2.5); g.fill(); ell(g, 5, 4, 2.5, 2.5); g.fill(); }
      g.restore();
      break;
    }
    case 'cream': {
      g.save(); g.translate(60, 60); g.rotate(-Math.PI / 4);
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-14, 38); g.lineTo(14, 38); g.lineTo(18, -18); g.lineTo(-18, -18); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#66bb6a'; g.fillRect(-16, 0, 32, 14);
      g.fillStyle = '#43a047'; rrect(g, -9, -32, 18, 15, 4); g.fill();
      g.restore();
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.15)'; ell(g, 20, 20, 11, 8, 0.8); g.fill(); g.stroke();
      break;
    }
    case 'tissue': {
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(10, 40); g.quadraticCurveTo(20, 6, 50, 12); g.quadraticCurveTo(84, 20, 90, 60); g.quadraticCurveTo(70, 92, 36, 84); g.quadraticCurveTo(4, 74, 10, 40); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(144,202,249,0.8)'; g.beginPath(); g.moveTo(30, 30); g.quadraticCurveTo(50, 50, 40, 70); g.moveTo(56, 26); g.quadraticCurveTo(72, 48, 64, 72); g.stroke();
      break;
    }
    case 'stetho': {
      g.strokeStyle = '#e53935'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(20, 20); g.bezierCurveTo(40, 70, 70, 40, 76, 62); g.stroke();
      g.beginPath(); g.moveTo(76, 62); g.lineTo(66, 92); g.moveTo(76, 62); g.lineTo(94, 86); g.stroke();
      g.fillStyle = '#263238'; for (const [x, y] of [[66, 92], [94, 86]]) { ell(g, x, y, 5, 5); g.fill(); }
      g.fillStyle = metal(g, 6, 6, 30, 30); ell(g, 18, 18, 14, 14); g.fill(); g.strokeStyle = '#78909c'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#cfd8dc'; ell(g, 18, 18, 8, 8); g.fill();
      break;
    }
    case 'otoscope': {
      stick(g, 46, 46, 94, 94, 17, '#37474f');
      g.fillStyle = '#ffca28'; rrect(g, 62, 60, 10, 16, 3); g.fill();
      g.save(); g.translate(34, 34); g.rotate(-Math.PI / 4);
      g.fillStyle = metal(g, -10, 0, 10, 0); rrect(g, -12, -10, 24, 24, 6); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#212121'; g.beginPath(); g.moveTo(-6, -10); g.lineTo(-2, -26); g.lineTo(2, -26); g.lineTo(6, -10); g.closePath(); g.fill();
      g.restore();
      break;
    }
    case 'swab': {
      stick(g, 14, 14, 86, 86, 5, '#e3f2fd');
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 1.5;
      for (const [x, y] of [[14, 14], [86, 86]]) { ell(g, x, y, 9, 6, Math.PI / 4); g.fill(); g.stroke(); }
      break;
    }
    case 'drops': {
      g.save(); g.translate(62, 62); g.rotate(-Math.PI / 4);
      g.fillStyle = '#e3f2fd'; rrect(g, -16, -10, 32, 44, 9); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#5c6bc0'; g.fillRect(-16, 6, 32, 14);
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-8, -10); g.lineTo(-3, -40); g.lineTo(3, -40); g.lineTo(8, -10); g.closePath(); g.fill(); g.stroke();
      g.restore();
      g.fillStyle = '#4fc3f7'; g.beginPath(); g.moveTo(16, 6); g.quadraticCurveTo(24, 18, 16, 22); g.quadraticCurveTo(8, 18, 16, 6); g.fill();
      break;
    }
    case 'lamp': {
      stick(g, 34, 34, 92, 92, 18, '#ffb300');
      g.fillStyle = '#ffa000'; for (let i = 0; i < 3; i++) { g.save(); g.translate(60 + i * 8, 60 + i * 8); g.rotate(Math.PI / 4); g.fillRect(-9, -1.5, 18, 3); g.restore(); }
      g.save(); g.translate(30, 30); g.rotate(-Math.PI / 4); g.fillStyle = '#90a4ae'; rrect(g, -14, -10, 28, 16, 5); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,245,157,0.6)'; g.beginPath(); g.moveTo(26, 16); g.lineTo(2, 2); g.lineTo(16, 26); g.closePath(); g.fill();
      g.fillStyle = '#fff9c4'; ell(g, 21, 21, 6, 6); g.fill();
      break;
    }
    case 'cast': {
      g.fillStyle = c || '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2;
      ell(g, 56, 56, 32, 32); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.12)'; ell(g, 56, 56, 12, 12); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.08)'; for (let r = 18; r < 32; r += 5) { ell(g, 56, 56, r, r); g.stroke(); }
      g.fillStyle = c || '#ffffff'; g.beginPath(); g.moveTo(30, 40); g.lineTo(10, 14); g.lineTo(26, 8); g.lineTo(42, 30); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.stroke();
      break;
    }
    case 'stickers': {
      g.save(); g.translate(50, 50); g.rotate(-0.2);
      g.fillStyle = '#ffffff'; rrect(g, -38, -38, 76, 76, 12); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.stroke();
      drawStar(g, -16, -16, 14, '#ffd54f'); drawHeart(g, 16, -14, 11, '#ff4f8b'); drawStar(g, 16, 18, 11, '#4fc3f7'); drawHeart(g, -16, 18, 10, '#ab47bc');
      g.restore();
      break;
    }
    case 'ice': {
      g.save(); g.translate(54, 54); g.rotate(-0.4);
      g.fillStyle = 'rgba(129,212,250,0.85)'; rrect(g, -36, -26, 72, 52, 18); g.fill(); g.strokeStyle = '#4fc3f7'; g.lineWidth = 3; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y] of [[-14, -6], [8, -10], [-2, 10], [18, 8]]) { rrect(g, x - 7, y - 7, 14, 14, 3); g.fill(); }
      g.restore();
      break;
    }
    case 'pill': {
      g.save(); g.translate(50, 50); g.rotate(-Math.PI / 4);
      g.fillStyle = '#ef5350'; rrect(g, -32, -14, 32, 28, 14); g.fill();
      g.fillStyle = '#ffffff'; rrect(g, 0, -14, 32, 28, 14); g.fill(); g.fillRect(0, -14, 8, 28);
      g.fillStyle = '#ef5350'; g.fillRect(-8, -14, 8, 28);
      g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; rrect(g, -32, -14, 64, 28, 14); g.stroke();
      g.restore();
      break;
    }
    case 'lolly': {
      stick(g, 40, 40, 92, 92, 6, '#ffffff');
      g.save(); g.translate(30, 30);
      const cols = ['#ff4f8b', '#ffffff', '#4fc3f7', '#ffffff', '#ffd54f', '#ffffff'];
      for (let i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 24, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; ell(g, 0, 0, 24, 24); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.5)'; ell(g, -8, -9, 7, 4, -0.6); g.fill();
      g.restore();
      break;
    }
    case 'scraper': {
      g.strokeStyle = '#26a69a'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(94, 94); g.lineTo(46, 46); g.stroke();
      g.strokeStyle = '#80cbc4'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(46, 46); g.quadraticCurveTo(4, 40, 10, 14); g.quadraticCurveTo(34, 0, 46, 46); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, 22); g.quadraticCurveTo(18, 8, 30, 10); g.stroke();
      break;
    }
    case 'hammer': {
      stick(g, 36, 36, 94, 94, 8, metal(g, 30, 30, 90, 90));
      g.save(); g.translate(28, 28); g.rotate(Math.PI / 4);
      g.fillStyle = '#ef5350'; g.beginPath(); g.moveTo(-30, -6); g.lineTo(26, -14); g.quadraticCurveTo(34, 0, 26, 14); g.lineTo(-30, 6); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-22, -6, 40, 3);
      g.restore();
      break;
    }
    case 'bottle': {
      g.save(); g.translate(52, 56); g.rotate(-0.5);
      g.fillStyle = '#e53935'; rrect(g, -32, -26, 64, 56, 18); g.fill();
      g.fillStyle = '#ef9a9a'; rrect(g, -24, -18, 48, 10, 5); g.fill();
      g.fillStyle = '#b71c1c'; rrect(g, -10, -38, 20, 14, 4); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-14 + i * 14, 4); g.lineTo(-14 + i * 14, 22); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(255,138,101,0.7)'; g.lineWidth = 3;
      for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(14 + i * 12, 22); g.quadraticCurveTo(8 + i * 12, 14, 14 + i * 12, 6); g.stroke(); }
      break;
    }
    default: {
      g.fillStyle = '#bdbdbd'; ell(g, 50, 50, 30, 30); g.fill();
    }
  }
  g.restore();
}
function toothIcon(g, c) {
  const gr = g.createLinearGradient(-20, -20, 20, 20); gr.addColorStop(0, shade(c, 1.15)); gr.addColorStop(1, shade(c, 0.85));
  g.fillStyle = gr; g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-20, -14); g.quadraticCurveTo(-20, -26, -8, -24); g.quadraticCurveTo(0, -20, 8, -24); g.quadraticCurveTo(20, -26, 20, -14);
  g.quadraticCurveTo(20, 4, 14, 22); g.quadraticCurveTo(10, 30, 6, 20); g.quadraticCurveTo(0, 8, -6, 20); g.quadraticCurveTo(-10, 30, -14, 22); g.quadraticCurveTo(-20, 4, -20, -14);
  g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)'; ell(g, -9, -12, 5, 7, -0.3); g.fill();
}
export function drawGem(g, x, y, s, variant = 'diamante') {
  g.save(); g.translate(x, y);
  if (variant === 'estrella') drawStar(g, 0, 0, s, '#ffd54f');
  else if (variant === 'corona') {
    g.fillStyle = '#ffca28';
    g.beginPath(); g.moveTo(-s, s * 0.6); g.lineTo(-s, -s * 0.3); g.lineTo(-s * 0.5, s * 0.1); g.lineTo(0, -s * 0.7); g.lineTo(s * 0.5, s * 0.1); g.lineTo(s, -s * 0.3); g.lineTo(s, s * 0.6); g.closePath(); g.fill();
    g.fillStyle = '#e53935'; ell(g, 0, s * 0.25, s * 0.16, s * 0.16); g.fill(); g.fillStyle = '#42a5f5'; ell(g, -s * 0.55, s * 0.3, s * 0.12, s * 0.12); g.fill(); ell(g, s * 0.55, s * 0.3, s * 0.12, s * 0.12); g.fill();
  } else if (variant === 'luna') {
    const r = s * 0.85;
    g.fillStyle = '#ffee58';
    g.beginPath(); g.moveTo(r * 0.2, -r); g.bezierCurveTo(-r * 1.25, -r * 0.95, -r * 1.25, r * 0.95, r * 0.2, r);
    g.bezierCurveTo(-r * 0.5, r * 0.55, -r * 0.5, -r * 0.55, r * 0.2, -r); g.fill();
  } else if (variant === 'arcoiris') {
    ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc'].forEach((cc, i) => { g.strokeStyle = cc; g.lineWidth = s * 0.16; g.beginPath(); g.arc(0, s * 0.4, s * (0.95 - i * 0.17), Math.PI, 0); g.stroke(); });
  }
  else if (variant === 'corazon') drawHeart(g, 0, 0, s * 0.8, '#ff4f8b');
  else if (variant === 'flor') {
    g.fillStyle = '#f48fb1';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ell(g, Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.4, s * 0.4); g.fill(); }
    g.fillStyle = '#ffeb3b'; ell(g, 0, 0, s * 0.32, s * 0.32); g.fill();
  } else {
    g.fillStyle = '#4dd0e1';
    g.beginPath(); g.moveTo(-s, -s * 0.3); g.lineTo(-s * 0.5, -s * 0.8); g.lineTo(s * 0.5, -s * 0.8); g.lineTo(s, -s * 0.3); g.lineTo(0, s); g.closePath(); g.fill();
    g.fillStyle = '#b2ebf2';
    g.beginPath(); g.moveTo(-s, -s * 0.3); g.lineTo(s, -s * 0.3); g.lineTo(0, s); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath(); g.moveTo(-s * 0.5, -s * 0.8); g.lineTo(-s * 0.2, -s * 0.3); g.lineTo(-s * 0.7, -s * 0.3); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.9)'; ell(g, -s * 0.25, -s * 0.35, s * 0.12, s * 0.12); g.fill();
  g.restore();
}

// Icono pequeño (lienzo) para la bandeja
export function toolCanvas(id, opt = {}) {
  const c = document.createElement('canvas');
  c.width = 112; c.height = 112;
  const g = c.getContext('2d');
  g.translate(6, 6);
  drawTool(g, id, opt);
  return c;
}

// ---------------------------------------------------------------- escenario
// Lienzo que llena la zona de juego. Mundo de W x H que se ve entero (lo de fuera también se pinta).
export class Stage {
  constructor(wrap, { W = 1000, H = 800, game, fit = null }) {
    this.W = W; this.H = H; this.game = game; this.fit = fit;
    this.canvas = el('canvas', { className: 'cl-canvas' });
    wrap.append(this.canvas);
    this.g = this.canvas.getContext('2d');
    this.ptr = null; this.down = false; this.last = performance.now();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(wrap);
    const pos = (e) => this.toWorld(e.clientX, e.clientY);
    this.canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); this.canvas.setPointerCapture?.(e.pointerId); this.press(pos(e)); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.down) this.drag(pos(e)); });
    const up = () => this.release();
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.cw = r.width; this.ch = r.height;
    // se ve entera la zona importante (fit) o todo el mundo
    const f = (typeof this.fit === 'function' ? this.fit(r.width, r.height) : this.fit) || { x0: 0, y0: 0, x1: this.W, y1: this.H };
    this.s = Math.min(r.width / (f.x1 - f.x0), r.height / (f.y1 - f.y0));
    this.ox = (r.width - (f.x1 - f.x0) * this.s) / 2 - f.x0 * this.s; this.oy = (r.height - (f.y1 - f.y0) * this.s) / 2 - f.y0 * this.s;
    this.dpr = dpr;
    // zona visible en coordenadas del mundo (para pintar fondos hasta el borde)
    this.view = { x0: -this.ox / this.s, y0: -this.oy / this.s, x1: (r.width - this.ox) / this.s, y1: (r.height - this.oy) / this.s };
  }
  toWorld(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (cx - r.left - this.ox) / this.s, y: (cy - r.top - this.oy) / this.s };
  }
  inside(cx, cy) { const r = this.canvas.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; }
  press(p) { this.down = true; this.ptr = p; this.prev = p; this.touchT = performance.now(); this.game.down?.(p); }
  drag(p) { const d = Math.hypot(p.x - (this.prev?.x ?? p.x), p.y - (this.prev?.y ?? p.y)); this.ptr = p; this.game.move?.(p, d); this.prev = p; this.touchT = performance.now(); }
  release() { if (!this.down) return; this.down = false; this.game.up?.(this.ptr); this.touchT = performance.now(); }
  alive() { return this.canvas.isConnected && $('#screen-play').classList.contains('active'); }
  frame(t) {
    if (!this.alive()) { this.stop(); return; }
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    this.game.update?.(dt, t / 1000);
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.cw, this.ch);
    g.translate(this.ox, this.oy); g.scale(this.s, this.s);
    this.game.draw?.(g, t / 1000);
    this.raf = requestAnimationFrame((tt) => this.frame(tt));
  }
  stop() { cancelAnimationFrame(this.raf); this.ro.disconnect(); loopStop(); }
}

// Bandeja de herramientas (abajo en vertical, a la derecha en horizontal)
export class Tray {
  constructor(wrap, stage, { onPick }) {
    this.el = el('div', { className: 'cl-tray' });
    this.opts = el('div', { className: 'cl-opts', hidden: true });
    wrap.append(this.el);
    stage.canvas.parentElement.append(this.opts);
    this.stage = stage; this.onPick = onPick; this.btns = new Map(); this.sel = null;
  }
  set(tools) {
    const key = tools.map((t) => t.id).join(',');
    if (key === this.key) return;
    this.key = key;
    this.el.replaceChildren();
    this.btns.clear();
    for (const t of tools) {
      const b = el('button', { className: 'cl-tool', title: t.name });
      b.append(toolCanvas(t.id, t.opt || {}));
      b.dataset.id = t.id;
      b.addEventListener('pointerdown', (e) => this.grab(e, t));
      this.el.append(b);
      this.btns.set(t.id, b);
    }
    if (this.sel) this.btns.get(this.sel)?.classList.add('on');
  }
  redraw(id, opt) {
    const b = this.btns.get(id); if (!b) return;
    b.querySelector('canvas').replaceWith(toolCanvas(id, opt));
  }
  select(id) {
    this.sel = id;
    for (const [k, b] of this.btns) b.classList.toggle('on', k === id);
  }
  hint(id) {
    for (const [k, b] of this.btns) b.classList.toggle('hint', k === id && k !== this.sel);
    // si la herramienta que toca no se ve en la bandeja, se mueve hasta ella
    if (id && id !== this.lastHint && id !== this.sel) {
      const b = this.btns.get(id);
      if (b) {
        const r = b.getBoundingClientRect(); const R = this.el.getBoundingClientRect();
        if (r.left < R.left || r.right > R.right || r.top < R.top || r.bottom > R.bottom) {
          this.el.scrollTo({ left: b.offsetLeft - R.width / 2 + r.width / 2, top: b.offsetTop - R.height / 2 + r.height / 2, behavior: 'smooth' });
        }
      }
    }
    if (id) this.lastHint = id;
  }
  // tocar = elegir; arrastrar desde la bandeja = usarla directamente
  grab(e, t) {
    // sin preventDefault: así la bandeja se puede deslizar con el dedo
    csfx.click();
    this.onPick(t.id);
    const st = this.stage; let started = false;
    const mv = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      if (st.inside(ev.clientX, ev.clientY)) {
        const p = st.toWorld(ev.clientX, ev.clientY);
        if (!started) { started = true; st.press(p); } else st.drag(p);
      }
    };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (started) st.release();
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  // fila de opciones (colores, tipos de diente, tiritas...)
  options(list, cur, onChoose) {
    if (!list) { this.opts.hidden = true; return; }
    this.opts.replaceChildren(...list.map((o) => {
      const b = el('button', { className: `cl-opt ${o.id === cur ? 'on' : ''}`, title: o.name });
      if (o.icon) b.append(o.icon);
      else b.textContent = o.emoji || '';
      if (o.color) b.style.background = o.color;
      b.onclick = () => { csfx.click(); onChoose(o.id); this.opts.querySelectorAll('.cl-opt').forEach((x) => x.classList.toggle('on', x === b)); };
      return b;
    }));
    this.opts.hidden = false;
  }
}

// ---------------------------------------------------------------- progreso y premios (por perfil, los dos juegos juntos)
export const UNLOCKS = [
  { at: 1, key: 'paste:platano', label: '🍌 Pasta de plátano' },
  { at: 2, key: 'plaster:unicornio', label: '🦄 Tirita de unicornio' },
  { at: 3, key: 'gem:corona', label: '👑 Corona para los dientes' },
  { at: 4, key: 'sticker:dino', label: '🦖 Pegatina de dinosaurio' },
  { at: 5, key: 'tooth:galaxia', label: '🌌 Diente galaxia' },
  { at: 6, key: 'cast:estrellas', label: '✨ Escayola de estrellas' },
  { at: 7, key: 'paste:arcoiris', label: '🌈 Pasta arcoíris' },
  { at: 8, key: 'plaster:coche', label: '🚗 Tirita de coche' },
  { at: 10, key: 'gem:luna', label: '🌙 Luna para los dientes' },
  { at: 12, key: 'sticker:corona', label: '👑 Pegatina de corona' },
  { at: 14, key: 'gem:arcoiris', label: '🌈 Arcoíris para los dientes' },
  { at: 16, key: 'cast:arcoiris', label: '🌈 Escayola arcoíris' },
  { at: 18, key: 'tooth:estrella', label: '⭐ Diente estrella' },
  { at: 20, key: 'sticker:arcoiris', label: '🌈 Pegatina arcoíris' },
];
let prog = null;
export async function loadProg() { prog = prog || (await db.get('kv', 'clinicProg')) || {}; return myProg(); }
export function myProg() {
  prog = prog || {};
  const id = profile()?.id || 'x';
  prog[id] = prog[id] || { n: 0, dentista: 0, medico: 0 };
  return prog[id];
}
export const unlocked = (key) => { const u = UNLOCKS.find((x) => x.key === key); return !u || myProg().n >= u.at; };
export const docLevel = () => 1 + Math.floor(myProg().n / 2);
export const nextUnlock = () => UNLOCKS.find((u) => u.at > myProg().n);
// Suma un paciente curado; devuelve los premios nuevos y si se sube de nivel
export function addCured(game) {
  const m = myProg(); const before = m.n; const lv0 = docLevel();
  m.n += 1; m[game] = (m[game] || 0) + 1;
  db.put('kv', prog, 'clinicProg');
  return { news: UNLOCKS.filter((u) => u.at > before && u.at <= m.n), level: docLevel() > lv0 ? docLevel() : 0 };
}
export function rewardText(r) {
  const parts = [];
  if (r.level) parts.push(`🏅 ¡Nivel ${r.level} de doctor!`);
  for (const u of r.news) parts.push(`🎁 ¡Premio nuevo! ${u.label}`);
  return parts.join('  ');
}

// ---------------------------------------------------------------- sala de espera
export const DIFFS = [
  { id: 'peque', label: '👶 Peque', n: 3 },
  { id: 'mayor', label: '🧒 Mayor', n: 5 },
  { id: 'experto', label: '🦸 Experto', n: 7 },
];
let diffCache = null;
export async function getDiff(game) {
  diffCache = diffCache || (await db.get('kv', 'clinicDiff')) || {};
  return diffCache[`${profile()?.id}|${game}`] || 'mayor';
}
function setDiff(game, d) {
  diffCache = diffCache || {};
  diffCache[`${profile()?.id}|${game}`] = d;
  db.put('kv', diffCache, 'clinicDiff');
}

// Abre la sala de espera: tarjetas con los pacientes y su problema
export async function openWaiting({ game, title, emoji, badges, onPick, onBack }) {
  const diff = await getDiff(game);
  const pr = await loadProg();
  const body = openPlay({ hud: [title], onBack });
  body.className = 'play-body cl-wait';
  const seg = el('div', { className: 'cl-diff' });
  for (const d of DIFFS) {
    const b = el('button', { className: `cl-diff-btn ${d.id === diff ? 'on' : ''}`, textContent: d.label });
    b.onclick = () => { csfx.click(); setDiff(game, d.id); seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
    seg.append(b);
  }
  const grid = el('div', { className: 'cl-grid' });
  const t0 = performance.now();
  const cards = [];
  for (const P of PATIENTS) {
    const cv = el('canvas', { width: 220, height: 200 });
    const stars = getStars(game, P.id);
    const card = el('button', { className: 'cl-card' }, cv,
      el('b', { textContent: P.name }),
      el('span', { className: 'cl-badge', textContent: badges(P) }),
      stars ? el('span', { className: 'cl-done', textContent: '⭐' }) : null);
    card.onclick = async () => { csfx.pop(); onPick(P, await getDiff(game)); };
    grid.append(card);
    cards.push({ cv, P, ph: Math.random() * 6 });
  }
  // nivel de doctor y próximo premio
  const nx = nextUnlock();
  const prev = [...UNLOCKS].reverse().find((u) => u.at <= pr.n)?.at || 0;
  const pct = nx ? Math.round(((pr.n - prev) / (nx.at - prev)) * 100) : 100;
  const lvl = el('div', { className: 'cl-level' },
    el('b', { textContent: `🏅 Nivel ${docLevel()}` }),
    el('span', { textContent: `${pr.n} ${pr.n === 1 ? 'paciente curado' : 'pacientes curados'}` }),
    el('div', { className: 'cl-bar' }, el('i', { style: `width:${pct}%` })),
    el('small', { textContent: nx ? `Próximo premio: ${nx.label} (${nx.at - pr.n === 1 ? 'falta 1 paciente' : `faltan ${nx.at - pr.n} pacientes`})` : '¡Tienes todos los premios! 🏆' }));
  const intro = game === 'dentista'
    ? 'Eres el dentista. Toca un paciente. Luego toca la herramienta que brilla y úsala donde te enseña la mano.'
    : 'Eres el médico. Toca un paciente. Luego toca la herramienta que brilla y úsala donde te enseña la mano.';
  const helpBtn = el('button', { className: 'cl-help', textContent: '❓ Cómo se juega' });
  helpBtn.onclick = () => { csfx.click(); narr(intro, { force: true }); };
  body.append(el('div', { className: 'cl-wait-top' }, el('h3', { textContent: `${emoji} ¿A quién curamos?` }), seg), lvl, helpBtn, grid);
  // los pacientes se mueven un poco mientras esperan
  const anim = (t) => {
    if (!grid.isConnected) return;
    for (const c of cards) {
      const g = c.cv.getContext('2d');
      g.clearRect(0, 0, 220, 200);
      const tt = (t - t0) / 1000 + c.ph;
      drawHead(g, c.P, 110, 108 + Math.sin(tt * 2) * 3, 62, { expr: 'worried', t: tt, look: { x: Math.sin(tt * 0.7), y: 0 } });
    }
    requestAnimationFrame(anim);
  };
  requestAnimationFrame(anim);
  // la primera vez se explica entero; luego, corto
  const seen = (await db.get('kv', 'clinicIntro')) || {};
  const k = `${profile()?.id}|${game}`;
  if (!seen[k]) { seen[k] = 1; db.put('kv', seen, 'clinicIntro'); narr(intro, { force: true }); }
  else narr('¿A quién curamos?', { force: true });
  const tick = () => { if (!grid.isConnected) return; voiceTick(); setTimeout(tick, 200); };
  tick();
}

// ---------------------------------------------------------------- voces
// El narrador explica qué hacer; cada paciente habla con su propia voz (más aguda o más grave).
let narrPending = null; let narrAt = 0; let lastNarr = ''; let lastNarrT = 0;
export function narr(text, { force = false } = {}) {
  const now = performance.now() / 1000;
  if (!force && text === lastNarr && now - lastNarrT < 6) return;
  narrPending = text; narrAt = now;
}
export function patientSay(P, text) {
  if (speaking()) return; // si ya se está hablando, basta con el bocadillo
  speak(text.replace(/[^\p{L}\p{N}\s¡!¿?,.]/gu, ''), { pitch: P.pitch || 1.3, rate: 1.02 });
}
// se llama en cada fotograma: dice lo pendiente cuando nadie habla (o corta si lleva mucho esperando)
export function voiceTick() {
  if (!narrPending) return;
  const now = performance.now() / 1000;
  if (!speaking() || now - narrAt > 2.2) {
    speak(narrPending, { pitch: 1.05, rate: 0.93, queue: false });
    lastNarr = narrPending; lastNarrT = now; narrPending = null;
  }
}
export function sayOnce(text) { narr(text); }

// ---------------------------------------------------------------- ayuda en pantalla
// Barra con lo que hay que hacer, la lista de problemas, una mano que señala la herramienta
// y otra mano que enseña el gesto (tocar, frotar, mantener o arrastrar) en su sitio.
export class Guide {
  constructor(mainEl, playBody, tray) {
    this.strip = el('div', { className: 'cl-guide' });
    this.icon = el('canvas', { width: 96, height: 96, className: 'cl-gicon' });
    this.text = el('div', { className: 'cl-gtext' });
    this.chips = el('div', { className: 'cl-chips' });
    this.strip.append(this.icon, this.text, this.chips);
    mainEl.prepend(this.strip);
    this.hand = el('div', { className: 'cl-hand', hidden: true, textContent: '👆' });
    playBody.append(this.hand);
    this.body = playBody; this.tray = tray;
    this.idle = 0; this.key = ''; this.chipKey = ''; this.repeated = false; this.cur = null; this.showHand = false;
  }
  setChips(list) {
    const k = list.map((c) => c.emoji + (c.done ? 1 : 0)).join('');
    if (k === this.chipKey) return;
    this.chipKey = k;
    this.chips.replaceChildren(...list.map((c) => el('span', { className: `cl-chip ${c.done ? 'done' : ''}`, textContent: c.emoji })));
  }
  // step = { tool, toolSay ('el cepillo'), text, gesture: { kind: tap|rub|hold|drag, x, y, x2, y2 } } o null
  update(dt, step, sel, down) {
    if (down) { this.idle = 0; this.repeated = false; } else this.idle += dt;
    const pick = step && step.tool && sel !== step.tool;
    const txt = !step ? '' : pick ? `Toca ${step.toolSay} que brilla` : step.text;
    const key = `${step?.tool}|${txt}`;
    if (key !== this.key) {
      this.key = key; this.cur = txt; this.repeated = false;
      this.text.textContent = txt;
      const g = this.icon.getContext('2d'); g.clearRect(0, 0, 96, 96);
      if (step?.tool) { g.save(); g.translate(4, 4); g.scale(0.88, 0.88); drawTool(g, step.tool, step.toolOpt || {}); g.restore(); this.icon.hidden = false; }
      else this.icon.hidden = !step?.emoji;
      if (!step?.tool && step?.emoji) { g.font = '64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(step.emoji, 48, 52); }
      this.strip.classList.toggle('pick', !!pick);
      this.strip.classList.remove('pop'); void this.strip.offsetWidth; this.strip.classList.add('pop');
      if (txt) narr(txt);
    }
    // si no se hace nada en un rato, se repite y salen las manos
    if (this.idle > 9 && !this.repeated && this.cur) { this.repeated = true; narr(this.cur, { force: true }); }
    const trayHand = pick && this.idle > 2.2;
    this.showHand = !!(step && step.gesture && !pick && this.idle > 2.2);
    this.placeTrayHand(trayHand ? step.tool : null);
    voiceTick();
  }
  placeTrayHand(id) {
    const b = id && this.tray.btns.get(id);
    if (!b) { this.hand.hidden = true; return; }
    const B = this.body.getBoundingClientRect(); const r = b.getBoundingClientRect(); const T = this.tray.el.getBoundingClientRect();
    if (r.width === 0 || r.left < T.left - 2 || r.right > T.right + 2 || r.top < T.top - 2 || r.bottom > T.bottom + 2) { this.hand.hidden = true; return; }
    const side = T.height > T.width * 1.3; // bandeja a la derecha (horizontal)
    this.hand.hidden = false;
    this.hand.textContent = side ? '👉' : '👇';
    this.hand.classList.toggle('side', side);
    this.hand.style.left = `${side ? r.left - B.left - 50 : r.left - B.left + r.width / 2 - 22}px`;
    this.hand.style.top = `${side ? r.top - B.top + r.height / 2 - 24 : r.top - B.top - 54}px`;
  }
  help() { this.idle = 99; this.repeated = true; if (this.cur) narr(this.cur, { force: true }); }
  hide() { this.strip.hidden = true; this.hand.hidden = true; this.showHand = false; }
  draw(g, t, step) {
    if (!this.showHand || !step?.gesture) return;
    drawGesture(g, step.gesture, t);
  }
}
export function drawGesture(g, ge, t) {
  let x = ge.x; let y = ge.y; let press = false;
  if (ge.kind === 'rub') { x += Math.sin(t * 7) * 55; y += Math.cos(t * 3.5) * 10; press = true; }
  if (ge.kind === 'tap') { const k = (t * 1.4) % 1; y += k < 0.5 ? (1 - k * 2) * 40 : 0; press = k >= 0.5 && k < 0.7; }
  if (ge.kind === 'hold') press = true;
  if (ge.kind === 'drag') {
    const k = (t * 0.7) % 1; const e = Math.min(1, k / 0.75);
    x = ge.x + (ge.x2 - ge.x) * e; y = ge.y + (ge.y2 - ge.y) * e; press = k < 0.8;
    g.save(); g.setLineDash([16, 14]); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ge.x, ge.y); g.lineTo(ge.x2, ge.y2); g.stroke(); g.setLineDash([]);
    const a = Math.atan2(ge.y2 - ge.y, ge.x2 - ge.x);
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(ge.x2 + Math.cos(a) * 26, ge.y2 + Math.sin(a) * 26); g.lineTo(ge.x2 + Math.cos(a + 2.4) * 26, ge.y2 + Math.sin(a + 2.4) * 26); g.lineTo(ge.x2 + Math.cos(a - 2.4) * 26, ge.y2 + Math.sin(a - 2.4) * 26); g.closePath(); g.fill();
    g.restore();
  }
  if (press) {
    const k = (t * 1.5) % 1;
    g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; g.lineWidth = 8; ell(g, x, y, 24 + k * 60, 24 + k * 60); g.stroke();
    g.fillStyle = 'rgba(255,235,59,0.45)'; ell(g, x, y, 22, 22); g.fill();
  }
  g.save(); g.font = '120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
  g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 12; g.shadowOffsetY = 6;
  g.fillText('👆', x + 14, y - 8);
  g.restore();
}

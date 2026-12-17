// Carreras en 3D: Karts y Turbo Neón. Circuitos, rivales, vueltas, regalos sorpresa, derrapes con
// tres turbos, saltos con acrobacias, copas con puntos, música y sonidos propios. Todo es original.
// Se dibuja en 3D de verdad (racer-gl.js); si el aparato no puede, con el dibujo antiguo por líneas.
import { $, el, audioCtx, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';
import { DRIVERS, kartModel, shipModel, spinSet, spinFrame } from './race3d.js';
import { createKartScene, resizeKartScene, renderKartScene, disposeKartScene } from './racer-gl.js';
import { PSCALE } from './race-gl.js';

const TS = 1024; // tamaño del mapa del circuito
export const LAP_OPTIONS = [3, 5, 10];
const RIVALS = 5;
const POINTS = [10, 8, 6, 4, 3, 2];

// ---------------------------------------------------------------- circuitos
const KART_TRACKS = [
  { id: 'pradera', name: 'Pradera', emoji: '🌳', roadW: 92, ground: 'flowers',
    pts: [[0.2, 0.25], [0.5, 0.14], [0.8, 0.24], [0.87, 0.55], [0.76, 0.84], [0.45, 0.86], [0.2, 0.76], [0.12, 0.5]],
    road: '#8e8e96', road2: '#86868e', off: ['#5cb85c', '#55ad55'], curb: ['#e53935', '#ffffff'],
    sky: ['#4fc3f7', '#d6f1ff'], hill: ['#2e7d32', '#66bb6a'], fog: '#dff3ff', scenery: ['tree', 'bush', 'tree', 'flowerbush', 'tree', 'billboard'],
    boosts: [0.42], boxes: [0.18, 0.62], coins: [0.08, 0.3, 0.5, 0.8], ramps: [] },
  { id: 'playa', name: 'Playa', emoji: '🏖️', roadW: 88, ground: 'sand',
    pts: [[0.15, 0.25], [0.4, 0.12], [0.7, 0.14], [0.88, 0.32], [0.72, 0.5], [0.86, 0.72], [0.62, 0.88], [0.35, 0.84], [0.14, 0.68]],
    road: '#a1887f', road2: '#998076', off: ['#f6d58e', '#efcd84'], curb: ['#ff7043', '#ffffff'],
    sky: ['#29b6f6', '#e1f5fe'], hill: ['#0288d1', '#4fc3f7'], fog: '#e1f5fe', scenery: ['palm', 'umbrella', 'palm', 'bush', 'palm'],
    boosts: [0.3, 0.75], boxes: [0.12, 0.55], coins: [0.05, 0.22, 0.45, 0.66, 0.88], ramps: [0.38] },
  { id: 'nieve', name: 'Montaña nevada', emoji: '⛄', roadW: 84, ground: 'snow',
    pts: [[0.12, 0.2], [0.42, 0.1], [0.58, 0.3], [0.85, 0.15], [0.9, 0.5], [0.72, 0.6], [0.84, 0.86], [0.5, 0.9], [0.34, 0.72], [0.1, 0.88], [0.08, 0.5]],
    road: '#78909c', road2: '#718793', off: ['#f5f9ff', '#e6eef8'], curb: ['#1e88e5', '#ffffff'],
    sky: ['#90a4ae', '#eef5fb'], hill: ['#eceff1', '#b0bec5'], fog: '#f1f6fb', scenery: ['snowpine', 'snowpine', 'snowman', 'snowpine'],
    boosts: [0.5], boxes: [0.25, 0.7], coins: [0.06, 0.35, 0.58, 0.85], ramps: [0.44] },
  { id: 'castillo', name: 'Castillo de lava', emoji: '🌋', roadW: 80, ground: 'lava',
    pts: [[0.15, 0.15], [0.5, 0.1], [0.86, 0.14], [0.88, 0.36], [0.56, 0.38], [0.56, 0.62], [0.88, 0.64], [0.86, 0.88], [0.5, 0.9], [0.14, 0.86], [0.1, 0.5]],
    road: '#6d4c41', road2: '#654539', off: ['#d84315', '#e65100'], curb: ['#ffb300', '#212121'],
    sky: ['#3e2723', '#ff7043'], hill: ['#212121', '#4e342e'], fog: '#ff8a50', scenery: ['torch', 'lavarock', 'torch', 'lavarock'],
    boosts: [0.2, 0.6], boxes: [0.1, 0.48, 0.78], coins: [0.04, 0.3, 0.55, 0.9], ramps: [0.68] },
  { id: 'setas', name: 'Bosque de setas', emoji: '🍄', roadW: 84, ground: 'flowers',
    pts: [[0.12, 0.18], [0.42, 0.12], [0.52, 0.32], [0.72, 0.12], [0.9, 0.24], [0.88, 0.48], [0.6, 0.52], [0.86, 0.78], [0.6, 0.9], [0.32, 0.82], [0.4, 0.6], [0.12, 0.56]],
    road: '#8d7b6a', road2: '#857362', off: ['#7cb342', '#73a83c'], curb: ['#e53935', '#fff59d'],
    sky: ['#81d4fa', '#f1f8e9'], hill: ['#33691e', '#7cb342'], fog: '#f1f8e9', scenery: ['mushroom', 'mushroom2', 'tree', 'mushroom', 'bush'],
    boosts: [0.35, 0.8], boxes: [0.2, 0.62], coins: [0.08, 0.28, 0.5, 0.72, 0.92], ramps: [0.42] },
  { id: 'dunas', name: 'Desierto', emoji: '🌵', roadW: 86, ground: 'sand',
    pts: [[0.15, 0.12], [0.85, 0.12], [0.88, 0.3], [0.52, 0.32], [0.4, 0.45], [0.52, 0.58], [0.86, 0.6], [0.88, 0.88], [0.5, 0.88], [0.12, 0.88], [0.1, 0.5]],
    road: '#9e8070', road2: '#967868', off: ['#e8b96a', '#e0b060'], curb: ['#6d4c41', '#ffffff'],
    sky: ['#ffb74d', '#fff3e0'], hill: ['#bf6a2e', '#e0a060'], fog: '#fff3e0', scenery: ['cactus', 'rock', 'cactus', 'palm', 'rock'],
    boosts: [0.15, 0.5, 0.85], boxes: [0.3, 0.7], coins: [0.05, 0.25, 0.45, 0.65, 0.9], ramps: [0.37, 0.78] },
];
const HOVER_TRACKS = [
  { id: 'neon', name: 'Ciudad Neón', emoji: '🌃', roadW: 110,
    pts: [[0.15, 0.2], [0.5, 0.13], [0.85, 0.2], [0.9, 0.5], [0.85, 0.8], [0.5, 0.87], [0.15, 0.8], [0.1, 0.5]],
    road: '#3d2b66', road2: '#36265b', off: ['#0b0620', '#2a1660'], curb: ['#ff4081', '#18ffff'],
    sky: ['#0d0221', '#5a1f8a'], hill: ['#1a0b3d', '#ff4081'], fog: '#5a1f8a', scenery: ['tower', 'pylon', 'pylon'], boosts: [0.3, 0.7], pit: [0.9, 0.99], ramps: [] },
  { id: 'desierto', name: 'Desierto', emoji: '🏜️', roadW: 104,
    pts: [[0.1, 0.15], [0.62, 0.1], [0.9, 0.26], [0.62, 0.46], [0.9, 0.7], [0.62, 0.9], [0.15, 0.85], [0.3, 0.5]],
    road: '#5d5d6e', road2: '#555565', off: ['#8d4b1f', '#a35a26'], curb: ['#ffeb3b', '#ff5722'],
    sky: ['#ff8a65', '#ffe0b2'], hill: ['#bf6a2e', '#e08a4a'], fog: '#ffe0b2', scenery: ['pylon', 'rock', 'pylon'], boosts: [0.15, 0.55, 0.8], pit: [0.9, 0.99], ramps: [0.42] },
  { id: 'espacio', name: 'Estación espacial', emoji: '🪐', roadW: 100,
    pts: [[0.12, 0.12], [0.5, 0.1], [0.88, 0.12], [0.9, 0.38], [0.35, 0.4], [0.35, 0.62], [0.9, 0.64], [0.88, 0.9], [0.5, 0.9], [0.12, 0.88], [0.1, 0.5]],
    road: '#455a64', road2: '#3e525b', off: ['#000010', '#0b0b3a'], curb: ['#76ff03', '#ffffff'],
    sky: ['#000000', '#1a237e'], hill: ['#000010', '#7c4dff'], fog: '#1a237e', scenery: ['antenna', 'pylon', 'pylon'], boosts: [0.12, 0.45, 0.75], pit: [0.92, 0.995], ramps: [0.3] },
  { id: 'volcan', name: 'Volcán', emoji: '🔥', roadW: 96,
    pts: [[0.12, 0.12], [0.4, 0.2], [0.6, 0.1], [0.88, 0.18], [0.72, 0.42], [0.9, 0.62], [0.75, 0.88], [0.42, 0.88], [0.32, 0.62], [0.1, 0.7], [0.1, 0.4]],
    road: '#424242', road2: '#3b3b3b', off: ['#b71c1c', '#e65100'], curb: ['#ff9100', '#ffff00'],
    sky: ['#1a0000', '#ff3d00'], hill: ['#000000', '#5d1a00'], fog: '#ff6e40', scenery: ['lavarock', 'pylon', 'pylon'], boosts: [0.1, 0.4, 0.65], pit: [0.92, 0.995], ramps: [0.52] },
  { id: 'cristal', name: 'Cristales', emoji: '💎', roadW: 100,
    pts: [[0.1, 0.1], [0.9, 0.1], [0.9, 0.3], [0.3, 0.32], [0.3, 0.5], [0.9, 0.52], [0.9, 0.9], [0.1, 0.9]],
    road: '#4a3f7a', road2: '#42386d', off: ['#0a1a3a', '#173a7a'], curb: ['#e040fb', '#80d8ff'],
    sky: ['#001233', '#00b0ff'], hill: ['#00052a', '#536dfe'], fog: '#4fc3f7', scenery: ['crystal', 'pylon', 'crystal'], boosts: [0.08, 0.36, 0.62, 0.85], pit: [0.93, 0.995], ramps: [0.5] },
  { id: 'tormenta', name: 'Tormenta', emoji: '⛈️', roadW: 100,
    pts: [[0.15, 0.15], [0.5, 0.25], [0.85, 0.12], [0.9, 0.42], [0.62, 0.5], [0.86, 0.68], [0.84, 0.9], [0.5, 0.78], [0.12, 0.88], [0.25, 0.5]],
    road: '#37474f', road2: '#314048', off: ['#102027', '#1f3540'], curb: ['#ffff00', '#ffffff'],
    sky: ['#0f1a20', '#607d8b'], hill: ['#0b1216', '#263238'], fog: '#546e7a', scenery: ['antenna', 'pylon', 'tower'], boosts: [0.2, 0.5, 0.75], pit: [0.92, 0.995], ramps: [] },
];

const MODES = {
  karts: { title: '🏎️ Karts', game: 'karts', tracks: KART_TRACKS, kind: 'kart', maxSpeed: 230, accel: 150, turn: 2.3, offFactor: 0.45, sprW: 30 },
  turbo: { title: '🚀 Turbo Neón', game: 'turbo', tracks: HOVER_TRACKS, kind: 'hover', maxSpeed: 340, accel: 210, turn: 2.5, offFactor: 1, sprW: 34 },
};
const CUPS = {
  karts: [{ id: 'hoja', name: 'Copa Hoja', emoji: '🍃', tracks: [0, 1, 2] }, { id: 'estrella', name: 'Copa Estrella', emoji: '⭐', tracks: [3, 4, 5] }],
  turbo: [{ id: 'neon', name: 'Copa Neón', emoji: '💜', tracks: [0, 1, 2] }, { id: 'rayo', name: 'Copa Rayo', emoji: '⚡', tracks: [3, 4, 5] }],
};
const DIFFS = [
  { id: 'facil', name: 'Fácil', emoji: '🐢', ai: 0.8, assist: 0.9, rubber: 0.8, wall: 2, aiItems: 0.3 },
  { id: 'normal', name: 'Normal', emoji: '🐇', ai: 0.9, assist: 0.4, rubber: 0.9, wall: 5, aiItems: 0.6 },
  { id: 'dificil', name: 'Difícil', emoji: '🐆', ai: 0.98, assist: 0, rubber: 0.94, wall: 8, aiItems: 0.85 },
  { id: 'experto', name: 'Experto', emoji: '🔥', ai: 1.05, assist: 0, rubber: 1, wall: 10, aiItems: 1 },
];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#00bcd4', '#f06292'];
const COLOR_NAMES = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Morado', 'Naranja', 'Turquesa', 'Rosa'];
const SHIP_PILOTS = [
  { name: 'Cometa', emoji: '☄️' }, { name: 'Nova', emoji: '🌟' }, { name: 'Chispa', emoji: '✨' },
  { name: 'Luna', emoji: '🌙' }, { name: 'Zas', emoji: '💥' }, { name: 'Brisa', emoji: '🌀' }, { name: 'Rayo', emoji: '⚡' },
];
// Objetos de los regalos sorpresa (karts)
const ITEMS = {
  turbo: { emoji: '🔥', name: 'Turbo' },
  turbo3: { emoji: '🔥', name: 'Triple turbo', uses: 3 },
  shield: { emoji: '🛡️', name: 'Escudo' },
  honey: { emoji: '🍯', name: 'Charco de miel' },
  magnet: { emoji: '🧲', name: 'Imán' },
  jump: { emoji: '🦘', name: 'Supersalto' },
  rainbow: { emoji: '🌈', name: 'Arcoíris' },
  dance: { emoji: '🎵', name: '¡A bailar!' },
};

// ---------------------------------------------------------------- utilidades
function rgb32(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255);
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Curva cerrada que pasa por los puntos (Catmull-Rom) y luego remuestreada a pasos iguales.
function centerline(pts) {
  const P = pts.map(([x, y]) => [x * TS, y * TS]);
  const n = P.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n]; const p1 = P[i]; const p2 = P[(i + 1) % n]; const p3 = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40; const t2 = t * t; const t3 = t2 * t;
      raw.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const out = [raw[0]];
  const step = 8;
  let acc = 0;
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1]; const b = raw[i % raw.length];
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t0 = 0;
    while (acc + d >= step) {
      const need = step - acc;
      t0 += need / Math.hypot(b[0] - a[0], b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0]);
      d -= need;
      acc = 0;
    }
    acc += d;
  }
  out.pop();
  return out.map((p, i) => {
    const q = out[(i + 1) % out.length];
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    return { x: p[0], y: p[1], a: ang, nx: -Math.sin(ang), ny: Math.cos(ang) };
  });
}

// El trozo más recto cerca de `frac` (para poner rampas donde no hay curva).
function straightest(C, frac, span = 0.06) {
  const N = C.length;
  let best = Math.floor(frac * N);
  let bv = Infinity;
  for (let f = frac - span; f <= frac + span; f += 0.004) {
    const i = (Math.floor(f * N) + N) % N;
    const v = Math.abs(wrapAngle(C[(i + 8) % N].a - C[(i - 8 + N) % N].a));
    if (v < bv) { bv = v; best = i; }
  }
  return best;
}

// ---------------------------------------------------------------- mapa del circuito
const T_OFF = 0; const T_ROAD = 1; const T_RAMP = 2; const T_BOOST = 3; const T_PIT = 4;

function buildTrack(track, kind) {
  const C = centerline(track.pts);
  const N = C.length;
  const tex = canvas(TS, TS);
  const g = tex.getContext('2d');
  const ter = canvas(TS, TS);
  const t = ter.getContext('2d');
  const path = new Path2D();
  C.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
  path.closePath();
  const W = track.roadW;
  let seed = 7 + track.id.length * 131;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // suelo de fuera
  g.fillStyle = track.off[0];
  g.fillRect(0, 0, TS, TS);
  if (kind === 'kart') {
    g.fillStyle = track.off[1];
    for (let y = 0; y < TS; y += 32) for (let x = (y / 32) % 2 ? 32 : 0; x < TS; x += 64) g.fillRect(x, y, 32, 32);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? shade(track.off[0], 0.9) : shade(track.off[0], 1.07);
      g.fillRect((rnd() * TS) | 0, (rnd() * TS) | 0, 2, 2);
    }
    if (track.ground === 'flowers') {
      const cols = ['#fff176', '#ffffff', '#f48fb1', '#ce93d8'];
      for (let i = 0; i < 260; i++) {
        const x = rnd() * TS; const y = rnd() * TS; const c = cols[(rnd() * cols.length) | 0];
        for (let k = 0; k < 5; k++) { g.fillStyle = c; g.fillRect((x + rnd() * 14) | 0, (y + rnd() * 14) | 0, 3, 3); }
      }
    } else if (track.ground === 'sand') {
      g.strokeStyle = shade(track.off[0], 0.92);
      g.lineWidth = 2;
      for (let i = 0; i < 160; i++) {
        const x = rnd() * TS; const y = rnd() * TS;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 5, x + 24, y); g.quadraticCurveTo(x + 36, y + 5, x + 48, y); g.stroke();
      }
    } else if (track.ground === 'snow') {
      for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < 0.5 ? '#cfe3f7' : '#ffffff'; g.fillRect((rnd() * TS) | 0, (rnd() * TS) | 0, 2, 2); }
    } else if (track.ground === 'lava') {
      g.strokeStyle = '#ffca28';
      g.lineWidth = 2;
      for (let i = 0; i < 120; i++) {
        let x = rnd() * TS; let y = rnd() * TS;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
        g.stroke();
      }
    }
  } else {
    g.strokeStyle = track.off[1];
    g.lineWidth = 2;
    for (let k = 0; k <= TS; k += 48) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, TS); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(TS, k); g.stroke();
    }
    g.fillStyle = track.curb[1];
    for (let x = 0; x <= TS; x += 48) for (let y = 0; y <= TS; y += 48) if (rnd() < 0.25) g.fillRect(x - 2, y - 2, 4, 4);
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (kind === 'kart') {
    // pianos
    g.lineWidth = W + 18;
    g.setLineDash([16, 16]);
    g.strokeStyle = track.curb[0];
    g.stroke(path);
    g.lineDashOffset = 16;
    g.strokeStyle = track.curb[1];
    g.stroke(path);
    g.setLineDash([]);
    g.lineDashOffset = 0;
    // borde oscuro, asfalto y líneas blancas de los lados
    g.lineWidth = W + 4; g.strokeStyle = shade(track.road, 0.7); g.stroke(path);
    g.lineWidth = W; g.strokeStyle = track.road; g.stroke(path);
    g.lineWidth = W - 6; g.strokeStyle = '#f5f5f5'; g.stroke(path);
    g.lineWidth = W - 10; g.strokeStyle = track.road; g.stroke(path);
  } else {
    // barreras de energía
    g.lineWidth = W + 22; g.strokeStyle = track.curb[0]; g.stroke(path);
    g.lineWidth = W + 14; g.strokeStyle = shade(track.curb[0], 0.45); g.stroke(path);
    g.lineWidth = W + 6; g.strokeStyle = track.curb[1]; g.stroke(path);
    g.lineWidth = W; g.strokeStyle = track.road; g.stroke(path);
  }
  // motas del asfalto (solo dentro de la carretera)
  const noise = canvas(TS, TS);
  const ng = noise.getContext('2d');
  for (let i = 0; i < 16000; i++) {
    ng.fillStyle = rnd() < 0.5 ? shade(track.road, 0.9) : shade(track.road, 1.1);
    ng.fillRect((rnd() * TS) | 0, (rnd() * TS) | 0, 2, 2);
  }
  ng.globalCompositeOperation = 'destination-in';
  ng.lineJoin = 'round';
  ng.lineWidth = W - 12;
  ng.strokeStyle = '#000';
  ng.stroke(path);
  g.drawImage(noise, 0, 0);
  // franjas para notar la velocidad y línea del centro
  g.setLineDash([36, 36]);
  g.lineWidth = W - 16;
  g.strokeStyle = track.road2;
  g.stroke(path);
  g.setLineDash([22, 26]);
  g.lineWidth = kind === 'kart' ? 4 : 3;
  g.strokeStyle = kind === 'kart' ? '#ffffffaa' : track.curb[1];
  g.stroke(path);
  g.setLineDash([]);

  // mapa de terreno
  t.fillStyle = 'rgb(0,0,0)';
  t.fillRect(0, 0, TS, TS);
  t.lineJoin = 'round';
  t.lineCap = 'round';
  t.lineWidth = W + (kind === 'kart' ? 16 : 6);
  t.strokeStyle = 'rgb(50,0,0)';
  t.stroke(path);

  // turbos en el suelo (flechas)
  for (const fr of track.boosts || []) {
    const p = C[Math.floor(fr * N) % N];
    for (const [ctx, col] of [[g, '#ffd600'], [t, 'rgb(150,0,0)']]) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = col;
      ctx.fillRect(-26, -W * 0.28, 52, W * 0.56);
      if (ctx === g) {
        ctx.fillStyle = '#ff6d00';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(-10 + k * 16, -W * 0.22); ctx.lineTo(6 + k * 16, 0); ctx.lineTo(-10 + k * 16, W * 0.22);
          ctx.lineTo(-4 + k * 16, W * 0.22); ctx.lineTo(12 + k * 16, 0); ctx.lineTo(-4 + k * 16, -W * 0.22);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  // rampas de salto
  const ramps = [];
  for (const fr of track.ramps || []) {
    const i = straightest(C, fr);
    ramps.push(i);
    const p = C[i];
    for (const [ctx, col] of [[g, '#212121'], [t, 'rgb(100,0,0)']]) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = col;
      ctx.fillRect(-14, -W * 0.42, 28, W * 0.84);
      if (ctx === g) {
        for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#212121' : '#ffd600'; ctx.fillRect(-14, -W * 0.42 + k * (W * 0.14), 28, W * 0.14); }
        ctx.fillStyle = '#ffffff';
        for (const yy of [-W * 0.2, W * 0.2]) { ctx.beginPath(); ctx.moveTo(-8, yy - 7); ctx.lineTo(10, yy); ctx.lineTo(-8, yy + 7); ctx.fill(); }
      }
      ctx.restore();
    }
  }
  // zona de recarga de energía
  if (track.pit) {
    const i0 = Math.floor(track.pit[0] * N);
    const i1 = Math.floor(track.pit[1] * N);
    for (const [ctx, col, w] of [[g, '#00e5ff', 16], [t, 'rgb(200,0,0)', 22]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.setLineDash(ctx === g ? [10, 6] : []);
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) {
        const p = C[i % N];
        const x = p.x + p.nx * W * 0.3; const y = p.y + p.ny * W * 0.3;
        if (i === i0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // parrilla de salida
  g.strokeStyle = '#ffffffcc';
  g.lineWidth = 2;
  for (let k = 0; k <= RIVALS; k++) {
    const row = Math.floor(k / 2) + 1;
    const side = k % 2 ? 1 : -1;
    const c = C[(N - row * 4) % N];
    g.save();
    g.translate(c.x + c.nx * side * W * 0.22, c.y + c.ny * side * W * 0.22);
    g.rotate(c.a);
    g.strokeRect(-6, -9, 18, 18);
    g.restore();
  }
  // meta a cuadros
  const s = C[0];
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.a);
  const sq = 8;
  for (let r = 0; r < 3; r++) {
    for (let k = -W / 2; k < W / 2; k += sq) {
      g.fillStyle = ((k / sq + r) | 0) % 2 ? '#ffffff' : '#111111';
      g.fillRect(-sq * 1.5 + r * sq, k, sq, sq);
    }
  }
  g.restore();

  // tres tamaños de la textura: de lejos se usa la pequeña y no "parpadea"
  const lv = (size) => {
    const c = canvas(size, size);
    const k = c.getContext('2d');
    k.imageSmoothingEnabled = true;
    k.imageSmoothingQuality = 'high';
    k.drawImage(tex, 0, 0, size, size);
    return new Uint32Array(k.getImageData(0, 0, size, size).data.buffer);
  };
  const texs = [new Uint32Array(g.getImageData(0, 0, TS, TS).data.buffer), lv(TS / 2), lv(TS / 4)];
  const td = t.getImageData(0, 0, TS, TS).data;
  const terrain = new Uint8Array(TS * TS);
  for (let i = 0; i < TS * TS; i++) {
    const r = td[i * 4];
    terrain[i] = r < 25 ? T_OFF : r < 75 ? T_ROAD : r < 125 ? T_RAMP : r < 175 ? T_BOOST : T_PIT;
  }
  // minimapa
  const mm = canvas(96, 96);
  const mg = mm.getContext('2d');
  mg.scale(96 / TS, 96 / TS);
  mg.lineJoin = 'round';
  mg.lineWidth = W + 70; mg.strokeStyle = 'rgba(0,0,0,0.5)'; mg.stroke(path);
  mg.lineWidth = W + 20; mg.strokeStyle = '#ffffff'; mg.stroke(path);
  mg.lineWidth = W - 10; mg.strokeStyle = kind === 'kart' ? '#9e9e9e' : '#7e57c2'; mg.stroke(path);
  mg.fillStyle = '#111';
  mg.fillRect(s.x - 24, s.y - 24, 48, 48);
  return { C, N, tex: texs, terrain, offColor: rgb32(track.off[0]), mini: mm, ramps };
}

// ---------------------------------------------------------------- dibujos pixelados
// Cada decorado: { img, w, h } con w y h en unidades del mundo.
function makeScenery(kind) {
  const c = canvas(32, 40);
  const g = c.getContext('2d');
  const out = (w, h) => ({ img: c, w, h });
  const circ = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  switch (kind) {
    case 'tree':
      g.fillStyle = '#5d4037'; g.fillRect(14, 24, 5, 16);
      circ(16, 16, 12, '#2e7d32'); circ(9, 20, 8, '#2e7d32'); circ(23, 20, 8, '#2e7d32');
      circ(13, 12, 7, '#43a047'); circ(20, 17, 5, '#43a047'); circ(11, 10, 3, '#66bb6a');
      return out(34, 42);
    case 'snowpine':
    case 'pine':
      g.fillStyle = '#5d4037'; g.fillRect(14, 32, 4, 8);
      for (const [y, w] of [[2, 6], [10, 10], [18, 13], [26, 15]]) {
        g.fillStyle = '#1b5e20'; g.beginPath(); g.moveTo(16, y); g.lineTo(16 + w, y + 10); g.lineTo(16 - w, y + 10); g.fill();
        if (kind === 'snowpine') { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(16, y); g.lineTo(16 + w * 0.5, y + 5); g.lineTo(16 - w * 0.5, y + 5); g.fill(); }
      }
      return out(32, 44);
    case 'bush':
      circ(9, 32, 8, '#2e7d32'); circ(23, 32, 8, '#2e7d32'); circ(16, 27, 9, '#388e3c'); circ(13, 24, 3, '#66bb6a');
      return out(24, 30);
    case 'flowerbush':
      circ(9, 32, 8, '#388e3c'); circ(23, 32, 8, '#388e3c'); circ(16, 27, 9, '#43a047');
      for (const [x, y, col] of [[10, 26, '#f48fb1'], [18, 23, '#fff176'], [24, 30, '#ffffff'], [14, 32, '#ce93d8'], [21, 28, '#f48fb1']]) circ(x, y, 2.2, col);
      return out(24, 30);
    case 'palm':
      g.fillStyle = '#8d6e63';
      for (let y = 12; y < 40; y += 4) g.fillRect(14 + Math.round((y - 12) / 9), y, 4, 3);
      g.fillStyle = '#2e7d32';
      for (const [x, y, rx, ry, a] of [[8, 12, 9, 3.5, -0.5], [24, 12, 9, 3.5, 0.5], [6, 17, 7, 3, -1], [26, 17, 7, 3, 1]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#43a047'; g.beginPath(); g.ellipse(16, 8, 3.5, 8, 0, 0, Math.PI * 2); g.fill();
      circ(14, 13, 2, '#795548'); circ(18, 13, 2, '#795548');
      return out(36, 46);
    case 'umbrella':
      g.fillStyle = '#eeeeee'; g.fillRect(15, 14, 2, 26);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = k % 2 ? '#ffffff' : '#e53935';
        g.beginPath(); g.moveTo(16, 6); g.arc(16, 18, 14, Math.PI + (k * Math.PI) / 6, Math.PI + ((k + 1) * Math.PI) / 6); g.fill();
      }
      g.fillStyle = '#fdd835'; g.fillRect(4, 36, 24, 4);
      return out(28, 36);
    case 'snowman':
      circ(16, 31, 8, '#ffffff'); circ(16, 19, 6, '#ffffff');
      g.fillStyle = '#212121'; g.fillRect(11, 6, 10, 7); g.fillRect(9, 12, 14, 2);
      g.fillStyle = '#ff7043'; g.fillRect(16, 19, 5, 2);
      g.fillStyle = '#e53935'; g.fillRect(11, 23, 11, 3);
      g.fillStyle = '#212121'; g.fillRect(13, 17, 2, 2); g.fillRect(18, 17, 2, 2);
      return out(26, 34);
    case 'mushroom':
    case 'mushroom2': {
      const cap = kind === 'mushroom' ? '#e53935' : '#42a5f5';
      g.fillStyle = '#fff3e0'; g.fillRect(12, 20, 8, 20);
      g.fillStyle = cap; g.beginPath(); g.ellipse(16, 20, 16, 13, 0, Math.PI, 0); g.fill(); g.fillRect(0, 19, 32, 3);
      for (const [x, y, r] of [[7, 12, 3], [17, 9, 4], [25, 15, 2.5], [12, 17, 2]]) circ(x, y, r, '#ffffff');
      g.fillStyle = '#212121'; g.fillRect(13, 28, 2, 3); g.fillRect(17, 28, 2, 3);
      return out(34, 40);
    }
    case 'cactus':
      g.fillStyle = '#2e7d32';
      g.fillRect(12, 4, 8, 36); g.fillRect(3, 14, 5, 13); g.fillRect(3, 24, 10, 4); g.fillRect(24, 10, 5, 13); g.fillRect(19, 19, 10, 4);
      g.fillStyle = '#66bb6a'; g.fillRect(13, 6, 2, 32); g.fillRect(4, 15, 1, 10);
      circ(16, 4, 3, '#f48fb1');
      return out(28, 40);
    case 'rock':
      g.fillStyle = '#8d6e63';
      g.beginPath(); g.moveTo(1, 40); g.lineTo(5, 24); g.lineTo(15, 15); g.lineTo(27, 20); g.lineTo(31, 40); g.fill();
      g.fillStyle = '#a1887f'; g.beginPath(); g.moveTo(7, 26); g.lineTo(15, 18); g.lineTo(20, 26); g.fill();
      g.fillStyle = '#6d4c41'; g.fillRect(20, 30, 8, 10);
      return out(34, 34);
    case 'lavarock':
      g.fillStyle = '#3e2723';
      g.beginPath(); g.moveTo(1, 40); g.lineTo(6, 20); g.lineTo(16, 10); g.lineTo(26, 18); g.lineTo(31, 40); g.fill();
      g.strokeStyle = '#ff9100'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(10, 38); g.lineTo(14, 28); g.lineTo(12, 20); g.moveTo(22, 38); g.lineTo(19, 26); g.stroke();
      return out(32, 36);
    case 'torch':
      g.fillStyle = '#5d4037'; g.fillRect(14, 14, 5, 26); g.fillRect(10, 14, 13, 3);
      g.fillStyle = '#ff6d00'; g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(25, 10, 16, 14); g.quadraticCurveTo(7, 10, 16, 0); g.fill();
      g.fillStyle = '#ffd600'; g.beginPath(); g.moveTo(16, 5); g.quadraticCurveTo(21, 10, 16, 13); g.quadraticCurveTo(11, 10, 16, 5); g.fill();
      return out(22, 40);
    case 'billboard':
      g.fillStyle = '#5d4037'; g.fillRect(6, 24, 3, 16); g.fillRect(23, 24, 3, 16);
      g.fillStyle = '#ffffff'; g.fillRect(0, 4, 32, 21);
      g.fillStyle = '#1e88e5'; g.fillRect(1, 5, 30, 19);
      g.fillStyle = '#ffffff'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('¡VAMOS!', 16, 17);
      return out(34, 40);
    case 'tower':
      g.fillStyle = '#1a0b3d'; g.fillRect(8, 0, 16, 40);
      for (let y = 3; y < 38; y += 5) for (let x = 10; x < 22; x += 4) { g.fillStyle = (x + y) % 3 ? '#ff4081' : '#18ffff'; g.fillRect(x, y, 2, 2); }
      return out(36, 80);
    case 'antenna':
      g.fillStyle = '#90a4ae'; g.fillRect(15, 10, 3, 30);
      g.strokeStyle = '#b0bec5'; g.lineWidth = 2; g.beginPath(); g.arc(16, 12, 9, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
      circ(16, 4, 3, '#76ff03');
      return out(28, 44);
    case 'crystal':
      for (const [x, h, col] of [[8, 30, '#e040fb'], [16, 38, '#80d8ff'], [24, 26, '#b388ff']]) {
        g.fillStyle = col; g.beginPath(); g.moveTo(x, 40 - h); g.lineTo(x + 5, 40 - h + 8); g.lineTo(x + 4, 40); g.lineTo(x - 4, 40); g.lineTo(x - 5, 40 - h + 8); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - 2, 40 - h + 8, 2, h - 12);
      }
      return out(34, 42);
    default: // poste de luz (pylon)
      g.fillStyle = '#263238'; g.fillRect(12, 2, 8, 38);
      for (const [y, col] of [[5, '#18ffff'], [14, '#ff4081'], [23, '#18ffff'], [32, '#ff4081']]) { g.fillStyle = col; g.fillRect(13, y, 6, 5); }
      return out(16, 44);
  }
}
function coinSprite() {
  const c = canvas(12, 12);
  const g = c.getContext('2d');
  g.fillStyle = '#e09400'; g.beginPath(); g.arc(6, 6, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(6, 6, 4.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e09400'; g.fillRect(5, 3, 2, 6);
  g.fillStyle = '#ffffff'; g.fillRect(3, 2, 2, 2);
  return c;
}
// Regalo sorpresa (4 colores que van cambiando)
function giftSprites() {
  return ['#e53935', '#1e88e5', '#43a047', '#8e24aa'].map((col) => {
    const c = canvas(18, 18);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 3, 18, 15);
    g.fillStyle = col; g.fillRect(1, 6, 16, 12);
    g.fillStyle = shade(col, 1.25); g.fillRect(0, 4, 18, 4);
    g.fillStyle = '#ffd54f'; g.fillRect(7, 4, 4, 14); g.fillRect(1, 10, 16, 3);
    g.beginPath(); g.ellipse(5.5, 2.5, 3.5, 2.2, 0.3, 0, Math.PI * 2); g.ellipse(12.5, 2.5, 3.5, 2.2, -0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(2, 8, 2, 2);
    return c;
  });
}

// Fondo en capas: cielo, montañas lejanas y colinas cercanas, con nubes.
function makeBackdrop(track, kind, W, h) {
  let seed = track.id.length * 977;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sky = canvas(W, h);
  const g = sky.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, track.sky[0]);
  grad.addColorStop(1, track.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, h);
  const night = ['neon', 'espacio', 'volcan', 'castillo', 'cristal', 'tormenta'].includes(track.id);
  if (night) {
    for (let i = 0; i < 90; i++) { g.fillStyle = rnd() < 0.8 ? '#ffffff' : '#ffe082'; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * h * 0.75), 1, 1); }
  }
  const fw = Math.round(W * 3);
  const far = canvas(fw, h);
  const f = far.getContext('2d');
  if (!night) {
    // sol
    f.fillStyle = 'rgba(255,255,200,0.35)'; f.beginPath(); f.arc(fw * 0.62, h * 0.32, h * 0.17, 0, Math.PI * 2); f.fill();
    f.fillStyle = '#fff59d'; f.beginPath(); f.arc(fw * 0.62, h * 0.32, h * 0.1, 0, Math.PI * 2); f.fill();
    // nubes
    for (let i = 0; i < 9; i++) {
      const x = rnd() * fw; const y = h * (0.12 + rnd() * 0.35); const s = 0.6 + rnd() * 0.8;
      f.fillStyle = 'rgba(255,255,255,0.92)';
      for (const [dx, dy, r] of [[0, 0, 7], [8, -3, 8], [16, 0, 6], [7, 3, 7]]) { f.beginPath(); f.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); f.fill(); }
    }
  }
  if (track.id === 'espacio') {
    f.fillStyle = '#7c4dff'; f.beginPath(); f.arc(fw * 0.3, h * 0.42, h * 0.26, 0, Math.PI * 2); f.fill();
    f.strokeStyle = '#b388ff'; f.lineWidth = 3; f.beginPath(); f.ellipse(fw * 0.3, h * 0.42, h * 0.45, h * 0.08, -0.2, 0, Math.PI * 2); f.stroke();
    f.fillStyle = '#ffab40'; f.beginPath(); f.arc(fw * 0.75, h * 0.3, h * 0.12, 0, Math.PI * 2); f.fill();
  }
  if (track.id === 'tormenta') {
    f.fillStyle = 'rgba(30,40,48,0.9)';
    for (let i = 0; i < 14; i++) { f.beginPath(); f.arc(rnd() * fw, h * (0.1 + rnd() * 0.25), 10 + rnd() * 14, 0, Math.PI * 2); f.fill(); }
  }
  // montañas lejanas
  f.fillStyle = track.hill[1];
  if (track.id === 'neon') {
    for (let x = 0; x < fw; x += 10 + Math.floor(rnd() * 8)) {
      const bh = h * (0.25 + rnd() * 0.5);
      f.fillStyle = '#1a0b3d'; f.fillRect(x, h - bh, 12, bh);
      f.fillStyle = rnd() < 0.5 ? '#ff4081' : '#18ffff';
      for (let y = h - bh + 3; y < h - 2; y += 5) if (rnd() < 0.5) f.fillRect(x + 3, y, 2, 2);
    }
  } else {
    f.beginPath();
    f.moveTo(0, h);
    for (let x = 0; x <= fw; x += 3) f.lineTo(x, h - h * (0.4 + 0.25 * Math.sin((x / fw) * Math.PI * 2 * 3 + 1) * Math.sin((x / fw) * Math.PI * 2 * 7)));
    f.lineTo(fw, h);
    f.fill();
    if (track.id === 'nieve') {
      f.fillStyle = '#ffffff';
      for (let x = 0; x <= fw; x += 3) {
        const y = h - h * (0.4 + 0.25 * Math.sin((x / fw) * Math.PI * 2 * 3 + 1) * Math.sin((x / fw) * Math.PI * 2 * 7));
        if (y < h * 0.45) f.fillRect(x, y, 3, 4);
      }
    }
    if (track.id === 'volcan' || track.id === 'castillo') {
      f.fillStyle = '#ff3d00';
      f.beginPath(); f.moveTo(fw * 0.5, h * 0.38); f.lineTo(fw * 0.53, h * 0.2); f.lineTo(fw * 0.56, h * 0.38); f.fill();
    }
  }
  // colinas cercanas
  const nw = Math.round(W * 2);
  const near = canvas(nw, h);
  const n = near.getContext('2d');
  n.fillStyle = track.hill[0];
  n.beginPath();
  n.moveTo(0, h);
  for (let x = 0; x <= nw; x += 3) n.lineTo(x, h - h * (0.16 + 0.12 * Math.sin((x / nw) * Math.PI * 2 * 4) ** 2));
  n.lineTo(nw, h);
  n.fill();
  if (kind === 'kart' && ['pradera', 'setas', 'nieve'].includes(track.id)) {
    for (let x = 4; x < nw; x += 6 + rnd() * 10) {
      const y = h - h * (0.16 + 0.12 * Math.sin((x / nw) * Math.PI * 2 * 4) ** 2);
      n.fillStyle = shade(track.hill[0], 0.8);
      n.beginPath(); n.moveTo(x, y - 9); n.lineTo(x + 4, y + 1); n.lineTo(x - 4, y + 1); n.fill();
    }
  }
  return { sky, far, near };
}

// ---------------------------------------------------------------- música y sonidos
// Melodías originales hechas para el juego (no copian ninguna canción).
const SONGS = {
  kart: {
    bpm: 150,
    bass: [48, 48, 55, 55, 57, 57, 53, 55],
    lead: [72, 0, 76, 79, 76, 0, 74, 72, 74, 0, 77, 81, 79, 77, 76, 74, 72, 0, 76, 79, 84, 0, 83, 81, 79, 77, 76, 74, 72, 0, 0, 0],
  },
  moto: {
    bpm: 172,
    bass: [40, 40, 43, 43, 45, 45, 47, 43],
    lead: [64, 67, 69, 0, 71, 69, 67, 64, 62, 64, 67, 0, 64, 0, 62, 59, 64, 67, 69, 71, 74, 0, 71, 69, 67, 69, 71, 67, 64, 0, 0, 0],
  },
  hover: {
    bpm: 164,
    bass: [45, 45, 45, 45, 41, 41, 43, 43],
    lead: [69, 72, 76, 72, 69, 72, 76, 79, 77, 76, 72, 69, 65, 69, 72, 69, 67, 71, 74, 71, 67, 71, 74, 79, 76, 74, 72, 71, 69, 0, 0, 0],
  },
};
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const SHIFT = [0, 2, -3, 5, -2, 3, 7];

export class RaceAudio {
  constructor(kind, variant = 0) {
    this.kind = kind;
    this.shift = SHIFT[variant % SHIFT.length];
    this.bpmK = 1 + (variant % 4) * 0.03;
    this.ac = audioCtx();
    if (!this.ac) return;
    const ac = this.ac;
    this.master = ac.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ac.destination);
    this.eng = ac.createOscillator();
    this.eng.type = 'sawtooth';
    this.eng2 = ac.createOscillator();
    this.eng2.type = 'square';
    this.lp = ac.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 600;
    this.engGain = ac.createGain();
    this.engGain.gain.value = 0.0;
    this.eng.connect(this.lp);
    this.eng2.connect(this.lp);
    this.lp.connect(this.engGain).connect(this.master);
    this.eng.start();
    this.eng2.start();
    this.step = 0;
    this.next = ac.currentTime + 0.1;
    this.musicOn = false;
  }
  engine(speedFrac, boosting) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const base = this.kind === 'kart' ? 55 : this.kind === 'moto' ? 75 : 90;
    const span = this.kind === 'kart' ? 110 : this.kind === 'moto' ? 300 : 220;
    this.eng.frequency.setTargetAtTime(base + speedFrac * span + (boosting ? 40 : 0), t, 0.05);
    this.eng2.frequency.setTargetAtTime((base + speedFrac * 100) * 0.5, t, 0.05);
    this.lp.frequency.setTargetAtTime(500 + speedFrac * 600 + (boosting ? 500 : 0), t, 0.1);
    this.engGain.gain.setTargetAtTime(0.025 + speedFrac * 0.03, t, 0.1);
  }
  music(on) {
    this.musicOn = on;
  }
  tick() {
    if (!this.ac || !this.musicOn) return;
    const song = SONGS[this.kind];
    const dt = 60 / (song.bpm * this.bpmK) / 2;
    while (this.next < this.ac.currentTime + 0.12) {
      const s = this.step;
      const b = song.bass[Math.floor(s / 4) % song.bass.length] + this.shift;
      if (s % 2 === 0) this.note(midi(b), dt * 1.6, 'triangle', 0.07, this.next);
      const l = song.lead[s % song.lead.length];
      if (l) this.note(midi(l + this.shift), dt * 0.9, 'square', 0.025, this.next);
      if (s % 4 === 2) this.noise(this.next, 0.04, 0.03);
      if (s % 8 === 0) this.note(60, 0.12, 'sine', 0.08, this.next);
      this.step++;
      this.next += dt;
    }
  }
  note(f, dur, type, vol, when) {
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    o.connect(g).connect(this.master);
    o.start(when);
    o.stop(when + dur + 0.02);
  }
  slide(f0, f1, dur, type, vol, when) {
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, when);
    o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    o.connect(g).connect(this.master);
    o.start(when);
    o.stop(when + dur + 0.02);
  }
  noise(when, dur, vol) {
    const ac = this.ac;
    if (!this.nbuf) {
      this.nbuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = this.nbuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource();
    s.buffer = this.nbuf;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    s.connect(g).connect(this.master);
    s.start(when);
    s.stop(when + dur + 0.02);
  }
  sfx(name) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    if (name === 'beep') this.note(440, 0.18, 'square', 0.08, t);
    if (name === 'go') this.note(880, 0.45, 'square', 0.09, t);
    if (name === 'coin') { this.note(988, 0.07, 'square', 0.06, t); this.note(1319, 0.18, 'square', 0.06, t + 0.07); }
    if (name === 'gem' || name === 'got') [659, 880, 1175, 1568].forEach((f, i) => this.note(f, 0.12, 'triangle', 0.08, t + i * 0.05));
    if (name === 'item') this.note(1200 + Math.random() * 300, 0.04, 'square', 0.03, t);
    if (name === 'boost') { this.noise(t, 0.5, 0.12); this.slide(200, 600, 0.5, 'sawtooth', 0.05, t); }
    if (name === 'bump') { this.noise(t, 0.12, 0.15); this.note(90, 0.15, 'square', 0.1, t); }
    if (name === 'lap') [523, 659, 784, 1047].forEach((f, i) => this.note(f, 0.15, 'square', 0.06, t + i * 0.09));
    if (name === 'pit') this.note(1200 + Math.random() * 200, 0.05, 'sine', 0.03, t);
    if (name === 'skid') this.noise(t, 0.18, 0.05);
    if (name === 'charge1') this.note(1047, 0.1, 'triangle', 0.06, t);
    if (name === 'charge2') { this.note(1397, 0.1, 'triangle', 0.07, t); this.note(1760, 0.12, 'triangle', 0.06, t + 0.06); }
    if (name === 'spin') [880, 740, 622, 523, 440].forEach((f, i) => this.note(f, 0.1, 'square', 0.05, t + i * 0.07));
    if (name === 'honey') { this.noise(t, 0.25, 0.1); this.slide(300, 80, 0.3, 'sine', 0.08, t); }
    if (name === 'jump') this.slide(220, 880, 0.35, 'square', 0.05, t);
    if (name === 'land') { this.noise(t, 0.1, 0.12); this.note(70, 0.12, 'sine', 0.12, t); }
    if (name === 'shield') [523, 784, 1047, 1568].forEach((f, i) => this.note(f, 0.18, 'sine', 0.07, t + i * 0.04));
    if (name === 'magnet') this.slide(300, 900, 0.4, 'sine', 0.06, t);
    if (name === 'crash') { this.noise(t, 0.9, 0.2); this.note(70, 0.6, 'square', 0.1, t); this.note(50, 0.8, 'sawtooth', 0.08, t + 0.1); }
    if (name === 'win') [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.note(f, 0.18, 'square', 0.07, t + i * 0.12));
  }
  stop() {
    if (!this.ac) return;
    try {
      this.engGain.gain.setTargetAtTime(0, this.ac.currentTime, 0.05);
      this.eng.stop(this.ac.currentTime + 0.2);
      this.eng2.stop(this.ac.currentTime + 0.2);
    } catch (_) { /* ya parado */ }
    this.musicOn = false;
  }
}

// ---------------------------------------------------------------- tabla de la copa
// Se usa también en Motos. rows: [{ emoji, name, pts, me }]
export function cupBoard(body, { title, sub, rows, buttons }) {
  body.querySelector('.rc-board')?.remove();
  const box = el('div', { className: 'rc-board' },
    el('div', { className: 'rc-board-card' },
      el('div', { className: 'rc-board-title', textContent: title }),
      sub ? el('div', { className: 'rc-board-sub', textContent: sub }) : null,
      el('div', { className: 'rc-board-list' }, ...rows.map((r, i) => el('div', { className: `rc-board-row ${r.me ? 'me' : ''}` },
        el('span', { className: 'rc-board-pos', textContent: `${i + 1}º` }),
        el('span', { className: 'rc-board-emoji', textContent: r.emoji }),
        el('span', { className: 'rc-board-name', textContent: r.name }),
        r.add != null ? el('span', { className: 'rc-board-add', textContent: `+${r.add}` }) : null,
        el('span', { className: 'rc-board-pts', textContent: `${r.pts}` })))),
      el('div', { className: 'rc-board-btns' }, ...buttons.map((b) => el('button', { className: `big-btn ${b.primary ? 'primary' : ''}`, textContent: b.label, onclick: b.onClick })))));
  body.append(box);
}

// ---------------------------------------------------------------- juego
let R = null; // carrera actual
const pick = { karts: { track: 0, diff: 0, color: 0, laps: 3, driver: 0 }, turbo: { track: 0, diff: 0, color: 1, laps: 3, driver: 0 } };

export function initRacers() {
  window.__race = () => R;
  $('#go-karts').onclick = () => openPicker('karts');
  $('#go-turbo').onclick = () => openPicker('turbo');
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
}

function key(e, down) {
  if (!R || !R.canvas.isConnected) return;
  if (e.key === 'ArrowLeft') R.keys.left = down;
  if (e.key === 'ArrowRight') R.keys.right = down;
  if (e.key === ' ' && down) useButton();
}

function openPicker(modeId) {
  stopRace();
  const M = MODES[modeId];
  const p = pick[modeId];
  const sections = [
    {
      title: '¡A correr!',
      kind: 'levels',
      items: [
        { label: '🏁 Carrera', sub: 'En el circuito elegido', stars: getStars(M.game, M.tracks[p.track].id), hue: 140, onClick: () => startRace(modeId) },
        ...CUPS[modeId].map((c, i) => ({
          label: `🏆 ${c.name}`, sub: `3 carreras: ${c.tracks.map((k) => M.tracks[k].emoji).join(' ')}`, stars: getStars(M.game, `copa-${c.id}`), hue: 40 + i * 160,
          onClick: () => startRace(modeId, newCup(modeId, i)),
        })),
      ],
    },
    {
      title: 'Elige circuito',
      kind: 'tiles',
      items: M.tracks.map((t, i) => ({
        emoji: t.emoji, label: t.name, color: '#fff', active: i === p.track,
        stars: getStars(M.game, t.id), onClick: () => { p.track = i; },
      })),
    },
  ];
  if (M.kind === 'kart') {
    sections.push({
      title: 'Elige piloto',
      kind: 'tiles',
      items: DRIVERS.map((d, i) => ({ emoji: d.emoji, label: d.name, color: '#fff', active: i === p.driver, onClick: () => { p.driver = i; } })),
    });
  }
  sections.push(
    {
      title: M.kind === 'kart' ? 'Color de tu kart' : 'Color de tu nave',
      kind: 'tiles',
      items: COLORS.slice(0, 6).map((c, i) => ({
        emoji: M.kind === 'kart' ? '🏎️' : '🚀', label: COLOR_NAMES[i], color: c, active: i === p.color, onClick: () => { p.color = i; },
      })),
    },
    {
      title: 'Vueltas',
      kind: 'tiles',
      items: LAP_OPTIONS.map((n) => ({ emoji: n === 3 ? '3️⃣' : n === 5 ? '5️⃣' : '🔟', label: `${n} vueltas`, color: '#fff', active: n === p.laps, onClick: () => { p.laps = n; } })),
    },
    {
      title: 'Dificultad',
      kind: 'tiles',
      items: DIFFS.map((d, i) => ({ emoji: d.emoji, label: d.name, color: '#fff', active: i === p.diff, onClick: () => { p.diff = i; } })),
    },
  );
  showPicker({ title: M.title, sections });
}

// Los mismos rivales durante toda la copa.
function makeRoster(modeId) {
  const M = MODES[modeId];
  const p = pick[modeId];
  const playerColor = COLORS[p.color];
  const colors = COLORS.filter((c) => c !== playerColor);
  if (M.kind === 'kart') {
    const others = DRIVERS.map((d, i) => i).filter((i) => i !== p.driver).sort(() => Math.random() - 0.5).slice(0, RIVALS);
    return [
      { key: 'me', driver: p.driver, color: playerColor, name: 'Tú', emoji: DRIVERS[p.driver].emoji, me: true },
      ...others.map((d, k) => ({ key: DRIVERS[d].id, driver: d, color: colors[k % colors.length], name: DRIVERS[d].name, emoji: DRIVERS[d].emoji })),
    ];
  }
  const pilots = [...SHIP_PILOTS].sort(() => Math.random() - 0.5).slice(0, RIVALS);
  return [
    { key: 'me', color: playerColor, name: 'Tú', emoji: '🚀', me: true },
    ...pilots.map((pl, k) => ({ key: pl.name, color: colors[k % colors.length], name: pl.name, emoji: pl.emoji })),
  ];
}

function newCup(modeId, i) {
  return { modeId, cup: CUPS[modeId][i], race: 0, roster: makeRoster(modeId), pts: {} };
}

function stopRace() {
  if (!R) return;
  cancelAnimationFrame(R.raf);
  R.audio?.stop();
  R.ro?.disconnect();
  if (R.gl) { disposeKartScene(R.gl); R.gl.gl.canvas.remove(); }
  R = null;
}

function startRace(modeId, cup = null) {
  stopRace();
  const M = MODES[modeId];
  const p = pick[modeId];
  const trackIdx = cup ? cup.cup.tracks[cup.race] : p.track;
  const track = M.tracks[trackIdx];
  const diff = DIFFS[p.diff];
  const T = buildTrack(track, M.kind);
  const laps = p.laps || 3;
  const body = openPlay({ hud: [`Vuelta 1/${laps}`, '—', '0.0 s'], onBack: () => openPicker(modeId) });
  body.classList.add('rc');
  const cv = el('canvas', { className: 'rc-canvas' });
  const hud = el('div', { className: 'rc-hud' });
  const count = el('div', { className: 'rc-count' });
  const hint = el('div', { className: 'rc-hint', textContent: M.kind === 'kart' ? '¡Toca 🎁 justo al salir para salir con turbo!' : '¡Toca 🔥 justo al salir para salir con turbo!' });
  const placeEl = el('div', { className: 'rc-place' });
  const left = el('button', { className: 'rc-btn rc-left', textContent: '◀' });
  const right = el('button', { className: 'rc-btn rc-right', textContent: '▶' });
  const turbo = el('button', { className: 'rc-btn rc-turbo', textContent: M.kind === 'kart' ? '🎁' : '🔥' });
  body.append(cv, hud, placeEl, count, hint, left, right, turbo);
  if (cup) flashLater(`🏆 ${cup.cup.name} · Carrera ${cup.race + 1} de 3`);

  const roster = cup ? cup.roster : makeRoster(modeId);
  const racers = [];
  // Parrilla de salida: dos filas detrás de la meta. El jugador sale el 4º.
  const order = [1, 2, 3, 0, 4, 5];
  for (let k = 0; k <= RIVALS; k++) {
    const who = roster[order[k]];
    const row = Math.floor(k / 2) + 1;
    const side = k % 2 ? 1 : -1;
    const idx = (T.N - row * 4) % T.N;
    const c = T.C[idx];
    const model = M.kind === 'kart'
      ? kartModel(who.color, { ...DRIVERS[who.driver], shirt: ['#ffffff', '#ffd54f', '#90caf9', '#f48fb1', '#a5d6a7', '#ffcc80'][k % 6] })
      : shipModel(who.color, ['#ffffff', '#ff4081', '#18ffff', '#ffd740', '#b2ff59', '#ffffff'][k % 6]);
    racers.push({
      player: !!who.me, who,
      x: c.x + c.nx * side * track.roadW * 0.22,
      y: c.y + c.ny * side * track.roadW * 0.22,
      a: c.a, v: 0, idx, lap: 0, half: false, done: false, finishT: 0,
      lane: (Math.random() - 0.5) * 0.5,
      skill: 0.95 + Math.random() * 0.1,
      color: who.color,
      model, set: null,
      boostT: 0, bumpT: 0, zh: 0, zv: 0, spinT: 0, shieldT: 0, magnetT: 0, drift: 0, driftT: 0, driftHold: 0, driftOff: 0,
      item: null, uses: 0, itemT: 0, trail: [], trailT: 0, airT: 0, rainbowT: 0, dance: 0, trick: 0, trickDir: 1, tricked: false, offroad: false,
    });
  }
  const player = racers.find((r) => r.player);

  // objetos del circuito
  const items = [];
  const boxes = [];
  if (M.kind === 'kart') {
    for (const f of track.coins || []) {
      const i = Math.floor(f * T.N) % T.N;
      for (let k = 0; k < 5; k++) {
        const cc = T.C[(i + k * 3) % T.N];
        const o = track.roadW * 0.15 * (k % 2 ? 1 : -1);
        items.push({ type: 'coin', x: cc.x + cc.nx * o, y: cc.y + cc.ny * o, taken: 0 });
      }
    }
    for (const f of track.boxes || []) {
      const c = T.C[Math.floor(f * T.N) % T.N];
      for (const off of [-0.3, -0.1, 0.1, 0.3]) boxes.push({ x: c.x + c.nx * off * track.roadW, y: c.y + c.ny * off * track.roadW, taken: 0, ph: Math.random() * 6 });
    }
  }
  // aros de energía (naves): pasar por dentro da energía y un empujón
  const rings = [];
  if (M.kind === 'hover') {
    for (const f of [0.22, 0.47, 0.72]) {
      const i = Math.floor(f * T.N) % T.N;
      const c = T.C[i];
      rings.push({ i, x: c.x, y: c.y, a: c.a, t: 0 });
    }
  }
  const scenery = [];
  const kinds = track.scenery;
  const scSprites = {};
  for (const k of new Set(kinds)) scSprites[k] = makeScenery(k);
  let n = 0;
  for (let i = 0; i < T.N; i += 7) {
    for (const side of [-1, 1]) {
      const c = T.C[i];
      const d = track.roadW / 2 + (M.kind === 'kart' ? 30 : 22) + ((i * 7) % 5) * 7;
      const x = c.x + c.nx * side * d; const y = c.y + c.ny * side * d;
      if (x < 4 || y < 4 || x > TS - 4 || y > TS - 4) continue;
      let ok = true;
      for (let j = 0; j < T.N && ok; j += 3) {
        if (Math.hypot(T.C[j].x - x, T.C[j].y - y) < track.roadW / 2 + 16) ok = false;
      }
      if (ok) { scenery.push({ x, y, k: kinds[n % kinds.length], s: scSprites[kinds[n % kinds.length]] }); n++; }
    }
  }
  // arco de meta
  const s0 = T.C[0];
  const aw = track.roadW / 2 + 12;
  const arch = { l: [s0.x - s0.nx * aw, s0.y - s0.ny * aw], r: [s0.x + s0.nx * aw, s0.y + s0.ny * aw] };

  R = {
    M, track, trackIdx, diff, T, laps, body, canvas: cv, hud, count, hint, placeEl, racers, player, items, boxes, scenery, arch, rings,
    sprites: { coin: coinSprite(), gifts: giftSprites() },
    keys: { left: false, right: false }, touch: 0,
    state: 'count', t: 0, raceT: 0, countT: 3.4, lastCount: 4,
    coins: 0, energy: 100, fx: [], hazards: [], roll: null, fovK: 1, shake: 0,
    audio: new RaceAudio(M.kind, trackIdx), last: performance.now(), modeId, cup,
    cam: { x: 0, y: 0, a: player.a },
  };
  R.audio.music(true);

  const hold = (btn, dir) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } if (R) R.touch = dir; btn.classList.add('on'); });
    const up = () => { if (R && R.touch === dir) R.touch = 0; btn.classList.remove('on'); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  };
  hold(left, -1);
  hold(right, 1);
  turbo.addEventListener('pointerdown', (e) => { e.preventDefault(); useButton(); });
  R.turboBtn = turbo;

  try { R.gl = createKartScene(R); } catch (err) { console.warn('3D no disponible', err); R.gl = null; }
  if (R.gl) { body.insertBefore(R.gl.gl.canvas, cv); cv.classList.add('rc-over'); }
  else for (const r of racers) ensureSet(r);
  resize();
  R.ro = new ResizeObserver(resize);
  R.ro.observe(body);
  R.raf = requestAnimationFrame(loop);
}

function ensureSet(r) {
  if (!r.set) r.set = R.M.kind === 'kart' ? spinSet(r.model, [56, 50], 0.42) : spinSet(r.model, [64, 44], 0.38);
  return r.set;
}

// Si se pierde el 3D a mitad de carrera, seguimos con el dibujo de siempre.
function dropGL() {
  if (!R.gl) return;
  disposeKartScene(R.gl);
  R.gl.gl.canvas.remove();
  R.gl = null;
  R.canvas.classList.remove('rc-over');
  for (const r of R.racers) ensureSet(r);
  resize();
}

function resize() {
  if (!R) return;
  const r = R.body.getBoundingClientRect();
  if (!r.width) return;
  const landscape = r.width > r.height;
  if (R.gl) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(r.width * dpr); const H = Math.round(r.height * dpr);
    R.canvas.width = W;
    R.canvas.height = H;
    R.ctx = R.canvas.getContext('2d');
    R.W = W;
    R.H = H;
    R.ui = landscape ? H / 250 : W / 300;
    R.landscape = landscape;
    R.camDist = landscape ? 66 : 78;
    R.mmSize = Math.round(Math.min(W, H) * (landscape ? 0.28 : 0.26));
    resizeKartScene(R.gl, Math.round(r.width), Math.round(r.height), landscape);
    PSCALE.value = (R.gl.gl.renderer.getPixelRatio() * r.height) / 2;
    return;
  }
  R.ui = 1;
  let W; let H;
  if (landscape) { H = 250; W = Math.round((H * r.width) / r.height); } else { W = 300; H = Math.round((W * r.height) / r.width); }
  R.canvas.width = W;
  R.canvas.height = H;
  R.ctx = R.canvas.getContext('2d');
  R.ctx.imageSmoothingEnabled = false;
  R.img = R.ctx.createImageData(W, H);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.W = W;
  R.H = H;
  R.landscape = landscape;
  R.hor = Math.round(H * (landscape ? 0.36 : 0.32));
  R.focal = W * (landscape ? 0.62 : 1.0);
  // Cámara: nuestro coche abajo en el centro y con un tamaño cómodo.
  const spriteW = R.M.sprW * 0.75;
  R.camDist = (spriteW * R.focal) / ((landscape ? 0.17 : 0.3) * W);
  R.camH = ((H * (landscape ? 0.86 : 0.84) - R.hor) * R.camDist) / R.focal;
  R.backdrop = makeBackdrop(R.track, R.M.kind, W, R.hor + 1);
  R.mmSize = Math.round(Math.min(W, H) * (landscape ? 0.3 : 0.26));
}

// Botón 🎁 / 🔥: usa el objeto (karts) o el turbo (naves). En la cuenta atrás: salida con turbo.
function useButton() {
  if (!R) return;
  if (R.state === 'count') {
    if (R.countT < 1.15 && R.countT > 0.35) R.startBoost = true;
    return;
  }
  if (R.state !== 'race' || R.player.done) return;
  const p = R.player;
  if (R.M.kind === 'kart') {
    if (R.roll) return;
    if (!p.item) { flash('¡Coge un regalo 🎁!'); return; }
    useItem(p);
  } else {
    if (R.energy < 18) { flash('¡Recarga en la zona azul!'); return; }
    R.energy -= 15;
    p.boostT = 1.3;
    R.audio.sfx('boost');
  }
}

function pickItem(r) {
  const pos = placeOf(r);
  const table = pos === 1 ? [['honey', 40], ['shield', 30], ['turbo', 20], ['magnet', 10]]
    : pos <= 3 ? [['turbo', 25], ['honey', 18], ['shield', 12], ['magnet', 12], ['jump', 15], ['dance', 18]]
      : [['turbo3', 28], ['turbo', 14], ['magnet', 14], ['jump', 10], ['shield', 8], ['rainbow', 16], ['dance', 10]];
  let x = Math.random() * table.reduce((a, q) => a + q[1], 0);
  for (const [id, w] of table) { x -= w; if (x <= 0) return id; }
  return 'turbo';
}

function useItem(r) {
  const it = r.item;
  if (!it) return;
  const me = r.player;
  if (it === 'turbo' || it === 'turbo3') {
    r.boostT = 1.3;
    if (me) R.audio.sfx('boost');
    if (it === 'turbo3' && --r.uses > 0) return;
  } else if (it === 'shield') {
    r.shieldT = 7;
    if (me) R.audio.sfx('shield');
  } else if (it === 'honey') {
    R.hazards.push({ x: r.x - Math.cos(r.a) * 24, y: r.y - Math.sin(r.a) * 24, owner: r, t: 0 });
    if (me) R.audio.sfx('honey');
  } else if (it === 'magnet') {
    r.magnetT = 6;
    if (me) R.audio.sfx('magnet');
  } else if (it === 'jump') {
    jump(r, 1.15);
    r.boostT = Math.max(r.boostT, 0.7);
  } else if (it === 'rainbow') {
    // muy rápido, nada te para y por la hierba vas igual de rápido
    r.rainbowT = 5;
    if (me) { R.audio.sfx('boost'); flash('🌈 ¡Arcoíris!'); }
  } else if (it === 'dance') {
    // los que van cerca se ponen a bailar un momento
    let n = 0;
    for (const o of R.racers) {
      if (o === r || o.shieldT > 0 || o.rainbowT > 0 || o.done) continue;
      if (Math.hypot(o.x - r.x, o.y - r.y) < 260) {
        o.dance = 1.4;
        n++;
        if (o.player) flash('🎵 ¡A bailar!');
      }
    }
    if (me) { R.audio.sfx('magnet'); flash(n ? `🎵 ¡${n} a bailar!` : '🎵 ¡Nadie cerca!'); }
  }
  r.item = null;
  r.uses = 0;
}

function jump(r, power) {
  if (r.zh > 0.5) return;
  r.zv = 150 * power;
  r.zh = 0.6;
  r.airT = 0;
  if (r.player) R.audio.sfx('jump');
}

function spin(r) {
  if (r.spinT > 0 || r.shieldT > 0 || r.rainbowT > 0 || r.zh > 2) return;
  r.spinT = 0.9;
  r.v *= 0.5;
  r.drift = 0;
  r.driftT = 0;
  if (r.player) {
    R.audio.sfx('spin');
    flash('¡Uy!');
    R.coins = Math.max(0, R.coins - 2);
    R.shake = 0.3;
  }
  for (let i = 0; i < 6; i++) addFx({ x: r.x, y: r.y, h: 18, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, vh: 30, life: 0.8, col: '#ffeb3b', sz: 2.5, kind: 'star' });
}

function addFx(p) {
  if (R.fx.length > 260) return;
  p.t = 0;
  R.fx.push(p);
}

function nearestIdx(T, r) {
  let best = r.idx;
  let bd = Infinity;
  for (let k = -6; k <= 14; k++) {
    const i = (r.idx + k + T.N) % T.N;
    const c = T.C[i];
    const d = (c.x - r.x) ** 2 + (c.y - r.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function terrainAt(x, y) {
  const tx = x | 0;
  const ty = y | 0;
  if (tx < 0 || ty < 0 || tx >= TS || ty >= TS) return -1;
  return R.T.terrain[ty * TS + tx];
}

function progress(r) {
  return r.lap * R.T.N + r.idx + (r.done ? 1e6 - r.finishT : 0);
}

function loop(now) {
  if (!R || !R.canvas.isConnected) { stopRace(); return; }
  const dt = Math.min(0.05, (now - R.last) / 1000);
  R.last = now;
  R.t += dt;
  R.dt = dt;
  update(dt);
  render();
  R.audio.tick();
  R.raf = requestAnimationFrame(loop);
}

function update(dt) {
  const { T, M, track, player } = R;
  updateFx(dt);
  if (R.state === 'count') {
    R.countT -= dt;
    const n = Math.ceil(R.countT - 0.4);
    if (n !== R.lastCount && n >= 0) {
      R.lastCount = n;
      if (n > 0) { R.count.textContent = n; R.audio.sfx('beep'); } else { R.count.textContent = '¡YA!'; R.audio.sfx('go'); }
      R.count.classList.remove('pop');
      void R.count.offsetWidth;
      R.count.classList.add('pop');
    }
    if (R.countT <= 0.4) {
      R.state = 'race';
      R.hint.remove();
      setTimeout(() => { if (R && R.count.textContent === '¡YA!') R.count.textContent = ''; }, 700);
      if (R.startBoost) { player.boostT = 1.3; R.audio.sfx('boost'); flash('¡Salida turbo!'); }
      // algunos rivales también salen con turbo
      for (const r of R.racers) if (!r.player && Math.random() < 0.4 * R.diff.aiItems) r.boostT = 0.8;
    }
    R.audio.engine(0.15 + Math.random() * 0.05, false);
    updateCamera(0);
    return;
  }
  if (R.state === 'race') R.raceT += dt;
  // ruleta del objeto
  if (R.roll) {
    R.roll.t -= dt;
    R.roll.tick -= dt;
    if (R.roll.tick <= 0) {
      R.roll.tick = 0.08;
      const keys = Object.keys(ITEMS);
      R.turboBtn.textContent = ITEMS[keys[(Math.random() * keys.length) | 0]].emoji;
      R.audio.sfx('item');
    }
    if (R.roll.t <= 0) {
      player.item = R.roll.item;
      player.uses = ITEMS[R.roll.item].uses || 1;
      R.roll = null;
      R.audio.sfx('got');
      flash(`${ITEMS[player.item].emoji} ${ITEMS[player.item].name}`);
    }
  }

  for (const r of R.racers) {
    if (r.done && !r.player) r.v *= 0.98;
    const air = r.zh > 0.5;
    let input = 0;
    let steer = 0;
    let maxV = M.maxSpeed;
    if (r.dance > 0) { r.dance -= dt; maxV *= 0.6; }
    if (r.spinT > 0) {
      r.spinT -= dt;
      maxV *= 0.35;
    } else if (r.player) {
      input = clamp((R.keys.left ? -1 : 0) + (R.keys.right ? 1 : 0) + R.touch, -1, 1);
      if (r.done) input = 0;
      steer = input;
      // ayuda al volante para los peques
      const c = T.C[(r.idx + 4 + Math.round(r.v / 28)) % T.N];
      const want = wrapAngle(Math.atan2(c.y - r.y, c.x - r.x) - r.a);
      if (!input && R.diff.assist) steer = clamp(want * 1.6, -1, 1) * R.diff.assist;
      maxV *= 1 + Math.min(10, R.coins) * 0.015;
    } else {
      // rivales: siguen su carril, esquivan la miel y frenan un poco en curvas cerradas
      const look = 4 + Math.round(r.v / 30);
      const c = T.C[(r.idx + look) % T.N];
      let lane = r.lane;
      for (const h of R.hazards) {
        const dx = h.x - r.x; const dy = h.y - r.y;
        const ahead = dx * Math.cos(r.a) + dy * Math.sin(r.a);
        if (ahead > 0 && ahead < 70 && Math.abs(-dx * Math.sin(r.a) + dy * Math.cos(r.a)) < 16 && r.skill > 0.97) lane = clamp(lane + (lane > 0 ? 0.25 : -0.25), -0.35, 0.35);
      }
      const tx = c.x + c.nx * lane * track.roadW;
      const ty = c.y + c.ny * lane * track.roadW;
      const want = wrapAngle(Math.atan2(ty - r.y, tx - r.x) - r.a);
      steer = clamp(want * 2.2, -1, 1);
      maxV *= R.diff.ai * r.skill;
      const c0 = T.C[r.idx];
      const bend = Math.abs(wrapAngle(T.C[(r.idx + 14) % T.N].a - c0.a));
      if (bend > 0.7) maxV *= 1 - Math.min(0.18, (bend - 0.7) * 0.25);
      const gap = progress(r) - progress(player);
      if (gap > 40) maxV *= R.diff.rubber;
      else if (gap < -60) maxV *= 1.1;
      if (Math.random() < 0.002) r.lane = (Math.random() - 0.5) * 0.5;
      // usar objetos
      if (r.item) {
        r.itemT -= dt;
        if (r.itemT <= 0 && Math.random() < R.diff.aiItems) useItem(r);
        else if (r.itemT <= -4) r.item = null;
      }
    }
    const ter = air ? T_ROAD : terrainAt(r.x, r.y);
    r.offroad = ter === T_OFF;
    if (M.kind === 'kart' && ter === T_OFF && r.shieldT <= 0 && r.rainbowT <= 0) maxV *= M.offFactor;
    if (r.rainbowT > 0) { r.rainbowT -= dt; maxV *= 1.28; }
    if (ter === T_BOOST && r.boostT < 0.6) { r.boostT = 1.0; if (r.player) R.audio.sfx('boost'); }
    if (ter === T_RAMP && r.v > M.maxSpeed * 0.3) jump(r, 0.55 + (r.v / M.maxSpeed) * 0.5);
    if (r.player && M.kind === 'hover') {
      if (ter === T_PIT && R.energy < 100) { R.energy = Math.min(100, R.energy + 30 * dt); if (Math.random() < 0.3) R.audio.sfx('pit'); }
      R.energy = Math.min(100, R.energy + 0.6 * dt);
      if (R.energy <= 0) maxV *= 0.75;
    }
    if (r.boostT > 0) { r.boostT -= dt; maxV *= 1.45; }
    if (r.magnetT > 0) { r.magnetT -= dt; maxV *= 1.06; }
    if (r.shieldT > 0) r.shieldT -= dt;
    if (r.player && r.done) maxV *= 0.5;

    // derrape con mini-turbo (solo el jugador)
    if (r.player) drift(r, input, dt, air);
    const turnScale = Math.min(1, r.v / 80) * (1 - Math.min(0.35, (r.v / M.maxSpeed) * 0.25));
    const turnK = M.turn * (r.drift ? 1.4 : 1) * (air ? 0.4 : 1);
    r.a = wrapAngle(r.a + steer * turnK * turnScale * dt);
    r.steer = steer;
    if (r.drift) maxV *= 0.97;
    if (r.v < maxV) r.v = Math.min(maxV, r.v + M.accel * (1 - 0.45 * (r.v / M.maxSpeed)) * dt);
    else r.v = Math.max(maxV, r.v - M.accel * 1.5 * dt);

    // en el aire (si giras en el aire, ¡acrobacia!)
    if (r.trick > 0) r.trick = Math.max(0, r.trick - dt);
    if (r.zh > 0 || r.zv > 0) {
      r.airT += dt;
      r.zh += r.zv * dt;
      r.zv -= 420 * dt;
      if (!r.tricked && r.zh > 5 && r.airT > 0.12) {
        const want = r.player ? input : (Math.random() < 0.03 * R.diff.aiItems ? (Math.random() < 0.5 ? -1 : 1) : 0);
        if (want) { r.tricked = true; r.trick = 0.6; r.trickDir = Math.sign(want); if (r.player) R.audio.sfx('item'); }
      }
      if (r.zh <= 0) {
        r.zh = 0;
        r.zv = 0;
        const trick = r.tricked;
        r.tricked = false;
        r.trick = 0;
        if (trick) r.boostT = Math.max(r.boostT, 0.9);
        if (r.player) {
          R.audio.sfx('land');
          if (trick) { flash('¡Acrobacia! 🤸'); R.audio.sfx('boost'); }
          else if (r.airT > 0.4) { r.boostT = Math.max(r.boostT, 0.45); flash('¡Salto!'); }
        }
        for (let i = 0; i < 5; i++) addFx({ x: r.x, y: r.y, h: 2, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vh: 20, life: 0.5, col: M.kind === 'kart' ? '#e0e0e0' : '#80ffff', sz: 3, kind: 'puff' });
      }
    }

    const nx = r.x + Math.cos(r.a) * r.v * dt;
    const ny = r.y + Math.sin(r.a) * r.v * dt;
    const nt = terrainAt(nx, ny);
    const blocked = nt === -1 || (M.kind === 'hover' && nt === T_OFF && r.zh < 4);
    if (blocked) {
      const c = T.C[r.idx];
      r.x += (c.x - r.x) * 0.15;
      r.y += (c.y - r.y) * 0.15;
      r.a = wrapAngle(r.a + wrapAngle(c.a - r.a) * 0.5);
      r.v *= 0.5;
      if (r.player && r.bumpT <= 0) {
        R.audio.sfx('bump');
        r.bumpT = 0.4;
        if (M.kind === 'hover') R.energy = Math.max(0, R.energy - R.diff.wall);
        R.shake = 0.3;
      }
      if (M.kind === 'hover') for (let i = 0; i < 4; i++) addFx({ x: r.x, y: r.y, h: 6, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90, vh: 40 + Math.random() * 30, life: 0.45, col: '#ffea00', sz: 1.6, kind: 'spark' });
    } else {
      r.x = nx;
      r.y = ny;
    }
    r.bumpT -= dt;
    emitFx(r, ter, dt);

    const prev = r.idx;
    r.idx = nearestIdx(T, r);
    for (const ring of R.rings) {
      const crossed = prev !== r.idx && ((prev < ring.i && r.idx >= ring.i) || (prev > r.idx && (ring.i > prev || ring.i <= r.idx)));
      if (!crossed) continue;
      const lat = (r.x - ring.x) * -Math.sin(ring.a) + (r.y - ring.y) * Math.cos(ring.a);
      if (Math.abs(lat) < track.roadW * 0.26) {
        r.boostT = Math.max(r.boostT, 0.7);
        if (r.player) {
          R.energy = Math.min(100, R.energy + 14);
          ring.t = 0.6;
          R.audio.sfx('pit');
          flash('💫 ¡Aro de energía!');
        }
      }
    }
    if (r.idx > T.N * 0.45 && r.idx < T.N * 0.6) r.half = true;
    if (prev > T.N * 0.8 && r.idx < T.N * 0.2 && r.half) {
      r.lap++;
      r.half = false;
      if (r.lap >= R.laps && !r.done) {
        r.done = true;
        r.finishT = R.raceT;
        if (r.player) finishRace();
      } else if (r.player) {
        R.audio.sfx('lap');
        flash(r.lap === R.laps - 1 ? '¡Última vuelta!' : `Vuelta ${r.lap + 1}`);
      }
    }
  }
  // choques entre coches
  for (let i = 0; i < R.racers.length; i++) {
    for (let j = i + 1; j < R.racers.length; j++) {
      const a = R.racers[i]; const b = R.racers[j];
      if (Math.abs(a.zh - b.zh) > 8) continue;
      const dx = b.x - a.x; const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 15) {
        const push = (15 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
        const ram = M.kind === 'hover' && (R.diff.aiItems >= 0.85 ? 1 : 0);
        if (a.shieldT > 0 && b.shieldT <= 0) spin(b);
        else if (b.shieldT > 0 && a.shieldT <= 0) spin(a);
        else if (M.kind === 'hover' && a.boostT > 0 && b.boostT <= 0 && (a.player || ram)) { spin(b); if (a.player) flash('💥 ¡Embestida!'); }
        else if (M.kind === 'hover' && b.boostT > 0 && a.boostT <= 0 && (b.player || ram)) { spin(a); if (b.player) flash('💥 ¡Embestida!'); }
        else { a.v *= 0.97; b.v *= 0.97; }
        if ((a.player || b.player) && player.bumpT <= 0) { R.audio.sfx('bump'); player.bumpT = 0.4; }
      }
    }
  }
  // miel en el suelo
  for (let i = R.hazards.length - 1; i >= 0; i--) {
    const h = R.hazards[i];
    h.t += dt;
    for (const r of R.racers) {
      if (r.zh > 2 || (h.owner === r && h.t < 1.2)) continue;
      if (Math.hypot(h.x - r.x, h.y - r.y) < 13) {
        if (r.shieldT <= 0) spin(r);
        for (let k = 0; k < 6; k++) addFx({ x: h.x, y: h.y, h: 2, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, vh: 40, life: 0.6, col: '#ffb300', sz: 3, kind: 'puff' });
        R.hazards.splice(i, 1);
        break;
      }
    }
  }
  // monedas (el imán las atrae)
  for (const it of R.items) {
    if (it.taken > 0) { it.taken -= dt; continue; }
    let d = Math.hypot(it.x - player.x, it.y - player.y);
    if (player.magnetT > 0 && d < 90) {
      it.x += (player.x - it.x) * Math.min(1, dt * 6);
      it.y += (player.y - it.y) * Math.min(1, dt * 6);
      d = Math.hypot(it.x - player.x, it.y - player.y);
    }
    if (d < 15 && player.zh < 12) {
      if (R.coins < 10) R.coins++;
      R.audio.sfx('coin');
      it.taken = 8;
      it.home = it.home || [it.x, it.y];
      [it.x, it.y] = it.home;
    }
  }
  // regalos sorpresa
  for (const b of R.boxes) {
    if (b.taken > 0) { b.taken -= dt; continue; }
    for (const r of R.racers) {
      if (Math.hypot(b.x - r.x, b.y - r.y) < 15 && r.zh < 12) {
        b.taken = 4;
        for (let k = 0; k < 8; k++) addFx({ x: b.x, y: b.y, h: 8, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, vh: 40, life: 0.6, col: ['#ffeb3b', '#e040fb', '#40c4ff', '#69f0ae'][k % 4], sz: 2, kind: 'spark' });
        if (r.item) break;
        if (r.player) {
          if (!R.roll) { R.roll = { t: 0.9, tick: 0, item: pickItem(r) }; }
        } else {
          r.item = pickItem(r);
          r.uses = ITEMS[r.item].uses || 1;
          r.itemT = 1 + Math.random() * 3;
        }
        break;
      }
    }
  }
  R.shake = Math.max(0, R.shake - dt);
  R.fovK += ((player.boostT > 0 ? 0.86 : 1) - R.fovK) * Math.min(1, dt * 4);
  R.audio.engine(Math.min(1.3, player.v / M.maxSpeed), player.boostT > 0);
  updateCamera(dt);
  updateHud();
}

function drift(r, input, dt, air) {
  const M = R.M;
  if (!r.drift) {
    if (Math.abs(input) > 0.6 && r.v > M.maxSpeed * 0.55 && !air && r.spinT <= 0) {
      r.driftHold += dt;
      if (r.driftHold > 0.35) { r.drift = Math.sign(input); r.driftT = 0; r.driftOff = 0; R.audio.sfx('skid'); }
    } else r.driftHold = 0;
    return;
  }
  if (Math.sign(input) === r.drift && r.v > M.maxSpeed * 0.4 && r.spinT <= 0) {
    const before = r.driftT;
    r.driftT += dt;
    r.driftOff = 0;
    if (before < 0.8 && r.driftT >= 0.8) R.audio.sfx('charge1');
    if (before < 1.6 && r.driftT >= 1.6) R.audio.sfx('charge2');
    if (before < 2.6 && r.driftT >= 2.6) R.audio.sfx('charge2');
    if (Math.random() < 0.15) R.audio.sfx('skid');
    return;
  }
  r.driftOff += dt;
  if (r.driftOff > 0.12 || r.spinT > 0) {
    if (r.spinT <= 0 && r.driftT >= 2.6) { r.boostT = Math.max(r.boostT, 1.5); R.audio.sfx('boost'); flash('💜 ¡Ultraturbo!'); }
    else if (r.spinT <= 0 && r.driftT >= 1.6) { r.boostT = Math.max(r.boostT, 1.0); R.audio.sfx('boost'); flash('¡Superturbo!'); }
    else if (r.spinT <= 0 && r.driftT >= 0.8) { r.boostT = Math.max(r.boostT, 0.6); R.audio.sfx('boost'); flash('¡Turbo!'); }
    r.drift = 0;
    r.driftT = 0;
    r.driftHold = 0;
  }
}

// polvo, chispas del derrape, fuego del turbo, estela de las naves
function emitFx(r, ter, dt) {
  const M = R.M;
  const dist = Math.hypot(r.x - R.cam.x, r.y - R.cam.y);
  if (dist > 420) return;
  const ca = Math.cos(r.a); const sa = Math.sin(r.a);
  const back = (k, side) => ({ x: r.x - ca * k + -sa * side, y: r.y - sa * k + ca * side });
  if (M.kind === 'kart' && ter === T_OFF && r.v > 40 && r.zh < 1 && Math.random() < 0.6) {
    const p = back(9, (Math.random() - 0.5) * 16);
    addFx({ ...p, h: 2, vx: -ca * 20 + (Math.random() - 0.5) * 20, vy: -sa * 20 + (Math.random() - 0.5) * 20, vh: 18 + Math.random() * 15, life: 0.55, col: shade(R.track.off[0], 0.75), sz: 3, kind: 'puff' });
  }
  if (r.drift) {
    const col = r.driftT >= 2.6 ? '#e040fb' : r.driftT >= 1.6 ? '#ff9100' : r.driftT >= 0.8 ? '#40c4ff' : '#ffffff';
    for (const side of [-7, 7]) {
      const p = back(9, side);
      addFx({ ...p, h: 2, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vh: 25 + Math.random() * 25, life: 0.3, col, sz: 1.6, kind: 'spark' });
    }
  }
  if (r.rainbowT > 0) {
    const cols = ['#ff1744', '#ff9100', '#ffea00', '#00e676', '#2979ff', '#d500f9'];
    for (let k = 0; k < 2; k++) {
      const p = back(10, (Math.random() - 0.5) * 12);
      addFx({ ...p, h: 3 + Math.random() * 6, vx: 0, vy: 0, vh: 4, life: 0.7, col: cols[(Math.random() * 6) | 0], sz: 2.4, kind: 'rainbow' });
    }
  }
  if (r.boostT > 0 && Math.random() < 0.7) {
    const p = back(13, (Math.random() - 0.5) * 6);
    addFx({ ...p, h: 6, vx: -ca * 30, vy: -sa * 30, vh: 8, life: 0.3, col: Math.random() < 0.5 ? '#ffd600' : '#ff6d00', sz: 2.6, kind: 'puff' });
  }
  if (M.kind === 'hover') {
    r.trailT -= dt;
    if (r.trailT <= 0) {
      r.trailT = 0.03;
      r.trail.push([r.x - ca * 14, r.y - sa * 14, r.zh]);
      if (r.trail.length > 10) r.trail.shift();
    }
  }
}

function updateFx(dt) {
  for (let i = R.fx.length - 1; i >= 0; i--) {
    const p = R.fx[i];
    p.t += dt;
    if (p.t >= p.life) { R.fx.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.h = Math.max(0, p.h + p.vh * dt);
    p.vh -= (p.kind === 'puff' || p.kind === 'rainbow' ? 30 : 160) * dt;
  }
}

function updateCamera(dt) {
  const p = R.player;
  const k = dt ? Math.min(1, dt * 8) : 1;
  const target = p.a + (p.drift ? p.drift * 0.12 : 0);
  R.cam.a = wrapAngle(R.cam.a + wrapAngle(target - R.cam.a) * k);
  const dist = R.camDist;
  R.cam.x = p.x - Math.cos(R.cam.a) * dist;
  R.cam.y = p.y - Math.sin(R.cam.a) * dist;
}

function flash(text) {
  if (!R) return;
  R.count.textContent = text;
  R.count.classList.remove('pop');
  void R.count.offsetWidth;
  R.count.classList.add('pop', 'small');
  setTimeout(() => { if (R && R.count.textContent === text) { R.count.textContent = ''; R.count.classList.remove('small'); } }, 1500);
}
function flashLater(text) {
  setTimeout(() => { if (R && R.state === 'count' && R.countT > 2.6) flash(text); }, 50);
}

function placeOf(r) {
  const sorted = [...R.racers].sort((a, b) => progress(b) - progress(a));
  return sorted.indexOf(r) + 1;
}
const place = () => placeOf(R.player);

function updateHud() {
  const p = R.player;
  setHud(0, `Vuelta ${Math.min(R.laps, p.lap + 1)}/${R.laps}`);
  const pos = place();
  setHud(1, `${pos}º`);
  setHud(2, `${R.raceT.toFixed(1)} s`);
  const extra = R.M.kind === 'kart'
    ? `<span>🪙 ${R.coins}</span>`
    : `<span class="rc-energy"><i style="width:${Math.round(R.energy)}%"></i></span>`;
  if (R.hud._last !== extra) { R.hud.innerHTML = extra; R.hud._last = extra; }
  const pl = `${pos}º`;
  if (R.placeEl._last !== pl) { R.placeEl.textContent = pl; R.placeEl._last = pl; R.placeEl.className = `rc-place p${pos}`; }
  if (R.M.kind === 'kart') {
    if (!R.roll) {
      const txt = p.item ? (p.item === 'turbo3' ? `🔥${p.uses}` : ITEMS[p.item].emoji) : '🎁';
      if (R.turboBtn.textContent !== txt) R.turboBtn.textContent = txt;
    }
    R.turboBtn.classList.toggle('off', !p.item && !R.roll && R.state === 'race');
  } else {
    R.turboBtn.classList.toggle('off', R.energy < 18 && R.state === 'race');
  }
}

function finishRace() {
  const pos = place();
  R.state = 'done';
  R.audio.music(false);
  R.audio.sfx('win');
  const stars = pos === 1 ? 3 : pos <= 3 ? 2 : 1;
  setStars(R.M.game, R.track.id, stars);
  flash(pos === 1 ? '¡Has ganado!' : `¡${pos}º puesto!`);
  const modeId = R.modeId;
  const time = R.raceT.toFixed(1);
  const cup = R.cup;
  // orden final de todos (los que no han llegado, por lo que llevan)
  const order = [...R.racers].sort((a, b) => progress(b) - progress(a));
  setTimeout(() => {
    if (!R || R.modeId !== modeId) return;
    if (cup) { showCup(cup, order); return; }
    const tracks = MODES[modeId].tracks;
    showWin({
      title: pos === 1 ? '🏆 ¡Campeón!' : pos <= 3 ? `🥈 ¡${pos}º puesto!` : `¡${pos}º puesto!`,
      stars,
      text: `Has quedado ${pos}º de ${RIVALS + 1} · ${R.laps} vueltas · ${time} s`,
      nextLabel: '➡️ Siguiente circuito',
      onAgain: () => startRace(modeId),
      onNext: () => { pick[modeId].track = (pick[modeId].track + 1) % tracks.length; startRace(modeId); },
      onMenu: () => openPicker(modeId),
    });
  }, 2200);
}

function showCup(cup, order) {
  const add = {};
  order.forEach((r, i) => { add[r.who.key] = POINTS[i] || 0; cup.pts[r.who.key] = (cup.pts[r.who.key] || 0) + (POINTS[i] || 0); });
  const rows = cup.roster.map((w) => ({ emoji: w.emoji, name: w.name, pts: cup.pts[w.key] || 0, add: add[w.key], me: w.me }))
    .sort((a, b) => b.pts - a.pts);
  const last = cup.race >= cup.cup.tracks.length - 1;
  const modeId = cup.modeId;
  if (!last) {
    cupBoard(R.body, {
      title: `🏆 ${cup.cup.name}`,
      sub: `Después de la carrera ${cup.race + 1} de 3`,
      rows,
      buttons: [
        { label: '➡️ Siguiente carrera', primary: true, onClick: () => { cup.race++; startRace(modeId, cup); } },
        { label: '🏠 Salir', onClick: () => openPicker(modeId) },
      ],
    });
    return;
  }
  const myPos = rows.findIndex((r) => r.me) + 1;
  const stars = myPos === 1 ? 3 : myPos <= 3 ? 2 : 1;
  setStars(MODES[modeId].game, `copa-${cup.cup.id}`, stars);
  const trophy = myPos === 1 ? '🥇 ¡Has ganado la copa!' : myPos === 2 ? '🥈 ¡Segundo puesto en la copa!' : myPos === 3 ? '🥉 ¡Tercer puesto en la copa!' : `¡${myPos}º en la copa!`;
  R.audio.sfx('win');
  cupBoard(R.body, {
    title: `🏆 ${cup.cup.name}`,
    sub: `${trophy} ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
    rows,
    buttons: [
      { label: '🔁 Otra vez', primary: true, onClick: () => startRace(modeId, newCup(modeId, CUPS[modeId].indexOf(cup.cup))) },
      { label: '🏠 Menú', onClick: () => openPicker(modeId) },
    ],
  });
}

// ---------------------------------------------------------------- dibujo
function render() {
  if (R.gl) {
    if (R.gl.gl.lost) { dropGL(); return; }
    renderKartScene(R, R.gl, R.dt || 1 / 60);
    drawOverlay();
    return;
  }
  const { W, H, hor, buf, T } = R;
  const focal = R.focal * R.fovK;
  const camH = R.camH;
  const ca = Math.cos(R.cam.a);
  const sa = Math.sin(R.cam.a);
  const rx = -sa;
  const ry = ca;
  const off = T.offColor;
  const cx = R.cam.x;
  const cy = R.cam.y;
  // suelo (cada línea de la pantalla es una "rebanada" del mapa); de lejos, textura más pequeña
  for (let y = hor + 1; y < H; y++) {
    const z = (camH * focal) / (y - hor);
    const s = z / focal;
    const lvl = s < 1.4 ? 0 : s < 2.8 ? 1 : 2;
    const k = 1 / (1 << lvl);
    const size = TS >> lvl;
    const tex = T.tex[lvl];
    let wx = (cx + ca * z + rx * (-W / 2) * s) * k;
    let wy = (cy + sa * z + ry * (-W / 2) * s) * k;
    const dx = rx * s * k;
    const dy = ry * s * k;
    let o = y * W;
    for (let x = 0; x < W; x++) {
      const tx = wx | 0;
      const ty = wy | 0;
      buf[o++] = (tx >>> 0) < size && (ty >>> 0) < size ? tex[ty * size + tx] : off;
      wx += dx;
      wy += dy;
    }
  }
  const g = R.ctx;
  g.putImageData(R.img, 0, 0);
  // cielo y fondo en capas
  const B = R.backdrop;
  g.drawImage(B.sky, 0, 0);
  const turn = R.cam.a / (Math.PI * 2);
  for (const [img, speed] of [[B.far, 1], [B.near, 1.6]]) {
    const bw = img.width;
    let bx = -((turn * bw * speed) % bw);
    if (bx > 0) bx -= bw;
    g.drawImage(img, Math.round(bx), 0);
    g.drawImage(img, Math.round(bx) + bw, 0);
  }
  // neblina en el horizonte
  const fogH = (H - hor) * 0.32;
  const fg = g.createLinearGradient(0, hor - 2, 0, hor + fogH);
  fg.addColorStop(0, `${R.track.fog}cc`);
  fg.addColorStop(1, `${R.track.fog}00`);
  g.fillStyle = fg;
  g.fillRect(0, hor - 2, W, fogH + 2);

  // objetos y coches ordenados de lejos a cerca
  const list = [];
  const near = R.camDist * 0.55;
  const project = (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const z = dx * ca + dy * sa;
    if (z < near || z > 1100) return null;
    const lat = dx * rx + dy * ry;
    return { z, sx: W / 2 + (lat * focal) / z, sy: hor + (camH * focal) / z, k: focal / z };
  };
  for (const s of R.scenery) {
    const p = project(s.x, s.y);
    if (p) list.push({ z: p.z, d: () => drawImg(g, s.s.img, p.sx - (s.s.w * p.k) / 2, p.sy - s.s.h * p.k, s.s.w * p.k, s.s.h * p.k) });
  }
  // arco de meta
  {
    const a = project(R.arch.l[0], R.arch.l[1]);
    const b = project(R.arch.r[0], R.arch.r[1]);
    if (a && b) list.push({ z: (a.z + b.z) / 2, d: () => drawArch(g, a, b) });
  }
  for (const it of R.items) {
    if (it.taken > 0) continue;
    const p = project(it.x, it.y);
    if (!p) continue;
    const spin = Math.abs(Math.cos(R.t * 5 + it.x));
    const w = 9 * p.k;
    list.push({ z: p.z, d: () => drawImg(g, R.sprites.coin, p.sx - (w * Math.max(0.2, spin)) / 2, p.sy - w - 4 * p.k, w * Math.max(0.2, spin), w) });
  }
  for (const b of R.boxes) {
    if (b.taken > 0) continue;
    const p = project(b.x, b.y);
    if (!p) continue;
    const img = R.sprites.gifts[Math.floor(R.t * 3 + b.ph) % 4];
    const sq = Math.abs(Math.cos(R.t * 2.5 + b.ph));
    const w = 14 * p.k;
    const lift = (6 + Math.sin(R.t * 4 + b.ph) * 2) * p.k;
    list.push({ z: p.z, d: () => {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.ellipse(p.sx, p.sy, w * 0.4, w * 0.12, 0, 0, Math.PI * 2); g.fill();
      drawImg(g, img, p.sx - (w * Math.max(0.35, sq)) / 2, p.sy - w - lift, w * Math.max(0.35, sq), w);
    } });
  }
  for (const h of R.hazards) {
    const p = project(h.x, h.y);
    if (!p) continue;
    list.push({ z: p.z + 50, d: () => {
      g.fillStyle = '#ffa000';
      g.beginPath(); g.ellipse(p.sx, p.sy, 11 * p.k, 3.6 * p.k, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffca28';
      g.beginPath(); g.ellipse(p.sx - 2 * p.k, p.sy - 0.8 * p.k, 6 * p.k, 1.8 * p.k, 0, 0, Math.PI * 2); g.fill();
    } });
  }
  for (const f of R.fx) {
    const p = project(f.x, f.y);
    if (!p) continue;
    const a = 1 - f.t / f.life;
    list.push({ z: p.z - 1, d: () => {
      const sz = clamp(f.sz * p.k * (f.kind === 'puff' ? 1 + f.t * 2 : 1), 1, f.kind === 'puff' ? 9 : 4);
      g.globalAlpha = f.kind === 'puff' ? a * 0.8 : a;
      g.fillStyle = f.col;
      const y = p.sy - f.h * p.k;
      if (f.kind === 'star') {
        g.save(); g.translate(p.sx, y); g.rotate(f.t * 8);
        g.fillRect(-sz, -sz * 0.3, sz * 2, sz * 0.6); g.fillRect(-sz * 0.3, -sz, sz * 0.6, sz * 2);
        g.restore();
      } else g.fillRect(p.sx - sz / 2, y - sz / 2, sz, sz);
      g.globalAlpha = 1;
    } });
  }
  for (const r of R.racers) {
    const p = project(r.x, r.y);
    if (!p) continue;
    list.push({ z: p.z, d: () => drawRacer(g, r, p) });
    if (R.M.kind === 'hover' && r.trail.length > 1) list.push({ z: p.z + 6, d: () => drawTrail(g, r, project) });
  }
  list.sort((a, b) => b.z - a.z);
  for (const s of list) s.d();

  // líneas de velocidad con el turbo
  if (R.player.boostT > 0) {
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1;
    const cxs = W / 2; const cys = hor + (H - hor) * 0.35;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = W * (0.35 + Math.random() * 0.2);
      g.beginPath();
      g.moveTo(cxs + Math.cos(a) * r0, cys + Math.sin(a) * r0 * 0.7);
      g.lineTo(cxs + Math.cos(a) * (r0 + 20), cys + Math.sin(a) * (r0 + 20) * 0.7);
      g.stroke();
    }
  }
  drawMinimap(g);
}

// Encima del 3D: líneas de velocidad y minimapa
function drawOverlay() {
  const g = R.ctx;
  const { W, H } = R;
  const u = R.ui;
  g.clearRect(0, 0, W, H);
  const p = R.player;
  if (p.boostT > 0 || p.rainbowT > 0) {
    g.strokeStyle = p.rainbowT > 0 ? `hsla(${(R.t * 400) % 360},100%,70%,0.6)` : 'rgba(255,255,255,0.55)';
    g.lineWidth = 1.5 * u;
    const cx = W / 2; const cy = H * 0.5;
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = Math.max(W, H) * (0.3 + Math.random() * 0.2);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
      g.lineTo(cx + Math.cos(a) * (r0 + 26 * u), cy + Math.sin(a) * (r0 + 26 * u) * 0.7);
      g.stroke();
    }
  }
  // brillo de colores del mini-turbo mientras derrapas
  if (p.drift && p.driftT >= 0.8) {
    const col = p.driftT >= 2.6 ? '224,64,251' : p.driftT >= 1.6 ? '255,145,0' : '64,196,255';
    const gr = g.createRadialGradient(W / 2, H, 0, W / 2, H, H * 0.6);
    gr.addColorStop(0, `rgba(${col},0.22)`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  drawMinimap(g);
}

function drawImg(g, img, x, y, w, h) {
  if (w < 1 || x + w < 0 || x > R.W) return;
  g.drawImage(img, x, y, w, h);
}

function drawArch(g, a, b) {
  const hgt = 46;
  const ya = a.sy - hgt * a.k;
  const yb = b.sy - hgt * b.k;
  g.fillStyle = '#eceff1';
  g.fillRect(a.sx - 2 * a.k, ya, 4 * a.k, hgt * a.k);
  g.fillRect(b.sx - 2 * b.k, yb, 4 * b.k, hgt * b.k);
  const bh = (k) => 10 * k;
  // pancarta a cuadros
  const cells = 12;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < cells; i++) {
      const t0 = i / cells; const t1 = (i + 1) / cells;
      const x0 = a.sx + (b.sx - a.sx) * t0; const x1 = a.sx + (b.sx - a.sx) * t1;
      const y0 = ya + (yb - ya) * t0; const y1 = ya + (yb - ya) * t1;
      const h0 = bh(a.k + (b.k - a.k) * t0) / 2; const h1 = bh(a.k + (b.k - a.k) * t1) / 2;
      g.fillStyle = (i + row) % 2 ? '#ffffff' : '#212121';
      g.beginPath();
      g.moveTo(x0, y0 + h0 * row); g.lineTo(x1, y1 + h1 * row); g.lineTo(x1, y1 + h1 * (row + 1)); g.lineTo(x0, y0 + h0 * (row + 1));
      g.fill();
    }
  }
}

function drawTrail(g, r, project) {
  const pts = r.trail.map(([x, y, zh]) => { const p = project(x, y); return p ? [p.sx, p.sy - (zh + 4) * p.k, p.k] : null; }).filter(Boolean);
  if (pts.length < 2) return;
  g.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = i / pts.length;
    g.strokeStyle = r.boostT > 0 ? `rgba(255,214,0,${a * 0.8})` : `rgba(24,255,255,${a * 0.55})`;
    g.lineWidth = clamp(pts[i][2] * 5 * a, 1, 7);
    g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
}

function drawRacer(g, r, p) {
  const M = R.M;
  const set = ensureSet(r);
  const view = Math.atan2(r.y - R.cam.y, r.x - R.cam.x);
  let rel = wrapAngle(r.a - view);
  if (r.drift) rel += r.drift * 0.45;
  if (r.spinT > 0) rel += r.spinT * 22;
  const fr = spinFrame(set, rel);
  const w = M.sprW * p.k;
  const h = w * (set.h / set.w);
  const hover = M.kind === 'hover';
  const lift = (r.zh + (hover ? 4 + Math.sin(R.t * 6 + r.x) * 0.8 : 0)) * p.k;
  let x = p.sx - w / 2;
  let y = p.sy - h * set.ay - lift;
  if (r.player && R.shake) { x += (Math.random() - 0.5) * 3; y += (Math.random() - 0.5) * 2; }
  if (M.kind === 'kart' && r.player && r.zh < 1 && terrainAt(r.x, r.y) === T_OFF && r.v > 30 && Math.random() < 0.5) y -= 1;
  // sombra
  const sh = Math.max(0.35, 1 - r.zh / 60);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(p.sx, p.sy, w * 0.36 * sh, w * 0.11 * sh, 0, 0, Math.PI * 2); g.fill();
  g.drawImage(fr.img, x, y, w, h);
  // fuego del turbo y motores (solo si vemos la parte de atrás)
  const sx = w / set.w; const sy = h / set.h;
  if (Math.cos(rel) > 0.15 && (r.boostT > 0 || hover)) {
    for (const [ex, ey] of fr.ex) {
      const fx = x + ex * sx; const fy = y + ey * sy;
      const big = r.boostT > 0 ? 1 : 0.45;
      const len = (4 + Math.random() * 3) * big * p.k;
      g.fillStyle = r.boostT > 0 ? (Math.random() < 0.5 ? '#ffd600' : '#ff6d00') : '#18ffff';
      g.beginPath(); g.moveTo(fx - 1.6 * p.k, fy); g.lineTo(fx + 1.6 * p.k, fy); g.lineTo(fx, fy + len); g.fill();
    }
  }
  // escudo
  if (r.shieldT > 0 && (r.shieldT > 1.5 || Math.floor(R.t * 10) % 2)) {
    g.strokeStyle = 'rgba(128,216,255,0.9)';
    g.fillStyle = 'rgba(128,216,255,0.22)';
    g.lineWidth = Math.max(1, p.k * 1.2);
    g.beginPath(); g.ellipse(p.sx, y + h * 0.55, w * 0.55, h * 0.6, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // imán
  if (r.magnetT > 0 && r.player) {
    g.font = `${Math.round(10 * p.k)}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillText('🧲', p.sx, y - 2);
  }
}

function drawMinimap(g) {
  const u = R.ui || 1;
  const size = R.mmSize;
  const x0 = R.W - size - 4 * u;
  const y0 = 4 * u;
  g.globalAlpha = 0.9;
  g.imageSmoothingEnabled = true;
  g.drawImage(R.T.mini, x0, y0, size, size);
  g.globalAlpha = 1;
  const k = size / TS;
  const sorted = [...R.racers].sort((a, b) => (a.player ? 1 : 0) - (b.player ? 1 : 0));
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  for (const r of sorted) {
    const px = x0 + r.x * k; const py = y0 + r.y * k;
    if (r.player) { dot(px, py, 3.6 * u, '#ffffff'); dot(px, py, 2.4 * u, r.color); } else { dot(px, py, 2.4 * u, '#111'); dot(px, py, 1.5 * u, r.color); }
  }
  for (const h of R.hazards) dot(x0 + h.x * k, y0 + h.y * k, 1.4 * u, '#ffa000');
}

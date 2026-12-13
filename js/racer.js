// Carreras retro con pista en 3D por líneas (estilo consolas de 16 bits).
// Dos juegos: Karts y Turbo Neón. Circuitos, rivales, vueltas, objetos, música y sonidos propios.
import { $, el, tone, audioCtx, soundOn, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';

const TS = 1024; // tamaño del mapa del circuito
export const LAP_OPTIONS = [3, 5, 10];
const RIVALS = 5;

// ---------------------------------------------------------------- circuitos
const KART_TRACKS = [
  { id: 'pradera', name: 'Pradera', emoji: '🌳', roadW: 92,
    pts: [[0.2, 0.25], [0.5, 0.14], [0.8, 0.24], [0.87, 0.55], [0.76, 0.84], [0.45, 0.86], [0.2, 0.76], [0.12, 0.5]],
    road: '#8e8e96', road2: '#84848c', off: ['#5cb85c', '#52a852'], curb: ['#e53935', '#ffffff'],
    sky: ['#4fc3f7', '#b3e5fc'], hill: ['#2e7d32', '#43a047'], scenery: 'tree', boosts: [0.42], gems: [0.18, 0.62], coins: [0.08, 0.3, 0.5, 0.8] },
  { id: 'playa', name: 'Playa', emoji: '🏖️', roadW: 88,
    pts: [[0.15, 0.25], [0.4, 0.12], [0.7, 0.14], [0.88, 0.32], [0.72, 0.5], [0.86, 0.72], [0.62, 0.88], [0.35, 0.84], [0.14, 0.68]],
    road: '#a1887f', road2: '#977d73', off: ['#f6d58e', '#eecb7f'], curb: ['#ff7043', '#ffffff'],
    sky: ['#29b6f6', '#e1f5fe'], hill: ['#0288d1', '#4fc3f7'], scenery: 'palm', boosts: [0.3, 0.75], gems: [0.12, 0.55], coins: [0.05, 0.22, 0.45, 0.66, 0.88] },
  { id: 'nieve', name: 'Montaña nevada', emoji: '⛄', roadW: 84,
    pts: [[0.12, 0.2], [0.42, 0.1], [0.58, 0.3], [0.85, 0.15], [0.9, 0.5], [0.72, 0.6], [0.84, 0.86], [0.5, 0.9], [0.34, 0.72], [0.1, 0.88], [0.08, 0.5]],
    road: '#78909c', road2: '#6f8591', off: ['#f5f9ff', '#e6eef8'], curb: ['#1e88e5', '#ffffff'],
    sky: ['#90a4ae', '#e3f2fd'], hill: ['#eceff1', '#b0bec5'], scenery: 'snowman', boosts: [0.5], gems: [0.25, 0.7], coins: [0.06, 0.35, 0.58, 0.85] },
  { id: 'castillo', name: 'Castillo de lava', emoji: '🌋', roadW: 80,
    pts: [[0.15, 0.15], [0.5, 0.1], [0.86, 0.14], [0.88, 0.36], [0.56, 0.38], [0.56, 0.62], [0.88, 0.64], [0.86, 0.88], [0.5, 0.9], [0.14, 0.86], [0.1, 0.5]],
    road: '#6d4c41', road2: '#634439', off: ['#d84315', '#ef6c00'], curb: ['#ffb300', '#212121'],
    sky: ['#3e2723', '#bf360c'], hill: ['#212121', '#4e342e'], scenery: 'torch', boosts: [0.2, 0.6], gems: [0.1, 0.48, 0.78], coins: [0.04, 0.3, 0.55, 0.9] },
  { id: 'setas', name: 'Bosque de setas', emoji: '🍄', roadW: 84,
    pts: [[0.12, 0.18], [0.42, 0.12], [0.52, 0.32], [0.72, 0.12], [0.9, 0.24], [0.88, 0.48], [0.6, 0.52], [0.86, 0.78], [0.6, 0.9], [0.32, 0.82], [0.4, 0.6], [0.12, 0.56]],
    road: '#8d7b6a', road2: '#837160', off: ['#7cb342', '#689f38'], curb: ['#e53935', '#fff59d'],
    sky: ['#81d4fa', '#f1f8e9'], hill: ['#33691e', '#558b2f'], scenery: 'mushroom', boosts: [0.35, 0.8], gems: [0.2, 0.62], coins: [0.08, 0.28, 0.5, 0.72, 0.92] },
  { id: 'dunas', name: 'Desierto', emoji: '🌵', roadW: 86,
    pts: [[0.15, 0.12], [0.85, 0.12], [0.88, 0.3], [0.52, 0.32], [0.4, 0.45], [0.52, 0.58], [0.86, 0.6], [0.88, 0.88], [0.5, 0.88], [0.12, 0.88], [0.1, 0.5]],
    road: '#9e8070', road2: '#947666', off: ['#e8b96a', '#deae5e'], curb: ['#6d4c41', '#ffffff'],
    sky: ['#ffb74d', '#fff3e0'], hill: ['#bf6a2e', '#d9874a'], scenery: 'cactus', boosts: [0.15, 0.5, 0.85], gems: [0.3, 0.7], coins: [0.05, 0.25, 0.45, 0.65, 0.9] },
];
const HOVER_TRACKS = [
  { id: 'neon', name: 'Ciudad Neón', emoji: '🌃', roadW: 110,
    pts: [[0.15, 0.2], [0.5, 0.13], [0.85, 0.2], [0.9, 0.5], [0.85, 0.8], [0.5, 0.87], [0.15, 0.8], [0.1, 0.5]],
    road: '#3d2b66', road2: '#352559', off: ['#0b0620', '#1c1145'], curb: ['#ff4081', '#18ffff'],
    sky: ['#0d0221', '#4a1a7a'], hill: ['#1a0b3d', '#ff4081'], scenery: 'pylon', boosts: [0.3, 0.7], pit: [0.9, 0.99] },
  { id: 'desierto', name: 'Desierto', emoji: '🏜️', roadW: 104,
    pts: [[0.1, 0.15], [0.62, 0.1], [0.9, 0.26], [0.62, 0.46], [0.9, 0.7], [0.62, 0.9], [0.15, 0.85], [0.3, 0.5]],
    road: '#5d5d6e', road2: '#545464', off: ['#8d4b1f', '#a35a26'], curb: ['#ffeb3b', '#ff5722'],
    sky: ['#ff8a65', '#ffe0b2'], hill: ['#bf6a2e', '#e08a4a'], scenery: 'pylon', boosts: [0.15, 0.55, 0.8], pit: [0.9, 0.99] },
  { id: 'espacio', name: 'Estación espacial', emoji: '🪐', roadW: 100,
    pts: [[0.12, 0.12], [0.5, 0.1], [0.88, 0.12], [0.9, 0.38], [0.35, 0.4], [0.35, 0.62], [0.9, 0.64], [0.88, 0.9], [0.5, 0.9], [0.12, 0.88], [0.1, 0.5]],
    road: '#455a64', road2: '#3d5059', off: ['#000010', '#05052a'], curb: ['#76ff03', '#ffffff'],
    sky: ['#000000', '#1a237e'], hill: ['#000010', '#7c4dff'], scenery: 'pylon', boosts: [0.12, 0.45, 0.75], pit: [0.92, 0.995] },
  { id: 'volcan', name: 'Volcán', emoji: '🔥', roadW: 96,
    pts: [[0.12, 0.12], [0.4, 0.2], [0.6, 0.1], [0.88, 0.18], [0.72, 0.42], [0.9, 0.62], [0.75, 0.88], [0.42, 0.88], [0.32, 0.62], [0.1, 0.7], [0.1, 0.4]],
    road: '#424242', road2: '#3a3a3a', off: ['#b71c1c', '#e65100'], curb: ['#ff9100', '#ffff00'],
    sky: ['#1a0000', '#ff3d00'], hill: ['#000000', '#5d1a00'], scenery: 'pylon', boosts: [0.1, 0.4, 0.65], pit: [0.92, 0.995] },
  { id: 'cristal', name: 'Cristales', emoji: '💎', roadW: 100,
    pts: [[0.1, 0.1], [0.9, 0.1], [0.9, 0.3], [0.3, 0.32], [0.3, 0.5], [0.9, 0.52], [0.9, 0.9], [0.1, 0.9]],
    road: '#4a3f7a', road2: '#40366b', off: ['#0a1a3a', '#12306b'], curb: ['#e040fb', '#80d8ff'],
    sky: ['#001233', '#00b0ff'], hill: ['#00052a', '#536dfe'], scenery: 'pylon', boosts: [0.08, 0.36, 0.62, 0.85], pit: [0.93, 0.995] },
  { id: 'tormenta', name: 'Tormenta', emoji: '⛈️', roadW: 100,
    pts: [[0.15, 0.15], [0.5, 0.25], [0.85, 0.12], [0.9, 0.42], [0.62, 0.5], [0.86, 0.68], [0.84, 0.9], [0.5, 0.78], [0.12, 0.88], [0.25, 0.5]],
    road: '#37474f', road2: '#30404a', off: ['#102027', '#1c313a'], curb: ['#ffff00', '#ffffff'],
    sky: ['#0f1a20', '#546e7a'], hill: ['#0b1216', '#263238'], scenery: 'pylon', boosts: [0.2, 0.5, 0.75], pit: [0.92, 0.995] },
];

const MODES = {
  karts: {
    title: '🏎️ Karts', game: 'karts', tracks: KART_TRACKS, kind: 'kart',
    maxSpeed: 230, accel: 150, turn: 2.3, offFactor: 0.45, camDist: 64, camH: 30,
  },
  turbo: {
    title: '🚀 Turbo Neón', game: 'turbo', tracks: HOVER_TRACKS, kind: 'hover',
    maxSpeed: 340, accel: 210, turn: 2.5, offFactor: 1, camDist: 70, camH: 34,
  },
};
const DIFFS = [
  { id: 'facil', name: 'Fácil', emoji: '🐢', ai: 0.8, assist: 0.9, rubber: 0.8, wall: 2 },
  { id: 'normal', name: 'Normal', emoji: '🐇', ai: 0.9, assist: 0.4, rubber: 0.9, wall: 5 },
  { id: 'dificil', name: 'Difícil', emoji: '🐆', ai: 0.98, assist: 0, rubber: 0.94, wall: 8 },
  { id: 'experto', name: 'Experto', emoji: '🔥', ai: 1.05, assist: 0, rubber: 1, wall: 10 },
];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#00bcd4', '#f06292'];
const COLOR_NAMES = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Morado', 'Naranja', 'Turquesa', 'Rosa'];

// ---------------------------------------------------------------- utilidades
function rgb32(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255);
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

// ---------------------------------------------------------------- mapa del circuito
const T_OFF = 0; const T_ROAD = 1; const T_BOOST = 3; const T_PIT = 4;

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

  // suelo de fuera
  g.fillStyle = track.off[0];
  g.fillRect(0, 0, TS, TS);
  if (kind === 'kart') {
    g.fillStyle = track.off[1];
    for (let y = 0; y < TS; y += 32) for (let x = (y / 32) % 2 ? 32 : 0; x < TS; x += 64) g.fillRect(x, y, 32, 32);
  } else {
    g.strokeStyle = track.off[1];
    g.lineWidth = 2;
    for (let k = 0; k <= TS; k += 48) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, TS); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(TS, k); g.stroke();
    }
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // bordes (pianos / barreras de energía)
  g.lineWidth = W + (kind === 'kart' ? 16 : 20);
  g.setLineDash([16, 16]);
  g.strokeStyle = track.curb[0];
  g.stroke(path);
  g.lineDashOffset = 16;
  g.strokeStyle = track.curb[1];
  g.stroke(path);
  g.setLineDash([]);
  g.lineDashOffset = 0;
  // asfalto con franjas para notar la velocidad
  g.lineWidth = W;
  g.strokeStyle = track.road;
  g.stroke(path);
  g.setLineDash([36, 36]);
  g.lineWidth = W - 10;
  g.strokeStyle = track.road2;
  g.stroke(path);
  g.setLineDash([22, 26]);
  g.lineWidth = 4;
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

  const drawAlong = (frac, len, fn) => {
    const i0 = Math.floor(frac * N);
    for (let k = 0; k < len; k++) fn(C[(i0 + k) % N]);
  };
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
  // meta a cuadros
  const s = C[0];
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.a);
  const sq = 8;
  for (let r = 0; r < 2; r++) {
    for (let k = -W / 2; k < W / 2; k += sq) {
      g.fillStyle = ((k / sq + r) | 0) % 2 ? '#ffffff' : '#111111';
      g.fillRect(-sq + r * sq, k, sq, sq);
    }
  }
  g.restore();

  const texData = new Uint32Array(g.getImageData(0, 0, TS, TS).data.buffer.slice(0));
  const td = t.getImageData(0, 0, TS, TS).data;
  const terrain = new Uint8Array(TS * TS);
  for (let i = 0; i < TS * TS; i++) {
    const r = td[i * 4];
    terrain[i] = r < 25 ? T_OFF : r < 100 ? T_ROAD : r < 175 ? T_BOOST : T_PIT;
  }
  return { C, N, tex: texData, terrain, offColor: rgb32(track.off[0]) };
}

// ---------------------------------------------------------------- dibujos pixelados
function kartSprite(color, helmet) {
  const c = canvas(32, 24);
  const g = c.getContext('2d');
  g.fillStyle = '#1b1b1b';
  g.fillRect(1, 13, 8, 10); g.fillRect(23, 13, 8, 10);
  g.fillStyle = '#555';
  g.fillRect(2, 15, 6, 1); g.fillRect(24, 15, 6, 1); g.fillRect(2, 19, 6, 1); g.fillRect(24, 19, 6, 1);
  g.fillStyle = color;
  g.fillRect(6, 10, 20, 9);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(6, 16, 20, 3);
  g.fillStyle = '#333';
  g.fillRect(5, 8, 22, 3);
  g.fillStyle = color;
  g.fillRect(7, 8, 18, 1);
  g.fillStyle = '#9e9e9e';
  g.fillRect(12, 19, 3, 3); g.fillRect(17, 19, 3, 3);
  g.fillStyle = helmet;
  g.beginPath(); g.arc(16, 6, 5.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(11, 5, 10, 2);
  return c;
}
function shipSprite(color) {
  const c = canvas(40, 20);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(2, 14); g.lineTo(11, 5); g.lineTo(29, 5); g.lineTo(38, 14); g.lineTo(33, 18); g.lineTo(7, 18); g.closePath();
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(6, 15, 28, 3);
  g.fillStyle = '#b3e5fc';
  g.fillRect(15, 3, 10, 5);
  g.fillStyle = '#ffffff';
  g.fillRect(16, 3, 3, 2);
  g.fillStyle = '#263238';
  g.fillRect(9, 14, 6, 3); g.fillRect(25, 14, 6, 3);
  return c;
}
function makeScenery(kind) {
  const c = canvas(24, 32);
  const g = c.getContext('2d');
  if (kind === 'tree') {
    g.fillStyle = '#6d4c41'; g.fillRect(10, 22, 4, 10);
    g.fillStyle = '#1b5e20';
    g.beginPath(); g.moveTo(12, 1); g.lineTo(23, 16); g.lineTo(1, 16); g.fill();
    g.fillStyle = '#2e7d32';
    g.beginPath(); g.moveTo(12, 7); g.lineTo(22, 24); g.lineTo(2, 24); g.fill();
  } else if (kind === 'palm') {
    g.fillStyle = '#8d6e63';
    for (let y = 10; y < 32; y += 4) g.fillRect(10 + Math.round((y - 10) / 8), y, 4, 3);
    g.fillStyle = '#43a047';
    g.beginPath(); g.ellipse(6, 10, 7, 3, -0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(18, 10, 7, 3, 0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(12, 7, 3, 7, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#795548'; g.fillRect(10, 10, 4, 3);
  } else if (kind === 'snowman') {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(12, 24, 7, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(12, 13, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#212121'; g.fillRect(8, 3, 8, 5); g.fillRect(6, 7, 12, 2);
    g.fillStyle = '#ff7043'; g.fillRect(12, 13, 4, 2);
    g.fillStyle = '#e53935'; g.fillRect(8, 17, 9, 2);
  } else if (kind === 'mushroom') {
    g.fillStyle = '#fff3e0'; g.fillRect(9, 18, 6, 14);
    g.fillStyle = '#e53935';
    g.beginPath(); g.ellipse(12, 16, 12, 9, 0, Math.PI, 0); g.fill();
    g.fillRect(0, 15, 24, 3);
    g.fillStyle = '#ffffff';
    g.fillRect(5, 9, 3, 3); g.fillRect(14, 7, 4, 3); g.fillRect(18, 12, 3, 2);
  } else if (kind === 'cactus') {
    g.fillStyle = '#2e7d32';
    g.fillRect(9, 4, 6, 28); g.fillRect(3, 12, 4, 10); g.fillRect(3, 19, 7, 3); g.fillRect(17, 9, 4, 10); g.fillRect(14, 16, 7, 3);
    g.fillStyle = '#66bb6a'; g.fillRect(10, 6, 2, 24);
  } else if (kind === 'torch') {
    g.fillStyle = '#5d4037'; g.fillRect(10, 12, 4, 20);
    g.fillStyle = '#ff6d00';
    g.beginPath(); g.moveTo(12, 1); g.quadraticCurveTo(20, 10, 12, 13); g.quadraticCurveTo(4, 10, 12, 1); g.fill();
    g.fillStyle = '#ffd600';
    g.beginPath(); g.moveTo(12, 5); g.quadraticCurveTo(16, 10, 12, 12); g.quadraticCurveTo(8, 10, 12, 5); g.fill();
  } else {
    g.fillStyle = '#263238'; g.fillRect(9, 4, 6, 28);
    g.fillStyle = '#18ffff'; g.fillRect(10, 6, 4, 4);
    g.fillStyle = '#ff4081'; g.fillRect(10, 14, 4, 4);
    g.fillStyle = '#18ffff'; g.fillRect(10, 22, 4, 4);
  }
  return c;
}
function coinSprite() {
  const c = canvas(10, 10);
  const g = c.getContext('2d');
  g.fillStyle = '#f9a825'; g.beginPath(); g.arc(5, 5, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffee58'; g.beginPath(); g.arc(5, 5, 3.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(3, 2, 2, 2);
  return c;
}
function gemSprite() {
  const c = canvas(14, 14);
  const g = c.getContext('2d');
  g.fillStyle = '#e040fb';
  g.beginPath(); g.moveTo(7, 0); g.lineTo(14, 7); g.lineTo(7, 14); g.lineTo(0, 7); g.fill();
  g.fillStyle = '#80deea';
  g.beginPath(); g.moveTo(7, 2); g.lineTo(11, 7); g.lineTo(7, 12); g.lineTo(3, 7); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(5, 4, 2, 2);
  return c;
}

// Fondo con montañas, dunas o ciudad que se mueve al girar.
function makeBackdrop(track, kind, w, h) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, track.sky[0]);
  grad.addColorStop(1, track.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  let seed = track.id.length * 99;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  if (track.id === 'espacio' || track.id === 'neon' || track.id === 'volcan') {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h * 0.7), 1, 1);
  }
  if (kind === 'kart' && track.id !== 'castillo') {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const x = rnd() * w; const y = h * (0.15 + rnd() * 0.3);
      g.fillRect(x, y, 22, 5); g.fillRect(x + 5, y - 3, 12, 3);
    }
  }
  if (track.id === 'espacio') {
    g.fillStyle = '#7c4dff'; g.beginPath(); g.arc(w * 0.3, h * 0.45, h * 0.25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffab40'; g.beginPath(); g.arc(w * 0.75, h * 0.35, h * 0.12, 0, Math.PI * 2); g.fill();
  }
  // capa lejana
  g.fillStyle = track.hill[1];
  if (track.id === 'neon') {
    for (let x = 0; x < w; x += 10 + Math.floor(rnd() * 8)) {
      const bh = h * (0.25 + rnd() * 0.5);
      g.fillStyle = '#1a0b3d'; g.fillRect(x, h - bh, 12, bh);
      g.fillStyle = rnd() < 0.5 ? '#ff4081' : '#18ffff';
      for (let y = h - bh + 3; y < h - 2; y += 5) if (rnd() < 0.5) g.fillRect(x + 3, y, 2, 2);
    }
  } else {
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h - h * (0.35 + 0.25 * Math.sin(x * 0.03 + 1) * Math.sin(x * 0.011)));
    g.lineTo(w, h);
    g.fill();
    g.fillStyle = track.hill[0];
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) g.lineTo(x, h - h * (0.18 + 0.12 * Math.sin(x * 0.05) ** 2));
    g.lineTo(w, h);
    g.fill();
    if (track.id === 'volcan' || track.id === 'castillo') {
      g.fillStyle = '#ff3d00';
      g.fillRect(w * 0.6, h * 0.42, 4, h * 0.2);
    }
  }
  return c;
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

export class RaceAudio {
  constructor(kind) {
    this.kind = kind;
    this.ac = audioCtx();
    if (!this.ac) return;
    const ac = this.ac;
    this.master = ac.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ac.destination);
    // motor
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
    this.engGain.gain.setTargetAtTime(0.025 + speedFrac * 0.03, t, 0.1);
  }
  music(on) {
    this.musicOn = on;
  }
  tick() {
    if (!this.ac || !this.musicOn) return;
    const song = SONGS[this.kind];
    const dt = 60 / song.bpm / 2;
    while (this.next < this.ac.currentTime + 0.12) {
      const s = this.step;
      const b = song.bass[Math.floor(s / 4) % song.bass.length];
      if (s % 2 === 0) this.note(midi(b), dt * 1.6, 'triangle', 0.07, this.next);
      const l = song.lead[s % song.lead.length];
      if (l) this.note(midi(l), dt * 0.9, 'square', 0.025, this.next);
      if (s % 4 === 2) this.noise(this.next, 0.04, 0.03);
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
    if (name === 'gem') [659, 880, 1175, 1568].forEach((f, i) => this.note(f, 0.12, 'triangle', 0.08, t + i * 0.05));
    if (name === 'boost') { this.noise(t, 0.5, 0.12); this.note(300, 0.5, 'sawtooth', 0.05, t); }
    if (name === 'bump') { this.noise(t, 0.12, 0.15); this.note(90, 0.15, 'square', 0.1, t); }
    if (name === 'lap') [523, 659, 784, 1047].forEach((f, i) => this.note(f, 0.15, 'square', 0.06, t + i * 0.09));
    if (name === 'pit') this.note(1200 + Math.random() * 200, 0.05, 'sine', 0.03, t);
    if (name === 'skid') { this.noise(t, 0.18, 0.05); }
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

// ---------------------------------------------------------------- juego
let R = null; // carrera actual
const pick = { karts: { track: 0, diff: 0, color: 0, laps: 3 }, turbo: { track: 0, diff: 0, color: 1, laps: 3 } };

export function initRacers() {
  $('#go-karts').onclick = () => openPicker('karts');
  $('#go-turbo').onclick = () => openPicker('turbo');
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
}

function key(e, down) {
  if (!R || !R.canvas.isConnected) return;
  if (e.key === 'ArrowLeft') R.keys.left = down;
  if (e.key === 'ArrowRight') R.keys.right = down;
  if (e.key === ' ' && down) useTurbo();
}

function openPicker(modeId) {
  stopRace();
  const M = MODES[modeId];
  const p = pick[modeId];
  showPicker({
    title: M.title,
    sections: [
      {
        title: '¡A correr!',
        kind: 'levels',
        items: [{ label: '🏁 ¡Empezar!', sub: '¡A por la copa!', stars: getStars(M.game, M.tracks[p.track].id), hue: 140, onClick: () => startRace(modeId) }],
      },
      {
        title: 'Elige circuito',
        kind: 'tiles',
        items: M.tracks.map((t, i) => ({
          emoji: t.emoji, label: t.name, color: '#fff', active: i === p.track,
          stars: getStars(M.game, t.id), onClick: () => { p.track = i; },
        })),
      },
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
    ],
  });
}

function stopRace() {
  if (!R) return;
  cancelAnimationFrame(R.raf);
  R.audio?.stop();
  R.ro?.disconnect();
  R = null;
}

function startRace(modeId) {
  stopRace();
  const M = MODES[modeId];
  const p = pick[modeId];
  const track = M.tracks[p.track];
  const diff = DIFFS[p.diff];
  const T = buildTrack(track, M.kind);
  const laps = p.laps || 3;
  const body = openPlay({ hud: [`Vuelta 1/${laps}`, '—', '0.0 s'], onBack: () => openPicker(modeId) });
  body.classList.add('rc');
  const cv = el('canvas', { className: 'rc-canvas' });
  const hud = el('div', { className: 'rc-hud' });
  const count = el('div', { className: 'rc-count' });
  const left = el('button', { className: 'rc-btn rc-left', textContent: '◀' });
  const right = el('button', { className: 'rc-btn rc-right', textContent: '▶' });
  const turbo = el('button', { className: 'rc-btn rc-turbo', textContent: '🔥' });
  body.append(cv, hud, count, left, right, turbo);

  const playerColor = COLORS[p.color];
  const others = COLORS.filter((c) => c !== playerColor);
  const racers = [];
  // Parrilla de salida: dos filas detrás de la meta.
  for (let k = 0; k <= RIVALS; k++) {
    const row = Math.floor(k / 2) + 1;
    const side = k % 2 ? 1 : -1;
    const idx = (T.N - row * 4) % T.N;
    const c = T.C[idx];
    const isPlayer = k === 3;
    const color = isPlayer ? playerColor : others[(k > 3 ? k - 1 : k) % others.length];
    racers.push({
      player: isPlayer,
      x: c.x + c.nx * side * track.roadW * 0.22,
      y: c.y + c.ny * side * track.roadW * 0.22,
      a: c.a, v: 0, idx, lap: 0, half: false, done: false, finishT: 0,
      lane: (Math.random() - 0.5) * 0.5,
      skill: 0.95 + Math.random() * 0.1,
      color,
      sprite: M.kind === 'kart' ? kartSprite(color, ['#ffffff', '#ffd54f', '#212121', '#90caf9', '#f48fb1', '#a5d6a7'][k % 6]) : shipSprite(color),
      boostT: 0, bumpT: 0,
    });
  }
  const player = racers[3];

  // objetos del circuito
  const items = [];
  const addRow = (frac, type) => {
    const i = Math.floor(frac * T.N) % T.N;
    const c = T.C[i];
    for (const off of type === 'gem' ? [-0.28, 0, 0.28] : [0]) {
      if (type === 'coin') {
        for (let k = 0; k < 5; k++) {
          const cc = T.C[(i + k * 3) % T.N];
          items.push({ type, x: cc.x + cc.nx * track.roadW * 0.15 * (k % 2 ? 1 : -1), y: cc.y + cc.ny * track.roadW * 0.15 * (k % 2 ? 1 : -1), taken: 0 });
        }
      } else {
        items.push({ type, x: c.x + c.nx * off * track.roadW, y: c.y + c.ny * off * track.roadW, taken: 0 });
      }
    }
  };
  if (M.kind === 'kart') {
    (track.coins || []).forEach((f) => addRow(f, 'coin'));
    (track.gems || []).forEach((f) => addRow(f, 'gem'));
  }
  const scenery = [];
  const sc = makeScenery(track.scenery);
  for (let i = 0; i < T.N; i += 9) {
    for (const side of [-1, 1]) {
      const c = T.C[i];
      const d = track.roadW / 2 + (M.kind === 'kart' ? 34 : 22) + (i % 3) * 8;
      const x = c.x + c.nx * side * d; const y = c.y + c.ny * side * d;
      if (x < 4 || y < 4 || x > TS - 4 || y > TS - 4) continue;
      // que no caiga encima de otro trozo de pista
      let ok = true;
      for (let j = 0; j < T.N && ok; j += 3) {
        if (Math.hypot(T.C[j].x - x, T.C[j].y - y) < track.roadW / 2 + 16) ok = false;
      }
      if (ok) scenery.push({ x, y });
    }
  }

  R = {
    M, track, diff, T, laps, body, canvas: cv, hud, count, racers, player, items, scenery,
    sprites: { scenery: sc, coin: coinSprite(), gem: gemSprite() },
    keys: { left: false, right: false }, touch: 0,
    state: 'count', t: 0, raceT: 0, countT: 3.4, lastCount: 4,
    coins: 0, turbos: M.kind === 'kart' ? 1 : 0, energy: 100,
    audio: new RaceAudio(M.kind), last: performance.now(), modeId,
    cam: { x: 0, y: 0, a: player.a },
  };
  R.audio.music(true);

  const hold = (btn, dir) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } R && (R.touch = dir); btn.classList.add('on'); });
    const up = () => { if (R && R.touch === dir) R.touch = 0; btn.classList.remove('on'); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  };
  hold(left, -1);
  hold(right, 1);
  turbo.addEventListener('pointerdown', (e) => { e.preventDefault(); useTurbo(); });
  R.turboBtn = turbo;

  resize();
  R.ro = new ResizeObserver(resize);
  R.ro.observe(body);
  R.raf = requestAnimationFrame(loop);
}

function resize() {
  if (!R) return;
  const r = R.body.getBoundingClientRect();
  if (!r.width) return;
  const landscape = r.width > r.height;
  let W; let H;
  if (landscape) { H = 200; W = Math.round((H * r.width) / r.height); } else { W = 220; H = Math.round((W * r.height) / r.width); }
  R.canvas.width = W;
  R.canvas.height = H;
  R.ctx = R.canvas.getContext('2d');
  R.ctx.imageSmoothingEnabled = false;
  R.img = R.ctx.createImageData(W, H);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.W = W;
  R.H = H;
  R.hor = Math.round(H * (landscape ? 0.36 : 0.32));
  R.focal = W * (landscape ? 0.62 : 1.0);
  // Cámara: nuestro coche abajo en el centro y con un tamaño cómodo.
  const spriteW = R.M.kind === 'kart' ? 22 : 26;
  R.camDist = (spriteW * R.focal) / ((landscape ? 0.17 : 0.3) * W);
  R.camH = ((H * (landscape ? 0.86 : 0.84) - R.hor) * R.camDist) / R.focal;
  R.backdrop = makeBackdrop(R.track, R.M.kind, Math.round(W * 2.5), R.hor + 1);
}

function useTurbo() {
  if (!R || R.state !== 'race' || R.player.done) return;
  const p = R.player;
  if (R.M.kind === 'kart') {
    if (R.turbos <= 0) return;
    R.turbos--;
  } else {
    if (p.lap < 1 || R.energy < 20) return;
    R.energy -= 15;
  }
  p.boostT = 1.3;
  R.audio.sfx('boost');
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
  update(dt);
  render();
  R.audio.tick();
  R.raf = requestAnimationFrame(loop);
}

function update(dt) {
  const { T, M, track, player } = R;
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
    if (R.countT <= 0.4) { R.state = 'race'; setTimeout(() => { if (R) R.count.textContent = ''; }, 700); }
    R.audio.engine(0.15 + Math.random() * 0.05, false);
    updateCamera(0);
    return;
  }
  if (R.state === 'race') R.raceT += dt;

  for (const r of R.racers) {
    if (r.done && !r.player) { r.v *= 0.98; }
    let steer = 0;
    let maxV = M.maxSpeed;
    if (r.player) {
      steer = (R.keys.left ? -1 : 0) + (R.keys.right ? 1 : 0) + R.touch;
      steer = Math.max(-1, Math.min(1, steer));
      if (r.done) steer = 0;
      // ayuda al volante para los peques
      const c = T.C[(r.idx + 4 + Math.round(r.v / 28)) % T.N];
      const want = wrapAngle(Math.atan2(c.y - r.y, c.x - r.x) - r.a);
      if (!steer && R.diff.assist) steer = Math.max(-1, Math.min(1, want * 1.6)) * R.diff.assist;
      maxV *= 1 + Math.min(10, R.coins) * 0.015;
    } else {
      const look = 4 + Math.round(r.v / 30);
      const c = T.C[(r.idx + look) % T.N];
      const tx = c.x + c.nx * r.lane * track.roadW;
      const ty = c.y + c.ny * r.lane * track.roadW;
      const want = wrapAngle(Math.atan2(ty - r.y, tx - r.x) - r.a);
      steer = Math.max(-1, Math.min(1, want * 2.2));
      maxV *= R.diff.ai * r.skill;
      // goma elástica para que la carrera sea emocionante
      const gap = progress(r) - progress(player);
      if (gap > 40) maxV *= R.diff.rubber;
      else if (gap < -60) maxV *= 1.1;
      if (Math.random() < 0.002) r.lane = (Math.random() - 0.5) * 0.5;
    }
    const ter = terrainAt(r.x, r.y);
    if (M.kind === 'kart' && ter === T_OFF) maxV *= M.offFactor;
    if (ter === T_BOOST && r.boostT < 0.6) { r.boostT = 1.0; if (r.player) R.audio.sfx('boost'); }
    if (r.player && ter === T_PIT && M.kind === 'hover') {
      if (R.energy < 100) { R.energy = Math.min(100, R.energy + 30 * dt); if (Math.random() < 0.3) R.audio.sfx('pit'); }
    }
    if (r.player && M.kind === 'hover' && R.energy <= 0) maxV *= 0.75;
    if (r.boostT > 0) { r.boostT -= dt; maxV *= 1.45; }
    if (r.player && r.done) maxV *= 0.5;

    const turnScale = Math.min(1, r.v / 80) * (1 - Math.min(0.35, r.v / M.maxSpeed * 0.25));
    r.a = wrapAngle(r.a + steer * M.turn * turnScale * dt);
    r.steer = steer;
    if (r.v < maxV) r.v = Math.min(maxV, r.v + M.accel * dt);
    else r.v = Math.max(maxV, r.v - M.accel * 1.5 * dt);

    const nx = r.x + Math.cos(r.a) * r.v * dt;
    const ny = r.y + Math.sin(r.a) * r.v * dt;
    const nt = terrainAt(nx, ny);
    const blocked = nt === -1 || (M.kind === 'hover' && nt === T_OFF);
    if (blocked) {
      // rebote contra la barrera: vuelve hacia el centro de la pista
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
    } else {
      r.x = nx;
      r.y = ny;
    }
    r.bumpT -= dt;

    const prev = r.idx;
    r.idx = nearestIdx(T, r);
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
      const dx = b.x - a.x; const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 14) {
        const push = (14 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
        a.v *= 0.97; b.v *= 0.97;
        if ((a.player || b.player) && player.bumpT <= 0) { R.audio.sfx('bump'); player.bumpT = 0.4; }
      }
    }
  }
  // objetos
  for (const it of R.items) {
    if (it.taken > 0) { it.taken -= dt; continue; }
    if (Math.hypot(it.x - player.x, it.y - player.y) < 14) {
      if (it.type === 'coin') {
        if (R.coins < 10) R.coins++;
        R.audio.sfx('coin');
        it.taken = 8;
      } else {
        if (R.turbos < 3) R.turbos++;
        R.audio.sfx('gem');
        it.taken = 6;
      }
    }
  }
  R.shake = Math.max(0, (R.shake || 0) - dt);
  R.audio.engine(Math.min(1.3, player.v / M.maxSpeed), player.boostT > 0);
  updateCamera(dt);
  updateHud();
}

function updateCamera(dt) {
  const p = R.player;
  const k = dt ? Math.min(1, dt * 8) : 1;
  R.cam.a = wrapAngle(R.cam.a + wrapAngle(p.a - R.cam.a) * k);
  const dist = R.camDist || R.M.camDist;
  R.cam.x = p.x - Math.cos(R.cam.a) * dist;
  R.cam.y = p.y - Math.sin(R.cam.a) * dist;
}

function flash(text) {
  R.count.textContent = text;
  R.count.classList.remove('pop');
  void R.count.offsetWidth;
  R.count.classList.add('pop', 'small');
  setTimeout(() => { if (R && R.count.textContent === text) { R.count.textContent = ''; R.count.classList.remove('small'); } }, 1500);
}

function place() {
  const sorted = [...R.racers].sort((a, b) => progress(b) - progress(a));
  return sorted.indexOf(R.player) + 1;
}

function updateHud() {
  const p = R.player;
  setHud(0, `Vuelta ${Math.min(R.laps, p.lap + 1)}/${R.laps}`);
  setHud(1, `${place()}º`);
  setHud(2, `${R.raceT.toFixed(1)} s`);
  const extra = R.M.kind === 'kart'
    ? `<span>🪙 ${R.coins}</span><span>🔥 ${R.turbos}</span>`
    : `<span class="rc-energy"><i style="width:${R.energy}%"></i></span><span>${p.lap >= 1 ? '🔥 Turbo listo' : '🔥 Desde la vuelta 2'}</span>`;
  if (R.hud._last !== extra) { R.hud.innerHTML = extra; R.hud._last = extra; }
  const can = R.M.kind === 'kart' ? R.turbos > 0 : p.lap >= 1 && R.energy >= 20;
  R.turboBtn.classList.toggle('off', !can);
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
  setTimeout(() => {
    if (!R || R.modeId !== modeId) return;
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

// ---------------------------------------------------------------- dibujo
function render() {
  const { W, H, hor, focal, buf, T } = R;
  const camH = R.camH || R.M.camH;
  const ca = Math.cos(R.cam.a);
  const sa = Math.sin(R.cam.a);
  const rx = -sa;
  const ry = ca;
  const tex = T.tex;
  const off = T.offColor;
  const cx = R.cam.x;
  const cy = R.cam.y;
  // suelo (cada línea de la pantalla es una "rebanada" del mapa)
  for (let y = hor + 1; y < H; y++) {
    const z = (camH * focal) / (y - hor);
    const s = z / focal;
    let wx = cx + ca * z + rx * (-W / 2) * s;
    let wy = cy + sa * z + ry * (-W / 2) * s;
    const dx = rx * s;
    const dy = ry * s;
    let o = y * W;
    for (let x = 0; x < W; x++) {
      const tx = wx | 0;
      const ty = wy | 0;
      buf[o++] = (tx >>> 0) < TS && (ty >>> 0) < TS ? tex[ty * TS + tx] : off;
      wx += dx;
      wy += dy;
    }
  }
  const g = R.ctx;
  g.putImageData(R.img, 0, 0);
  // cielo y fondo
  const bw = R.backdrop.width;
  let bx = -((R.cam.a / (Math.PI * 2)) * bw * 1.5) % bw;
  if (bx > 0) bx -= bw;
  g.drawImage(R.backdrop, Math.round(bx), 0);
  g.drawImage(R.backdrop, Math.round(bx) + bw, 0);
  // niebla suave cerca del horizonte
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, hor + 1, W, 3);

  // objetos y coches ordenados de lejos a cerca
  const list = [];
  const project = (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const z = dx * ca + dy * sa;
    if (z < (R.camDist || 40) * 0.55 || z > 900) return null;
    const lat = dx * rx + dy * ry;
    return { z, sx: W / 2 + (lat * focal) / z, sy: hor + (camH * focal) / z, k: focal / z };
  };
  for (const s of R.scenery) {
    const p = project(s.x, s.y);
    if (p) list.push({ ...p, img: R.sprites.scenery, w: 24, h: 32 });
  }
  for (const it of R.items) {
    if (it.taken > 0) continue;
    const p = project(it.x, it.y);
    if (!p) continue;
    if (it.type === 'coin') {
      const spin = Math.abs(Math.cos(R.t * 5 + it.x));
      list.push({ ...p, img: R.sprites.coin, w: 8 * Math.max(0.2, spin), h: 8, lift: 4 });
    } else {
      list.push({ ...p, img: R.sprites.gem, w: 12, h: 12, lift: 5 + Math.sin(R.t * 4 + it.y) * 2 });
    }
  }
  for (const r of R.racers) {
    const p = project(r.x, r.y);
    if (!p) continue;
    const kart = R.M.kind === 'kart';
    list.push({
      ...p, img: r.sprite, w: kart ? 22 : 26, h: kart ? 16.5 : 13, car: r,
      lift: kart ? 0 : 3 + Math.sin(R.t * 6 + r.x) * 0.8,
    });
  }
  list.sort((a, b) => b.z - a.z);
  for (const s of list) {
    const w = s.w * s.k;
    const h = s.h * s.k;
    if (w < 1 || s.sx + w < 0 || s.sx - w > W) continue;
    let x = s.sx - w / 2;
    let y = s.sy - h - (s.lift || 0) * s.k;
    if (s.car) {
      const r = s.car;
      if (r.player && R.shake) { x += (Math.random() - 0.5) * 3; y += (Math.random() - 0.5) * 2; }
      if (R.M.kind === 'kart' && r.player && terrainAt(r.x, r.y) === T_OFF && r.v > 30) y += Math.random() < 0.5 ? -1 : 0;
      // sombra
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x + w * 0.1, s.sy - h * 0.12, w * 0.8, h * 0.15);
      g.save();
      g.translate(x + w / 2, y + h);
      g.rotate((r.steer || 0) * 0.08);
      g.drawImage(s.img, -w / 2, -h, w, h);
      // llamas del turbo / motores
      if (r.boostT > 0 || R.M.kind === 'hover') {
        const fl = r.boostT > 0 ? 1 : 0.45;
        g.fillStyle = r.boostT > 0 ? (R.t * 20 % 2 < 1 ? '#ffd600' : '#ff6d00') : (R.M.kind === 'hover' ? '#18ffff' : '#ff6d00');
        const fw = w * 0.16;
        const fh = h * 0.35 * fl * (0.8 + Math.random() * 0.4);
        g.fillRect(-w * 0.27, -h * 0.08, fw, fh);
        g.fillRect(w * 0.27 - fw, -h * 0.08, fw, fh);
      }
      g.restore();
    } else {
      g.drawImage(s.img, x, y, w, h);
    }
  }
  // líneas de velocidad con el turbo
  if (R.player.boostT > 0) {
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 10; i++) {
      const yy = hor + Math.random() * (H - hor);
      const side = Math.random() < 0.5 ? 0 : W - 1;
      g.fillRect(side === 0 ? 0 : W - 30, yy, 30 * Math.random(), 1);
    }
  }
}

// Motos: carrera de recreativa con carretera por tramos (curvas, cuestas y túneles), moto que se
// inclina de verdad, rivales a los que adelantar, nitro con caballito, rebufo, saltos en lo alto de
// las cuestas, "¡por los pelos!", monedas y copas. Se dibuja en 3D (moto-gl.js) y, si el aparato
// no puede, con el dibujo antiguo. Todo es original.
import { $, el, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';
import { RaceAudio, LAP_OPTIONS, cupBoard } from './racer.js';
import { bikeModel, leanSet } from './race3d.js';
import { createMotoScene, resizeMotoScene, renderMotoScene, disposeMotoScene } from './moto-gl.js';
import { PSCALE } from './race-gl.js';

// ---------------------------------------------------------------- constantes
const SEG = 200; // largo de cada tramo
const RUMBLE = 3; // tramos por franja de color
const ROAD_W = 2000; // media anchura de la carretera
const LANES = 3;
const FOV = 100;
const CAM_H = 1000;
const DRAW = 180; // tramos que se dibujan
const DEPTH = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
const PLAYER_Z = CAM_H * DEPTH;
const MAX_SPEED = SEG * 60; // 12000
const ACCEL = MAX_SPEED / 4.5;
const OFF_DECEL = -MAX_SPEED / 2;
const OFF_LIMIT = MAX_SPEED / 4;
const CENTRIFUGAL = 0.3;
const RIVALS = 7;
const TUNNEL_H = 3600;
const BIKE_W = 880; // ancho del dibujo de la moto en unidades del mundo
const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
const GRAV = 3200; // si la carretera baja más deprisa que esto en lo alto de una cuesta, la moto despega
const GRAV_AIR = 8000; // gravedad en el aire (saltos cortos y divertidos)
const CONST = { SEG, ROAD_W, PLAYER_Z, MAX_SPEED, TUNNEL_H };

const DIFFS = [
  { id: 'facil', name: 'Fácil', emoji: '🐢', ai: 0.62, assist: 0.85, crash: false },
  { id: 'normal', name: 'Normal', emoji: '🐇', ai: 0.78, assist: 0.35, crash: true },
  { id: 'dificil', name: 'Difícil', emoji: '🐆', ai: 0.9, assist: 0, crash: true },
  { id: 'experto', name: 'Experto', emoji: '🔥', ai: 0.98, assist: 0, crash: true },
];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#00bcd4', '#f06292', '#ffffff'];
const COLOR_NAMES = ['Roja', 'Azul', 'Verde', 'Amarilla', 'Morada', 'Naranja'];
const RIDERS = [['Leo', '🦁'], ['Nina', '🌸'], ['Max', '⚡'], ['Sara', '🌟'], ['Tom', '🐯'], ['Ana', '🦋'], ['Iker', '🐺'], ['Vega', '🌙'], ['Hugo', '🐻'], ['Lía', '🐱']];

// ---------------------------------------------------------------- circuitos
// Cada orden: [tipo, entrada, mantener, salida, curva, cuesta]
const L = { S: 25, M: 50, LG: 100 };
const TRACKS = [
  {
    id: 'costa', name: 'Costa al atardecer', emoji: '🌅',
    sky: ['#ff7043', '#ffcc80'], far: '#7e57c2', near: '#5e35b1', sun: '#ffeb3b',
    grass: ['#f2d28b', '#e8c77c'], road: ['#6b6b74', '#646470'], rumble: ['#ffffff', '#e53935'], lane: '#ffffff', fog: '#ffcc80',
    scenery: ['palm', 'palm', 'palm', 'bush', 'bush', 'billboard'],
    plan: [['s', L.S], ['c', L.M, L.M, L.M, 2, 0], ['h', L.M, 20], ['c', L.M, L.M, L.M, -4, 20], ['s', L.M], ['c', L.LG, L.M, L.M, 3, -30],
      ['h', L.M, 30], ['c', L.M, L.S, L.M, -2, 0], ['s', L.M], ['c', L.M, L.M, L.M, 5, -20]],
  },
  {
    id: 'bosque', name: 'Bosque', emoji: '🌲',
    sky: ['#4fc3f7', '#e1f5fe'], far: '#81c784', near: '#388e3c', sun: '#fff59d',
    grass: ['#5cb85c', '#4cae4c'], road: ['#707070', '#686868'], rumble: ['#ffffff', '#1e88e5'], lane: '#ffffff', fog: '#c8e6c9',
    scenery: ['tree', 'tree', 'tree', 'sign', 'bush'],
    plan: [['s', L.S], ['c', L.M, L.M, L.M, -3, 30], ['c', L.M, L.M, L.M, 4, -20], ['h', L.S, 40], ['c', L.M, L.S, L.M, -5, -40],
      ['s', L.S], ['c', L.M, L.M, L.M, 5, 20], ['c', L.M, L.M, L.M, -5, 0], ['h', L.M, -20], ['c', L.LG, L.M, L.M, 3, 20], ['s', L.M]],
  },
  {
    id: 'ciudad', name: 'Ciudad de noche', emoji: '🌃', tunnel: [0.36, 0.5],
    sky: ['#0d0221', '#3b1e6e'], far: '#1a1040', near: '#2a1a5e', sun: '#fff9c4', night: true,
    grass: ['#26263a', '#21212f'], road: ['#3a3a48', '#353542'], rumble: ['#ff4081', '#ffffff'], lane: '#ffeb3b', fog: '#2a1a5e',
    wall: '#3d3466', scenery: ['building', 'lamp', 'building', 'lamp', 'building', 'neon'],
    plan: [['s', L.M], ['c', L.S, L.M, L.S, 6, 0], ['s', L.S], ['c', L.S, L.M, L.S, -6, 0], ['h', L.M, 30], ['c', L.M, L.M, L.M, 4, -30],
      ['s', L.S], ['c', L.S, L.S, L.S, -6, 0], ['c', L.S, L.S, L.S, 6, 0], ['c', L.M, L.LG, L.M, -3, 20], ['s', L.M]],
  },
  {
    id: 'desierto', name: 'Cañón del desierto', emoji: '🌵', tunnel: [0.62, 0.7],
    sky: ['#29b6f6', '#fff3e0'], far: '#d84315', near: '#bf360c', sun: '#fffde7',
    grass: ['#e0a060', '#d69654'], road: ['#7a6a5a', '#736352'], rumble: ['#ffffff', '#ff6f00'], lane: '#ffffff', fog: '#ffe0b2',
    wall: '#a0522d', scenery: ['cactus', 'rock', 'cactus', 'sign', 'rock'],
    plan: [['s', L.S], ['h', L.M, 60], ['c', L.M, L.M, L.M, 5, -60], ['c', L.M, L.S, L.M, -6, 30], ['h', L.S, -30], ['c', L.LG, L.M, L.LG, 4, 40],
      ['c', L.M, L.M, L.M, -4, -40], ['s', L.S], ['c', L.S, L.M, L.S, 6, 20], ['c', L.S, L.M, L.S, -6, -20], ['s', L.M]],
  },
  {
    id: 'selva', name: 'Selva', emoji: '🌴',
    sky: ['#26a69a', '#e0f2f1'], far: '#2e7d32', near: '#1b5e20', sun: '#fff59d',
    grass: ['#388e3c', '#2e7d32'], road: ['#795548', '#6d4c41'], rumble: ['#ffeb3b', '#43a047'], lane: '#fff59d', fog: '#a5d6a7',
    scenery: ['palm', 'bush', 'tree', 'palm', 'bush', 'sign'],
    plan: [['s', L.S], ['c', L.S, L.M, L.S, 5, 10], ['c', L.S, L.M, L.S, -5, -10], ['c', L.S, L.M, L.S, 5, 20], ['c', L.S, L.M, L.S, -5, -20],
      ['h', L.S, 30], ['c', L.M, L.S, L.M, 6, -30], ['s', L.S], ['c', L.M, L.M, L.M, -6, 10], ['c', L.S, L.S, L.S, 4, -10], ['s', L.M]],
  },
  {
    id: 'montana', name: 'Puerto de montaña', emoji: '⛰️', tunnel: [0.5, 0.62],
    sky: ['#5c6bc0', '#e8eaf6'], far: '#eceff1', near: '#78909c', sun: '#ffffff',
    grass: ['#689f38', '#558b2f'], road: ['#616161', '#5a5a5a'], rumble: ['#ffffff', '#e53935'], lane: '#ffffff', fog: '#cfd8dc',
    wall: '#78909c', scenery: ['tree', 'rock', 'tree', 'sign', 'rock', 'tree'],
    plan: [['s', L.S], ['h', L.M, 60], ['c', L.M, L.M, L.M, -5, 40], ['c', L.M, L.M, L.M, 5, 40], ['c', L.S, L.S, L.S, -6, -20],
      ['h', L.M, -80], ['c', L.LG, L.M, L.M, 4, 30], ['c', L.M, L.S, L.M, -6, -40], ['h', L.S, 40], ['c', L.M, L.M, L.M, 6, -30], ['s', L.M]],
  },
];
const CUPS = [{ id: 'sol', name: 'Copa Sol', emoji: '🌞', tracks: [0, 1, 2] }, { id: 'cumbre', name: 'Copa Cumbre', emoji: '🏔️', tracks: [3, 4, 5] }];

// ---------------------------------------------------------------- construcción de la carretera
const easeIn = (a, b, p) => a + (b - a) * p ** 2;
const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function buildRoad(track) {
  const segs = [];
  const lastY = () => (segs.length ? segs[segs.length - 1].p2.y : 0);
  const add = (curve, y) => {
    const n = segs.length;
    segs.push({
      index: n, curve, sprites: [], cars: [], coins: [],
      p1: { y: lastY(), z: n * SEG, cam: {}, scr: {} },
      p2: { y, z: (n + 1) * SEG, cam: {}, scr: {} },
      dark: Math.floor(n / RUMBLE) % 2 === 1,
    });
  };
  const addRoad = (enter, hold, leave, curve, hill) => {
    const y0 = lastY();
    const y1 = y0 + hill * SEG;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) add(easeIn(0, curve, n / enter), easeInOut(y0, y1, n / total));
    for (let n = 0; n < hold; n++) add(curve, easeInOut(y0, y1, (enter + n) / total));
    for (let n = 0; n < leave; n++) add(easeInOut(curve, 0, n / leave), easeInOut(y0, y1, (enter + hold + n) / total));
  };
  addRoad(L.S, L.S, L.S, 0, 0);
  for (const [k, a, b, c, d, e] of track.plan) {
    if (k === 's') addRoad(a, a, a, 0, 0);
    else if (k === 'h') addRoad(a, a, a, 0, b);
    else addRoad(a, b, c, d, e);
  }
  addRoad(L.M, L.M, L.M, 0, -lastY() / SEG);
  addRoad(L.S, L.S, L.S, 0, 0);
  const N = segs.length;
  segs[2].start = true;
  segs[3].start = true;
  segs[3].arch = true;
  // túnel
  if (track.tunnel) {
    const a = Math.floor(track.tunnel[0] * N);
    const b = Math.floor(track.tunnel[1] * N);
    for (let i = a; i <= b; i++) segs[i].tunnel = true;
    segs[a].portal = true;
  }
  let seed = track.id.length * 7919;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // decorado junto a la carretera
  const kinds = track.scenery;
  for (let i = 10; i < N - 5; i++) {
    if (segs[i].tunnel) continue;
    if (i % 4 === 0) {
      const kind = kinds[Math.floor(rnd() * kinds.length)];
      const side = rnd() < 0.5 ? -1 : 1;
      segs[i].sprites.push({ kind, offset: side * (1.35 + rnd() * 1.6) });
    }
    if (Math.abs(segs[i].curve) > 3.5 && i % 6 === 0) {
      segs[i].sprites.push({ kind: segs[i].curve > 0 ? 'arrowR' : 'arrowL', offset: segs[i].curve > 0 ? -1.25 : 1.25 });
    }
  }
  // público en la salida
  for (let i = 5; i < 26; i += 3) for (const side of [-1, 1]) segs[i].sprites.push({ kind: 'crowd', offset: side * 1.5 });
  // monedas y flechas de turbo
  for (let i = 40; i < N - 20; i += 55) {
    if (segs[i].tunnel) continue;
    const lane = [-0.6, 0, 0.6][Math.floor(rnd() * 3)];
    for (let k = 0; k < 6; k++) segs[i + k * 2].coins.push({ offset: lane, taken: 0 });
  }
  for (let i = 70; i < N - 20; i += 110) {
    if (segs[i].tunnel || Math.abs(segs[i].curve) > 3) continue;
    segs[i].pad = [-0.55, 0.55][Math.floor(rnd() * 2)];
  }
  return segs;
}

// ---------------------------------------------------------------- dibujos pixelados
function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function scenerySprite(kind) {
  const c = cv(32, 40);
  const g = c.getContext('2d');
  const ret = (w) => ({ img: c, w });
  const circ = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  if (kind === 'palm') {
    g.fillStyle = '#8d6e63';
    for (let y = 12; y < 40; y += 4) g.fillRect(14 + Math.round((y - 12) / 9), y, 4, 3);
    g.fillStyle = '#2e7d32';
    for (const [x, y, rx, ry, a] of [[8, 12, 9, 3.5, -0.5], [24, 12, 9, 3.5, 0.5], [6, 17, 7, 3, -1], [26, 17, 7, 3, 1]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#43a047'; g.beginPath(); g.ellipse(16, 8, 3.5, 8, 0, 0, Math.PI * 2); g.fill();
    return ret(1300);
  }
  if (kind === 'tree') {
    g.fillStyle = '#5d4037'; g.fillRect(14, 28, 4, 12);
    for (const [y, w] of [[0, 8], [8, 12], [16, 15]]) {
      g.fillStyle = '#1b5e20'; g.beginPath(); g.moveTo(16, y); g.lineTo(16 + w, y + 14); g.lineTo(16 - w, y + 14); g.fill();
      g.fillStyle = '#2e7d32'; g.beginPath(); g.moveTo(16, y + 2); g.lineTo(16 - w * 0.6, y + 13); g.lineTo(16, y + 13); g.fill();
    }
    return ret(1400);
  }
  if (kind === 'bush') {
    circ(10, 32, 8, '#2e7d32'); circ(22, 32, 8, '#2e7d32'); circ(16, 26, 8, '#388e3c'); circ(14, 24, 3, '#66bb6a');
    return ret(900);
  }
  if (kind === 'cactus') {
    g.fillStyle = '#2e7d32';
    g.fillRect(13, 6, 7, 34); g.fillRect(5, 16, 5, 12); g.fillRect(5, 24, 9, 4); g.fillRect(23, 12, 5, 12); g.fillRect(19, 20, 9, 4);
    g.fillStyle = '#66bb6a'; g.fillRect(14, 8, 2, 30);
    circ(16, 6, 3, '#f48fb1');
    return ret(1000);
  }
  if (kind === 'rock') {
    g.fillStyle = '#8d6e63';
    g.beginPath(); g.moveTo(2, 40); g.lineTo(6, 24); g.lineTo(16, 16); g.lineTo(27, 22); g.lineTo(31, 40); g.fill();
    g.fillStyle = '#a1887f';
    g.beginPath(); g.moveTo(8, 26); g.lineTo(16, 19); g.lineTo(20, 26); g.fill();
    return ret(1300);
  }
  if (kind === 'building') {
    g.fillStyle = '#1c1340'; g.fillRect(2, 0, 28, 40);
    let s = 3;
    for (let y = 3; y < 38; y += 5) for (let x = 5; x < 28; x += 6) {
      s = (s * 16807) % 2147483647;
      g.fillStyle = s % 100 < 55 ? '#ffd54f' : '#2c2160';
      g.fillRect(x, y, 3, 3);
    }
    return ret(2600);
  }
  if (kind === 'lamp') {
    g.fillStyle = '#90a4ae'; g.fillRect(15, 4, 3, 36); g.fillRect(9, 4, 9, 2);
    g.fillStyle = '#fff59d'; g.fillRect(7, 6, 6, 3);
    g.fillStyle = 'rgba(255,245,157,0.25)'; g.beginPath(); g.moveTo(10, 9); g.lineTo(2, 40); g.lineTo(20, 40); g.fill();
    return ret(1000);
  }
  if (kind === 'neon') {
    g.fillStyle = '#212121'; g.fillRect(14, 22, 4, 18);
    g.fillStyle = '#ff4081'; g.fillRect(0, 2, 32, 20);
    g.fillStyle = '#18ffff'; g.fillRect(2, 4, 28, 16);
    g.fillStyle = '#ff4081'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('MOTO', 16, 15);
    return ret(1600);
  }
  if (kind === 'billboard') {
    g.fillStyle = '#5d4037'; g.fillRect(6, 22, 3, 18); g.fillRect(23, 22, 3, 18);
    g.fillStyle = '#ffffff'; g.fillRect(0, 2, 32, 20);
    g.fillStyle = '#e53935'; g.fillRect(1, 3, 30, 18);
    g.fillStyle = '#ffffff'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('¡A TOPE!', 16, 15);
    return ret(1700);
  }
  if (kind === 'sign') {
    g.fillStyle = '#9e9e9e'; g.fillRect(15, 18, 3, 22);
    g.fillStyle = '#fdd835'; g.beginPath(); g.moveTo(16, 2); g.lineTo(30, 18); g.lineTo(2, 18); g.fill();
    g.fillStyle = '#212121'; g.fillRect(15, 8, 3, 6); g.fillRect(15, 15, 3, 2);
    return ret(700);
  }
  if (kind === 'crowd') {
    g.fillStyle = '#8d6e63'; g.fillRect(0, 30, 32, 10);
    let s = 11;
    for (let row = 0; row < 3; row++) for (let x = 2; x < 32; x += 5) {
      s = (s * 16807) % 2147483647;
      const col = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#ffffff', '#8e24aa'][s % 6];
      g.fillStyle = col; g.fillRect(x - 1, 18 + row * 5, 4, 6);
      g.fillStyle = ['#ffe0cc', '#e8b38a', '#9c6942'][s % 3]; g.beginPath(); g.arc(x + 1, 16 + row * 5, 2, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#ffffff'; g.fillRect(4, 4, 10, 6); g.fillRect(19, 2, 10, 6);
    g.fillStyle = '#e53935'; g.fillRect(5, 5, 8, 4); g.fillStyle = '#1e88e5'; g.fillRect(20, 3, 8, 4);
    return ret(1500);
  }
  if (kind === 'arrowL' || kind === 'arrowR') {
    g.fillStyle = '#9e9e9e'; g.fillRect(8, 24, 3, 16); g.fillRect(21, 24, 3, 16);
    g.fillStyle = '#ffffff'; g.fillRect(0, 6, 32, 18);
    g.fillStyle = '#e53935';
    for (let k = 0; k < 3; k++) {
      const x = 4 + k * 9;
      g.beginPath();
      if (kind === 'arrowL') { g.moveTo(x + 6, 9); g.lineTo(x, 15); g.lineTo(x + 6, 21); g.lineTo(x + 9, 21); g.lineTo(x + 3, 15); g.lineTo(x + 9, 9); }
      else { g.moveTo(x, 9); g.lineTo(x + 6, 15); g.lineTo(x, 21); g.lineTo(x + 3, 21); g.lineTo(x + 9, 15); g.lineTo(x + 3, 9); }
      g.fill();
    }
    return ret(1000);
  }
  return ret(1000);
}
function coinSprite() {
  const c = cv(12, 12);
  const g = c.getContext('2d');
  g.fillStyle = '#e09400'; g.beginPath(); g.arc(6, 6, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(6, 6, 4.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e09400'; g.fillRect(5, 3, 2, 6);
  g.fillStyle = '#ffffff'; g.fillRect(3, 2, 2, 2);
  return c;
}

// Fondo en capas: cielo con nubes, montañas lejanas y cercanas.
function makeLayers(track, W, H) {
  let seed = track.id.length * 331;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sky = cv(W, H);
  const g = sky.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H * 0.6);
  grad.addColorStop(0, track.sky[0]);
  grad.addColorStop(1, track.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  if (track.night) {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) g.fillRect(rnd() * W, rnd() * H * 0.5, 1, 1);
    g.fillStyle = track.sun; g.beginPath(); g.arc(W * 0.78, H * 0.16, H * 0.06, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = 'rgba(255,255,200,0.3)'; g.beginPath(); g.arc(W * 0.7, H * 0.3, H * 0.17, 0, Math.PI * 2); g.fill();
    g.fillStyle = track.sun; g.beginPath(); g.arc(W * 0.7, H * 0.3, H * 0.1, 0, Math.PI * 2); g.fill();
  }
  const clouds = cv(W * 2, H);
  const k0 = clouds.getContext('2d');
  if (!track.night) {
    for (let i = 0; i < 8; i++) {
      const x = rnd() * W * 2; const y = H * (0.08 + rnd() * 0.3); const s = 0.6 + rnd();
      k0.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [dx, dy, r] of [[0, 0, 7], [8, -3, 8], [16, 0, 6], [7, 3, 7]]) { k0.beginPath(); k0.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); k0.fill(); }
    }
  }
  const layer = (color, base, amp, freq, city) => {
    const c = cv(W * 2, H);
    const k = c.getContext('2d');
    k.fillStyle = color;
    if (city) {
      for (let x = 0; x < W * 2; x += 6 + Math.floor(rnd() * 6)) {
        const bh = H * (0.08 + rnd() * 0.22);
        k.fillRect(x, H * base - bh, 7, bh + H);
        k.fillStyle = '#ffd54f';
        for (let y = H * base - bh + 2; y < H * base; y += 4) if (rnd() < 0.3) k.fillRect(x + 2, y, 1, 1);
        k.fillStyle = color;
      }
    } else {
      k.beginPath();
      k.moveTo(0, H);
      for (let x = 0; x <= W * 2; x += 2) {
        const t = (x / (W * 2)) * Math.PI * 2;
        k.lineTo(x, H * base - H * amp * (0.5 + 0.5 * Math.sin(t * freq) * Math.cos(t * (freq + 1) + 1)));
      }
      k.lineTo(W * 2, H);
      k.fill();
    }
    return c;
  };
  return {
    sky,
    clouds,
    far: layer(track.far, 0.5, 0.16, 2, false),
    near: layer(track.near, 0.55, track.night ? 0.12 : 0.1, 5, Boolean(track.night)),
  };
}

// ---------------------------------------------------------------- juego
let G = null;
const pick = { track: 0, diff: 0, color: 0, laps: 3 };

export function initMoto() {
  $('#go-moto').onclick = openPicker;
  window.__moto = () => G;
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
}

function key(e, down) {
  if (!G || !G.canvas.isConnected) return;
  if (e.key === 'ArrowLeft') G.keys.left = down;
  if (e.key === 'ArrowRight') G.keys.right = down;
  if (e.key === ' ' && down) useNitro();
}

function openPicker() {
  stop();
  showPicker({
    title: '🏍️ Motos',
    sections: [
      {
        title: '¡A correr!',
        kind: 'levels',
        items: [
          { label: '🏁 Carrera', sub: 'En el circuito elegido', stars: getStars('motos', TRACKS[pick.track].id), hue: 140, onClick: () => start() },
          ...CUPS.map((c, i) => ({ label: `🏆 ${c.name}`, sub: `3 carreras: ${c.tracks.map((k) => TRACKS[k].emoji).join(' ')}`, stars: getStars('motos', `copa-${c.id}`), hue: 40 + i * 160, onClick: () => start(newCup(i)) })),
        ],
      },
      { title: 'Elige circuito', kind: 'tiles', items: TRACKS.map((t, i) => ({ emoji: t.emoji, label: t.name, color: '#fff', active: i === pick.track, stars: getStars('motos', t.id), onClick: () => { pick.track = i; } })) },
      { title: 'Color de tu moto', kind: 'tiles', items: COLOR_NAMES.map((n, i) => ({ emoji: '🏍️', label: n, color: COLORS[i], active: i === pick.color, onClick: () => { pick.color = i; } })) },
      { title: 'Vueltas', kind: 'tiles', items: LAP_OPTIONS.map((n) => ({ emoji: n === 3 ? '3️⃣' : n === 5 ? '5️⃣' : '🔟', label: `${n} vueltas`, color: '#fff', active: n === pick.laps, onClick: () => { pick.laps = n; } })) },
      { title: 'Dificultad', kind: 'tiles', items: DIFFS.map((d, i) => ({ emoji: d.emoji, label: d.name, color: '#fff', active: i === pick.diff, onClick: () => { pick.diff = i; } })) },
    ],
  });
}

function makeRoster() {
  const myColor = COLORS[pick.color];
  const others = COLORS.filter((c) => c !== myColor);
  const names = [...RIDERS].sort(() => Math.random() - 0.5).slice(0, RIVALS);
  return [
    { key: 'me', name: 'Tú', emoji: '🏍️', color: myColor, me: true },
    ...names.map(([name, emoji], i) => ({ key: name, name, emoji, color: others[i % others.length], helmet: ['#ffffff', '#212121', '#ffd54f', '#90caf9'][i % 4] })),
  ];
}
function newCup(i) {
  return { cup: CUPS[i], race: 0, roster: makeRoster(), pts: {} };
}

function stop() {
  if (!G) return;
  cancelAnimationFrame(G.raf);
  G.audio?.stop();
  G.ro?.disconnect();
  if (G.gl) { disposeMotoScene(G.gl); G.gl.gl.canvas.remove(); }
  G = null;
}

function start(cup = null) {
  stop();
  const trackIdx = cup ? cup.cup.tracks[cup.race] : pick.track;
  const track = TRACKS[trackIdx];
  const diff = DIFFS[pick.diff];
  const laps = pick.laps;
  const segs = buildRoad(track);
  const length = segs.length * SEG;
  const body = openPlay({ hud: [`Vuelta 1/${laps}`, '—', '0.0 s'], onBack: openPicker });
  body.classList.add('rc');
  const canvas = el('canvas', { className: 'rc-canvas' });
  const hud = el('div', { className: 'rc-hud' });
  const count = el('div', { className: 'rc-count' });
  const hint = el('div', { className: 'rc-hint', textContent: '¡Toca 🔥 justo al salir para salir con nitro!' });
  const placeEl = el('div', { className: 'rc-place' });
  const left = el('button', { className: 'rc-btn rc-left', textContent: '◀' });
  const right = el('button', { className: 'rc-btn rc-right', textContent: '▶' });
  const nitro = el('button', { className: 'rc-btn rc-turbo', textContent: '🔥' });
  body.append(canvas, hud, placeEl, count, hint, left, right, nitro);

  const roster = cup ? cup.roster : makeRoster();
  const me = roster[0];
  const sprites = {};
  for (const k of ['palm', 'tree', 'bush', 'cactus', 'rock', 'building', 'lamp', 'neon', 'billboard', 'sign', 'arrowL', 'arrowR', 'crowd']) sprites[k] = scenerySprite(k);
  const rivals = [];
  for (let i = 0; i < RIVALS; i++) {
    const who = roster[i + 1];
    rivals.push({
      who,
      z: (i + 1) * SEG * 5,
      offset: [-0.5, 0.5, 0, -0.6, 0.6, -0.2, 0.3][i],
      speed: 0,
      skill: diff.ai * (0.92 + Math.random() * 0.14),
      lap: 0,
      model: bikeModel(who.color, who.helmet, who.color === '#ffffff' ? '#37474f' : who.color),
      set: null,
      seg: null,
      lean: 0,
      prevD: null,
    });
  }
  G = {
    track, trackIdx, diff, laps, segs, length, body, canvas, hud, count, hint, placeEl, rivals, sprites, cup, roster,
    player: { x: 0, speed: 0, lap: 0, pos: 0, steer: 0, crashT: 0, crashDir: 1, lean: 0, boostT: 0, draftT: 0, draft: 0, air: false, airH: 0, airV: 0, airTime: 0, yb: 0, yr: 0, boostStart: false },
    model: bikeModel(me.color, '#ffffff', me.color), set: null, missT: 0, missFx: false,
    coinImg: coinSprite(),
    keys: { left: false, right: false }, touch: 0,
    state: 'count', countT: 3.4, lastCount: 4, raceT: 0, t: 0,
    offsets: { far: 0, near: 0, clouds: 0 },
    nitros: 2, coins: 0, fx: [], shake: 0, lastPlace: 8, passT: 0,
    audio: new RaceAudio('moto', trackIdx), last: performance.now(), finishShown: false,
  };
  G.audio.music(true);
  for (const r of rivals) placeCar(r);

  const hold = (btn, dir) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } if (G) G.touch = dir; btn.classList.add('on'); });
    const up = () => { if (G && G.touch === dir) G.touch = 0; btn.classList.remove('on'); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  };
  hold(left, -1);
  hold(right, 1);
  nitro.addEventListener('pointerdown', (e) => { e.preventDefault(); useNitro(); });
  G.nitroBtn = nitro;
  try { G.gl = createMotoScene(G); } catch (err) { console.warn('3D no disponible', err); G.gl = null; }
  if (G.gl) { body.insertBefore(G.gl.gl.canvas, canvas); canvas.classList.add('rc-over'); }
  else ensureSets();
  if (cup) setTimeout(() => { if (G && G.state === 'count') flash(`🏆 ${cup.cup.name} · Carrera ${cup.race + 1} de 3`); }, 50);
  resize();
  G.ro = new ResizeObserver(resize);
  G.ro.observe(body);
  G.raf = requestAnimationFrame(loop);
}

function ensureSets() {
  G.set ||= leanSet(G.model, [64, 72]);
  for (const r of G.rivals) r.set ||= leanSet(r.model, [64, 72]);
}
function dropGL() {
  disposeMotoScene(G.gl);
  G.gl.gl.canvas.remove();
  G.gl = null;
  G.canvas.classList.remove('rc-over');
  ensureSets();
  resize();
}

function resize() {
  if (!G) return;
  const r = G.body.getBoundingClientRect();
  if (!r.width) return;
  const landscape = r.width > r.height;
  if (G.gl) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = Math.round(r.width * dpr);
    G.H = Math.round(r.height * dpr);
    G.canvas.width = G.W;
    G.canvas.height = G.H;
    G.ctx = G.canvas.getContext('2d');
    G.ui = landscape ? G.H / 250 : G.W / 320;
    G.landscape = landscape;
    G.camY = 0;
    resizeMotoScene(G.gl, Math.round(r.width), Math.round(r.height), landscape);
    PSCALE.value = (G.gl.gl.renderer.getPixelRatio() * r.height) / 2;
    return;
  }
  G.ui = 1;
  let W; let H;
  if (landscape) { H = 250; W = Math.round((H * r.width) / r.height); } else { W = 320; H = Math.round((W * r.height) / r.width); }
  G.canvas.width = W;
  G.canvas.height = H;
  G.ctx = G.canvas.getContext('2d');
  G.ctx.imageSmoothingEnabled = false;
  G.W = W;
  G.H = H;
  G.landscape = landscape;
  G.camY = landscape ? 0 : -H * 0.08;
  G.layers = makeLayers(G.track, W, Math.round(H * (landscape ? 0.62 : 0.45)));
  G.layerShift = Math.round(H / 2 + G.camY - H * 0.05 - G.layers.sky.height * 0.55);
}

const segAt = (z) => G.segs[Math.floor(z / SEG) % G.segs.length];

function placeCar(r) {
  const s = segAt(r.z);
  if (r.seg === s) return;
  if (r.seg) r.seg.cars.splice(r.seg.cars.indexOf(r), 1);
  s.cars.push(r);
  r.seg = s;
}

function useNitro() {
  if (!G) return;
  if (G.state === 'count') { if (G.countT < 1.15 && G.countT > 0.35) G.startBoost = true; return; }
  if (G.state !== 'race' || G.player.crashT > 0) return;
  if (G.nitros <= 0) { flash('¡Coge 10 monedas para otro nitro!'); return; }
  G.nitros--;
  G.player.boostT = 1.8;
  G.player.boostStart = true;
  G.audio.sfx('boost');
}

function loop(now) {
  if (!G || !G.canvas.isConnected) { stop(); return; }
  const dt = Math.min(0.05, (now - G.last) / 1000);
  G.last = now;
  G.t += dt;
  G.dt = dt;
  update(dt);
  render();
  G.audio.tick();
  G.raf = requestAnimationFrame(loop);
}

function addFx(p) {
  if (G.fx.length > 160) return;
  p.t = 0;
  G.fx.push(p);
}

function update(dt) {
  const P = G.player;
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i];
    f.t += dt;
    if (f.t > f.life) { G.fx.splice(i, 1); continue; }
    f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g ?? 200) * dt;
  }
  if (G.state === 'count') {
    G.countT -= dt;
    const n = Math.ceil(G.countT - 0.4);
    if (n !== G.lastCount && n >= 0) {
      G.lastCount = n;
      G.count.textContent = n > 0 ? n : '¡YA!';
      G.audio.sfx(n > 0 ? 'beep' : 'go');
      G.count.classList.remove('pop');
      void G.count.offsetWidth;
      G.count.classList.add('pop');
    }
    if (G.countT <= 0.4) {
      G.state = 'race';
      G.hint.remove();
      setTimeout(() => { if (G && G.count.textContent === '¡YA!') G.count.textContent = ''; }, 700);
      if (G.startBoost) { P.boostT = 1.5; P.boostStart = true; P.speed = MAX_SPEED * 0.3; G.audio.sfx('boost'); flash('¡Salida con nitro!'); }
    }
    G.audio.engine(0.12 + Math.random() * 0.05, false);
    updateHud();
    return;
  }
  G.raceT += dt;
  const seg = segAt(P.pos + PLAYER_Z);
  const speedPct = P.speed / MAX_SPEED;
  const meZ = (P.pos + PLAYER_Z) % G.length;

  // rivales
  for (const r of G.rivals) {
    const target = MAX_SPEED * r.skill;
    r.speed += (target - r.speed) * Math.min(1, dt * 0.8);
    const gap = (r.lap * G.length + r.z) - (P.lap * G.length + P.pos);
    let v = r.speed;
    if (gap > G.length * 0.35) v *= 0.85;
    if (gap < -G.length * 0.35) v *= 1.15;
    // si vamos justo delante, intenta adelantarnos por un lado
    const d = r.z - meZ;
    // ¡por los pelos!: adelantar muy cerca y deprisa da monedas
    let dw = d;
    if (dw < -G.length / 2) dw += G.length;
    if (dw > G.length / 2) dw -= G.length;
    if (r.prevD !== null && r.prevD > 0 && dw <= 0 && dw > -SEG * 3 && P.crashT <= 0 && speedPct > 0.7) {
      const gap = Math.abs(r.offset - P.x);
      if (gap >= 0.2 && gap < 0.45) {
        addCoin(); addCoin();
        G.missT = 1.1;
        G.missFx = true;
        flash('😮 ¡Por los pelos! +2 🪙');
      }
    }
    r.prevD = dw;
    if (d < 0 && d > -SEG * 6 && Math.abs(r.offset - P.x) < 0.3) r.offset = clamp(r.offset + (r.offset > P.x ? 1 : -1) * dt * 0.8, -0.8, 0.8);
    r.z += v * dt;
    if (r.z >= G.length) { r.z -= G.length; r.lap++; }
    if (Math.random() < 0.004) r.offset = clamp(r.offset + (Math.random() - 0.5) * 0.8, -0.75, 0.75);
    const rs = segAt(r.z);
    r.lean += (clamp(rs.curve * 0.11, -0.55, 0.55) - r.lean) * Math.min(1, dt * 4);
    placeCar(r);
  }

  if (P.crashT > 0) {
    P.crashT -= dt;
    P.speed = Math.max(0, P.speed - MAX_SPEED * 2 * dt);
    if (Math.random() < 0.6) addFx({ x: G.W / 2 + P.crashDir * (1.3 - P.crashT) * 60, y: G.H - 10, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 80, life: 0.5, col: Math.random() < 0.5 ? '#ffd600' : '#ff6d00', sz: 2 });
    if (P.crashT <= 0) { P.x = clamp(P.x, -0.5, 0.5); }
  } else {
    let steer = clamp((G.keys.left ? -1 : 0) + (G.keys.right ? 1 : 0) + G.touch, -1, 1);
    if (G.state === 'done') steer = 0;
    if (!steer && G.diff.assist) {
      const ahead = segAt(P.pos + PLAYER_Z + SEG * 8);
      const want = ahead.curve * 0.12 - P.x * 0.9;
      steer = clamp(want, -1, 1) * G.diff.assist;
    }
    P.steer = steer;
    const dx = dt * 2 * speedPct;
    P.x += steer * dx * (P.air ? 0.5 : 1);
    P.x -= dx * speedPct * seg.curve * CENTRIFUGAL;
    if (Math.abs(seg.curve) > 4 && speedPct > 0.8 && steer * seg.curve > 0 && Math.random() < 0.05) G.audio.sfx('skid');
    // rebufo: justo detrás de un rival
    let behind = false;
    for (const r of G.rivals) {
      const d = r.z - meZ;
      const dd = d < -G.length / 2 ? d + G.length : d;
      if (dd > SEG * 1.5 && dd < SEG * 7 && Math.abs(r.offset - P.x) < 0.28) behind = true;
    }
    P.draftT = behind ? P.draftT + dt : Math.max(0, P.draftT - dt * 2);
    const draft = P.draftT > 0.7;
    if (draft && !P.draft) flash('¡Rebufo!');
    P.draft = draft;
    let maxV = G.state === 'done' ? MAX_SPEED * 0.4 : MAX_SPEED;
    if (P.boostT > 0) { P.boostT -= dt; maxV *= 1.3; }
    if (draft) maxV *= 1.1;
    const acc = P.boostT > 0 ? ACCEL * 2.2 : ACCEL;
    if (P.speed < maxV) P.speed = Math.min(maxV, P.speed + acc * dt);
    else P.speed = Math.max(maxV, P.speed - ACCEL * dt);
    if ((P.x < -1 || P.x > 1) && P.speed > OFF_LIMIT && P.boostT <= 0 && !P.air) P.speed = Math.max(OFF_LIMIT, P.speed + OFF_DECEL * dt);
    P.x = clamp(P.x, -2.5, 2.5);
    // en el túnel las paredes empujan hacia dentro
    if (seg.tunnel && Math.abs(P.x) > 1.15) {
      P.x = Math.sign(P.x) * 1.15;
      P.speed *= 0.97;
      if (Math.random() < 0.5) addFx({ x: G.W / 2 + Math.sign(P.x) * 20, y: G.H - 30, vx: -Math.sign(P.x) * 60, vy: -40, life: 0.4, col: '#ffd600', sz: 2 });
    }
    // chocar con lo que hay fuera de la carretera
    if ((P.x < -1 || P.x > 1) && P.airH < 250) {
      for (const s of seg.sprites) {
        const sw = G.sprites[s.kind].w / ROAD_W;
        if (Math.abs(P.x - s.offset) < sw * 0.45 + 0.08) crash(s.offset > P.x ? -1 : 1);
      }
      if (P.speed > 1000 && Math.random() < 0.7) addFx({ x: G.W / 2 + (Math.random() - 0.5) * 20, y: G.H - 8, vx: (Math.random() - 0.5) * 80, vy: -50 - Math.random() * 40, life: 0.5, col: G.track.grass[1], sz: 3 });
    }
    // chocar con otras motos
    for (const r of seg.cars) {
      if (Math.abs(P.x - r.offset) < 0.22 && P.speed > r.speed && Math.abs(r.z - meZ) < SEG * 1.2) {
        P.speed = r.speed * 0.75;
        P.x += P.x > r.offset ? 0.15 : -0.15;
        G.audio.sfx('bump');
        G.shake = 0.25;
      }
    }
    // monedas
    for (const c of seg.coins) {
      if (c.taken > 0) continue;
      if (Math.abs(P.x - c.offset) < 0.28) {
        c.taken = 1;
        addCoin();
      }
    }
    // flechas de turbo
    if (seg.pad != null && Math.abs(P.x - seg.pad) < 0.32 && P.boostT < 0.8) {
      P.boostT = 1.0;
      G.audio.sfx('boost');
    }
  }
  const before = P.pos;
  P.pos += P.speed * dt;
  if (P.pos >= G.length) {
    P.pos -= G.length;
    P.lap++;
    for (const s of G.segs) for (const c of s.coins) c.taken = 0;
    if (P.lap >= G.laps && G.state !== 'done') finish();
    else if (G.state !== 'done') {
      G.audio.sfx('lap');
      flash(P.lap === G.laps - 1 ? '¡Última vuelta!' : `Vuelta ${P.lap + 1}`);
    }
  }
  if (before < 0) P.pos = 0;
  jumpPhysics(dt);
  G.missT = Math.max(0, G.missT - dt);

  // fondo: se desplaza con las curvas
  G.offsets.far = (G.offsets.far + 0.002 * seg.curve * speedPct) % 1;
  G.offsets.near = (G.offsets.near + 0.004 * seg.curve * speedPct) % 1;
  G.offsets.clouds = (G.offsets.clouds + 0.001 * seg.curve * speedPct + dt * 0.004) % 1;
  P.lean += ((P.steer || 0) * 0.42 + seg.curve * speedPct * 0.05 - P.lean) * Math.min(1, dt * 8);
  G.shake = Math.max(0, G.shake - dt);
  // adelantamientos
  const pl = place();
  if (pl < G.lastPlace && G.state === 'race' && G.raceT > 3) { G.passT = 1.2; G.audio.sfx('coin'); }
  G.lastPlace = pl;
  G.passT = Math.max(0, G.passT - dt);
  G.audio.engine(speedPct, P.boostT > 0);
  updateHud();
}

function addCoin() {
  G.coins++;
  G.audio.sfx('coin');
  if (G.coins % 10 === 0) { G.nitros++; flash('¡+1 nitro! 🔥'); G.audio.sfx('got'); }
}

// Saltos: si la carretera baja más deprisa de lo que cae la moto (en lo alto de una cuesta), ¡volamos!
function jumpPhysics(dt) {
  const P = G.player;
  if (!dt) return;
  const z = (P.pos + PLAYER_Z) % G.length;
  const s = segAt(z);
  const f = (z % SEG) / SEG;
  const yr = s.p1.y + (s.p2.y - s.p1.y) * f;
  const vr = (yr - P.yr) / dt;
  if (P.air) {
    P.airV -= (GRAV_AIR + Math.max(0, P.yb - yr - 300) * 30) * dt;
    P.yb += P.airV * dt;
    P.airTime += dt;
    if (P.yb <= yr || P.airTime > 1.4) {
      P.air = false;
      P.yb = yr;
      P.airV = vr;
      if (P.airTime > 0.35) {
        G.audio.sfx('land');
        P.boostT = Math.max(P.boostT, 0.5);
        G.shake = 0.15;
        flash('🏍️ ¡Salto!');
      }
    }
  } else {
    const ballistic = P.yb + P.airV * dt - 0.5 * GRAV * dt * dt;
    if (ballistic > yr + 3 && P.speed > MAX_SPEED * 0.75 && P.crashT <= 0 && G.state === 'race' && Math.abs(vr - P.airV) < 6000) {
      P.air = true;
      P.airTime = 0;
      P.yb = ballistic;
      P.airV += 900; // un saltito hacia arriba
    } else {
      P.yb = yr;
      P.airV = Math.abs(vr) < 20000 ? vr : 0;
    }
  }
  P.yr = yr;
  P.airH = Math.max(0, P.yb - yr);
}

function crash(dir) {
  const P = G.player;
  if (!G.diff.crash) {
    P.speed *= 0.4;
    P.x += dir * 0.4;
    G.audio.sfx('bump');
    return;
  }
  P.crashT = 1.3;
  P.crashDir = dir;
  P.boostT = 0;
  G.shake = 0.5;
  G.audio.sfx('crash');
  flash('¡Uy! ¡Te has caído!');
}

function flash(text) {
  if (!G) return;
  G.count.textContent = text;
  G.count.classList.remove('pop');
  void G.count.offsetWidth;
  G.count.classList.add('pop', 'small');
  setTimeout(() => { if (G && G.count.textContent === text) { G.count.textContent = ''; G.count.classList.remove('small'); } }, 1500);
}

function progressOf(r) { return r.lap * G.length + r.z; }
function place() {
  const P = G.player;
  const me = P.lap * G.length + P.pos + PLAYER_Z;
  return 1 + G.rivals.filter((r) => progressOf(r) > me).length;
}

function updateHud() {
  const P = G.player;
  setHud(0, `Vuelta ${Math.min(G.laps, P.lap + 1)}/${G.laps}`);
  const pos = place();
  setHud(1, `${pos}º`);
  setHud(2, `${G.raceT.toFixed(1)} s`);
  const html = `<span>${Math.round((P.speed / MAX_SPEED) * 240)} km/h</span><span>🪙 ${G.coins}</span>`;
  if (G.hud._last !== html) { G.hud.innerHTML = html; G.hud._last = html; }
  const pl = `${pos}º`;
  if (G.placeEl._last !== pl) { G.placeEl.textContent = pl; G.placeEl._last = pl; G.placeEl.className = `rc-place p${pos}`; }
  const nt = `🔥${G.nitros}`;
  if (G.nitroBtn.textContent !== nt) G.nitroBtn.textContent = nt;
  G.nitroBtn.classList.toggle('off', G.nitros <= 0 && G.state === 'race');
}

function finish() {
  const pos = place();
  G.state = 'done';
  G.audio.music(false);
  G.audio.sfx('win');
  const stars = pos === 1 ? 3 : pos <= 3 ? 2 : 1;
  setStars('motos', G.track.id, stars);
  flash(pos === 1 ? '¡Has ganado!' : `¡${pos}º puesto!`);
  const time = G.raceT.toFixed(1);
  const laps = G.laps;
  const cup = G.cup;
  const me = G.player.lap * G.length + G.player.pos + PLAYER_Z + 1;
  const order = [{ who: G.roster[0], p: me }, ...G.rivals.map((r) => ({ who: r.who, p: progressOf(r) }))].sort((a, b) => b.p - a.p);
  setTimeout(() => {
    if (!G) return;
    if (cup) { showCup(cup, order); return; }
    showWin({
      title: pos === 1 ? '🏆 ¡Campeón!' : pos <= 3 ? `🥈 ¡${pos}º puesto!` : `¡${pos}º puesto!`,
      stars,
      text: `Has quedado ${pos}º de ${RIVALS + 1} · ${laps} vueltas · ${time} s · 🪙 ${G.coins}`,
      nextLabel: '➡️ Siguiente circuito',
      onAgain: () => start(),
      onNext: () => { pick.track = (pick.track + 1) % TRACKS.length; start(); },
      onMenu: openPicker,
    });
  }, 2200);
}

function showCup(cup, order) {
  const add = {};
  order.forEach((o, i) => { add[o.who.key] = POINTS[i] || 0; cup.pts[o.who.key] = (cup.pts[o.who.key] || 0) + (POINTS[i] || 0); });
  const rows = cup.roster.map((w) => ({ emoji: w.emoji, name: w.name, pts: cup.pts[w.key] || 0, add: add[w.key], me: w.me })).sort((a, b) => b.pts - a.pts);
  if (cup.race < cup.cup.tracks.length - 1) {
    cupBoard(G.body, {
      title: `🏆 ${cup.cup.name}`,
      sub: `Después de la carrera ${cup.race + 1} de 3`,
      rows,
      buttons: [
        { label: '➡️ Siguiente carrera', primary: true, onClick: () => { cup.race++; start(cup); } },
        { label: '🏠 Salir', onClick: openPicker },
      ],
    });
    return;
  }
  const myPos = rows.findIndex((r) => r.me) + 1;
  const stars = myPos === 1 ? 3 : myPos <= 3 ? 2 : 1;
  setStars('motos', `copa-${cup.cup.id}`, stars);
  const trophy = myPos === 1 ? '🥇 ¡Has ganado la copa!' : myPos === 2 ? '🥈 ¡Segundo puesto en la copa!' : myPos === 3 ? '🥉 ¡Tercer puesto en la copa!' : `¡${myPos}º en la copa!`;
  G.audio.sfx('win');
  cupBoard(G.body, {
    title: `🏆 ${cup.cup.name}`,
    sub: `${trophy} ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
    rows,
    buttons: [
      { label: '🔁 Otra vez', primary: true, onClick: () => start(newCup(CUPS.indexOf(cup.cup))) },
      { label: '🏠 Menú', onClick: openPicker },
    ],
  });
}

// ---------------------------------------------------------------- dibujo
function project(p, camX, camY, camZ) {
  p.cam.x = -camX;
  p.cam.y = p.y - camY;
  p.cam.z = p.z - camZ;
  const s = DEPTH / p.cam.z;
  p.scr.scale = s;
  p.scr.x = Math.round(G.W / 2 + (s * p.cam.x * G.W) / 2);
  p.scr.y = Math.round(G.H / 2 + G.camY - (s * p.cam.y * G.H) / 2);
  p.scr.w = Math.round((s * ROAD_W * G.W) / 2);
}

function poly(g, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
  g.closePath();
  g.fill();
}

function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function render() {
  if (G.gl) {
    if (G.gl.gl.lost) { dropGL(); return; }
    renderMotoScene(G, G.gl, G.dt || 1 / 60, CONST);
    drawOverlay();
    return;
  }
  const { W, H, ctx: g, segs, track } = G;
  const P = G.player;
  const base = segAt(P.pos);
  const basePct = (P.pos % SEG) / SEG;
  const pSeg = segAt(P.pos + PLAYER_Z);
  const pPct = ((P.pos + PLAYER_Z) % SEG) / SEG;
  const playerY = pSeg.p1.y + (pSeg.p2.y - pSeg.p1.y) * pPct;
  g.save();
  if (G.shake) g.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3);
  // fondo
  const lh = G.layers.sky.height;
  const hillShift = Math.round(-playerY / 600) + G.layerShift;
  g.drawImage(G.layers.sky, 0, 0, W, Math.max(1, lh + hillShift));
  for (const [img, off, dy] of [[G.layers.clouds, G.offsets.clouds, Math.min(0, hillShift)], [G.layers.far, G.offsets.far, hillShift], [G.layers.near, G.offsets.near, hillShift]]) {
    const x = -(((off % 1) + 1) % 1) * img.width;
    g.drawImage(img, Math.round(x), dy);
    g.drawImage(img, Math.round(x) + img.width, dy);
  }
  g.fillStyle = track.grass[0];
  g.fillRect(0, lh + hillShift, W, H);
  const inTunnel = base.tunnel;
  if (inTunnel) { g.fillStyle = shadeHex(track.wall || '#555555', 0.35); g.fillRect(0, 0, W, H); }

  let maxy = H;
  let x = 0;
  let dx = -(base.curve * basePct);
  const N = segs.length;
  for (let n = 0; n < DRAW; n++) {
    const s = segs[(base.index + n) % N];
    const looped = s.index < base.index;
    s.clip = maxy;
    s.fog = 1 - Math.exp(-((n / DRAW) ** 2) * 4);
    const camZ = P.pos - (looped ? G.length : 0);
    project(s.p1, P.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(s.p2, P.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx;
    dx += s.curve;
    s.vis = !(s.p1.cam.z <= DEPTH || s.p2.scr.y >= s.p1.scr.y || s.p2.scr.y >= maxy);
    if (!s.vis) continue;
    const a = s.p1.scr; const b = s.p2.scr;
    const grass = s.tunnel ? shadeHex(track.wall || '#555555', s.dark ? 0.5 : 0.58) : s.dark ? track.grass[1] : track.grass[0];
    g.fillStyle = grass;
    g.fillRect(0, b.y, W, a.y - b.y);
    const r1 = a.w / 6; const r2 = b.w / 6;
    const rumble = s.dark ? track.rumble[1] : track.rumble[0];
    poly(g, a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, rumble);
    poly(g, a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, rumble);
    const road = s.start ? '#ffffff' : s.dark ? track.road[1] : track.road[0];
    poly(g, a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, road);
    // líneas blancas de los bordes
    if (!s.start) {
      const e1 = a.w * 0.03; const e2 = b.w * 0.03;
      g.globalAlpha = 0.85;
      poly(g, a.x - a.w * 0.94 - e1, a.y, a.x - a.w * 0.94 + e1, a.y, b.x - b.w * 0.94 + e2, b.y, b.x - b.w * 0.94 - e2, b.y, '#ffffff');
      poly(g, a.x + a.w * 0.94 - e1, a.y, a.x + a.w * 0.94 + e1, a.y, b.x + b.w * 0.94 + e2, b.y, b.x + b.w * 0.94 - e2, b.y, '#ffffff');
      g.globalAlpha = 1;
    }
    if (!s.dark && !s.start) {
      const l1 = a.w / 32; const l2 = b.w / 32;
      const lw1 = (a.w * 2) / LANES; const lw2 = (b.w * 2) / LANES;
      for (let k = 1; k < LANES; k++) {
        const lx1 = a.x - a.w + lw1 * k; const lx2 = b.x - b.w + lw2 * k;
        poly(g, lx1 - l1 / 2, a.y, lx1 + l1 / 2, a.y, lx2 + l2 / 2, b.y, lx2 - l2 / 2, b.y, track.lane);
      }
    }
    if (s.pad != null) {
      // flecha amarilla de turbo pintada en el suelo
      const c1 = a.x + a.w * s.pad; const c2 = b.x + b.w * s.pad;
      const w1 = a.w * 0.22; const w2 = b.w * 0.22;
      poly(g, c1 - w1, a.y, c1 + w1, a.y, c2 + w2, b.y, c2 - w2, b.y, '#ffd600');
      poly(g, c1 - w1 * 0.6, a.y, c1, a.y - (a.y - b.y) * 0.1, c2, b.y, c2 - w2 * 0.6, b.y, '#ff6d00');
      poly(g, c1, a.y - (a.y - b.y) * 0.1, c1 + w1 * 0.6, a.y, c2 + w2 * 0.6, b.y, c2, b.y, '#ff6d00');
    }
    if (s.start) {
      const cells = 10;
      for (let k = 0; k < cells; k++) {
        if (k % 2 === (s.index % 2)) continue;
        const f1 = -1 + (2 * k) / cells; const f2 = -1 + (2 * (k + 1)) / cells;
        poly(g, a.x + a.w * f1, a.y, a.x + a.w * f2, a.y, b.x + b.w * f2, b.y, b.x + b.w * f1, b.y, '#111');
      }
    }
    if (s.fog > 0.02 && !inTunnel) {
      g.globalAlpha = s.fog * 0.85;
      g.fillStyle = track.fog;
      g.fillRect(0, b.y, W, a.y - b.y);
      g.globalAlpha = 1;
    }
    maxy = b.y;
  }
  // objetos, túneles y motos, de lejos a cerca
  for (let n = DRAW - 1; n > 0; n--) {
    const s = segs[(base.index + n) % N];
    if (s.p1.cam.z <= DEPTH) continue;
    if (s.tunnel) drawTunnelSeg(g, s);
    if (s.arch) drawArch(g, s);
    for (const sp of s.sprites) {
      const spr = G.sprites[sp.kind];
      const sc = s.p1.scr.scale;
      const sx = s.p1.scr.x + (sc * sp.offset * ROAD_W * W) / 2;
      drawSprite(g, spr.img, spr.w, sc, sx, s.p1.scr.y, sp.offset < 0 ? -1 : 0, s.clip);
    }
    for (const c of s.coins) {
      if (c.taken) continue;
      const sc = s.p1.scr.scale;
      const sx = s.p1.scr.x + (sc * c.offset * ROAD_W * W) / 2;
      const spin = Math.max(0.25, Math.abs(Math.cos(G.t * 5 + s.index)));
      const w = 260 * sc * (W / 2);
      if (w < 1 || s.p1.scr.y - w * 1.6 > s.clip) continue;
      g.drawImage(G.coinImg, sx - (w * spin) / 2, s.p1.scr.y - w * 1.6, w * spin, w);
    }
    for (const r of s.cars) {
      const pct = (r.z % SEG) / SEG;
      const sc = s.p1.scr.scale + (s.p2.scr.scale - s.p1.scr.scale) * pct;
      const sx = s.p1.scr.x + (s.p2.scr.x - s.p1.scr.x) * pct + (sc * r.offset * ROAD_W * W) / 2;
      const sy = s.p1.scr.y + (s.p2.scr.y - s.p1.scr.y) * pct;
      const fr = leanFrame(r.set, r.lean);
      // sombra
      const w = BIKE_W * sc * (W / 2);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      if (sy < s.clip) { g.beginPath(); g.ellipse(sx, sy, w * 0.14, w * 0.04, 0, 0, Math.PI * 2); g.fill(); }
      drawSprite(g, fr.img, BIKE_W, sc, sx, sy + w * 0.1 * (r.set.h / r.set.w), -0.5, s.clip);
    }
  }
  drawPlayer(g);
  // partículas
  for (const f of G.fx) {
    g.globalAlpha = 1 - f.t / f.life;
    g.fillStyle = f.col;
    g.fillRect(f.x - f.sz / 2, f.y - f.sz / 2, f.sz, f.sz);
  }
  g.globalAlpha = 1;
  // líneas de velocidad (nitro, rebufo o muy rápido)
  if (P.boostT > 0 || P.draft || P.speed > MAX_SPEED * 0.97) {
    g.strokeStyle = P.boostT > 0 ? 'rgba(255,214,0,0.6)' : 'rgba(255,255,255,0.5)';
    g.lineWidth = 1;
    const n = P.boostT > 0 ? 18 : 9;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = W * (0.32 + Math.random() * 0.25);
      const cx = W / 2; const cy = H * 0.5 + G.camY;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.75);
      g.lineTo(cx + Math.cos(a) * (r0 + 24), cy + Math.sin(a) * (r0 + 24) * 0.75);
      g.stroke();
    }
  }
  if (G.passT > 0 && Math.floor(G.passT * 8) % 2) {
    g.font = 'bold 14px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#ffd600';
    g.strokeStyle = '#2b2340';
    g.lineWidth = 3;
    g.strokeText('¡ADELANTAS!', W / 2, H * 0.62);
    g.fillText('¡ADELANTAS!', W / 2, H * 0.62);
  }
  g.restore();
}

// Encima del 3D: líneas de velocidad y avisos
function drawOverlay() {
  const g = G.ctx;
  const { W, H } = G;
  const u = G.ui;
  const P = G.player;
  g.clearRect(0, 0, W, H);
  if (P.boostT > 0 || P.draft || P.speed > MAX_SPEED * 0.97) {
    g.strokeStyle = P.boostT > 0 ? 'rgba(255,214,0,0.55)' : 'rgba(255,255,255,0.45)';
    g.lineWidth = 1.5 * u;
    const n = P.boostT > 0 ? 22 : 10;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = Math.max(W, H) * (0.3 + Math.random() * 0.22);
      const cx = W / 2; const cy = H * 0.45;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.75);
      g.lineTo(cx + Math.cos(a) * (r0 + 30 * u), cy + Math.sin(a) * (r0 + 30 * u) * 0.75);
      g.stroke();
    }
  }
  if (G.passT > 0 && Math.floor(G.passT * 8) % 2) {
    g.font = `900 ${Math.round(16 * u)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = '#ffd600';
    g.strokeStyle = '#2b2340';
    g.lineWidth = 4 * u;
    g.strokeText('¡ADELANTAS!', W / 2, H * 0.6);
    g.fillText('¡ADELANTAS!', W / 2, H * 0.6);
  }
}

function leanFrame(set, lean) {
  const k = Math.round(((clamp(lean, -set.max, set.max) / set.max + 1) / 2) * (set.steps - 1));
  return set.frames[k];
}

// Paredes y techo del túnel (y la boca a la entrada)
function drawTunnelSeg(g, s) {
  const a = s.p1.scr; const b = s.p2.scr;
  const W = G.W;
  const H = G.H;
  const top = (p) => p.y - p.scale * TUNNEL_H * (H / 2);
  const wall = G.track.wall || '#555555';
  const k = 1.45;
  const ta = top(a); const tb = top(b);
  const base = s.dark ? 0.62 : 0.72;
  // paredes
  poly(g, a.x - a.w * k, a.y, a.x - a.w * k, ta, b.x - b.w * k, tb, b.x - b.w * k, b.y, shadeHex(wall, base));
  poly(g, a.x + a.w * k, a.y, a.x + a.w * k, ta, b.x + b.w * k, tb, b.x + b.w * k, b.y, shadeHex(wall, base * 0.9));
  // techo
  poly(g, a.x - a.w * k, ta, a.x + a.w * k, ta, b.x + b.w * k, tb, b.x - b.w * k, tb, shadeHex(wall, base * 0.6));
  if (s.index % 4 === 0) {
    const lw1 = a.w * 0.25; const lw2 = b.w * 0.25;
    poly(g, a.x - lw1, ta, a.x + lw1, ta, b.x + lw2, tb, b.x - lw2, tb, '#fff59d');
  }
  if (s.portal) {
    // boca del túnel: una gran pared con el agujero
    const ox = a.w * k;
    const ph = a.y - ta;
    g.fillStyle = shadeHex(wall, 1.25);
    g.beginPath();
    g.rect(a.x - ox * 2.4, ta - ph * 0.7, ox * 4.8, ph * 1.7);
    g.rect(a.x - ox, ta, ox * 2, ph);
    g.fill('evenodd');
    // marco de la boca y franjas de aviso
    g.fillStyle = shadeHex(wall, 0.55);
    g.fillRect(a.x - ox * 1.1, ta - ph * 0.12, ox * 2.2, ph * 0.12);
    g.fillRect(a.x - ox * 1.1, ta, ox * 0.1, ph);
    g.fillRect(a.x + ox, ta, ox * 0.1, ph);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? '#212121' : '#ffd600';
      g.fillRect(a.x - ox * 1.1 + (ox * 2.2 * i) / 10, ta - ph * 0.12, (ox * 2.2) / 10 + 0.5, ph * 0.05);
    }
    if (G.track.night) {
      g.fillStyle = '#ff4081';
      g.fillRect(a.x - ox * 0.5, ta - ph * 0.45, ox, ph * 0.18);
    }
  }
  void W;
}

function drawArch(g, s) {
  const a = s.p1.scr;
  const H = G.H;
  const k = 1.18;
  const h = a.scale * 2800 * (H / 2);
  const pw = Math.max(1, a.w * 0.05);
  const lx = a.x - a.w * k; const rx = a.x + a.w * k;
  if (a.y > s.clip + h) return;
  g.fillStyle = '#eceff1';
  g.fillRect(lx - pw / 2, a.y - h, pw, h);
  g.fillRect(rx - pw / 2, a.y - h, pw, h);
  const bh = h * 0.16;
  const cells = 14;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < cells; i++) {
      g.fillStyle = (i + row) % 2 ? '#ffffff' : '#212121';
      g.fillRect(lx + ((rx - lx) * i) / cells, a.y - h + (bh / 2) * row, (rx - lx) / cells + 0.5, bh / 2 + 0.5);
    }
  }
}

function drawSprite(g, img, worldW, scale, x, y, offsetX, clipY) {
  const w = worldW * scale * (G.W / 2);
  const h = w * (img.height / img.width);
  if (w < 1 || h < 1) return;
  const dx = x + w * offsetX;
  const dy = y - h;
  const clipH = clipY ? Math.max(0, dy + h - clipY) : 0;
  if (clipH >= h) return;
  g.drawImage(img, 0, 0, img.width, img.height - (img.height * clipH) / h, dx, dy, w, h - clipH);
}

function drawPlayer(g) {
  const P = G.player;
  const W = G.W;
  const H = G.H;
  const set = G.set;
  const w = (330 / CAM_H) * (W / 2) * (G.landscape ? 0.5 : 0.86) * (set.w / 24);
  const h = w * (set.h / set.w);
  const speedPct = P.speed / MAX_SPEED;
  const bounce = speedPct > 0 ? Math.round(Math.random() * speedPct * 1.2) : 0;
  const x = W / 2;
  const y = H - 4 - bounce;
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(x, y - 1, w * 0.16, w * 0.04, 0, 0, Math.PI * 2); g.fill();
  const fr = leanFrame(set, P.crashT > 0 ? P.crashDir * set.max : P.lean);
  g.save();
  g.translate(x, y);
  if (P.airH > 0) g.translate(0, -Math.min(H * 0.25, P.airH * 0.03 * (H / 250)));
  if (P.crashT > 0) {
    const t = 1.3 - P.crashT;
    g.translate(P.crashDir * t * w * 0.5, -Math.sin(Math.min(1, t * 2) * Math.PI) * h * 0.25);
    g.rotate(P.crashDir * Math.min(Math.PI * 2, t * 7));
  }
  g.drawImage(fr.img, -w / 2, -h * set.ay, w, h);
  // fuego del nitro
  if ((P.boostT > 0 || P.draft) && P.crashT <= 0) {
    const [ex, ey] = fr.ex[0];
    const fx = -w / 2 + ex * (w / set.w);
    const fy = -h * set.ay + ey * (h / set.h);
    const len = (P.boostT > 0 ? 10 : 5) + Math.random() * 5;
    g.fillStyle = P.boostT > 0 ? (Math.random() < 0.5 ? '#ffd600' : '#ff6d00') : 'rgba(255,255,255,0.7)';
    g.beginPath(); g.moveTo(fx - 3, fy); g.lineTo(fx + 3, fy); g.lineTo(fx, fy + len); g.fill();
  }
  g.restore();
}

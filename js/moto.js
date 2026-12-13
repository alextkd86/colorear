// Motos: carrera de recreativa con carretera en 3D por tramos (curvas y cuestas),
// moto que se inclina, rivales a los que adelantar y caídas si chocas fuera de la carretera.
import { $, el, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';
import { RaceAudio, LAP_OPTIONS } from './racer.js';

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

const DIFFS = [
  { id: 'facil', name: 'Fácil', emoji: '🐢', ai: 0.62, assist: 0.85, crash: false },
  { id: 'normal', name: 'Normal', emoji: '🐇', ai: 0.78, assist: 0.35, crash: true },
  { id: 'dificil', name: 'Difícil', emoji: '🐆', ai: 0.9, assist: 0, crash: true },
  { id: 'experto', name: 'Experto', emoji: '🔥', ai: 0.98, assist: 0, crash: true },
];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#ff7043', '#00bcd4', '#f06292', '#ffffff'];
const COLOR_NAMES = ['Roja', 'Azul', 'Verde', 'Amarilla', 'Morada', 'Naranja'];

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
    id: 'ciudad', name: 'Ciudad de noche', emoji: '🌃',
    sky: ['#0d0221', '#3b1e6e'], far: '#1a1040', near: '#2a1a5e', sun: '#fff9c4', night: true,
    grass: ['#26263a', '#21212f'], road: ['#3a3a48', '#353542'], rumble: ['#ff4081', '#ffffff'], lane: '#ffeb3b', fog: '#2a1a5e',
    scenery: ['building', 'lamp', 'building', 'lamp', 'building', 'neon'],
    plan: [['s', L.M], ['c', L.S, L.M, L.S, 6, 0], ['s', L.S], ['c', L.S, L.M, L.S, -6, 0], ['h', L.M, 30], ['c', L.M, L.M, L.M, 4, -30],
      ['s', L.S], ['c', L.S, L.S, L.S, -6, 0], ['c', L.S, L.S, L.S, 6, 0], ['c', L.M, L.LG, L.M, -3, 20], ['s', L.M]],
  },
  {
    id: 'desierto', name: 'Cañón del desierto', emoji: '🌵',
    sky: ['#29b6f6', '#fff3e0'], far: '#d84315', near: '#bf360c', sun: '#fffde7',
    grass: ['#e0a060', '#d69654'], road: ['#7a6a5a', '#736352'], rumble: ['#ffffff', '#ff6f00'], lane: '#ffffff', fog: '#ffe0b2',
    scenery: ['cactus', 'rock', 'cactus', 'sign', 'rock'],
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
    id: 'montana', name: 'Puerto de montaña', emoji: '⛰️',
    sky: ['#5c6bc0', '#e8eaf6'], far: '#eceff1', near: '#78909c', sun: '#ffffff',
    grass: ['#689f38', '#558b2f'], road: ['#616161', '#5a5a5a'], rumble: ['#ffffff', '#e53935'], lane: '#ffffff', fog: '#cfd8dc',
    scenery: ['tree', 'rock', 'tree', 'sign', 'rock', 'tree'],
    plan: [['s', L.S], ['h', L.M, 60], ['c', L.M, L.M, L.M, -5, 40], ['c', L.M, L.M, L.M, 5, 40], ['c', L.S, L.S, L.S, -6, -20],
      ['h', L.M, -80], ['c', L.LG, L.M, L.M, 4, 30], ['c', L.M, L.S, L.M, -6, -40], ['h', L.S, 40], ['c', L.M, L.M, L.M, 6, -30], ['s', L.M]],
  },
];

// ---------------------------------------------------------------- construcción de la carretera
const easeIn = (a, b, p) => a + (b - a) * p ** 2;
const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);

function buildRoad(track) {
  const segs = [];
  const lastY = () => (segs.length ? segs[segs.length - 1].p2.y : 0);
  const add = (curve, y) => {
    const n = segs.length;
    segs.push({
      index: n, curve, sprites: [], cars: [],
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
  // bajar hasta la altura de salida para que la vuelta encaje
  addRoad(L.M, L.M, L.M, 0, -lastY() / SEG);
  addRoad(L.S, L.S, L.S, 0, 0);
  // salida y meta
  segs[2].start = true;
  segs[3].start = true;
  // decorado junto a la carretera
  const kinds = track.scenery;
  for (let i = 10; i < segs.length - 5; i++) {
    if (i % 4 === 0) {
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const side = Math.random() < 0.5 ? -1 : 1;
      segs[i].sprites.push({ kind, offset: side * (1.35 + Math.random() * 1.6) });
    }
    // señales de curva fuerte
    if (Math.abs(segs[i].curve) > 3.5 && i % 6 === 0) {
      segs[i].sprites.push({ kind: segs[i].curve > 0 ? 'arrowR' : 'arrowL', offset: segs[i].curve > 0 ? -1.25 : 1.25 });
    }
  }
  segs[6].sprites.push({ kind: 'startL', offset: -1.2 }, { kind: 'startR', offset: 1.2 });
  return segs;
}

// ---------------------------------------------------------------- dibujos pixelados
function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function bikeSprite(color, helmet) {
  const c = cv(24, 34);
  const g = c.getContext('2d');
  g.fillStyle = '#151515';
  g.fillRect(9, 24, 6, 10); // rueda trasera
  g.fillStyle = '#3a3a3a';
  g.fillRect(10, 26, 4, 1); g.fillRect(10, 30, 4, 1);
  g.fillStyle = '#9e9e9e';
  g.fillRect(15, 24, 3, 3); // tubo de escape
  g.fillStyle = color;
  g.fillRect(6, 17, 12, 8); // carenado
  g.fillStyle = '#ff1744';
  g.fillRect(10, 22, 4, 2); // piloto trasero
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(6, 23, 12, 2);
  // piloto
  g.fillStyle = color;
  g.fillRect(7, 9, 10, 9);
  g.fillStyle = '#ffffff';
  g.fillRect(11, 9, 2, 9);
  g.fillStyle = '#212121';
  g.fillRect(3, 12, 4, 3); g.fillRect(17, 12, 4, 3); // brazos
  g.fillRect(1, 13, 3, 2); g.fillRect(20, 13, 3, 2); // manillar
  g.fillStyle = helmet;
  g.beginPath(); g.arc(12, 5.5, 5, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.fillRect(9, 3, 2, 2);
  return c;
}
function scenerySprite(kind, track) {
  const c = cv(32, 40);
  const g = c.getContext('2d');
  const ret = (w) => ({ img: c, w });
  if (kind === 'palm') {
    g.fillStyle = '#8d6e63';
    for (let y = 12; y < 40; y += 4) g.fillRect(14 + Math.round((y - 12) / 9), y, 4, 3);
    g.fillStyle = '#2e7d32';
    g.beginPath(); g.ellipse(8, 12, 9, 3.5, -0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(24, 12, 9, 3.5, 0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#43a047';
    g.beginPath(); g.ellipse(16, 8, 3.5, 8, 0, 0, Math.PI * 2); g.fill();
    return ret(1300);
  }
  if (kind === 'tree') {
    g.fillStyle = '#5d4037'; g.fillRect(14, 30, 4, 10);
    g.fillStyle = '#1b5e20';
    g.beginPath(); g.moveTo(16, 0); g.lineTo(29, 18); g.lineTo(3, 18); g.fill();
    g.fillStyle = '#2e7d32';
    g.beginPath(); g.moveTo(16, 8); g.lineTo(31, 31); g.lineTo(1, 31); g.fill();
    return ret(1400);
  }
  if (kind === 'bush') {
    g.fillStyle = '#2e7d32';
    g.beginPath(); g.arc(10, 32, 8, 0, Math.PI * 2); g.arc(22, 32, 8, 0, Math.PI * 2); g.arc(16, 26, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#43a047';
    g.beginPath(); g.arc(14, 25, 3, 0, Math.PI * 2); g.fill();
    return ret(900);
  }
  if (kind === 'cactus') {
    g.fillStyle = '#2e7d32';
    g.fillRect(13, 6, 7, 34); g.fillRect(5, 16, 5, 12); g.fillRect(5, 24, 9, 4); g.fillRect(23, 12, 5, 12); g.fillRect(19, 20, 9, 4);
    g.fillStyle = '#66bb6a'; g.fillRect(14, 8, 2, 30);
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
    const h = 40;
    g.fillStyle = '#1c1340'; g.fillRect(2, 0, 28, h);
    for (let y = 3; y < h - 2; y += 5) for (let x = 5; x < 28; x += 6) {
      g.fillStyle = Math.random() < 0.55 ? '#ffd54f' : '#2c2160';
      g.fillRect(x, y, 3, 3);
    }
    return ret(2600);
  }
  if (kind === 'lamp') {
    g.fillStyle = '#90a4ae'; g.fillRect(15, 4, 3, 36); g.fillRect(9, 4, 9, 2);
    g.fillStyle = '#fff59d'; g.fillRect(7, 6, 6, 3);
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
  if (kind === 'startL' || kind === 'startR') {
    g.fillStyle = '#9e9e9e'; g.fillRect(14, 10, 4, 30);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#ffffff' : '#111111';
      g.fillRect(x * 4, y * 4 + 2, 4, 4);
    }
    return ret(1000);
  }
  return ret(1000);
}

// Fondo en capas: cielo, montañas lejanas y cercanas.
function makeLayers(track, W, H) {
  const sky = cv(W, H);
  const g = sky.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H * 0.6);
  grad.addColorStop(0, track.sky[0]);
  grad.addColorStop(1, track.sky[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  if (track.night) {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) g.fillRect(Math.random() * W, Math.random() * H * 0.5, 1, 1);
    g.fillStyle = track.sun; g.beginPath(); g.arc(W * 0.78, H * 0.16, H * 0.06, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = track.sun; g.beginPath(); g.arc(W * 0.7, H * 0.3, H * 0.1, 0, Math.PI * 2); g.fill();
  }
  const layer = (color, base, amp, freq, city) => {
    const c = cv(W * 2, H);
    const k = c.getContext('2d');
    k.fillStyle = color;
    if (city) {
      for (let x = 0; x < W * 2; x += 6 + Math.floor(Math.random() * 6)) {
        const bh = H * (0.08 + Math.random() * 0.22);
        k.fillRect(x, H * base - bh, 7, bh + H);
        k.fillStyle = '#ffd54f';
        for (let y = H * base - bh + 2; y < H * base; y += 4) if (Math.random() < 0.3) k.fillRect(x + 2, y, 1, 1);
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
    far: layer(track.far, 0.5, 0.16, 2, false),
    near: layer(track.near, 0.55, track.night ? 0.12 : 0.1, 5, Boolean(track.night)),
  };
}

// ---------------------------------------------------------------- juego
let G = null;
const pick = { track: 0, diff: 0, color: 0, laps: 3 };

export function initMoto() {
  $('#go-moto').onclick = openPicker;
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
}

function key(e, down) {
  if (!G || !G.canvas.isConnected) return;
  if (e.key === 'ArrowLeft') G.keys.left = down;
  if (e.key === 'ArrowRight') G.keys.right = down;
}

function openPicker() {
  stop();
  showPicker({
    title: '🏍️ Motos',
    sections: [
      { title: '¡A correr!', kind: 'levels', items: [{ label: '🏁 ¡Empezar!', sub: '¡Adelanta a todos!', stars: getStars('motos', TRACKS[pick.track].id), hue: 140, onClick: start }] },
      { title: 'Elige circuito', kind: 'tiles', items: TRACKS.map((t, i) => ({ emoji: t.emoji, label: t.name, color: '#fff', active: i === pick.track, stars: getStars('motos', t.id), onClick: () => { pick.track = i; } })) },
      { title: 'Color de tu moto', kind: 'tiles', items: COLOR_NAMES.map((n, i) => ({ emoji: '🏍️', label: n, color: COLORS[i], active: i === pick.color, onClick: () => { pick.color = i; } })) },
      { title: 'Vueltas', kind: 'tiles', items: LAP_OPTIONS.map((n) => ({ emoji: n === 3 ? '3️⃣' : n === 5 ? '5️⃣' : '🔟', label: `${n} vueltas`, color: '#fff', active: n === pick.laps, onClick: () => { pick.laps = n; } })) },
      { title: 'Dificultad', kind: 'tiles', items: DIFFS.map((d, i) => ({ emoji: d.emoji, label: d.name, color: '#fff', active: i === pick.diff, onClick: () => { pick.diff = i; } })) },
    ],
  });
}

function stop() {
  if (!G) return;
  cancelAnimationFrame(G.raf);
  G.audio?.stop();
  G.ro?.disconnect();
  G = null;
}

function start() {
  stop();
  const track = TRACKS[pick.track];
  const diff = DIFFS[pick.diff];
  const laps = pick.laps;
  const segs = buildRoad(track);
  const length = segs.length * SEG;
  const body = openPlay({ hud: [`Vuelta 1/${laps}`, '—', '0.0 s'], onBack: openPicker });
  body.classList.add('rc');
  const canvas = el('canvas', { className: 'rc-canvas' });
  const hud = el('div', { className: 'rc-hud' });
  const count = el('div', { className: 'rc-count' });
  const left = el('button', { className: 'rc-btn rc-left', textContent: '◀' });
  const right = el('button', { className: 'rc-btn rc-right', textContent: '▶' });
  body.append(canvas, hud, count, left, right);

  const myColor = COLORS[pick.color];
  const others = COLORS.filter((c) => c !== myColor);
  const sprites = {};
  for (const k of ['palm', 'tree', 'bush', 'cactus', 'rock', 'building', 'lamp', 'neon', 'billboard', 'sign', 'arrowL', 'arrowR', 'startL', 'startR']) sprites[k] = scenerySprite(k, track);
  const rivals = [];
  for (let i = 0; i < RIVALS; i++) {
    const r = {
      z: (i + 1) * SEG * 5,
      offset: [-0.5, 0.5, 0, -0.6, 0.6, -0.2, 0.3][i],
      speed: 0,
      skill: diff.ai * (0.92 + Math.random() * 0.14),
      lap: 0,
      img: bikeSprite(others[i % others.length], ['#ffffff', '#212121', '#ffd54f'][i % 3]),
      seg: null,
    };
    rivals.push(r);
  }
  G = {
    track, diff, laps, segs, length, body, canvas, hud, count, rivals, sprites,
    player: { x: 0, speed: 0, lap: 0, pos: 0, steer: 0, crashT: 0, crashDir: 1, lean: 0 },
    img: bikeSprite(myColor, '#ffffff'),
    keys: { left: false, right: false }, touch: 0,
    state: 'count', countT: 3.4, lastCount: 4, raceT: 0, t: 0,
    offsets: { far: 0, near: 0 },
    audio: new RaceAudio('moto'), last: performance.now(), finishShown: false,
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
  resize();
  G.ro = new ResizeObserver(resize);
  G.ro.observe(body);
  G.raf = requestAnimationFrame(loop);
}

function resize() {
  if (!G) return;
  const r = G.body.getBoundingClientRect();
  if (!r.width) return;
  const landscape = r.width > r.height;
  let W; let H;
  if (landscape) { H = 200; W = Math.round((H * r.width) / r.height); } else { W = 240; H = Math.round((W * r.height) / r.width); }
  G.canvas.width = W;
  G.canvas.height = H;
  G.ctx = G.canvas.getContext('2d');
  G.ctx.imageSmoothingEnabled = false;
  G.W = W;
  G.H = H;
  // En vertical subimos el horizonte para ver más carretera.
  G.landscape = landscape;
  G.camY = landscape ? 0 : -H * 0.08;
  G.layers = makeLayers(G.track, W, Math.round(H * (landscape ? 0.62 : 0.45)));
  // Las montañas se apoyan justo encima del horizonte.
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

function loop(now) {
  if (!G || !G.canvas.isConnected) { stop(); return; }
  const dt = Math.min(0.05, (now - G.last) / 1000);
  G.last = now;
  G.t += dt;
  update(dt);
  render();
  G.audio.tick();
  G.raf = requestAnimationFrame(loop);
}

function update(dt) {
  const P = G.player;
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
    if (G.countT <= 0.4) { G.state = 'race'; setTimeout(() => { if (G) G.count.textContent = ''; }, 700); }
    G.audio.engine(0.12 + Math.random() * 0.05, false);
    return;
  }
  G.raceT += dt;
  const seg = segAt(P.pos + PLAYER_Z);
  const speedPct = P.speed / MAX_SPEED;

  // rivales
  for (const r of G.rivals) {
    const target = MAX_SPEED * r.skill;
    r.speed += (target - r.speed) * Math.min(1, dt * 0.8);
    // goma elástica suave
    const gap = (r.lap * G.length + r.z) - (P.lap * G.length + P.pos);
    let v = r.speed;
    if (gap > G.length * 0.35) v *= 0.85;
    if (gap < -G.length * 0.35) v *= 1.15;
    const before = r.z;
    r.z += v * dt;
    if (r.z >= G.length) { r.z -= G.length; r.lap++; }
    if (before > r.z && r.z < SEG * 10 && before > G.length - SEG * 10) { /* vuelta contada arriba */ }
    if (Math.random() < 0.004) r.offset = Math.max(-0.75, Math.min(0.75, r.offset + (Math.random() - 0.5) * 0.8));
    placeCar(r);
  }

  if (P.crashT > 0) {
    P.crashT -= dt;
    P.speed = Math.max(0, P.speed - MAX_SPEED * 2 * dt);
    if (P.crashT <= 0) { P.x = Math.max(-0.5, Math.min(0.5, P.x)); }
  } else {
    let steer = (G.keys.left ? -1 : 0) + (G.keys.right ? 1 : 0) + G.touch;
    steer = Math.max(-1, Math.min(1, steer));
    if (G.state === 'done') steer = 0;
    // ayuda: contrarresta la curva y vuelve al centro si no se toca nada
    if (!steer && G.diff.assist) {
      const ahead = segAt(P.pos + PLAYER_Z + SEG * 8);
      const want = ahead.curve * 0.12 - P.x * 0.9;
      steer = Math.max(-1, Math.min(1, want)) * G.diff.assist;
    }
    P.steer = steer;
    const dx = dt * 2 * speedPct;
    P.x += steer * dx;
    P.x -= dx * speedPct * seg.curve * CENTRIFUGAL;
    if (Math.abs(seg.curve) > 4 && speedPct > 0.8 && steer * seg.curve > 0 && Math.random() < 0.05) G.audio.sfx('skid');
    const maxV = G.state === 'done' ? MAX_SPEED * 0.4 : MAX_SPEED;
    if (P.speed < maxV) P.speed = Math.min(maxV, P.speed + ACCEL * dt);
    else P.speed = Math.max(maxV, P.speed - ACCEL * dt);
    if ((P.x < -1 || P.x > 1) && P.speed > OFF_LIMIT) P.speed = Math.max(OFF_LIMIT, P.speed + OFF_DECEL * dt);
    P.x = Math.max(-2.5, Math.min(2.5, P.x));

    // chocar con lo que hay fuera de la carretera
    if (P.x < -1 || P.x > 1) {
      for (const s of seg.sprites) {
        const sw = G.sprites[s.kind].w / ROAD_W;
        if (Math.abs(P.x - s.offset) < sw * 0.45 + 0.08) crash(s.offset > P.x ? -1 : 1);
      }
    }
    // chocar con otras motos
    for (const r of seg.cars) {
      if (Math.abs(P.x - r.offset) < 0.22 && P.speed > r.speed && Math.abs(r.z - ((P.pos + PLAYER_Z) % G.length)) < SEG * 1.2) {
        P.speed = r.speed * 0.75;
        P.x += P.x > r.offset ? 0.15 : -0.15;
        G.audio.sfx('bump');
      }
    }
  }
  const before = P.pos;
  P.pos += P.speed * dt;
  if (P.pos >= G.length) {
    P.pos -= G.length;
    P.lap++;
    if (P.lap >= G.laps && G.state !== 'done') finish();
    else if (G.state !== 'done') {
      G.audio.sfx('lap');
      flash(P.lap === G.laps - 1 ? '¡Última vuelta!' : `Vuelta ${P.lap + 1}`);
    }
  }
  if (before < 0) P.pos = 0;

  // fondo: se desplaza con las curvas
  G.offsets.far = (G.offsets.far + 0.002 * seg.curve * speedPct) % 1;
  G.offsets.near = (G.offsets.near + 0.004 * seg.curve * speedPct) % 1;
  P.lean += ((P.steer || 0) * 0.45 + seg.curve * speedPct * 0.04 - P.lean) * Math.min(1, dt * 8);
  G.audio.engine(speedPct, false);
  updateHud();
}

function crash(dir) {
  const P = G.player;
  if (!G.diff.crash) {
    // en Fácil solo frena y rebota hacia la carretera
    P.speed *= 0.4;
    P.x += dir * 0.4;
    G.audio.sfx('bump');
    return;
  }
  P.crashT = 1.3;
  P.crashDir = dir;
  G.audio.sfx('crash');
  flash('¡Uy! ¡Te has caído!');
}

function flash(text) {
  G.count.textContent = text;
  G.count.classList.remove('pop');
  void G.count.offsetWidth;
  G.count.classList.add('pop', 'small');
  setTimeout(() => { if (G && G.count.textContent === text) { G.count.textContent = ''; G.count.classList.remove('small'); } }, 1500);
}

function place() {
  const P = G.player;
  const me = P.lap * G.length + P.pos + PLAYER_Z;
  return 1 + G.rivals.filter((r) => r.lap * G.length + r.z > me).length;
}

function updateHud() {
  const P = G.player;
  setHud(0, `Vuelta ${Math.min(G.laps, P.lap + 1)}/${G.laps}`);
  setHud(1, `${place()}º`);
  setHud(2, `${G.raceT.toFixed(1)} s`);
  const html = `<span>${Math.round((P.speed / MAX_SPEED) * 240)} km/h</span>`;
  if (G.hud._last !== html) { G.hud.innerHTML = html; G.hud._last = html; }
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
  setTimeout(() => {
    if (!G) return;
    showWin({
      title: pos === 1 ? '🏆 ¡Campeón!' : pos <= 3 ? `🥈 ¡${pos}º puesto!` : `¡${pos}º puesto!`,
      stars,
      text: `Has quedado ${pos}º de ${RIVALS + 1} · ${laps} vueltas · ${time} s`,
      nextLabel: '➡️ Siguiente circuito',
      onAgain: start,
      onNext: () => { pick.track = (pick.track + 1) % TRACKS.length; start(); },
      onMenu: openPicker,
    });
  }, 2200);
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

function render() {
  const { W, H, ctx: g, segs, track } = G;
  const P = G.player;
  const base = segAt(P.pos);
  const basePct = (P.pos % SEG) / SEG;
  const pSeg = segAt(P.pos + PLAYER_Z);
  const pPct = ((P.pos + PLAYER_Z) % SEG) / SEG;
  const playerY = pSeg.p1.y + (pSeg.p2.y - pSeg.p1.y) * pPct;
  // fondo
  const lh = G.layers.sky.height;
  const hillShift = Math.round(-playerY / 600) + G.layerShift;
  g.drawImage(G.layers.sky, 0, 0, W, Math.max(1, lh + hillShift));
  for (const [img, off] of [[G.layers.far, G.offsets.far], [G.layers.near, G.offsets.near]]) {
    const x = -(((off % 1) + 1) % 1) * img.width;
    g.drawImage(img, Math.round(x), hillShift);
    g.drawImage(img, Math.round(x) + img.width, hillShift);
  }
  g.fillStyle = track.grass[0];
  g.fillRect(0, lh + hillShift, W, H);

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
    if (s.p1.cam.z <= DEPTH || s.p2.scr.y >= s.p1.scr.y || s.p2.scr.y >= maxy) continue;
    const a = s.p1.scr; const b = s.p2.scr;
    const grass = s.dark ? track.grass[1] : track.grass[0];
    g.fillStyle = grass;
    g.fillRect(0, b.y, W, a.y - b.y);
    const r1 = a.w / 6; const r2 = b.w / 6;
    const rumble = s.dark ? track.rumble[1] : track.rumble[0];
    poly(g, a.x - a.w - r1, a.y, a.x - a.w, a.y, b.x - b.w, b.y, b.x - b.w - r2, b.y, rumble);
    poly(g, a.x + a.w + r1, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x + b.w + r2, b.y, rumble);
    const road = s.start ? '#ffffff' : s.dark ? track.road[1] : track.road[0];
    poly(g, a.x - a.w, a.y, a.x + a.w, a.y, b.x + b.w, b.y, b.x - b.w, b.y, road);
    if (!s.dark && !s.start) {
      const l1 = a.w / 32; const l2 = b.w / 32;
      const lw1 = (a.w * 2) / LANES; const lw2 = (b.w * 2) / LANES;
      for (let k = 1; k < LANES; k++) {
        const lx1 = a.x - a.w + lw1 * k; const lx2 = b.x - b.w + lw2 * k;
        poly(g, lx1 - l1 / 2, a.y, lx1 + l1 / 2, a.y, lx2 + l2 / 2, b.y, lx2 - l2 / 2, b.y, track.lane);
      }
    }
    if (s.start) {
      // cuadros de la meta
      const cells = 10;
      for (let k = 0; k < cells; k++) {
        if (k % 2 === (s.index % 2)) continue;
        const f1 = -1 + (2 * k) / cells; const f2 = -1 + (2 * (k + 1)) / cells;
        poly(g, a.x + a.w * f1, a.y, a.x + a.w * f2, a.y, b.x + b.w * f2, b.y, b.x + b.w * f1, b.y, '#111');
      }
    }
    if (s.fog > 0.02) {
      g.globalAlpha = s.fog * 0.85;
      g.fillStyle = track.fog;
      g.fillRect(0, b.y, W, a.y - b.y);
      g.globalAlpha = 1;
    }
    maxy = b.y;
  }
  // objetos y motos, de lejos a cerca
  for (let n = DRAW - 1; n > 0; n--) {
    const s = segs[(base.index + n) % N];
    if (s.p1.cam.z <= DEPTH) continue;
    for (const sp of s.sprites) {
      const spr = G.sprites[sp.kind];
      const sc = s.p1.scr.scale;
      const sx = s.p1.scr.x + (sc * sp.offset * ROAD_W * W) / 2;
      drawSprite(g, spr.img, spr.w, sc, sx, s.p1.scr.y, sp.offset < 0 ? -1 : 0, s.clip);
    }
    for (const r of s.cars) {
      const pct = (r.z % SEG) / SEG;
      const sc = s.p1.scr.scale + (s.p2.scr.scale - s.p1.scr.scale) * pct;
      const sx = s.p1.scr.x + (s.p2.scr.x - s.p1.scr.x) * pct + (sc * r.offset * ROAD_W * W) / 2;
      const sy = s.p1.scr.y + (s.p2.scr.y - s.p1.scr.y) * pct;
      drawSprite(g, r.img, 330, sc, sx, sy, -0.5, s.clip, s.curve * 0.05);
    }
  }
  drawPlayer(g, playerY);
}

function drawSprite(g, img, worldW, scale, x, y, offsetX, clipY, rot = 0) {
  const w = (img.width ? worldW : 1) * scale * (G.W / 2);
  const h = w * (img.height / img.width);
  if (w < 1 || h < 1) return;
  const dx = x + w * offsetX;
  const dy = y - h;
  const clipH = clipY ? Math.max(0, dy + h - clipY) : 0;
  if (clipH >= h) return;
  if (rot) {
    g.save();
    g.translate(dx + w / 2, dy + h);
    g.rotate(rot);
    g.drawImage(img, 0, 0, img.width, img.height - (img.height * clipH) / h, -w / 2, -h, w, h - clipH);
    g.restore();
    return;
  }
  g.drawImage(img, 0, 0, img.width, img.height - (img.height * clipH) / h, dx, dy, w, h - clipH);
}

function drawPlayer(g) {
  const P = G.player;
  const W = G.W;
  const H = G.H;
  const w = (330 / CAM_H) * (W / 2) * (G.landscape ? 0.68 : 1.05);
  const h = w * (G.img.height / G.img.width);
  const speedPct = P.speed / MAX_SPEED;
  const bounce = speedPct > 0 ? Math.round(Math.random() * speedPct * 1.2) : 0;
  const x = W / 2;
  const y = H - 6 - bounce;
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(x - w * 0.35, y - 3, w * 0.7, 4);
  g.save();
  g.translate(x, y);
  if (P.crashT > 0) {
    const t = 1.3 - P.crashT;
    g.translate(P.crashDir * t * w * 0.6, 0);
    g.rotate(P.crashDir * Math.min(1.4, t * 4));
  } else {
    g.rotate(P.lean);
  }
  g.drawImage(G.img, -w / 2, -h, w, h);
  g.restore();
  // polvo al salirse de la carretera
  if ((P.x < -1 || P.x > 1) && P.speed > 1000) {
    g.fillStyle = G.track.grass[1];
    for (let i = 0; i < 6; i++) g.fillRect(x + (Math.random() - 0.5) * w, y - Math.random() * 8, 3, 3);
  }
}

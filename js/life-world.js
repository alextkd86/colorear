// Mi Vida: el barrio es una calle por la que se pasea. Cambia con las estaciones (flores, sol, hojas o nieve)
// y está llena de animales, coches y vecinos. Se toca un sitio y el personaje va andando hasta la puerta.
import { el, tone, say } from './common.js';
import * as AV from './life-avatar.js';
import * as K from './life-kingdom-art.js';

// ---------- estaciones ----------
// El año del juego: cada estación dura 7 días (con Navidad de verdad, siempre es invierno).
export const SEASONS = [
  { id: 'primavera', emoji: '🌸', name: 'Primavera', hello: '🌸 ¡Ha llegado la primavera! Hay flores y mariposas por el barrio' },
  { id: 'verano', emoji: '☀️', name: 'Verano', hello: '☀️ ¡Ya es verano! Hace calor y la playa está genial' },
  { id: 'otono', emoji: '🍂', name: 'Otoño', hello: '🍂 ¡Es otoño! Los árboles se ponen naranjas y caen las hojas' },
  { id: 'invierno', emoji: '❄️', name: 'Invierno', hello: '❄️ ¡Llega el invierno! A lo mejor nieva' },
];
export function seasonOf(day, xmas = false) {
  if (xmas) return SEASONS[3];
  return SEASONS[Math.floor((Math.max(1, day) - 1) / 7) % 4];
}
export const seasonDay = (day) => ((Math.max(1, day) - 1) % 7) + 1;

// ---------- medidas (unidades de diseño: el alto de la escena es 400) ----------
const DH = 400;
const TOP = 46; // lo de más arriba del cielo no se ve (así todo sale más grande)
const GROUND = 300; // donde empieza la acera
const WALK_Y = 322; // por donde se anda
const ROAD = 340; // donde empieza la carretera
const LOT = 220; // ancho de cada solar
const START = 170; // margen a la izquierda

let WD = null;
let lastPlace = 'home'; // al volver al barrio apareces en la puerta del último sitio

// ---------- arrancar y parar ----------
// opts: { places, S, season, weather, hour(), friends, onEnter(p), onAnimal(kind), onFriend(f), fast }
export function startWorld(box, opts) {
  stopWorld();
  const cv = el('canvas', { className: 'tw-cv' });
  const hint = el('div', { className: 'tw-hint', textContent: '👆 Toca un sitio y vas andando' });
  box.replaceChildren(cv, hint);
  const places = opts.places;
  const lots = places.map((p, i) => ({ p, x: START + i * LOT, st: STYLE[p.id] || { kind: 'shop', h: 140 } }));
  const worldW = START + places.length * LOT + 220;
  const home = lots.find((l) => l.p.id === lastPlace) || lots[0];
  WD = {
    box, cv, g: cv.getContext('2d'), hint, opts, lots, worldW, season: opts.season.id, weather: opts.weather,
    me: { x: home.x + LOT / 2, tx: home.x + LOT / 2, dir: 1, speed: 260, go: null, enter: 0, step: 0 },
    camX: 0, free: false, t: 0, last: performance.now(), parts: [], animals: [], friends: [], cars: [], carT: 3, ptr: null, k: 1, vw: 0,
  };
  WD.camX = clampCam(WD.me.x - 300);
  makeAnimals();
  makeFriends();
  resize();
  WD.onResize = () => resize();
  addEventListener('resize', WD.onResize);
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', () => { if (WD) WD.ptr = null; });
  setTimeout(() => { if (WD) WD.hint.classList.add('off'); }, 4000);
  WD.raf = requestAnimationFrame(loop);
}

export function stopWorld() {
  if (!WD) return;
  cancelAnimationFrame(WD.raf);
  removeEventListener('resize', WD.onResize);
  WD = null;
}

// ir a un sitio (desde los botones de abajo)
export function walkToPlace(p) {
  if (!WD) return false;
  const lot = WD.lots.find((l) => l.p.id === p.id);
  if (!lot) return false;
  goLot(lot, true);
  return true;
}

function resize() {
  const r = WD.box.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  WD.dpr = dpr;
  WD.cw = r.width;
  WD.ch = r.height;
  WD.cv.width = Math.round(r.width * dpr);
  WD.cv.height = Math.round(r.height * dpr);
  // en vertical no se acerca tanto: se ven al menos dos sitios y arriba queda más cielo
  WD.k = Math.min(r.height / (DH - TOP), r.width / 430);
  WD.oy = Math.max(0, r.height - (DH - TOP) * WD.k);
  WD.vw = r.width / WD.k;
  WD.camX = clampCam(WD.camX);
}
function clampCam(x) { return Math.max(0, Math.min((WD?.worldW || 0) - (WD?.vw || 0), x)); }

// ---------- animales, vecinos y coches ----------
const ANIMALS = {
  gato: { e: '🐈', say: '¡Miau!', s: 30, speed: 22, snd: [880, 660] },
  perro: { e: '🐕', say: '¡Guau, guau!', s: 34, speed: 45, snd: [330, 300] },
  paloma: { e: '🐦', say: '¡Pío, pío!', s: 20, speed: 0, peck: true, snd: [1500, 1800] },
  pato: { e: '🦆', say: '¡Cuac, cuac!', s: 26, speed: 0, swim: true, snd: [420, 380] },
  patito: { e: '🐤', say: '¡Pío!', s: 18, speed: 0, swim: true, snd: [1400, 1600] },
  mariposa: { e: '🦋', say: '¡Qué bonita!', s: 20, fly: true, snd: [1200, 1500] },
  abeja: { e: '🐝', say: '¡Bzzz!', s: 16, fly: true, snd: [220, 230] },
  conejo: { e: '🐇', say: '¡Hop, hop!', s: 26, speed: 0, hop: true, snd: [1000, 1300] },
  ardilla: { e: '🐿️', say: '¡Mira, una ardilla!', s: 24, speed: 0, hop: true, snd: [1300, 1100] },
  erizo: { e: '🦔', say: '¡Un erizo!', s: 24, speed: 10, snd: [700, 900] },
  zorro: { e: '🦊', say: '¡Un zorrito!', s: 30, speed: 30, snd: [600, 800] },
  cangrejo: { e: '🦀', say: '¡Clac, clac!', s: 22, speed: 18, snd: [500, 700] },
  caracol: { e: '🐌', say: '¡Despacito!', s: 18, speed: 4, snd: [400, 500] },
  jirafa: { e: '🦒', say: '¡Qué alta!', s: 70, speed: 0, zoo: true, snd: [300, 400] },
  elefante: { e: '🐘', say: '¡Pruuu!', s: 56, speed: 0, zoo: true, snd: [150, 120] },
  mono: { e: '🐒', say: '¡Uh, uh, ah, ah!', s: 34, speed: 0, zoo: true, snd: [700, 1000] },
  pinguino: { e: '🐧', say: '¡Hola, pingüino!', s: 30, speed: 12, snd: [800, 600] },
};
export const ANIMAL_KINDS = Object.keys(ANIMALS);

function lotX(id) { const l = WD.lots.find((q) => q.p.id === id); return l ? l.x : null; }
function makeAnimals() {
  const A = WD.animals;
  const add = (kind, x, y = WALK_Y + 4, extra = {}) => { if (x != null) A.push({ kind, x, y, y0: y, vx: 0, dir: Math.random() < 0.5 ? -1 : 1, t: Math.random() * 10, jump: 0, ...extra }); };
  const s = WD.season;
  const W = WD.worldW;
  add('gato', W * 0.3, WALK_Y + 6);
  add('perro', W * 0.6, WALK_Y + 8);
  const park = lotX('park');
  if (park != null) {
    add('pato', park + 150, GROUND - 22);
    add('patito', park + 172, GROUND - 20);
    add('patito', park + 188, GROUND - 19);
    for (let i = 0; i < 3; i++) add('paloma', park + 40 + i * 22, WALK_Y + 10);
  }
  const zoo = lotX('zoo');
  if (zoo != null) { add('jirafa', zoo + 60, GROUND - 74); add('elefante', zoo + 160, GROUND - 40); add('mono', zoo + 110, GROUND - 150); }
  const beach = lotX('beach');
  if (beach != null && s !== 'invierno') add('cangrejo', beach + 120, WALK_Y - 4);
  const dogs = lotX('dogs');
  if (dogs != null) { add('perro', dogs + 70, GROUND - 14, { pen: [dogs + 20, dogs + 200] }); add('perro', dogs + 150, GROUND - 12, { pen: [dogs + 20, dogs + 200] }); }
  if (s === 'primavera') { for (let i = 0; i < 4; i++) add('mariposa', Math.random() * W, 200 + Math.random() * 60); add('conejo', W * 0.15); add('caracol', W * 0.45, WALK_Y + 10); }
  if (s === 'verano') { for (let i = 0; i < 3; i++) add('mariposa', Math.random() * W, 200 + Math.random() * 60); for (let i = 0; i < 3; i++) add('abeja', Math.random() * W, 230 + Math.random() * 40); }
  if (s === 'otono') { add('ardilla', W * 0.2, WALK_Y + 2); add('ardilla', W * 0.72, WALK_Y + 4); add('erizo', W * 0.5, WALK_Y + 10); }
  if (s === 'invierno') { add('conejo', W * 0.25); add('zorro', W * 0.8, WALK_Y + 8); add('pinguino', (lotX('icecream') ?? W * 0.5) + 40, WALK_Y + 8); }
  for (const a of A) {
    const d = ANIMALS[a.kind];
    if (d.speed) a.vx = d.speed * a.dir;
  }
}
function makeFriends() {
  const fr = WD.opts.friends.slice(0, 2);
  fr.forEach((f, i) => WD.friends.push({ f, x: WD.worldW * (0.35 + i * 0.3), tx: 0, dir: 1, wait: 1 + i * 2, hello: 0, step: 0 }));
}
function spawnCar() {
  const s = WD.season;
  const types = ['car', 'car', 'bus', 'car', s === 'verano' ? 'icecream' : s === 'invierno' ? 'plough' : 'van'];
  const dir = Math.random() < 0.5 ? 1 : -1;
  const kind = types[Math.floor(Math.random() * types.length)];
  const col = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043'][Math.floor(Math.random() * 6)];
  const x = dir > 0 ? WD.camX - 200 : WD.camX + WD.vw + 200;
  WD.cars.push({ kind, col, dir, x, y: dir > 0 ? 388 : 368, v: (kind === 'bus' ? 110 : 150) * dir, honk: 0 });
}

// ---------- bucle ----------
function loop(now) {
  if (!WD) return;
  WD.raf = requestAnimationFrame(loop);
  // solo mientras se ve el barrio (si deja de verse un rato, se para)
  if (!WD.box.isConnected || WD.box.offsetParent === null) {
    WD.hidden = (WD.hidden || 0) + 1;
    if (WD.hidden > 180) stopWorld();
    return;
  }
  WD.hidden = 0;
  if (Math.abs(WD.box.clientWidth - WD.cw) > 1 || Math.abs(WD.box.clientHeight - WD.ch) > 1) resize();
  const dt = Math.min(0.05, (now - WD.last) / 1000);
  WD.last = now;
  if (document.hidden) return;
  WD.t += dt;
  update(dt);
  if (!WD) return; // ha entrado en un sitio
  draw();
}

function update(dt) {
  const me = WD.me;
  // andar hacia el destino
  const dx = me.tx - me.x;
  if (Math.abs(dx) > 2) {
    const v = Math.min(Math.abs(dx), me.speed * dt);
    me.x += Math.sign(dx) * v;
    me.dir = Math.sign(dx);
    me.step += dt * (me.speed > 300 ? 13 : 9);
    WD.free = false;
  } else if (me.go && !me.enter) {
    me.enter = 0.45;
    tone(520, 0.06, 'triangle');
    tone(780, 0.08, 'triangle', 0.08);
  }
  if (me.enter && !me.go) me.enter = 0;
  if (me.enter) {
    me.enter -= dt;
    if (me.enter <= 0) {
      const p = me.go.p;
      me.go = null;
      me.enter = 0;
      lastPlace = p.id;
      WD.opts.onEnter(p);
      return;
    }
  }
  // cámara: sigue al personaje (salvo si estás mirando arrastrando)
  if (!WD.free && !WD.ptr?.drag) {
    const want = clampCam(me.x - WD.vw * 0.42);
    WD.camX += (want - WD.camX) * Math.min(1, dt * 4);
  }
  // animales
  for (const a of WD.animals) {
    const d = ANIMALS[a.kind];
    a.t += dt;
    if (a.jump > 0) a.jump = Math.max(0, a.jump - dt);
    if (d.fly) {
      a.x += Math.sin(a.t * 0.7) * 30 * dt + a.dir * 12 * dt;
      a.y = a.y0 + Math.sin(a.t * 2.1) * 22;
      if (a.x < 0 || a.x > WD.worldW) a.dir *= -1;
      continue;
    }
    if (d.hop) {
      if (a.t % 3 < 0.5) a.x += a.dir * 70 * dt;
      if (Math.random() < dt * 0.15) a.dir *= -1;
    } else if (d.speed) {
      const lo = a.pen ? a.pen[0] : 60;
      const hi = a.pen ? a.pen[1] : WD.worldW - 60;
      if (a.rest > 0) a.rest -= dt;
      else a.x += a.vx * dt * (a.pen ? 1.6 : 1);
      if (a.x < lo || a.x > hi) { a.vx = -a.vx; a.dir = Math.sign(a.vx); a.x = Math.max(lo, Math.min(hi, a.x)); }
      if (!a.rest && Math.random() < dt * 0.12) a.rest = 1 + Math.random() * 2;
    }
  }
  // vecinos que pasean
  for (const f of WD.friends) {
    if (f.hello > 0) { f.hello -= dt; continue; }
    if (f.wait > 0) { f.wait -= dt; if (f.wait <= 0) f.tx = 120 + Math.random() * (WD.worldW - 240); continue; }
    const d = f.tx - f.x;
    if (Math.abs(d) < 3) { f.wait = 2 + Math.random() * 4; continue; }
    f.dir = Math.sign(d);
    f.x += f.dir * Math.min(Math.abs(d), 70 * dt);
    f.step += dt * 8;
  }
  // coches
  WD.carT -= dt;
  if (WD.carT <= 0) { WD.carT = 5 + Math.random() * 7; spawnCar(); }
  for (const c of WD.cars) { c.x += c.v * dt; if (c.honk > 0) c.honk -= dt; }
  WD.cars = WD.cars.filter((c) => c.x > WD.camX - 400 && c.x < WD.camX + WD.vw + 400);
  // partículas del tiempo y de la estación
  seasonParticles(dt);
}

function seasonParticles(dt) {
  const s = WD.season;
  const w = WD.weather;
  const P = WD.parts;
  const n = w === 'rain' ? 60 : w === 'snow' || s === 'invierno' ? 18 : s === 'otono' ? 4 : s === 'primavera' ? 3 : 0;
  for (let i = 0; i < n * dt; i++) {
    const kind = w === 'rain' ? 'rain' : w === 'snow' || s === 'invierno' ? 'snow' : s === 'otono' ? 'leaf' : 'petal';
    P.push({ kind, x: WD.camX + Math.random() * (WD.vw + 100) - 50, y: TOP - 10, vx: kind === 'rain' ? -40 : (Math.random() - 0.5) * 30, vy: kind === 'rain' ? 420 : kind === 'snow' ? 40 + Math.random() * 30 : 35 + Math.random() * 20, t: 0, r: 2 + Math.random() * 3, ph: Math.random() * 6, col: kind === 'leaf' ? ['#ff9800', '#e65100', '#fbc02d', '#a1887f'][Math.floor(Math.random() * 4)] : '#f8bbd0' });
  }
  for (const q of P) {
    q.t += dt;
    q.x += (q.vx + (q.kind === 'leaf' || q.kind === 'petal' ? Math.sin(q.t * 2 + q.ph) * 40 : q.kind === 'snow' ? Math.sin(q.t + q.ph) * 12 : 0)) * dt;
    q.y += q.vy * dt;
  }
  WD.parts = P.filter((q) => q.y < (q.kind === 'fx' ? 9999 : DH) && q.t < (q.life || 12));
}

// ---------- tocar y arrastrar ----------
function toWorld(e) {
  const r = WD.cv.getBoundingClientRect();
  const sx = e.clientX - r.left;
  const sy = e.clientY - r.top;
  return { sx, sy, x: sx / WD.k + WD.camX, y: (sy - WD.oy) / WD.k + TOP };
}
function onDown(e) {
  if (!WD) return;
  const p = toWorld(e);
  WD.ptr = { sx: p.sx, sy: p.sy, cam: WD.camX, drag: false };
}
function onMove(e) {
  if (!WD || !WD.ptr) return;
  const p = toWorld(e);
  const dx = p.sx - WD.ptr.sx;
  if (!WD.ptr.drag && Math.abs(dx) > 8) WD.ptr.drag = true;
  if (WD.ptr.drag) { WD.camX = clampCam(WD.ptr.cam - dx / WD.k); WD.free = true; }
}
function onUp(e) {
  if (!WD || !WD.ptr) return;
  const drag = WD.ptr.drag;
  WD.ptr = null;
  if (drag) return;
  tap(toWorld(e));
}
function tap(p) {
  WD.hint.classList.add('off');
  // animales
  for (const a of WD.animals) {
    const d = ANIMALS[a.kind];
    const ay = a.y - d.s * 0.5;
    if (Math.abs(p.x - a.x) < d.s * 0.8 + 8 && Math.abs(p.y - ay) < d.s * 0.8 + 8) { petAnimal(a); return; }
  }
  // vecinos
  for (const f of WD.friends) {
    if (Math.abs(p.x - f.x) < 26 && p.y > WALK_Y - 125 && p.y < WALK_Y + 10) { greet(f); return; }
  }
  // coches
  for (const c of WD.cars) {
    if (Math.abs(p.x - c.x) < 60 && p.y > c.y - 45 && p.y < c.y + 5) { honk(c); return; }
  }
  // edificios
  for (const l of WD.lots) {
    const h = (l.st.h || 140) + 60;
    if (p.x > l.x + 15 && p.x < l.x + LOT - 15 && p.y > GROUND - h && p.y < GROUND + 6) { goLot(l, false); return; }
  }
  // andar por la acera
  if (p.y > GROUND - 30) {
    WD.me.go = null;
    WD.me.enter = 0;
    walk(Math.max(40, Math.min(WD.worldW - 40, p.x)), false);
    WD.parts.push({ kind: 'fx', x: p.x, y: Math.max(WALK_Y, Math.min(ROAD, p.y)), t: 0, life: 0.5, vx: 0, vy: 0 });
  }
}
function walk(x, fast) {
  const me = WD.me;
  const dist = Math.abs(x - me.x);
  me.tx = x;
  me.speed = Math.max(260, dist / (fast ? 1.1 : 2));
  WD.free = false;
}
function goLot(l, fast) {
  const me = WD.me;
  me.go = l;
  me.enter = 0;
  tone(800, 0.06, 'triangle');
  if (WD.opts.fast || window.__townFast) { me.x = l.x + LOT / 2; me.tx = me.x; me.enter = 0.01; return; }
  walk(l.x + LOT / 2, fast);
}
function petAnimal(a) {
  const d = ANIMALS[a.kind];
  a.jump = 0.5;
  a.rest = 1.5;
  tone(d.snd[0], 0.12, 'triangle', 0, 0.07, d.snd[1]);
  tone(d.snd[1], 0.12, 'triangle', 0.14, 0.06, d.snd[0]);
  say(d.say);
  floatHeart(a.x, a.y - d.s - 10, d.say);
  WD.opts.onAnimal?.(a.kind);
}
function greet(f) {
  f.hello = 2.2;
  const me = WD.me;
  if (Math.abs(me.x - f.x) > 70) walk(f.x + (me.x < f.x ? -60 : 60), false);
  [784, 988].forEach((q, i) => tone(q, 0.08, 'triangle', i * 0.1));
  const line = `¡Hola, ${WD.opts.S.av.name || 'amigo'}!`;
  say(`${f.f.name}: ${line}`);
  floatHeart(f.x, WALK_Y - 140, line);
  WD.opts.onFriend?.(f.f);
}
function honk(c) {
  if (c.honk > 0) return;
  c.honk = 0.6;
  tone(440, 0.12, 'square', 0, 0.04); tone(440, 0.12, 'square', 0.18, 0.04);
  floatHeart(c.x, c.y - 60, c.kind === 'icecream' ? '¡Helados!' : '¡Pi, pi!');
}
function floatHeart(x, y, text) {
  WD.parts.push({ kind: 'txt', x, y, vx: 0, vy: -40, t: 0, life: 1.4, text });
  for (let i = 0; i < 5; i++) WD.parts.push({ kind: 'heart', x: x + (Math.random() - 0.5) * 30, y: y + 10, vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 30, t: 0, life: 1 });
}

// ---------- dibujo ----------
const SEASON_ART = {
  primavera: { grass: '#a5d6a7', hill: '#81c784', hill2: '#a5d6a7', tree: ['#66bb6a', '#f8bbd0'], sky: 1 },
  verano: { grass: '#9ccc65', hill: '#7cb342', hill2: '#aed581', tree: ['#43a047', '#66bb6a'], sky: 1.05 },
  otono: { grass: '#c5b358', hill: '#d4a056', hill2: '#e6b866', tree: ['#ff9800', '#e65100', '#fbc02d'], sky: 0.95 },
  invierno: { grass: '#f5f7fa', hill: '#e3eaf2', hill2: '#f5f7fa', tree: null, sky: 0.9 },
};
function skyCols() {
  const h = WD.opts.hour();
  const bad = WD.weather === 'rain' || (WD.weather === 'snow');
  if (h >= 20 || h < 6) return ['#1a237e', '#3949ab'];
  if (h >= 18) return ['#ff8a65', '#ffcc80'];
  if (h < 8) return ['#ffab91', '#ffe0b2'];
  if (bad) return ['#90a4ae', '#cfd8dc'];
  return WD.season === 'invierno' ? ['#81d4fa', '#e1f5fe'] : ['#4fc3f7', '#e1f5fe'];
}

function draw() {
  const g = WD.g;
  const k = WD.k;
  const t = WD.t;
  const art = SEASON_ART[WD.season];
  g.setTransform(WD.dpr * k, 0, 0, WD.dpr * k, 0, (WD.oy - TOP * k) * WD.dpr);
  const skyTop = TOP - WD.oy / k;
  const vw = WD.vw;
  const cam = WD.camX;
  // cielo
  const [c0, c1] = skyCols();
  const sky = g.createLinearGradient(0, skyTop, 0, GROUND);
  sky.addColorStop(0, c0); sky.addColorStop(1, c1);
  g.fillStyle = sky; g.fillRect(0, skyTop, vw, GROUND - skyTop);
  const h = WD.opts.hour();
  const night = h >= 20 || h < 6;
  if (night) {
    g.fillStyle = '#fffde7'; g.beginPath(); g.arc(vw * 0.82, 90, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = c0; g.beginPath(); g.arc(vw * 0.82 + 9, 84, 19, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 30; i++) { const x = (i * 137.5) % vw; const y = TOP + (i * 53) % 150; if (Math.sin(t * 2 + i) > -0.3) { g.fillStyle = '#fff'; g.fillRect(x, y, 2, 2); } }
  } else if (WD.weather === 'sun' || !WD.weather) {
    const sx = vw * 0.15 + ((h - 7) / 13) * vw * 0.7;
    const sy = 120 - Math.sin(((h - 7) / 13) * Math.PI) * 45;
    g.fillStyle = 'rgba(255,241,118,0.35)'; g.beginPath(); g.arc(sx, sy, 38 + Math.sin(t * 2) * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffee58'; g.beginPath(); g.arc(sx, sy, 24, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 5; i++) {
    const x = ((i * 260 + t * 8 - cam * 0.15) % (vw + 300) + vw + 300) % (vw + 300) - 150;
    K.cloud(g, x, TOP + 30 + (i % 3) * 28, 34 + (i % 2) * 10, WD.weather === 'rain' ? 0.85 : 0.8);
  }
  // pájaros que cruzan el cielo
  if (!night && WD.weather !== 'rain') {
    g.strokeStyle = 'rgba(55,71,79,0.7)'; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = ((t * 40 + i * 60) % (vw + 200)) - 100;
      const by = TOP + 60 + i * 14 + Math.sin(t * 2 + i) * 6;
      const fl = Math.sin(t * 10 + i) * 4;
      g.beginPath(); g.moveTo(bx - 8, by - fl); g.quadraticCurveTo(bx - 4, by - 4, bx, by); g.quadraticCurveTo(bx + 4, by - 4, bx + 8, by - fl); g.stroke();
    }
  }
  // colinas lejanas
  hills(g, vw, cam * 0.3, 210, 26, art.hill, 0.008);
  hills(g, vw, cam * 0.5, 240, 18, art.hill2, 0.012);
  // árboles del fondo
  for (let i = 0; i < 40; i++) {
    const x = i * 120 - (cam * 0.7) % 120 - 60;
    if (x < -60 || x > vw + 60) continue;
    const ix = Math.floor((cam * 0.7) / 120) + i;
    bgTree(g, x, GROUND - 6, 36 + (ix % 3) * 8, ix);
  }
  // hierba detrás de los edificios
  g.fillStyle = art.grass; g.fillRect(0, GROUND - 26, vw, 26);
  g.save();
  g.translate(-cam, 0);
  // solares visibles
  for (const l of WD.lots) {
    if (l.x + LOT < cam - 40 || l.x > cam + vw + 40) continue;
    drawLot(g, l, t);
  }
  // acera y carretera
  g.restore();
  drawStreet(g, vw, cam, t);
  g.save();
  g.translate(-cam, 0);
  // farolas y árboles entre solares
  for (let i = 0; i <= WD.lots.length; i++) {
    const x = START + i * LOT;
    if (x < cam - 80 || x > cam + vw + 80) continue;
    if (i % 2) streetTree(g, x, GROUND + 4, t, i); else lamp(g, x, GROUND + 6, night || h >= 19);
  }
  // gente y animales ordenados por profundidad
  const things = [];
  for (const a of WD.animals) things.push({ y: a.y, draw: () => drawAnimal(g, a, t) });
  for (const f of WD.friends) things.push({ y: WALK_Y - 2, draw: () => drawFriend(g, f, t) });
  things.push({ y: WALK_Y, draw: () => drawMe(g, t) });
  things.sort((a, b) => a.y - b.y).forEach((q) => q.draw());
  // coches (van por delante)
  for (const c of WD.cars) drawCar(g, c, t);
  // partículas
  for (const q of WD.parts) drawPart(g, q);
  g.restore();
  // de noche: oscuro con luces
  if (night || h >= 19) {
    const a = night ? 0.45 : (h - 19) * 0.3;
    g.fillStyle = `rgba(20,20,70,${a})`; g.fillRect(0, skyTop, vw, DH - skyTop);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(-cam, 0);
    for (let i = 0; i <= WD.lots.length; i += 2) {
      const x = START + i * LOT;
      if (x < cam - 80 || x > cam + vw + 80) continue;
      const gr = g.createRadialGradient(x, GROUND - 92, 0, x, GROUND - 92, 90);
      gr.addColorStop(0, 'rgba(255,224,130,0.45)'); gr.addColorStop(1, 'rgba(255,224,130,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, GROUND - 92, 90, 0, Math.PI * 2); g.fill();
    }
    for (const l of WD.lots) {
      if (l.x + LOT < cam || l.x > cam + vw || !l.st.h) continue;
      g.fillStyle = 'rgba(255,213,79,0.25)';
      g.fillRect(l.x + 45, GROUND - l.st.h + 25, LOT - 90, l.st.h - 60);
    }
    g.restore();
  }
}

function hills(g, vw, off, y, amp, col, f) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, GROUND);
  for (let x = 0; x <= vw + 10; x += 10) g.lineTo(x, y - Math.sin((x + off) * f) * amp - Math.sin((x + off) * f * 2.3) * amp * 0.4);
  g.lineTo(vw, GROUND);
  g.closePath();
  g.fill();
}

function bgTree(g, x, y, s, i) {
  const art = SEASON_ART[WD.season];
  g.globalAlpha = 0.55;
  if (!art.tree || (WD.season === 'invierno' && i % 2)) {
    // pino con nieve
    g.fillStyle = '#558b2f';
    g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.5, y); g.lineTo(x - s * 0.5, y); g.closePath(); g.fill();
    if (WD.season === 'invierno') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.2, y - s * 1.0); g.lineTo(x - s * 0.2, y - s * 1.0); g.closePath(); g.fill(); }
  } else {
    g.fillStyle = art.tree[i % art.tree.length];
    g.beginPath(); g.arc(x, y - s * 0.9, s * 0.55, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

function streetTree(g, x, y, t, i) {
  const art = SEASON_ART[WD.season];
  // tronco
  g.fillStyle = '#795548';
  g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 4, y - 70); g.lineTo(x + 4, y - 70); g.lineTo(x + 6, y); g.closePath(); g.fill();
  if (WD.season === 'invierno') {
    g.strokeStyle = '#6d4c41'; g.lineWidth = 3; g.lineCap = 'round';
    for (const [a, l] of [[-0.6, 40], [0.5, 36], [-0.2, 30], [0.9, 22], [-1, 24]]) { g.beginPath(); g.moveTo(x, y - 66); g.lineTo(x + Math.sin(a) * l, y - 66 - Math.cos(a) * l); g.stroke(); }
    g.fillStyle = '#ffffff';
    for (const [a, l] of [[-0.6, 40], [0.5, 36], [-0.2, 30]]) { g.beginPath(); g.ellipse(x + Math.sin(a) * l, y - 66 - Math.cos(a) * l, 8, 4, a, 0, Math.PI * 2); g.fill(); }
    return;
  }
  const sway = Math.sin(t * 1.2 + i) * 2;
  const cols = art.tree;
  const blobs = [[0, -95, 32], [-22, -80, 24], [22, -80, 24], [-12, -110, 22], [14, -108, 22]];
  blobs.forEach(([dx, dy, r], j) => { g.fillStyle = cols[j % cols.length === 0 ? 0 : j % cols.length]; g.beginPath(); g.arc(x + dx + sway, y + dy, r, 0, Math.PI * 2); g.fill(); });
  if (WD.season === 'primavera') for (let j = 0; j < 9; j++) { g.fillStyle = j % 2 ? '#f8bbd0' : '#ffffff'; g.beginPath(); g.arc(x - 26 + ((j * 23) % 52) + sway, y - 120 + ((j * 17) % 50), 4, 0, Math.PI * 2); g.fill(); }
  if (WD.season === 'verano' && i % 4 === 1) { g.fillStyle = '#e53935'; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x - 18 + j * 9 + sway, y - 88 + (j % 2) * 14, 4.5, 0, Math.PI * 2); g.fill(); } }
}

function lamp(g, x, y, on) {
  g.fillStyle = '#455a64';
  g.fillRect(x - 3, y - 110, 6, 110);
  g.fillRect(x - 10, y - 4, 20, 4);
  g.beginPath(); g.moveTo(x - 13, y - 110); g.lineTo(x + 13, y - 110); g.lineTo(x + 8, y - 126); g.lineTo(x - 8, y - 126); g.closePath(); g.fill();
  g.fillStyle = on ? '#fff59d' : '#eceff1';
  g.fillRect(x - 8, y - 110, 16, 10);
  if (WD.season === 'invierno') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 127, 11, 4, 0, 0, Math.PI * 2); g.fill(); }
}

function drawStreet(g, vw, cam, t) {
  const winter = WD.season === 'invierno';
  // acera
  g.fillStyle = '#e0e0e0'; g.fillRect(0, GROUND, vw, ROAD - GROUND);
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1;
  for (let x = -((cam) % 40); x < vw; x += 40) { g.beginPath(); g.moveTo(x, GROUND); g.lineTo(x, ROAD); g.stroke(); }
  g.fillStyle = '#bdbdbd'; g.fillRect(0, ROAD - 5, vw, 5);
  if (winter) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = -((cam) % 60); x < vw; x += 60) { g.beginPath(); g.ellipse(x + 20, GROUND + 3, 26, 5, 0, 0, Math.PI * 2); g.fill(); } }
  // carretera
  g.fillStyle = '#546e7a'; g.fillRect(0, ROAD, vw, DH - ROAD);
  g.fillStyle = '#fff9c4';
  for (let x = -((cam) % 70); x < vw; x += 70) g.fillRect(x, ROAD + 28, 36, 4);
  if (winter) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, ROAD, vw, 4); g.fillRect(0, DH - 6, vw, 6); }
}

// ---------- los sitios ----------
const STYLE = {
  home: { kind: 'house', h: 150 },
  kingdom: { kind: 'kingdom', h: 150 },
  beauty: { kind: 'shop', h: 140, awn: '#f48fb1', goods: ['💄', '💅', '👒'] },
  cakes: { kind: 'shop', h: 140, awn: '#ffb74d', goods: ['🎂', '🧁', '🍰'] },
  park: { kind: 'park', h: 120 },
  school: { kind: 'school', h: 175 },
  beach: { kind: 'beach', h: 110 },
  zoo: { kind: 'zoo', h: 150 },
  cinema: { kind: 'cinema', h: 165 },
  veg: { kind: 'veg', h: 100 },
  icecream: { kind: 'shop', h: 130, awn: '#f06292', goods: ['🍦', '🍨', '🍧'] },
  library: { kind: 'library', h: 160 },
  pets: { kind: 'shop', h: 135, awn: '#ffca28', goods: ['🐶', '🐱', '🐰'] },
  furniture: { kind: 'shop', h: 150, awn: '#29b6f6', goods: ['🛋️', '🪑', '🛏️'] },
  clothes: { kind: 'shop', h: 145, awn: '#ab47bc', goods: ['👗', '👕', '👟'] },
  super: { kind: 'shop', h: 140, awn: '#66bb6a', goods: ['🍎', '🥖', '🧀'] },
  bakery: { kind: 'shop', h: 140, awn: '#ec407a', goods: ['🧁', '🥐', '🍪'] },
  delivery: { kind: 'warehouse', h: 130 },
  garden: { kind: 'farm', h: 110 },
  dogs: { kind: 'dogpark', h: 110 },
};

function emo(g, e, x, y, s) {
  g.font = `${s}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(e, x, y);
}
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function dark(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
function sign(g, cx, y, p) {
  g.font = '900 15px system-ui, sans-serif';
  const text = `${p.emoji} ${p.name}`;
  const w = g.measureText(text).width + 22;
  g.fillStyle = 'rgba(0,0,0,0.12)'; rr(g, cx - w / 2 + 2, y + 3, w, 26, 13); g.fill();
  g.fillStyle = '#ffffff'; rr(g, cx - w / 2, y, w, 26, 13); g.fill();
  g.strokeStyle = dark(p.color, 0.75); g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#3e2723'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cx, y + 13.5);
  if (p.sub) {
    g.font = '800 12px system-ui, sans-serif';
    const sw = g.measureText(p.sub).width + 14;
    g.fillStyle = 'rgba(255,255,255,0.85)'; rr(g, cx - sw / 2, y + 29, sw, 18, 9); g.fill();
    g.fillStyle = '#5d4037'; g.fillText(p.sub, cx, y + 38.5);
  }
}
function door(g, cx, w, h, col = '#8d6e63') {
  g.fillStyle = col; rr(g, cx - w / 2, GROUND - h, w, h, [10, 10, 0, 0]); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(cx - w / 2 + 5, GROUND - h + 8, w - 10, h * 0.3);
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(cx + w * 0.3, GROUND - h * 0.45, 3, 0, Math.PI * 2); g.fill();
}
function windowBox(g, x, y, w, h, t, curtain = '#f48fb1') {
  g.fillStyle = '#fff'; rr(g, x - 3, y - 3, w + 6, h + 6, 5); g.fill();
  const gl = g.createLinearGradient(x, y, x + w, y + h);
  gl.addColorStop(0, '#b3e5fc'); gl.addColorStop(1, '#e1f5fe');
  g.fillStyle = gl; g.fillRect(x, y, w, h);
  g.fillStyle = curtain; g.fillRect(x, y, w * 0.22, h); g.fillRect(x + w * 0.78, y, w * 0.22, h);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
}
function snowCap(g, x, y, w) {
  if (WD.season !== 'invierno') return;
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(x, y);
  for (let i = 0; i <= 8; i++) g.lineTo(x + (i / 8) * w, y - 5 - (i % 2) * 3);
  g.lineTo(x + w, y + 3); g.lineTo(x, y + 3); g.closePath(); g.fill();
}
function flowersRow(g, x, w) {
  const s = WD.season;
  if (s === 'invierno') { g.fillStyle = '#fff'; g.fillRect(x, GROUND - 6, w, 6); return; }
  const set = s === 'otono' ? ['🍂', '🎃', '🍁'] : s === 'verano' ? ['🌻', '🌼', '🌺'] : ['🌷', '🌸', '🌼'];
  for (let i = 0; i < Math.floor(w / 22); i++) emo(g, set[i % set.length], x + 11 + i * 22, GROUND - 9, 15);
}

function drawLot(g, l, t) {
  const p = l.p;
  const st = l.st;
  const x = l.x;
  const cx = x + LOT / 2;
  const bw = 160;
  const bx = cx - bw / 2;
  const top = GROUND - st.h;
  const kind = st.kind;
  if (kind === 'house') {
    g.fillStyle = dark(p.color, 0.9); g.fillRect(bx + 118, top - 46, 16, 40);
    for (let i = 0; i < 3; i++) { const k2 = (t * 0.4 + i / 3) % 1; g.fillStyle = `rgba(236,239,241,${0.7 * (1 - k2)})`; g.beginPath(); g.arc(bx + 126 + Math.sin(k2 * 6) * 6, top - 50 - k2 * 40, 6 + k2 * 8, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = p.color; g.fillRect(bx + 8, top + 30, bw - 16, st.h - 30);
    g.fillStyle = '#a1887f'; g.beginPath(); g.moveTo(bx - 6, top + 34); g.lineTo(cx, top - 30); g.lineTo(bx + bw + 6, top + 34); g.closePath(); g.fill();
    g.strokeStyle = '#8d6e63'; g.lineWidth = 3; g.stroke();
    if (WD.season === 'invierno') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx - 6, top + 34); g.lineTo(cx, top - 30); g.lineTo(bx + bw + 6, top + 34); g.lineTo(bx + bw - 6, top + 36); g.lineTo(cx, top - 18); g.lineTo(bx + 6, top + 36); g.closePath(); g.fill(); }
    windowBox(g, bx + 22, top + 56, 34, 30, t);
    windowBox(g, bx + bw - 56, top + 56, 34, 30, t);
    door(g, cx, 34, 58, '#c62828');
    // buzón
    g.fillStyle = '#6d4c41'; g.fillRect(bx - 6, GROUND - 34, 4, 34);
    g.fillStyle = '#1e88e5'; rr(g, bx - 16, GROUND - 46, 24, 14, 6); g.fill();
    flowersRow(g, bx + 10, 44); flowersRow(g, bx + bw - 54, 44);
    sign(g, cx, top - 64, p);
    return;
  }
  if (kind === 'shop') {
    g.fillStyle = p.color; g.fillRect(bx, top, bw, st.h);
    g.fillStyle = dark(p.color, 0.85); g.fillRect(bx - 6, top - 10, bw + 12, 14);
    snowCap(g, bx - 6, top - 10, bw + 12);
    // escaparates con cosas
    for (const s of [-1, 1]) {
      const wx = cx + s * 50 - 26;
      windowBox(g, wx, GROUND - 64, 52, 44, t, 'rgba(0,0,0,0)');
      st.goods.forEach((e, i) => { if (i < 2) emo(g, s < 0 ? e : st.goods[(i + 1) % 3], wx + 14 + i * 24, GROUND - 34, 18); });
    }
    // toldo de rayas
    const aw = bw + 10;
    const ay = GROUND - 92;
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffffff' : st.awn; g.fillRect(bx - 5 + (i * aw) / 9, ay, aw / 9 + 0.5, 18); }
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffffff' : st.awn; g.beginPath(); g.arc(bx - 5 + (i + 0.5) * (aw / 9), ay + 18, aw / 18, 0, Math.PI); g.fill(); }
    door(g, cx, 34, 60, dark(p.color, 0.6));
    windowBox(g, cx - 18, top + 18, 36, 26, t);
    sign(g, cx, top - 46, p);
    return;
  }
  if (kind === 'school') {
    g.fillStyle = p.color; g.fillRect(bx, top + 30, bw, st.h - 30);
    g.fillStyle = dark(p.color, 0.8); g.beginPath(); g.moveTo(bx - 8, top + 34); g.lineTo(cx, top); g.lineTo(bx + bw + 8, top + 34); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, top + 20, 11, 0, Math.PI * 2); g.fill();
    const hh = WD.opts.hour();
    g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top + 20); g.lineTo(cx + Math.sin((hh % 12) / 12 * Math.PI * 2) * 6, top + 20 - Math.cos((hh % 12) / 12 * Math.PI * 2) * 6); g.moveTo(cx, top + 20); g.lineTo(cx, top + 11); g.stroke();
    g.fillStyle = '#8d6e63'; g.fillRect(cx - 14, top - 30, 28, 30);
    g.fillStyle = '#a1887f'; g.beginPath(); g.moveTo(cx - 20, top - 30); g.lineTo(cx, top - 50); g.lineTo(cx + 20, top - 30); g.closePath(); g.fill();
    emo(g, '🔔', cx, top - 16, 16);
    g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 14, top + 30); g.lineTo(bx + 14, top - 20); g.stroke();
    g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(bx + 14, top - 20); g.lineTo(bx + 14 + 20 + Math.sin(t * 4) * 3, top - 14); g.lineTo(bx + 14, top - 8); g.closePath(); g.fill();
    for (let i = 0; i < 3; i++) windowBox(g, bx + 14 + i * 50, top + 52, 32, 28, t, 'rgba(0,0,0,0)');
    door(g, cx, 40, 54, '#5d4037');
    snowCap(g, bx, top + 30, bw);
    sign(g, cx, top - 86, p);
    return;
  }
  if (kind === 'library') {
    g.fillStyle = '#eceff1'; g.fillRect(bx, top + 26, bw, st.h - 26);
    g.fillStyle = p.color; g.beginPath(); g.moveTo(bx - 10, top + 28); g.lineTo(cx, top - 6); g.lineTo(bx + bw + 10, top + 28); g.closePath(); g.fill();
    emo(g, '📚', cx, top + 14, 18);
    for (let i = 0; i < 5; i++) { g.fillStyle = '#fafafa'; g.fillRect(bx + 10 + i * 32, top + 34, 14, st.h - 50); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(bx + 20 + i * 32, top + 34, 4, st.h - 50); }
    g.fillStyle = '#bdbdbd'; g.fillRect(bx - 6, GROUND - 10, bw + 12, 10); g.fillRect(bx, GROUND - 18, bw, 8);
    door(g, cx, 30, 56, '#6d4c41');
    snowCap(g, bx - 10, top + 26, bw + 20);
    sign(g, cx, top - 40, p);
    return;
  }
  if (kind === 'cinema') {
    g.fillStyle = p.color; g.fillRect(bx, top, bw, st.h);
    g.fillStyle = '#4a148c'; rr(g, bx + 12, top + 18, bw - 24, 34, 8); g.fill();
    for (let i = 0; i < 14; i++) { const on = (Math.floor(t * 5) + i) % 2; g.fillStyle = on ? '#fff59d' : '#ffb300'; g.beginPath(); g.arc(bx + 18 + i * ((bw - 36) / 13), top + 16, 3, 0, Math.PI * 2); g.arc(bx + 18 + i * ((bw - 36) / 13), top + 54, 3, 0, Math.PI * 2); g.fill(); }
    g.font = '900 20px system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CINE', cx, top + 35);
    for (const s of [-1, 1]) { g.fillStyle = '#fff'; rr(g, cx + s * 52 - 18, GROUND - 92, 36, 50, 4); g.fill(); emo(g, s < 0 ? '🚀' : '🦖', cx + s * 52, GROUND - 67, 22); }
    door(g, cx, 40, 62, '#311b92');
    snowCap(g, bx, top, bw);
    sign(g, cx, top - 34, p);
    return;
  }
  if (kind === 'kingdom') {
    K.castle(g, cx + 40, GROUND - 40, 120, t);
    // arco de la parada
    g.strokeStyle = '#f06292'; g.lineWidth = 10; g.beginPath(); g.arc(cx - 20, GROUND - 60, 60, Math.PI, 0); g.stroke();
    g.fillStyle = '#f8bbd0'; g.fillRect(cx - 86, GROUND - 60, 12, 60); g.fillRect(cx + 34, GROUND - 60, 12, 60);
    for (let i = 0; i < 7; i++) K.heart(g, cx - 20 + Math.cos(Math.PI + (i / 6) * Math.PI) * 60, GROUND - 60 + Math.sin(Math.PI + (i / 6) * Math.PI) * 60, 6, i % 2 ? '#fff59d' : '#ffffff');
    K.carriage(g, cx - 30, GROUND - 2, 70, t * 0.2, () => {});
    K.horse(g, cx + 30, GROUND - 2, 42, t * 0.3, { plume: '#f06292', noShadow: true });
    if (Math.sin(t * 3) > 0.6) K.sparkle(g, cx + 60, GROUND - 120, 8, 1);
    sign(g, cx, GROUND - 190, p);
    return;
  }
  if (kind === 'park') {
    const art = SEASON_ART[WD.season];
    g.fillStyle = art.grass; g.fillRect(x + 10, GROUND - 40, LOT - 20, 40);
    // estanque
    g.fillStyle = WD.season === 'invierno' ? '#cfe8f5' : '#64b5f6'; g.beginPath(); g.ellipse(cx + 55, GROUND - 16, 52, 12, 0, 0, Math.PI * 2); g.fill();
    // columpio
    g.strokeStyle = '#8d6e63'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x + 24, GROUND - 4); g.lineTo(x + 44, GROUND - 96); g.lineTo(x + 84, GROUND - 96); g.lineTo(x + 104, GROUND - 4); g.stroke();
    const sw = Math.sin(t * 2) * 0.4;
    g.strokeStyle = '#616161'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + 64, GROUND - 96); g.lineTo(x + 64 + Math.sin(sw) * 60, GROUND - 96 + Math.cos(sw) * 60); g.stroke();
    g.fillStyle = '#e53935'; g.fillRect(x + 64 + Math.sin(sw) * 60 - 10, GROUND - 96 + Math.cos(sw) * 60, 20, 5);
    // valla
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 11; i++) g.fillRect(x + 10 + i * 19, GROUND - 22, 6, 22);
    g.fillRect(x + 10, GROUND - 16, LOT - 20, 4);
    if (WD.season === 'invierno') { emo(g, '⛄', cx - 10, GROUND - 26, 36); }
    else flowersRow(g, x + 12, 70);
    sign(g, cx, GROUND - 150, p);
    return;
  }
  if (kind === 'beach') {
    g.fillStyle = WD.season === 'invierno' ? '#90a4ae' : '#4fc3f7'; g.fillRect(x, GROUND - 70, LOT, 40);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const wx = x + ((i * 40 + t * 20) % LOT); g.beginPath(); g.arc(wx, GROUND - 48, 8, Math.PI, 0); g.stroke(); }
    g.fillStyle = '#ffe082'; g.beginPath(); g.moveTo(x, GROUND - 34); g.quadraticCurveTo(cx, GROUND - 46, x + LOT, GROUND - 34); g.lineTo(x + LOT, GROUND); g.lineTo(x, GROUND); g.closePath(); g.fill();
    if (WD.season !== 'invierno') {
      g.strokeStyle = '#8d6e63'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 40, GROUND - 6); g.lineTo(cx - 40, GROUND - 76); g.stroke();
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#ef5350'; g.beginPath(); g.moveTo(cx - 40, GROUND - 92); g.arc(cx - 40, GROUND - 76, 40, Math.PI + (i / 6) * Math.PI, Math.PI + ((i + 1) / 6) * Math.PI); g.closePath(); g.fill(); }
      emo(g, '🏖️', cx + 50, GROUND - 22, 28);
    }
    emo(g, '🌴', x + LOT - 24, GROUND - 60, 56);
    sign(g, cx, GROUND - 150, p);
    return;
  }
  if (kind === 'zoo') {
    // arco con letras
    g.fillStyle = '#6d4c41'; g.fillRect(x + 20, GROUND - 120, 14, 120); g.fillRect(x + LOT - 34, GROUND - 120, 14, 120);
    g.fillStyle = '#8bc34a'; rr(g, x + 14, GROUND - 140, LOT - 28, 30, 12); g.fill();
    g.font = '900 20px system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🌿 ZOO 🌿', cx, GROUND - 125);
    g.fillStyle = '#a1887f';
    for (let i = 0; i < 12; i++) g.fillRect(x + 36 + i * 13, GROUND - 46, 4, 46);
    g.fillRect(x + 36, GROUND - 40, LOT - 72, 4);
    sign(g, cx, GROUND - 180, p);
    return;
  }
  if (kind === 'veg') {
    g.fillStyle = WD.season === 'invierno' ? '#eceff1' : '#795548'; g.fillRect(x + 20, GROUND - 30, LOT - 40, 30);
    const crops = WD.season === 'invierno' ? [] : WD.season === 'otono' ? ['🎃', '🥕', '🎃'] : ['🥕', '🥬', '🍅', '🌽'];
    for (let i = 0; i < 7 && crops.length; i++) emo(g, crops[i % crops.length], x + 36 + i * 24, GROUND - 32 + Math.sin(t * 2 + i) * 1, 18);
    // espantapájaros
    g.strokeStyle = '#8d6e63'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, GROUND - 30); g.lineTo(cx, GROUND - 100); g.moveTo(cx - 26, GROUND - 78); g.lineTo(cx + 26, GROUND - 78); g.stroke();
    g.fillStyle = '#ffe082'; g.beginPath(); g.arc(cx, GROUND - 106, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#795548'; g.beginPath(); g.moveTo(cx - 16, GROUND - 112); g.lineTo(cx + 16, GROUND - 112); g.lineTo(cx, GROUND - 130); g.closePath(); g.fill();
    g.fillStyle = '#e53935'; g.fillRect(cx - 12, GROUND - 90, 24, 22);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 12; i++) g.fillRect(x + 18 + i * 16, GROUND - 26, 5, 26);
    sign(g, cx, GROUND - 170, p);
    return;
  }
  if (kind === 'warehouse') {
    g.fillStyle = '#90a4ae'; g.fillRect(bx, top, bw, st.h);
    g.fillStyle = '#78909c'; g.beginPath(); g.moveTo(bx - 6, top); g.quadraticCurveTo(cx, top - 26, bx + bw + 6, top); g.closePath(); g.fill();
    g.fillStyle = '#cfd8dc'; g.fillRect(cx - 50, GROUND - 76, 100, 76);
    g.strokeStyle = '#90a4ae'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(cx - 50, GROUND - 76 + i * 9.5); g.lineTo(cx + 50, GROUND - 76 + i * 9.5); g.stroke(); }
    emo(g, '📦', bx + 14, GROUND - 14, 22); emo(g, '📦', bx + 14, GROUND - 36, 22); emo(g, '📦', bx + bw - 14, GROUND - 14, 22);
    snowCap(g, bx - 6, top - 4, bw + 12);
    sign(g, cx, top - 52, p);
    return;
  }
  if (kind === 'farm') {
    g.fillStyle = '#a1887f'; g.fillRect(bx + 10, GROUND - 60, bw - 20, 60);
    g.fillStyle = '#d7ccc8'; g.fillRect(bx + 14, GROUND - 56, bw - 28, 8);
    ['🥕', '🍅', '🥔', '🥬', '🌽'].forEach((e, i) => emo(g, e, bx + 30 + i * 25, GROUND - 64, 20));
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#8bc34a'; g.fillRect(bx + (i * bw) / 6, GROUND - 112, bw / 6 + 0.5, 20); }
    g.fillStyle = '#6d4c41'; g.fillRect(bx + 4, GROUND - 112, 6, 112); g.fillRect(bx + bw - 10, GROUND - 112, 6, 112);
    snowCap(g, bx, GROUND - 112, bw);
    sign(g, cx, GROUND - 160, p);
    return;
  }
  if (kind === 'dogpark') {
    g.fillStyle = SEASON_ART[WD.season].grass; g.fillRect(x + 10, GROUND - 30, LOT - 20, 30);
    g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(x + 30, GROUND - 40); g.lineTo(x + 55, GROUND - 66); g.lineTo(x + 80, GROUND - 40); g.closePath(); g.fill();
    g.fillStyle = '#ffcc80'; g.fillRect(x + 34, GROUND - 40, 42, 36);
    g.fillStyle = '#5d4037'; g.beginPath(); g.arc(x + 55, GROUND - 14, 10, Math.PI, 0); g.fillRect(x + 45, GROUND - 14, 20, 10); g.fill();
    g.strokeStyle = '#8d6e63'; g.lineWidth = 3;
    for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(x + 12 + i * 21, GROUND); g.lineTo(x + 12 + i * 21, GROUND - 30); g.stroke(); }
    g.beginPath(); g.moveTo(x + 12, GROUND - 24); g.lineTo(x + LOT - 12, GROUND - 24); g.stroke();
    emo(g, '⚽', x + 150 + Math.sin(t * 3) * 20, GROUND - 10, 14);
    sign(g, cx, GROUND - 120, p);
  }
}

// ---------- personajes, animales y coches ----------
function drawMe(g, t) {
  const me = WD.me;
  const S = WD.opts.S;
  const walking = Math.abs(me.tx - me.x) > 2;
  const h = 118 * AV.ageHeight(S.av.age);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(me.x, WALK_Y, 22, 6, 0, 0, Math.PI * 2); g.fill();
  const dir = me.enter ? 'back' : walking ? (me.dir > 0 ? 'right' : 'left') : 'front';
  AV.drawAvatar(g, S.av, me.x, WALK_Y, 118, {
    pose: walking ? 'walk' : 'stand', step: me.step, dir, faceT: t, breath: t, blink: t % 3.3 < 0.12, mood: 'happy',
  });
  // flechita encima para saber quién eres
  const bob = Math.sin(t * 4) * 3;
  g.fillStyle = '#ff7043';
  g.beginPath(); g.moveTo(me.x - 8, WALK_Y - h - 18 + bob); g.lineTo(me.x + 8, WALK_Y - h - 18 + bob); g.lineTo(me.x, WALK_Y - h - 8 + bob); g.closePath(); g.fill();
}
function drawFriend(g, f, t) {
  const walking = f.wait <= 0 && f.hello <= 0;
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(f.x, WALK_Y - 2, 20, 5, 0, 0, Math.PI * 2); g.fill();
  AV.drawAvatar(g, f.f.av, f.x, WALK_Y - 2, 112, {
    pose: walking ? 'walk' : 'stand', step: f.step, dir: f.hello > 0 ? 'front' : walking ? (f.dir > 0 ? 'right' : 'left') : 'front',
    faceT: t, breath: t + f.x, blink: t % 3.1 < 0.12, mood: f.hello > 0 ? 'star' : 'happy', arms: f.hello > 0 ? 'wave' : undefined, armT: t, mouth: f.hello > 1.2 ? 'talk' : undefined,
  });
  g.font = '800 11px system-ui, sans-serif';
  const w = g.measureText(f.f.name).width + 12;
  g.fillStyle = 'rgba(255,255,255,0.85)'; rr(g, f.x - w / 2, WALK_Y + 2, w, 15, 7); g.fill();
  g.fillStyle = '#4a148c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.f.name, f.x, WALK_Y + 10);
}
function drawAnimal(g, a, t) {
  const d = ANIMALS[a.kind];
  let y = a.y;
  if (a.jump > 0) y -= Math.sin((a.jump / 0.5) * Math.PI) * 20;
  if (d.hop) y -= Math.max(0, Math.sin(a.t * 6)) * (a.t % 3 < 0.5 ? 10 : 0);
  if (d.peck) y += Math.max(0, Math.sin(a.t * 5 + a.x)) * 3;
  if (d.swim) y += Math.sin(a.t * 2 + a.x) * 1.5;
  const moving = d.fly || (d.speed && !a.rest) || d.hop;
  g.save();
  g.translate(a.x, y - d.s * 0.45);
  if ((a.dir > 0) && moving) g.scale(-1, 1); // los emojis miran a la izquierda
  if (!d.fly && !d.zoo) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(0, d.s * 0.45, d.s * 0.4, d.s * 0.1, 0, 0, Math.PI * 2); g.fill(); }
  emo(g, d.e, 0, 0, d.s);
  g.restore();
}
function drawCar(g, c, t) {
  const x = c.x;
  const y = c.y;
  g.save();
  g.translate(x, y);
  g.scale(c.dir, 1);
  const body = c.kind === 'bus' ? '#ffca28' : c.kind === 'icecream' ? '#f8bbd0' : c.kind === 'plough' ? '#ff9800' : c.kind === 'van' ? '#eceff1' : c.col;
  const L = c.kind === 'bus' ? 130 : c.kind === 'car' ? 76 : 96;
  const H = c.kind === 'car' ? 26 : 40;
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 2, L * 0.5, 5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = body; rr(g, -L / 2, -H - 6, L, H, 9); g.fill();
  if (c.kind === 'car') { g.beginPath(); g.moveTo(-L * 0.28, -H - 4); g.lineTo(-L * 0.18, -H - 22); g.lineTo(L * 0.2, -H - 22); g.lineTo(L * 0.32, -H - 4); g.closePath(); g.fill(); g.fillStyle = '#b3e5fc'; g.beginPath(); g.moveTo(-L * 0.2, -H - 6); g.lineTo(-L * 0.13, -H - 19); g.lineTo(L * 0.17, -H - 19); g.lineTo(L * 0.25, -H - 6); g.closePath(); g.fill(); }
  else { g.fillStyle = '#b3e5fc'; for (let i = 0; i < (c.kind === 'bus' ? 5 : 2); i++) g.fillRect(-L / 2 + 10 + i * 23, -H, 17, 13); }
  if (c.kind === 'icecream') emo(g, '🍦', 10, -H - 14, 20);
  if (c.kind === 'plough') { g.fillStyle = '#607d8b'; g.beginPath(); g.moveTo(L / 2, -4); g.lineTo(L / 2 + 16, 0); g.lineTo(L / 2, -24); g.closePath(); g.fill(); }
  if (c.kind === 'van') emo(g, '📦', 0, -H + 10, 14);
  g.fillStyle = '#fff59d'; g.fillRect(L / 2 - 5, -H + 4, 5, 6);
  for (const wx of [-L * 0.3, L * 0.3]) {
    g.fillStyle = '#263238'; g.beginPath(); g.arc(wx, -4, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b0bec5'; g.beginPath(); g.arc(wx, -4, 4, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function drawPart(g, q) {
  if (q.kind === 'snow') { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(q.x, q.y, q.r, 0, Math.PI * 2); g.fill(); return; }
  if (q.kind === 'rain') { g.strokeStyle = 'rgba(179,229,252,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 3, q.y + 12); g.stroke(); return; }
  if (q.kind === 'leaf' || q.kind === 'petal') {
    g.save(); g.translate(q.x, q.y); g.rotate(q.t * 2 + q.ph);
    g.fillStyle = q.col; g.beginPath(); g.ellipse(0, 0, q.r * (q.kind === 'leaf' ? 2 : 1.4), q.r * 0.8, 0, 0, Math.PI * 2); g.fill();
    g.restore(); return;
  }
  const a = 1 - q.t / q.life;
  if (q.kind === 'fx') { g.strokeStyle = `rgba(255,112,67,${a})`; g.lineWidth = 3; g.beginPath(); g.ellipse(q.x, q.y, 18 * (1 - a) + 6, 6 * (1 - a) + 2, 0, 0, Math.PI * 2); g.stroke(); return; }
  if (q.kind === 'heart') { q.vy += 40 * (1 / 60); g.globalAlpha = a; K.heart(g, q.x, q.y, 6, '#ec407a'); g.globalAlpha = 1; return; }
  if (q.kind === 'txt') {
    g.globalAlpha = Math.min(1, a * 2);
    g.font = '900 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.strokeText(q.text, q.x, q.y);
    g.fillStyle = '#4a148c'; g.fillText(q.text, q.x, q.y);
    g.globalAlpha = 1;
  }
}

// para las pruebas
if (typeof window !== 'undefined') window.__world = () => WD;

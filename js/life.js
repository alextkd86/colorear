// 🏡 Mi Vida: crear un personaje y cuidarlo en su casa (comer, dormir, ducharse, divertirse...).
// Pensado para niños: nadie enferma, el dinero nunca baja de 0 y siempre hay algo gratis para comer.
import { db } from './db.js';
import { $, el, show, profile, tone, say, showPicker, NOTES } from './common.js';
import * as AV from './life-avatar.js';
import { TYPES, STUDIO, drawRoom, drawLowWalls } from './life-furniture.js';
import { JOBS, startJob, stopJob, levelFromShifts } from './life-jobs.js';

const NEEDS = [
  { id: 'hunger', name: 'Comida', emoji: '🍔', decay: 6, sleep: 2, say: '¡Tengo hambre!' },
  { id: 'energy', name: 'Energía', emoji: '⚡', decay: 4.5, sleep: 0, say: '¡Qué sueño tengo!' },
  { id: 'hygiene', name: 'Limpieza', emoji: '🛁', decay: 3.5, sleep: 1, say: '¡Necesito una ducha!' },
  { id: 'fun', name: 'Diversión', emoji: '🎈', decay: 5, sleep: 0, say: '¡Me aburro!' },
  { id: 'social', name: 'Amigos', emoji: '💬', decay: 3.5, sleep: 0.5, say: '¡Quiero hablar con alguien!' },
];
const GAME_MIN_PER_SEC = 2; // 1 minuto del juego = medio segundo real (un día = 12 minutos)
const START_MONEY = 200;
const H_TILES = 11.1; // alto del dibujo en casillas
const NAMES = ['Leo', 'Sol', 'Nico', 'Luna', 'Teo', 'Vera', 'Max', 'Mía', 'Dani', 'Alba'];
// Distancia vertical (en casillas) que ocupa cada mueble por encima de su sitio, para tocarlo.
const TALL = { bed: 0.9, nightstand: 1.3, bookshelf: 1.8, sofa: 0.8, plant: 0.9, shower: 1.4, tv: 1.2, fridge: 1.7, stove: 0.8, sink: 0.8, table: 0.8, chair: 0.8, desk: 1.3, door: 0, rug: 0 };

let S = null; // partida guardada
let G = null; // estado mientras se juega
const saveKey = () => `life|${profile().id}`;

export function initLife() {
  $('#go-life').onclick = openEntry;
  $('#life-back').onclick = leaveGame;
  $('#lc-back').onclick = () => openEntry();
  $('#lc-random').onclick = () => { CR.av = { ...AV.randomAvatar(), name: CR.av.name }; tone(880, 0.08, 'triangle'); renderCreator(); };
  $('#lc-go').onclick = finishCreator;
  $('#life-speed').onclick = toggleSpeed;
  $('#life-auto').onclick = toggleAuto;
  $('#life-phone').onclick = () => openPhone();
  $('#life-work').onclick = () => openJobs();
  $('#life-stop').onclick = () => { cancelAll(); G.idle = 0; };
  window.addEventListener('resize', () => { if (G) resize(); });
  window.__life = () => ({ S, G });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G) save(); });
}

// ---------- entrada ----------
async function openEntry() {
  stopGame();
  S = await db.get('kv', saveKey());
  if (!S) { openCreator('new'); return; }
  migrate(S);
  showPicker({
    title: '🏡 Mi Vida',
    sections: [{
      title: `La vida de ${S.av.name}`,
      kind: 'tiles',
      items: [
        { emoji: '🏡', label: `Seguir con ${S.av.name}`, color: '#c8e6c9', onClick: openGame },
        { emoji: '🪞', label: 'Cambiar aspecto', color: '#f8bbd0', onClick: () => openCreator('edit') },
        { emoji: '🌱', label: 'Empezar otra vida', color: '#fff9c4', onClick: askNewLife },
      ],
    }],
  });
}

async function askNewLife() {
  const r = await dialog({
    text: `¿Empezar otra vida? Se borrará la vida de ${S.av.name}.`,
    buttons: [{ label: 'No', value: false }, { label: 'Sí, empezar', value: true, danger: true }],
  });
  if (r) openCreator('new');
}

function dialog({ text, buttons }) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    $('#dlg-text').textContent = text;
    $('#dlg-input').hidden = true;
    $('#dlg-buttons').replaceChildren(...buttons.map((b) => {
      const btn = el('button', { className: `big-btn ${b.danger ? 'danger' : ''}`, textContent: b.label });
      btn.onclick = () => { box.hidden = true; resolve(b.value); };
      return btn;
    }));
    box.hidden = false;
  });
}

function newLife(av) {
  return {
    v: 1,
    av,
    t: 8 * 60, // día 1, 08:00
    money: START_MONEY,
    needs: { hunger: 80, energy: 90, hygiene: 85, fun: 70, social: 70 },
    food: 6,
    lights: false,
    plantWater: 80,
    auto: true,
    plate: null,
    pending: [],
    jobs: {},
  };
}

function migrate(s) {
  const d = newLife(s.av);
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
}

function save() {
  if (!S) return;
  S.savedAt = Date.now();
  db.put('kv', S, saveKey());
}

// ---------- creador de personaje ----------
const CR = { mode: 'new', av: null, tab: 0 };
const CR_TABS = [
  { icon: '🙂', name: 'Tú', kind: 'me' },
  { icon: '🎨', name: 'Piel', colors: AV.SKINS, key: 'skin' },
  { icon: '💇', name: 'Pelo', opts: AV.HAIR_STYLES, optKey: 'hair', colors: AV.HAIR_COLORS, key: 'hairColor' },
  { icon: '👀', name: 'Ojos', colors: AV.EYE_COLORS, key: 'eyes' },
  { icon: '👕', name: 'Ropa', opts: AV.TOPS, optKey: 'top', colors: AV.CLOTH_COLORS, key: 'topColor' },
  { icon: '👖', name: 'Abajo', opts: AV.BOTTOMS, optKey: 'bottom', colors: AV.CLOTH_COLORS, key: 'bottomColor' },
  { icon: '👟', name: 'Zapatos', colors: AV.CLOTH_COLORS, key: 'shoes' },
  { icon: '🎀', name: 'Extras', opts: AV.ACCESSORIES, optKey: 'acc', colors: AV.CLOTH_COLORS, key: 'accColor' },
];

function openCreator(mode) {
  stopGame();
  CR.mode = mode;
  CR.tab = 0;
  CR.av = mode === 'edit' && S ? { ...S.av } : AV.defaultAvatar(profile().fav === 'luchadores' ? 'chico' : 'chica');
  $('#lc-title').textContent = mode === 'edit' ? 'Tu aspecto' : 'Tu personaje';
  $('#lc-go').textContent = mode === 'edit' ? '✅ ¡Listo!' : '🏡 ¡A vivir!';
  renderCreator();
  show('life-create');
  if (mode === 'new') say('¡Crea tu personaje!');
}

function renderCreator() {
  const av = CR.av;
  AV.drawPortrait($('#lc-canvas'), av);
  const tabs = $('#lc-tabs');
  tabs.replaceChildren(...CR_TABS.map((t, i) => {
    const b = el('button', { className: `cr-tab ${i === CR.tab ? 'active' : ''}` },
      el('span', { className: 'cr-tab-icon', textContent: t.icon }),
      el('span', { className: 'cr-tab-name', textContent: t.name }));
    b.onclick = () => { CR.tab = i; tone(700, 0.06, 'triangle'); renderCreator(); };
    return b;
  }));
  const t = CR_TABS[CR.tab];
  const opts = $('#lc-options');
  const cols = $('#lc-colors');
  if (t.kind === 'me') {
    const name = el('input', { className: 'lc-name', type: 'text', maxLength: 12, placeholder: 'Nombre', value: av.name || '', autocomplete: 'off' });
    name.oninput = () => { av.name = name.value.trim(); };
    const gb = (g, label) => {
      const b = el('button', { className: `cr-opt ${av.gender === g ? 'active' : ''}`, textContent: label });
      b.onclick = () => {
        const d = AV.defaultAvatar(g);
        Object.assign(av, { gender: g, hair: d.hair, top: d.top, bottom: d.bottom, acc: d.acc });
        tone(g === 'chica' ? 760 : 520, 0.1, 'triangle');
        renderCreator();
      };
      return b;
    };
    opts.replaceChildren(gb('chico', '👦 Chico'), gb('chica', '👧 Chica'), name);
    opts.hidden = false;
    cols.hidden = true;
    return;
  }
  opts.hidden = !t.opts;
  if (t.opts) {
    opts.replaceChildren(...t.opts.map(([id, label]) => {
      const b = el('button', { className: `cr-opt ${av[t.optKey] === id ? 'active' : ''}`, textContent: label });
      b.onclick = () => { av[t.optKey] = id; tone(880, 0.06, 'triangle'); renderCreator(); };
      return b;
    }));
  }
  cols.hidden = false;
  cols.replaceChildren(...t.colors.map((c) => {
    const b = el('button', { className: `swatch ${av[t.key] === c ? 'active' : ''}`, ariaLabel: c });
    b.style.background = c;
    b.onclick = () => { av[t.key] = c; tone(990, 0.05, 'sine'); renderCreator(); };
    return b;
  }));
}

async function finishCreator() {
  const av = CR.av;
  if (!av.name) av.name = NAMES[Math.floor(Math.random() * NAMES.length)];
  if (CR.mode === 'edit' && S) S.av = av;
  else S = newLife(av);
  save();
  openGame();
}

// ---------- juego ----------
function openGame() {
  stopGame();
  migrate(S);
  const house = STUDIO;
  const items = house.items.map((it) => ({ ...it, spec: TYPES[it.type] }));
  G = {
    house,
    items,
    byId: Object.fromEntries(items.map((it) => [it.id, it])),
    canvas: $('#life-canvas'),
    shade: document.createElement('canvas'),
    T: 30,
    top: 0,
    speed: 1,
    time: 0,
    last: performance.now(),
    idle: 0,
    idleMin: 0,
    saveT: 0,
    using: null,
    tvOn: false,
    sleeper: false,
    floats: [],
    marker: null,
    toastT: 0,
    musicT: 0,
    talkT: 0,
    thoughtSaid: '',
    ch: { x: 4, y: 5, pose: 'stand', step: 0, path: [], queue: [], cur: null, at: null, hold: null, anim: null, bubble: null, blinkT: 2, label: '' },
  };
  G.g = G.canvas.getContext('2d');
  buildWalk();
  G.canvas.onpointerdown = onTap;
  buildPanel();
  show('life');
  closeMenu();
  resize();
  G.raf = requestAnimationFrame(frame);
  say(`¡Hola! Soy ${S.av.name}`);
  toast('Toca los muebles para hacer cosas');
}

function stopGame() {
  stopJob();
  if (!G) return;
  cancelAnimationFrame(G.raf);
  save();
  G = null;
}

function leaveGame() {
  stopGame();
  show('menu');
}

function buildWalk() {
  const { cols, rows, door } = G.house;
  const walk = [];
  for (let y = 0; y < rows; y++) {
    walk.push([]);
    for (let x = 0; x < cols; x++) walk[y].push(x >= 1 && x <= cols - 2 && y >= 1 && y <= rows - 2);
  }
  walk[door.y][door.x] = true;
  for (const it of G.items) {
    if (it.spec.walk) continue;
    for (let y = it.y; y < it.y + it.spec.h; y++) for (let x = it.x; x < it.x + it.spec.w; x++) walk[y][x] = false;
  }
  G.walk = walk;
}

function resize() {
  const body = $('#life-body');
  const r = body.getBoundingClientRect();
  if (!r.width) return;
  const wide = r.width > r.height * 1.15;
  body.classList.toggle('wide', wide);
  const cols = G.house.cols;
  let T;
  if (wide) T = Math.min(r.height / H_TILES, (r.width * 0.62) / cols);
  else T = Math.min(r.width / cols, (r.height * 0.6) / H_TILES);
  T = Math.floor(T * 4) / 4;
  G.T = T;
  G.top = T * 0.85;
  const w = Math.round(T * cols);
  const h = Math.round(T * H_TILES);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  G.dpr = dpr;
  for (const c of [G.canvas, G.shade]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  G.canvas.style.width = `${w}px`;
  G.canvas.style.height = `${h}px`;
  $('#life-stage').style.width = `${w}px`;
  $('#life-stage').style.height = `${h}px`;
}

// ---------- tiempo ----------
const clockMin = () => S.t % 1440;
const hour = () => clockMin() / 60;
const day = () => Math.floor(S.t / 1440) + 1;
function darkness() {
  const h = hour();
  if (h >= 8 && h < 19) return 0;
  if (h >= 19 && h < 21) return (h - 19) / 2;
  if (h >= 6 && h < 8) return 1 - (h - 6) / 2;
  return 1;
}
const isNight = () => hour() >= 21 || hour() < 7;

function frame(now) {
  if (!G) return;
  G.raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - G.last) / 1000);
  G.last = now;
  const paused = !$('#screen-life').classList.contains('active') || document.hidden || !$('#rest').hidden;
  if (paused) return;
  G.time += dt;
  update(dt);
  render();
}

function update(dt) {
  const sleeping = G.sleeper;
  const speed = sleeping ? 15 : G.speed;
  const dmin = dt * GAME_MIN_PER_SEC * speed;
  const before = clockMin();
  S.t += dmin;
  if (before < 7 * 60 && clockMin() >= 7 * 60) dayStart();
  // necesidades
  for (const n of NEEDS) {
    const rate = sleeping ? n.sleep : n.decay;
    S.needs[n.id] = clamp(S.needs[n.id] - (rate / 60) * dmin);
  }
  S.plantWater = Math.max(0, S.plantWater - dmin / 60);
  // encargos que llegan
  for (const p of [...S.pending]) {
    if (S.t >= p.at) {
      S.pending.splice(S.pending.indexOf(p), 1);
      arrive(p.kind);
    }
  }
  runSteps(dt, dmin);
  // personaje solo
  const ch = G.ch;
  if (!ch.cur && !ch.queue.length) { G.idle += dt; G.idleMin += dmin; }
  else { G.idle = 0; G.idleMin = 0; }
  if (S.needs.energy <= 0 && !sleeping && ch.label !== 'Dormir') {
    sayLine('¡Qué sueño! Me voy a la cama');
    startAction('sleep');
  }
  if (S.auto) think();
  // pensar en voz alta la necesidad más baja
  const low = lowestNeed();
  if (low && S.needs[low.id] < 25 && !sleeping && G.thoughtSaid !== low.id && !ch.cur) {
    G.thoughtSaid = low.id;
    babble();
  }
  if (!low || S.needs[low.id] >= 25) G.thoughtSaid = '';
  // animación
  ch.blinkT -= dt;
  if (ch.blinkT < -0.13) ch.blinkT = 2 + Math.random() * 3;
  if (ch.anim === 'dance') {
    G.musicT -= dt;
    if (G.musicT <= 0) { G.musicT = 0.3; const k = Math.floor(G.time / 0.3) % 8; tone(NOTES[[0, 2, 4, 2, 3, 5, 4, 2][k]], 0.2, 'triangle', 0, 0.06); }
  }
  if (ch.talking) {
    G.talkT -= dt;
    if (G.talkT <= 0) { G.talkT = 1 + Math.random(); babble(); }
  }
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter((f) => f.t < 1.6);
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('#life-toast').hidden = true; }
  G.saveT += dt;
  if (G.saveT > 8) { G.saveT = 0; save(); }
  updatePanel();
}

function dayStart() {
  toast(`☀️ ¡Buenos días! Empieza el día ${day()}`);
}

const clamp = (v) => Math.max(0, Math.min(100, v));
function lowestNeed() {
  let best = null;
  for (const n of NEEDS) if (!best || S.needs[n.id] < S.needs[best.id]) best = n;
  return best;
}
function mood() {
  const v = NEEDS.reduce((a, n) => a + S.needs[n.id], 0) / NEEDS.length;
  const low = S.needs[lowestNeed().id];
  return Math.min(v, low + 35);
}

// ---------- acciones ----------
const go = (id, extra = {}) => ({ type: 'go', id, ...extra });
const act = (o) => ({ type: 'act', ...o });
const fn = (f) => ({ type: 'fn', f });

const ACTIONS = {
  snack: { label: 'Picar algo', emoji: '🍎', steps: () => [go('fridge'), act({ mins: 10, hold: pick(['🍎', '🍌', '🥕', '🧀']), gain: { hunger: 15 }, eat: true })] },
  cook: {
    label: 'Cocinar', emoji: '🍝',
    steps: () => {
      if (S.food <= 0) { toast('🧊 La nevera está vacía. ¡Pide comida con el 📱!'); return null; }
      const dish = pick(['🍝', '🍲', '🥘', '🍛', '🥗', '🍳']);
      return [go('fridge'), act({ mins: 4, hold: '🥕' }), fn(() => { S.food--; }), go('stove', { hold: '🥕' }),
        act({ mins: 30, using: 'stove', icon: '🍳' }), fn(() => { S.plate = { x: 0, food: dish }; }), go('chair1', { hold: null }),
        act({ mins: 20, gain: { hunger: 65 }, eat: true, icon: '😋' }), fn(() => { S.plate = null; })];
    },
  },
  eat: { label: 'Comer', emoji: '😋', steps: () => (S.plate ? [go('chair1'), act({ mins: 20, gain: { hunger: 65 }, eat: true, icon: '😋' }), fn(() => { S.plate = null; })] : null) },
  wash: { label: 'Lavarse las manos', emoji: '🧼', steps: () => [go('sink'), act({ mins: 5, using: 'sink', gain: { hygiene: 10 } })] },
  water: { label: 'Beber agua', emoji: '🥛', steps: () => [go('sink'), act({ mins: 3, hold: '🥛', gain: { hunger: 3 } })] },
  shower: { label: 'Ducharse', emoji: '🚿', steps: () => [go('shower'), act({ mins: 30, using: 'shower', gain: { hygiene: 85 }, icon: '🫧', song: true })] },
  sleep: {
    label: 'Dormir', emoji: '😴',
    steps: () => [go('bed'), act({ sleep: true, rate: { energy: 15 }, mins: 24 * 60, until: () => S.needs.energy >= 100 && hour() >= 7 && hour() < 21 })],
  },
  nap: { label: 'Echar la siesta', emoji: '💤', steps: () => [go('bed'), act({ sleep: true, rate: { energy: 15 }, mins: 60 })] },
  wake: { label: 'Despertar', emoji: '☀️', steps: () => [] },
  tv: { label: 'Ver la tele', emoji: '📺', steps: () => [go('sofa'), act({ mins: 60, tv: true, rate: { fun: 40 }, icon: '📺' })] },
  rest: { label: 'Descansar', emoji: '🛋️', steps: () => [go('sofa'), act({ mins: 30, rate: { energy: 12 }, icon: '😌' })] },
  read: { label: 'Leer un libro', emoji: '📖', steps: () => [go('shelf'), act({ mins: 3, hold: '📖' }), go('sofa', { hold: '📖' }), act({ mins: 45, hold: '📖', rate: { fun: 30 }, icon: '📖' })] },
  pcplay: { label: 'Jugar al ordenador', emoji: '🎮', steps: () => [go('deskchair'), act({ mins: 60, using: 'pc', rate: { fun: 45 }, icon: '🎮' })] },
  pcwork: {
    label: 'Trabajar (+15 🪙)', emoji: '💼',
    steps: () => [go('deskchair'), act({ mins: 60, using: 'pc', rate: { fun: -4 }, icon: '💼', end: () => earn(15) })],
  },
  waterplant: { label: 'Regar la planta', emoji: '💧', steps: () => [go('plant'), act({ mins: 5, hold: '💧', gain: { fun: 5 }, end: () => { S.plantWater = 100; } })] },
  lights: { label: 'Encender / apagar la luz', emoji: '💡', steps: () => [go('lamp'), act({ mins: 1 }), fn(() => { S.lights = !S.lights; tone(S.lights ? 1200 : 600, 0.05, 'square', 0, 0.05); })] },
  call: { label: 'Llamar a un amigo', emoji: '👫', steps: () => [act({ mins: 30, hold: '📱', gain: { social: 55, fun: 10 }, talk: true, icon: '💬' })] },
  dance: { label: 'Bailar', emoji: '💃', steps: () => [act({ mins: 20, anim: 'dance', gain: { fun: 20, energy: -3 }, icon: '🎵' })] },
  hello: { label: 'Saludar', emoji: '👋', steps: () => [act({ mins: 2, hold: '👋', talk: true }), fn(() => say(`¡Hola! Me llamo ${S.av.name}`))] },
  work: { label: 'Ir a trabajar', emoji: '💼', steps: () => { setTimeout(openJobs, 0); return null; } },
  outside: { label: 'Salir al barrio', emoji: '🏘️', steps: () => { toast('🏘️ ¡Muy pronto podrás salir al barrio!'); return [go('door')]; } },
};

const LABELS = Object.fromEntries(Object.entries(ACTIONS).map(([k, a]) => [k, a.label]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function startAction(name) {
  closeMenu();
  const a = ACTIONS[name];
  const steps = a.steps();
  cancelAll();
  if (!steps) return;
  G.ch.queue = steps;
  G.ch.label = a.label;
  G.ch.labelEmoji = a.emoji;
  G.idle = 0;
}

function cancelAll() {
  const ch = G.ch;
  if (ch.cur) endStep(ch.cur, false);
  ch.cur = null;
  ch.queue = [];
  ch.path = [];
  ch.label = '';
  ch.hold = null;
  standUp();
}

function standUp() {
  const ch = G.ch;
  if (ch.at) {
    const it = G.byId[ch.at];
    ch.x = it.approach[0];
    ch.y = it.approach[1];
    ch.at = null;
  }
  ch.pose = 'stand';
  ch.sort = null;
}

function runSteps(dt, dmin) {
  const ch = G.ch;
  if (!ch.cur) {
    const s = ch.queue.shift();
    if (!s) { if (ch.label) ch.label = ''; return; }
    ch.cur = s;
    startStep(s);
    if (!ch.cur) return;
  }
  const s = ch.cur;
  if (s.type === 'go') {
    moveAlong(dt);
    if (!ch.path.length && !ch.slide) finishStep();
  } else if (s.type === 'act') {
    s.left -= dmin;
    const total = s.mins;
    if (s.gain) for (const [k, v] of Object.entries(s.gain)) S.needs[k] = clamp(S.needs[k] + (v / total) * dmin);
    if (s.rate) for (const [k, v] of Object.entries(s.rate)) S.needs[k] = clamp(S.needs[k] + (v / 60) * dmin);
    if (s.eat) { s.chew = (s.chew || 0) + dt; if (s.chew > 0.5) { s.chew = 0; tone(180 + Math.random() * 80, 0.05, 'square', 0, 0.03); } }
    if (s.left <= 0 || s.until?.()) finishStep();
  } else {
    finishStep();
  }
}

function startStep(s) {
  const ch = G.ch;
  if (s.type === 'go') {
    if ('hold' in s) ch.hold = s.hold;
    if (ch.at === s.id) { ch.path = []; return; }
    standUp();
    const it = G.byId[s.id];
    const target = it.approach;
    const path = findPath([Math.round(ch.x), Math.round(ch.y)], target);
    if (!path) { toast('¡Uy! No puedo llegar ahí'); ch.cur = null; ch.queue = []; return; }
    ch.path = path;
    ch.goal = it;
  } else if (s.type === 'act') {
    s.left = s.mins;
    if (s.hold !== undefined) ch.hold = s.hold;
    G.using = s.using || null;
    if (s.tv) { G.tvOn = true; tone(660, 0.1, 'square', 0, 0.04); tone(990, 0.15, 'square', 0.1, 0.04); }
    if (s.sleep) {
      G.sleeper = true;
      if (S.lights) S.lights = false;
      tone(500, 0.7, 'sine', 0, 0.07, 260);
    }
    if (s.anim) ch.anim = s.anim;
    if (s.talk) { ch.talking = true; G.talkT = 0; }
    if (s.song) babble(6);
  } else if (s.type === 'fn') {
    s.f();
  }
}

function finishStep() {
  const ch = G.ch;
  const s = ch.cur;
  endStep(s, true);
  ch.cur = null;
  if (!ch.queue.length) {
    ch.label = '';
    if (s.type === 'act' && !s.keepHold) ch.hold = null;
    if (ch.at && (ch.at === 'bed' || ch.at === 'shower')) standUp();
  }
}

function endStep(s, done) {
  const ch = G.ch;
  if (s.type !== 'act') return;
  if (s.using) G.using = null;
  if (s.tv) G.tvOn = false;
  if (s.anim) ch.anim = null;
  if (s.talk) ch.talking = false;
  if (s.sleep) {
    G.sleeper = false;
    if (S.needs.energy > 90) { sayLine('¡Buenos días!'); }
    if (isNight() && S.needs.energy < 100) S.lights = true;
  }
  if (done && s.end) s.end();
}

function earn(n) {
  S.money += n;
  tone(1320, 0.08, 'square', 0, 0.06);
  tone(1760, 0.18, 'square', 0.08, 0.06);
  addFloat(`+${n} 🪙`);
}

function spend(n) {
  if (S.money < n) { toast('🪙 No tienes bastantes monedas. ¡Trabaja con el ordenador! 💼'); return false; }
  S.money -= n;
  tone(990, 0.08, 'triangle', 0, 0.06);
  addFloat(`−${n} 🪙`);
  return true;
}

function arrive(kind) {
  tone(880, 0.3, 'sine', 0, 0.12);
  tone(660, 0.5, 'sine', 0.3, 0.12);
  if (kind === 'pizza') {
    S.plate = { x: 0, food: '🍕' };
    toast('🔔 ¡Ding dong! Ha llegado la pizza. Está en la mesa 🍕');
  } else if (kind === 'food') {
    S.food = Math.min(12, S.food + 6);
    toast('🔔 ¡Ha llegado la compra! La nevera está llena 🥕🧀🍅');
  }
}

// ---------- caminar ----------
function findPath(from, to) {
  const { cols, rows } = G.house;
  const key = (x, y) => y * cols + x;
  const prev = new Map();
  const q = [from];
  prev.set(key(...from), null);
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) {
      const path = [];
      let k = key(x, y);
      while (k != null) { path.unshift([k % cols, Math.floor(k / cols)]); k = prev.get(k); }
      path.shift();
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !G.walk[ny][nx] || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  return null;
}

function moveAlong(dt) {
  const ch = G.ch;
  if (ch.slide) {
    // entrar en el sitio del mueble (sentarse, tumbarse, ducharse)
    const sl = ch.slide;
    sl.t = Math.min(1, sl.t + dt * 4);
    ch.x = sl.fx + (sl.tx - sl.fx) * sl.t;
    ch.y = sl.fy + (sl.ty - sl.fy) * sl.t;
    if (sl.t >= 1) {
      ch.slide = null;
      ch.pose = sl.pose === 'sit' ? 'sit' : 'stand';
      ch.sort = sl.sort;
    }
    return;
  }
  if (!ch.path.length) return;
  const [tx, ty] = ch.path[0];
  const sp = 2.6 * (G.speed > 1 ? 1.7 : 1) * (S.needs.energy < 15 ? 0.6 : 1);
  const dx = tx - ch.x;
  const dy = ty - ch.y;
  const d = Math.hypot(dx, dy);
  const stepLen = sp * dt;
  ch.pose = 'walk';
  ch.step += dt * 11;
  if (d <= stepLen) {
    ch.x = tx;
    ch.y = ty;
    ch.path.shift();
    if (!ch.path.length) {
      ch.pose = 'stand';
      const it = ch.goal;
      if (it && it.use && G.ch.cur?.type === 'go') {
        ch.at = it.id;
        ch.slide = { t: 0, fx: ch.x, fy: ch.y, tx: it.use.x, ty: it.use.y, pose: it.use.pose, sort: it.use.sort ?? null };
      }
    }
  } else {
    ch.x += (dx / d) * stepLen;
    ch.y += (dy / d) * stepLen;
  }
}

function walkTo(x, y) {
  cancelAll();
  const path = findPath([Math.round(G.ch.x), Math.round(G.ch.y)], [x, y]);
  if (!path) return;
  G.ch.path = path;
  G.ch.goal = null;
  G.ch.cur = { type: 'go', id: null };
  G.marker = { x, y, t: G.time };
}

// ---------- pensar solo ----------
function think() {
  const ch = G.ch;
  if (ch.cur || ch.queue.length || G.idle < 1.2 || G.idleMin < 8) return;
  const h = hour();
  const n = S.needs;
  G.idle = 0;
  G.idleMin = 0;
  if ((h >= 22 || h < 6) && n.energy < 85) { startAction('sleep'); return; }
  if (S.plate && n.hunger < 75) { startAction('eat'); return; }
  if (darkness() > 0.5 && !S.lights) { startAction('lights'); return; }
  const low = lowestNeed();
  if (n[low.id] < 40) { fixNeed(low.id); return; }
  if (S.plantWater < 25) { startAction('waterplant'); return; }
  if (Math.random() < 0.5) {
    for (let k = 0; k < 20; k++) {
      const x = 1 + Math.floor(Math.random() * (G.house.cols - 2));
      const y = 1 + Math.floor(Math.random() * (G.house.rows - 2));
      if (G.walk[y][x]) { walkTo(x, y); G.marker = null; break; }
    }
  } else if (n.fun < 75) {
    fixNeed('fun');
  }
}

function fixNeed(id) {
  const n = S.needs;
  const h = hour();
  if (id === 'hunger') startAction(S.plate ? 'eat' : S.food > 0 ? 'cook' : 'snack');
  else if (id === 'energy') startAction(h >= 20 || h < 7 ? 'sleep' : n.energy < 45 ? 'nap' : 'rest');
  else if (id === 'hygiene') startAction('shower');
  else if (id === 'fun') startAction(pick(['tv', 'pcplay', 'read', 'dance']));
  else if (id === 'social') startAction('call');
}

function toggleSpeed() {
  G.speed = G.speed === 1 ? 3 : 1;
  tone(G.speed > 1 ? 990 : 660, 0.08, 'triangle');
  updateButtons();
}
function toggleAuto() {
  S.auto = !S.auto;
  tone(S.auto ? 990 : 440, 0.08, 'triangle');
  toast(S.auto ? `🤖 ${S.av.name} piensa solo cuando no le dices nada` : `🤖 Ahora tú decides todo`);
  updateButtons();
}

// ---------- tocar la pantalla ----------
function onTap(e) {
  e.preventDefault();
  const r = G.canvas.getBoundingClientRect();
  const px = e.clientX - r.left;
  const py = e.clientY - r.top;
  if (!$('#life-menu').hidden) { closeMenu(); return; }
  const T = G.T;
  const wx = px / T;
  const wy = (py - G.top) / T;
  // ¿el personaje?
  const ch = G.ch;
  if (!G.sleeper) {
    const cx = ch.x + 0.5;
    const cy = ch.y + 0.7;
    if (Math.abs(wx - cx) < 0.55 && wy < cy + 0.15 && wy > cy - 1.9) { openCharMenu(px, py); return; }
  }
  // ¿un mueble? (el de más delante primero)
  const list = G.items.filter((it) => it.type !== 'rug').sort((a, b) => (b.y + b.spec.h) - (a.y + a.spec.h));
  for (const it of list) {
    const tall = TALL[it.type] || 0;
    if (wx >= it.x && wx <= it.x + it.spec.w && wy >= it.y - tall && wy <= it.y + it.spec.h) { openItemMenu(it, px, py); return; }
  }
  // suelo
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  if (G.walk[ty]?.[tx]) {
    if (G.sleeper) { toast('😴 Está durmiendo. Toca la cama para despertar'); return; }
    walkTo(tx, ty);
    tone(800, 0.05, 'triangle', 0, 0.05);
  }
}

function itemActions(it) {
  switch (it.type) {
    case 'fridge': return ['snack', 'cook'];
    case 'stove': return ['cook'];
    case 'sink': return ['wash', 'water'];
    case 'shower': return ['shower'];
    case 'bed': return G.sleeper ? ['wake'] : ['sleep', 'nap'];
    case 'sofa': return ['tv', 'rest', 'read'];
    case 'tv': return ['tv'];
    case 'bookshelf': return ['read'];
    case 'desk': return ['pcplay', 'pcwork'];
    case 'chair': return it.id === 'deskchair' ? ['pcplay', 'pcwork'] : S.plate ? ['eat'] : ['cook', 'snack'];
    case 'table': return S.plate ? ['eat'] : ['cook', 'snack'];
    case 'plant': return ['waterplant'];
    case 'nightstand': return ['lights'];
    case 'door': return ['work', 'outside'];
    default: return [];
  }
}

function openItemMenu(it, px, py) {
  tone(900, 0.05, 'triangle', 0, 0.06);
  let title = `${it.spec.emoji} ${it.spec.name}`;
  if (it.type === 'fridge') title += ` · 🥕 ${S.food}`;
  if (it.type === 'nightstand') title = `💡 Luz ${S.lights ? 'encendida' : 'apagada'}`;
  const acts = itemActions(it);
  openMenu(title, acts.map((id) => ({
    emoji: ACTIONS[id].emoji,
    label: ACTIONS[id].label,
    onClick: () => {
      if (id === 'wake') { cancelAll(); sayLine('¡Buenos días!'); return; }
      if (G.sleeper && id !== 'wake') { cancelAll(); }
      startAction(id);
    },
  })), px, py);
}

function openCharMenu(px, py) {
  const low = lowestNeed();
  const m = Math.round(mood());
  openMenu(`${moodEmoji()} ${S.av.name}`, [
    { emoji: '💃', label: 'Bailar', onClick: () => startAction('dance') },
    { emoji: '👋', label: 'Saludar', onClick: () => startAction('hello') },
    { emoji: '🤔', label: '¿Qué necesitas?', onClick: () => { closeMenu(); sayLine(S.needs[low.id] < 60 ? low.say : m > 70 ? '¡Estoy feliz!' : '¡Estoy bien!'); } },
  ], px, py);
}

// ---------- trabajos ----------
function jobInfo(id) {
  const j = S.jobs[id] || { shifts: 0 };
  return { shifts: j.shifts, level: levelFromShifts(j.shifts) };
}

function canWork() {
  const h = hour();
  if (h >= 21 || h < 7) return '🌙 Es de noche y todo está cerrado. ¡Mañana a las 7!';
  if (S.needs.energy < 15) return `😴 ${S.av.name} está muy cansado. Primero a descansar`;
  if (S.needs.hunger < 10) return `🍔 ${S.av.name} tiene mucha hambre. Primero a comer`;
  return null;
}

function openJobs() {
  if (!G) return;
  const r = G.canvas.getBoundingClientRect();
  openMenu('💼 ¿Dónde trabajas hoy?', JOBS.map((j) => {
    const { level } = jobInfo(j.id);
    return { emoji: j.emoji, label: `${j.name} · ${'⭐'.repeat(level)}`, onClick: () => goWork(j.id) };
  }), r.width / 2, r.height / 2);
}

function goWork(id) {
  closeMenu();
  const why = canWork();
  if (why) { toast(why); sayLine(why.replace(/^\S+\s/, '')); return; }
  cancelAll();
  G.ch.queue = [go('door'), fn(() => launchJob(id))];
  G.ch.label = 'Ir a trabajar';
  G.ch.labelEmoji = '💼';
}

function launchJob(id) {
  cancelAll();
  save();
  const { level } = jobInfo(id);
  startJob(id, {
    level,
    av: S.av,
    onEnd: (res) => jobDone(id, res),
  });
}

function jobDone(id, { earned, full, again }) {
  const before = jobInfo(id).level;
  if (full) {
    S.jobs[id] = { shifts: jobInfo(id).shifts + 1 };
    S.t += 180;
    const d = { energy: -14, hunger: -12, hygiene: -10, fun: 8, social: 12 };
    for (const [k, v] of Object.entries(d)) S.needs[k] = clamp(S.needs[k] + v);
  } else {
    S.t += 60;
    S.needs.energy = clamp(S.needs.energy - 5);
  }
  S.money += earned;
  const after = jobInfo(id).level;
  save();
  const job = JOBS.find((j) => j.id === id);
  if (again && !canWork()) { launchJob(id); return; }
  show('life');
  G.last = performance.now();
  G.ch.x = 6; G.ch.y = 8;
  G.idle = 0; G.idleMin = 0;
  if (earned) addFloat(`+${earned} 🪙`);
  if (after > before) {
    toast(`🎉 ¡Te han ascendido en ${job.name}! Nivel ${after}: ganas más monedas`);
    sayLine('¡Me han ascendido!');
  } else {
    toast(`${job.emoji} ¡Has ganado ${earned} 🪙 en ${job.name}!`);
  }
  if (again) { const why = canWork(); if (why) setTimeout(() => toast(why), 3000); }
}

function openPhone() {
  if (!G) return;
  const r = G.canvas.getBoundingClientRect();
  openMenu('📱 Teléfono', [
    { emoji: '👫', label: 'Llamar a un amigo', onClick: () => startAction('call') },
    { emoji: '🍕', label: 'Pedir pizza (20 🪙)', onClick: () => { closeMenu(); if (S.pending.some((p) => p.kind === 'pizza')) { toast('🍕 La pizza ya está en camino'); return; } if (spend(20)) { S.pending.push({ kind: 'pizza', at: S.t + 30 }); toast('🍕 ¡Pedida! Llegará en 30 minutos'); } } },
    { emoji: '🛒', label: 'Comprar comida (30 🪙)', onClick: () => { closeMenu(); if (S.pending.some((p) => p.kind === 'food')) { toast('🛒 La compra ya está en camino'); return; } if (spend(30)) { S.pending.push({ kind: 'food', at: S.t + 40 }); toast('🛒 ¡Pedida! Llegará pronto'); } } },
  ], r.width / 2, r.height / 2);
}

function openMenu(title, items, px, py) {
  const m = $('#life-menu');
  m.replaceChildren(el('div', { className: 'life-menu-title', textContent: title }), ...items.map((it) => {
    const b = el('button', { className: 'life-menu-btn' }, el('span', { className: 'lm-emoji', textContent: it.emoji }), el('span', { textContent: it.label }));
    b.onclick = (e) => { e.stopPropagation(); it.onClick(); };
    return b;
  }));
  m.hidden = false;
  const st = $('#life-stage').getBoundingClientRect();
  const mw = m.offsetWidth;
  const mh = m.offsetHeight;
  m.style.left = `${Math.max(4, Math.min(st.width - mw - 4, px - mw / 2))}px`;
  m.style.top = `${Math.max(4, Math.min(st.height - mh - 4, py - mh - 10 < 4 ? py + 14 : py - mh - 10))}px`;
}
function closeMenu() { $('#life-menu').hidden = true; }

function toast(text) {
  const t = $('#life-toast');
  t.textContent = text;
  t.hidden = false;
  if (G) G.toastT = 3;
}

function sayLine(text) {
  G.ch.bubble = { text, until: G.time + 2.5 };
  say(text);
}

function babble(n = 4) {
  const base = S.av.gender === 'chica' ? 560 : 400;
  for (let i = 0; i < n; i++) tone(base + Math.random() * 220 - 60, 0.07, 'triangle', i * 0.09, 0.05);
}

function addFloat(text) {
  G.floats.push({ text, t: 0, x: G.ch.x + 0.5, y: G.ch.y - 1.4 });
}

// ---------- panel de necesidades ----------
function buildPanel() {
  $('#life-needs').replaceChildren(...NEEDS.map((n) => {
    const b = el('button', { className: 'need' },
      el('span', { className: 'need-emoji', textContent: n.emoji }),
      el('span', { className: 'need-name', textContent: n.name }),
      el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' })));
    b.onclick = () => { if (G.sleeper && n.id !== 'energy') cancelAll(); fixNeed(n.id); };
    n.el = b;
    n.fill = b.querySelector('.need-fill');
    return b;
  }));
  updateButtons();
}

function updateButtons() {
  $('#life-speed').classList.toggle('active', G.speed > 1);
  $('#life-auto').classList.toggle('active', !!S.auto);
}

function updatePanel() {
  for (const n of NEEDS) {
    const v = S.needs[n.id];
    n.fill.style.width = `${v}%`;
    n.fill.style.background = v > 60 ? '#66bb6a' : v > 30 ? '#ffca28' : '#ef5350';
    n.el.classList.toggle('low', v < 25);
  }
  const m = Math.floor(clockMin());
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  $('#life-clock').textContent = `${darkness() > 0.5 ? '🌙' : '☀️'} Día ${day()} · ${hh}:${mm}`;
  $('#life-money').textContent = `🪙 ${S.money}`;
  const ch = G.ch;
  const doing = $('#life-doing-text');
  const txt = G.sleeper ? '😴 Durmiendo… (el tiempo pasa rápido)' : ch.label ? `${ch.labelEmoji} ${ch.label}` : `${moodEmoji()} ${S.av.name} está ${moodWord()}`;
  if (doing.textContent !== txt) doing.textContent = txt;
  $('#life-stop').hidden = !(ch.label || G.sleeper);
}

function moodEmoji() {
  const m = mood();
  return m > 70 ? '😄' : m > 45 ? '🙂' : m > 25 ? '😐' : '😟';
}
function moodWord() {
  const m = mood();
  return m > 70 ? 'muy feliz' : m > 45 ? 'contento' : m > 25 ? 'regular' : 'un poco triste';
}

// ---------- dibujo ----------
function render() {
  const { g, T, dpr, house } = G;
  const ch = G.ch;
  const W = {
    time: G.time,
    lights: S.lights,
    tvOn: G.tvOn,
    using: G.using,
    sleeper: G.sleeper,
    drawHead: (gg, x, y, r) => AV.drawHead(gg, S.av, x, y, r, { eyesClosed: true }),
    plantWater: S.plantWater,
    plantFlower: S.plantWater > 60,
    plate: S.plate,
    wallH: T * 1.7,
    darkness: darkness(),
    clockMin: clockMin(),
  };
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cw = G.canvas.width / dpr;
  const chh = G.canvas.height / dpr;
  g.fillStyle = '#c5e1a5';
  g.fillRect(0, 0, cw, chh);
  g.translate(0, G.top);
  drawRoom(g, T, house, W);
  for (const it of G.items) if (it.spec.flat) it.spec.draw(g, it.x * T, it.y * T, T, it, W);
  if (G.marker && G.time - G.marker.t < 0.8) {
    const k = (G.time - G.marker.t) / 0.8;
    g.strokeStyle = `rgba(255,122,89,${1 - k})`;
    g.lineWidth = T * 0.08;
    g.beginPath(); g.ellipse((G.marker.x + 0.5) * T, (G.marker.y + 0.7) * T, T * (0.2 + k * 0.25), T * (0.1 + k * 0.12), 0, 0, Math.PI * 2); g.stroke();
  }
  // cosas ordenadas de atrás a delante
  const ents = [];
  for (const it of G.items) {
    if (it.spec.flat) continue;
    const base = it.y + it.spec.h;
    ents.push({ s: it.type === 'shower' ? it.y + 0.5 : base, d: () => it.spec.draw(g, it.x * T, it.y * T, T, it, W) });
    if (it.spec.front) ents.push({ s: base, d: () => it.spec.front(g, it.x * T, it.y * T, T, it, W) });
  }
  if (!G.sleeper) ents.push({ s: ch.sort ?? ch.y + 0.7, d: drawChar });
  ents.sort((a, b) => a.s - b.s);
  for (const e of ents) e.d();
  drawLowWalls(g, T, house);
  // noche
  const dk = W.darkness;
  if (dk > 0) {
    const sg = G.shade.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, G.shade.width, G.shade.height);
    sg.globalCompositeOperation = 'source-over';
    sg.fillStyle = `rgba(16,22,70,${dk * (S.lights ? 0.25 : 0.55)})`;
    sg.fillRect(0, 0, G.shade.width, G.shade.height);
    if (S.lights) {
      sg.setTransform(dpr, 0, 0, dpr, 0, G.top * dpr);
      sg.globalCompositeOperation = 'destination-out';
      for (const [lx, ly, rad] of [[3.5, -0.2, 3.2], [6.5, 4.5, 5.5]]) {
        const gr = sg.createRadialGradient(lx * T, ly * T, 0, lx * T, ly * T, rad * T);
        gr.addColorStop(0, 'rgba(0,0,0,0.9)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        sg.fillStyle = gr;
        sg.fillRect(-T * 10, -T * 10, T * 40, T * 40);
      }
      sg.globalCompositeOperation = 'source-over';
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(G.shade, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, G.top * dpr);
    if (S.lights) {
      const gr = g.createRadialGradient(3.5 * T, -0.2 * T, 0, 3.5 * T, -0.2 * T, 1.6 * T);
      gr.addColorStop(0, 'rgba(255,236,150,0.35)');
      gr.addColorStop(1, 'rgba(255,236,150,0)');
      g.fillStyle = gr;
      g.fillRect(0, -T, 8 * T, 4 * T);
    }
  }
  drawBubbles();
}

function drawChar() {
  const { g, T } = G;
  const ch = G.ch;
  const x = (ch.x + 0.5) * T;
  let y = (ch.y + 0.7) * T;
  const h = T * 1.85;
  const m = mood();
  if (ch.pose !== 'sit') {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(x, y, T * 0.35, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  }
  const opt = {
    pose: ch.pose,
    step: ch.step,
    blink: ch.blinkT < 0,
    mood: m < 30 ? 'sad' : m < 50 ? 'meh' : 'happy',
    hold: ch.hold || null,
  };
  const s = ch.cur;
  if (s?.eat && Math.floor(G.time * 3) % 2) opt.mouth = 'open';
  if (ch.talking && Math.floor(G.time * 5) % 2) opt.mouth = 'open';
  if (ch.anim === 'dance') {
    opt.pose = 'walk';
    opt.step = G.time * 9;
    y -= Math.abs(Math.sin(G.time * 6)) * T * 0.15;
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(G.time * 6) * 0.12);
    AV.drawAvatar(g, S.av, 0, 0, h, opt);
    g.restore();
    return;
  }
  AV.drawAvatar(g, S.av, x, y, h, opt);
}

function drawBubbles() {
  const { g, T } = G;
  const ch = G.ch;
  let x = (ch.x + 0.5) * T;
  let y = (ch.y + 0.7) * T - T * 2.05;
  if (G.sleeper) { const b = G.byId.bed; x = (b.x + 1) * T; y = b.y * T - T * 0.6; }
  if (ch.bubble && G.time > ch.bubble.until) ch.bubble = null;
  let text = null;
  let thought = false;
  if (ch.bubble) text = ch.bubble.text;
  else if (ch.cur?.icon && !G.sleeper) text = ch.cur.icon;
  else if (!G.sleeper) {
    const low = lowestNeed();
    if (S.needs[low.id] < 25) { text = low.emoji; thought = true; }
  }
  if (text) {
    const big = text.length > 3;
    g.font = `800 ${big ? T * 0.42 : T * 0.55}px system-ui, "Apple Color Emoji", sans-serif`;
    const tw = g.measureText(text).width;
    const bw = tw + T * 0.5;
    const bh = big ? T * 0.7 : T * 0.8;
    const bob = Math.sin(G.time * 3) * T * 0.04;
    let bx = Math.max(2, Math.min(G.T * G.house.cols - bw - 2, x - bw / 2));
    const by = Math.max(-G.top + 2, y - bh + bob);
    g.fillStyle = '#ffffff';
    g.strokeStyle = 'rgba(59,47,47,0.6)';
    g.lineWidth = Math.max(1, T * 0.05);
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, bh / 2); else g.rect(bx, by, bw, bh);
    g.fill(); g.stroke();
    if (thought) {
      for (const [dx, dy, r] of [[0, 0.25, 0.1], [0.12, 0.45, 0.06]]) { g.beginPath(); g.arc(x + dx * T, by + bh + dy * T * 0.6, r * T, 0, Math.PI * 2); g.fill(); g.stroke(); }
    } else {
      g.beginPath(); g.moveTo(x - T * 0.1, by + bh - 1); g.lineTo(x, by + bh + T * 0.18); g.lineTo(x + T * 0.12, by + bh - 1); g.fill();
    }
    g.fillStyle = '#2b2340';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, bx + bw / 2, by + bh / 2 + 1);
    bx += 0;
  }
  for (const f of G.floats) {
    g.globalAlpha = Math.max(0, 1 - f.t / 1.6);
    g.font = `900 ${T * 0.5}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = f.text.startsWith('+') ? '#2e7d32' : '#c62828';
    g.fillText(f.text, f.x * T, f.y * T - f.t * T * 0.8);
    g.globalAlpha = 1;
  }
}

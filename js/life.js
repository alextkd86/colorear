// 🏡 Mi Vida: crear un personaje y cuidarlo en su casa (comer, dormir, ducharse, divertirse...).
// Pensado para niños: nadie enferma, el dinero nunca baja de 0 y siempre hay algo gratis para comer.
import { db } from './db.js';
import { $, el, show, profile, tone, say, sfx, showPicker, NOTES, soundOn } from './common.js';
import { setMusic, setWater, petSound } from './life-music.js';
import * as AV from './life-avatar.js';
import { TYPES, houseById, drawHouse, worldSize } from './life-furniture.js';
import { buildWalk, canPlace, exitOf, sides, N4 } from './life-layout.js';
import { openShop, refreshShop, thumb } from './life-shop.js';
import { openTown, openDiary, stopPlace, FRIENDS, friendById, friendWord, hearts, PETS, SKILLS, GOALS, skillLevel } from './life-town.js';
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
const VIEW_ROWS = 11.1; // casillas de alto que se ven como mínimo
const NAMES = ['Leo', 'Sol', 'Nico', 'Luna', 'Teo', 'Vera', 'Max', 'Mía', 'Dani', 'Alba'];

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
  $('#life-shop').onclick = () => goShop();
  $('#life-music').onclick = () => { S.music = !S.music; refreshMusicBtn(); tone(S.music ? 990 : 440, 0.08, 'triangle'); };
  $('#tut-next').onclick = () => tutNext();
  $('#tut-skip').onclick = () => tutEnd();
  $('#life-town-btn').onclick = () => wakeAnd('outside');
  $('#life-diary-btn').onclick = () => { closeMenu(); save(); openDiary(townApi()); };
  $('#life-decor-btn').onclick = () => enterDecor();
  $('#decor-done').onclick = () => { exitDecor(); tone(990, 0.08, 'triangle'); };
  $('#decor-store').onclick = () => storeSelected();
  $('#decor-sell').onclick = () => sellSelected();
  $('#decor-shop').onclick = () => goShop('dormir');
  window.addEventListener('resize', () => { if (G) resize(); });
  window.__life = () => ({ S, G });
  window.__lifeAct = (n) => startAction(n);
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
    v: 2,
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
    home: 'studio',
    houses: null,
    storage: [],
    pantry: {},
    nextUid: 1,
    friends: {},
    pet: null,
    skills: {},
    goals: {},
    music: true,
    tutorial: false,
  };
}

function freshHouse(s, id) {
  return { items: houseById(id).items.map((it) => ({ ...it, uid: s.nextUid++ })) };
}

function migrate(s) {
  const d = newLife(s.av);
  for (const k of Object.keys(d)) if (s[k] === undefined || (k === 'houses' && !s[k])) s[k] = d[k];
  if (!s.houses) s.houses = { studio: freshHouse(s, 'studio') };
  if (!s.houses[s.home]) s.home = Object.keys(s.houses)[0];
  if (s.plate && s.plate.id == null) s.plate = null;
  s.v = 2;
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
  else { S = newLife(av); migrate(S); }
  save();
  openGame();
}

// ---------- juego ----------
function openGame() {
  stopGame();
  migrate(S);
  G = {
    canvas: $('#life-canvas'),
    shade: document.createElement('canvas'),
    T: 30,
    top: 0,
    cam: { x: 0, y: 0 },
    panT: -99,
    speed: 1,
    time: 0,
    last: performance.now(),
    idle: 0,
    idleMin: 0,
    saveT: 0,
    useId: null,
    tvId: null,
    hideId: null,
    sleeper: false,
    floats: [],
    marker: null,
    toastT: 0,
    musicT: 0,
    talkT: 0,
    thoughtSaid: '',
    decor: null,
    ptr: null,
    pet: null,
    guest: null,
    out: false,
    callFriend: null,
    ch: { x: 1, y: 1, pose: 'stand', step: 0, path: [], queue: [], cur: null, at: null, from: null, hold: null, anim: null, bubble: null, blinkT: 2, label: '' },
  };
  G.g = G.canvas.getContext('2d');
  loadHouse();
  initPet();
  G.canvas.onpointerdown = onDown;
  G.canvas.onpointermove = onMove;
  G.canvas.onpointerup = onUp;
  G.canvas.onpointercancel = () => { G.ptr = null; if (G.decor) G.decor.drag = null; };
  buildPanel();
  setDecorPanel(false);
  show('life');
  closeMenu();
  resize();
  centerCam(true);
  G.raf = requestAnimationFrame(frame);
  say(`¡Hola! Soy ${S.av.name}`);
  refreshMusicBtn();
  if (!S.tutorial) setTimeout(() => { if (G && !G.tut) startTut(); }, 900);
  else toast('Toca los muebles para hacer cosas');
}

// Prepara la casa en la que vive ahora.
function loadHouse() {
  G.house = houseById(S.home);
  G.items = S.houses[S.home].items;
  G.size = worldSize(G.house);
  rebuildWalk();
  const [ex, ey] = exitOf(G.house);
  G.ch.x = ex;
  G.ch.y = ey - 1;
  if (!G.walk[G.ch.y]?.[G.ch.x]) G.ch.y = ey;
  G.ch.at = null;
}

function rebuildWalk() {
  G.walk = buildWalk(G.house, G.items);
  G.byUid = new Map(G.items.map((it) => [it.uid, it]));
}

function stopGame() {
  stopJob();
  setMusic(null);
  setWater(false);
  hideTut();
  if (!G) return;
  cancelAnimationFrame(G.raf);
  save();
  G = null;
}

function leaveGame() {
  stopGame();
  show('menu');
}

function resize() {
  const body = $('#life-body');
  const r = body.getBoundingClientRect();
  if (!r.width) return;
  const wide = r.width > r.height * 1.15;
  body.classList.toggle('wide', wide);
  const maxW = wide ? r.width * 0.62 : r.width;
  const maxH = wide ? r.height : r.height * 0.5;
  let T = Math.min(maxW / 13, maxH / VIEW_ROWS);
  T = Math.floor(T * 4) / 4;
  G.T = T;
  G.top = T * 0.85;
  const worldW = G.size.cols * T;
  const worldH = G.top + (G.size.rows + 0.25) * T;
  const w = Math.round(Math.min(worldW, maxW));
  const h = Math.round(Math.min(worldH, maxH));
  G.vw = w;
  G.vh = h;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  G.dpr = dpr;
  for (const c of [G.canvas, G.shade]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  G.canvas.style.width = `${w}px`;
  G.canvas.style.height = `${h}px`;
  $('#life-stage').style.width = `${w}px`;
  $('#life-stage').style.height = `${h}px`;
  clampCam();
}

function clampCam() {
  const T = G.T;
  const worldW = G.size.cols * T;
  const worldH = G.top + (G.size.rows + 0.25) * T;
  const c = G.cam;
  c.x = worldW <= G.vw ? (worldW - G.vw) / 2 : Math.max(0, Math.min(worldW - G.vw, c.x));
  c.y = worldH <= G.vh ? (worldH - G.vh) / 2 : Math.max(0, Math.min(worldH - G.vh, c.y));
}

function centerCam(now) {
  const T = G.T;
  const tx = (G.ch.x + 0.5) * T - G.vw / 2;
  const ty = G.top + (G.ch.y - 0.3) * T - G.vh / 2;
  if (now) { G.cam.x = tx; G.cam.y = ty; } else { G.cam.x += (tx - G.cam.x) * 0.06; G.cam.y += (ty - G.cam.y) * 0.06; }
  clampCam();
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
  const scr = document.querySelector('.screen.active')?.id || '';
  const away = document.hidden || !$('#rest').hidden || !S.music || !soundOn();
  setMusic(away ? null : scr === 'screen-life' ? (darkness() > 0.5 ? 'night' : 'day') : /^screen-life-(town|place|shop|diary)$/.test(scr) ? 'town' : null);
  const paused = scr !== 'screen-life' || document.hidden || !$('#rest').hidden;
  if (paused) return;
  G.time += dt;
  if (!G.decor) update(dt);
  if (!G.decor && G.time - G.panT > 4) centerCam(false);
  render();
}

function update(dt) {
  const sleeping = G.sleeper;
  const speed = sleeping ? 15 : G.speed;
  const dmin = dt * GAME_MIN_PER_SEC * speed;
  const before = clockMin();
  S.t += dmin;
  if (before < 7 * 60 && clockMin() >= 7 * 60) dayStart();
  for (const n of NEEDS) {
    const rate = sleeping ? n.sleep : n.decay;
    S.needs[n.id] = clamp(S.needs[n.id] - (rate / 60) * dmin);
  }
  S.plantWater = Math.max(0, S.plantWater - dmin / 60);
  for (const p of [...S.pending]) {
    if (S.t >= p.at) {
      S.pending.splice(S.pending.indexOf(p), 1);
      arrive(p.kind, p.id);
    }
  }
  runSteps(dt, dmin);
  updatePet(dt, dmin);
  updateGuest(dt, dmin);
  if (S.money >= 500) goal('money500');
  const ch = G.ch;
  if (!ch.cur && !ch.queue.length) { G.idle += dt; G.idleMin += dmin; } else { G.idle = 0; G.idleMin = 0; }
  if (S.needs.energy <= 0 && !sleeping && ch.label !== ACTIONS.sleep.label) {
    sayLine('¡Qué sueño! Me voy a la cama');
    startAction('sleep');
  }
  if (S.auto) think();
  const low = lowestNeed();
  if (low && S.needs[low.id] < 25 && !sleeping && G.thoughtSaid !== low.id && !ch.cur) {
    G.thoughtSaid = low.id;
    babble();
  }
  if (!low || S.needs[low.id] >= 25) G.thoughtSaid = '';
  if (G.cheerT > 0) G.cheerT -= dt;
  ch.blinkT -= dt;
  if (ch.blinkT < -0.13) ch.blinkT = 2 + Math.random() * 3;
  if (ch.anim === 'dance' || ch.cur?.music) {
    G.musicT -= dt;
    if (G.musicT <= 0) {
      G.musicT = ch.cur?.music ? 0.35 + Math.random() * 0.3 : 0.3;
      const k = Math.floor(G.time / 0.3) % 8;
      tone(NOTES[ch.cur?.music ? Math.floor(Math.random() * NOTES.length) : [0, 2, 4, 2, 3, 5, 4, 2][k]], 0.25, ch.cur?.music ? 'sine' : 'triangle', 0, 0.06);
    }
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

// ---------- muebles por grupos ----------
const GROUPS = {
  bed: ['bed', 'bedroyal'], seat: ['sofa', 'armchair'], sofa: ['sofa'], dining: ['dining'], desk: ['desk'], sink: ['sink'],
  shower: ['shower'], tub: ['bathtub'], fridge: ['fridge'], stove: ['stove'], tv: ['tv'], shelf: ['bookshelf'],
  plant: ['plant', 'bigplant', 'cactus', 'flowers', 'flowerbed'], lamp: ['nightstand', 'floorlamp'], toybox: ['toybox'],
  easel: ['easel'], piano: ['piano'], aquarium: ['aquarium'], trampoline: ['trampoline'], slide: ['slide'],
};
const NEED_ITEM = {
  bed: 'una cama', fridge: 'una nevera', stove: 'una cocina', dining: 'una mesa con sillas', desk: 'un escritorio', sink: 'un fregadero',
  shower: 'una ducha', tub: 'una bañera', tv: 'una tele', shelf: 'una estantería', plant: 'plantas', lamp: 'una lámpara',
};
const has = (group) => G.items.some((it) => GROUPS[group].includes(it.type));
const hasPool = () => G.house.map.some((r) => r.includes('w'));
function missing(...groups) {
  const g = groups.find((x) => !has(x));
  if (!g) return false;
  if (!G.quiet) toast(`🛍️ Necesitas ${NEED_ITEM[g] || 'ese mueble'}. ¡Cómpralo en la tienda!`);
  return true;
}

// ---------- acciones ----------
const go = (target, extra = {}) => ({ type: 'go', target, ...extra });
const act = (o) => ({ type: 'act', ...o });
const fn = (f) => ({ type: 'fn', f });
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TREATS = {
  fruit: { emoji: '🍉', name: 'Comer fruta', gain: { hunger: 20 } },
  cookies: { emoji: '🍪', name: 'Comer galletas', gain: { hunger: 12, fun: 8 } },
  icecream: { emoji: '🍦', name: 'Comer helado', gain: { hunger: 10, fun: 15 } },
  cake: { emoji: '🎂', name: 'Comer tarta', gain: { hunger: 35, fun: 30 } },
  pizza: { emoji: '🍕', name: 'Comer pizza', gain: { hunger: 60 } },
};
const meal = () => act({ mins: 20, gain: { hunger: 65 + 2 * lvl('cooking'), fun: lvl('cooking') }, eat: true, icon: '😋' });
const eatAt = (uid) => [go({ uid }), meal(), fn(() => { S.plate = null; })];

const ACTIONS = {
  snack: { label: 'Picar algo', emoji: '🍎', steps: () => [...(has('fridge') ? [go('fridge')] : []), act({ mins: 10, hold: pick(['🍎', '🍌', '🥕', '🧀']), gain: { hunger: 15 }, eat: true })] },
  cook: {
    label: 'Cocinar', emoji: '🍝',
    steps: () => {
      if (missing('fridge', 'stove', 'dining')) return null;
      if (S.food <= 0) { toast('🧊 La nevera está vacía. ¡Compra comida en el 🛒 súper!'); return null; }
      const dish = pick(lvl('cooking') >= 3 ? ['🍱', '🍣', '🥧', '🍝', '🥘', '🍜'] : ['🍝', '🍲', '🥘', '🍛', '🥗', '🍳']);
      let table = null;
      return [go('fridge'), act({ mins: 4, hold: '🥕' }), fn(() => { S.food--; }), go('stove', { hold: '🥕' }),
        act({ mins: 30, use: true, icon: '🍳' }), go('dining', { hold: null, onArrive: (it) => { table = it; S.plate = { id: it.uid, food: dish }; } }),
        meal(), fn(() => { if (table) S.plate = null; addSkill('cooking', 10); goal('firstmeal'); })];
    },
  },
  eat: { label: 'Comer', emoji: '😋', steps: () => (S.plate && G.byUid.get(S.plate.id) ? eatAt(S.plate.id) : null) },
  wash: { label: 'Lavarse las manos', emoji: '🧼', steps: () => (missing('sink') ? null : [go('sink'), act({ mins: 5, use: true, gain: { hygiene: 10 } })]) },
  water: { label: 'Beber agua', emoji: '🥛', steps: () => (missing('sink') ? null : [go('sink'), act({ mins: 3, hold: '🥛', gain: { hunger: 3 } })]) },
  shower: { label: 'Ducharse', emoji: '🚿', steps: () => (missing('shower') ? null : [go('shower'), act({ mins: 30, use: true, gain: { hygiene: 85 }, icon: '🫧', song: true, water: true })]) },
  bath: { label: 'Darse un baño', emoji: '🛁', steps: () => (missing('tub') ? null : [go('tub'), act({ mins: 40, gain: { hygiene: 90, fun: 15 }, song: true, water: true })]) },
  sleep: {
    label: 'Dormir', emoji: '😴',
    steps: () => {
      const s = act({ sleep: true, rate: { energy: 15 }, mins: 24 * 60, until: () => S.needs.energy >= 100 && hour() >= 7 && hour() < 21, end: () => { if (G.hideId != null) goal('sleepbed'); } });
      return has('bed') ? [go('bed'), s] : [s];
    },
  },
  nap: { label: 'Echar la siesta', emoji: '💤', steps: () => [...(has('bed') ? [go('bed')] : []), act({ sleep: true, rate: { energy: 15 }, mins: 60 })] },
  tv: {
    label: 'Ver la tele', emoji: '📺',
    steps: () => {
      if (missing('tv')) return null;
      const watch = act({ mins: 60, tv: true, rate: { fun: 40 }, icon: '📺' });
      return has('seat') ? [go('seat'), watch] : [go('tv'), watch];
    },
  },
  rest: { label: 'Descansar', emoji: '🛋️', steps: () => (has('seat') ? [go('seat'), act({ mins: 30, rate: { energy: 12 }, icon: '😌' })] : (has('bed') ? ACTIONS.nap.steps() : null)) },
  read: {
    label: 'Leer un libro', emoji: '📖',
    steps: () => {
      if (missing('shelf')) return null;
      const r = act({ mins: 45, hold: '📖', rate: { fun: 30 }, icon: '📖', end: () => addSkill('reading', 8) });
      return [go('shelf'), act({ mins: 3, hold: '📖' }), ...(has('seat') ? [go('seat', { hold: '📖' })] : []), r];
    },
  },
  pcplay: { label: 'Jugar al ordenador', emoji: '🎮', steps: () => (missing('desk') ? null : [go('desk'), act({ mins: 60, use: true, rate: { fun: 45 }, icon: '🎮' })]) },
  pcwork: { label: 'Trabajar (+15 🪙)', emoji: '💼', steps: () => (missing('desk') ? null : [go('desk'), act({ mins: 60, use: true, rate: { fun: -4 }, icon: '💼', end: () => earn(15) })]) },
  waterplant: { label: 'Regar las plantas', emoji: '💧', steps: () => (missing('plant') ? null : [go('plant'), act({ mins: 5, hold: '💧', gain: { fun: 5 }, end: () => { S.plantWater = 100; } })]) },
  lights: { label: 'Encender / apagar la luz', emoji: '💡', steps: () => (missing('lamp') ? null : [go('lamp'), act({ mins: 1 }), fn(() => { S.lights = !S.lights; tone(S.lights ? 1200 : 600, 0.05, 'square', 0, 0.05); })]) },
  toys: { label: 'Jugar con juguetes', emoji: '🧸', steps: () => [go('toybox'), act({ mins: 30, hold: pick(['🧸', '🪀', '🚂', '🪁', '🧩']), rate: { fun: 60 }, icon: '😄' })] },
  paint: { label: 'Pintar un cuadro', emoji: '🎨', steps: () => [go('easel'), act({ mins: 45, use: true, hold: '🖌️', rate: { fun: 50 }, icon: '🎨', end: sellPainting })] },
  piano: { label: 'Tocar el piano', emoji: '🎹', steps: () => [go('piano'), act({ mins: 30, rate: { fun: 60 }, icon: '🎵', music: true, end: () => addSkill('music', 8) })] },
  fish: { label: 'Mirar los peces', emoji: '🐠', steps: () => [go('aquarium'), act({ mins: 20, gain: { fun: 20 }, icon: '🐠' })] },
  jump: { label: 'Saltar', emoji: '🤸', steps: () => [go('trampoline'), act({ mins: 20, anim: 'bounce', gain: { fun: 30, energy: -5, hygiene: -3 }, icon: '🤸', end: () => addSkill('sport', 6) })] },
  slide: { label: 'Tirarse por el tobogán', emoji: '🛝', steps: () => [go('slide'), act({ mins: 15, anim: 'bounce', gain: { fun: 25, energy: -3 }, icon: '😆', end: () => addSkill('sport', 6) })] },
  swim: { label: 'Nadar', emoji: '🏊', steps: () => [go('pool'), act({ mins: 40, gain: { fun: 35, hygiene: 20, energy: -6 }, icon: '💦', end: () => { addSkill('sport', 8); goal('swim'); } })] },
  call: { label: 'Llamar a un amigo', emoji: '👫', steps: () => { const f = G.callFriend || pick(FRIENDS).id; G.callFriend = null; return [act({ mins: 30, hold: '📱', gain: { social: 55, fun: 10 }, talk: true, icon: '💬', end: () => friendUp(f, 8) })]; } },
  dance: { label: 'Bailar', emoji: '💃', steps: () => [act({ mins: 20, anim: 'dance', gain: { fun: 20, energy: -3 }, icon: '🎵', end: () => { addSkill('sport', 4); if (G.guest) friendUp(G.guest.f.id, 6); } })] },
  chat: { label: 'Charlar', emoji: '💬', steps: () => (G.guest ? [act({ mins: 20, talk: true, gain: { social: 20, fun: 5 }, icon: '💬', end: () => G.guest && friendUp(G.guest.f.id, 6) })] : null) },
  petfeed: {
    label: 'Dar de comer', emoji: '🦴',
    steps: () => {
      if (!(S.pantry.petfood > 0)) { toast('🦴 No queda comida de mascota. Cómprala en el súper o en Mascotas'); return null; }
      return [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 5, hold: '🦴', icon: '😋', end: () => { S.pet.food = 100; S.pantry.petfood--; addFloat('🍖'); } }), fn(() => { G.pet.hold = false; })];
    },
  },
  petpet: { label: 'Acariciar', emoji: '💕', steps: () => [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 5, gain: { fun: 5, social: 5 }, icon: '💕', end: () => { S.pet.love = Math.min(100, S.pet.love + 20); addFloat('💕'); } }), fn(() => { G.pet.hold = false; })] },
  petplay: { label: 'Jugar con la pelota', emoji: '⚾', steps: () => [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 15, anim: 'bounce', petPlay: true, gain: { fun: 15, energy: -3 }, icon: '⚾', end: () => { S.pet.love = Math.min(100, S.pet.love + 25); } }), fn(() => { G.pet.hold = false; })] },
  petwalk: { label: 'Sacar a pasear', emoji: '🦮', steps: () => [go('exit'), act({ mins: 40, out: true, gain: { fun: 15, social: 5, energy: -5 }, end: () => { S.pet.love = Math.min(100, S.pet.love + 30); S.pet.food = Math.max(0, S.pet.food - 10); addSkill('sport', 5); } })] },
  hello: { label: 'Saludar', emoji: '👋', steps: () => [act({ mins: 2, hold: '👋', talk: true }), fn(() => say(`¡Hola! Me llamo ${S.av.name}`))] },
  wake: { label: 'Despertar', emoji: '☀️', steps: () => [] },
  work: { label: 'Ir a trabajar', emoji: '💼', steps: () => { setTimeout(openJobs, 0); return null; } },
  outside: {
    label: 'Salir al barrio', emoji: '🗺️',
    steps: () => {
      if (hour() >= 21 || hour() < 7) { toast('🌙 Es de noche. ¡Mejor quedarse en casa!'); return null; }
      return [go('exit'), fn(() => goTown())];
    },
  },
};
for (const [k, t] of Object.entries(TREATS)) {
  ACTIONS[`treat_${k}`] = {
    label: t.name, emoji: t.emoji,
    steps: () => [go('fridge'), act({ mins: 2, hold: t.emoji }), fn(() => { S.pantry[k] = Math.max(0, (S.pantry[k] || 0) - 1); }),
      ...(has('dining') ? [go('dining', { hold: t.emoji })] : []), act({ mins: 12, hold: t.emoji, gain: t.gain, eat: true, icon: '😋' })],
  };
}
const FUN = ['tv', 'pcplay', 'read', 'dance', 'toys', 'paint', 'piano', 'fish', 'jump', 'slide', 'swim'];
const FUN_NEEDS = { tv: 'tv', pcplay: 'desk', read: 'shelf', toys: 'toybox', paint: 'easel', piano: 'piano', fish: 'aquarium', jump: 'trampoline', slide: 'slide' };

function startAction(name) {
  closeMenu();
  tutEvent(name);
  const a = ACTIONS[name];
  cancelAll();
  const steps = a.steps();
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
  ch.slide = null;
  ch.label = '';
  ch.hold = null;
  if (G.pet) G.pet.hold = false;
  standUp();
}

function standUp() {
  const ch = G.ch;
  if (ch.at && ch.from) { ch.x = ch.from[0]; ch.y = ch.from[1]; }
  ch.at = null;
  ch.from = null;
  ch.swim = false;
  G.hideId = null;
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
    if (s.gain) for (const [k, v] of Object.entries(s.gain)) S.needs[k] = clamp(S.needs[k] + (v / s.mins) * dmin);
    if (s.rate) for (const [k, v] of Object.entries(s.rate)) S.needs[k] = clamp(S.needs[k] + (v / 60) * dmin);
    if (s.eat) { s.chew = (s.chew || 0) + dt; if (s.chew > 0.5) { s.chew = 0; tone(180 + Math.random() * 80, 0.05, 'square', 0, 0.03); } }
    if (s.left <= 0 || s.until?.()) finishStep();
  } else {
    finishStep();
  }
}

// Busca el mueble del grupo más cercano al que se pueda llegar y el camino hasta él.
function route(target) {
  const ch = G.ch;
  const start = [Math.round(ch.x), Math.round(ch.y)];
  const { cols, rows } = G.size;
  const key = (x, y) => y * cols + x;
  const prev = new Map([[key(...start), null]]);
  const q = [start];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of N4) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !G.walk[ny][nx] || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  const pathTo = ([x, y]) => {
    const path = [];
    let k = key(x, y);
    while (k != null) { path.unshift([k % cols, Math.floor(k / cols)]); k = prev.get(k); }
    path.shift();
    return path;
  };
  let cands = [];
  if (target === 'pet') {
    const px = Math.round(G.pet?.x ?? -9);
    const py = Math.round(G.pet?.y ?? -9);
    cands = [{ item: null, tiles: N4.map(([dx, dy]) => [px + dx, py + dy]).filter(([x, y]) => G.walk[y]?.[x]) }];
  } else if (target === 'exit') {
    cands = [{ item: null, tiles: [exitOf(G.house)] }];
  } else if (target === 'pool') {
    const tiles = [];
    G.house.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'w') for (const [dx, dy] of N4) if (G.walk[y + dy]?.[x + dx]) tiles.push([x + dx, y + dy, x, y]); }));
    cands = [{ item: 'pool', tiles }];
  } else {
    const list = typeof target === 'object' ? [G.byUid.get(target.uid)].filter(Boolean) : G.items.filter((it) => GROUPS[target].includes(it.type));
    cands = list.map((it) => ({ item: it, tiles: sides(it, G.walk) }));
  }
  let best = null;
  for (const c of cands) {
    for (const t of c.tiles) {
      const k = key(t[0], t[1]);
      if (!prev.has(k)) continue;
      const path = pathTo(t);
      if (!best || path.length < best.path.length) best = { item: c.item, tile: t, path };
    }
  }
  return best;
}

function startStep(s) {
  const ch = G.ch;
  if (s.type === 'go') {
    if ('hold' in s) ch.hold = s.hold;
    if (typeof s.target === 'object' && ch.at === s.target.uid) { ch.path = []; s.onArrive?.(G.byUid.get(ch.at)); return; }
    if (typeof s.target === 'string' && GROUPS[s.target] && ch.at && GROUPS[s.target].includes(G.byUid.get(ch.at)?.type)) { s.onArrive?.(G.byUid.get(ch.at)); ch.path = []; return; }
    standUp();
    const r = route(s.target);
    if (!r) { toast('¡Uy! No puedo llegar ahí'); ch.cur = null; ch.queue = []; ch.label = ''; return; }
    ch.path = r.path;
    ch.goal = r;
  } else if (s.type === 'act') {
    s.left = s.mins;
    if (s.hold !== undefined) ch.hold = s.hold;
    const here = ch.at && G.byUid.get(ch.at);
    const near = ch.goal?.item && ch.goal.item !== 'pool' ? ch.goal.item : null;
    if (s.use) G.useId = (here || near)?.uid ?? null;
    if (s.tv) {
      const tvs = G.items.filter((it) => it.type === 'tv');
      tvs.sort((a, b) => Math.hypot(a.x - ch.x, a.y - ch.y) - Math.hypot(b.x - ch.x, b.y - ch.y));
      G.tvId = tvs[0]?.uid ?? null;
      tone(660, 0.1, 'square', 0, 0.04); tone(990, 0.15, 'square', 0.1, 0.04);
    }
    if (s.sleep) {
      G.sleeper = true;
      if (S.lights) S.lights = false;
      tone(500, 0.7, 'sine', 0, 0.07, 260);
    }
    if (s.anim) ch.anim = s.anim;
    if (s.out) G.out = true;
    if (s.petPlay) G.petPlay = true;
    if (s.talk) { ch.talking = true; G.talkT = 0; }
    if (s.song) babble(6);
    if (s.water) setWater(true);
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
    if (s.type === 'act') ch.hold = null;
    const it = ch.at && ch.at !== 'pool' ? G.byUid.get(ch.at) : null;
    if (ch.at === 'pool' || (it && TYPES[it.type].use && (TYPES[it.type].use.hide || TYPES[it.type].use.pose !== 'sit'))) standUp();
  }
}

function endStep(s, done) {
  const ch = G.ch;
  if (s.type !== 'act') return;
  if (s.use) G.useId = null;
  if (s.water) setWater(false);
  if (s.tv) G.tvId = null;
  if (s.anim) ch.anim = null;
  if (s.out) G.out = false;
  if (s.petPlay) G.petPlay = false;
  if (s.talk) ch.talking = false;
  if (s.sleep) {
    G.sleeper = false;
    if (S.needs.energy > 90) sayLine('¡Buenos días!');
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
  if (S.money < n) { toast('🪙 No tienes bastantes monedas. ¡Ve a trabajar! 💼'); return false; }
  S.money -= n;
  tone(990, 0.08, 'triangle', 0, 0.06);
  if (G) addFloat(`−${n} 🪙`);
  return true;
}

function arrive(kind, p_id) {
  tone(880, 0.3, 'sine', 0, 0.12);
  tone(660, 0.5, 'sine', 0.3, 0.12);
  if (kind === 'pizza') {
    const table = G.items.find((it) => it.type === 'dining' && !(S.plate && S.plate.id === it.uid));
    if (table && !S.plate) { S.plate = { id: table.uid, food: '🍕' }; toast('🔔 ¡Ding dong! Ha llegado la pizza. Está en la mesa 🍕'); }
    else { S.pantry.pizza = (S.pantry.pizza || 0) + 1; toast('🔔 ¡Ha llegado la pizza! Está en la nevera 🍕'); }
  } else if (kind === 'guest') {
    arriveGuest(p_id);
  } else if (kind === 'food') {
    S.food = Math.min(30, S.food + 6);
    toast('🔔 ¡Ha llegado la compra! La nevera está llena 🥕🧀🍅');
  }
}

// ---------- caminar ----------
function moveAlong(dt) {
  const ch = G.ch;
  if (ch.slide) {
    const sl = ch.slide;
    sl.t = Math.min(1, sl.t + dt * 4);
    ch.x = sl.fx + (sl.tx - sl.fx) * sl.t;
    ch.y = sl.fy + (sl.ty - sl.fy) * sl.t;
    if (sl.t >= 1) {
      ch.slide = null;
      ch.pose = sl.pose === 'sit' ? 'sit' : 'stand';
      ch.sort = sl.sort;
      if (sl.hide) G.hideId = ch.at;
      if (sl.swim) ch.swim = true;
      ch.cur?.onArrive?.(sl.item);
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
  const before = Math.floor(ch.step / Math.PI);
  ch.step += dt * 11;
  if (Math.floor(ch.step / Math.PI) !== before) tone(150 + Math.random() * 40, 0.03, 'triangle', 0, 0.015);
  if (d <= stepLen) {
    ch.x = tx;
    ch.y = ty;
    ch.path.shift();
    if (!ch.path.length) arrived();
  } else {
    ch.x += (dx / d) * stepLen;
    ch.y += (dy / d) * stepLen;
  }
}

function arrived() {
  const ch = G.ch;
  ch.pose = 'stand';
  const goal = ch.goal;
  if (!goal || ch.cur?.type !== 'go') return;
  if (goal.item === 'pool') {
    const [, , wx, wy] = goal.tile;
    ch.at = 'pool';
    ch.from = [goal.tile[0], goal.tile[1]];
    ch.slide = { t: 0, fx: ch.x, fy: ch.y, tx: wx, ty: wy, pose: 'stand', sort: wy + 0.7, swim: true };
    return;
  }
  const it = goal.item;
  const use = it && TYPES[it.type].use;
  if (use) {
    ch.at = it.uid;
    ch.from = [ch.x, ch.y];
    ch.slide = { t: 0, fx: ch.x, fy: ch.y, tx: it.x + use.dx, ty: it.y + use.dy, pose: use.pose, sort: use.sort != null ? it.y + use.sort : null, hide: use.hide, item: it };
  } else {
    ch.cur?.onArrive?.(it);
  }
}

function walkTo(x, y) {
  cancelAll();
  const res = routeTile(x, y);
  if (!res) return;
  G.ch.path = res;
  G.ch.goal = null;
  G.ch.cur = { type: 'go', target: null };
  G.marker = { x, y, t: G.time };
}

function routeTile(x, y) {
  const ch = G.ch;
  const { cols, rows } = G.size;
  const key = (a, b) => b * cols + a;
  const start = [Math.round(ch.x), Math.round(ch.y)];
  const prev = new Map([[key(...start), null]]);
  const q = [start];
  while (q.length) {
    const [cx, cy] = q.shift();
    if (cx === x && cy === y) {
      const path = [];
      let k = key(cx, cy);
      while (k != null) { path.unshift([k % cols, Math.floor(k / cols)]); k = prev.get(k); }
      path.shift();
      return path;
    }
    for (const [dx, dy] of N4) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !G.walk[ny][nx] || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(cx, cy));
      q.push([nx, ny]);
    }
  }
  return null;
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
  if (plateOk() && n.hunger < 75) { startAction('eat'); return; }
  if (darkness() > 0.5 && !S.lights && has('lamp')) { startAction('lights'); return; }
  if (S.pet && G.pet && S.pet.food < 30 && S.pantry.petfood > 0) { startAction('petfeed'); return; }
  if (S.pet && G.pet && S.pet.love < 30) { startAction(Math.random() < 0.5 ? 'petpet' : 'petplay'); return; }
  const low = lowestNeed();
  G.quiet = true;
  if (n[low.id] < 40) { fixNeed(low.id); G.quiet = false; return; }
  G.quiet = false;
  if (S.plantWater < 25 && has('plant')) { startAction('waterplant'); return; }
  if (Math.random() < 0.5) {
    for (let k = 0; k < 30; k++) {
      const x = 1 + Math.floor(Math.random() * (G.size.cols - 2));
      const y = 1 + Math.floor(Math.random() * (G.size.rows - 2));
      if (G.walk[y][x]) { walkTo(x, y); G.marker = null; break; }
    }
  } else if (n.fun < 75) {
    fixNeed('fun');
  }
}

function funChoices() {
  return FUN.filter((a) => (a === 'swim' ? hasPool() : !FUN_NEEDS[a] || has(FUN_NEEDS[a])));
}

function plateOk() {
  if (S.plate && !G.byUid.get(S.plate.id)) S.plate = null;
  return !!S.plate;
}

function fixNeed(id) {
  const n = S.needs;
  const h = hour();
  if (id === 'hunger') {
    const treat = Object.keys(TREATS).find((k) => (S.pantry[k] || 0) > 0);
    if (plateOk()) startAction('eat');
    else if (S.food > 0 && has('stove') && has('dining')) startAction('cook');
    else if (treat && has('fridge')) startAction(`treat_${treat}`);
    else startAction('snack');
  } else if (id === 'energy') startAction(h >= 20 || h < 7 ? 'sleep' : n.energy < 45 ? 'nap' : 'rest');
  else if (id === 'hygiene') startAction(has('shower') ? 'shower' : has('tub') ? 'bath' : hasPool() ? 'swim' : 'wash');
  else if (id === 'fun') startAction(pick(funChoices()));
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
  toast(S.auto ? `🤖 ${S.av.name} piensa solo cuando no le dices nada` : '🤖 Ahora tú decides todo');
  updateButtons();
}

// ---------- tocar y arrastrar ----------
function localPoint(e) {
  const r = G.canvas.getBoundingClientRect();
  const px = e.clientX - r.left;
  const py = e.clientY - r.top;
  return { px, py, wx: (px + G.cam.x) / G.T, wy: (py + G.cam.y - G.top) / G.T };
}

function hitItem(p, withRugs) {
  const list = G.items.filter((it) => withRugs || it.type !== 'rug').sort((a, b) => {
    const fa = TYPES[a.type].flat ? -100 : 0;
    const fb = TYPES[b.type].flat ? -100 : 0;
    return (b.y + TYPES[b.type].h + fb) - (a.y + TYPES[a.type].h + fa);
  });
  for (const it of list) {
    const t = TYPES[it.type];
    if (p.wx >= it.x && p.wx <= it.x + t.w && p.wy >= it.y - (t.tall || 0) && p.wy <= it.y + t.h) return it;
  }
  return null;
}

function onDown(e) {
  e.preventDefault();
  if (!$('#life-menu').hidden) { closeMenu(); G.ptr = null; return; }
  const p = localPoint(e);
  G.ptr = { sx: p.px, sy: p.py, lx: p.px, ly: p.py, moved: false, mode: 'pan' };
  if (G.decor) {
    const it = hitItem(p, true);
    if (it) {
      G.ptr.mode = 'drag';
      G.decor.sel = it.uid;
      G.decor.drag = { it, ox: p.wx - it.x, oy: p.wy - it.y, nx: it.x, ny: it.y, ok: true };
      updateDecorPanel();
    }
  }
  try { G.canvas.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
}

function onMove(e) {
  if (!G?.ptr) return;
  const p = localPoint(e);
  const P = G.ptr;
  if (Math.hypot(p.px - P.sx, p.py - P.sy) > 8) P.moved = true;
  if (P.mode === 'drag') {
    const d = G.decor.drag;
    const nx = Math.round(p.wx - d.ox);
    const ny = Math.round(p.wy - d.oy);
    if (nx !== d.nx || ny !== d.ny) {
      d.nx = nx;
      d.ny = ny;
      d.why = canPlace(G.house, G.items, d.it, nx, ny);
      d.ok = !d.why;
      tone(d.ok ? 880 : 300, 0.03, 'triangle', 0, 0.04);
    }
  } else if (P.moved) {
    G.cam.x -= p.px - P.lx;
    G.cam.y -= p.py - P.ly;
    clampCam();
    G.panT = G.time;
  }
  P.lx = p.px;
  P.ly = p.py;
}

const WHY = { wall: '🧱 Ahí no cabe', busy: '🪑 Ahí ya hay otro mueble', block: '🚶 Así no se podría pasar' };

function onUp(e) {
  if (!G?.ptr) return;
  const P = G.ptr;
  G.ptr = null;
  const p = localPoint(e);
  if (P.mode === 'drag') {
    const d = G.decor.drag;
    G.decor.drag = null;
    if (P.moved && (d.nx !== d.it.x || d.ny !== d.it.y)) {
      if (d.ok) { d.it.x = d.nx; d.it.y = d.ny; rebuildWalk(); sfxPlace(); goal('decor'); save(); }
      else { toast(WHY[d.why] || '🧱 Ahí no cabe'); tone(230, 0.16, 'triangle', 0, 0.08); }
    }
    updateDecorPanel();
    return;
  }
  if (!P.moved) {
    if (G.decor) { G.decor.sel = null; updateDecorPanel(); return; }
    onTap(p);
  }
}

function sfxPlace() { tone(660, 0.06, 'triangle'); tone(990, 0.1, 'triangle', 0.06); }

function onTap(p) {
  const { px, py, wx, wy } = p;
  const ch = G.ch;
  if (!G.hideId && !ch.swim) {
    const cx = ch.x + 0.5;
    const cy = ch.y + 0.7;
    if (Math.abs(wx - cx) < 0.55 && wy < cy + 0.15 && wy > cy - 1.9) { openCharMenu(px, py); return; }
  }
  const gu = G.guest;
  if (gu && Math.abs(wx - (gu.x + 0.5)) < 0.55 && wy < gu.y + 0.85 && wy > gu.y - 1.2) { openGuestMenu(px, py); return; }
  const pe = G.pet;
  if (pe && !G.out && Math.abs(wx - (pe.x + 0.5)) < 0.5 && Math.abs(wy - (pe.y + 0.45)) < 0.5) { openPetMenu(px, py); return; }
  const it = hitItem(p, false);
  if (it) { openItemMenu(it, px, py); return; }
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  const c = G.house.map[ty]?.[tx];
  if (c === 'w') { openMenu('🏊 Piscina', [{ emoji: '🏊', label: 'Nadar', onClick: () => wakeAnd('swim') }], px, py); return; }
  if (c === 'E') { openMenu('🚪 Puerta', ['work', 'outside'].map((id) => menuItem(id)), px, py); return; }
  if (G.walk[ty]?.[tx]) {
    if (G.sleeper) { toast('😴 Está durmiendo. Toca la cama para despertar'); return; }
    walkTo(tx, ty);
    tone(800, 0.05, 'triangle', 0, 0.05);
  }
}

function wakeAnd(id) {
  if (G.sleeper) cancelAll();
  startAction(id);
}

function menuItem(id) {
  return {
    emoji: ACTIONS[id].emoji,
    label: ACTIONS[id].label,
    onClick: () => {
      if (id === 'wake') { closeMenu(); cancelAll(); sayLine('¡Buenos días!'); return; }
      wakeAnd(id);
    },
  };
}

function openItemMenu(it, px, py) {
  tone(900, 0.05, 'triangle', 0, 0.06);
  const t = TYPES[it.type];
  let title = `${t.emoji} ${t.name}`;
  let acts = [...t.acts];
  if (GROUPS.bed.includes(it.type) && G.sleeper && G.hideId === it.uid) acts = ['wake'];
  if (it.type === 'fridge') {
    title += ` · 🥕 ${S.food}`;
    for (const k of Object.keys(TREATS)) if ((S.pantry[k] || 0) > 0) acts.push(`treat_${k}`);
  }
  if (it.type === 'dining') acts = S.plate && S.plate.id === it.uid ? ['eat'] : ['cook', 'snack'];
  if (GROUPS.lamp.includes(it.type)) title = `💡 Luz ${S.lights ? 'encendida' : 'apagada'}`;
  if (!acts.length) { toast(`${t.emoji} ¡Qué ${t.name.toLowerCase()} más bonito!`); return; }
  openMenu(title, acts.map((id) => {
    const m = menuItem(id);
    if (id.startsWith('treat_')) m.label += ` (${S.pantry[id.slice(6)]})`;
    return m;
  }), px, py);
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
  openMenu('💼 ¿Dónde trabajas hoy?', JOBS.map((j) => {
    const { level } = jobInfo(j.id);
    return { emoji: j.emoji, label: `${j.name} · ${'⭐'.repeat(level)}`, onClick: () => goWork(j.id) };
  }), G.vw / 2, G.vh / 2);
}

function goWork(id) {
  closeMenu();
  const why = canWork();
  if (why) { toast(why); sayLine(why.replace(/^\S+\s/, '')); return; }
  cancelAll();
  G.ch.queue = [go('exit'), fn(() => launchJob(id))];
  G.ch.label = 'Ir a trabajar';
  G.ch.labelEmoji = '💼';
}

function launchJob(id) {
  cancelAll();
  save();
  const { level } = jobInfo(id);
  startJob(id, { level, av: S.av, onEnd: (res) => jobDone(id, res) });
}

function jobDone(id, { earned, full, again }) {
  const before = jobInfo(id).level;
  if (full) {
    S.jobs[id] = { shifts: jobInfo(id).shifts + 1 };
    goal('work1');
    if (Object.keys(S.jobs).length >= 4) goal('alljobs');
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
  stopPlace();
  show('life');
  G.last = performance.now();
  const [ex, ey] = exitOf(G.house);
  G.ch.x = ex; G.ch.y = ey;
  G.idle = 0; G.idleMin = 0;
  centerCam(true);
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
  openMenu('📱 Teléfono', [
    { emoji: '👫', label: 'Llamar a un amigo', onClick: () => friendMenu('📱 ¿A quién llamas?', (f) => { G.callFriend = f.id; wakeAnd('call'); }) },
    { emoji: '🏠', label: 'Invitar a un amigo a casa', onClick: () => friendMenu('🏠 ¿A quién invitas?', invite) },
    { emoji: '🍕', label: 'Pedir pizza (20 🪙)', onClick: () => { closeMenu(); if (S.pending.some((p) => p.kind === 'pizza')) { toast('🍕 La pizza ya está en camino'); return; } if (spend(20)) { S.pending.push({ kind: 'pizza', at: S.t + 30 }); toast('🍕 ¡Pedida! Llegará en 30 minutos'); } } },
    { emoji: '🛒', label: 'Supermercado', onClick: () => { closeMenu(); goShop('super'); } },
  ], G.vw / 2, G.vh / 2);
}

function friendMenu(title, onPick) {
  openMenu(title, FRIENDS.map((f) => ({ emoji: hearts(S.friends[f.id] || 0).slice(0, 2), label: `${f.name} · ${friendWord(S.friends[f.id] || 0)}`, onClick: () => { closeMenu(); onPick(f); } })), G.vw / 2, G.vh / 2);
}

function invite(f) {
  if (G.guest || S.pending.some((p) => p.kind === 'guest')) { toast('🏠 Ya tienes una visita'); return; }
  if (hour() >= 20 || hour() < 8) { toast(`🌙 Es muy tarde, ${f.name} está en su casa. ¡Invítale mañana!`); return; }
  S.pending.push({ kind: 'guest', id: f.id, at: S.t + 20 });
  toast(`🏠 ¡${f.name} vendrá en 20 minutos!`);
  sayLine('¡Qué bien!');
}

// ---------- barrio, objetivos y habilidades ----------
function note(text) {
  const n = $('#life-note');
  n.textContent = text;
  n.hidden = false;
  clearTimeout(note.t);
  note.t = setTimeout(() => { n.hidden = true; }, 3500);
}

function goal(id) {
  if (!S || S.goals[id]) return;
  const g = GOALS.find((x) => x.id === id);
  if (!g) return;
  S.goals[id] = true;
  S.money += g.reward;
  note(`🏆 ¡Objetivo cumplido! ${g.emoji} ${g.name} · +${g.reward} 🪙`);
  if (G) G.cheerT = 1.8;
  sfx.win();
  save();
}

const lvl = (k) => skillLevel(S.skills[k]);
function addSkill(id, xp) {
  const before = lvl(id);
  S.skills[id] = (S.skills[id] || 0) + xp;
  const after = lvl(id);
  if (after > before) {
    const sk = SKILLS.find((x) => x.id === id);
    note(`⭐ ¡${sk.emoji} ${sk.name} sube a nivel ${after}!`);
    tone(880, 0.1, 'sine'); tone(1320, 0.2, 'sine', 0.1);
    if (after >= 3) goal('skill3');
    if (after >= 10) goal('skill10');
  }
}

function sellPainting() {
  addSkill('art', 8);
  const l = lvl('art');
  if (l >= 2) { const n = 4 + 3 * l; earn(n); toast(`🖼️ ¡Has vendido tu cuadro por ${n} 🪙!`); }
}

function friendUp(id, n) {
  const f = friendById(id);
  if (!f) return;
  const before = S.friends[id] || 0;
  const after = Math.min(100, before + n);
  S.friends[id] = after;
  if (before < 50 && after >= 50) { note(`👫 ¡${f.name} ya es tu amigo!`); goal('friend1'); }
  if (before < 80 && after >= 80) { note(`💖 ¡${f.name} es tu mejor amigo!`); goal('bestfriend'); }
}

// Pasa el tiempo fuera de casa (en el barrio).
function passTime(mins, gains = {}) {
  const steps = Math.max(1, Math.ceil(mins / 5));
  const dm = mins / steps;
  for (let i = 0; i < steps; i++) {
    S.t += dm;
    for (const n of NEEDS) S.needs[n.id] = clamp(S.needs[n.id] - (n.decay / 60) * dm);
    for (const [k, v] of Object.entries(gains)) S.needs[k] = clamp(S.needs[k] + v / steps);
    S.plantWater = Math.max(0, S.plantWater - dm / 60);
    if (S.pet) { S.pet.food = Math.max(0, S.pet.food - (4 / 60) * dm); S.pet.love = Math.max(0, S.pet.love - (2 / 60) * dm); }
  }
}

function clockText() {
  const m = Math.floor(clockMin());
  return `${darkness() > 0.5 ? '🌙' : '☀️'} Día ${day()} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function townApi() {
  return {
    S,
    pass: passTime,
    goal,
    skill: addSkill,
    friendUp,
    spend: (n) => { if (S.money < n) return false; S.money -= n; tone(990, 0.08, 'triangle', 0, 0.06); return true; },
    earn: (n) => { S.money += n; tone(1320, 0.08, 'square', 0, 0.06); },
    save,
    clockText,
    home: backHome,
    shop: (tab) => { save(); openShop(shopApi(() => openTown(townApi())), tab); },
    job: (id) => { const why = canWork(); if (why) { note(why); return; } launchJob(id); },
    late: () => { if (hour() >= 21 || hour() < 7) { note('🌙 ¡Se ha hecho de noche! Vuelves a casa'); backHome(); return true; } return false; },
    askName,
    tutorial: replayTutorial,
    music: () => S.music,
  };
}

function goTown() {
  cancelAll();
  save();
  openTown(townApi());
}

function backHome() {
  stopPlace();
  if (!G) return;
  show('life');
  G.last = performance.now();
  resize();
  if (!G.walk[Math.round(G.ch.y)]?.[Math.round(G.ch.x)] || G.ch.at) { cancelAll(); }
  updatePanel();
  centerCam(true);
}

function askName(text, suggestion) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    const inp = $('#dlg-input');
    $('#dlg-text').textContent = text;
    inp.hidden = false;
    inp.setAttribute('inputmode', 'text');
    inp.maxLength = 12;
    inp.value = suggestion;
    const done = (v) => { box.hidden = true; inp.hidden = true; inp.setAttribute('inputmode', 'numeric'); resolve(v); };
    const ok = el('button', { className: 'big-btn primary', textContent: '✅ Vale' });
    ok.onclick = () => done(inp.value.trim() || suggestion);
    const no = el('button', { className: 'big-btn', textContent: 'Cancelar' });
    no.onclick = () => done(null);
    $('#dlg-buttons').replaceChildren(no, ok);
    box.hidden = false;
  });
}

// ---------- mascota en casa ----------
function initPet() {
  if (!S.pet) { G.pet = null; return; }
  G.pet = { x: G.ch.x, y: G.ch.y, path: [], wait: 1, flip: false, hold: false, hop: 0 };
}

function tilesAround(x, y, r) {
  const out = [];
  for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (G.walk[yy]?.[xx] && !(xx === x && yy === y)) out.push([xx, yy]);
  return out;
}

function stepTo(e, dt, speed) {
  const [tx, ty] = e.path[0];
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy);
  if (Math.abs(dx) > 0.01) e.flip = dx < 0;
  if (d <= speed * dt) { e.x = tx; e.y = ty; e.path.shift(); } else { e.x += (dx / d) * speed * dt; e.y += (dy / d) * speed * dt; }
  e.step = (e.step || 0) + dt * 11;
}

function updatePet(dt, dmin) {
  const p = G.pet;
  const sp = S.pet;
  if (!sp) return;
  if (!p) initPet();
  sp.food = Math.max(0, sp.food - ((G.sleeper ? 1 : 4) / 60) * dmin);
  sp.love = Math.max(0, sp.love - ((G.sleeper ? 0.5 : 2) / 60) * dmin);
  if (!G.pet || G.pet.hold || G.sleeper || G.out) return;
  const e = G.pet;
  if (e.path.length) { stepTo(e, dt, 3); return; }
  e.wait -= dt;
  if (e.wait > 0) return;
  e.wait = 1.5 + Math.random() * 3;
  if (Math.random() < 0.06) petSound(sp.kind);
  const ch = G.ch;
  const far = Math.hypot(e.x - ch.x, e.y - ch.y) > 2.5;
  const targets = far && Math.random() < 0.75 ? tilesAround(Math.round(ch.x), Math.round(ch.y), 1) : tilesAround(Math.round(e.x), Math.round(e.y), 3);
  if (!targets.length) return;
  e.path = routeFrom([Math.round(e.x), Math.round(e.y)], [pick(targets)]) || [];
}

function openPetMenu(px, py) {
  const sp = S.pet;
  petSound(sp.kind);
  const acts = ['petfeed', 'petpet', 'petplay'];
  if (sp.kind === 'dog') acts.push('petwalk');
  openMenu(`${PETS[sp.kind].emoji} ${sp.name} · 🍖 ${Math.round(sp.food)}% ❤️ ${Math.round(sp.love)}%`, acts.map((id) => {
    const m = menuItem(id);
    if (id === 'petfeed') m.label += ` (🦴 ${S.pantry.petfood || 0})`;
    return m;
  }), px, py);
}

// ---------- visitas ----------
function arriveGuest(id) {
  const f = friendById(id);
  if (!f) return;
  const [ex, ey] = exitOf(G.house);
  G.guest = { f, x: ex, y: ey, path: [], wait: 0.5, until: S.t + 120, leaving: false, talkT: 2, bubble: null };
  toast(`🔔 ¡Ding dong! Ha llegado ${f.name}`);
  sayLine(`¡Hola, ${f.name}!`);
  friendUp(id, 5);
  goal('visit');
}

function leaveGuest() {
  const gu = G.guest;
  if (!gu || gu.leaving) return;
  gu.leaving = true;
  gu.bubble = { text: '👋', until: G.time + 2 };
  gu.path = routeFrom([Math.round(gu.x), Math.round(gu.y)], [exitOf(G.house)]) || [];
}

function updateGuest(dt, dmin) {
  const gu = G.guest;
  if (!gu) return;
  if (!gu.leaving && (S.t > gu.until || G.sleeper)) leaveGuest();
  if (!gu.leaving) {
    S.needs.social = clamp(S.needs.social + (25 / 60) * dmin);
    S.needs.fun = clamp(S.needs.fun + (8 / 60) * dmin);
    friendUp(gu.f.id, (6 / 60) * dmin);
  }
  if (gu.path.length) { stepTo(gu, dt, 2.4); return; }
  if (gu.leaving) {
    G.guest = null;
    toast(`👋 ${gu.f.name} se ha ido a su casa`);
    return;
  }
  gu.talkT -= dt;
  if (gu.talkT <= 0) {
    gu.talkT = 2.5 + Math.random() * 2.5;
    gu.bubble = { text: pick(['💬', '😄', '😂', '👍', '❤️', '🎵']), until: G.time + 1.5 };
    const base = gu.f.g === 'chica' ? 600 : 430;
    for (let i = 0; i < 3; i++) tone(base + Math.random() * 200, 0.06, 'triangle', i * 0.08, 0.04);
  }
  gu.wait -= dt;
  if (gu.wait > 0) return;
  gu.wait = 1.2;
  const ch = G.ch;
  if (Math.hypot(gu.x - ch.x, gu.y - ch.y) > 1.6) {
    const t = tilesAround(Math.round(ch.x), Math.round(ch.y), 1);
    if (t.length) gu.path = routeFrom([Math.round(gu.x), Math.round(gu.y)], t) || [];
  }
}

function openGuestMenu(px, py) {
  const f = G.guest.f;
  openMenu(`${f.name} · ${hearts(S.friends[f.id] || 0)}`, [
    menuItem('chat'),
    { emoji: '💃', label: 'Bailar juntos', onClick: () => startAction('dance') },
    { emoji: '👋', label: 'Despedirse', onClick: () => { closeMenu(); leaveGuest(); } },
  ], px, py);
}

function routeFrom(start, targets) {
  const { cols, rows } = G.size;
  const key = (a, b) => b * cols + a;
  const want = new Set(targets.map(([x, y]) => key(x, y)));
  const prev = new Map([[key(...start), null]]);
  const q = [start];
  while (q.length) {
    const [cx, cy] = q.shift();
    if (want.has(key(cx, cy))) {
      const path = [];
      let k = key(cx, cy);
      while (k != null) { path.unshift([k % cols, Math.floor(k / cols)]); k = prev.get(k); }
      path.shift();
      return path;
    }
    for (const [dx, dy] of N4) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !G.walk[ny][nx] || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(cx, cy));
      q.push([nx, ny]);
    }
  }
  return null;
}

// ---------- tienda ----------
function shopApi(onBack) {
  return {
    S,
    back: onBack || (() => { show('life'); G.last = performance.now(); resize(); }),
    buyItem: async (e) => {
      if (!spend(e.price)) { note('🪙 No tienes bastantes monedas. ¡Ve a trabajar! 💼'); refreshShop(); return; }
      S.storage.push({ type: e.type, color: e.color || undefined });
      goal('buyfurn');
      sfx.good();
      save();
      refreshShop();
      const r = await dialog({
        text: `¡Has comprado ${TYPES[e.type].name}! ¿Lo colocas ya en casa?`,
        buttons: [{ label: '🛍️ Seguir comprando', value: false }, { label: '🏡 Colocarlo', value: true }],
      });
      if (r) { stopPlace(); show('life'); G.last = performance.now(); resize(); enterDecor(); placeFromStorage(S.storage.length - 1); }
    },
    buyFood: (f) => {
      if (!spend(f.price)) { note('🪙 No tienes bastantes monedas. ¡Ve a trabajar! 💼'); refreshShop(); return; }
      if (f.id === 'food') S.food = Math.min(30, S.food + 6);
      else if (f.id === 'petfood') S.pantry.petfood = (S.pantry.petfood || 0) + 5;
      else S.pantry[f.id] = (S.pantry[f.id] || 0) + 1;
      note(`${f.emoji} ¡Comprado! Está en la nevera`);
      sfx.good();
      save();
      refreshShop();
    },
    buyHouse: async (h) => {
      if (S.money < h.price) { note('🪙 Aún no tienes bastantes monedas. ¡Ve a trabajar! 💼'); sfx.wrong(); return; }
      const r = await dialog({
        text: `¿Comprar ${h.name} por ${h.price} 🪙? Tus muebles de ahora se quedan en tu casa vieja.`,
        buttons: [{ label: 'No', value: false }, { label: `Sí, comprar`, value: true }],
      });
      if (!r) return;
      S.money -= h.price;
      S.houses[h.id] = { items: h.items.map((it) => ({ ...it, uid: S.nextUid++ })) };
      moveHouse(h, true);
    },
    moveTo: (h) => moveHouse(h, false),
  };
}

function goShop(tab) {
  cancelAll();
  closeMenu();
  if (G.decor) exitDecor();
  save();
  openShop(shopApi(), tab);
}

function moveHouse(h, isNew) {
  cancelAll();
  S.home = h.id;
  S.plate = null;
  loadHouse();
  save();
  show('life');
  G.last = performance.now();
  resize();
  centerCam(true);
  sfx.win();
  G.guest = null;
  initPet();
  stopPlace();
  toast(isNew ? `🎉 ¡Bienvenido a tu ${h.name.toLowerCase()} nueva!` : `🚚 Te has mudado a ${h.name}`);
  if (isNew && h.id !== 'studio') goal('newhouse');
  if (h.id === 'mansion') goal('mansion');
  sayLine(isNew ? '¡Mi casa nueva!' : '¡Qué bien!');
}

// ---------- decorar ----------
function enterDecor() {
  closeMenu();
  cancelAll();
  G.decor = { sel: null, drag: null };
  setDecorPanel(true);
  updateDecorPanel();
  toast('🛠️ Arrastra los muebles para moverlos');
}

function exitDecor() {
  G.decor = null;
  rebuildWalk();
  const ch = G.ch;
  if (!G.walk[Math.round(ch.y)]?.[Math.round(ch.x)]) {
    const [ex, ey] = exitOf(G.house);
    ch.x = ex; ch.y = ey;
  }
  setDecorPanel(false);
  save();
}

function setDecorPanel(on) {
  $('#life-normal').hidden = on;
  $('#life-decor').hidden = !on;
}

function updateDecorPanel() {
  if (!G.decor) return;
  const sel = G.decor.sel != null ? G.byUid.get(G.decor.sel) : null;
  $('#decor-sel').hidden = !sel;
  if (sel) {
    const t = TYPES[sel.type];
    $('#decor-sel-name').textContent = `${t.emoji} ${t.name}`;
    $('#decor-sell').textContent = `💰 Vender (+${Math.floor(t.price / 2)})`;
  }
  const list = $('#decor-list');
  if (!S.storage.length) {
    list.replaceChildren(el('div', { className: 'decor-empty', textContent: 'El almacén está vacío. ¡Compra muebles en la tienda!' }));
  } else {
    list.replaceChildren(...S.storage.map((s, i) => {
      const b = el('button', { className: 'decor-card' }, thumb(s.type, s.color, 56), el('span', { textContent: TYPES[s.type].name }));
      b.onclick = () => placeFromStorage(i);
      return b;
    }));
  }
}

function placeFromStorage(i) {
  const s = S.storage[i];
  if (!s) return;
  const it = { type: s.type, color: s.color, uid: S.nextUid++, x: 0, y: 0 };
  // buscar un hueco cerca del centro de lo que se ve
  const cx = (G.cam.x + G.vw / 2) / G.T;
  const cy = (G.cam.y + G.vh / 2 - G.top) / G.T;
  const spots = [];
  for (let y = 1; y < G.size.rows; y++) for (let x = 0; x < G.size.cols; x++) spots.push([x, y, Math.hypot(x - cx, y - cy)]);
  spots.sort((a, b) => a[2] - b[2]);
  const spot = spots.find(([x, y]) => !canPlace(G.house, G.items, it, x, y));
  if (!spot) { toast('📦 No cabe en ninguna parte. ¡Guarda o vende algo, o múdate a una casa más grande!'); sfx.wrong(); return; }
  it.x = spot[0];
  it.y = spot[1];
  G.items.push(it);
  S.storage.splice(i, 1);
  rebuildWalk();
  G.decor.sel = it.uid;
  sfxPlace();
  toast('✨ ¡Colocado! Arrástralo donde quieras');
  save();
  updateDecorPanel();
}

function storeSelected() {
  const it = G.byUid.get(G.decor?.sel);
  if (!it) return;
  G.items.splice(G.items.indexOf(it), 1);
  S.storage.push({ type: it.type, color: it.color });
  if (S.plate && S.plate.id === it.uid) S.plate = null;
  G.decor.sel = null;
  rebuildWalk();
  tone(500, 0.08, 'triangle');
  save();
  updateDecorPanel();
}

async function sellSelected() {
  const it = G.byUid.get(G.decor?.sel);
  if (!it) return;
  const t = TYPES[it.type];
  const n = Math.floor(t.price / 2);
  const r = await dialog({ text: `¿Vender ${t.name} por ${n} 🪙?`, buttons: [{ label: 'No', value: false }, { label: 'Sí, vender', value: true }] });
  if (!r || !G) return;
  G.items.splice(G.items.indexOf(it), 1);
  if (S.plate && S.plate.id === it.uid) S.plate = null;
  S.money += n;
  G.decor.sel = null;
  rebuildWalk();
  tone(1320, 0.08, 'square', 0, 0.06);
  save();
  updateDecorPanel();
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

// ---------- panel ----------
function buildPanel() {
  $('#life-needs').replaceChildren(...NEEDS.map((n) => {
    const b = el('button', { className: 'need' },
      el('span', { className: 'need-emoji', textContent: n.emoji }),
      el('span', { className: 'need-name', textContent: n.name }),
      el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' })));
    b.onclick = () => { if (G.sleeper && n.id !== 'energy') cancelAll(); tutEvent('need'); fixNeed(n.id); };
    n.el = b;
    n.fill = b.querySelector('.need-fill');
    return b;
  }));
  if (S.pet) {
    const b = el('button', { className: 'need pet-need' },
      el('span', { className: 'need-emoji', textContent: PETS[S.pet.kind].emoji }),
      el('span', { className: 'need-name', textContent: S.pet.name }),
      el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' })));
    b.onclick = () => { if (G.sleeper) cancelAll(); startAction(S.pet.food < S.pet.love && S.pantry.petfood > 0 ? 'petfeed' : 'petplay'); };
    G.petBtn = b;
    $('#life-needs').append(b);
  } else G.petBtn = null;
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
  if (S.pet && !G.petBtn) { buildPanel(); initPet(); }
  if (G.petBtn) {
    const v = Math.min(S.pet.food, S.pet.love);
    const f = G.petBtn.querySelector('.need-fill');
    f.style.width = `${v}%`;
    f.style.background = v > 60 ? '#66bb6a' : v > 30 ? '#ffca28' : '#ef5350';
    G.petBtn.classList.toggle('low', v < 25);
  }
  const ch = G.ch;
  const doing = $('#life-doing-text');
  const txt = G.out ? `🦮 De paseo con ${S.pet?.name || ''}…` : G.sleeper ? '😴 Durmiendo… (el tiempo pasa rápido)' : ch.label ? `${ch.labelEmoji} ${ch.label}` : `${moodEmoji()} ${S.av.name} está ${moodWord()}`;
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

// ---------- tutorial con voz ----------
const TUT = [
  { text: () => `¡Hola! Soy ${S.av.name} y esta es mi casa. Toca la nevera para que coma algo.`, canvas: 'fridge', until: ['snack', 'cook'] },
  { text: () => '¡Muy bien! Estas barras dicen lo que necesito. Si una se pone roja, tócala y lo arreglo.', dom: ['#life-needs'], until: ['need'] },
  { text: () => 'Con Trabajar ganas monedas. Con ellas compras muebles en la Tienda, y hasta casas más grandes.', dom: ['#life-work', '#life-shop'] },
  { text: () => 'En el Barrio tienes amigos, un parque y mascotas. ¡Y en el Diario hay objetivos con premio!', dom: ['#life-town-btn', '#life-diary-btn'] },
  { text: () => 'Si dejas encendido Solo, me cuido yo cuando no me dices nada. ¡A jugar!', dom: ['#life-auto'] },
];

function startTut() {
  G.tut = { i: 0 };
  showTut();
}

function showTut() {
  document.querySelectorAll('.tut-glow').forEach((e) => e.classList.remove('tut-glow'));
  const st = TUT[G.tut.i];
  const text = st.text();
  $('#tut-text').textContent = text;
  $('#tut-next').textContent = G.tut.i === TUT.length - 1 ? '✅ ¡Vale!' : '▶';
  $('#life-tut').hidden = false;
  $('#life-tut').classList.toggle('bottom', !!st.canvas);
  for (const sel of st.dom || []) $(sel)?.classList.add('tut-glow');
  say(text);
}

function tutEvent(name) {
  if (!G?.tut) return;
  const st = TUT[G.tut.i];
  if (st.until && st.until.includes(name)) setTimeout(tutNext, 400);
}

function tutNext() {
  if (!G?.tut) return;
  tone(880, 0.06, 'triangle');
  G.tut.i++;
  if (G.tut.i >= TUT.length) { tutEnd(); return; }
  showTut();
}

function tutEnd() {
  if (G) G.tut = null;
  S.tutorial = true;
  save();
  hideTut();
}

function hideTut() {
  $('#life-tut').hidden = true;
  document.querySelectorAll('.tut-glow').forEach((e) => e.classList.remove('tut-glow'));
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function refreshMusicBtn() {
  const b = $('#life-music');
  b.textContent = S.music ? '🎵' : '🔕';
}

export function replayTutorial() {
  if (!G) return;
  backHome();
  S.tutorial = false;
  startTut();
}

// ---------- dibujo ----------
function render() {
  const { g, T, dpr } = G;
  const ch = G.ch;
  const W = {
    time: G.time,
    lights: S.lights,
    tvId: G.tvId,
    useId: G.useId,
    hideId: G.hideId,
    drawHead: (gg, x, y, r) => AV.drawHead(gg, S.av, x, y, r, { eyesClosed: G.sleeper }),
    plantWater: S.plantWater,
    plantFlower: S.plantWater > 60,
    plate: S.plate,
    wallH: T * 1.7,
    darkness: darkness(),
    clockMin: clockMin(),
  };
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#c5e1a5';
  g.fillRect(0, 0, G.vw, G.vh);
  const ox = -G.cam.x;
  const oy = G.top - G.cam.y;
  g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
  const extra = [];
  if (!G.hideId && !G.out) extra.push({ s: ch.sort ?? ch.y + 0.7, d: drawChar });
  if (G.pet && !G.out) extra.push({ s: G.pet.y + 0.75, d: drawPet });
  if (G.guest) extra.push({ s: G.guest.y + 0.7, d: drawGuest });
  const drag = G.decor?.drag;
  drawHouse(g, T, G.house, G.items, W, extra, {
    override: drag && G.ptr?.moved ? { uid: drag.it.uid, x: drag.nx, y: drag.ny } : null,
    afterFloor: () => {
      if (G.marker && G.time - G.marker.t < 0.8) {
        const k = (G.time - G.marker.t) / 0.8;
        g.strokeStyle = `rgba(255,122,89,${1 - k})`;
        g.lineWidth = T * 0.08;
        g.beginPath(); g.ellipse((G.marker.x + 0.5) * T, (G.marker.y + 0.7) * T, T * (0.2 + k * 0.25), T * (0.1 + k * 0.12), 0, 0, Math.PI * 2); g.stroke();
      }
    },
  });
  if (G.decor) drawDecorMarks();
  if (G.tut && TUT[G.tut.i].canvas) {
    const it = G.items.find((x) => x.type === TUT[G.tut.i].canvas);
    if (it) {
      const t = TYPES[it.type];
      const k = (Math.sin(G.time * 5) + 1) / 2;
      g.strokeStyle = `rgba(255,122,89,${0.5 + k * 0.5})`;
      g.lineWidth = T * (0.08 + k * 0.06);
      g.beginPath();
      g.ellipse((it.x + t.w / 2) * T, (it.y + t.h / 2 - (t.tall || 0) / 2) * T, (t.w / 2 + 0.35) * T, ((t.h + (t.tall || 0)) / 2 + 0.35) * T, 0, 0, Math.PI * 2);
      g.stroke();
      g.font = `${T * 0.7}px system-ui, "Apple Color Emoji", sans-serif`;
      g.textAlign = 'center';
      g.fillText('👇', (it.x + t.w / 2) * T, (it.y - (t.tall || 0) - 0.4 - k * 0.2) * T);
    }
  }
  // noche
  const dk = W.darkness;
  if (dk > 0 && !G.decor) {
    const sg = G.shade.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.globalCompositeOperation = 'source-over';
    sg.clearRect(0, 0, G.shade.width, G.shade.height);
    sg.fillStyle = `rgba(16,22,70,${dk * (S.lights ? 0.25 : 0.55)})`;
    sg.fillRect(0, 0, G.shade.width, G.shade.height);
    const lamps = G.items.filter((it) => TYPES[it.type].light);
    if (S.lights) {
      sg.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
      sg.globalCompositeOperation = 'destination-out';
      for (const l of lamps) {
        const lx = (l.x + 0.5) * T;
        const ly = (l.y - 0.4) * T;
        const gr = sg.createRadialGradient(lx, ly, 0, lx, ly, 4 * T);
        gr.addColorStop(0, 'rgba(0,0,0,0.9)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        sg.fillStyle = gr;
        sg.fillRect(lx - 4 * T, ly - 4 * T, 8 * T, 8 * T);
      }
      sg.globalCompositeOperation = 'source-over';
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(G.shade, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    if (S.lights) {
      for (const l of lamps) {
        const lx = (l.x + 0.5) * T;
        const ly = (l.y - 0.9) * T;
        const gr = g.createRadialGradient(lx, ly, 0, lx, ly, 1.5 * T);
        gr.addColorStop(0, 'rgba(255,236,150,0.35)');
        gr.addColorStop(1, 'rgba(255,236,150,0)');
        g.fillStyle = gr;
        g.fillRect(lx - 1.5 * T, ly - 1.5 * T, 3 * T, 3 * T);
      }
    }
  }
  if (!G.decor) drawBubbles();
}

function drawDecorMarks() {
  const { g, T } = G;
  const d = G.decor.drag;
  const sel = G.byUid.get(G.decor.sel);
  if (d && G.ptr?.moved) {
    const t = TYPES[d.it.type];
    g.fillStyle = d.ok ? 'rgba(102,187,106,0.35)' : 'rgba(239,83,80,0.4)';
    g.fillRect(d.nx * T, d.ny * T, t.w * T, t.h * T);
  } else if (sel) {
    const t = TYPES[sel.type];
    g.save();
    g.strokeStyle = '#ff7a59';
    g.lineWidth = T * 0.08;
    g.setLineDash([T * 0.2, T * 0.12]);
    g.lineDashOffset = -G.time * T;
    g.strokeRect(sel.x * T, (sel.y - (t.tall || 0)) * T, t.w * T, (t.h + (t.tall || 0)) * T);
    g.restore();
  }
}

function drawChar() {
  const { g, T } = G;
  const ch = G.ch;
  const x = (ch.x + 0.5) * T;
  let y = (ch.y + 0.7) * T;
  const h = T * 1.85;
  const m = mood();
  if (ch.pose !== 'sit' && !ch.swim) {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(x, y, T * 0.35, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  }
  const opt = {
    pose: ch.pose,
    step: ch.step,
    blink: ch.blinkT < 0 || G.sleeper,
    mood: m < 30 ? 'sad' : m < 50 ? 'meh' : 'happy',
    hold: ch.hold || null,
  };
  const s = ch.cur;
  if (s?.eat && Math.floor(G.time * 3) % 2) opt.mouth = 'open';
  if (ch.talking && Math.floor(G.time * 5) % 2) opt.mouth = 'open';
  if (ch.swim) {
    // en la piscina: solo se ve de los hombros para arriba
    const bob = Math.sin(G.time * 3) * T * 0.05;
    g.save();
    g.beginPath();
    g.rect(x - T, y - T * 2.2, T * 2, T * 1.65 + bob);
    g.clip();
    AV.drawAvatar(g, S.av, x, y + T * 0.2 + bob, h, { ...opt, pose: 'walk', step: G.time * 6 });
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = T * 0.06;
    g.beginPath(); g.ellipse(x, y - T * 0.55 + bob, T * 0.45, T * 0.12, 0, 0, Math.PI * 2); g.stroke();
    return;
  }
  if (G.cheerT > 0 && ch.pose !== 'sit') { ch.anim = ch.anim || null; opt.hold = '🎉'; opt.mouth = 'open'; y -= Math.abs(Math.sin(G.time * 9)) * T * 0.3; }
  if (ch.anim === 'dance' || ch.anim === 'bounce') {
    const bounce = ch.anim === 'bounce';
    opt.pose = 'walk';
    opt.step = G.time * (bounce ? 4 : 9);
    y -= Math.abs(Math.sin(G.time * (bounce ? 5 : 6))) * T * (bounce ? 0.6 : 0.15);
    g.save();
    g.translate(x, y);
    if (!bounce) g.rotate(Math.sin(G.time * 6) * 0.12);
    AV.drawAvatar(g, S.av, 0, 0, h, opt);
    g.restore();
    return;
  }
  AV.drawAvatar(g, S.av, x, y, h, opt);
  if (G.sleeper) {
    const z = (G.time * 0.8) % 1;
    g.globalAlpha = 1 - z;
    g.font = `${T * 0.6}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillText('💤', x + T * 0.5, y - h - z * T * 0.8);
    g.globalAlpha = 1;
  }
}

function drawPet() {
  const { g, T } = G;
  const e = G.pet;
  const sp = S.pet;
  const x = (e.x + 0.5) * T;
  const moving = e.path.length > 0;
  const hop = moving || G.petPlay ? Math.abs(Math.sin(G.time * (G.petPlay ? 7 : 10))) * T * (G.petPlay ? 0.4 : 0.12) : 0;
  const y = (e.y + 0.75) * T;
  g.fillStyle = 'rgba(0,0,0,0.15)';
  g.beginPath(); g.ellipse(x, y, T * 0.3, T * 0.1, 0, 0, Math.PI * 2); g.fill();
  g.save();
  g.translate(x, y - hop);
  if (!e.flip) g.scale(-1, 1);
  g.font = `${T * 1.05}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillText(PETS[sp.kind].emoji, 0, T * 0.05);
  g.restore();
  let b = null;
  if (G.sleeper) b = '💤';
  else if (G.petPlay) b = '⚾';
  else if (sp.food < 25) b = '🍖';
  else if (sp.love < 25) b = '💔';
  else if (sp.love > 85 && Math.floor(G.time / 3) % 4 === 0) b = '💕';
  if (b) {
    g.font = `${T * 0.4}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillText(b, x + T * 0.3, y - T * 0.95 - hop);
  }
}

function drawGuest() {
  const { g, T } = G;
  const gu = G.guest;
  const x = (gu.x + 0.5) * T;
  let y = (gu.y + 0.7) * T;
  g.fillStyle = 'rgba(0,0,0,0.15)';
  g.beginPath(); g.ellipse(x, y, T * 0.35, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  const dancing = G.ch.anim === 'dance';
  if (dancing) y -= Math.abs(Math.sin(G.time * 6 + 1)) * T * 0.15;
  const talking = gu.bubble && G.time < gu.bubble.until;
  AV.drawAvatar(g, gu.f.av, x, y, T * 1.8, {
    pose: gu.path.length || dancing ? 'walk' : 'stand', step: dancing ? G.time * 9 : gu.step || 0, mood: 'happy',
    blink: (G.time % 3.1) < 0.12, mouth: talking && Math.floor(G.time * 5) % 2 ? 'open' : undefined,
  });
  g.font = `800 ${T * 0.32}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = 'rgba(43,35,64,0.85)';
  g.fillText(gu.f.name, x, y + T * 0.35);
  if (talking) {
    g.font = `${T * 0.5}px system-ui, "Apple Color Emoji", sans-serif`;
    g.fillText(gu.bubble.text, x + T * 0.45, y - T * 2.0);
  }
}

function drawBubbles() {
  const { g, T } = G;
  const ch = G.ch;
  let x = (ch.x + 0.5) * T;
  let y = (ch.y + 0.7) * T - T * 2.05;
  const hid = G.hideId != null && G.byUid.get(G.hideId);
  if (hid) { x = (hid.x + TYPES[hid.type].w / 2) * T; y = hid.y * T - T * 0.6; }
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
    const bx = Math.max(G.cam.x + 2, Math.min(G.cam.x + G.vw - bw - 2, x - bw / 2));
    const by = Math.max(G.cam.y - G.top + 2, y - bh + bob);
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

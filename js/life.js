// 🏡 Mi Vida: crear un personaje y cuidarlo en su casa (comer, dormir, ducharse, divertirse...).
// Pensado para niños: nadie enferma, el dinero nunca baja de 0 y siempre hay algo gratis para comer.
import { db } from './db.js';
import { $, el, show, profile, tone, say, sfx, showPicker, NOTES, soundOn } from './common.js';
import { setMusic, setWater, petSound } from './life-music.js';
import { openMini, miniOpen, closeMini } from './life-mini.js';
import * as AV from './life-avatar.js';
import { TYPES, houseById, drawHouse, worldSize } from './life-furniture.js';
import { buildWalk, canPlace, exitOf, sides, N4 } from './life-layout.js';
import { openShop, refreshShop, thumb, wearing } from './life-shop.js';
import { xmasInfo, openAdvent, closeAdvent, ADVENT, SANTA, REYES, WISHES, openLetter } from './life-xmas.js';
import { pickSticker, addSticker, stickerPopup, stickerCount, STICKERS } from './life-stickers.js';
import { openTown, openDiary, stopPlace, FRIENDS, friendById, friendWord, hearts, PETS, SKILLS, GOALS, skillLevel } from './life-town.js';
import { JOBS, startJob, stopJob, levelFromShifts } from './life-jobs.js';
import { giftReady, openGift } from './life-gift.js';
import * as FAM from './life-family.js';
import * as PL from './life-places.js';
import * as STORY from './life-story.js';
import { openKingdom } from './life-kingdom.js';
import { openStudio } from './life-studio.js';
import * as WORLD from './life-world.js';
import * as L3 from './life-3d.js';
import { openTricks, TRICKS, openTreeDeco, openStory, openSnowFight, STORIES } from './life-games.js';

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
const NAMES = { chico: ['Leo', 'Nico', 'Teo', 'Max', 'Dani', 'Hugo', 'Pablo', 'Marco'], chica: ['Sol', 'Luna', 'Vera', 'Mía', 'Alba', 'Lola', 'Noa', 'Carla'] };

let S = null; // partida guardada
let G = null; // estado mientras se juega
const saveKey = () => `life|${profile().id}`;

export function initLife() {
  $('#go-life').onclick = openEntry;
  $('#life-back').onclick = leaveGame;
  $('#lc-back').onclick = () => { if (CR.mode === 'wardrobe' && G) { show('life'); G.last = performance.now(); } else openEntry(); };
  $('#lc-turn').onclick = (e) => { e.stopPropagation(); turnPreview(); };
  $('#lc-canvas').onclick = () => crPoke();
  $('#lc-random').onclick = () => { CR.av = { ...AV.randomAvatar(), name: CR.av.name, age: CR.av.age }; tone(880, 0.08, 'triangle'); renderCreator(); };
  $('#lc-go').onclick = finishCreator;
  $('#life-speed').onclick = toggleSpeed;
  $('#life-auto').onclick = toggleAuto;
  $('#life-phone').onclick = () => openPhone();
  $('#life-work').onclick = () => openJobs();
  $('#life-stop').onclick = () => { cancelAll(); G.idle = 0; };
  $('#life-shop').onclick = () => goShop();
  $('#life-missions').onclick = (e) => { e.stopPropagation(); openMissions(); };
  $('#life-photo').onclick = (e) => { e.stopPropagation(); takePhoto(); };
  $('#life-xmas').onclick = (e) => { e.stopPropagation(); openXmasCal(); };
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
  window.__lifeAct = (n, u) => startAction(n, !!u);
  window.__lifeFns = { tapItem: (uid) => openItemMenu(G.byUid.get(uid), G.vw / 2, G.vh / 2), startHunt, startSeek: (k) => startSeek(k, k === 'pet' ? G.pet : G.guests[0]), teachTricks: () => teachTricks(G.pet), petShow: () => petShow(G.pet), openCharMenu: () => openCharMenu(G.vw / 2, G.vh / 2), openPetMenu: () => { focusPet(G.pet); openPetMenu(G.vw / 2, G.vh / 2); }, addXP, showGift, giveGift, surprise, startParty, birthday, ev, openMissions, burstConfetti, sticker, xmasSetup, openXmasCal, openXmasGifts, setXM: (d) => { XM = xmasInfo(d); updateXmasBtn(); }, XM: () => XM, tickle, moveHouse: (id) => { const h = houseById(id); if (!S.houses[id]) S.houses[id] = { items: h.items.map((it) => ({ ...it, uid: S.nextUid++ })) }; moveHouse(h, true); } };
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

let dlgChain = Promise.resolve();
function dialogFree() {
  return new Promise((res) => { const chk = () => ($('#dialog').hidden ? res() : setTimeout(chk, 200)); chk(); });
}
function queued(open) {
  const p = dlgChain.then(dialogFree).then(open);
  dlgChain = p.catch(() => {});
  return p;
}
function dialog(opts) {
  return queued(() => dialogNow(opts));
}
// Si otra ventana ocupa el sitio de esta, se da por cerrada (así la cola nunca se queda parada).
function watchDialog(btns, finish) {
  const id = setInterval(() => {
    if ($('#dialog').hidden || !btns.every((b) => b.isConnected)) { clearInterval(id); finish(); }
  }, 600);
  return () => clearInterval(id);
}
function dialogNow({ text, buttons }) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    $('#dlg-text').textContent = text;
    $('#dlg-input').hidden = true;
    let stop = () => {};
    const btns = buttons.map((b) => {
      const btn = el('button', { className: `big-btn ${b.danger ? 'danger' : ''}`, textContent: b.label });
      btn.onclick = () => { stop(); box.hidden = true; resolve(b.value); };
      return btn;
    });
    $('#dlg-buttons').replaceChildren(...btns);
    box.hidden = false;
    stop = watchDialog(btns, () => resolve(undefined));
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
    wardrobe: [],
    music: true,
    tutorial: false,
    stickers: {},
    xmas: null,
    chestDay: -1,
    pets: [],
    baby: null,
    babyAsked: false,
  };
}

function freshHouse(s, id) {
  return { items: houseById(id).items.map((it) => ({ ...it, uid: s.nextUid++ })) };
}

function migrate(s) {
  // varias mascotas: S.pets tiene todas y S.pet es la que se está cuidando ahora (antes solo había S.pet)
  if (!Array.isArray(s.pets)) s.pets = s.pet ? [s.pet] : [];
  const d = newLife(s.av);
  for (const k of Object.keys(d)) if (s[k] === undefined || (k === 'houses' && !s[k])) s[k] = d[k];
  if (!s.houses) s.houses = { studio: freshHouse(s, 'studio') };
  if (!s.houses[s.home]) s.home = Object.keys(s.houses)[0];
  if (s.plate && s.plate.id == null) s.plate = null;
  if (!s.gotWardrobe) {
    for (const [hid, h] of Object.entries(s.houses)) {
      if (h.items.some((i) => i.type === 'wardrobe')) continue;
      const house = houseById(hid);
      const it = { type: 'wardrobe', uid: s.nextUid++, x: 0, y: 0 };
      let placed = false;
      for (let y = house.map.length - 2; y >= 1 && !placed; y--) {
        for (let x = 1; x < house.map[0].length - 1 && !placed; x++) {
          if (!canPlace(house, h.items, it, x, y)) { it.x = x; it.y = y; h.items.push(it); placed = true; }
        }
      }
      if (!placed) s.storage.push({ type: 'wardrobe' });
    }
    s.gotWardrobe = true;
  }
  if (s.av.lashes === undefined) s.av.lashes = s.av.gender === 'chica';
  if (!AV.HAIR_STYLES.some(([id]) => id === s.av.hair)) s.av.hair = AV.hairId(s.av); // peinados antiguos
  // ropa nueva: tipo de zapato y dibujo de la camiseta
  if (!s.av.shoeType) s.av.shoeType = s.av.gender === 'chica' ? (['vestido', 'falda'].includes(s.av.top) || s.av.bottom === 'falda' ? 'bailarinas' : 'zapatillas') : 'zapatillas';
  if (!s.av.print) s.av.print = 'nada';
  if (!s.lvl) { s.lvl = 1; s.xp = 0; }
  // edad (antes no había): todos empiezan con 7 años
  if (s.av.age == null) s.av.age = AV.DEFAULT_AGE;
  if (s.pet && !s.pets.includes(s.pet)) {
    const same = s.pets.find((p) => p.name === s.pet.name && p.kind === s.pet.kind);
    if (same) s.pet = same; else s.pets.unshift(s.pet); // nunca se pierde una mascota
  }
  if (!s.pet && s.pets.length) s.pet = s.pets[0];
  for (const p of s.pets) if (!PETS[p.kind]) p.kind = 'dog';
  if (s.baby && !s.baby.needs) s.baby.needs = { food: 80, sleep: 80, clean: 80, love: 80 };
  PL.vegInit(s);
  STORY.storyInit(s);
  s.v = 2;
}

function save() {
  if (!S) return;
  S.savedAt = Date.now();
  db.put('kv', S, saveKey());
}

// ---------- creador de personaje ----------
const CR = { mode: 'new', av: null, tab: 0, view: 0 };
const VIEWS = ['front', 'right', 'back', 'left'];
const CR_TABS = [
  { icon: '🙂', name: 'Tú', kind: 'me' },
  { icon: '🎨', name: 'Piel', colors: AV.SKINS_UI, key: 'skin', toggle: ['freckles', '🙂 Sin pecas', '😊 Con pecas'] },
  { icon: '💇', name: 'Pelo', opts: (av) => AV.hairFor(av.gender), optKey: 'hair', colors: AV.HAIR_COLORS, key: 'hairColor' },
  { icon: '👀', name: 'Ojos', colors: AV.EYE_COLORS, key: 'eyes', toggle: ['lashes', 'Sin pestañas', 'Con pestañas'] },
  { icon: '👕', name: 'Ropa', opts: (av) => AV.topsFor(av.gender), special: AV.SPECIAL_TOPS, kindId: 'top', optKey: 'top', colors: AV.CLOTH_COLORS, key: 'topColor', wardrobe: true },
  { icon: '⭐', name: 'Dibujo', opts: (av) => AV.printsFor(av.gender), optKey: 'print', wardrobe: true, when: (av) => AV.canPrint(av.top) },
  { icon: '👖', name: 'Abajo', opts: (av) => AV.bottomsFor(av.gender), special: AV.SPECIAL_BOTTOMS, kindId: 'bottom', optKey: 'bottom', colors: AV.CLOTH_COLORS, key: 'bottomColor', wardrobe: true, when: (av) => !['vestido', 'vestidolargo', 'princesa', 'karate', 'superheroe', 'astronauta', 'dino', 'chef'].includes(av.top) },
  { icon: '👟', name: 'Zapatos', opts: (av) => AV.shoesFor(av.gender), optKey: 'shoeType', colors: AV.CLOTH_COLORS, key: 'shoes', wardrobe: true },
  { icon: '🎀', name: 'Extras', opts: (av) => AV.accsFor(av.gender), special: AV.SPECIAL_ACCS, kindId: 'acc', optKey: 'acc', colors: AV.CLOTH_COLORS, key: 'accColor', wardrobe: true },
];
const crTabs = () => CR_TABS.filter((t) => (CR.mode !== 'wardrobe' || t.wardrobe || t.name === 'Pelo') && (!t.when || t.when(CR.av)));
const owns = (kind, id) => !!S?.wardrobe?.includes(`${kind}:${id}`);

function openCreator(mode) {
  if (mode !== 'wardrobe') stopGame();
  CR.mode = mode;
  CR.tab = 0;
  CR.view = 0;
  CR.av = (mode === 'edit' || mode === 'wardrobe') && S ? { ...S.av } : AV.defaultAvatar(profile().fav === 'luchadores' ? 'chico' : 'chica');
  if (CR.av.lashes === undefined) CR.av.lashes = CR.av.gender === 'chica';
  $('#lc-title').textContent = mode === 'wardrobe' ? '👗 Armario' : mode === 'edit' ? 'Tu aspecto' : 'Tu personaje';
  $('#lc-go').textContent = mode === 'new' ? '🏡 ¡A vivir!' : '✅ ¡Listo!';
  $('#lc-random').hidden = mode === 'wardrobe';
  renderCreator();
  show('life-create');
  if (mode === 'new') say('¡Crea tu personaje!');
  else if (mode === 'wardrobe') say('¿Qué te pones hoy?');
}

function turnPreview() {
  CR.view = (CR.view + 1) % 4;
  tone(760, 0.06, 'triangle');
  crDraw();
}

// El personaje del creador está vivo: respira, parpadea y saluda si lo tocas.
const crA = { raf: 0, t0: 0, gest: null, gestT: 0, zoom: 0, lastT: 0 };
const FACE_TABS = ['Piel', 'Pelo', 'Ojos', 'Extras'];
function crDraw() {
  const t = (performance.now() - crA.t0) / 1000;
  // en las pestañas de la cara, la cámara se acerca
  const want = FACE_TABS.includes(crTabs()[CR.tab]?.name) ? 1 : 0;
  const dt = Math.min(0.1, Math.max(0, t - crA.lastT));
  crA.lastT = t;
  crA.zoom += (want - crA.zoom) * Math.min(1, dt * 7);
  if (Math.abs(want - crA.zoom) < 0.004) crA.zoom = want;
  const opt = { dir: VIEWS[CR.view], breath: t, blink: t % 3.4 < 0.13, mood: 'happy', zoom: crA.zoom };
  if (crA.gest && t - crA.gestT < 1.6) { opt.arms = crA.gest; opt.armT = t; if (crA.gest === 'cheer') opt.mouth = 'open'; }
  else crA.gest = null;
  AV.drawPortrait($('#lc-canvas'), CR.av, opt);
}
function crStartAnim() {
  if (crA.raf) return;
  crA.t0 = performance.now();
  crA.lastT = 0;
  const loop = () => {
    if (!document.getElementById('screen-life-create')?.classList.contains('active')) { crA.raf = 0; return; }
    crDraw();
    crA.raf = requestAnimationFrame(loop);
  };
  crA.raf = requestAnimationFrame(loop);
}
function crPoke() {
  crA.gest = crA.gest === 'wave' ? 'cheer' : 'wave';
  crA.gestT = (performance.now() - crA.t0) / 1000;
  tone(crA.gest === 'wave' ? 880 : 1180, 0.1, 'triangle');
  say(crA.gest === 'wave' ? '¡Hola!' : '¡Yupi!');
}

function renderCreator() {
  const av = CR.av;
  crDraw();
  crStartAnim();
  const tabsList = crTabs();
  if (CR.tab >= tabsList.length) CR.tab = 0;
  const tabs = $('#lc-tabs');
  tabs.replaceChildren(...tabsList.map((t, i) => {
    const b = el('button', { className: `cr-tab ${i === CR.tab ? 'active' : ''}` },
      el('span', { className: 'cr-tab-icon', textContent: t.icon }),
      el('span', { className: 'cr-tab-name', textContent: t.name }));
    b.onclick = () => { CR.tab = i; tone(700, 0.06, 'triangle'); renderCreator(); };
    return b;
  }));
  const t = tabsList[CR.tab];
  const opts = $('#lc-options');
  const cols = $('#lc-colors');
  if (t.kind === 'me') {
    const name = el('input', { className: 'lc-name', type: 'text', maxLength: 12, placeholder: 'Nombre', value: av.name || '', autocomplete: 'off' });
    name.oninput = () => { av.name = name.value.trim(); };
    const gb = (g, label) => {
      const b = el('button', { className: `cr-opt ${av.gender === g ? 'active' : ''}`, textContent: label });
      b.onclick = () => {
        const d = AV.defaultAvatar(g);
        Object.assign(av, { gender: g, hair: d.hair, top: d.top, print: d.print, bottom: d.bottom, bottomColor: d.bottomColor, shoeType: d.shoeType, acc: d.acc, lashes: d.lashes });
        tone(g === 'chica' ? 760 : 520, 0.1, 'triangle');
        renderCreator();
      };
      return b;
    };
    // edad: más pequeño o más mayor (cambia el tamaño del cuerpo)
    const age = av.age ?? AV.DEFAULT_AGE;
    const ageBtn = (d, label) => {
      const b = el('button', { className: 'cr-opt cr-age-btn', textContent: label });
      b.disabled = age + d < AV.MIN_AGE || age + d > AV.MAX_AGE;
      b.onclick = () => {
        av.age = Math.max(AV.MIN_AGE, Math.min(AV.MAX_AGE, age + d));
        tone(d > 0 ? 880 : 660, 0.08, 'triangle');
        say(`${av.age} años`);
        renderCreator();
      };
      return b;
    };
    const ageRow = el('div', { className: 'cr-age' },
      el('span', { className: 'cr-age-label', textContent: '🎂 Edad' }),
      ageBtn(-1, '➖'),
      el('b', { className: 'cr-age-val', textContent: `${age} años · ${AV.stageName(age, av.gender)}` }),
      ageBtn(1, '➕'));
    opts.replaceChildren(gb('chico', '👦 Chico'), gb('chica', '👧 Chica'), name, ageRow);
    opts.classList.add('wrap');
    opts.hidden = false;
    cols.hidden = true;
    return;
  }
  const list = [];
  if (t.opts) {
    const base = typeof t.opts === 'function' ? t.opts(av) : t.opts;
    for (const [id, label] of base) list.push([id, label, false]);
    const isSpecial = t.special?.some(([id]) => id === av[t.optKey]);
    if (!isSpecial && !base.some(([id]) => id === av[t.optKey])) list.unshift([av[t.optKey], t.optKey === 'hair' ? '✂️ El de antes' : '👕 El de antes', false]);
    if (t.special) for (const [id, label] of t.special) if (owns(t.kindId, id) || av[t.optKey] === id) list.push([id, `⭐ ${label}`, true]);
  }
  const buttons = list.map(([id, label, sp]) => {
    const b = el('button', { className: `cr-opt ${sp ? 'special' : ''} ${av[t.optKey] === id ? 'active' : ''}`, textContent: label });
    b.onclick = () => { av[t.optKey] = id; tone(880, 0.06, 'triangle'); renderCreator(); };
    return b;
  });
  if (t.toggle) {
    const [key, off, on] = t.toggle;
    for (const [val, label] of [[false, off], [true, on]]) {
      const b = el('button', { className: `cr-opt ${!!av[key] === val ? 'active' : ''}`, textContent: label });
      b.onclick = () => { av[key] = val; tone(880, 0.06, 'triangle'); renderCreator(); };
      buttons.push(b);
    }
  }
  if (t.special && CR.mode !== 'new' && !t.special.some(([id]) => owns(t.kindId, id))) {
    buttons.push(el('span', { className: 'cr-hint', textContent: '🛍️ Más ropa en la tienda de ropa del barrio' }));
  }
  opts.hidden = !buttons.length;
  opts.classList.remove('wrap');
  opts.replaceChildren(...buttons);
  cols.hidden = !t.colors;
  cols.replaceChildren(...(t.colors || []).map((c) => {
    const b = el('button', { className: `swatch ${av[t.key] === c ? 'active' : ''}`, ariaLabel: c });
    b.style.background = c;
    b.onclick = () => { av[t.key] = c; tone(990, 0.05, 'sine'); renderCreator(); };
    return b;
  }));
}

async function finishCreator() {
  const av = CR.av;
  if (!av.name) { const list = NAMES[av.gender] || NAMES.chica; av.name = list[Math.floor(Math.random() * list.length)]; }
  if (CR.mode === 'wardrobe' && S && G) {
    S.av = av;
    save();
    show('life');
    G.last = performance.now();
    sayLine('¡Me encanta!');
    goal('dressup');
    ev('dress');
    return;
  }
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
    zoom: S.zoom ?? 1,
    zoomTo: null,
    pointers: new Map(),
    pinch: null,
    pet: null,
    pets: [],
    babyE: null,
    stork: null,
    growT: null,
    guests: [],
    party: null,
    critter: null,
    pkg: false,
    fx: [],
    parts: [],
    tw: [],
    face: null,
    twirl: null,
    faceIdx: 0,
    out: false,
    callFriend: null,
    ch: { x: 1, y: 1, dir: 'front', faceT: 0, pose: 'stand', step: 0, path: [], queue: [], cur: null, at: null, from: null, hold: null, anim: null, bubble: null, blinkT: 2, label: '' },
  };
  G.g = G.canvas.getContext('2d');
  loadHouse();
  initPet();
  rollDay();
  G.canvas.onpointerdown = onDown;
  G.canvas.onpointermove = onMove;
  G.canvas.onpointerup = onUp;
  G.canvas.onpointercancel = (e) => { G.ptr = null; G.pointers.delete(e.pointerId); G.pinch = null; if (G.decor) G.decor.drag = null; };
  $('#life-zoom').onclick = (e) => { e.stopPropagation(); toggleZoom(); };
  $('#life-3d').onclick = (e) => { e.stopPropagation(); toggle3D(); };
  $('#life-search').onclick = (e) => {
    e.stopPropagation();
    if (!G.search) return;
    const sr = G.search;
    if (sr.kind === 'hunt') { G.search = null; updateSearchChip(); toast('🔎 Puedes seguir buscando cuando quieras (en tu menú)'); return; }
    const name = sr.name;
    endSearch(false);
    toast(`😜 ¡${name} estaba escondido aquí!`);
  };
  $('#life-lvl').onclick = (e) => { e.stopPropagation(); showLvl(); };
  $('#life-story-btn').onclick = (e) => { e.stopPropagation(); showStory(); };
  buildPanel();
  setDecorPanel(false);
  updateStoryChip();
  show('life');
  closeMenu();
  resize();
  centerCam(true);
  xmasSetup();
  if (S.view3d) set3D(true, true);
  update3DBtn();
  updateSearchChip();
  if (S.tutorial && S.huntNote !== day() && huntLeft()) { S.huntNote = day(); setTimeout(() => { if (G && !G.search) note('🔎 ¡Hoy hay tesoros escondidos en casa! Toca a tu personaje y elige «Buscar tesoros»'); }, 7000); }
  if (S.tutorial && !S.goals.view3d && !S.tip3d) { S.tip3d = true; setTimeout(() => { if (G && !G.v3) toast('✨ ¡Novedad! Toca 🧊 3D para ver tu casa en 3D'); }, 4000); }
  G.raf = requestAnimationFrame(frame);
  say(`¡Hola! Soy ${S.av.name}`);
  G.gest = { kind: 'wave', until: 1.6 };
  updateLvl();
  $('#life-giftbtn').onclick = (e) => { e.stopPropagation(); showGift(); };
  updateGiftBtn();
  if (S.tutorial && giftReady(S)) setTimeout(() => { if (G && giftReady(S)) { note('🎁 ¡Tienes un regalo del día! Toca 🎁'); say('¡Tienes un regalo!'); } }, 2600);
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
  initBaby();
}

function rebuildWalk() {
  G.walk = buildWalk(G.house, G.items);
  G.byUid = new Map(G.items.map((it) => [it.uid, it]));
}

function stopGame() {
  stopJob();
  closeMini();
  setMusic(null);
  setWater(false);
  hideTut();
  $('#life-toast').hidden = true;
  if (!G) return;
  cancelAnimationFrame(G.raf);
  if (G.v3) { L3.disposeLife3D(G.v3); G.v3 = null; }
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
  const maxW = Math.floor(wide ? r.width * 0.62 : r.width);
  const maxH = Math.floor(wide ? r.height : r.height * 0.5);
  // lejos: se ve la casa entera; cerca: el personaje grande
  G.Tfar = Math.min(maxW / G.size.cols, (maxH - 4) / (G.size.rows + 1.1), maxW / 13);
  G.Tclose = Math.max(G.Tfar, Math.min(maxW / 7.2, maxH / 6.1));
  G.vw = maxW;
  G.vh = maxH;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  G.dpr = dpr;
  for (const c of [G.canvas, G.shade]) { c.width = Math.round(maxW * dpr); c.height = Math.round(maxH * dpr); }
  G.canvas.style.width = `${maxW}px`;
  G.canvas.style.height = `${maxH}px`;
  $('#life-stage').style.width = `${maxW}px`;
  $('#life-stage').style.height = `${maxH}px`;
  if (G.v3) L3.resizeLife3D(G.v3, maxW, maxH);
  setZoom(G.zoom, true);
}

// ---------- juegos en casa: escondite y tesoros ----------
const HIDE_OK = (it) => it.type !== 'rug' && TYPES[it.type] && !TYPES[it.type].flat;
const itemC = (it) => [it.x + TYPES[it.type].w / 2, it.y + TYPES[it.type].h / 2];
const TREASURES = ['💎', '⭐', '🍬', '🎀', '🪙', '🧸', '🌈', '🦄'];
function huntToday() {
  if (!S.hunt || S.hunt.day !== day() || S.hunt.home !== S.home) {
    const spots = G.items.filter(HIDE_OK).sort(() => Math.random() - 0.5).slice(0, 5).map((it) => it.uid);
    S.hunt = { day: day(), home: S.home, spots, found: [] };
  }
  S.hunt.spots = S.hunt.spots.filter((u) => G.byUid.has(u));
  return S.hunt;
}
function huntLeft() { if (!G || G.out) return 0; const h = huntToday(); return h.spots.filter((u) => !h.found.includes(u)).length; }
function updateSearchChip() {
  const b = $('#life-search');
  if (!b) return;
  const sr = G?.search;
  b.hidden = !sr;
  if (!sr) return;
  b.textContent = sr.kind === 'hunt' ? `🔎 Tesoros ${S.hunt.found.length}/${S.hunt.spots.length} · ✖` : `🙈 Busca a ${sr.name} · ✖`;
}
function startSeek(kind, who) {
  closeMenu();
  if (G.search || !who) return;
  if (G.sleeper) { toast('😴 Primero hay que despertarse'); return; }
  const spots = G.items.filter(HIDE_OK);
  if (!spots.length) return;
  cancelAll();
  const spot = spots[Math.floor(Math.random() * spots.length)];
  const name = kind === 'pet' ? who.sp.name : who.f.name;
  who.hidden = true;
  who.path = [];
  G.search = { kind, who, name, spots: [spot.uid], tries: 0, max: 7, t0: G.time };
  G.ch.bubble = { text: '🙈 1, 2, 3...', until: G.time + 3 };
  G.gest = { kind: 'yawn', until: G.time + 2.8 };
  say(`Uno, dos, tres... ¡Voy a buscar a ${name}!`);
  tone(523, 0.12, 'triangle'); tone(659, 0.12, 'triangle', 0.9); tone(784, 0.2, 'triangle', 1.8);
  setTimeout(() => { if (G?.search && G.search.who === who) toast(`🙈 ¿Dónde está ${name}? Toca los muebles para buscar`); }, 3000);
  updateSearchChip();
}
function startHunt() {
  closeMenu();
  if (G.search) return;
  const h = huntToday();
  const left = h.spots.filter((u) => !h.found.includes(u));
  if (!left.length) { toast('🔎 ¡Hoy ya los has encontrado todos! Mañana habrá más'); return; }
  G.search = { kind: 'hunt', name: 'tesoros', spots: left, tries: 0, max: 99, t0: G.time - 9 };
  say(`¡Hay ${left.length} tesoros escondidos en casa! Toca los muebles para buscarlos`);
  toast('🔎 Toca los muebles para buscar los tesoros. ¡Te digo si está caliente o frío!');
  updateSearchChip();
}
function endSearch(found) {
  const sr = G.search;
  if (!sr) return;
  G.search = null;
  if (sr.who) {
    const it = G.byUid.get(sr.spots[0]);
    const near = it ? sides(it, G.walk)[0] : null;
    if (near) { sr.who.x = near[0]; sr.who.y = near[1]; }
    sr.who.hidden = false;
    sr.who.path = [];
    if (sr.kind === 'friend') sr.who.bubble = { text: found ? '😆 ¡Me has pillado!' : '😜 ¡Estaba aquí!', until: G.time + 2.5 };
  }
  updateSearchChip();
}
function searchTap(it) {
  const sr = G.search;
  if (sr.kind !== 'hunt' && !(sr.kind === 'friend' ? G.guests.includes(sr.who) : (G.pets || []).includes(sr.who))) { endSearch(false); return false; }
  if (G.time - sr.t0 < 3) { toast('🙈 ¡Espera, que está contando!'); return true; }
  closeMenu();
  sr.tries++;
  if (G.v3) L3.poke(G.v3, it.uid);
  faceTo(it);
  const [cx, cy] = itemC(it);
  const t = TYPES[it.type];
  if (sr.spots.includes(it.uid)) {
    if (sr.kind === 'hunt') {
      const e = TREASURES[Math.floor(Math.random() * TREASURES.length)];
      S.hunt.found.push(it.uid);
      sr.spots = sr.spots.filter((u) => u !== it.uid);
      earn(10);
      addXP(4);
      addFloatAt(`${e} +10`, cx, it.y - (t.tall || 0) - 0.2);
      emitParts(e, 5);
      twinkle(cx, it.y - (t.tall || 0), 10, 0.7);
      tone(1046, 0.08, 'triangle'); tone(1318, 0.1, 'triangle', 0.08); tone(1568, 0.16, 'triangle', 0.16);
      ev('treasure');
      if (!sr.spots.length) {
        G.search = null;
        earn(50);
        G.cheerT = 2;
        burstConfetti();
        sfx.win();
        say('¡Has encontrado todos los tesoros!');
        note('🏆 ¡Todos los tesoros del día! +50 🪙 y una pegatina');
        sticker('aventura');
        goal('hunt5');
      } else { say(`¡Un tesoro! Quedan ${sr.spots.length}`); toast(`${e} ¡Tesoro! Quedan ${sr.spots.length}`); }
      updateSearchChip();
      save();
      return true;
    }
    const who = sr.who;
    const name = sr.name;
    endSearch(true);
    const prize = Math.max(5, 22 - sr.tries * 3);
    earn(prize);
    addXP(6);
    G.cheerT = 1.8;
    G.face = { mood: 'laugh', until: G.time + 1.8 };
    magicBurst(18);
    tone(784, 0.1, 'triangle'); tone(1046, 0.1, 'triangle', 0.1); tone(1318, 0.2, 'triangle', 0.2);
    if (sr.kind === 'friend') { friendUp(who.f.id, 8); say(`¡Te encontré, ${name}!`); }
    else { who.sp.love = Math.min(100, who.sp.love + 15); petSound(who.sp.kind); say(`¡Te encontré, ${name}!`); }
    note(`🙈 ¡Has encontrado a ${name} en ${sr.tries === 1 ? '1 intento' : `${sr.tries} intentos`}! +${prize} 🪙`);
    goal('hideseek');
    ev('hideseek');
    save();
    return true;
  }
  // pistas: caliente o frío según lo cerca que esté
  let d = 1e9;
  for (const u of sr.spots) { const o = G.byUid.get(u); if (o) { const [ox, oy] = itemC(o); d = Math.min(d, Math.hypot(ox - cx, oy - cy)); } }
  const [word, e] = d < 2.6 ? ['¡Caliente, caliente!', '🔥'] : d < 5.5 ? ['Templado...', '🌤️'] : ['¡Frío, frío!', '🥶'];
  addFloatAt(e, cx, it.y - (t.tall || 0) - 0.2);
  G.ch.bubble = { text: `${e} ${word}`, until: G.time + 1.8 };
  say(sr.kind === 'hunt' ? `Aquí no hay nada. ${word}` : `Aquí no está. ${word}`);
  tone(d < 2.6 ? 880 : d < 5.5 ? 660 : 330, 0.12, 'triangle');
  if (sr.kind !== 'hunt' && sr.tries >= sr.max) {
    const name = sr.name;
    endSearch(false);
    say(`¡${name} estaba aquí!`);
    toast(`😜 ¡${name} sale de su escondite! La próxima vez seguro que le encuentras`);
    if (sr.kind === 'pet') petSound(sr.who.sp.kind);
  }
  updateSearchChip();
  return true;
}

// ---------- árbol, cuentos y bolas de nieve ----------
const snowy = () => season().id === 'invierno' || XM.on;
function overlayOpen() { closeMenu(); cancelAll(); G.mini = true; }
function overlayClose() { if (G) { G.mini = false; G.last = performance.now(); } }
function openTreeDecoNow() {
  if (!G) return;
  overlayOpen();
  openTreeDeco({
    deco: S.xmas?.deco,
    onSave: (d) => {
      if (S.xmas) S.xmas.deco = d;
      jingle();
      G.cheerT = 1.6;
      magicBurst(20);
      note('🎄 ¡Qué árbol más bonito! +15 🪙');
      earn(15);
      goal('treedeco');
      ev('xmas');
      save();
    },
    close: overlayClose,
  });
}
function openStoryNow() {
  if (!G) return;
  overlayOpen();
  S.storiesRead ||= [];
  openStory({
    read: S.storiesRead,
    onEnd: (id) => {
      if (!S.storiesRead.includes(id)) S.storiesRead.push(id);
      S.needs.fun = clamp(S.needs.fun + 10);
      addXP(3);
      ev('story');
      if (S.storiesRead.length >= 3) goal('stories3');
      if (S.storiesRead.length >= STORIES.length) goal('storiesall');
      setTimeout(() => { if (G) { G.mini = false; startAction(hour() >= 19 || hour() < 7 ? 'sleep' : 'nap', true); } }, 50);
      save();
    },
    close: overlayClose,
  });
}
function startSnow(gu) {
  if (!G) return;
  if (G.sleeper) { toast('😴 Primero hay que despertarse'); return; }
  overlayOpen();
  openSnowFight({
    winter: snowy(),
    small: AV.ageHeight(S.av.age) < 0.95 || S.easy,
    friend: gu ? gu.f.name : null,
    onEnd: (score, stars) => {
      const coins = stars * 5 + Math.floor(score / 2);
      earn(coins);
      addXP(stars * 3);
      S.needs.fun = clamp(S.needs.fun + 20);
      if (gu && G.guests.includes(gu)) friendUp(gu.f.id, 6);
      G.cheerT = 1.4;
      note(`${snowy() ? '⛄' : '💦'} ¡${score} ${score === 1 ? 'acierto' : 'aciertos'}! ${'⭐'.repeat(stars)} +${coins} 🪙`);
      ev('snow');
      goal('snowfight');
      if (stars === 3) goal('snowfight3');
      save();
    },
    close: overlayClose,
  });
}

// ---------- trucos de la mascota ----------
function teachTricks(e) {
  if (!e) return;
  focusPet(e);
  const sp = e.sp;
  closeMenu();
  G.mini = true;
  openTricks({
    name: sp.name,
    emoji: PETS[sp.kind].emoji,
    small: AV.ageHeight(S.av.age) < 0.95 || S.easy,
    sound: () => petSound(sp.kind),
    onDone: (stars) => {
      G.mini = false;
      if (!stars) return;
      const before = sp.tricks || 0;
      if (stars >= 2 && before < TRICKS.length) sp.tricks = before + 1;
      sp.love = Math.min(100, sp.love + stars * 8);
      earn(stars * 6);
      addXP(stars * 3);
      ev('trick');
      if (sp.tricks > before) {
        const t = TRICKS[sp.tricks - 1];
        note(`🎪 ¡${sp.name} ha aprendido «${t.name}» ${t.emoji}! (${sp.tricks}/${TRICKS.length}) +${stars * 6} 🪙`);
        goal('tricks');
        if (sp.tricks >= TRICKS.length) goal('tricks4');
        if (stars === 3) sticker('animales');
      } else toast(`🎪 ${'⭐'.repeat(stars)} ¡Buen entrenamiento! +${stars * 6} 🪙`);
      setTimeout(() => { if (G) petShow(e); }, 400);
      save();
    },
    close: () => { if (G) { G.mini = false; G.last = performance.now(); } },
  });
}
function petShow(e) {
  const n = e.sp.tricks || 0;
  if (!n) return;
  const t = TRICKS[Math.floor(Math.random() * n)];
  e.trick = { id: t.id, until: G.time + 1.1 };
  e.path = [];
  petSound(e.sp.kind);
  tone(t.note, 0.15, 'triangle'); tone(t.note * 1.5, 0.15, 'triangle', 0.15);
  G.ch.bubble = { text: `${t.emoji} ¡${t.name}!`, until: G.time + 1.6 };
  setTimeout(() => { if (G) { G.cheerT = 1; emitParts('👏', 3); } }, 900);
  e.sp.love = Math.min(100, e.sp.love + 3);
}

// ---------- la casa en 3D ----------
function update3DBtn() {
  const b = $('#life-3d');
  if (b) { b.textContent = G?.v3 ? '🖼️ 2D' : '🧊 3D'; b.hidden = !!G?.decor; b.classList.toggle('glow', !S.goals?.view3d); }
}
function set3D(on, quiet) {
  if (on && !G.v3) {
    const V = L3.createLife3D();
    if (!V) { if (!quiet) toast('😕 Este aparato no puede ver la casa en 3D'); S.view3d = false; update3DBtn(); return; }
    G.v3 = V;
    V.gl.canvas.className = 'life-gl';
    $('#life-stage').insertBefore(V.gl.canvas, G.canvas);
    G.canvas.classList.add('over3d');
    L3.resizeLife3D(V, G.vw, G.vh);
    if (!quiet) { toast('🧊 ¡Casa en 3D! Arrastra para girarla'); tone(660, 0.08, 'triangle'); tone(990, 0.12, 'triangle', 0.08); }
  } else if (!on && G.v3) {
    L3.disposeLife3D(G.v3);
    G.v3 = null;
    G.canvas.classList.remove('over3d');
    if (!quiet) tone(520, 0.08, 'triangle');
  }
  if (!quiet) S.view3d = on;
  update3DBtn();
}
function toggle3D() { closeMenu(); set3D(!G.v3); if (G.v3) goal('view3d'); save(); }

// Pinta una figura (personaje, mascota, invitado...) para ponerla de pie en la casa 3D.
const TS3 = 84;
function paint3D(key, wT, hT, ax, ay, fn, o) {
  const sp = L3.sprite(G.v3, key, Math.round(wT * TS3), Math.round(hT * TS3));
  const c = sp.ctx;
  const sg = G.g; const sT = G.T;
  G.g = c; G.T = TS3; G.in3D = true;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, sp.canvas.width, sp.canvas.height);
  c.setTransform(1, 0, 0, 1, sp.canvas.width / 2 - ax * TS3, sp.canvas.height - TS3 * 0.2 - ay * TS3);
  try { fn(c); } catch (err) { console.warn(err); } finally { G.g = sg; G.T = sT; G.in3D = false; }
  sp.used = true;
  sp.w = wT * L3.K3;
  sp.h = hT * L3.K3;
  sp.x = o.x; sp.z = o.z; sp.y = -0.2 * L3.K3 + (o.y || 0);
  sp.flat = !!o.flat; sp.push = o.push; sp.noPick = !!o.noPick;
  return sp;
}

const DIRS = ['front', 'right', 'back', 'left'];
function turnDir(d, yaw) {
  const a = DIRS.indexOf(d);
  if (a < 0) return d;
  const q = Math.round(-yaw / (Math.PI / 2));
  return DIRS[(((a + q) % 4) + 4) % 4];
}
function render3D(dt) {
  const V = G.v3;
  const ch = G.ch;
  // si otro juego se llevó el lienzo 3D, lo volvemos a poner aquí
  if (V.gl.canvas.parentNode !== $('#life-stage')) { $('#life-stage').insertBefore(V.gl.canvas, G.canvas); L3.resizeLife3D(V, G.vw, G.vh); V.q.apply(); }
  // si nadie toca en un rato, la cámara da un paseo suave alrededor de la casa
  if (G.time - (G.touchT ?? 0) > 30 && $('#life-menu').hidden) {
    V.autoA = (V.autoA ?? Math.asin(Math.max(-1, Math.min(1, V.yaw / 0.9)))) + dt * 0.07;
    V.yaw = Math.sin(V.autoA) * 0.9;
  } else V.autoA = null;
  const keepDir = ch.dir;
  ch.dir = turnDir(ch.dir || 'front', V.yaw);
  // figuras
  if (!G.hideId && !G.out) {
    const sit = ch.pose === 'sit';
    paint3D('me', 2.6, 3.5, ch.x + 0.5, ch.y + 0.7, drawChar, { x: ch.x + 0.5, z: ch.y + 0.55, y: sit ? 0.04 : ch.swim ? -0.35 : 0, push: sit ? 0.34 : 0.3 });
  }
  const hid = G.hideId != null && V.items.get(G.hideId);
  if (hid && hid.ctx.head) {
    const sp = L3.sprite(V, 'head', 110, 110);
    sp.ctx.setTransform(1, 0, 0, 1, 0, 0);
    sp.ctx.clearRect(0, 0, 110, 110);
    try { AV.drawHead(sp.ctx, S.av, 55, 58, 34, { eyesClosed: G.sleeper }); } catch (_) { /* nada */ }
    const [hx, hy, hz] = hid.ctx.head;
    Object.assign(sp, { used: true, w: 0.62, h: 0.62, x: hid.it.x + hx, y: hy + (hid.ctx.headUp ? 0 : 0.05), z: hid.it.y + hz, flat: !hid.ctx.headUp, push: hid.ctx.headUp ? 0.05 : 0 });
  }
  G.guests.forEach((gu, i) => { if (!gu.hidden) paint3D(`guest:${i}`, 2.6, 3.5, gu.x + 0.5, gu.y + 0.7, () => drawGuest(gu), { x: gu.x + 0.5, z: gu.y + 0.55 }); });
  (G.pets || []).forEach((e, i) => { if (!(G.out && e === G.pet) && !e.hidden) paint3D(`pet:${i}`, 1.8, 1.9, e.x + 0.5, e.y + 0.75, () => drawPet(e), { x: e.x + 0.5, z: e.y + 0.55 }); });
  if (S.baby && G.babyE && !babyInCrib()) paint3D('baby', 1.8, 2.4, G.babyE.x + 0.5, G.babyE.y + 0.74, drawBabyE, { x: G.babyE.x + 0.5, z: G.babyE.y + 0.55 });
  if (S.baby && babyInCrib()) {
    const cr = babyCrib();
    const sp = L3.sprite(V, 'crib', 120, 90);
    sp.ctx.setTransform(1, 0, 0, 1, 0, 0);
    sp.ctx.clearRect(0, 0, 120, 90);
    try { drawBabyInCrib(sp.ctx, 60, 62, 70); } catch (_) { /* nada */ }
    Object.assign(sp, { used: true, w: 0.8, h: 0.6, x: cr.x + 0.5, y: 0.52, z: cr.y + 0.5, flat: true, push: 0 });
  }
  if (G.critter) paint3D('critter', 1, 1, G.critter.x, G.critter.y + 0.35, drawCritter, { x: G.critter.x, z: G.critter.y, y: 0.1 });
  if (G.pkg) { const [ex, ey] = exitOf(G.house); paint3D('pkg', 1.4, 1.5, ex + 0.5, ey + 0.9, drawPackage, { x: ex + 0.5, z: ey + 0.6 }); }
  ch.dir = keepDir;
  L3.renderLife3D(V, {
    dt, house: G.house, items: G.items, season: season().id, xmas: XM.on, xmasGifts: !!giftsFrom(), treeDeco: S.xmas?.deco || null, hour: hour(), darkness: darkness(),
    weather: G.decor ? null : weatherNow(), lights: S.lights, tvId: G.tvId, useId: G.useId, plate: S.plate, zoom: G.zoom,
    focus: { x: ch.x + 0.5, z: ch.y + 0.55 },
  });
  // encima: bocadillos, dibujitos, brillos y avisos, colocados donde está el personaje
  const g = G.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, G.canvas.width, G.canvas.height);
  const fx = Math.sin(V.yaw) * 0.3; const fz = Math.cos(V.yaw) * 0.3;
  const feet = L3.project3D(V, ch.x + 0.5 + fx, 0, ch.y + 0.55 + fz);
  const up = L3.project3D(V, ch.x + 0.5 + fx, 1, ch.y + 0.55 + fz);
  const k = Math.max(6, Math.hypot(up.x - feet.x, up.y - feet.y) * L3.K3);
  const sT = G.T; const scx = G.cam.x; const scy = G.cam.y;
  G.T = k;
  G.cam.x = (ch.x + 0.5) * k - feet.x;
  G.cam.y = (ch.y + 0.7) * k - feet.y + G.top;
  g.setTransform(G.dpr, 0, 0, G.dpr, -G.cam.x * G.dpr, (G.top - G.cam.y) * G.dpr);
  try { drawTwinkles(); drawParts(); drawStorkFx(); if (!G.decor) drawBubbles(); } catch (err) { console.warn(err); }
  G.T = sT; G.cam.x = scx; G.cam.y = scy;
  g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  const hint = needHintItem();
  const tutIt = G.tut && TUT[G.tut.i].canvas ? G.items.find((x) => x.type === TUT[G.tut.i].canvas) : null;
  for (const [it, emo] of [[hint?.best, hint?.low.emoji], [tutIt, '👇']]) {
    if (!it) continue;
    const t = TYPES[it.type];
    const pk = (Math.sin(G.time * 4) + 1) / 2;
    const top = L3.project3D(V, it.x + t.w / 2, (t.tall || 1) * 1.15 + 0.5 + pk * 0.15, it.y + t.h / 2);
    if (top.behind) continue;
    g.fillStyle = 'rgba(255,255,255,0.94)';
    g.strokeStyle = `rgba(255,193,7,${0.6 + pk * 0.4})`;
    g.lineWidth = 3;
    g.beginPath(); g.arc(top.x, top.y, 17, 0, Math.PI * 2); g.fill(); g.stroke();
    g.font = '20px system-ui, "Apple Color Emoji", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    g.fillText(emo, top.x, top.y + 1);
  }
  drawScreenFx();
}

function tap3D(px, py) {
  const V = G.v3;
  const r = L3.pick3D(V, px, py);
  if (!r) return;
  if (r.kind === 'sprite') {
    const [kind, i] = r.key.split(':');
    if (kind === 'me') { if (!G.sleeper && !G.ch.cur) { G.gest = { kind: 'wave', until: G.time + 1.3 }; tone(1046, 0.08, 'triangle'); } openCharMenu(px, py); return; }
    if (kind === 'head' && G.hideId != null) { const it = G.byUid.get(G.hideId); if (it) openItemMenu(it, px, py); return; }
    if (kind === 'guest' && G.guests[+i]) { openGuestMenu(G.guests[+i], px, py); return; }
    if (kind === 'pet' && G.pets?.[+i]) { focusPet(G.pets[+i]); openPetMenu(px, py); return; }
    if (kind === 'baby' || kind === 'crib') { openBabyMenu(px, py); return; }
    if (kind === 'critter') { catchCritter(); return; }
    if (kind === 'pkg') { openPackage(); return; }
  }
  if (r.kind === 'item') { openItemMenu(r.it, px, py); return; }
  const tx = Math.floor(r.wx);
  const ty = Math.floor(r.wy);
  const c = G.house.map[ty]?.[tx];
  if (c === 'w') { openMenu('🏊 Piscina', [{ emoji: '🏊', label: 'Nadar', onClick: () => wakeAnd('swim') }], px, py); return; }
  if (c === 'E') { openMenu('🚪 Puerta', ['work', 'outside'].map((id) => menuItem(id)), px, py); return; }
  if (G.walk[ty]?.[tx]) {
    if (G.sleeper) { toast('😴 Está durmiendo. Toca la cama para despertar'); return; }
    G.marker = { x: tx, y: ty, t: G.time };
    walkTo(tx, ty);
    tone(800, 0.05, 'triangle', 0, 0.05);
  }
}

// zoom de 0 (lejos) a 1 (cerca), manteniendo quieto el centro de lo que se ve
function setZoom(z, keepChar) {
  const oldT = G.T || 1;
  const cx = (G.cam.x + G.vw / 2) / oldT;
  const cy = (G.cam.y + G.vh / 2 - (G.top || 0)) / oldT;
  G.zoom = Math.max(0, Math.min(1, z));
  G.T = G.Tfar + (G.Tclose - G.Tfar) * G.zoom;
  G.top = G.T * 0.85;
  if (keepChar) { centerCam(true); return; }
  G.cam.x = cx * G.T - G.vw / 2;
  G.cam.y = cy * G.T + G.top - G.vh / 2;
  clampCam();
}

function toggleZoom() {
  G.zoomTo = G.zoom > 0.5 ? 0 : 1;
  G.panT = -99;
  tone(G.zoomTo ? 990 : 660, 0.06, 'triangle');
  S.zoom = G.zoomTo;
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
  setMusic(away ? null : scr === 'screen-life' ? (partyOn() ? 'party' : darkness() > 0.5 ? 'night' : XM.on ? 'xmas' : 'day') : /^screen-life-(town|place|shop|diary)$/.test(scr) ? 'town' : null);
  const paused = scr !== 'screen-life' || document.hidden || !$('#rest').hidden || !$('#life-story').hidden;
  if (paused) return;
  G.time += dt;
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) $('#life-toast').hidden = true; }
  if (!G.decor && !G.mini) update(dt);
  if (G.zoomTo != null) {
    const z = G.zoom + (G.zoomTo - G.zoom) * Math.min(1, dt * 9);
    if (Math.abs(G.zoomTo - z) < 0.01) { setZoom(G.zoomTo, false); G.zoomTo = null; } else setZoom(z, false);
  }
  if (!G.decor && G.time - G.panT > 4) centerCam(false);
  if (G.v3) {
    if (G.v3.gl.lost) { set3D(false, true); S.view3d = false; render(); return; }
    render3D(dt);
  } else render();
}

function update(dt) {
  const sleeping = G.sleeper;
  const speed = sleeping ? 15 : G.speed;
  const dmin = dt * GAME_MIN_PER_SEC * speed;
  const before = clockMin();
  S.t += dmin;
  if (before < 7 * 60 && clockMin() >= 7 * 60) dayStart();
  for (const n of NEEDS) {
    const rate = (sleeping ? n.sleep : n.decay) * (S.easy ? 0.5 : 1);
    S.needs[n.id] = clamp(S.needs[n.id] - (rate / 60) * dmin);
  }
  S.plantWater = Math.max(0, S.plantWater - dmin / 60);
  for (const p of [...S.pending]) {
    if (S.t >= p.at) {
      S.pending.splice(S.pending.indexOf(p), 1);
      arrive(p.kind, p.id, p.party);
    }
  }
  runSteps(dt, dmin);
  updatePet(dt, dmin);
  updateBaby(dt, dmin);
  updateStork(dt);
  updateGuest(dt, dmin);
  updateSurprises(dt, dmin);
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
  // al celebrar, ojos de estrella
  if (G.cheerT > 0 && (!G.face || G.time > G.face.until)) G.face = { mood: Math.random() < 0.5 ? 'star' : 'laugh', until: G.time + Math.min(1.6, G.cheerT) };
  // brillos mágicos al andar con ropa de princesa, hada o tiara
  if (!G.sleeper && !ch.swim && magicLook() && Math.random() < dt * (ch.path.length ? 12 : 1.6)) twinkle(ch.x + 0.5 + (Math.random() - 0.5) * 0.7, ch.y + 0.4 - Math.random() * 1.6 * AV.ageHeight(S.av.age), 1);
  if (!ch.path.length && !ch.slide) {
    ch.faceT += dt;
    if (ch.faceT > 2.5 && !ch.facing && ch.dir !== 'front') ch.dir = 'front';
  }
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
  G.saveT += dt;
  if (G.saveT > 8) { G.saveT = 0; save(); updateGiftBtn(); storyCheck(); }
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
  bed: ['bed', 'bedroyal'], seat: ['sofa', 'armchair', 'throne'], sofa: ['sofa'], dining: ['dining'], desk: ['desk'], sink: ['sink'],
  shower: ['shower'], tub: ['bathtub'], fridge: ['fridge'], stove: ['stove'], tv: ['tv'], shelf: ['bookshelf'],
  plant: ['plant', 'bigplant', 'cactus', 'flowers', 'flowerbed'], lamp: ['nightstand', 'floorlamp', 'candelabra'], toybox: ['toybox'],
  easel: ['easel'], piano: ['piano'], aquarium: ['aquarium'], trampoline: ['trampoline'], slide: ['slide'], wardrobe: ['wardrobe'],
  xmastree: ['xmastree'], snowman: ['snowman'], fireplace: ['fireplace'], teddy: ['teddy'], horse: ['rockinghorse'], throne: ['throne'],
  telescope: ['telescope'], hammock: ['hammock'], chest: ['chest'],
};
const NEED_ITEM = {
  bed: 'una cama', fridge: 'una nevera', stove: 'una cocina', dining: 'una mesa con sillas', desk: 'un escritorio', sink: 'un fregadero',
  shower: 'una ducha', tub: 'una bañera', tv: 'una tele', shelf: 'una estantería', plant: 'plantas', lamp: 'una lámpara', wardrobe: 'un armario',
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
        act({ mins: 30, use: true, icon: '🍳', mini: 'cook' }), go('dining', { hold: null, onArrive: (it) => { table = it; S.plate = { id: it.uid, food: dish }; } }),
        meal(), fn(() => { if (table) S.plate = null; addSkill('cooking', 10); goal('firstmeal'); ev('cook'); })];
    },
  },
  eat: { label: 'Comer', emoji: '😋', steps: () => (S.plate && G.byUid.get(S.plate.id) ? eatAt(S.plate.id) : null) },
  recipes: { label: 'Recetas del huerto', emoji: '📖', steps: () => { setTimeout(openRecipes, 0); return null; } },
  vegcook: {
    get label() { const r = PL.VEG_RECIPES.find((x) => x.id === G?.recipe); return r ? `Cocinar ${r.name.toLowerCase()}` : 'Cocinar'; }, emoji: '👩‍🍳',
    steps: () => {
      const r = PL.VEG_RECIPES.find((x) => x.id === G.recipe);
      if (!r || missing('fridge', 'stove', 'dining')) return null;
      if (!PL.canCook(r, S)) { toast(`🧺 Te faltan verduras: ${PL.needText(r)}. ¡Cultívalas en tu huerto!`); return null; }
      let table = null;
      return [go('fridge'), act({ mins: 4, hold: Object.keys(r.need).map((k) => PL.CROPS[k].emoji)[0] }),
        fn(() => { for (const [k, n] of Object.entries(r.need)) S.veg.store[k] -= n; }),
        go('stove', { hold: null }), act({ mins: 30, use: true, icon: r.emoji, mini: 'cook' }),
        go('dining', { onArrive: (it) => { table = it; S.plate = { id: it.uid, food: r.emoji }; } }),
        act({ mins: 20, gain: { ...r.gain, hunger: (r.gain.hunger || 0) + 2 * lvl('cooking') }, eat: true, icon: '😋' }),
        fn(() => {
          if (table) S.plate = null;
          S.veg.book[r.id] = (S.veg.book[r.id] || 0) + 1;
          addSkill('cooking', 12);
          goal('firstmeal');
          goal('recipe');
          ev('cook');
          ev('recipe');
          if (PL.VEG_RECIPES.every((x) => S.veg.book[x.id])) goal('recipesall');
          if (S.veg.book[r.id] === 1) { note(`📖 ¡Receta nueva en tu libro! ${r.emoji} ${r.name}`); if (Math.random() < 0.5) setTimeout(() => sticker('ricos'), 1500); }
        })];
    },
  },
  wash: { label: 'Lavarse las manos', emoji: '🧼', steps: () => (missing('sink') ? null : [go('sink'), act({ mins: 5, use: true, gain: { hygiene: 10 } })]) },
  water: { label: 'Beber agua', emoji: '🥛', steps: () => (missing('sink') ? null : [go('sink'), act({ mins: 3, hold: '🥛', gain: { hunger: 3 } })]) },
  shower: { label: 'Ducharse', emoji: '🚿', steps: () => (missing('shower') ? null : [go('shower'), act({ mins: 30, use: true, gain: { hygiene: 85 }, icon: '🫧', song: true, water: true, mini: 'wash', end: () => { ev('wash'); washFace(); } })]) },
  bath: { label: 'Darse un baño', emoji: '🛁', steps: () => (missing('tub') ? null : [go('tub'), act({ mins: 40, gain: { hygiene: 90, fun: 15 }, song: true, water: true, mini: 'wash', end: () => { ev('wash'); washFace(); } })]) },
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
      const watch = act({ mins: 60, tv: true, rate: { fun: 40 }, icon: '📺', end: () => ev('tv') });
      return has('seat') ? [go('seat'), watch] : [go('tv'), watch];
    },
  },
  rest: { label: 'Descansar', emoji: '🛋️', steps: () => (has('seat') ? [go('seat'), act({ mins: 30, rate: { energy: 12 }, icon: '😌' })] : (has('bed') ? ACTIONS.nap.steps() : null)) },
  read: {
    label: 'Leer un libro', emoji: '📖',
    steps: () => {
      if (missing('shelf')) return null;
      const r = act({ mins: 45, hold: '📖', rate: { fun: 30 }, icon: '📖', end: () => { addSkill('reading', 8); ev('read'); } });
      return [go('shelf'), act({ mins: 3, hold: '📖' }), ...(has('seat') ? [go('seat', { hold: '📖' })] : []), r];
    },
  },
  pcplay: { label: 'Jugar al ordenador', emoji: '🎮', steps: () => (missing('desk') ? null : [go('desk'), act({ mins: 60, use: true, rate: { fun: 45 }, icon: '🎮' })]) },
  pcwork: { label: 'Trabajar (+15 🪙)', emoji: '💼', steps: () => (missing('desk') ? null : [go('desk'), act({ mins: 60, use: true, rate: { fun: -4 }, icon: '💼', end: () => earn(15) })]) },
  waterplant: { label: 'Regar las plantas', emoji: '💧', steps: () => (missing('plant') ? null : [go('plant'), act({ mins: 5, hold: '💧', mini: 'water', gain: { fun: 5 }, end: () => { S.plantWater = 100; ev('water'); } })]) },
  lights: { label: 'Encender / apagar la luz', emoji: '💡', steps: () => (missing('lamp') ? null : [go('lamp'), act({ mins: 1 }), fn(() => { S.lights = !S.lights; tone(S.lights ? 1200 : 600, 0.05, 'square', 0, 0.05); })]) },
  toys: { label: 'Jugar con juguetes', emoji: '🧸', steps: () => [go('toybox'), act({ mins: 30, hold: pick(['🧸', '🪀', '🚂', '🪁', '🧩']), rate: { fun: 60 }, icon: '😄' })] },
  paint: { label: 'Pintar un cuadro', emoji: '🎨', steps: () => [go('easel'), act({ mins: 45, use: true, hold: '🖌️', rate: { fun: 50 }, icon: '🎨', end: sellPainting })] },
  piano: { label: 'Tocar el piano', emoji: '🎹', steps: () => [go('piano'), act({ mins: 30, rate: { fun: 60 }, icon: '🎵', music: true, mini: 'piano', end: () => addSkill('music', 8) })] },
  fish: { label: 'Mirar los peces', emoji: '🐠', steps: () => [go('aquarium'), act({ mins: 20, gain: { fun: 20 }, icon: '🐠' })] },
  jump: { label: 'Saltar', emoji: '🤸', steps: () => [go('trampoline'), act({ mins: 20, anim: 'bounce', gain: { fun: 30, energy: -5, hygiene: -3 }, icon: '🤸', end: () => addSkill('sport', 6) })] },
  slide: { label: 'Tirarse por el tobogán', emoji: '🛝', steps: () => [go('slide'), act({ mins: 15, anim: 'bounce', gain: { fun: 25, energy: -3 }, icon: '😆', end: () => addSkill('sport', 6) })] },
  swim: { label: 'Nadar', emoji: '🏊', steps: () => [go('pool'), act({ mins: 40, gain: { fun: 35, hygiene: 20, energy: -6 }, icon: '💦', end: () => { addSkill('sport', 8); goal('swim'); } })] },
  call: { label: 'Llamar a un amigo', emoji: '👫', steps: () => { const f = G.callFriend || pick(FRIENDS).id; G.callFriend = null; return [act({ mins: 30, hold: '📱', gain: { social: 55, fun: 10 }, talk: true, icon: '💬', end: () => { friendUp(f, 8); ev('call'); } })]; } },
  dance: { label: 'Bailar', emoji: '💃', steps: () => [act({ mins: 20, anim: 'dance', gain: { fun: 20, energy: -3 }, icon: '🎵', end: () => { addSkill('sport', 4); ev('dance'); for (const gu of G.guests) friendUp(gu.f.id, 6); } })] },
  chat: { label: 'Charlar', emoji: '💬', steps: () => { const gu = G.talkTo || G.guests[0]; return gu ? [act({ mins: 20, talk: true, gain: { social: 20, fun: 5 }, icon: '💬', end: () => friendUp(gu.f.id, 6) })] : null; } },
  petfeed: {
    label: 'Dar de comer', emoji: '🦴',
    steps: () => {
      if (!(S.pantry.petfood > 0)) { toast('🦴 No queda comida de mascota. Cómprala en el súper o en Mascotas'); return null; }
      return [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 5, hold: '🦴', icon: '😋', end: () => { S.pet.food = 100; S.pantry.petfood--; addFloat('🍖'); } }), fn(() => { G.pet.hold = false; })];
    },
  },
  petpet: { label: 'Acariciar', emoji: '💕', steps: () => [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 5, gain: { fun: 5, social: 5 }, icon: '💕', end: () => { S.pet.love = Math.min(100, S.pet.love + 20); addFloat('💕'); ev('pet'); } }), fn(() => { G.pet.hold = false; })] },
  petplay: { label: 'Jugar con la pelota', emoji: '⚾', steps: () => [fn(() => { G.pet.hold = true; }), go('pet'), act({ mins: 15, anim: 'bounce', petPlay: true, mini: 'ball', gain: { fun: 15, energy: -3 }, icon: '⚾', end: () => { S.pet.love = Math.min(100, S.pet.love + 25); ev('pet'); } }), fn(() => { G.pet.hold = false; })] },
  petwalk: { label: 'Sacar a pasear', emoji: '🦮', steps: () => [go('exit'), act({ mins: 40, out: true, gain: { fun: 15, social: 5, energy: -5 }, end: () => { S.pet.love = Math.min(100, S.pet.love + 30); S.pet.food = Math.max(0, S.pet.food - 10); addSkill('sport', 5); } })] },
  baby: {
    get label() { return S?.baby ? `Cuidar a ${S.baby.name}` : 'Pedir un hermanito a la cigüeña'; }, emoji: '👶',
    steps: () => { setTimeout(() => (S.baby ? openBabyMenu() : askBaby(true)), 0); return null; },
  },
  babyfeed: {
    get label() { return babySt() >= 2 ? 'Dar de comer' : 'Dar el biberón'; }, get emoji() { return S?.baby && babySt() >= 2 ? '🥣' : '🍼'; },
    steps: () => [fn(() => holdBaby(true)), go('baby'), act({ mins: 10, hold: babySt() >= 2 ? '🥣' : '🍼', icon: '😋', gain: { social: 4 }, end: () => babyCare('food', 100) }), fn(() => holdBaby(false))],
  },
  babyclean: {
    get label() { return babySt() >= 2 ? 'Bañar' : 'Cambiar el pañal'; }, get emoji() { return S?.baby && babySt() >= 2 ? '🛁' : '🧷'; },
    steps: () => [fn(() => holdBaby(true)), go('baby'), act({ mins: 10, icon: '🫧', song: babySt() >= 2, end: () => babyCare('clean', 100) }), fn(() => holdBaby(false))],
  },
  babylove: { label: 'Hacer mimos', emoji: '🤗', steps: () => [fn(() => holdBaby(true)), go('baby'), act({ mins: 5, icon: '💕', gain: { social: 10, fun: 5 }, end: () => babyCare('love', 40) }), fn(() => holdBaby(false))] },
  babysleep: {
    label: 'Cantar una nana para dormir', emoji: '🌙',
    steps: () => [fn(() => holdBaby(true)), go('baby'), act({ mins: 10, icon: '🎵', song: true, end: () => { S.baby.asleep = true; babyCare('sleep', 15); if (G.babyE) G.babyE.path = []; } }), fn(() => holdBaby(false))],
  },
  babywake: { label: 'Despertar', emoji: '☀️', steps: () => [go('baby'), act({ mins: 2, icon: '☀️', end: () => { S.baby.asleep = false; initBaby(); babyLaugh(); } })] },
  babyplay: {
    label: 'Jugar juntos', emoji: '🧸',
    steps: () => [fn(() => holdBaby(true)), go('baby'), act({ mins: 20, anim: 'bounce', hold: pick(['🧸', '🪀', '🧩', '🎈']), icon: '😄', gain: { fun: 25, social: 8 }, end: () => { babyCare('love', 30); S.baby.needs.sleep = Math.max(0, S.baby.needs.sleep - 8); } }), fn(() => holdBaby(false))],
  },
  babydance: {
    label: 'Bailar juntos', emoji: '💃',
    steps: () => [fn(() => { holdBaby(true); if (G.babyE) G.babyE.dance = true; }), go('baby'), act({ mins: 20, anim: 'dance', icon: '🎵', gain: { fun: 25, energy: -3 }, end: () => { babyCare('love', 30); ev('dance'); } }), fn(() => { holdBaby(false); if (G.babyE) G.babyE.dance = false; })],
  },
  xmaslook: { label: 'Mirar las luces', emoji: '✨', steps: () => [go('xmastree'), act({ mins: 10, gain: { fun: 12 }, icon: '✨', end: () => { jingle(); ev('xmas'); } })] },
  advent: { label: 'Calendario de Adviento', emoji: '📅', steps: () => { setTimeout(openXmasCal, 0); return null; } },
  treedeco: { label: 'Decorar el árbol', emoji: '🎨', steps: () => { setTimeout(openTreeDecoNow, 0); return null; } },
  story: { label: 'Cuento y a dormir', emoji: '📖', steps: () => { setTimeout(openStoryNow, 0); return null; } },
  xmasopen: { label: '¡Abrir los regalos!', emoji: '🎁', steps: () => { setTimeout(openXmasGifts, 0); return null; } },
  snowplay: { label: 'Jugar con la nieve', emoji: '❄️', steps: () => [go('snowman'), act({ mins: 15, anim: 'bounce', gain: { fun: 22, energy: -2 }, icon: '❄️' })] },
  warm: { label: 'Calentarse en la chimenea', emoji: '🔥', steps: () => [go('fireplace'), act({ mins: 20, gain: { energy: 10, fun: 8 }, icon: '😊' })] },
  hug: { label: 'Abrazar al osito', emoji: '🤗', steps: () => [go('teddy'), act({ mins: 5, anim: 'bounce', gain: { fun: 12, social: 10 }, icon: '💕' })] },
  ride: { label: 'Montar a caballito', emoji: '🐴', steps: () => [go('horse'), act({ mins: 15, use: true, anim: 'bounce', gain: { fun: 25, energy: -2 }, icon: '🐴', end: () => addSkill('sport', 3) })] },
  royal: {
    get label() { return S?.av.gender === 'chico' ? 'Ser el rey' : 'Ser la reina'; }, emoji: '👑',
    steps: () => [go('throne'), act({ mins: 10, gain: { fun: 15, social: 5 }, icon: '👑', end: () => { sayLine(pick(['¡Hola, súbditos!', '¡Hoy todos a comer helado!', '¡Que empiece el baile real!'])); G.gest = { kind: 'wave', until: G.time + 1.5 }; } })],
  },
  stars: {
    label: 'Mirar por el telescopio', emoji: '🔭',
    steps: () => [go('telescope'), act({ mins: 20, use: true, gain: { fun: 20 }, icon: '🔭', end: () => {
      addSkill('reading', 4);
      if (hour() >= 20 || hour() < 6) { sayLine('¡He visto una estrella fugaz!'); if (Math.random() < 0.4) sticker('aventura'); }
      else sayLine(pick(['¡Veo un pájaro!', '¡Qué lejos se ve todo!', 'De noche se ven las estrellas']));
    } })],
  },
  hammock: { label: 'Tumbarse en la hamaca', emoji: '🏝️', steps: () => [go('hammock'), act({ mins: 30, rate: { energy: 10 }, gain: { fun: 10 }, icon: '😌' })] },
  treasure: {
    label: 'Abrir el cofre', emoji: '💰',
    steps: () => [go('chest'), act({ mins: 3, use: true }), fn(() => {
      if (S.chestDay === day()) { toast('💰 El cofre está vacío. ¡Vuelve mañana!'); return; }
      S.chestDay = day();
      const n = 10 + Math.floor(Math.random() * 16);
      S.money += n;
      addFloat(`🪙 +${n}`);
      tone(1320, 0.1, 'square', 0, 0.05); tone(1760, 0.15, 'square', 0.1, 0.05);
      if (Math.random() < 0.35) sticker('aventura');
    })],
  },
  hello: { label: 'Saludar', emoji: '👋', steps: () => [act({ mins: 2, hold: '👋', talk: true }), fn(() => say(`¡Hola! Me llamo ${S.av.name}`))] },
  wake: { label: 'Despertar', emoji: '☀️', steps: () => [] },
  dress: { label: 'Cambiarse de ropa', emoji: '👗', steps: () => (missing('wardrobe') ? null : [go('wardrobe'), act({ mins: 2, use: true }), fn(() => openCreator('wardrobe'))]) },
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
      ...(has('dining') ? [go('dining', { hold: t.emoji })] : []), act({ mins: 12, hold: t.emoji, gain: t.gain, eat: true, icon: '😋', end: () => { if (k === 'icecream') ev('icecream'); } })],
  };
}
const FUN = ['tv', 'pcplay', 'read', 'dance', 'toys', 'paint', 'piano', 'fish', 'jump', 'slide', 'swim', 'hug', 'ride', 'stars', 'snowplay', 'xmaslook'];
const FUN_NEEDS = { tv: 'tv', pcplay: 'desk', read: 'shelf', toys: 'toybox', paint: 'easel', piano: 'piano', fish: 'aquarium', jump: 'trampoline', slide: 'slide', hug: 'teddy', ride: 'horse', stars: 'telescope', snowplay: 'snowman', xmaslook: 'xmastree' };

function startActionReal(name, user = false) {
  return startAction(name, user);
}

function startAction(name, user = false) {
  closeMenu();
  tutEvent(name);
  const a = ACTIONS[name];
  cancelAll();
  const steps = a.steps();
  if (!steps) return;
  G.ch.queue = steps;
  G.ch.userAct = user;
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
  ch.facing = false;
  for (const e of G.pets || []) e.hold = false;
  if (G.babyE) { G.babyE.hold = false; G.babyE.dance = false; }
  if (G.mini) { closeMini(); G.mini = null; }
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
  } else if (target === 'baby') {
    const crib = babyInCrib() ? babyCrib() : null;
    if (crib) cands = [{ item: crib, tiles: sides(crib, G.walk) }];
    else {
      const bx = Math.round(G.babyE?.x ?? -9);
      const by = Math.round(G.babyE?.y ?? -9);
      cands = [{ item: null, tiles: N4.map(([dx, dy]) => [bx + dx, by + dy]).filter(([x, y]) => G.walk[y]?.[x]) }];
    }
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
    if (!ch.facing && !ch.at) { ch.dir = 'front'; }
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
    if (s.mini && ch.userAct && S.minis !== false && !miniOpen() && !G.mini) {
      G.mini = s;
      openMini(s.mini, { av: S.av, pet: S.pet ? { emoji: PETS[S.pet.kind].emoji } : null, onDone: (stars) => miniDone(s, stars) });
    }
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
    if (s.type === 'act' && ch.label) {
      addXP(ch.userAct ? 2 : 1);
      if (S.today) S.today.acts = (S.today.acts || 0) + 1;
      doneBurst(s);
    }
    ch.label = '';
    ch.facing = false;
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

const MINI_SKILL = { cook: 'cooking', piano: 'music', ball: 'sport' };
function miniDone(s, stars) {
  if (!G) return;
  G.mini = null;
  G.last = performance.now();
  if (!stars) return;
  const n = stars * 4;
  S.money += n;
  ev('earn', n);
  addFloat(`+${n} 🪙`);
  S.needs.fun = clamp(S.needs.fun + stars * 5);
  if (MINI_SKILL[s.mini]) addSkill(MINI_SKILL[s.mini], stars * 4);
  addXP(stars * 2);
  if (s.mini === 'cook' && stars === 3) toast('👩‍🍳 ¡Plato de chef! Te ha salido riquísimo');
  if (stars === 3) { ev('star3'); goal('minigame'); if (Math.random() < 0.5) setTimeout(() => sticker(), 900); }
  save();
}

function earn(n) {
  S.money += n;
  ev('earn', n);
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

function arrive(kind, p_id, p_party) {
  tone(880, 0.3, 'sine', 0, 0.12);
  tone(660, 0.5, 'sine', 0.3, 0.12);
  if (kind === 'pizza') {
    const table = G.items.find((it) => it.type === 'dining' && !(S.plate && S.plate.id === it.uid));
    if (table && !S.plate) { S.plate = { id: table.uid, food: '🍕' }; toast('🔔 ¡Ding dong! Ha llegado la pizza. Está en la mesa 🍕'); }
    else { S.pantry.pizza = (S.pantry.pizza || 0) + 1; toast('🔔 ¡Ha llegado la pizza! Está en la nevera 🍕'); }
  } else if (kind === 'guest') {
    arriveGuest(p_id, p_party);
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
  ch.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'front' : 'back');
  ch.faceT = 0;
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
  if (it && !use) faceTo(it);
  if (use) {
    ch.at = it.uid;
    ch.from = [ch.x, ch.y];
    ch.slide = { t: 0, fx: ch.x, fy: ch.y, tx: it.x + use.dx, ty: it.y + use.dy, pose: use.pose, sort: use.sort != null ? it.y + use.sort : null, hide: use.hide, item: it };
  } else {
    ch.cur?.onArrive?.(it);
  }
}

function faceTo(it) {
  const t = TYPES[it.type];
  const ch = G.ch;
  const dx = it.x + t.w / 2 - (ch.x + 0.5);
  const dy = it.y + t.h / 2 - (ch.y + 0.5);
  ch.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'front' : 'back');
  ch.faceT = 0;
  ch.facing = true;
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
  // si el niño tiene un menú abierto, no le cambiamos nada por debajo
  if (!$('#life-menu').hidden) return;
  const h = hour();
  const n = S.needs;
  G.idle = 0;
  G.idleMin = 0;
  if ((h >= 22 || h < 6) && n.energy < 85) { startAction('sleep'); return; }
  if (plateOk() && n.hunger < 75) { startAction('eat'); return; }
  if (darkness() > 0.5 && !S.lights && has('lamp')) { startAction('lights'); return; }
  for (const e of G.pets || []) {
    if (e.sp.food < 30 && S.pantry.petfood > 0) { focusPet(e); startAction('petfeed'); return; }
    if (e.sp.love < 30) { focusPet(e); startAction(Math.random() < 0.5 ? 'petpet' : 'petplay'); return; }
  }
  if (S.baby && babyThink()) return;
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

function fixNeed(id, user = false) {
  const n = S.needs;
  const h = hour();
  const startAction = (name) => startActionReal(name, user);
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

function pinchDist() {
  const [a, b] = [...G.pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
}

function onDown(e) {
  e.preventDefault();
  G.touchT = G.time;
  G.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (G.v3) {
    try { G.canvas.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    if (G.pointers.size === 2) { G.pinch = { d0: pinchDist(), z0: G.zoom }; G.ptr = null; return; }
    if (G.pointers.size > 2) return;
    if (!$('#life-menu').hidden) { closeMenu(); G.ptr = null; return; }
    const p = localPoint(e);
    G.ptr = { sx: p.px, sy: p.py, lx: p.px, ly: p.py, moved: false, mode: 'orbit' };
    return;
  }
  try { G.canvas.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
  if (G.pointers.size === 2) {
    // dos dedos: acercar o alejar
    G.pinch = { d0: pinchDist(), T0: G.T };
    if (G.decor) G.decor.drag = null;
    G.ptr = null;
    return;
  }
  if (G.pointers.size > 2) return;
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
  if (!G) return;
  if (G.pointers.has(e.pointerId)) G.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (G.v3) {
    if (G.pinch && G.pointers.size === 2) {
      G.zoomTo = null;
      G.zoom = Math.max(0, Math.min(1, G.pinch.z0 + (pinchDist() / G.pinch.d0 - 1) * 1.2));
      S.zoom = G.zoom;
      return;
    }
    if (!G.ptr) return;
    const p = localPoint(e);
    const P = G.ptr;
    if (Math.hypot(p.px - P.sx, p.py - P.sy) > 8) P.moved = true;
    if (P.moved) {
      const V = G.v3;
      V.yaw = Math.max(-1.35, Math.min(1.35, V.yaw - (p.px - P.lx) * 0.009));
      V.pitch = Math.max(0.42, Math.min(1.38, V.pitch + (p.py - P.ly) * 0.006));
    }
    P.lx = p.px;
    P.ly = p.py;
    return;
  }
  if (G.pinch && G.pointers.size === 2) {
    const T = G.pinch.T0 * (pinchDist() / G.pinch.d0);
    G.zoomTo = null;
    setZoom((T - G.Tfar) / Math.max(0.01, G.Tclose - G.Tfar), false);
    S.zoom = G.zoom;
    G.panT = G.time;
    return;
  }
  if (!G.ptr) return;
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
  if (!G) return;
  G.pointers.delete(e.pointerId);
  if (G.pinch) { if (G.pointers.size < 2) G.pinch = null; return; }
  if (!G.ptr) return;
  const P = G.ptr;
  G.ptr = null;
  const p = localPoint(e);
  if (P.mode === 'orbit') { if (!P.moved && G.v3) tap3D(p.px, p.py); return; }
  if (P.mode === 'drag') {
    const d = G.decor.drag;
    G.decor.drag = null;
    if (P.moved && (d.nx !== d.it.x || d.ny !== d.it.y)) {
      if (d.ok) { d.it.x = d.nx; d.it.y = d.ny; rebuildWalk(); sfxPlace(); goal('decor'); ev('decor'); save(); }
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
    if (Math.abs(wx - cx) < 0.55 && wy < cy + 0.15 && wy > cy - 1.9 * AV.ageHeight(S.av.age)) {
      if (!G.sleeper && !ch.cur) { G.gest = { kind: 'wave', until: G.time + 1.3 }; tone(1046, 0.08, 'triangle'); }
      openCharMenu(px, py);
      return;
    }
  }
  const gu = guestAt(wx, wy);
  if (gu) { openGuestMenu(gu, px, py); return; }
  if (G.critter && Math.hypot(wx - G.critter.x, wy - G.critter.y) < 0.8) { catchCritter(); return; }
  if (G.pkg) { const [ex, ey] = exitOf(G.house); if (Math.abs(wx - (ex + 0.5)) < 0.7 && Math.abs(wy - (ey + 0.3)) < 0.9) { openPackage(); return; } }
  if (S.baby && G.babyE && !babyInCrib()) {
    const be = G.babyE;
    const tall = babySt() >= 2 && !S.baby.asleep ? AV.ageHeight(FAM.BABY_STAGES[babySt()].age) * 1.9 : 0.7;
    if (Math.abs(wx - (be.x + 0.5)) < 0.5 && wy < be.y + 0.95 && wy > be.y + 0.75 - tall) { openBabyMenu(px, py); return; }
  }
  for (const pe of G.pets || []) {
    if ((G.out && pe === G.pet) || pe.hidden) continue;
    if (Math.abs(wx - (pe.x + 0.5)) < 0.5 && Math.abs(wy - (pe.y + 0.45)) < 0.5) { focusPet(pe); openPetMenu(px, py); return; }
  }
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

function wakeAnd(id, user = true) {
  if (G.sleeper) cancelAll();
  startAction(id, user);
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
  if (G.search && searchTap(it)) return;
  tone(900, 0.05, 'triangle', 0, 0.06);
  const t = TYPES[it.type];
  let title = `${t.emoji} ${t.name}`;
  let acts = [...t.acts];
  if (GROUPS.bed.includes(it.type) && G.sleeper && G.hideId === it.uid) acts = ['wake'];
  else if (GROUPS.bed.includes(it.type)) acts = [...acts, 'story'];
  if (it.type === 'fridge') {
    title += ` · 🥕 ${S.food}`;
    for (const k of Object.keys(TREATS)) if ((S.pantry[k] || 0) > 0) acts.push(`treat_${k}`);
  }
  if (it.type === 'dining') acts = S.plate && S.plate.id === it.uid ? ['eat'] : ['cook', 'recipes', 'snack'];
  if (it.type === 'stove' || it.type === 'fridge') acts = [...acts.filter((x) => x !== 'recipes'), 'recipes'];
  if (GROUPS.lamp.includes(it.type)) title = `💡 Luz ${S.lights ? 'encendida' : 'apagada'}`;
  if (it.type === 'xmastree' && XM.on) acts = [...(giftsFrom() ? ['xmasopen'] : []), 'advent', 'treedeco', ...acts];
  if (it.type === 'crib' && S.baby && babyInCrib()) { openBabyMenu(px, py); return; }
  if (!acts.length) { toast(`${t.emoji} ¡Qué ${t.name.toLowerCase()} más bonito!`); return; }
  openMenu(title, acts.map((id) => {
    const m = menuItem(id);
    if (id.startsWith('treat_')) m.label += ` (${S.pantry[id.slice(6)]})`;
    return m;
  }), px, py);
}

function tickle() {
  closeMenu();
  if (G.sleeper) { toast('😴 ¡Shhh! Está durmiendo'); return; }
  G.gest = { kind: 'cheer', until: G.time + 1.8, jump: true };
  sayLine(['¡Ji, ji, ji!', '¡Ja, ja, ja! ¡Para!', '¡Me haces cosquillas!'][Math.floor(Math.random() * 3)]);
  [988, 1175, 988, 1319, 1175].forEach((f, i) => tone(f, 0.09, 'triangle', i * 0.09, 0.07));
  S.needs.fun = clamp(S.needs.fun + 4);
  addFloat('🎈 +4');
}

const FACES = [
  ['love', '😍', ['¡Qué bonito!', '¡Me encanta!', '¡Te quiero mucho!']],
  ['star', '🤩', ['¡Qué ilusión!', '¡Es increíble!', '¡Guau!']],
  ['wink', '😉', ['¡Guiño, guiño!', '¡Es un secreto!', '¡Ya sabes!']],
  ['surprised', '😮', ['¡Oh!', '¿De verdad?', '¡Halaaa!']],
  ['shy', '☺️', ['Me da vergüenza…', 'Jiji…', 'Gracias…']],
  ['laugh', '😆', ['¡Ja, ja, ja!', '¡Qué risa!', '¡Jo, jo!']],
];
function makeFace() {
  closeMenu();
  if (G.sleeper) { toast('😴 ¡Shhh! Está durmiendo'); return; }
  const [mood, e, lines] = FACES[G.faceIdx % FACES.length];
  G.faceIdx++;
  G.face = { mood, until: G.time + 2.4 };
  if (mood === 'love') emitParts('💖', 4);
  if (mood === 'star') { emitParts('⭐', 3); magicBurst(12); }
  if (mood === 'laugh') G.gest = { kind: 'clap', until: G.time + 1.6 };
  sayLine(`${e} ${pick(lines)}`);
  [784, 988, 1175].forEach((f, i) => tone(f, 0.08, 'triangle', i * 0.08, 0.05));
  S.needs.fun = clamp(S.needs.fun + 1);
}

function magicLook() {
  return ['gala', 'princesa', 'hada'].includes(S.av.top) || ['tiara', 'corona'].includes(S.av.acc);
}

// brillos mágicos: estrellitas de colores que flotan y titilan
const TW_COLS = ['#fff59d', '#f8bbd0', '#b3e5fc', '#e1bee7', '#ffffff', '#ffe082'];
function twinkle(x, y, n = 1, sp = 0.3) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = sp * (0.4 + Math.random() * 0.8);
    G.tw.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.15, t: 0, life: 0.8 + Math.random() * 0.8, s: 0.07 + Math.random() * 0.08, col: TW_COLS[Math.floor(Math.random() * TW_COLS.length)], ph: Math.random() * 6 });
  }
}
function magicBurst(n = 30) {
  const ch = G.ch;
  const hh = 1.7 * AV.ageHeight(S.av.age);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.25 + Math.random() * 0.2;
    const q = { x: ch.x + 0.5 + Math.cos(a) * r, y: ch.y + 0.2 - Math.random() * hh, vx: Math.cos(a) * (0.8 + Math.random() * 0.7), vy: -0.3 - Math.random() * 0.6, t: 0, life: 1 + Math.random() * 0.7, s: 0.08 + Math.random() * 0.09, col: TW_COLS[i % TW_COLS.length], ph: Math.random() * 6 };
    G.tw.push(q);
  }
}
function drawTwinkles() {
  const { g, T } = G;
  if (!G.tw.length) return;
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const q of G.tw) {
    const k = q.t / q.life;
    const a = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * (0.65 + Math.sin(G.time * 18 + q.ph) * 0.35);
    if (a <= 0) continue;
    const r = q.s * T * (0.7 + Math.sin(G.time * 10 + q.ph) * 0.3);
    const x = q.x * T;
    const y = q.y * T;
    g.globalAlpha = a * 0.2;
    g.fillStyle = q.col;
    g.beginPath(); g.arc(x, y, r * 0.9, 0, Math.PI * 2); g.fill();
    g.globalAlpha = a;
    g.beginPath();
    g.moveTo(x, y - r * 1.6); g.quadraticCurveTo(x, y, x + r * 1.6, y); g.quadraticCurveTo(x, y, x, y + r * 1.6); g.quadraticCurveTo(x, y, x - r * 1.6, y); g.quadraticCurveTo(x, y, x, y - r * 1.6);
    g.fill();
  }
  g.restore();
}

function twirl() {
  closeMenu();
  if (G.sleeper) { toast('😴 ¡Shhh! Está durmiendo'); return; }
  const ch = G.ch;
  if (ch.pose === 'sit' || ch.swim) { toast('🪑 Primero tiene que levantarse'); return; }
  G.twirl = { t0: G.time, until: G.time + 1.7 };
  G.face = { mood: 'star', until: G.time + 2.2 };
  magicBurst(magicLook() ? 34 : 22);
  for (let i = 0; i < 8; i++) setTimeout(() => { if (G) magicBurst(magicLook() ? 5 : 3); }, 120 + i * 170);
  [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone(f, 0.16, 'sine', i * 0.11, 0.045));
  sayLine(pick(magicLook() ? ['¡Soy una princesa mágica!', '¡Mira cómo brilla!', '¡Vueltas de reina!'] : ['¡Vueltas mágicas!', '¡Mira cómo brilla!', '¡Uiii!']));
  S.needs.fun = clamp(S.needs.fun + 3);
  addFloat('✨ +3');
}

function jump() {
  closeMenu();
  if (G.sleeper) { toast('😴 ¡Shhh! Está durmiendo'); return; }
  G.gest = { kind: 'cheer', until: G.time + 1.3, jump: true };
  [330, 440, 330, 494].forEach((f, i) => tone(f, 0.1, 'sine', i * 0.2, 0.08, f * 1.8));
  sayLine(pick(['¡Boing, boing!', '¡Mira qué alto!', '¡Hasta el techo!']));
  S.needs.fun = clamp(S.needs.fun + 2);
}

function sing() {
  closeMenu();
  if (G.sleeper) { toast('😴 ¡Shhh! Está durmiendo'); return; }
  G.gest = { kind: 'wave', until: G.time + 2.2 };
  G.ch.talking = true;
  setTimeout(() => { if (G) G.ch.talking = false; }, 2200);
  sayLine(pick(['🎵 ¡La, la, la!', '🎵 ¡Tralarí, tralará!', '🎶 ¡Do, re, mi, fa, sol!']));
  [523, 587, 659, 698, 784, 698, 659, 523].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.22, 0.06));
  for (let i = 0; i < 6; i++) setTimeout(() => { if (G) emitParts(i % 2 ? '🎶' : '🎵', 1); }, i * 330);
  S.needs.fun = clamp(S.needs.fun + 3);
}

// partículas (emojis) que salen del personaje
function emitParts(emoji, n = 6) {
  const ch = G.ch;
  for (let i = 0; i < n; i++) {
    G.parts.push({ e: emoji, x: ch.x + 0.5 + (Math.random() - 0.5) * 0.5, y: ch.y - 1.3 + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 1.6, vy: -1 - Math.random() * 0.8, t: 0, life: 1.2 + Math.random() * 0.5, s: 0.34 + Math.random() * 0.16 });
  }
}
const BURST = { hunger: '😋', energy: '⚡', hygiene: '🫧', fun: '⭐', social: '💖' };
function doneBurst(s) {
  let best = null;
  let bv = 0;
  for (const [k, v] of Object.entries(s.gain || {})) if (v > bv && BURST[k]) { bv = v; best = k; }
  const e = best ? BURST[best] : '✨';
  if (best === 'hunger' || best === 'social') G.face = { mood: 'love', until: G.time + 1.4 };
  else if (best === 'fun') G.face = { mood: 'star', until: G.time + 1.4 };
  twinkle(G.ch.x + 0.5, G.ch.y - 0.8, 6, 0.6);
  emitParts(e, 4);
  emitParts('✨', 3);
  tone(1318, 0.08, 'sine', 0, 0.05);
  tone(1760, 0.12, 'sine', 0.07, 0.05);
}
function drawParts() {
  const { g, T } = G;
  if (!G.parts.length) return;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const q of G.parts) {
    const k = q.t / q.life;
    g.globalAlpha = k < 0.15 ? k / 0.15 : Math.max(0, 1 - (k - 0.5) / 0.5);
    g.font = `${T * q.s * (0.8 + Math.min(1, k * 4) * 0.2)}px system-ui, "Apple Color Emoji", sans-serif`;
    g.fillText(q.e, q.x * T, q.y * T);
  }
  g.globalAlpha = 1;
}

// Día perfecto: una vez al día, si todo está muy alto después de cuidarle
function checkPerfect() {
  const t = S.today;
  if (!t || t.perfect || G.sleeper || (t.acts || 0) < 3) return;
  if (!NEEDS.every((n) => S.needs[n.id] >= 85)) return;
  t.perfect = true;
  S.money += 25;
  G.cheerT = 2;
  burstConfetti();
  sfx.win();
  note(`🌟 ¡Día perfecto! ${S.av.name} está súper feliz · +25 🪙`);
  say('¡Día perfecto!');
  addXP(5);
  ev('perfect');
}

// ---------- regalo del día ----------
const GIFT_CLOTH = {
  chica: [['top', 'princesa'], ['top', 'hada'], ['bottom', 'tutu'], ['acc', 'tiara'], ['acc', 'corona'], ['acc', 'orejas'], ['acc', 'sombrero']],
  chico: [['top', 'superheroe'], ['top', 'astronauta'], ['top', 'pirata'], ['top', 'dino'], ['top', 'karate'], ['acc', 'sombrero'], ['acc', 'panuelo'], ['acc', 'casco']],
};
function giftCloth() {
  const list = GIFT_CLOTH[S.av.gender === 'chico' ? 'chico' : 'chica'].filter(([k, id]) => !S.wardrobe.includes(`${k}:${id}`));
  if (!list.length) return null;
  const [k, id] = pick(list);
  const names = k === 'top' ? AV.SPECIAL_TOPS : k === 'bottom' ? AV.SPECIAL_BOTTOMS : AV.SPECIAL_ACCS;
  return { key: `${k}:${id}`, name: names.find(([x]) => x === id)?.[1] || id };
}
function giveGift(p, streak) {
  let text = '';
  if (/^c\d+$/.test(p.id)) {
    const n = Number(p.id.slice(1));
    S.money += n;
    ev('earn', n);
    text = `¡Has ganado ${n} 🪙!`;
  } else if (p.id === 'sticker') {
    text = '¡Una pegatina para tu álbum!';
    setTimeout(() => { if (G) sticker(); }, 1300);
  } else if (p.id === 'treat') {
    S.pantry.icecream = (S.pantry.icecream || 0) + 1;
    text = '¡Un helado! Está en la nevera 🍦';
  } else if (p.id === 'stars') {
    addXP(10);
    text = '¡10 estrellas ⭐!';
  } else if (p.id === 'cloth') {
    const c = giftCloth();
    if (c) { S.wardrobe.push(c.key); text = `¡Ropa nueva para tu armario: ${c.name}!`; } else { S.money += 80; text = '¡Has ganado 80 🪙!'; }
  } else if (p.id === 'furni') {
    const f = pick(['teddy', 'flowers', 'bigplant', 'rockinghorse', 'plant']);
    S.storage.push({ type: f });
    text = `¡${TYPES[f].emoji} ${TYPES[f].name}! Está en el almacén (🛠️ Decorar)`;
  }
  if (streak === 7) {
    S.money += 150;
    text += '\n🌟 ¡7 días seguidos! Súper regalo: +150 🪙';
    setTimeout(() => { if (G) burstConfetti(); }, 300);
  }
  if (G) G.cheerT = 1.6;
  save();
  updateGiftBtn();
  return text;
}
function showGift() {
  closeMenu();
  tone(988, 0.08, 'triangle');
  if (!giftReady(S)) { note('🎁 Ya has abierto el regalo de hoy. ¡Vuelve mañana!'); return; }
  openGift($('#life-gift'), S, giveGift);
}
function updateGiftBtn() {
  const b = $('#life-giftbtn');
  if (!b || !S) return;
  b.hidden = !S.tutorial || !giftReady(S);
  b.style.top = XM.on ? '92px' : '50px';
}

function openCharMenu(px, py) {
  const low = lowestNeed();
  const m = Math.round(mood());
  openMenu(`${moodEmoji()} ${S.av.name}`, [
    { emoji: '💃', label: 'Bailar', onClick: () => startAction('dance') },
    { emoji: '🦘', label: 'Saltar', onClick: () => jump() },
    { emoji: '🎤', label: 'Cantar', onClick: () => sing() },
    { emoji: '👋', label: 'Saludar', onClick: () => startAction('hello') },
    { emoji: '🤭', label: 'Cosquillas', onClick: () => tickle() },
    { emoji: '✨', label: 'Girar con magia', onClick: () => twirl() },
    { emoji: FACES[G.faceIdx % FACES.length][1], label: 'Poner caras', onClick: () => makeFace() },
    ...(has('wardrobe') ? [{ emoji: '👗', label: 'Cambiarse de ropa', onClick: () => startAction('dress', true) }] : []),
    ...(S.pet && G.pet ? [{ emoji: PETS[S.pet.kind].emoji, label: `Jugar con ${S.pet.name}`, onClick: () => startAction('petplay', true) }] : []),
    ...(S.baby ? [{ emoji: '👶', label: `Cuidar a ${S.baby.name}`, onClick: () => { closeMenu(); openBabyMenu(px, py); } }] : []),
    ...(huntLeft() ? [{ emoji: '🔎', label: `Buscar tesoros (${huntLeft()})`, onClick: () => startHunt() }] : []),
    { emoji: snowy() ? '⛄' : '💦', label: snowy() ? 'Guerra de bolas de nieve' : 'Guerra de globos de agua', onClick: () => startSnow(null) },
    ...(G.pet && !G.out && !G.search ? [{ emoji: '🙈', label: `Escondite con ${G.pet.sp.name}`, onClick: () => startSeek('pet', G.pet) }] : []),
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
    ev('work');
    if (Object.keys(S.jobs).length >= 4) goal('alljobs');
    S.t += 180;
    const d = { energy: -14, hunger: -12, hygiene: -10, fun: 8, social: 12 };
    for (const [k, v] of Object.entries(d)) S.needs[k] = clamp(S.needs[k] + v);
  } else {
    S.t += 60;
    S.needs.energy = clamp(S.needs.energy - 5);
  }
  S.money += earned;
  if (earned) ev('earn', earned);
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
    { emoji: '🎉', label: 'Hacer una fiesta (30 🪙)', onClick: () => { closeMenu(); startParty(false); } },
    { emoji: '🍕', label: 'Pedir pizza (20 🪙)', onClick: () => { closeMenu(); if (S.pending.some((p) => p.kind === 'pizza')) { toast('🍕 La pizza ya está en camino'); return; } if (spend(20)) { S.pending.push({ kind: 'pizza', at: S.t + 30 }); toast('🍕 ¡Pedida! Llegará en 30 minutos'); } } },
    { emoji: '🛒', label: 'Supermercado', onClick: () => { closeMenu(); goShop('super'); } },
    ...(!S.baby ? [{ emoji: '🐦', label: 'Pedir un hermanito a la cigüeña', onClick: () => askBaby(true) }] : []),
  ], G.vw / 2, G.vh / 2);
}

function friendMenu(title, onPick) {
  openMenu(title, FRIENDS.map((f) => ({ emoji: hearts(S.friends[f.id] || 0).slice(0, 2), label: `${f.name} · ${friendWord(S.friends[f.id] || 0)}`, onClick: () => { closeMenu(); onPick(f); } })), G.vw / 2, G.vh / 2);
}

function invite(f) {
  if (G.guests.some((x) => x.f.id === f.id) || S.pending.some((p) => p.kind === 'guest' && p.id === f.id)) { toast(`🏠 ${f.name} ya viene`); return; }
  if (hour() >= 20 || hour() < 8) { toast(`🌙 Es muy tarde, ${f.name} está en su casa. ¡Invítale mañana!`); return; }
  S.pending.push({ kind: 'guest', id: f.id, at: S.t + 20 });
  toast(`🏠 ¡${f.name} vendrá en 20 minutos!`);
  sayLine('¡Qué bien!');
}

// ---------- barrio, objetivos y habilidades ----------
function note(text, tries = 0) {
  // los avisos de casa esperan si ahora mismo está en un trabajo o en otro juego
  const scr = document.querySelector('.screen.active')?.id || '';
  if (!scr.startsWith('screen-life') && tries < 120) { setTimeout(() => note(text, tries + 1), 500); return; }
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
    for (const n of NEEDS) S.needs[n.id] = clamp(S.needs[n.id] - ((n.decay * (S.easy ? 0.5 : 1)) / 60) * dm);
    for (const [k, v] of Object.entries(gains)) S.needs[k] = clamp(S.needs[k] + v / steps);
    S.plantWater = Math.max(0, S.plantWater - dm / 60);
    if (S.pet) { S.pet.food = Math.max(0, S.pet.food - (4 / 60) * dm); S.pet.love = Math.max(0, S.pet.love - (2 / 60) * dm); }
  }
}

function clockText() {
  const m = Math.floor(clockMin());
  return `${darkness() > 0.5 ? '🌙' : '☀️'} Día ${day()} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// estación: la del calendario del juego, o la que se haya elegido con el botón del barrio
function season() {
  const pk = S.seasonPick && S.seasonPick !== 'auto' ? WORLD.SEASONS.find((x) => x.id === S.seasonPick) : null;
  return pk || WORLD.seasonOf(day(), xmasInfo().on);
}
// si no es invierno, no nieva (sale el sol)
function weatherNow() {
  const w = S.today?.weather;
  return w === 'snow' && season().id !== 'invierno' ? 'sun' : w;
}
function nextSeason() {
  const order = ['auto', 'primavera', 'verano', 'otono', 'invierno'];
  S.seasonPick = order[(order.indexOf(S.seasonPick || 'auto') + 1) % order.length];
  S.seasonSaid = season().id;
  save();
  return season();
}

const ANIMAL_NAMES = { gato: 'Gato', perro: 'Perro', paloma: 'Paloma', pato: 'Pato', patito: 'Patito', mariposa: 'Mariposa', abeja: 'Abeja', conejo: 'Conejo', ardilla: 'Ardilla', erizo: 'Erizo', zorro: 'Zorro', cangrejo: 'Cangrejo', caracol: 'Caracol', jirafa: 'Jirafa', elefante: 'Elefante', mono: 'Mono', pinguino: 'Pingüino' };
function metAnimal(kind) {
  if (!S.animals) S.animals = {};
  const first = !S.animals[kind];
  S.animals[kind] = (S.animals[kind] || 0) + 1;
  S.needs.fun = clamp(S.needs.fun + 1);
  ev('animal');
  const n = Object.keys(S.animals).length;
  if (first) note(`📒 ¡Animal nuevo! ${ANIMAL_NAMES[kind] || kind} (${n} de ${WORLD.ANIMAL_KINDS.length})`);
  if (n >= 5) goal('animals5');
  if (n >= 12) goal('animals12');
}

function townApi() {
  return {
    S,
    season,
    seasonAuto: () => !S.seasonPick || S.seasonPick === 'auto',
    nextSeason,
    weather: weatherNow,
    animal: metAnimal,
    friendHi: (f) => {
      if (!S.today) return;
      S.today.hi = S.today.hi || {};
      if (!S.today.hi[f.id]) { S.today.hi[f.id] = true; friendUp(f.id, 3); }
      ev('hi');
    },
    pass: passTime,
    goal,
    skill: addSkill,
    friendUp,
    spend: (n) => { if (S.money < n) return false; S.money -= n; tone(990, 0.08, 'triangle', 0, 0.06); return true; },
    earn: (n) => { S.money += n; ev('earn', n); tone(1320, 0.08, 'square', 0, 0.06); },
    save,
    clockText,
    home: backHome,
    shop: (tab) => { save(); openShop(shopApi(() => openTown(townApi())), tab); },
    job: (id) => { const why = canWork(); if (why) { note(why); return; } launchJob(id); },
    late: () => { if (hour() >= 21 || hour() < 7) { note('🌙 ¡Se ha hecho de noche! Vuelves a casa'); backHome(); return true; } return false; },
    askName,
    tutorial: replayTutorial,
    ev,
    album: loadAlbum,
    deletePhoto,
    minis: () => S.minis !== false,
    toggleMinis: () => { S.minis = S.minis === false; save(); return S.minis; },
    easy: () => !!S.easy,
    toggleEasy: () => { S.easy = !S.easy; save(); return S.easy; },
    music: () => S.music,
    sticker,
    hour,
    note,
    kingdom: (onExit) => {
      save();
      openKingdom({
        S, pass: passTime, goal, ev, sticker, save, onExit,
        earn: (n) => { S.money += n; ev('earn', n); },
        wear: (kind, design, jewel) => {
          S.av.top = kind;
          if (kind === 'gala') {
            S.av.gala = design;
            S.gowns = [design, ...(S.gowns || []).filter((d) => JSON.stringify(d) !== JSON.stringify(design))].slice(0, 6);
            S.av.acc = jewel;
          } else {
            S.av.prince = design;
            S.av.acc = jewel === 'corona' ? 'corona' : 'nada';
          }
          for (const k of [`top:${kind}`, ...(['tiara', 'corona'].includes(S.av.acc) ? [`acc:${S.av.acc}`] : [])]) if (!S.wardrobe.includes(k)) S.wardrobe.push(k);
          save();
        },
      });
    },
    studio: (kind, onExit) => {
      save();
      openStudio({
        S, pass: passTime, goal, ev, sticker, save, onExit,
        earn: (n) => { S.money += n; ev('earn', n); },
        setLook: (look) => {
          S.av.hair = look.hair;
          S.av.hairColor = look.hairColor;
          if (look.makeup) S.av.makeup = { ...look.makeup };
          else delete S.av.makeup;
          save();
        },
        addTreat: (k) => { S.pantry[k] = (S.pantry[k] || 0) + 1; },
      }, kind);
    },
    family: () => {
      const d = day();
      const st = S.baby ? FAM.babyStage(S.baby) : 0;
      return {
        age: S.av.age ?? AV.DEFAULT_AGE,
        stage: AV.stageName(S.av.age, S.av.gender),
        bdayIn: d % 7 === 0 && !S.today?.bdayDone ? 0 : 7 - (d % 7),
        baby: S.baby ? { name: S.baby.name, stage: FAM.BABY_STAGES[st].name, pts: S.baby.pts, next: FAM.babyNextPts(S.baby) } : null,
      };
    },
  };
}

function goTown() {
  if (G.search) endSearch(false);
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
  return queued(() => askNameNow(text, suggestion));
}
function askNameNow(text, suggestion) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    const inp = $('#dlg-input');
    $('#dlg-text').textContent = text;
    inp.hidden = false;
    inp.setAttribute('inputmode', 'text');
    inp.maxLength = 12;
    inp.value = suggestion;
    let stop = () => {};
    const done = (v) => { stop(); box.hidden = true; inp.hidden = true; inp.setAttribute('inputmode', 'numeric'); resolve(v); };
    const ok = el('button', { className: 'big-btn primary', textContent: '✅ Vale' });
    ok.onclick = () => done(inp.value.trim() || suggestion);
    const no = el('button', { className: 'big-btn', textContent: 'Cancelar' });
    no.onclick = () => done(null);
    $('#dlg-buttons').replaceChildren(no, ok);
    box.hidden = false;
    stop = watchDialog([no, ok], () => { inp.hidden = true; resolve(null); });
  });
}

// ---------- mascota en casa ----------
function initPet() {
  if (!S.pets?.length) { G.pet = null; G.pets = []; return; }
  G.pets = S.pets.map((sp, i) => ({ sp, x: G.ch.x, y: G.ch.y, path: [], wait: 1 + i * 0.7, flip: i % 2 === 1, hold: false, hop: 0 }));
  G.pet = G.pets.find((e) => e.sp === S.pet) || G.pets[0];
  S.pet = G.pet.sp;
}
// la mascota que se cuida ahora (al tocarla, al darle de comer...)
function focusPet(e) {
  if (!e) return;
  G.pet = e;
  S.pet = e.sp;
}
// la mascota que más lo necesita
function neediestPet() {
  let best = null;
  for (const e of G.pets || []) if (!best || Math.min(e.sp.food, e.sp.love) < Math.min(best.sp.food, best.sp.love)) best = e;
  return best;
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
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'front' : 'back');
  if (d <= speed * dt) { e.x = tx; e.y = ty; e.path.shift(); } else { e.x += (dx / d) * speed * dt; e.y += (dy / d) * speed * dt; }
  e.step = (e.step || 0) + dt * 11;
}

function updatePet(dt, dmin) {
  if (!S.pets?.length) return;
  if (!G.pets || G.pets.length !== S.pets.length) initPet();
  const ez = S.easy ? 0.5 : 1;
  for (const e of G.pets) {
    const sp = e.sp;
    sp.food = Math.max(0, sp.food - ((G.sleeper ? 1 : 4) * ez / 60) * dmin);
    sp.love = Math.max(0, sp.love - ((G.sleeper ? 0.5 : 2) * ez / 60) * dmin);
    if (e.hold || e.hidden || G.sleeper || (G.out && e === G.pet)) continue;
    movePet(e, dt);
  }
}

function movePet(e, dt) {
  const sp = e.sp;
  // el unicornio deja chispitas y el dragón echa humito
  if (PETS[sp.kind].magic && Math.random() < dt * (e.path.length ? 6 : 1.2)) G.parts.push({ x: e.x + 0.5 + (Math.random() - 0.5) * 0.4, y: e.y + 0.3, vx: (Math.random() - 0.5) * 0.4, vy: -0.5, t: 0, life: 0.9, s: 0.22, e: sp.kind === 'dragon' ? '💨' : pick(['✨', '⭐', '💖']) });
  if (e.path.length) { stepTo(e, dt, PETS[sp.kind].slow ? 1.2 : 3); return; }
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
  const n = sp.tricks || 0;
  openMenu(`${PETS[sp.kind].emoji} ${sp.name} · 🍖 ${Math.round(sp.food)}% ❤️ ${Math.round(sp.love)}%`, [...acts.map((id) => {
    const m = menuItem(id);
    if (id === 'petfeed') m.label += ` (🦴 ${S.pantry.petfood || 0})`;
    return m;
  }),
  { emoji: '🎪', label: n >= TRICKS.length ? 'Practicar trucos' : `Enseñar un truco (${n}/${TRICKS.length})`, onClick: () => { closeMenu(); teachTricks(G.pet); } },
  ...(n ? [{ emoji: '⭐', label: 'Hacer un truco', onClick: () => { closeMenu(); petShow(G.pet); } }] : []),
  ...(!G.search && !G.out ? [{ emoji: '🙈', label: 'Jugar al escondite', onClick: () => startSeek('pet', G.pet) }] : []),
  ], px, py);
}

// ---------- hermanito (lo trae la cigüeña) ----------
const BABY_DECAY = { food: 7, sleep: 4, clean: 4, love: 6 }; // por hora del juego
const babySt = () => FAM.babyStage(S.baby);
function babyLow() {
  let id = 'food';
  let v = 101;
  for (const n of FAM.BABY_NEEDS) { const x = S.baby.needs[n.id]; if (x < v) { v = x; id = n.id; } }
  return { id, v, n: FAM.BABY_NEEDS.find((x) => x.id === id) };
}
const babyCrib = () => G.items.find((it) => it.type === 'crib');
// en la cuna: de bebé siempre, y de mayor cuando duerme
const babyInCrib = () => !!(S.baby && babyCrib() && (babySt() === 0 || S.baby.asleep));
const sibWord = (b = S.baby) => (b?.gender === 'chica' ? 'hermanita' : 'hermanito');

function initBaby() {
  if (!S.baby) { G.babyE = null; return; }
  const near = tilesAround(Math.round(G.ch.x), Math.round(G.ch.y), 2);
  const [x, y] = near.length ? pick(near) : [G.ch.x, G.ch.y];
  G.babyE = { x, y, path: [], wait: 2, flip: false, hold: false, dir: 'front', step: 0, cryT: 5 };
}

function updateBaby(dt, dmin) {
  const b = S.baby;
  if (!b) return;
  if (!G.babyE) initBaby();
  const e = G.babyE;
  const ez = S.easy ? 0.5 : 1;
  // duerme cuando tú duermes y se despierta por la mañana
  if (G.sleeper && !b.asleep) b.asleep = true;
  if (b.asleep && !G.sleeper && b.needs.sleep >= 100 && hour() >= 7 && hour() < 21) { b.asleep = false; toast(`☀️ ¡${b.name} se ha despertado!`); }
  for (const n of FAM.BABY_NEEDS) {
    if (n.id === 'sleep' && b.asleep) b.needs.sleep = Math.min(100, b.needs.sleep + (30 / 60) * dmin);
    else b.needs[n.id] = Math.max(0, b.needs[n.id] - ((BABY_DECAY[n.id] * ez * (b.asleep ? 0.3 : 1)) / 60) * dmin);
  }
  // llora (bajito) si algo está muy bajo
  b.crying = !b.asleep && babyLow().v < 20;
  if (b.crying && !G.sleeper) {
    e.cryT -= dt;
    if (e.cryT <= 0) { e.cryT = 18 + Math.random() * 10; babyCry(); }
  }
  if (b.asleep || e.hold || babySt() === 0 || G.sleeper) return;
  if (e.path.length) { stepTo(e, dt, [0, 0.8, 1.7, 2.6][babySt()]); return; }
  e.wait -= dt;
  if (e.wait > 0) return;
  e.wait = 2 + Math.random() * 3;
  if (Math.random() < 0.25) babyLaugh();
  const ch = G.ch;
  // los mayores te siguen; el que gatea va un poco a su aire
  const follow = babySt() >= 2 ? 0.7 : 0.35;
  const far = Math.hypot(e.x - ch.x, e.y - ch.y) > 2.5;
  const targets = far && Math.random() < follow ? tilesAround(Math.round(ch.x), Math.round(ch.y), 1) : tilesAround(Math.round(e.x), Math.round(e.y), 2);
  if (!targets.length) return;
  e.path = routeFrom([Math.round(e.x), Math.round(e.y)], [pick(targets)]) || [];
}

function babyLaugh() {
  [1175, 1397, 1568, 1397].forEach((f, i) => tone(f, 0.07, 'sine', i * 0.08, 0.035, f * 1.05));
}
function babyCry() {
  [520, 480, 520, 470].forEach((f, i) => tone(f, 0.22, 'sine', i * 0.24, 0.035, f * 0.85));
  const n = babyLow().n;
  toast(`😢 ¡${S.baby.name} llora! Necesita ${n.emoji} ${n.name.toLowerCase()}`);
}

// cuidar: sube la necesidad y hace crecer al hermanito
function babyCare(id, amount) {
  const b = S.baby;
  if (!b) return;
  const before = b.needs[id];
  b.needs[id] = Math.min(100, before + amount);
  const st0 = babySt();
  b.pts += before < 40 ? 5 : 3;
  b.crying = false;
  addFloat(FAM.BABY_NEEDS.find((n) => n.id === id).emoji);
  ev('baby');
  if (G.babyE) G.parts.push({ e: '💕', x: G.babyE.x + 0.5, y: G.babyE.y - 0.4, vx: 0, vy: -0.8, t: 0, life: 1.2, s: 0.35 });
  if (babySt() > st0) setTimeout(babyGrow, 900);
}

function babyGrow() {
  const b = S.baby;
  const st = FAM.BABY_STAGES[babySt()];
  if (!G) return;
  b.asleep = false;
  initBaby();
  G.cheerT = 2;
  burstConfetti();
  [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.15, 'triangle', i * 0.12, 0.07));
  say(`¡Mira! ${b.name} ${st.grow}`);
  dialog({ text: `🎉 ¡Mira! ${b.name} ${st.grow}\n\nGracias a tus cuidados está creciendo mucho.`, buttons: [{ label: '🥰 ¡Qué bien!', value: true }] }).then(() => { if (babySt() === 3) sticker(); });
  if (babySt() === 3) goal('babygrow');
  save();
}

function babyNeedAction() {
  if (!S.baby) return;
  const low = babyLow();
  if (S.baby.asleep && low.id !== 'sleep' && low.v >= 25) { toast(`😴 ${S.baby.name} está durmiendo`); return; }
  startAction({ food: 'babyfeed', sleep: 'babysleep', clean: 'babyclean', love: 'babylove' }[low.id], true);
}

function babyActs() {
  const b = S.baby;
  const st = babySt();
  if (b.asleep) return ['babywake', 'babylove'];
  return ['babyfeed', 'babyclean', 'babylove', 'babysleep', ...(st >= 1 ? ['babyplay'] : []), ...(st >= 3 ? ['babydance'] : [])];
}

function openBabyMenu(px, py) {
  const b = S.baby;
  if (!b) return;
  if (!b.asleep) babyLaugh();
  const st = FAM.BABY_STAGES[babySt()];
  const next = FAM.babyNextPts(b);
  const grow = next ? ` · 📏 ${Math.min(b.pts, next)}/${next}` : ' · ⭐';
  const bar = FAM.BABY_NEEDS.map((n) => `${n.emoji}${Math.round(b.needs[n.id])}`).join(' ');
  openMenu(`👶 ${b.name} (${st.name.toLowerCase()})${grow}\n${bar}`, babyActs().map((id) => menuItem(id)), px ?? G.vw / 2, py ?? G.vh / 2);
}

// La cigüeña pregunta si quieres un hermanito.
async function askBaby(fromPhone) {
  if (!G || S.baby || G.stork) return;
  S.babyAsked = true;
  closeMenu();
  tone(988, 0.1, 'sine'); tone(1319, 0.15, 'sine', 0.12);
  say('¡Hola! Soy la cigüeña. ¿Quieres un hermanito o una hermanita?');
  const g = await dialog({
    text: '🐦 ¡Hola! Soy la cigüeña.\n\n¿Quieres que te traiga un hermanito o una hermanita para cuidarlo y verlo crecer?',
    buttons: [{ label: '👦 Hermanito', value: 'chico' }, { label: '👧 Hermanita', value: 'chica' }, { label: 'Ahora no', value: null }],
  });
  if (!g) { if (!fromPhone) toast('📱 Puedes pedírselo a la cigüeña cuando quieras con el teléfono'); save(); return; }
  const list = FAM.BABY_NAMES[g];
  const suggestion = list[Math.floor(Math.random() * list.length)];
  const name = await askName(`¿Cómo se va a llamar tu ${g === 'chica' ? 'hermanita' : 'hermanito'}?`, suggestion);
  if (name == null || !G) return;
  // la cuna es un regalo
  if (!babyCrib()) {
    const placed = autoPlaceNear('crib', 'bed');
    if (!placed) toast('👶 La cuna está en el almacén. Ponla con 🛠️ Decorar');
  }
  const crib = babyCrib();
  const [tx, ty] = crib ? [crib.x + 0.5, crib.y + 0.3] : [G.ch.x + 1, G.ch.y + 0.5];
  G.stork = { t: 0, gender: g, name: name || suggestion, tx, ty, sx: G.cam.x / G.T - 2, sy: (G.cam.y - G.top) / G.T + 0.5 };
  G.panT = -99;
  say('¡Mira! ¡Viene la cigüeña!');
  toast('🐦 ¡Mira! ¡Viene la cigüeña!');
  save();
}

const STORK_IN = 3.6;
const STORK_DROP = 1.0;
const STORK_OUT = 2.6;
function updateStork(dt) {
  const k = G.stork;
  if (!k) return;
  const before = k.t;
  k.t += dt;
  if (Math.floor(k.t * 2.2) !== Math.floor(before * 2.2) && k.t < STORK_IN) tone(330, 0.12, 'sine', 0, 0.025, 260); // aleteo
  if (before < STORK_IN + STORK_DROP && k.t >= STORK_IN + STORK_DROP) storkDelivers();
  if (k.t > STORK_IN + STORK_DROP + STORK_OUT) G.stork = null;
}

function storkPos() {
  const k = G.stork;
  const ax = k.tx - 1.2;
  const ay = k.ty - 2.1;
  if (k.t < STORK_IN) {
    const u = k.t / STORK_IN;
    const e = 1 - (1 - u) * (1 - u);
    return { x: k.sx + (ax - k.sx) * e, y: k.sy + (ay - k.sy) * e + Math.sin(k.t * 3) * 0.15, carry: true };
  }
  if (k.t < STORK_IN + STORK_DROP) return { x: ax, y: ay + Math.sin(k.t * 3) * 0.08, carry: false, drop: (k.t - STORK_IN) / STORK_DROP };
  const u = (k.t - STORK_IN - STORK_DROP) / STORK_OUT;
  return { x: ax + u * 9, y: ay - u * 4, carry: false };
}

function drawStorkFx() {
  const k = G.stork;
  if (!k) return;
  const { g, T } = G;
  const p = storkPos();
  const col = k.gender === 'chica' ? '#f8bbd0' : '#90caf9';
  if (p.drop != null) {
    // el hatillo baja despacito hasta la cuna
    const u = p.drop;
    const bx = (k.tx) * T;
    // (el pico de la cigüeña queda justo encima de la cuna)
    const by = (p.y + (k.ty - p.y) * u) * T;
    g.fillStyle = col;
    g.beginPath(); g.ellipse(bx, by, T * 0.22, T * 0.18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe0cc';
    g.beginPath(); g.arc(bx, by - T * 0.02, T * 0.08, 0, Math.PI * 2); g.fill();
    g.font = `${T * 0.35}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('💗', bx + T * 0.3, by - T * 0.3 - u * T * 0.3);
  }
  FAM.drawStork(g, p.x * T, p.y * T, T * 1.6, G.time, p.carry ? col : null, false);
}

function storkDelivers() {
  const k = G.stork;
  S.baby = FAM.makeBaby(S.av, k.gender, k.name, `${S.av.name}${day()}`);
  S.baby.asleep = false;
  initBaby();
  const crib = babyCrib();
  if (!crib && G.babyE) { G.babyE.x = Math.round(k.tx - 0.5); G.babyE.y = Math.round(k.ty - 0.5); if (!G.walk[G.babyE.y]?.[G.babyE.x]) initBaby(); }
  buildPanel();
  G.cheerT = 2.2;
  burstConfetti();
  babyLaugh();
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2 + i * 0.14, 0.06));
  say(`¡Bienvenido a casa, ${S.baby.name}!`);
  note(`👶 ¡Ha llegado ${S.baby.name}! Dale el biberón 🍼, cámbiale 🫧, dale mimos 💕 y duérmele 🌙 para que crezca`);
  goal('baby');
  setTimeout(() => sticker(), 2500);
  save();
}

// El hermanito por el suelo (cuando no está en la cuna).
function drawBabyE() {
  const { g, T } = G;
  const b = S.baby;
  const e = G.babyE;
  const st = babySt();
  const x = (e.x + 0.5) * T;
  const y = (e.y + 0.75) * T;
  const moving = e.path.length > 0;
  if (st === 0 || (b.asleep && st <= 1)) FAM.drawBasket(g, x, y, T, b, G.time);
  else if (b.asleep) {
    // dormido en una colchoneta
    g.fillStyle = '#b3e5fc';
    g.beginPath(); if (g.roundRect) g.roundRect(x - T * 0.45, y - T * 0.3, T * 0.9, T * 0.4, T * 0.1); else g.rect(x - T * 0.45, y - T * 0.3, T * 0.9, T * 0.4); g.fill();
    FAM.drawBabyLying(g, b, x, y - T * 0.12, T * 1.1, G.time);
  } else if (st === 1) FAM.drawBabyCrawl(g, b, x, y, T * 1.15, G.time, moving, e.flip);
  else {
    g.fillStyle = 'rgba(0,0,0,0.14)';
    g.beginPath(); g.ellipse(x, y, T * 0.26, T * 0.09, 0, 0, Math.PI * 2); g.fill();
    const dancing = e.dance && G.ch.anim === 'dance';
    const hop = dancing || (G.ch.anim === 'bounce' && e.hold) ? Math.abs(Math.sin(G.time * 7)) * T * 0.2 : 0;
    AV.drawAvatar(g, { ...b.av, age: FAM.BABY_STAGES[st].age }, x, y - hop, T * 2.15, {
      pose: moving || dancing ? 'walk' : 'stand',
      dir: dancing ? ['front', 'right', 'back', 'left'][Math.floor(G.time * 2.2 + 1) % 4] : moving ? e.dir : 'front',
      step: dancing ? G.time * 9 : e.step,
      mood: b.crying ? 'sad' : 'happy',
      blink: G.time % 3.1 < 0.12,
      arms: dancing ? 'cheer' : undefined,
      armT: G.time,
    });
  }
  // bocadillo con lo que necesita
  const low = babyLow();
  const ah = st >= 2 && !b.asleep ? AV.ageHeight(FAM.BABY_STAGES[st].age) * 2.1 : 0.9;
  const by = y - T * (ah + 0.25);
  let txt = null;
  if (b.asleep) txt = '💤';
  else if (low.v < 35) txt = low.n.emoji;
  if (txt) {
    g.font = `${T * 0.4}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(x + T * 0.25, by - Math.sin(G.time * 3) * T * 0.04, T * 0.27, 0, Math.PI * 2); g.fill();
    g.fillText(txt, x + T * 0.25, by - Math.sin(G.time * 3) * T * 0.04 + 1);
  }
}

// dentro de la cuna (lo dibuja la cuna)
function drawBabyInCrib(g, x, y, T) {
  const b = S.baby;
  const st = babySt();
  if (st >= 2) {
    // los mayores asoman tapados con la manta
    FAM.drawBabyLying(g, { ...b, asleep: b.asleep }, x, y, T * 1.15, G.time);
  } else FAM.drawBabyLying(g, b, x, y, T, G.time);
  g.fillStyle = '#000';
  if (b.asleep && Math.floor(G.time * 1.2) % 2 === 0) {
    g.font = `${T * 0.3}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillText('💤', x + T * 0.32, y - T * 0.45);
  } else if (!b.asleep && babyLow().v < 35) {
    g.font = `${T * 0.32}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillText(babyLow().n.emoji, x + T * 0.32, y - T * 0.45);
  }
}

// Si piensa solo, también cuida al hermanito.
function babyThink() {
  const b = S.baby;
  const low = babyLow();
  if (low.v >= 30) return false;
  if (b.asleep && low.id !== 'sleep') return false;
  if (low.id === 'sleep' && b.asleep) return false;
  startAction({ food: 'babyfeed', sleep: 'babysleep', clean: 'babyclean', love: 'babylove' }[low.id]);
  return true;
}

// Al tocarle de mayor, se pone a jugar contigo un momento
function holdBaby(on) { if (G.babyE) G.babyE.hold = on; }

// ---------- visitas (pueden venir varios amigos a la vez) ----------
const partyOn = () => !!(G?.party && S.t < G.party.until);

function arriveGuest(id, party) {
  const f = friendById(id);
  if (!f || G.guests.some((x) => x.f.id === id)) return;
  const [ex, ey] = exitOf(G.house);
  G.guests.push({ f, x: ex, y: ey, path: [], wait: 0.5 + G.guests.length * 0.4, until: party && G.party ? G.party.until : S.t + 120, leaving: false, talkT: 2 + Math.random() * 2, bubble: null, dir: 'back' });
  toast(`🔔 ¡Ding dong! Ha llegado ${f.name}`);
  sayLine(`¡Hola, ${f.name}!`);
  friendUp(id, 5);
  goal('visit');
  ev('visit');
}

function leaveGuest(gu) {
  if (!gu || gu.leaving) return;
  gu.leaving = true;
  gu.bubble = { text: '👋', until: G.time + 2 };
  gu.path = routeFrom([Math.round(gu.x), Math.round(gu.y)], [exitOf(G.house)]) || [];
}

function updateGuest(dt, dmin) {
  for (const gu of [...G.guests]) updateOneGuest(gu, dt, dmin);
  if (G.party && S.t >= G.party.until) {
    G.party = null;
    note('🎉 ¡Qué fiesta más chula! Tus amigos se van a casa');
    goal('party');
  }
}

function updateOneGuest(gu, dt, dmin) {
  if (gu.hidden) return;
  if (!gu.leaving && (S.t > gu.until || G.sleeper)) leaveGuest(gu);
  if (!gu.leaving) {
    S.needs.social = clamp(S.needs.social + (20 / 60) * dmin);
    S.needs.fun = clamp(S.needs.fun + ((partyOn() ? 12 : 6) / 60) * dmin);
    friendUp(gu.f.id, (6 / 60) * dmin);
  }
  if (gu.path.length) { stepTo(gu, dt, 2.4); return; }
  if (gu.leaving) {
    G.guests.splice(G.guests.indexOf(gu), 1);
    toast(`👋 ${gu.f.name} se ha ido a su casa`);
    return;
  }
  gu.talkT -= dt;
  if (gu.talkT <= 0) {
    gu.talkT = 2.5 + Math.random() * 3;
    gu.bubble = { text: pick(partyOn() ? ['🎉', '🎵', '😄', '🥳', '💃', '🕺'] : ['💬', '😄', '😂', '👍', '❤️', '🎵']), until: G.time + 1.5 };
    const fm = { '😂': 'laugh', '❤️': 'love', '🥳': 'star', '😄': Math.random() < 0.5 ? 'wink' : 'happy' }[gu.bubble.text];
    if (fm) gu.face = { mood: fm, until: G.time + 1.5 };
    const base = gu.f.g === 'chica' ? 600 : 430;
    for (let i = 0; i < 3; i++) tone(base + Math.random() * 200, 0.06, 'triangle', i * 0.08, 0.035);
  }
  gu.wait -= dt;
  if (gu.wait > 0) return;
  gu.wait = 1.2 + Math.random();
  const ch = G.ch;
  if (Math.hypot(gu.x - ch.x, gu.y - ch.y) > 1.6 + G.guests.indexOf(gu) * 0.6) {
    const t = tilesAround(Math.round(ch.x), Math.round(ch.y), 1 + Math.min(1, G.guests.indexOf(gu)));
    if (t.length) gu.path = routeFrom([Math.round(gu.x), Math.round(gu.y)], [pick(t)]) || [];
  }
}

function guestAt(wx, wy) {
  return G.guests.find((gu) => !gu.hidden && Math.abs(wx - (gu.x + 0.5)) < 0.55 && wy < gu.y + 0.85 && wy > gu.y - 1.2);
}

function openGuestMenu(gu, px, py) {
  const f = gu.f;
  G.talkTo = gu;
  openMenu(`${f.name} · ${hearts(S.friends[f.id] || 0)}`, [
    menuItem('chat'),
    { emoji: '💃', label: 'Bailar juntos', onClick: () => startAction('dance') },
    ...(!G.search ? [{ emoji: '🙈', label: 'Jugar al escondite', onClick: () => startSeek('friend', gu) }] : []),
    { emoji: snowy() ? '⛄' : '💦', label: snowy() ? 'Bolas de nieve' : 'Globos de agua', onClick: () => startSnow(gu) },
    { emoji: '👋', label: 'Despedirse', onClick: () => { closeMenu(); leaveGuest(gu); } },
  ], px, py);
}

function startParty(free) {
  if (partyOn() || S.pending.some((p) => p.party)) { toast('🎉 ¡Ya hay una fiesta!'); return false; }
  const h = hour();
  if (h >= 20 || h < 9) { toast('🌙 Es muy tarde para una fiesta. ¡Mañana!'); return false; }
  if (!free && !spend(30)) return false;
  const friends = [...FRIENDS].sort((a, b) => (S.friends[b.id] || 0) - (S.friends[a.id] || 0) + (Math.random() - 0.5) * 30).slice(0, 3);
  G.party = { until: S.t + 170 };
  friends.forEach((f, k) => S.pending.push({ kind: 'guest', id: f.id, at: S.t + 15 + k * 6, party: true }));
  toast(`🎉 ¡Fiesta! Vienen ${friends.map((f) => f.name).join(', ')}`);
  sayLine('¡Vamos a bailar!');
  return true;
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
      ev('buy');
      sfx.good();
      save();
      refreshShop();
      const r = await dialog({
        text: `¡Has comprado ${TYPES[e.type].name}! ¿Lo colocas ya en casa?`,
        buttons: [{ label: '🛍️ Seguir comprando', value: false }, { label: '🏡 Colocarlo', value: true }],
      });
      if (r) { stopPlace(); show('life'); G.last = performance.now(); resize(); enterDecor(); placeFromStorage(S.storage.length - 1); }
    },
    buyClothes: async (c) => {
      if (!spend(c.price)) { note('🪙 No tienes bastantes monedas. ¡Ve a trabajar! 💼'); refreshShop(); return; }
      S.wardrobe.push(`${c.kind}:${c.id}`);
      ev('buy');
      sfx.good();
      save();
      refreshShop();
      const r = await dialog({ text: `¡Has comprado ${c.name}! ¿Te lo pones ya?`, buttons: [{ label: '🛍️ Luego', value: false }, { label: '👗 ¡Sí!', value: true }] });
      if (r) wearNow(c);
    },
    wear: (c) => wearNow(c),
    buyFood: (f) => {
      if (!spend(f.price)) { note('🪙 No tienes bastantes monedas. ¡Ve a trabajar! 💼'); refreshShop(); return; }
      if (f.id === 'food') S.food = Math.min(30, S.food + 6);
      else if (f.id === 'petfood') S.pantry.petfood = (S.pantry.petfood || 0) + 5;
      else S.pantry[f.id] = (S.pantry[f.id] || 0) + 1;
      ev('buy');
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
      // vuelve a comprobar (por si se tocó dos veces)
      if (!r || S.houses[h.id] || S.money < h.price) return;
      S.money -= h.price;
      S.houses[h.id] = { items: h.items.map((it) => ({ ...it, uid: S.nextUid++ })) };
      moveHouse(h, true);
    },
    moveTo: (h) => moveHouse(h, false),
  };
}

function wearNow(c) {
  S.av = wearing(S.av, c);
  if (c.kind === 'top') goal('costume');
  save();
  note(`👗 ¡Te queda genial!`);
  refreshShop();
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
  G.guests = [];
  G.party = null;
  initPet();
  stopPlace();
  const bien = S.av.gender === 'chica' ? 'Bienvenida' : 'Bienvenido';
  toast(isNew ? `🎉 ¡${bien} a tu ${h.id === 'castle' ? 'nuevo castillo de princesa' : `${h.name.toLowerCase()} nueva`}!` : `🚚 Te has mudado a ${h.name}`);
  if (XM.on && S.xmas && !G.items.some((i) => i.type === 'xmastree') && !S.storage.some((i) => i.type === 'xmastree')) autoPlace('xmastree');
  if (isNew && h.id !== 'studio') goal('newhouse');
  if (h.id === 'mansion') goal('mansion');
  if (h.id === 'treehouse') goal('treehouse');
  if (h.id === 'castle') goal('castle');
  sayLine(isNew ? '¡Mi casa nueva!' : '¡Qué bien!');
}

// ---------- decorar ----------
function enterDecor() {
  closeMenu();
  cancelAll();
  if (G.search) endSearch(false);
  G.was3D = !!G.v3;
  if (G.v3) set3D(false, true);
  G.decor = { sel: null, drag: null };
  update3DBtn();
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
  if (G.was3D) { G.was3D = false; set3D(true, true); }
  update3DBtn();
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
  if (!r || !G || !G.items.includes(it)) return;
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
    b.onclick = () => { if (G.sleeper && n.id !== 'energy') cancelAll(); tutEvent('need'); fixNeed(n.id, true); };
    n.el = b;
    n.fill = b.querySelector('.need-fill');
    return b;
  }));
  if (S.pets?.length) {
    const many = S.pets.length > 1;
    const b = el('button', { className: 'need pet-need' },
      el('span', { className: 'need-emoji', textContent: many ? '🐾' : PETS[S.pet.kind].emoji }),
      el('span', { className: 'need-name', textContent: many ? 'Mascotas' : S.pet.name }),
      el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' })));
    b.onclick = () => {
      if (G.sleeper) cancelAll();
      focusPet(neediestPet());
      startAction(S.pet.food < S.pet.love && S.pantry.petfood > 0 ? 'petfeed' : 'petplay');
    };
    G.petBtn = b;
    G.petBtnN = S.pets.length;
    $('#life-needs').append(b);
  } else G.petBtn = null;
  if (S.baby) {
    const b = el('button', { className: 'need pet-need baby-need' },
      el('span', { className: 'need-emoji', textContent: '👶' }),
      el('span', { className: 'need-name', textContent: S.baby.name }),
      el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' })));
    b.onclick = () => { if (G.sleeper) cancelAll(); babyNeedAction(); };
    G.babyBtn = b;
    $('#life-needs').append(b);
  } else G.babyBtn = null;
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
  if ((S.pets?.length && (!G.petBtn || G.petBtnN !== S.pets.length)) || (S.baby && !G.babyBtn)) { buildPanel(); initPet(); }
  if (G.babyBtn) {
    const v = babyLow().v;
    const f = G.babyBtn.querySelector('.need-fill');
    f.style.width = `${v}%`;
    f.style.background = v > 60 ? '#66bb6a' : v > 30 ? '#ffca28' : '#ef5350';
    G.babyBtn.classList.toggle('low', v < 25);
  }
  if (G.petBtn) {
    const np = neediestPet();
    const v = np ? Math.min(np.sp.food, np.sp.love) : 100;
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

// ---------- cámara de fotos ----------
const albumKey = () => `lifeAlbum|${profile().id}`;
async function takePhoto() {
  if (!G) return;
  const src = G.canvas;
  const k = Math.min(1, 640 / src.width);
  const c = document.createElement('canvas');
  c.width = Math.round(src.width * k);
  c.height = Math.round(src.height * k);
  const g = c.getContext('2d');
  if (G.v3) { try { g.drawImage(L3.snap3D(G.v3), 0, 0, c.width, c.height); } catch (_) { /* nada */ } }
  g.drawImage(src, 0, 0, c.width, c.height);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  const fs = Math.round(c.width * 0.045);
  g.font = `800 ${fs}px system-ui, sans-serif`;
  const label = `📸 ${S.av.name} · Día ${day()}`;
  const tw = g.measureText(label).width;
  g.fillRect(c.width - tw - fs * 1.4, c.height - fs * 2, tw + fs, fs * 1.5);
  g.fillStyle = '#2b2340';
  g.textBaseline = 'middle';
  g.fillText(label, c.width - tw - fs * 0.9, c.height - fs * 1.25);
  const data = c.toDataURL('image/jpeg', 0.8);
  const flash = $('#life-flash');
  flash.hidden = false;
  flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
  setTimeout(() => { flash.hidden = true; }, 600);
  tone(1800, 0.04, 'square', 0, 0.05); tone(900, 0.08, 'square', 0.05, 0.05);
  const album = (await db.get('kv', albumKey())) || [];
  album.unshift({ data, day: day(), at: Date.now() });
  await db.put('kv', album.slice(0, 24), albumKey());
  toast('📸 ¡Foto guardada en el álbum del Diario!');
  goal('photo');
  ev('photo');
}

async function loadAlbum() { return (await db.get('kv', albumKey())) || []; }
async function deletePhoto(at) {
  const album = (await db.get('kv', albumKey())) || [];
  await db.put('kv', album.filter((p) => p.at !== at), albumKey());
}

// ---------- misiones del día ----------
const MISSIONS = [
  { id: 'cook', emoji: '🍝', text: 'Cocina un plato', ev: 'cook', n: 1, need: 'stove' },
  { id: 'wash', emoji: '🚿', text: 'Dúchate o báñate', ev: 'wash', n: 1 },
  { id: 'water', emoji: '💧', text: 'Riega las plantas', ev: 'water', n: 1, need: 'plant' },
  { id: 'work', emoji: '💼', text: 'Ve a trabajar', ev: 'work', n: 1 },
  { id: 'call', emoji: '📱', text: 'Llama a un amigo', ev: 'call', n: 1 },
  { id: 'park', emoji: '🌳', text: 'Ve al parque', ev: 'park', n: 1 },
  { id: 'hideseek', emoji: '🙈', text: 'Juega al escondite en casa', ev: 'hideseek', n: 1 },
  { id: 'treasure', emoji: '🔎', text: 'Encuentra 3 tesoros escondidos', ev: 'treasure', n: 3 },
  { id: 'trick', emoji: '🎪', text: 'Enseña trucos a tu mascota', ev: 'trick', n: 1, pet: true },
  { id: 'story', emoji: '📖', text: 'Escucha un cuento en la cama', ev: 'story', n: 1, need: 'bed' },
  { id: 'snow', emoji: '⛄', text: 'Juega a la guerra de bolas', ev: 'snow', n: 1 },
  { id: 'read', emoji: '📖', text: 'Lee un libro', ev: 'read', n: 1, need: 'shelf' },
  { id: 'dance', emoji: '💃', text: 'Baila 2 veces', ev: 'dance', n: 2 },
  { id: 'pet', emoji: '🐾', text: 'Juega con tu mascota', ev: 'pet', n: 1, pet: true },
  { id: 'dress', emoji: '👗', text: 'Cámbiate de ropa en el armario', ev: 'dress', n: 1, need: 'wardrobe' },
  { id: 'earn', emoji: '🪙', text: 'Gana 50 monedas', ev: 'earn', n: 50 },
  { id: 'tv', emoji: '📺', text: 'Ve la tele', ev: 'tv', n: 1, need: 'tv' },
  { id: 'buy', emoji: '🛍️', text: 'Compra algo en la tienda', ev: 'buy', n: 1 },
  { id: 'visit', emoji: '🏠', text: 'Invita a un amigo a casa', ev: 'visit', n: 1 },
  { id: 'icecream', emoji: '🍦', text: 'Tómate un helado', ev: 'icecream', n: 1 },
  { id: 'star', emoji: '⭐', text: 'Saca 3 estrellas en un minijuego', ev: 'star3', n: 1 },
  { id: 'photo', emoji: '📸', text: 'Haz una foto con la cámara', ev: 'photo', n: 1 },
  { id: 'baby', emoji: '👶', text: 'Cuida 3 veces al peque de la casa', ev: 'baby', n: 3, baby: true },
  { id: 'class', emoji: '🏫', text: 'Ve a una clase en el colegio', ev: 'class', n: 1 },
  { id: 'beach', emoji: '🏖️', text: 'Ve a la playa', ev: 'beach', n: 1 },
  { id: 'harvest', emoji: '🧺', text: 'Recoge verduras de tu huerto', ev: 'harvest', n: 1 },
  { id: 'recipe', emoji: '📖', text: 'Cocina una receta del huerto', ev: 'recipe', n: 1, need: 'stove' },
  { id: 'cinema', emoji: '🎬', text: 'Ve al cine', ev: 'cinema', n: 1 },
  { id: 'ball', emoji: '💃', text: 'Baila en el Reino mágico', ev: 'ball', n: 1 },
  { id: 'ride', emoji: '🦄', text: 'Vuela en unicornio o dragón', ev: 'ride', n: 1 },
  { id: 'cake', emoji: '🎂', text: 'Decora una tarta en el Taller de tartas', ev: 'cake', n: 1 },
  { id: 'makeover', emoji: '💇', text: 'Cámbiate el look en el Salón de belleza', ev: 'makeover', n: 1 },
  { id: 'runway', emoji: '👠', text: 'Desfila en la pasarela', ev: 'runway', n: 1 },
  { id: 'animal', emoji: '🐾', text: 'Saluda a 3 animales en el barrio', ev: 'animal', n: 3 },
];
const MISSION_REWARD = 25;
const CHEST_REWARD = 60;

function rollDay() {
  const d = day();
  if (S.today && S.today.day === d) return;
  let seed = (d * 7919 + [...S.av.name].reduce((a, c) => a + c.charCodeAt(0), 0) * 104729) % 233280;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pool = MISSIONS.filter((m) => (!m.pet || S.pet) && (!m.baby || S.baby) && (!m.need || has(m.need)));
  const picked = [];
  while (picked.length < 3 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const w = rnd();
  const sid = WORLD.seasonOf(d, xmasInfo().on).id;
  S.today = {
    day: d,
    missions: picked.map((m) => ({ id: m.id, p: 0, done: false })),
    chest: false,
    events: 0,
    lastHour: Math.floor(S.t / 60),
    weather: xmasInfo().on ? (w < 0.1 ? 'rain' : w < 0.55 ? 'snow' : 'sun')
      : sid === 'invierno' ? (w < 0.12 ? 'rain' : w < 0.5 ? 'snow' : 'sun')
        : sid === 'otono' ? (w < 0.32 ? 'rain' : 'sun')
          : sid === 'primavera' ? (w < 0.22 ? 'rain' : 'sun')
            : (w < 0.08 ? 'rain' : 'sun'),
    fireworks: rnd() < 0.33,
    bday: d % 7 === 0,
    bdayDone: false,
    fwSaid: false,
  };
  updateMissionChip();
}

// ---------- nivel: cada cosa que haces da estrellas ⭐ ----------
const LVL_MAX = 40;
const lvlNeed = (l) => 10 + l * 4;
// regalos de ropa especial al subir de nivel (van al armario)
const LVL_GIFTS = {
  2: { chico: ['acc', 'sombrero'], chica: ['acc', 'tiara'] },
  4: { chico: ['top', 'superheroe'], chica: ['top', 'hada'] },
  6: { chico: ['acc', 'panuelo'], chica: ['bottom', 'tutu'] },
  8: { chico: ['top', 'astronauta'], chica: ['top', 'princesa'] },
  10: { chico: ['top', 'pirata'], chica: ['acc', 'corona'] },
  12: { chico: ['top', 'dino'], chica: ['acc', 'orejas'] },
  15: { chico: ['acc', 'corona'], chica: ['top', 'superheroe'] },
  18: { chico: ['top', 'karate'], chica: ['top', 'dino'] },
};
function lvlGift(l) {
  const gft = LVL_GIFTS[l]?.[S.av.gender === 'chico' ? 'chico' : 'chica'];
  if (!gft) return null;
  const list = gft[0] === 'top' ? AV.SPECIAL_TOPS : gft[0] === 'bottom' ? AV.SPECIAL_BOTTOMS : AV.SPECIAL_ACCS;
  return { key: `${gft[0]}:${gft[1]}`, name: list.find(([id]) => id === gft[1])?.[1] || gft[1] };
}
function addXP(n) {
  if (!S || !n) return;
  if (!S.lvl) { S.lvl = 1; S.xp = 0; }
  S.xp += n;
  if (G) addFloat(`+${n} ⭐`);
  while (S.lvl < LVL_MAX && S.xp >= lvlNeed(S.lvl)) {
    S.xp -= lvlNeed(S.lvl);
    S.lvl++;
    levelUp(S.lvl);
  }
  if (S.lvl >= LVL_MAX) S.xp = Math.min(S.xp, lvlNeed(S.lvl));
  updateLvl(true);
}
function levelUp(l) {
  const coins = 10 + l * 5;
  S.money += coins;
  const gift = lvlGift(l);
  let extra = '';
  if (gift && !S.wardrobe.includes(gift.key)) { S.wardrobe.push(gift.key); extra = `\n🎁 Regalo para tu armario: ${gift.name}`; }
  setTimeout(() => {
    if (!G) return;
    note(`⭐ ¡Has subido al nivel ${l}! +${coins} 🪙${extra}`);
    sfx.win();
    burstConfetti();
    G.cheerT = 2;
    say(`¡Nivel ${l}!`);
    if (l % 3 === 0) setTimeout(() => sticker(), 1600);
  }, 700);
  save();
}
function updateLvl(pop) {
  const b = $('#life-lvl');
  if (!b || !S) return;
  const l = S.lvl || 1;
  b.querySelector('.lvl-n').textContent = l;
  b.style.setProperty('--p', `${Math.min(100, Math.round((100 * (S.xp || 0)) / lvlNeed(l)))}%`);
  if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
}
function showLvl() {
  const l = S.lvl || 1;
  const left = lvlNeed(l) - (S.xp || 0);
  let next = '';
  for (let k = l + 1; k <= LVL_MAX; k++) { const gft = lvlGift(k); if (gft && !S.wardrobe.includes(gft.key)) { next = `\n🎁 En el nivel ${k} te regalan: ${gft.name}`; break; } }
  tone(990, 0.08, 'triangle');
  note(l >= LVL_MAX ? `⭐ ¡Nivel ${l}! ¡Eres una estrella!` : `⭐ Nivel ${l} · te faltan ${left} estrellas para el nivel ${l + 1}.\nHaz cosas en casa, juega y trabaja para ganar más.${next}`);
}

// al ducharse o bañarse se quita el maquillaje y el pintacaras
function washFace() {
  if (!S.av.makeup) return;
  delete S.av.makeup;
  toast('🫧 Se ha quitado el maquillaje');
}

function ev(name, n = 1) {
  if (S && STORY.storyEv(S, name, n)) setTimeout(storyCheck, 300);
  if (!S?.today) return;
  for (const m of S.today.missions) {
    if (m.done) continue;
    const def = MISSIONS.find((x) => x.id === m.id);
    if (!def || def.ev !== name) continue;
    m.p += n;
    if (m.p >= def.n) {
      m.done = true;
      S.money += MISSION_REWARD;
      addXP(4);
      note(`🎯 ¡Misión cumplida! ${def.emoji} ${def.text} · +${MISSION_REWARD} 🪙`);
      sfx.win();
      if (G) G.cheerT = 1.8;
    }
  }
  if (!S.today.chest && S.today.missions.length && S.today.missions.every((m) => m.done)) {
    S.today.chest = true;
    S.money += CHEST_REWARD;
    setTimeout(() => {
      note(`🎁 ¡Has hecho todas las misiones de hoy! Cofre sorpresa: +${CHEST_REWARD} 🪙 y una pegatina`);
      sfx.win();
      burstConfetti();
      setTimeout(() => sticker(), 1200);
    }, 2200);
    goal('missions');
  }
  updateMissionChip();
}

function updateMissionChip() {
  const b = $('#life-missions');
  if (!b || !S?.today) return;
  const done = S.today.missions.filter((m) => m.done).length;
  const wx = { rain: '🌧️', snow: '❄️', sun: '☀️' }[weatherNow()];
  b.textContent = `🎯 ${done}/${S.today.missions.length}  ${S.today.bday ? '🎂' : wx}`;
  b.classList.toggle('all', done === S.today.missions.length);
}

function openMissions() {
  const t = S.today;
  const wx = { rain: '🌧️ Hoy llueve', snow: '❄️ Hoy nieva', sun: '☀️ Hoy hace sol' }[weatherNow()];
  const items = t.missions.map((m) => {
    const def = MISSIONS.find((x) => x.id === m.id);
    const prog = def.n > 1 && !m.done ? ` (${Math.min(m.p, def.n)}/${def.n})` : '';
    return { emoji: m.done ? '✅' : def.emoji, label: `${def.text}${prog}`, onClick: () => { closeMenu(); say(def.text); } };
  });
  items.push({ emoji: '🎁', label: t.chest ? '¡Cofre conseguido!' : `Haz las 3 y ganas un cofre (+${CHEST_REWARD} 🪙)`, onClick: () => closeMenu() });
  openMenu(`🎯 Misiones de hoy · ${t.bday ? '🎂 ¡Cumpleaños!' : wx}`, items, 70, 50);
  say('Misiones de hoy. ' + t.missions.map((m) => MISSIONS.find((x) => x.id === m.id).text).join('. '));
}

// ---------- pegatinas ----------
function sticker(group) {
  if (!S) return;
  const st = pickSticker(S, group);
  const isNew = addSticker(S, st);
  stickerPopup(st, isNew);
  const n = stickerCount(S);
  if (n >= 10) setTimeout(() => goal('stickers10'), 3200);
  if (n >= 25) setTimeout(() => goal('stickers25'), 3400);
  if (n >= STICKERS.length) setTimeout(() => goal('stickersall'), 3600);
  save();
  return st;
}

// ---------- Navidad ----------
let XM = xmasInfo();
function xmasSetup() {
  XM = xmasInfo();
  if (!XM.on || !S) { updateXmasBtn(); return; }
  if (!S.xmas || S.xmas.year !== XM.year) S.xmas = { year: XM.year, opened: [], stk: {}, santa: false, reyes: false, tree: false };
  if (!S.xmas.tree) {
    S.xmas.tree = true;
    const placed = autoPlace('xmastree');
    setTimeout(() => {
      if (!G) return;
      note(placed ? '🎄 ¡Ha llegado la Navidad! Hay un árbol de Navidad en tu casa' : '🎄 ¡Ha llegado la Navidad! Tienes un árbol en el almacén (🛠️ Decorar)');
      jingle();
    }, 1500);
  }
  updateXmasBtn();
}
const giftsFrom = () => (!XM.on || !S?.xmas ? null : XM.reyes && !S.xmas.reyes ? 'reyes' : XM.santa && !S.xmas.santa ? 'santa' : null);
const doorsLeft = () => (XM.on && S?.xmas ? Array.from({ length: XM.today }, (_, i) => i + 1).filter((d) => !S.xmas.opened.includes(d)).length : 0);

// Pone un mueble en un hueco libre de la casa (o en el almacén si no cabe).
function autoPlace(type) {
  const house = houseById(S.home);
  const items = S.houses[S.home].items;
  const it = { type, uid: S.nextUid++, x: 0, y: 0 };
  for (let y = 1; y < house.map.length - 1; y++) {
    for (let x = 1; x < house.map[0].length - 1; x++) {
      if (!canPlace(house, items, it, x, y)) {
        it.x = x; it.y = y; items.push(it);
        if (G && G.items === items) rebuildWalk();
        return true;
      }
    }
  }
  S.storage.push({ type });
  return false;
}

// ---------- 📜 mi historia: capítulos con metas y premios ----------
function updateStoryChip() {
  const b = $('#life-story-btn');
  if (!b || !S) return;
  b.textContent = STORY.storyChip(S);
  b.classList.toggle('glow', STORY.chapterReady(S));
}
function storyCheck() {
  if (!S || !G) return;
  const st = STORY.storyInit(S);
  updateStoryChip();
  // la primera vez se avisa de que hay historia
  if (!st.introSaid && S.tutorial && !G.tut && G.time > 6) {
    st.introSaid = true;
    note(`📜 ¡Nuevo! Tu historia tiene ${STORY.CHAPTERS.length} capítulos con metas y grandes premios. Toca 📜 arriba a la derecha`);
  }
  if (STORY.chapterReady(S) && !st.notified) {
    st.notified = true;
    [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.1, 0.06));
    note(`📜 ¡Capítulo ${st.ch + 1} completado! Toca 📜 para recoger tu premio 🎁`);
    say('¡Capítulo completado! Recoge tu premio');
    save();
  }
}
function showStory() {
  closeMenu();
  tone(880, 0.08, 'triangle');
  STORY.openStory({ S, claim: claimChapter, onClose: () => { if (G) G.last = performance.now(); updateStoryChip(); } });
}
async function claimChapter() {
  const st = STORY.storyInit(S);
  const c = STORY.CHAPTERS[st.ch];
  if (!c || !STORY.chapterReady(S)) return;
  const r = c.reward;
  S.money += r.money || 0;
  const extra = [];
  if (r.item) { const placed = autoPlace(r.item); extra.push(placed ? 'ya está en tu casa' : 'está en el almacén (🛠️ Decorar)'); }
  if (r.cloth) { const key = S.av.gender === 'chico' ? r.cloth.boy : r.cloth.girl; if (!S.wardrobe.includes(key)) S.wardrobe.push(key); extra.push('la ropa está en tu armario'); }
  if (r.petfood) S.pantry.petfood = (S.pantry.petfood || 0) + r.petfood;
  st.ch++;
  st.prog = {};
  st.notified = false;
  addXP(10);
  burstConfetti();
  jingle();
  if (G) G.cheerT = 2.4;
  const last = st.ch >= STORY.CHAPTERS.length;
  if (last) { S.today.fireworks = true; G.fwT = 0; }
  say(last ? '¡Has terminado toda la historia! ¡Eres la estrella del barrio!' : `¡Capítulo ${st.ch} completado!`);
  save();
  updateStoryChip();
  const next = STORY.CHAPTERS[st.ch];
  await dialog({
    text: `🎉 ¡Capítulo ${st.ch} completado: ${c.name}${c.name.endsWith('!') ? '' : '!'}\n\n🎁 ${r.text}${extra.length ? ` (${extra.join('; ')})` : ''}${last ? '\n\n👑 ¡Has terminado toda la historia! ¡Eres la estrella del barrio! Esta noche hay fuegos artificiales.' : `\n\nSiguiente: ${next.emoji} ${next.name}`}`,
    buttons: [{ label: '🥳 ¡Genial!', value: true }],
  });
  if (r.sticker) sticker(r.sticker);
  if (last) goal('story');
}

// Libro de recetas del huerto: las que se pueden hacer salen primero.
function openRecipes() {
  PL.vegInit(S);
  const list = [...PL.VEG_RECIPES].sort((a, b) => PL.canCook(b, S) - PL.canCook(a, S));
  openMenu(`📖 Recetas del huerto · 🧺 ${PL.storeText(S)}`, list.map((r) => ({
    emoji: r.emoji,
    label: `${r.name}: ${PL.needText(r)}${PL.canCook(r, S) ? ' ✅' : ''}`,
    onClick: () => {
      if (!PL.canCook(r, S)) { closeMenu(); toast(`🧺 Te faltan verduras: ${PL.needText(r)}. ¡Cultívalas en 🌱 Mi huerto del barrio!`); return; }
      G.recipe = r.id;
      wakeAnd('vegcook');
    },
  })), G.vw / 2, G.vh / 2);
}

// Pone un mueble regalado cerca de otro (la cuna, junto a la cama) y donde no lo tape nada.
function autoPlaceNear(type, group) {
  const house = houseById(S.home);
  const items = S.houses[S.home].items;
  const it = { type, uid: S.nextUid++, x: 0, y: 0 };
  const near = items.filter((i) => GROUPS[group]?.includes(i.type));
  const t = TYPES[type];
  const busy = new Set();
  for (const i of items) { const ti = TYPES[i.type]; if (ti.flat) continue; for (let yy = i.y; yy < i.y + ti.h; yy++) for (let xx = i.x; xx < i.x + ti.w; xx++) busy.add(`${xx},${yy}`); }
  let best = null;
  for (let y = 1; y < house.map.length - 1; y++) {
    for (let x = 1; x < house.map[0].length - 1; x++) {
      if (canPlace(house, items, it, x, y)) continue;
      const c = house.map[y][x];
      if (c === 'g' || c === 'p') continue; // dentro de casa, no en el jardín
      let sc = near.length ? Math.min(...near.map((n) => Math.hypot(n.x - x, n.y - y))) : y;
      for (let k = 1; k <= 2; k++) for (let xx = x; xx < x + t.w; xx++) if (busy.has(`${xx},${y + t.h - 1 + k}`)) sc += 4 / k; // algo delante lo taparía
      if (!best || sc < best.sc) best = { x, y, sc };
    }
  }
  if (!best) return autoPlace(type);
  it.x = best.x; it.y = best.y; items.push(it);
  if (G && G.items === items) rebuildWalk();
  return true;
}

function updateXmasBtn() {
  updateGiftBtn();
  const b = $('#life-xmas');
  if (!b) return;
  b.hidden = !XM.on;
  if (!XM.on) return;
  const n = doorsLeft() + (giftsFrom() ? 1 : 0);
  b.textContent = n ? `🎄 ${n}` : '🎄';
  b.classList.toggle('glow', n > 0);
}

function openXmasCal() {
  closeMenu();
  if (giftsFrom()) { openXmasGifts(); return; }
  const b = $('#life-xmas').getBoundingClientRect();
  const st = $('#life-stage').getBoundingClientRect();
  const letter = S.xmas?.letter;
  openMenu('🎄 Navidad', [
    { emoji: '📅', label: 'Calendario de Adviento', onClick: () => { closeMenu(); openAdventNow(); } },
    { emoji: '✉️', label: letter ? 'Ver mi carta' : XM.reyes ? 'Carta (ya ha pasado)' : 'Carta a Papá Noel y los Reyes', onClick: () => { closeMenu(); if (!letter && XM.reyes) { toast('👑 Los Reyes ya han venido. ¡El año que viene!'); return; } openLetterNow(); } },
  ], b.left - st.left + b.width / 2, b.bottom - st.top + 6);
}

function openLetterNow() {
  if (!S.xmas || S.xmas.year !== XM.year) xmasSetup();
  openLetter({
    S,
    send: (list) => {
      S.xmas.letter = list;
      jingle();
      tone(1046, 0.1, 'triangle', 0.1); tone(1568, 0.16, 'triangle', 0.22);
      note('📮 ¡Carta enviada! Papá Noel y los Reyes Magos ya la tienen ✨');
      say('¡Carta enviada!');
      if (G) { G.cheerT = 1.6; magicBurst(24); }
      goal('xmasletter');
      save();
    },
    close: () => { if (G) G.last = performance.now(); },
  });
}

// Los deseos de la carta llegan con los regalos
function giveWish(id) {
  const w = WISHES.find((x) => x.id === id);
  if (!w) return '';
  if (w.kind === 'item') { const ok = autoPlace(w.type); return `${w.emoji} ${w.name[0].toUpperCase()}${w.name.slice(1)} (${ok ? 'ya está en tu casa' : 'está en el almacén'})`; }
  if (w.kind === 'cloth') { if (!S.wardrobe.includes(w.key)) S.wardrobe.push(w.key); return `${w.emoji} ${w.name[0].toUpperCase()}${w.name.slice(1)} (en tu armario)`; }
  if (w.kind === 'money') { S.money += w.n; return `${w.emoji} ${w.name}`; }
  if (w.kind === 'stickers') { for (let i = 0; i < w.n; i++) setTimeout(() => sticker('navidad'), 900 + i * 600); return `${w.emoji} ${w.name}`; }
  return '';
}

function openAdventNow() {
  openAdvent({
    S,
    info: XM,
    open: (d) => openDoor(d),
    close: () => { updateXmasBtn(); if (G) G.last = performance.now(); },
  });
}

function openDoor(d) {
  if (S.xmas.opened.includes(d)) return;
  S.xmas.opened.push(d);
  const g = ADVENT[d - 1];
  let text = '';
  if (g.kind === 'sticker') {
    const st = sticker('navidad');
    S.xmas.stk[d] = st[1];
    return finishDoor();
  }
  if (g.kind === 'money') { S.money += g.n; text = `🪙 ¡${g.n} monedas!`; }
  else if (g.kind === 'cloth') {
    const key = `${g.cat}:${g.id}`;
    if (!S.wardrobe.includes(key)) S.wardrobe.push(key);
    text = `${g.emoji} ¡${g.name}! Está en tu armario`;
  } else if (g.kind === 'item') {
    const placed = autoPlace(g.type);
    text = `${g.emoji} ¡${g.name}! ${placed ? 'Ya está en tu casa' : 'Está en el almacén (🛠️ Decorar)'}`;
  } else if (g.kind === 'treat') {
    S.pantry[g.id] = (S.pantry[g.id] || 0) + g.n;
    text = `${g.emoji} ¡${g.name}! Están en la nevera`;
  }
  note(`📅 Día ${d}: ${text}`);
  say(text.replace(/[^\p{L}\p{N} ¡!,.]/gu, ''));
  sfx.win();
  finishDoor();
}
function finishDoor() {
  goal('advent');
  if (G) G.cheerT = 1.6;
  save();
  updateXmasBtn();
}

function openXmasGifts() {
  const who = giftsFrom();
  if (!who) return;
  closeMenu();
  closeAdvent();
  const gift = who === 'reyes' ? REYES : SANTA;
  S.xmas[who] = true;
  S.money += gift.n;
  const placed = autoPlace(gift.item);
  burstConfetti();
  sfx.win();
  jingle();
  const from = who === 'reyes' ? '👑👑👑 ¡Los Reyes Magos' : '🎅 ¡Papá Noel';
  const wishes = (S.xmas.letter || []).slice(who === 'reyes' ? 1 : 0, who === 'reyes' ? 3 : 1).map(giveWish).filter(Boolean);
  const wtxt = wishes.length ? `✉️ ¡Lo que pediste en tu carta!\n${wishes.join('\n')}\n\n` : '';
  const text = `${from} te han traído regalos!\n\n${wtxt}${gift.emoji} ${gift.name[0].toUpperCase()}${gift.name.slice(1)} (${placed ? 'ya está en tu casa' : 'está en el almacén'})\n🪙 ${gift.n} monedas\n🌟 Y una pegatina`;
  say(who === 'reyes' ? '¡Los Reyes Magos te han traído regalos!' : '¡Papá Noel te ha traído regalos!');
  if (G) G.cheerT = 2;
  dialog({ text: text.replace('te han traído', who === 'reyes' ? 'te han traído' : 'te ha traído'), buttons: [{ label: '🥳 ¡Gracias!', value: true }] }).then(() => { sticker('navidad'); updateXmasBtn(); });
  goal('xmasgifts');
  save();
  updateXmasBtn();
}

// Villancico de dominio público (Jingle Bells, 1857) con campanitas
function jingle() {
  const E = 659.25; const D = 587.33; const C = 523.25; const G5 = 783.99;
  const mel = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G5, 1], [C, 1.5], [D, 0.5], [E, 4]];
  let t = 0;
  for (const [f, d] of mel) { tone(f, d * 0.2, 'sine', t, 0.07); tone(f * 2, 0.08, 'triangle', t, 0.02); t += d * 0.2; }
}

// ---------- sorpresas ----------
const LETTERS = ['Me lo pasé genial contigo.', '¿Vienes mañana al parque?', 'Eres el mejor vecino del barrio.', 'He hecho un dibujo para ti.', '¡Tu casa es preciosa!', 'Mi mascota te manda un abrazo.'];
const GIFTS = [
  { kind: 'item', type: 'flowers', name: 'una maceta de flores' }, { kind: 'item', type: 'cactus', name: 'un cactus' },
  { kind: 'item', type: 'toybox', name: 'una caja de juguetes' }, { kind: 'item', type: 'floorlamp', name: 'una lámpara' },
  { kind: 'item', type: 'rug', color: '#ce93d8', name: 'una alfombra' }, { kind: 'item', type: 'bigplant', name: 'una planta grande' },
  { kind: 'cloth', id: 'orejas', cat: 'acc', name: 'unas orejas de gato' }, { kind: 'cloth', id: 'sombrero', cat: 'acc', name: 'un sombrero' },
  { kind: 'cloth', id: 'tiara', cat: 'acc', name: 'una tiara' }, { kind: 'cloth', id: 'tutu', cat: 'bottom', name: 'un tutú' },
  { kind: 'money', n: 40, name: '40 monedas' },
];

function hourTick() {
  const h = hour();
  const t = S.today;
  if (G.sleeper || G.decor) return;
  if (t.bday && !t.bdayDone && h >= 9 && h < 19) { birthday(); return; }
  if (!S.baby && !S.babyAsked && day() >= 2 && h >= 10 && h < 17 && !G.stork && !G.guests.length && Math.random() < 0.5) { askBaby(); return; }
  if (t.fireworks && h >= 21 && h < 23 && !t.fwSaid) { t.fwSaid = true; note('🎆 ¡Esta noche hay fuegos artificiales! ¡Mira el cielo!'); }
  if (h >= 9 && h < 19 && t.events < 2 && Math.random() < 0.25) { t.events++; surprise(); }
}

function surprise(force) {
  const opts = ['letter', 'package', 'critter'];
  if (!G.guests.length && hour() < 18) opts.push('visit');
  if (S.pet) opts.push('treasure');
  const kind = force || pick(opts);
  if (kind === 'letter') {
    const f = pick(FRIENDS);
    const n = pick([10, 15, 20]);
    S.money += n;
    friendUp(f.id, 3);
    tone(880, 0.12, 'sine'); tone(1180, 0.2, 'sine', 0.12);
    const text = `¡Hola, ${S.av.name}! ${pick(LETTERS)} Te mando ${n} monedas. Un abrazo, ${f.name}.`;
    say(`Carta de ${f.name}. ${text}`);
    dialog({ text: `📬 Carta de ${f.name}:\n«${text}»`, buttons: [{ label: '💌 ¡Gracias!', value: true }] });
  } else if (kind === 'visit') {
    const f = pick(FRIENDS);
    toast(`🔔 ¡Visita sorpresa de ${f.name}!`);
    arriveGuest(f.id);
  } else if (kind === 'package') {
    G.pkg = true;
    tone(660, 0.15, 'sine'); tone(880, 0.25, 'sine', 0.15);
    toast('📦 ¡Ha llegado un paquete misterioso a la puerta! Tócalo');
  } else if (kind === 'critter') {
    G.critter = { emoji: pick(['🦋', '🐞', '🐦', '🦋']), x: 2 + Math.random() * (G.size.cols - 4), y: 2 + Math.random() * (G.size.rows - 4), vx: 0.8, vy: 0.4, until: S.t + 120 };
    toast(`${G.critter.emoji} ¡Algo ha entrado en casa! ¿Lo encuentras? Tócalo`);
  } else if (kind === 'treasure') {
    focusPet(pick(G.pets || []));
    S.money += 15;
    note(`🐾 ¡${S.pet.name} ha encontrado una moneda de oro! +15 🪙`);
    petSound(S.pet.kind);
    if (G.pet) addFloatAt('🪙', G.pet.x + 0.5, G.pet.y - 0.6);
  }
}

function openPackage() {
  G.pkg = false;
  const opts = GIFTS.filter((x) => x.kind !== 'cloth' || !S.wardrobe.includes(`${x.cat}:${x.id}`));
  const gift = pick(opts);
  if (gift.kind === 'item') S.storage.push({ type: gift.type, color: gift.color });
  else if (gift.kind === 'cloth') S.wardrobe.push(`${gift.cat}:${gift.id}`);
  else S.money += gift.n;
  sfx.win();
  burstConfetti();
  const where = gift.kind === 'item' ? ' Está en el almacén (🛠️ Decorar).' : gift.kind === 'cloth' ? ' Está en tu armario.' : '';
  say(`¡Es ${gift.name}!`);
  dialog({ text: `🎁 ¡Dentro del paquete hay ${gift.name}!${where}`, buttons: [{ label: '🥳 ¡Bien!', value: true }] }).then(() => { if (Math.random() < 0.4) sticker(); });
  save();
}

function catchCritter() {
  const c = G.critter;
  G.critter = null;
  S.needs.fun = clamp(S.needs.fun + 15);
  note(`${c.emoji} ¡Lo has encontrado! +15 🎈`);
  tone(1320, 0.1, 'sine'); tone(1760, 0.15, 'sine', 0.1);
  goal('critter');
  if (Math.random() < 0.6) setTimeout(() => sticker('animales'), 900);
}

function birthday() {
  const t = S.today;
  t.bdayDone = true;
  S.pantry.cake = (S.pantry.cake || 0) + 1;
  S.money += 50;
  const before = AV.ageStage(S.av.age).id;
  if ((S.av.age ?? AV.DEFAULT_AGE) < AV.MAX_AGE) S.av.age = (S.av.age ?? AV.DEFAULT_AGE) + 1;
  const grew = AV.ageStage(S.av.age).id !== before;
  if (S.baby) S.baby.pts += 10; // el hermanito también crece un poco
  note(`🎂 ¡Feliz cumpleaños, ${S.av.name}! Ya tienes ${S.av.age} años. Regalo: +50 🪙 y una tarta. ¡Hoy hay fiesta!`);
  say(`¡Feliz cumpleaños, ${S.av.name}! ¡Ya tienes ${S.av.age} años!`);
  sfx.win();
  burstConfetti();
  if (G) G.growT = G.time;
  goal('bday');
  if (grew) setTimeout(() => growUp(), 1800);
  setTimeout(() => sticker('ricos'), grew ? 4200 : 1500);
  setTimeout(() => { if (G && !partyOn()) startParty(true); }, grew ? 5200 : 2500);
}

// Al cambiar de etapa (de niño a mayor, de mayor a adolescente...) se celebra a lo grande.
function growUp() {
  if (!G) return;
  const st = AV.stageName(S.av.age, S.av.gender);
  G.growT = G.time;
  G.cheerT = 2.2;
  burstConfetti();
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', i * 0.12, 0.07));
  say(`¡Cómo has crecido! Ahora eres ${st.toLowerCase()}`);
  dialog({ text: `📏 ¡Cómo has crecido, ${S.av.name}!\n\nAhora eres ${st.toLowerCase()} (${S.av.age} años). ¡Estás más alto!`, buttons: [{ label: '🥳 ¡Bieen!', value: true }] });
  goal('grow');
  save();
}

function updateSurprises(dt, dmin) {
  if (!S.today || S.today.day !== day()) { rollDay(); dayStartExtras(); }
  const hr = Math.floor(S.t / 60);
  if (hr !== S.today.lastHour) { S.today.lastHour = hr; hourTick(); }
  const c = G.critter;
  if (c) {
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.x < 1 || c.x > G.size.cols - 1.5) c.vx = -c.vx;
    if (c.y < 1 || c.y > G.size.rows - 1.5) c.vy = -c.vy;
    if (Math.random() < dt * 0.5) { c.vx = (Math.random() - 0.5) * 2; c.vy = (Math.random() - 0.5) * 1.2; }
    if (S.t > c.until) { G.critter = null; toast(`${c.emoji} Se ha ido volando`); }
  }
  // fuegos artificiales
  const h = hour();
  if (S.today.fireworks && h >= 21 && h < 23.5 && !G.decor) {
    G.fwT = (G.fwT || 0) - dt;
    if (G.fwT <= 0) {
      G.fwT = 0.35 + Math.random() * 0.7;
      const x = (0.1 + Math.random() * 0.8) * G.vw;
      const y = (0.08 + Math.random() * 0.3) * G.vh;
      const col = pick(['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ffab40']);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const sp = 50 + Math.random() * 70;
        G.fx.push({ kind: 'fw', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 1.4, col });
      }
      tone(140 + Math.random() * 60, 0.25, 'triangle', 0, 0.05, 60);
    }
  }
  for (const f of G.fx) {
    f.t += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vy += (f.kind === 'fw' ? 30 : 160) * dt;
    if (f.kind === 'conf') f.r += f.vr * dt;
  }
  G.fx = G.fx.filter((f) => f.t < f.life);
  for (const q of G.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1.2 * dt; }
  G.parts = G.parts.filter((q) => q.t < q.life);
  for (const q of G.tw) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 1.5; q.vy = q.vy * (1 - dt * 1.5) - dt * 0.25; }
  G.tw = G.tw.filter((q) => q.t < q.life);
  if (G.tw.length > 260) G.tw.splice(0, G.tw.length - 260);
  checkPerfect();
  // en fiesta, si no hace nada, baila
  if (partyOn() && !G.ch.cur && !G.ch.queue.length && G.idle > 1.5 && G.guests.length) startAction('dance');
}

function dayStartExtras() {
  const t = S.today;
  const se = season();
  if (S.seasonSaid !== se.id) {
    const first = !S.seasonSaid;
    S.seasonSaid = se.id;
    if (!first) setTimeout(() => { if (G) note(se.hello); }, 2500);
  }
  if (weatherNow() === 'rain') toast('🌧️ Hoy llueve. ¡Qué bien se está en casa!');
  else if (weatherNow() === 'snow') toast('❄️ ¡Hoy nieva! Mira por la ventana');
  xmasSetup();
  if (XM.on && doorsLeft()) setTimeout(() => { if (G) note('🎄 ¡Hay una puerta nueva en el calendario de Adviento! Toca 🎄'); }, 3800);
  if (giftsFrom()) setTimeout(() => { if (G) note(giftsFrom() === 'reyes' ? '👑 ¡Han venido los Reyes Magos! Toca 🎄' : '🎅 ¡Ha venido Papá Noel! Toca 🎄'); }, 3800);
}

function burstConfetti() {
  if (!G) return;
  const cols = ['#e53935', '#fb8c00', '#fdd835', '#7cb342', '#1e88e5', '#8e24aa', '#f06292'];
  for (let i = 0; i < 90; i++) {
    G.fx.push({ kind: 'conf', x: Math.random() * G.vw, y: -Math.random() * G.vh * 0.4, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 80, t: 0, life: 3.2, col: pick(cols), r: Math.random() * 6, vr: (Math.random() - 0.5) * 8 });
  }
}

function addFloatAt(text, x, y) {
  G.floats.push({ text, t: 0, x, y });
}

// tiempo (lluvia, nieve) en las zonas de fuera
function drawWeather() {
  const w = weatherNow();
  if (!w || w === 'sun') return;
  const { g, T } = G;
  const map = G.house.map;
  g.save();
  g.beginPath();
  // fuera de la casa: todo menos el interior (las casillas de jardín sí cuentan como fuera)
  g.rect(G.cam.x - 10, G.cam.y - G.top - 10, G.vw + 20, G.vh + 20);
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      if ('gpwf'.includes(map[y][x]) || map[y][x] === 'E') continue;
      g.rect(x * T + T, y * T - (y === 0 ? T * 1.2 : 0), -T, T + (y === 0 ? T * 1.2 : 0));
    }
  }
  g.clip('evenodd');
  const t = G.time;
  if (w === 'rain') {
    g.strokeStyle = 'rgba(120,160,220,0.55)';
    g.lineWidth = Math.max(1, T * 0.03);
    g.beginPath();
    for (let i = 0; i < 90; i++) {
      const px = G.cam.x + ((i * 97.3 + t * 40) % (G.vw + 40)) - 20;
      const py = G.cam.y - G.top + ((i * 53.7 + t * 520) % (G.vh + 40)) - 20;
      g.moveTo(px, py); g.lineTo(px - T * 0.08, py + T * 0.35);
    }
    g.stroke();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 70; i++) {
      const px = G.cam.x + ((i * 97.3 + Math.sin(t + i) * 20) % (G.vw + 20)) - 10;
      const py = G.cam.y - G.top + ((i * 53.7 + t * 40) % (G.vh + 20)) - 10;
      g.beginPath(); g.arc(px, py, T * (0.04 + (i % 3) * 0.02), 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

function drawCritter() {
  const c = G.critter;
  const { g, T } = G;
  g.save();
  g.translate(c.x * T, c.y * T + Math.sin(G.time * 6) * T * 0.15);
  if (c.vx > 0) g.scale(-1, 1);
  g.font = `${T * 0.6}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(c.emoji, 0, 0);
  g.restore();
}

function drawPackage() {
  const { g, T } = G;
  const [ex, ey] = exitOf(G.house);
  const bob = Math.abs(Math.sin(G.time * 4)) * T * 0.15;
  g.font = `${T * 0.75}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillStyle = '#000';
  g.fillText('📦', (ex + 0.5) * T, (ey + 0.9) * T - bob);
  g.font = `${T * 0.4}px system-ui, "Apple Color Emoji", sans-serif`;
  g.fillText('✨', (ex + 0.9) * T, (ey + 0.2) * T - bob);
}

// efectos en pantalla: fuegos, confeti, luces de fiesta, globos
function drawScreenFx() {
  const { g } = G;
  g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  if (partyOn()) {
    const t = G.time;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = G.vw * (0.5 + Math.sin(t * 0.9 + i * 1.7) * 0.4);
      const y = G.vh * (0.5 + Math.cos(t * 0.7 + i * 2.1) * 0.35);
      const gr = g.createRadialGradient(x, y, 0, x, y, G.vw * 0.25);
      gr.addColorStop(0, `hsla(${(t * 80 + i * 90) % 360},90%,60%,0.22)`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, G.vw, G.vh);
    }
    g.restore();
    g.font = `${Math.min(G.vw, G.vh) * 0.11}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.save();
    g.translate(G.vw / 2, 6);
    g.rotate(Math.sin(G.time * 2) * 0.15);
    g.fillText('🪩', 0, 0);
    g.restore();
  }
  if (S.today?.bday && S.today.bdayDone && !G.decor) {
    g.font = `${Math.min(G.vw, G.vh) * 0.08}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (let i = 0; i < 5; i++) {
      const x = G.vw * (0.08 + i * 0.21);
      g.fillText(['🎈', '🎉', '🎈', '🎊', '🎈'][i], x, 4 + Math.sin(G.time * 2 + i) * 4);
    }
  }
  for (const f of G.fx) {
    const a = Math.max(0, 1 - f.t / f.life);
    if (f.kind === 'fw') {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = f.col;
      g.globalAlpha = a;
      g.beginPath(); g.arc(f.x, f.y, 3.6, 0, Math.PI * 2); g.fill();
      g.globalAlpha = a * 0.4;
      g.beginPath(); g.arc(f.x - f.vx * 0.06, f.y - f.vy * 0.06, 2.4, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'source-over';
    } else {
      g.globalAlpha = Math.min(1, a * 2);
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.r);
      g.fillStyle = f.col;
      g.fillRect(-4, -2.5, 8, 5);
      g.restore();
    }
  }
  g.globalAlpha = 1;
}

// ---------- tutorial con voz ----------
const TUT = [
  { text: () => `¡Hola! Soy ${S.av.name} y esta es mi casa. Toca la nevera para que coma algo.`, canvas: 'fridge', until: ['snack', 'cook'] },
  { text: () => '¡Muy bien! Estas barras dicen lo que necesito. Si una se pone roja, tócala y lo arreglo.', dom: ['#life-needs'], until: ['need'] },
  { text: () => 'Arriba tienes las misiones de hoy. ¡Si haces las tres ganas un cofre sorpresa!', dom: ['#life-missions'] },
  { text: () => 'Todo lo que haces te da estrellas ⭐. ¡Sube de nivel y te regalan ropa especial para tu armario!', dom: ['#life-lvl'] },
  { text: () => 'Con la lupa ves la casa entera o de cerca. Con la cámara haces fotos para tu álbum.', dom: ['#life-zoom', '#life-photo'] },
  { text: () => 'Con Trabajar ganas monedas. Con ellas compras muebles, ropa en la Tienda, y hasta casas más grandes.', dom: ['#life-work', '#life-shop'] },
  { text: () => 'En el Barrio tienes amigos, un parque, mascotas y la tienda de ropa. ¡Y en el Diario hay objetivos y tu álbum de fotos!', dom: ['#life-town-btn', '#life-diary-btn'] },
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
  if (st.canvas) {
    // que se vea el mueble que hay que tocar
    const it = G.items.find((x) => x.type === st.canvas);
    if (it) {
      const t = TYPES[it.type];
      G.cam.x = (it.x + t.w / 2) * G.T - G.vw / 2;
      G.cam.y = G.top + (it.y + t.h / 2 - 1) * G.T - G.vh / 2;
      clampCam();
      G.panT = G.time + 8;
    }
  }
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
  updateGiftBtn();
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
    weather: weatherNow(),
    season: season().id,
    xmas: XM.on,
    xmasGifts: !!giftsFrom(),
    treeDeco: S.xmas?.deco || null,
    dpr,
    babyCrib: babyInCrib() ? babyCrib().uid : null,
    drawBaby: drawBabyInCrib,
  };
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = { primavera: '#c8e6c9', verano: '#c5e1a5', otono: '#ddd59a', invierno: '#eef3f8' }[W.season] || '#c5e1a5';
  g.fillRect(0, 0, G.vw, G.vh);
  // la cámara se ajusta al píxel de la pantalla para que el suelo guardado se vea nítido
  const ox = Math.round(-G.cam.x * dpr) / dpr;
  const oy = Math.round((G.top - G.cam.y) * dpr) / dpr;
  W.view = { x: -ox, y: -oy, w: G.vw, h: G.vh };
  g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
  const extra = [];
  if (!G.hideId && !G.out) extra.push({ s: ch.sort ?? ch.y + 0.7, d: drawChar });
  for (const e of G.pets || []) if (!(G.out && e === G.pet) && !e.hidden) extra.push({ s: e.y + 0.75, d: () => drawPet(e) });
  for (const gu of G.guests) if (!gu.hidden) extra.push({ s: gu.y + 0.7, d: () => drawGuest(gu) });
  if (S.baby && G.babyE && !babyInCrib()) extra.push({ s: G.babyE.y + 0.74, d: drawBabyE });
  if (G.critter) extra.push({ s: 99, d: drawCritter });
  if (G.pkg) extra.push({ s: exitOf(G.house)[1] + 0.9, d: drawPackage });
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
  if (!G.decor) drawWeather();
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
  drawNeedHint();
  drawTwinkles();
  drawParts();
  drawStorkFx();
  // color de la hora: amanecer rosado y atardecer naranja
  const hh = hour();
  let tint = 0;
  let tcol = '255,170,110';
  if (hh >= 16.5 && hh < 20.5) tint = 0.22 * Math.sin(((hh - 16.5) / 4) * Math.PI);
  else if (hh >= 5.5 && hh < 8.5) { tint = 0.14 * Math.sin(((hh - 5.5) / 3) * Math.PI); tcol = '255,190,200'; }
  if (tint > 0.01 && !G.decor) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgba(${tcol},${tint})`;
    g.fillRect(0, 0, G.canvas.width, G.canvas.height);
    g.restore();
  }
  // noche: todo más oscuro, salvo donde hay luz (lámparas, ventanas, tele, chimenea)
  const dk = W.darkness;
  if (dk > 0 && !G.decor) {
    const sg = G.shade.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.globalCompositeOperation = 'source-over';
    sg.clearRect(0, 0, G.shade.width, G.shade.height);
    sg.fillStyle = `rgba(16,22,70,${dk * (S.lights ? 0.25 : 0.58)})`;
    sg.fillRect(0, 0, G.shade.width, G.shade.height);
    const lamps = G.items.filter((it) => TYPES[it.type].light);
    const tvs = G.items.filter((it) => (it.type === 'tv' && G.tvId === it.uid) || it.type === 'fireplace');
    sg.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    sg.globalCompositeOperation = 'destination-out';
    const hole = (lx, ly, r, a) => {
      const gr = sg.createRadialGradient(lx, ly, 0, lx, ly, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = gr;
      sg.fillRect(lx - r, ly - r, r * 2, r * 2);
    };
    if (S.lights) for (const l of lamps) hole((l.x + 0.5) * T, (l.y - 0.4) * T, 4 * T, 0.9);
    // luz de luna por las ventanas
    for (const wx of G.house.windows) hole((wx + 0.65) * T, T * 1.4, 2.2 * T, 0.35);
    for (const t of tvs) {
      const fl = t.type === 'fireplace' ? 0.75 + Math.sin(G.time * 11) * 0.08 + Math.sin(G.time * 17) * 0.05 : 0.6 + Math.sin(G.time * 8) * 0.08;
      hole((t.x + TYPES[t.type].w / 2) * T, (t.y - 0.3) * T, 3.2 * T, fl);
    }
    sg.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(G.shade, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    const glow = (lx, ly, r, col) => {
      const gr = g.createRadialGradient(lx, ly, 0, lx, ly, r);
      gr.addColorStop(0, col);
      gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = gr;
      g.fillRect(lx - r, ly - r, r * 2, r * 2);
    };
    g.save();
    g.globalCompositeOperation = 'lighter';
    if (S.lights) for (const l of lamps) glow((l.x + 0.5) * T, (l.y - 0.9) * T, 1.8 * T, `rgba(255,190,90,${0.22 * dk})`);
    for (const t of tvs) {
      const cx = (t.x + TYPES[t.type].w / 2) * T;
      if (t.type === 'fireplace') glow(cx, (t.y + 0.3) * T, 2.4 * T, `rgba(255,120,40,${(0.25 + Math.sin(G.time * 13) * 0.05) * dk})`);
      else { const hue = (G.time * 40) % 360; glow(cx, (t.y - 0.8) * T, 2.2 * T, `hsla(${hue},80%,60%,${0.22 * dk})`); }
    }
    g.restore();
  }
  if (!G.decor) drawBubbles();
  drawScreenFx();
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
  const h = T * 2.15;
  const m = mood();
  if (ch.pose !== 'sit' && !ch.swim && !G.in3D) {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(x, y, T * 0.35, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  }
  const opt = {
    pose: ch.pose,
    dir: ch.dir || 'front',
    step: ch.step,
    blink: ch.blinkT < 0 || G.sleeper,
    mood: m < 30 ? 'sad' : m < 50 ? 'meh' : S.needs.energy < 20 ? 'sleepy' : 'happy',
    hold: ch.hold || null,
    pajama: G.sleeper,
  };
  if (G.cheerT > 0 || ch.talking || ch.cur?.eat) opt.dir = 'front';
  const s = ch.cur;
  opt.faceT = G.time;
  if (s?.eat && Math.floor(G.time * 3) % 2) opt.mouth = 'open';
  // hablando: la boca se mueve de verdad (también mientras sale el bocadillo)
  const talkNow = !G.sleeper && (ch.talking || (ch.bubble && G.time < ch.bubble.until - 0.9));
  if (talkNow && !s?.eat) opt.mouth = 'talk';
  // la cara del momento (enamorado, estrellas, guiño…)
  if (!G.sleeper && G.face && G.time < G.face.until) {
    opt.mood = G.face.mood;
    if (opt.mood === 'shy') opt.look = -0.9;
    if (opt.mood === 'laugh') opt.laugh = true;
    if (opt.mood !== 'wink' && opt.mood !== 'shy') opt.blink = false;
    if (ch.pose !== 'walk') opt.dir = 'front';
  }
  if (ch.swim) {
    // en la piscina: solo se ve de los hombros para arriba
    const bob = Math.sin(G.time * 3) * T * 0.05;
    g.save();
    g.beginPath();
    g.rect(x - T, y - T * 2.5, T * 2, T * 1.9 + bob);
    g.clip();
    AV.drawAvatar(g, S.av, x, y + T * 0.2 + bob, h, { ...opt, dir: 'front', pose: 'walk', step: G.time * 6 });
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = T * 0.06;
    g.beginPath(); g.ellipse(x, y - T * 0.55 + bob, T * 0.45, T * 0.12, 0, 0, Math.PI * 2); g.stroke();
    return;
  }
  // vida: respirar, mirar alrededor, bostezar, saludar y celebrar
  const still = ch.pose !== 'walk' && !ch.path.length && !G.sleeper;
  if (still) opt.breath = G.time;
  if (still && !s && G.idle > 3 && !ch.facing && opt.dir === 'front') opt.look = Math.max(-1, Math.min(1, Math.sin(G.time * 0.8) * 1.6)) * (Math.sin(G.time * 0.31) > -0.2 ? 1 : 0);
  if (still && !s && S.needs.energy < 35 && G.time % 9 < 1.6 && ch.pose === 'stand') { opt.arms = 'yawn'; opt.dir = 'front'; }
  // de vez en cuando guiña un ojo (si está contento y quieto)
  if (still && !s && opt.mood === 'happy' && opt.dir === 'front' && G.time % 13 > 12.4) opt.mood = 'wink';
  if (talkNow && !opt.arms && !opt.hold && ch.pose === 'stand' && opt.dir === 'front') { opt.arms = 'talk'; opt.armT = G.time; }
  if (opt.hold === '👋') { opt.hold = null; opt.arms = 'wave'; opt.dir = 'front'; }
  if (G.gest && G.time < G.gest.until && !G.sleeper) {
    opt.arms = G.gest.kind;
    if (ch.pose !== 'walk') opt.dir = 'front';
    if (G.gest.kind === 'cheer') opt.mouth = 'open';
    if (G.gest.jump && ch.pose === 'stand') y -= Math.abs(Math.sin(G.time * 9)) * T * 0.3;
  }
  if (opt.arms) opt.armT = G.time;
  if (G.cheerT > 0 && ch.pose !== 'sit') { opt.arms = 'cheer'; opt.armT = G.time; opt.hold = null; opt.mouth = 'open'; y -= Math.abs(Math.sin(G.time * 9)) * T * 0.3; }
  // girar con magia: da vueltas con los brazos abiertos y el vestido vuela
  if (G.twirl && G.time < G.twirl.until && ch.pose !== 'sit' && !G.sleeper) {
    const k = G.time - G.twirl.t0;
    opt.dir = ['front', 'right', 'back', 'left'][Math.floor(k * 7) % 4];
    opt.arms = 'open'; opt.armT = G.time; opt.hold = null;
    opt.sway = Math.sin(k * 14) * 0.12;
    y -= Math.sin(Math.min(1, k / (G.twirl.until - G.twirl.t0)) * Math.PI) * T * 0.25;
  }
  if (ch.anim === 'dance' || ch.anim === 'bounce') {
    const bounce = ch.anim === 'bounce';
    opt.pose = 'walk';
    opt.step = G.time * (bounce ? 4 : 9);
    opt.dir = bounce ? 'front' : ['front', 'right', 'back', 'left'][Math.floor(G.time * 2.2) % 4];
    if (!bounce) opt.mouth = 'open';
    y -= Math.abs(Math.sin(G.time * (bounce ? 5 : 6))) * T * (bounce ? 0.6 : 0.15);
    g.save();
    g.translate(x, y);
    if (!bounce) g.rotate(Math.sin(G.time * 6) * 0.12);
    AV.drawAvatar(g, S.av, 0, 0, h, opt);
    g.restore();
    return;
  }
  AV.drawAvatar(g, S.av, x, y, h, opt);
  if (G.growT != null && G.time - G.growT < 2.2) drawGrowFx(x, y, h);
  if (G.sleeper) {
    const z = (G.time * 0.8) % 1;
    g.globalAlpha = 1 - z;
    g.font = `${T * 0.6}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = '#000';
    g.fillText('💤', x + T * 0.5, y - h - z * T * 0.8);
    g.globalAlpha = 1;
  }
}

// Al cumplir años: estrellitas que giran alrededor y una regla que sube.
function drawGrowFx(x, y, h) {
  const { g, T } = G;
  const k = (G.time - G.growT) / 2.2;
  const top = y - h * AV.ageHeight(S.av.age);
  g.save();
  g.globalAlpha = k < 0.8 ? 1 : (1 - k) / 0.2;
  g.font = `${T * 0.32}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  for (let i = 0; i < 8; i++) {
    const a = G.time * 4 + (i / 8) * Math.PI * 2;
    const yy = y - (h * AV.ageHeight(S.av.age)) * ((i / 8 + k) % 1);
    g.fillText(i % 2 ? '✨' : '⭐', x + Math.cos(a) * T * 0.55, yy + Math.sin(a) * T * 0.12);
  }
  g.font = `${T * 0.5}px system-ui, "Apple Color Emoji", sans-serif`;
  g.fillText('📏', x + T * 0.6, top - k * T * 0.6);
  g.restore();
}

// Si algo está en rojo y no hace nada, brilla el mueble que lo arregla (para los más pequeños).
const HINT_GROUPS = { hunger: ['fridge', 'stove', 'dining'], energy: ['bed', 'seat'], hygiene: ['shower', 'tub', 'sink'], fun: ['tv', 'toybox', 'piano', 'easel', 'trampoline', 'slide'] };
function needHintItem() {
  const ch = G.ch;
  if (G.decor || G.tut || G.sleeper || G.out || G.mini || ch.cur || ch.queue.length || G.idle < 2) return null;
  const low = lowestNeed();
  if (S.needs[low.id] >= 30 || !HINT_GROUPS[low.id]) return null;
  let best = null;
  let bd = 1e9;
  for (const grp of HINT_GROUPS[low.id]) {
    for (const it of G.items) {
      if (!GROUPS[grp]?.includes(it.type)) continue;
      const d = Math.hypot(it.x - ch.x, it.y - ch.y);
      if (d < bd) { bd = d; best = it; }
    }
    if (best) break;
  }
  return best ? { best, low } : null;
}

function drawNeedHint() {
  const hint = needHintItem();
  if (!hint) return;
  const { best, low } = hint;
  const { g, T } = G;
  const t = TYPES[best.type];
  const k = (Math.sin(G.time * 4) + 1) / 2;
  const cx = (best.x + t.w / 2) * T;
  const cy = (best.y + t.h / 2 - (t.tall || 0) / 2) * T;
  g.save();
  g.strokeStyle = `rgba(255,213,79,${0.55 + k * 0.45})`;
  g.lineWidth = T * (0.07 + k * 0.05);
  g.setLineDash([T * 0.18, T * 0.12]);
  g.lineDashOffset = -G.time * T * 0.6;
  g.beginPath();
  g.ellipse(cx, cy, (t.w / 2 + 0.3) * T, ((t.h + (t.tall || 0)) / 2 + 0.3) * T, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  const by = (best.y - (t.tall || 0) - 0.45 - k * 0.2) * T;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.beginPath(); g.arc(cx, by, T * 0.36, 0, Math.PI * 2); g.fill();
  g.font = `${T * 0.45}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(low.emoji, cx, by + 1);
  g.restore();
}

function drawPet(e) {
  const { g, T } = G;
  const sp = e.sp;
  const x = (e.x + 0.5) * T;
  const moving = e.path.length > 0;
  const play = G.petPlay && e === G.pet;
  const info = PETS[sp.kind];
  const hop = moving || play ? Math.abs(Math.sin(G.time * (play ? 7 : info.slow ? 4 : 10))) * T * (play ? 0.4 : info.slow ? 0.04 : 0.12) : 0;
  const y = (e.y + 0.75) * T;
  if (!G.in3D) {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(x, y, T * 0.3, T * 0.1, 0, 0, Math.PI * 2); g.fill();
  }
  g.save();
  g.translate(x, y - hop);
  if (e.trick && G.time < e.trick.until) {
    const k = 1 - (e.trick.until - G.time) / 1.1;
    if (e.trick.id === 'spin') { g.translate(0, -T * 0.4); g.rotate(k * Math.PI * 2); g.translate(0, T * 0.4); }
    else if (e.trick.id === 'jump') g.translate(0, -Math.sin(k * Math.PI) * T * 0.9);
    else if (e.trick.id === 'sit') g.scale(1.08, 1 - Math.sin(k * Math.PI) * 0.22);
    else if (e.trick.id === 'paw') g.rotate(-Math.sin(k * Math.PI) * 0.35);
  }
  if (!e.flip) g.scale(-1, 1);
  g.font = `${T * 1.05 * (info.size || 1)}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillStyle = '#000'; // si no, el emoji sale con la transparencia de la sombra
  g.fillText(info.emoji, 0, T * 0.05);
  g.restore();
  let b = null;
  if (G.sleeper) b = '💤';
  else if (play) b = '⚾';
  else if (sp.food < 25) b = '🍖';
  else if (sp.love < 25) b = '💔';
  else if (sp.love > 85 && Math.floor(G.time / 3) % 4 === 0) b = '💕';
  if (b) {
    g.font = `${T * 0.4}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = '#000';
    g.fillText(b, x + T * 0.3, y - T * 0.95 - hop);
  }
}

function drawGuest(gu) {
  const { g, T } = G;
  const x = (gu.x + 0.5) * T;
  let y = (gu.y + 0.7) * T;
  if (!G.in3D) {
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(x, y, T * 0.35, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  }
  const dancing = (G.ch.anim === 'dance' || partyOn()) && !gu.path.length;
  if (dancing) y -= Math.abs(Math.sin(G.time * 6 + gu.x)) * T * 0.15;
  const talking = gu.bubble && G.time < gu.bubble.until;
  AV.drawAvatar(g, gu.f.av, x, y, T * 2.1, {
    pose: gu.path.length || dancing ? 'walk' : 'stand', step: dancing ? G.time * 9 : gu.step || 0,
    dir: dancing ? ['front', 'left', 'back', 'right'][Math.floor(G.time * 2.2) % 4] : gu.path.length ? gu.dir : 'front',
    blink: (G.time % 3.1) < 0.12, mouth: talking ? 'talk' : undefined, faceT: G.time + gu.x,
    mood: gu.face && G.time < gu.face.until ? gu.face.mood : 'happy',
    breath: G.time + gu.x, arms: !dancing && !gu.path.length && talking ? (gu.bubble.until - G.time > 2 ? 'wave' : 'talk') : undefined, armT: G.time,
  });
  g.font = `800 ${T * 0.24}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const nw = g.measureText(gu.f.name).width + T * 0.22;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  if (g.roundRect) g.roundRect(x - nw / 2, y + T * 0.16, nw, T * 0.32, T * 0.16); else g.rect(x - nw / 2, y + T * 0.16, nw, T * 0.32);
  g.fill();
  g.fillStyle = 'rgba(43,35,64,0.9)';
  g.fillText(gu.f.name, x, y + T * 0.33);
  g.textBaseline = 'alphabetic';
  if (talking) {
    g.font = `${T * 0.5}px system-ui, "Apple Color Emoji", sans-serif`;
    g.fillText(gu.bubble.text, x + T * 0.45, y - T * 2.3);
  }
}

function drawBubbles() {
  const { g, T } = G;
  const ch = G.ch;
  let x = (ch.x + 0.5) * T;
  let y = (ch.y + 0.7) * T - T * (0.25 + 2.1 * AV.ageHeight(S.av.age));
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

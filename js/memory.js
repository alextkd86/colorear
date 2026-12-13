// Juego de memoria (parejas de cartas), de 2 a 10 años.
import { db } from './db.js';
import { BUILTIN } from './drawings.js';

const $ = (s) => document.querySelector(s);
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const c of children) if (c != null) e.append(c);
  return e;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const DECKS = [
  { id: 'lucha', name: 'Luchadores', icon: '🥋', color: '#4f8cff',
    items: ['🥋', '🐉', '⚡', '🥊', '🏆', '💥', '🔥', '🥷', '🛡️', '🌪️', '⭐', '🏯', '🎯', '💪', '🦸', '🐯', '🌋', '🗡️'] },
  { id: 'princesas', name: 'Princesas', icon: '👑', color: '#ff6fae',
    items: ['👑', '💎', '🦄', '🏰', '🌸', '🦋', '💖', '🎀', '🧚', '🪄', '🌈', '🍰', '🎠', '🐚', '🧜‍♀️', '👸', '💐', '🌟'] },
  { id: 'animales', name: 'Animales', icon: '🐶', color: '#7cb342',
    items: ['🐶', '🐱', '🦁', '🐯', '🐸', '🐵', '🐼', '🐨', '🐷', '🐮', '🐰', '🦊', '🐻', '🐔', '🐧', '🐘', '🦒', '🐢'] },
  { id: 'espacio', name: 'Espacio', icon: '🚀', color: '#283593',
    items: ['🚀', '🪐', '🌙', '⭐', '☀️', '🌍', '👽', '🛸', '☄️', '🔭', '🛰️', '🧑‍🚀', '🌟', '🌌', '🌠', '🤖', '👾', '🌕'] },
  { id: 'mar', name: 'El mar', icon: '🐳', color: '#26a69a',
    items: ['🐳', '🐬', '🐙', '🦀', '🐠', '🐡', '🦈', '🦑', '🐚', '🦞', '🐋', '🦭', '🐊', '🌊', '⚓', '🏝️', '🐟', '🦐'] },
  { id: 'comida', name: 'Frutas y chuches', icon: '🍓', color: '#fb8c00',
    items: ['🍎', '🍌', '🍓', '🍉', '🍇', '🍒', '🍕', '🍩', '🧁', '🍦', '🍪', '🥕', '🌽', '🍋', '🍑', '🥝', '🍍', '🍭'] },
  { id: 'dibujos', name: 'Mis dibujos', icon: '🎨', color: '#8e24aa', items: null },
];

// Dificultad por edad: parejas, tiempo para mirar al empezar y tiempo antes de dar la vuelta.
export const LEVELS = [
  { age: 2, pairs: 2, peek: 3000, back: 1500 },
  { age: 3, pairs: 3, peek: 3000, back: 1400 },
  { age: 4, pairs: 4, peek: 2500, back: 1200 },
  { age: 5, pairs: 6, peek: 2000, back: 1100 },
  { age: 6, pairs: 8, peek: 1500, back: 1000 },
  { age: 7, pairs: 10, peek: 0, back: 900 },
  { age: 8, pairs: 12, peek: 0, back: 850 },
  { age: 9, pairs: 15, peek: 0, back: 800 },
  { age: 10, pairs: 18, peek: 0, back: 750 },
];

let app = null;
const mem = {
  profileId: null, deckId: null, level: null, cards: [], first: null, second: null,
  lock: false, moves: 0, found: 0, urls: [], timers: [], sound: true, data: {},
};

// ---------- sonidos (sin archivos) ----------
let ac = null;
function tone(freq, dur, type = 'sine', when = 0, vol = 0.12) {
  if (!mem.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (_) { /* sin sonido */ }
}
const sfx = {
  flip: () => tone(700, 0.07, 'triangle', 0, 0.08),
  match: () => { tone(660, 0.14); tone(880, 0.22, 'sine', 0.12); },
  miss: () => tone(240, 0.16, 'triangle', 0, 0.08),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'sine', i * 0.12)),
};

// ---------- datos guardados ----------
async function loadData() {
  mem.data = (await db.get('kv', 'memory')) || {};
  mem.sound = mem.data.sound !== false;
}
function saveData() {
  return db.put('kv', mem.data, 'memory');
}
function profileData(pid) {
  if (!mem.data[pid]) mem.data[pid] = { stars: {} };
  return mem.data[pid];
}

// ---------- pantalla de elegir ----------
export async function initMemory(opts) {
  app = opts;
  await loadData();
  $('#go-memory').onclick = openSetup;
  $('#mem-setup-back').onclick = () => app.show('menu');
  $('#mem-game-back').onclick = () => { stopGame(); openSetup(); };
  $('#mem-sound').onclick = () => {
    mem.sound = !mem.sound;
    mem.data.sound = mem.sound;
    saveData();
    renderSoundBtn();
  };
  $('#win-again').onclick = () => startGame(mem.level);
  $('#win-next').onclick = () => {
    const i = LEVELS.indexOf(mem.level);
    startGame(LEVELS[Math.min(i + 1, LEVELS.length - 1)]);
  };
  $('#win-menu').onclick = () => { stopGame(); openSetup(); };
  new ResizeObserver(() => layoutBoard()).observe($('#mem-board'));
  renderSoundBtn();
}

function renderSoundBtn() {
  $('#mem-sound').textContent = mem.sound ? '🔊' : '🔇';
}

async function openSetup() {
  const p = app.getProfile();
  const pd = profileData(p.id);
  if (mem.profileId !== p.id) {
    mem.profileId = p.id;
    mem.deckId = pd.deck || (p.fav === 'princesas' ? 'princesas' : 'lucha');
  }
  $('#mem-title').textContent = `${p.emoji} Memoria`;
  renderDecks();
  renderLevels();
  app.show('memory');
}

function renderDecks() {
  $('#mem-decks').replaceChildren(...DECKS.map((d) => {
    const b = el('button', { className: `deck ${d.id === mem.deckId ? 'active' : ''}` },
      el('span', { className: 'deck-back', textContent: d.icon }),
      el('span', { className: 'deck-name', textContent: d.name }));
    b.style.setProperty('--c', d.color);
    b.onclick = () => {
      mem.deckId = d.id;
      profileData(mem.profileId).deck = d.id;
      saveData();
      renderDecks();
    };
    return b;
  }));
}

function renderLevels() {
  const stars = profileData(mem.profileId).stars || {};
  $('#mem-levels').replaceChildren(...LEVELS.map((l) => {
    const s = stars[l.age] || 0;
    const b = el('button', { className: 'level' },
      el('span', { className: 'level-age', textContent: `${l.age} años` }),
      el('span', { className: 'level-cards', textContent: `${l.pairs * 2} cartas` }),
      el('span', { className: 'level-stars', textContent: '★'.repeat(s) + '☆'.repeat(3 - s) }));
    b.style.setProperty('--h', `${200 - (l.age - 2) * 22}`);
    b.onclick = () => startGame(l);
    return b;
  }));
}

// ---------- partida ----------
function releaseUrls() {
  mem.urls.forEach((u) => URL.revokeObjectURL(u));
  mem.urls = [];
}

function later(fn, ms) {
  mem.timers.push(setTimeout(fn, ms));
}

function stopGame() {
  mem.timers.forEach(clearTimeout);
  mem.timers = [];
  $('#mem-win').hidden = true;
  stopConfetti();
}

async function drawingFaces(n) {
  const p = app.getProfile();
  const progress = (await db.all('progress')).filter((x) => x.key.startsWith(`${p.id}|`) && x.thumb);
  const faces = shuffle(progress).map((x) => {
    const u = URL.createObjectURL(x.thumb);
    mem.urls.push(u);
    return { type: 'img', v: u, id: x.key };
  });
  const used = new Set(progress.map((x) => x.key.split('|')[1]));
  const fav = shuffle(BUILTIN.filter((b) => b.cat === p.fav && !used.has(b.id)));
  const rest = shuffle(BUILTIN.filter((b) => b.cat !== p.fav && !used.has(b.id)));
  for (const b of [...fav, ...rest]) faces.push({ type: 'img', v: b.src, id: b.id });
  return faces.slice(0, n);
}

async function startGame(level) {
  stopGame();
  releaseUrls();
  mem.level = level;
  const deck = DECKS.find((d) => d.id === mem.deckId) || DECKS[0];
  const faces = deck.items
    ? shuffle([...deck.items]).slice(0, level.pairs).map((e) => ({ type: 'emoji', v: e }))
    : await drawingFaces(level.pairs);
  const list = shuffle(faces.flatMap((f, i) => [{ ...f, key: i }, { ...f, key: i }]));

  mem.cards = list.map((f) => {
    const front = f.type === 'emoji'
      ? el('span', { className: 'mface mfront emoji', textContent: f.v })
      : el('span', { className: 'mface mfront pic' }, el('img', { src: f.v, alt: '', draggable: false }));
    const btn = el('button', { className: 'mcard' },
      el('span', { className: 'mcard-inner' },
        el('span', { className: 'mface mback' }, el('span', { className: 'mback-icon', textContent: deck.icon })),
        front));
    btn.style.setProperty('--c', deck.color);
    const card = { key: f.key, el: btn, open: false, matched: false };
    btn.onclick = () => tap(card);
    return card;
  });
  $('#mem-board').replaceChildren(...mem.cards.map((c) => c.el));
  mem.first = null;
  mem.second = null;
  mem.moves = 0;
  mem.found = 0;
  mem.lock = false;
  $('#mem-level').textContent = `${level.age} años`;
  updateHud();
  app.show('memory-game');
  layoutBoard();

  if (level.peek) {
    mem.lock = true;
    later(() => { mem.cards.forEach((c) => setOpen(c, true)); $('#mem-hint').textContent = '¡Mira bien!'; }, 350);
    later(() => {
      mem.cards.forEach((c) => setOpen(c, false));
      $('#mem-hint').textContent = '';
      mem.lock = false;
    }, 350 + level.peek);
  } else {
    $('#mem-hint').textContent = '';
  }
}

function setOpen(card, open) {
  card.open = open;
  card.el.classList.toggle('flipped', open);
}

function updateHud() {
  $('#mem-moves').textContent = `Intentos: ${mem.moves}`;
  $('#mem-pairs').textContent = `★ ${mem.found} / ${mem.level.pairs}`;
}

function tap(card) {
  if (mem.lock || card.open || card.matched) return;
  sfx.flip();
  setOpen(card, true);
  if (!mem.first) {
    mem.first = card;
    return;
  }
  mem.second = card;
  mem.moves++;
  const a = mem.first;
  const b = mem.second;
  mem.first = null;
  mem.second = null;
  if (a.key === b.key) {
    a.matched = true;
    b.matched = true;
    mem.found++;
    later(() => {
      sfx.match();
      a.el.classList.add('matched');
      b.el.classList.add('matched');
    }, 300);
    updateHud();
    if (mem.found === mem.level.pairs) later(win, 900);
  } else {
    mem.lock = true;
    updateHud();
    later(() => {
      sfx.miss();
      a.el.classList.add('shake');
      b.el.classList.add('shake');
    }, 350);
    later(() => {
      a.el.classList.remove('shake');
      b.el.classList.remove('shake');
      setOpen(a, false);
      setOpen(b, false);
      mem.lock = false;
    }, mem.level.back);
  }
}

function starsFor(level, moves) {
  if (level.age <= 3) return 3;
  if (moves <= Math.ceil(level.pairs * 1.5)) return 3;
  if (moves <= Math.ceil(level.pairs * 2.3)) return 2;
  return 1;
}

function win() {
  const s = starsFor(mem.level, mem.moves);
  const pd = profileData(mem.profileId);
  pd.stars = pd.stars || {};
  if ((pd.stars[mem.level.age] || 0) < s) pd.stars[mem.level.age] = s;
  saveData();
  sfx.win();
  const msgs = ['¡Muy bien!', '¡Genial!', '¡Increíble!', '¡Eres un campeón!', '¡Fantástico!'];
  $('#win-title').textContent = msgs[Math.floor(Math.random() * msgs.length)];
  $('#win-stars').replaceChildren(...[0, 1, 2].map((i) => el('span', { className: `win-star ${i < s ? 'on' : ''}`, textContent: '★' })));
  $('#win-text').textContent = `${mem.level.pairs} parejas en ${mem.moves} intentos`;
  $('#win-next').hidden = mem.level === LEVELS[LEVELS.length - 1];
  $('#mem-win').hidden = false;
  startConfetti();
}

// ---------- colocar las cartas ----------
function layoutBoard() {
  const board = $('#mem-board');
  const n = mem.cards.length;
  if (!n || board.offsetParent === null) return;
  const r = board.getBoundingClientRect();
  const gap = n > 20 ? 6 : n > 8 ? 8 : 12;
  const ratio = 0.78;
  const options = [];
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const w = Math.min((r.width - gap * (cols - 1)) / cols, ((r.height - gap * (rows - 1)) / rows) * ratio, 170);
    options.push({ cols, w, waste: rows * cols - n });
  }
  // Preferimos cuadrículas completas (sin huecos) si las cartas salen casi igual de grandes.
  const maxW = Math.max(...options.map((o) => o.w));
  const best = options
    .filter((o) => o.w >= maxW * 0.8)
    .sort((a, b) => a.waste - b.waste || b.w - a.w)[0];
  const w = Math.max(20, Math.floor(best.w));
  board.style.gridTemplateColumns = `repeat(${best.cols}, ${w}px)`;
  board.style.gap = `${gap}px`;
  board.style.setProperty('--cw', `${w}px`);
  board.style.setProperty('--ch', `${Math.floor(w / ratio)}px`);
}

// ---------- confeti ----------
let confettiRaf = 0;
function startConfetti() {
  const c = $('#confetti');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = c.clientWidth * dpr;
  c.height = c.clientHeight * dpr;
  const ctx = c.getContext('2d');
  const colors = ['#e53935', '#fb8c00', '#fdd835', '#7cb342', '#1e88e5', '#8e24aa', '#f06292'];
  const parts = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width,
    y: -Math.random() * c.height * 0.6,
    vx: (Math.random() - 0.5) * 3 * dpr,
    vy: (2 + Math.random() * 4) * dpr,
    s: (6 + Math.random() * 8) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  const frame = (t) => {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of parts) {
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (t - t0 < 3500) confettiRaf = requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, c.width, c.height);
  };
  cancelAnimationFrame(confettiRaf);
  confettiRaf = requestAnimationFrame(frame);
}
function stopConfetti() {
  cancelAnimationFrame(confettiRaf);
  const c = $('#confetti');
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
}

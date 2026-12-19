// Utilidades compartidas por los juegos: sonido, estrellas, victoria, selector de nivel y pantalla de juego.
import { db } from './db.js';

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => Array.from(document.querySelectorAll(s));

export function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const c of children) if (c != null) e.append(c);
  return e;
}

export function shuffle(a, rand = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Números aleatorios repetibles a partir de una semilla.
export function rng(seed) {
  let t = typeof seed === 'string' ? [...seed].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) : seed | 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

let ctx = null;
export function initCommon(opts) {
  ctx = opts;
  $$('.sound-btn').forEach((b) => { b.onclick = toggleSound; });
  $('#gw-again').onclick = () => { hideWin(); win.onAgain?.(); };
  $('#gw-next').onclick = () => { hideWin(); win.onNext?.(); };
  $('#gw-menu').onclick = () => { hideWin(); win.onMenu?.(); };
  $('#play-back').onclick = () => { play.onBack?.(); };
  $('#pick-back').onclick = () => { pick.onBack?.(); };
  return Promise.all([loadSound(), loadStars()]);
}
export const show = (name) => ctx.show(name);
export const profile = () => ctx.getProfile();

// ---------- sonido ----------
let ac = null;
let sound = true;
async function loadSound() {
  sound = (await db.get('kv', 'sound')) !== false;
  refreshSoundButtons();
}
export function toggleSound() {
  sound = !sound;
  db.put('kv', sound, 'sound');
  refreshSoundButtons();
}
export function refreshSoundButtons() {
  $$('.sound-btn').forEach((b) => { b.textContent = sound ? '🔊' : '🔇'; });
}
export function soundOn() {
  return sound;
}
function audio() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
// Contexto de audio para sonidos largos (motor, música). null si el sonido está quitado.
export function audioCtx() {
  if (!sound) return null;
  try { return audio(); } catch (_) { return null; }
}
export function tone(freq, dur, type = 'sine', when = 0, vol = 0.12, slideTo = 0) {
  if (!sound) return;
  try {
    const a = audio();
    const t = a.currentTime + when;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (_) { /* sin sonido */ }
}
// Notas alegres (escala pentatónica).
export const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
export const sfx = {
  click: () => tone(700, 0.07, 'triangle', 0, 0.08),
  snap: () => { tone(880, 0.08, 'triangle', 0, 0.1); tone(1320, 0.12, 'sine', 0.06, 0.08); },
  good: () => { tone(660, 0.14); tone(880, 0.22, 'sine', 0.12); },
  wrong: () => tone(230, 0.16, 'triangle', 0, 0.08),
  pop: (i = 0) => { tone(NOTES[i % NOTES.length] * 1.6, 0.09, 'sine', 0, 0.14, NOTES[i % NOTES.length]); tone(NOTES[i % NOTES.length], 0.18, 'triangle', 0.05, 0.08); },
  note: (i = 0) => tone(NOTES[i % NOTES.length], 0.2, 'sine', 0, 0.12),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'sine', i * 0.12)),
};
// Decir una palabra en voz alta (números, colores...).
// Se elige la voz en español más natural que tenga el aparato (las «mejoradas» o «premium» de iPhone, las de Google...)
let bestVoice = null;
function voiceScore(v) {
  const n = (v.name || '').toLowerCase(); const l = (v.lang || '').toLowerCase().replace('_', '-');
  if (!l.startsWith('es')) return -1;
  let sc = l === 'es-es' ? 50 : (l.startsWith('es-mx') || l.startsWith('es-us')) ? 32 : 25;
  if (/premium|mejorad|enhanced|neural|natural|siri/.test(n)) sc += 40;
  if (/m[oó]nica|marisol|paulina|elvira|helena|luc[ií]a|google|microsoft/.test(n)) sc += 15;
  if (/eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|abuel|bells|bubbles|jester|organ|whisper|zarvox|trinoids|cellos|bahh|boing|wobble/.test(n)) sc -= 40;
  if (v.localService) sc += 4;
  return sc;
}
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    let best = null; let bs = -1;
    for (const v of vs) { const sc = voiceScore(v); if (sc > bs) { bs = sc; best = v; } }
    bestVoice = best;
  } catch (_) { bestVoice = null; }
  return bestVoice;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (_) { /* nada */ }
}
export function speaking() { try { return 'speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending); } catch (_) { return false; } }
// Hablar: pitch y rate cambian la voz (más aguda para animalitos); queue = no cortar lo que se esté diciendo
export function speak(text, { pitch = 1.1, rate = 0.95, queue = false } = {}) {
  if (!sound || !('speechSynthesis' in window)) return;
  try {
    if (!queue) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = bestVoice || pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
    u.rate = rate;
    u.pitch = pitch;
    speechSynthesis.speak(u);
  } catch (_) { /* sin voz */ }
}
export function say(text) {
  speak(text, { pitch: 1.15, rate: 0.92 });
}

// ---------- estrellas por perfil, juego y nivel ----------
let stars = {};
async function loadStars() {
  stars = (await db.get('kv', 'stars')) || {};
}
export function getStars(game, key) {
  return stars[profile().id]?.[game]?.[key] || 0;
}
export function setStars(game, key, n) {
  const pid = profile().id;
  stars[pid] = stars[pid] || {};
  stars[pid][game] = stars[pid][game] || {};
  if ((stars[pid][game][key] || 0) < n) stars[pid][game][key] = n;
  db.put('kv', stars, 'stars');
}

// ---------- confeti ----------
let confettiRaf = 0;
export function confetti(canvas, ms = 3500) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  const g = canvas.getContext('2d');
  const colors = ['#e53935', '#fb8c00', '#fdd835', '#7cb342', '#1e88e5', '#8e24aa', '#f06292'];
  const parts = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: -Math.random() * canvas.height * 0.6,
    vx: (Math.random() - 0.5) * 3 * dpr,
    vy: (2 + Math.random() * 4) * dpr,
    s: (6 + Math.random() * 8) * dpr,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  cancelAnimationFrame(confettiRaf);
  const frame = (t) => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.c;
      g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    if (t - t0 < ms) confettiRaf = requestAnimationFrame(frame);
    else g.clearRect(0, 0, canvas.width, canvas.height);
  };
  confettiRaf = requestAnimationFrame(frame);
}

// ---------- ventana de victoria ----------
const win = {};
const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Increíble!', '¡Eres un campeón!', '¡Fantástico!', '¡Lo has conseguido!'];
export function showWin({ title, stars: n = 3, text = '', nextLabel = '⬆️ Siguiente', againLabel = '🔁 Otra vez', menuLabel = '🏠 Elegir nivel', onAgain, onNext, onMenu }) {
  Object.assign(win, { onAgain, onNext, onMenu });
  $('#gw-again').textContent = againLabel;
  $('#gw-menu').textContent = menuLabel;
  $('#gw-again').hidden = !onAgain;
  $('#gw-menu').hidden = !onMenu;
  $('#gw-title').textContent = title || PRAISE[Math.floor(Math.random() * PRAISE.length)];
  $('#gw-stars').replaceChildren(...[0, 1, 2].map((i) => el('span', { className: `win-star ${i < n ? 'on' : ''}`, textContent: '★' })));
  $('#gw-text').textContent = text;
  $('#gw-next').textContent = nextLabel;
  $('#gw-next').hidden = !onNext;
  $('#game-win').hidden = false;
  sfx.win();
  confetti($('#game-confetti'));
}
export function hideWin() {
  $('#game-win').hidden = true;
  cancelAnimationFrame(confettiRaf);
}

// ---------- pantalla de elegir (dibujo / nivel) ----------
const pick = {};
// sections: [{ title, kind: 'pics'|'levels'|'tiles', items: [...] }]
export function showPicker({ title, sections, onBack }) {
  pick.onBack = onBack || (() => show('menu'));
  $('#pick-title').textContent = title;
  const body = $('#pick-body');
  body.replaceChildren();
  for (const s of sections) {
    body.append(el('h3', { className: 'section-title', textContent: s.title }));
    const wrap = el('div', { className: s.kind === 'levels' ? 'levels' : s.kind === 'pics' ? 'pics' : 'tiles' });
    for (const it of s.items) {
      let b;
      if (s.kind === 'levels') {
        const n = it.stars || 0;
        b = el('button', { className: 'level' },
          el('span', { className: 'level-age', textContent: it.label }),
          el('span', { className: 'level-cards', textContent: it.sub || '' }),
          el('span', { className: 'level-stars', textContent: '★'.repeat(n) + '☆'.repeat(3 - n) }));
        b.style.setProperty('--h', `${it.hue ?? 200}`);
      } else if (s.kind === 'pics') {
        const img = el('img', { alt: '', draggable: false });
        if (it.src) img.src = it.src;
        b = el('button', { className: `pic ${it.active ? 'active' : ''}` }, img);
        it.img = img;
      } else {
        b = el('button', { className: `tile ${it.active ? 'active' : ''}` },
          el('span', { className: 'tile-emoji', textContent: it.emoji }),
          el('span', { className: 'tile-name', textContent: it.label }),
          it.stars != null ? el('span', { className: 'tile-stars', textContent: '★'.repeat(it.stars) + '☆'.repeat(3 - it.stars) }) : null);
        if (it.color) b.style.setProperty('--c', it.color);
      }
      b.onclick = () => {
        if (s.kind !== 'levels') {
          wrap.querySelectorAll('.active').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
        }
        it.onClick?.();
      };
      it.el = b;
      wrap.append(b);
    }
    body.append(wrap);
  }
  show('pick');
  body.scrollTop = 0;
}

// Tonos para los botones de nivel según la dificultad.
export const levelHue = (i, total) => Math.round(200 - (i * 180) / Math.max(1, total - 1));

// ---------- pantalla de juego ----------
const play = {};
export function openPlay({ hud = [], extra = null, onBack }) {
  play.onBack = onBack;
  const hudEl = $('#play-hud');
  hudEl.replaceChildren(...hud.map((t) => el('span', { className: 'hud-chip', textContent: t })));
  const ex = $('#play-extra');
  ex.hidden = !extra;
  if (extra) {
    ex.textContent = extra.label;
    ex.onclick = extra.onClick;
  }
  const body = $('#play-body');
  body.replaceChildren();
  body.className = 'play-body';
  show('play');
  return body;
}
export function setHud(i, text) {
  const chip = $('#play-hud').children[i];
  if (chip) chip.textContent = text;
}

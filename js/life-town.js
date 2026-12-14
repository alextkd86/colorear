// Mi Vida: el barrio (sitios para visitar), amigos, mascotas, habilidades, objetivos y diario.
import { $, el, show, tone, sfx } from './common.js';
import { albumView, stickerCount, STICKERS } from './life-stickers.js';
import { xmasInfo } from './life-xmas.js';
import { drawAvatar, seededAvatar } from './life-avatar.js';

export const FRIENDS = [
  { id: 'lola', name: 'Lola', g: 'chica' },
  { id: 'hugo', name: 'Hugo', g: 'chico' },
  { id: 'martina', name: 'Martina', g: 'chica' },
  { id: 'pablo', name: 'Pablo', g: 'chico' },
  { id: 'sofia', name: 'Sofía', g: 'chica' },
  { id: 'mateo', name: 'Mateo', g: 'chico' },
].map((f) => ({ ...f, av: seededAvatar(f.id, f.g) }));
export const friendById = (id) => FRIENDS.find((f) => f.id === id);
export const friendWord = (v) => (v >= 80 ? 'Mejor amigo' : v >= 50 ? 'Amigo' : v >= 20 ? 'Compañero' : 'Conocido');
export const hearts = (v) => '❤️'.repeat(Math.round(v / 20)) + '🤍'.repeat(5 - Math.round(v / 20));

export const PETS = {
  dog: { emoji: '🐕', name: 'Perro', price: 150, names: ['Toby', 'Rocky', 'Lucas', 'Nala', 'Bobby'] },
  cat: { emoji: '🐈', name: 'Gato', price: 120, names: ['Misi', 'Garfio', 'Luna', 'Nube', 'Bigotes'] },
  bunny: { emoji: '🐇', name: 'Conejo', price: 80, names: ['Copito', 'Tambor', 'Pompón', 'Nieve'] },
};

export const SKILLS = [
  { id: 'cooking', name: 'Cocina', emoji: '🍳' },
  { id: 'music', name: 'Música', emoji: '🎹' },
  { id: 'art', name: 'Pintura', emoji: '🎨' },
  { id: 'sport', name: 'Deporte', emoji: '⚽' },
  { id: 'reading', name: 'Lectura', emoji: '📚' },
];
export const XP_PER_LEVEL = 30;
export const skillLevel = (xp = 0) => Math.min(10, Math.floor(xp / XP_PER_LEVEL));

export const GOALS = [
  { id: 'firstmeal', emoji: '🍝', name: 'Cocina tu primer plato', reward: 20 },
  { id: 'dressup', emoji: '👗', name: 'Cámbiate de ropa en el armario', reward: 20 },
  { id: 'missions', emoji: '🎯', name: 'Haz las 3 misiones de un día', reward: 50 },
  { id: 'party', emoji: '🎉', name: 'Haz una fiesta en casa', reward: 60 },
  { id: 'critter', emoji: '🦋', name: 'Encuentra un bichito en casa', reward: 20 },
  { id: 'minigame', emoji: '⭐', name: 'Saca 3 estrellas en un minijuego', reward: 40 },
  { id: 'photo', emoji: '📸', name: 'Haz una foto con la cámara', reward: 20 },
  { id: 'costume', emoji: '🦸', name: 'Ponte un disfraz', reward: 40 },
  { id: 'sleepbed', emoji: '😴', name: 'Duerme en tu cama', reward: 20 },
  { id: 'work1', emoji: '💼', name: 'Ve a trabajar', reward: 20 },
  { id: 'park', emoji: '🌳', name: 'Visita el parque', reward: 20 },
  { id: 'buyfurn', emoji: '🛋️', name: 'Compra un mueble', reward: 30 },
  { id: 'decor', emoji: '🛠️', name: 'Cambia un mueble de sitio', reward: 20 },
  { id: 'friend1', emoji: '👫', name: 'Haz un amigo', reward: 40 },
  { id: 'visit', emoji: '🏠', name: 'Invita a un amigo a casa', reward: 40 },
  { id: 'pet', emoji: '🐾', name: 'Adopta una mascota', reward: 50 },
  { id: 'skill3', emoji: '⭐', name: 'Sube una habilidad a nivel 3', reward: 50 },
  { id: 'money500', emoji: '🪙', name: 'Junta 500 monedas', reward: 50 },
  { id: 'alljobs', emoji: '🏅', name: 'Trabaja en los 4 trabajos', reward: 80 },
  { id: 'bestfriend', emoji: '💖', name: 'Ten un mejor amigo', reward: 80 },
  { id: 'newhouse', emoji: '🏡', name: 'Múdate a una casa más grande', reward: 100 },
  { id: 'swim', emoji: '🏊', name: 'Nada en la piscina', reward: 50 },
  { id: 'skill10', emoji: '🏆', name: 'Sube una habilidad a nivel 10', reward: 200 },
  { id: 'mansion', emoji: '🏰', name: 'Vive en la mansión', reward: 300 },
  { id: 'stickers10', emoji: '🌟', name: 'Consigue 10 pegatinas', reward: 50 },
  { id: 'treehouse', emoji: '🌲', name: 'Vive en la casa del árbol', reward: 150 },
  { id: 'stickers25', emoji: '📔', name: 'Consigue 25 pegatinas', reward: 150 },
  { id: 'castle', emoji: '👑', name: 'Vive en el castillo de princesa', reward: 500 },
  { id: 'stickersall', emoji: '🏆', name: '¡Completa el álbum de pegatinas!', reward: 500 },
  { id: 'advent', emoji: '📅', name: 'Abre una puerta del calendario de Adviento', reward: 30, season: true },
  { id: 'xmasgifts', emoji: '🎅', name: 'Abre los regalos de Navidad', reward: 50, season: true },
];

const PLACES = [
  { id: 'home', name: 'Mi casa', emoji: '🏠', color: '#ffcc80' },
  { id: 'park', name: 'Parque', emoji: '🌳', color: '#a5d6a7' },
  { id: 'icecream', name: 'Heladería', emoji: '🍦', color: '#f8bbd0' },
  { id: 'library', name: 'Biblioteca', emoji: '📚', color: '#b39ddb' },
  { id: 'pets', name: 'Mascotas', emoji: '🐾', color: '#ffe082' },
  { id: 'furniture', name: 'Muebles', emoji: '🛋️', color: '#81d4fa' },
  { id: 'clothes', name: 'Ropa', emoji: '👗', color: '#f8bbd0' },
  { id: 'super', name: 'Súper', emoji: '🛒', color: '#c5e1a5' },
  { id: 'bakery', name: 'Pastelería', emoji: '🧁', color: '#f48fb1', job: true },
  { id: 'delivery', name: 'Reparto', emoji: '📦', color: '#ffab91', job: true },
  { id: 'garden', name: 'Huerto', emoji: '🥕', color: '#aed581', job: true },
  { id: 'dogs', name: 'Paseo de perros', emoji: '🐕', color: '#fff59d', job: true },
];

let A = null; // api de life.js
let P = null; // sitio abierto

export function todaysFriend(S, k = 0) {
  return FRIENDS[(Math.floor(S.t / 1440) * 7 + 3 + k * 2) % FRIENDS.length];
}

// ---------- mapa del barrio ----------
export function openTown(api) {
  A = api;
  stopPlace();
  $('#town-back').onclick = () => A.home();
  renderTown();
  show('life-town');
}

function hud(prefix) {
  $(`#${prefix}-clock`).textContent = A.clockText();
  $(`#${prefix}-money`).textContent = `🪙 ${A.S.money}`;
}

function renderTown() {
  hud('town');
  const S = A.S;
  const map = $('#town-map');
  map.replaceChildren(...PLACES.map((p) => {
    let sub = p.job ? '💼 Trabajo' : '';
    if (p.id === 'park') sub = `👫 Hoy está ${todaysFriend(S).name}`;
    if (p.id === 'icecream') sub = '🍦 8 🪙';
    if (p.id === 'pets') sub = S.pet ? `🐾 ${S.pet.name}` : 'Adopta';
    const b = el('button', { className: 'town-place' },
      el('span', { className: 'town-roof' }),
      el('span', { className: 'town-wall' }, el('span', { className: 'town-emoji', textContent: p.emoji })),
      el('span', { className: 'town-name', textContent: p.name }),
      sub ? el('span', { className: 'town-sub', textContent: sub }) : null);
    b.querySelector('.town-wall').style.background = p.color;
    b.onclick = () => goPlace(p);
    return b;
  }));
}

function goPlace(p) {
  tone(800, 0.06, 'triangle');
  if (p.id === 'home') { A.home(); return; }
  if (p.id === 'furniture') { A.shop('dormir'); return; }
  if (p.id === 'clothes') { A.shop('ropa'); return; }
  if (p.id === 'super') { A.shop('super'); return; }
  if (p.job) { A.job(p.id); return; }
  A.pass(15, {});
  if (A.late()) return;
  openPlace(p);
}

// ---------- sitios ----------
function openPlace(p) {
  stopPlace();
  P = { place: p, canvas: $('#place-canvas'), t: 0, anim: null, last: performance.now(), busy: false, toastT: 0 };
  $('#place-title').textContent = `${p.emoji} ${p.name}`;
  $('#place-back').onclick = () => { stopPlace(); renderTown(); show('life-town'); };
  if (p.id === 'park') { A.goal('park'); A.ev('park'); }
  show('life-place');
  renderActions();
  resizePlace();
  P.raf = requestAnimationFrame(loop);
}

export function stopPlace() {
  if (P) cancelAnimationFrame(P.raf);
  P = null;
}

function resizePlace() {
  const st = $('#place-stage');
  const r = st.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  P.W = r.width;
  P.H = r.height;
  P.dpr = dpr;
  P.canvas.width = Math.round(r.width * dpr);
  P.canvas.height = Math.round(r.height * dpr);
}

function placeToast(text) {
  const t = $('#place-toast');
  t.textContent = text;
  t.hidden = false;
  if (P) P.toastT = 3;
}

function actionsFor(id) {
  const S = A.S;
  const f = todaysFriend(S);
  const pet = S.pet;
  const lvl = (k) => skillLevel(S.skills[k]);
  const L = [];
  if (id === 'park') {
    L.push({ emoji: '🛝', label: 'Jugar en los columpios', mins: 30, gains: { fun: 30, energy: -5 }, skill: ['sport', 8], anim: 'swing', icon: '😆' });
    L.push({ emoji: '⚽', label: 'Jugar a la pelota', mins: 30, gains: { fun: 25, energy: -6 }, skill: ['sport', 10], anim: 'bounce', icon: '⚽' });
    L.push({ emoji: '💬', label: `Charlar con ${f.name}`, mins: 30, gains: { social: 40, fun: 10 }, friend: [f.id, 12], anim: 'talk', icon: '💬' });
    if (lvl('music') >= 2) L.push({ emoji: '🎹', label: `Dar un concierto (+${8 * lvl('music')} 🪙)`, mins: 40, gains: { fun: 10 }, earn: 8 * lvl('music'), skill: ['music', 5], anim: 'dance', icon: '🎵' });
    if (pet) L.push({ emoji: PETS[pet.kind].emoji, label: `Pasear a ${pet.name}`, mins: 30, gains: { fun: 15, energy: -4 }, petLove: 30, skill: ['sport', 5], anim: 'walk', icon: '🐾' });
  } else if (id === 'icecream') {
    L.push({ emoji: '🍦', label: 'Tomar un helado (8 🪙)', cost: 8, mins: 15, gains: { hunger: 15, fun: 20 }, anim: 'eat', icon: '😋', ev: 'icecream' });
    L.push({ emoji: '🍨', label: `Invitar a ${f.name} (16 🪙)`, cost: 16, mins: 30, gains: { hunger: 15, fun: 15, social: 35 }, friend: [f.id, 15], anim: 'eat', icon: '🍨', ev: 'icecream' });
  } else if (id === 'library') {
    L.push({ emoji: '📖', label: 'Leer un cuento', mins: 45, gains: { fun: 20 }, skill: ['reading', 12], anim: 'read', icon: '📖' });
    L.push({ emoji: '🍳', label: 'Leer un libro de cocina', mins: 30, gains: { fun: 5 }, skill: ['cooking', 12], anim: 'read', icon: '🍳' });
    L.push({ emoji: '🎵', label: 'Leer un libro de música', mins: 30, gains: { fun: 5 }, skill: ['music', 12], anim: 'read', icon: '🎵' });
    L.push({ emoji: '🎨', label: 'Leer un libro de pintura', mins: 30, gains: { fun: 5 }, skill: ['art', 12], anim: 'read', icon: '🎨' });
  } else if (id === 'pets') {
    if (!pet) {
      for (const [k, p] of Object.entries(PETS)) L.push({ emoji: p.emoji, label: `Adoptar un ${p.name.toLowerCase()} (${p.price} 🪙)`, adopt: k });
    } else {
      L.push({ emoji: '🛁', label: `Bañar a ${pet.name} (5 🪙)`, cost: 5, mins: 20, gains: { fun: 10 }, petLove: 20, anim: 'talk', icon: '🫧' });
    }
    L.push({ emoji: '🦴', label: 'Comida de mascota ×5 (10 🪙)', cost: 10, mins: 5, gains: {}, petfood: 5, icon: '🦴' });
  }
  return L;
}

function renderActions() {
  hud('place');
  const box = $('#place-actions');
  box.replaceChildren(...actionsFor(P.place.id).map((a) => {
    const b = el('button', { className: 'place-btn' }, el('span', { className: 'lm-emoji', textContent: a.emoji }), el('span', { textContent: a.label }));
    b.onclick = () => doAction(a);
    b.disabled = P.busy;
    return b;
  }), el('button', { className: 'place-btn back', textContent: '🗺️ Volver al barrio', onclick: () => { stopPlace(); renderTown(); show('life-town'); } }));
}

async function doAction(a) {
  if (!P || P.busy) return;
  const S = A.S;
  if (a.adopt) { await adopt(a.adopt); return; }
  if (a.cost && !A.spend(a.cost)) { placeToast('🪙 No tienes bastantes monedas'); sfx.wrong(); return; }
  P.busy = true;
  P.anim = a.anim || 'talk';
  P.icon = a.icon;
  P.withFriend = !!a.friend;
  renderActions();
  tone(700, 0.08, 'triangle');
  await new Promise((r) => setTimeout(r, 2200));
  if (!P) return;
  P.busy = false;
  P.anim = null;
  P.icon = null;
  A.pass(a.mins || 5, a.gains || {});
  let msg = '😄 ¡Qué bien!';
  if (a.skill) A.skill(a.skill[0], a.skill[1]);
  if (a.ev) A.ev(a.ev);
  if (a.friend) { A.friendUp(a.friend[0], a.friend[1]); msg = `💬 ¡Qué bien lo has pasado con ${friendById(a.friend[0]).name}!`; }
  if (a.earn) { A.earn(a.earn); msg = `👏 ¡Bravo! Has ganado ${a.earn} 🪙`; }
  if (a.petLove && S.pet) { S.pet.love = Math.min(100, S.pet.love + a.petLove); S.pet.food = Math.max(0, S.pet.food - 8); msg = `🐾 ¡A ${S.pet.name} le ha encantado!`; }
  if (a.petfood) { S.pantry.petfood = (S.pantry.petfood || 0) + a.petfood; msg = `🦴 Tienes ${S.pantry.petfood} raciones de comida de mascota`; }
  sfx.good();
  placeToast(msg);
  A.save();
  if (A.late()) return;
  renderActions();
}

async function adopt(kind) {
  const p = PETS[kind];
  if (A.S.money < p.price) { placeToast('🪙 No tienes bastantes monedas'); sfx.wrong(); return; }
  const suggestion = p.names[Math.floor(Math.random() * p.names.length)];
  const name = await A.askName(`¿Cómo se va a llamar tu ${p.name.toLowerCase()}?`, suggestion);
  if (name == null || !P) return;
  A.spend(p.price);
  A.S.pet = { kind, name: name || suggestion, food: 90, love: 70 };
  A.S.pantry.petfood = (A.S.pantry.petfood || 0) + 5;
  A.goal('pet');
  A.save();
  sfx.win();
  placeToast(`${p.emoji} ¡${A.S.pet.name} ya vive contigo!`);
  renderActions();
}

// ---------- dibujo del sitio ----------
const SCENES = {
  park: { sky: ['#81d4fa', '#e1f5fe'], ground: '#9ccc65', deco: [['🌳', 0.08, 0.62, 1.6], ['🌳', 0.92, 0.6, 1.8], ['🛝', 0.8, 0.72, 1.2], ['🌼', 0.2, 0.86, 0.4], ['🌷', 0.55, 0.9, 0.4], ['☁️', 0.3, 0.15, 0.8], ['🦋', 0.6, 0.3, 0.4]] },
  icecream: { sky: ['#fce4ec', '#f8bbd0'], ground: '#f48fb1', deco: [['🍦', 0.15, 0.35, 1], ['🍨', 0.85, 0.35, 1], ['🧁', 0.5, 0.2, 0.7], ['🍓', 0.3, 0.18, 0.5], ['🍫', 0.7, 0.18, 0.5]] },
  library: { sky: ['#ede7f6', '#d1c4e9'], ground: '#a1887f', deco: [['📚', 0.1, 0.35, 1.1], ['📚', 0.9, 0.35, 1.1], ['📖', 0.5, 0.18, 0.7], ['🪴', 0.75, 0.7, 0.9], ['🕯️', 0.25, 0.68, 0.6]] },
  pets: { sky: ['#fff8e1', '#ffe082'], ground: '#d7ccc8', deco: [['🐶', 0.12, 0.4, 0.9], ['🐱', 0.88, 0.4, 0.9], ['🐰', 0.5, 0.25, 0.7], ['🐟', 0.3, 0.22, 0.6], ['🦜', 0.7, 0.22, 0.6], ['🦴', 0.2, 0.85, 0.5]] },
};

function loop(now) {
  if (!P) return;
  P.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - P.last) / 1000);
  P.last = now;
  if (!$('#screen-life-place').classList.contains('active')) return;
  P.t += dt;
  if (P.toastT > 0) { P.toastT -= dt; if (P.toastT <= 0) $('#place-toast').hidden = true; }
  const r = $('#place-stage').getBoundingClientRect();
  if (Math.abs(r.width - P.W) > 1 || Math.abs(r.height - P.H) > 1) resizePlace();
  drawPlace();
}

function emoji(g, ch, x, y, size, flip) {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.font = `${size}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, 0, 0);
  g.restore();
}

function drawPlace() {
  const { W, H, dpr } = P;
  const g = P.canvas.getContext('2d');
  const sc = SCENES[P.place.id];
  const S = A.S;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, sc.sky[0]);
  sky.addColorStop(1, sc.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const gy = H * 0.68;
  g.fillStyle = sc.ground;
  g.fillRect(0, gy, W, H - gy);
  const U = Math.min(W / 8, H / 4.5);
  for (const [ch, x, y, s] of sc.deco) emoji(g, ch, x * W, y * H, U * s);
  const ch = P.anim;
  const t = P.t;
  const baseY = H * 0.9;
  const h = Math.min(H * 0.62, U * 2.4);
  const meX = W * (P.place.id === 'park' || P.withFriend ? 0.38 : 0.5);
  let y = baseY;
  let pose = 'stand';
  let step = 0;
  if (ch === 'bounce' || ch === 'dance') { y -= Math.abs(Math.sin(t * 6)) * U * 0.35; pose = 'walk'; step = t * 8; }
  if (ch === 'walk') { pose = 'walk'; step = t * 10; }
  if (ch === 'swing') {
    g.save();
    g.translate(meX, H * 0.25);
    g.rotate(Math.sin(t * 3) * 0.35);
    g.strokeStyle = '#6d4c41'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-U * 0.4, 0); g.lineTo(-U * 0.4, baseY - H * 0.25 - h * 0.3); g.moveTo(U * 0.4, 0); g.lineTo(U * 0.4, baseY - H * 0.25 - h * 0.3); g.stroke();
    drawAvatar(g, S.av, 0, baseY - H * 0.25, h, { pose: 'sit', mood: 'happy' });
    g.restore();
  } else {
    drawAvatar(g, S.av, meX, y, h, {
      pose, step, mood: 'happy', blink: (t % 3.2) < 0.12,
      mouth: (ch === 'talk' || ch === 'eat') && Math.floor(t * 5) % 2 ? 'open' : undefined,
      hold: ch === 'read' ? '📖' : ch === 'eat' ? '🍦' : null,
    });
  }
  if (P.place.id === 'park' || P.withFriend) {
    const f = todaysFriend(S);
    const fy = baseY - (ch === 'dance' || ch === 'bounce' ? Math.abs(Math.sin(t * 6 + 1)) * U * 0.3 : 0);
    drawAvatar(g, f.av, W * 0.66, fy, h * 0.97, { pose: ch === 'bounce' || ch === 'dance' ? 'walk' : 'stand', step: t * 8, mood: 'happy', blink: (t % 2.7) < 0.12, mouth: ch === 'talk' && Math.floor(t * 4 + 1) % 2 ? 'open' : undefined, hold: ch === 'eat' ? '🍨' : null });
    g.font = `800 ${U * 0.28}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(43,35,64,0.8)';
    g.fillText(f.name, W * 0.66, baseY + U * 0.25);
  }
  if (S.pet && (P.place.id === 'park' || P.place.id === 'pets')) {
    const px = ch === 'walk' ? meX - U * 1.0 + Math.sin(t * 2) * U * 0.2 : W * 0.18;
    emoji(g, PETS[S.pet.kind].emoji, px, baseY - U * 0.35 - Math.abs(Math.sin(t * 8)) * U * 0.1 * (ch === 'walk' ? 1 : 0), U * 0.8, true);
  }
  if (P.icon) {
    const bx = meX + U * 0.6;
    const by = baseY - h - U * 0.3;
    g.fillStyle = '#fff';
    g.beginPath();
    if (g.roundRect) g.roundRect(bx - U * 0.4, by - U * 0.35, U * 0.8, U * 0.7, U * 0.35); else g.rect(bx - U * 0.4, by - U * 0.35, U * 0.8, U * 0.7);
    g.fill();
    emoji(g, P.icon, bx, by, U * 0.45);
  }
  if (ch === 'talk') {
    const k = Math.floor(t * 1.5) % 2;
    emoji(g, '💬', (k ? W * 0.66 : meX) + U * 0.4, baseY - h - U * 0.1, U * 0.4);
  }
}

// ---------- diario ----------
export async function openDiary(api) {
  A = api;
  const album = await A.album();
  const S = A.S;
  $('#diary-back').onclick = () => A.home(true);
  const body = $('#diary-body');
  const sec = (title) => el('h3', { className: 'section-title', textContent: title });
  // habilidades
  const skills = el('div', { className: 'diary-list' }, ...SKILLS.map((s) => {
    const xp = S.skills[s.id] || 0;
    const lv = skillLevel(xp);
    const pct = lv >= 10 ? 100 : Math.round(((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
    const bar = el('span', { className: 'need-bar' }, el('span', { className: 'need-fill' }));
    bar.firstChild.style.width = `${pct}%`;
    bar.firstChild.style.background = '#ab47bc';
    return el('div', { className: 'diary-row' }, el('span', { className: 'need-emoji', textContent: s.emoji }),
      el('span', { className: 'diary-mid' }, el('b', { textContent: `${s.name} · nivel ${lv}` }), bar));
  }));
  // amigos
  const friends = el('div', { className: 'diary-friends' }, ...FRIENDS.map((f) => {
    const v = S.friends[f.id] || 0;
    const c = el('canvas', { className: 'diary-face' });
    c.width = 120; c.height = 120;
    const g = c.getContext('2d');
    drawAvatar(g, f.av, 60, 190, 190, { mood: 'happy' });
    return el('div', { className: 'diary-friend' }, c, el('b', { textContent: f.name }), el('span', { className: 'diary-hearts', textContent: hearts(v) }), el('span', { className: 'shop-owned', textContent: friendWord(v) }));
  }));
  // mascota
  const pet = S.pet
    ? el('div', { className: 'diary-row' }, el('span', { className: 'diary-pet', textContent: PETS[S.pet.kind].emoji }),
      el('span', { className: 'diary-mid' }, el('b', { textContent: S.pet.name }), el('span', { className: 'shop-owned', textContent: `🍖 ${Math.round(S.pet.food)}% · ❤️ ${Math.round(S.pet.love)}%` })))
    : el('p', { className: 'hint', textContent: 'Aún no tienes mascota. Adopta una en la tienda de Mascotas del barrio 🐾' });
  // objetivos
  const shown = GOALS.filter((g) => !g.season || S.goals[g.id] || xmasInfo().on);
  const done = shown.filter((g) => S.goals[g.id]).length;
  const goals = el('div', { className: 'diary-list' }, ...shown.map((g) => el('div', { className: `diary-goal ${S.goals[g.id] ? 'done' : ''}` },
    el('span', { className: 'diary-check', textContent: S.goals[g.id] ? '✅' : '⬜' }),
    el('span', { className: 'need-emoji', textContent: g.emoji }),
    el('span', { className: 'diary-mid', textContent: g.name }),
    el('span', { className: 'diary-reward', textContent: `+${g.reward} 🪙` }))));
  const help = el('button', { className: 'big-btn primary diary-help', textContent: '❓ Cómo se juega (con voz)' });
  help.onclick = () => A.tutorial();
  const mini = el('button', { className: 'big-btn diary-help', textContent: `🎮 Minijuegos al cocinar, ducharse…: ${A.minis() ? 'Sí' : 'No'}` });
  mini.onclick = () => { const on = A.toggleMinis(); mini.textContent = `🎮 Minijuegos al cocinar, ducharse…: ${on ? 'Sí' : 'No'}`; };
  const easy = el('button', { className: 'big-btn diary-help', textContent: `👶 Modo peque (todo baja más despacio): ${A.easy() ? 'Sí' : 'No'}` });
  easy.onclick = () => { const on = A.toggleEasy(); easy.textContent = `👶 Modo peque (todo baja más despacio): ${on ? 'Sí' : 'No'}`; };
  const photos = album.length
    ? el('div', { className: 'diary-album' }, ...album.map((ph) => {
      const im = el('img', { className: 'diary-photo', src: ph.data, alt: `Foto del día ${ph.day}` });
      im.onclick = () => viewPhoto(ph);
      return im;
    }))
    : el('p', { className: 'hint', textContent: 'Aún no hay fotos. Toca 📸 en tu casa para hacer una.' });
  body.replaceChildren(help, mini, easy, sec(`📸 Álbum de fotos (${album.length})`), photos, sec(`🌟 Álbum de pegatinas (${stickerCount(S)} de ${STICKERS.length})`), albumView(S), sec(`🏆 Objetivos (${done} de ${shown.length})`), goals, sec('🌟 Habilidades'), skills, sec('👫 Amigos'), friends, sec('🐾 Mascota'), pet);
  show('life-diary');
  body.scrollTop = 0;
}

function viewPhoto(ph) {
  const box = el('div', { className: 'photo-view' },
    el('img', { src: ph.data, alt: 'Foto' }),
    el('div', { className: 'photo-btns' },
      el('button', { className: 'big-btn', textContent: '🗑️ Borrar', onclick: async () => { await A.deletePhoto(ph.at); box.remove(); openDiary(A); } }),
      el('button', { className: 'big-btn primary', textContent: '✅ Cerrar', onclick: () => box.remove() })));
  document.body.append(box);
}

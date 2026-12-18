// Mi Vida: el barrio (sitios para visitar), amigos, mascotas, habilidades, objetivos y diario.
import { $, el, show, tone, sfx } from './common.js';
import { albumView, stickerCount, STICKERS } from './life-stickers.js';
import { xmasInfo } from './life-xmas.js';
import { drawAvatar, seededAvatar } from './life-avatar.js';
import { openMini } from './life-mini.js';
import * as PL from './life-places.js';
import * as WORLD from './life-world.js';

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

// art: «un» o «una»; slow: anda despacio; size: tamaño del dibujo; magic: deja chispitas
export const PETS = {
  dog: { emoji: '🐕', name: 'Perro', price: 150, names: ['Toby', 'Rocky', 'Lucas', 'Nala', 'Bobby'] },
  cat: { emoji: '🐈', name: 'Gato', price: 120, names: ['Misi', 'Garfio', 'Luna', 'Nube', 'Bigotes'] },
  bunny: { emoji: '🐇', name: 'Conejo', price: 80, names: ['Copito', 'Tambor', 'Pompón', 'Nieve'] },
  hamster: { emoji: '🐹', name: 'Hámster', price: 60, size: 0.7, names: ['Bolita', 'Cacahuete', 'Pipas', 'Quesito'] },
  chick: { emoji: '🐥', name: 'Pollito', price: 50, size: 0.7, names: ['Pío', 'Kiko', 'Plumi', 'Limón'] },
  turtle: { emoji: '🐢', name: 'Tortuga', art: 'una', price: 70, slow: true, size: 0.8, names: ['Lechuga', 'Turbo', 'Pepa', 'Tortu'] },
  pig: { emoji: '🐖', name: 'Cerdito', price: 110, names: ['Rosita', 'Trufa', 'Morrito', 'Panceta'] },
  parrot: { emoji: '🦜', name: 'Loro', price: 160, size: 0.85, names: ['Kiwi', 'Mango', 'Lorito', 'Pirata'] },
  pony: { emoji: '🐎', name: 'Poni', price: 400, size: 1.25, names: ['Canela', 'Rayo', 'Galleta', 'Estrella'] },
  unicorn: { emoji: '🦄', name: 'Unicornio mágico', price: 1500, magic: true, size: 1.1, names: ['Arcoíris', 'Brillo', 'Purpurina', 'Lucero'] },
  dragon: { emoji: '🐉', name: 'Dragón bebé', price: 1500, magic: true, size: 1.1, names: ['Chispa', 'Fueguito', 'Escamas', 'Trueno'] },
};
export const MAX_PETS = 4;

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
  { id: 'bday', emoji: '🎂', name: 'Celebra tu cumpleaños', reward: 40 },
  { id: 'baby', emoji: '👶', name: 'Recibe a tu hermanito de la cigüeña', reward: 60 },
  { id: 'pets3', emoji: '🐾', name: 'Ten 3 mascotas', reward: 100 },
  { id: 'grow', emoji: '📏', name: 'Crece y cambia de edad', reward: 100 },
  { id: 'babygrow', emoji: '🧒', name: 'Cuida a tu hermanito hasta que sea peque', reward: 150 },
  { id: 'magicpet', emoji: '🦄', name: 'Adopta una mascota mágica', reward: 150 },
  { id: 'school', emoji: '🏫', name: 'Ve al colegio', reward: 20 },
  { id: 'beach', emoji: '🏖️', name: 'Ve a la playa', reward: 20 },
  { id: 'zoo', emoji: '🦁', name: 'Visita el zoo', reward: 30 },
  { id: 'cinema', emoji: '🎬', name: 'Ve al cine', reward: 30 },
  { id: 'harvest', emoji: '🧺', name: 'Recoge tu primera cosecha', reward: 30 },
  { id: 'recipe', emoji: '📖', name: 'Cocina una receta del huerto', reward: 40 },
  { id: 'recipesall', emoji: '👩‍🍳', name: 'Cocina las 8 recetas del huerto', reward: 300 },
  { id: 'story', emoji: '📜', name: 'Termina toda tu historia', reward: 500 },
  { id: 'kingdom', emoji: '🏰', name: 'Viaja al Reino mágico', reward: 40 },
  { id: 'ball', emoji: '💃', name: 'Baila en el baile real', reward: 50 },
  { id: 'ball3', emoji: '🌟', name: 'Saca 3 estrellas en el baile real', reward: 120 },
  { id: 'design', emoji: '👗', name: 'Diseña tu ropa de gala', reward: 50 },
  { id: 'ride', emoji: '🦄', name: 'Vuela en unicornio o en dragón', reward: 50 },
  { id: 'cakeshop', emoji: '🎂', name: 'Visita el Taller de tartas', reward: 20 },
  { id: 'cake', emoji: '🍰', name: 'Decora una tarta', reward: 30 },
  { id: 'cake3', emoji: '⭐', name: 'Haz una tarta de 3 estrellas', reward: 50 },
  { id: 'salon', emoji: '💄', name: 'Visita el Salón de belleza', reward: 20 },
  { id: 'makeover', emoji: '💇', name: 'Cámbiate el look en el salón', reward: 30 },
  { id: 'runway', emoji: '👠', name: 'Desfila en la pasarela', reward: 40 },
  { id: 'runway3', emoji: '👑', name: 'Saca 3 estrellas en el desfile', reward: 60 },
  { id: 'animals5', emoji: '🐾', name: 'Saluda a 5 animales distintos en el barrio', reward: 40 },
  { id: 'animals12', emoji: '📒', name: 'Saluda a 12 animales distintos en el barrio', reward: 100 },
  { id: 'view3d', emoji: '🧊', name: 'Mira tu casa en 3D', reward: 30 },
  { id: 'hideseek', emoji: '🙈', name: 'Encuentra a alguien jugando al escondite', reward: 30 },
  { id: 'hunt5', emoji: '🔎', name: 'Encuentra los 5 tesoros escondidos de un día', reward: 60 },
  { id: 'tricks', emoji: '🎪', name: 'Enséñale un truco a tu mascota', reward: 30 },
  { id: 'tricks4', emoji: '🏅', name: 'Tu mascota sabe los 4 trucos', reward: 80 },
  { id: 'snowfight', emoji: '⛄', name: 'Juega una guerra de bolas de nieve o globos', reward: 20 },
  { id: 'snowfight3', emoji: '🎯', name: 'Saca 3 estrellas en la guerra de bolas', reward: 50 },
  { id: 'stories3', emoji: '📖', name: 'Escucha 3 cuentos distintos antes de dormir', reward: 40 },
  { id: 'storiesall', emoji: '📚', name: 'Escucha los 6 cuentos', reward: 80 },
  { id: 'treedeco', emoji: '🎄', name: 'Decora el árbol de Navidad', reward: 30, season: true },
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
  { id: 'xmasletter', emoji: '✉️', name: 'Escribe la carta a Papá Noel y los Reyes', reward: 40, season: true },
];

const PLACES = [
  { id: 'home', name: 'Mi casa', emoji: '🏠', color: '#ffcc80' },
  { id: 'kingdom', name: 'Reino mágico', emoji: '🏰', color: '#f8bbd0' },
  { id: 'beauty', name: 'Salón de belleza', emoji: '💄', color: '#e1bee7' },
  { id: 'cakes', name: 'Taller de tartas', emoji: '🎂', color: '#ffe0b2' },
  { id: 'park', name: 'Parque', emoji: '🌳', color: '#a5d6a7' },
  { id: 'school', name: 'Colegio', emoji: '🏫', color: '#90caf9' },
  { id: 'beach', name: 'Playa', emoji: '🏖️', color: '#ffe082' },
  { id: 'zoo', name: 'Zoo', emoji: '🦁', color: '#c5e1a5' },
  { id: 'cinema', name: 'Cine', emoji: '🎬', color: '#ce93d8' },
  { id: 'veg', name: 'Mi huerto', emoji: '🌱', color: '#aed581' },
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
  $('#town-back').onclick = () => { WORLD.stopWorld(); A.home(); };
  renderTown();
  show('life-town');
}

function hud(prefix) {
  $(`#${prefix}-clock`).textContent = A.clockText();
  $(`#${prefix}-money`).textContent = `🪙 ${A.S.money}`;
}

function placeSub(p) {
  const S = A.S;
  let sub = p.job ? '💼 Trabajo' : '';
  if (p.id === 'park') sub = `👫 Hoy está ${todaysFriend(S).name}`;
  if (p.id === 'icecream') sub = '🍦 8 🪙';
  if (p.id === 'pets') sub = S.pet ? `🐾 ${S.pet.name}` : 'Adopta';
  if (p.id === 'school') sub = '🕗 De 8 a 17';
  if (p.id === 'kingdom') sub = '✨ ¡En carroza!';
  if (p.id === 'beauty') sub = '💇 Peinados y desfile';
  if (p.id === 'cakes') sub = '🍓 ¡Decora y come!';
  if (p.id === 'zoo') sub = '🎟️ 10 🪙';
  if (p.id === 'cinema') sub = '🍿 Pelis';
  if (p.id === 'veg') {
    const v = PL.vegInit(S);
    const ready = v.plots.filter((x) => x && PL.plotProgress(x, S) >= 1).length;
    const grow = v.plots.filter((x) => x && PL.plotProgress(x, S) < 1).length;
    sub = ready ? `🧺 ¡${ready} para recoger!` : grow ? `🌱 ${grow} creciendo` : '🌱 Planta semillas';
  }
  return sub;
}

function renderTown() {
  hud('town');
  const S = A.S;
  const season = A.season();
  const sb = $('#town-season');
  sb.textContent = innerWidth < 500 ? `${season.emoji}${A.seasonAuto() ? '' : '🔁'}` : `${season.emoji} ${season.name}${A.seasonAuto() ? '' : ' 🔁'}`;
  sb.title = season.name;
  sb.onclick = () => {
    const ns = A.nextSeason();
    [784, 988, 1175].forEach((f, i) => tone(f, 0.1, 'triangle', i * 0.08, 0.05));
    A.note(A.seasonAuto() ? `📅 Estación del calendario: ${ns.emoji} ${ns.name}` : `${ns.emoji} ¡Ahora es ${ns.name.toLowerCase()} en tu mundo!`);
    renderTown();
  };
  const map = $('#town-map');
  const places = PLACES.map((p) => ({ ...p, sub: placeSub(p) }));
  const world = el('div', { id: 'town-world', className: 'town-world' });
  const chips = el('div', { className: 'town-chips' }, ...places.map((p) => {
    const b = el('button', { className: 'town-place' },
      el('span', { className: 'town-emoji', textContent: p.emoji }),
      el('span', { className: 'town-name', textContent: p.name }));
    b.style.setProperty('--c', p.color);
    b.onclick = () => { if (!WORLD.walkToPlace(p)) goPlace(p); };
    return b;
  }));
  map.replaceChildren(world, chips);
  WORLD.startWorld(world, {
    places, S, season, weather: A.weather(), hour: A.hour,
    friends: [todaysFriend(S), todaysFriend(S, 1)],
    onEnter: (p) => goPlace(p),
    onAnimal: (kind) => A.animal(kind),
    onFriend: (f) => A.friendHi(f),
  });
}

function goPlace(p) {
  tone(800, 0.06, 'triangle');
  if (p.id === 'school') {
    const h = A.hour();
    if (h < 8 || h >= 17) { A.note('🏫 El cole está cerrado. Abre de 8:00 a 17:00'); return; }
  }
  WORLD.stopWorld();
  if (p.id === 'home') { A.home(); return; }
  if (p.id === 'kingdom') { A.kingdom(() => { if (!A.late()) renderTown(); }); return; }
  if (p.id === 'beauty' || p.id === 'cakes') { A.studio(p.id === 'cakes' ? 'cake' : 'beauty', () => { if (!A.late()) renderTown(); }); return; }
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
  $('#place-toast').hidden = true; // el aviso del sitio anterior no se queda
  $('#place-back').onclick = () => { stopPlace(); renderTown(); show('life-town'); };
  if (p.id === 'park') { A.goal('park'); A.ev('park'); }
  if (['school', 'beach', 'zoo', 'cinema'].includes(p.id)) { A.goal(p.id); A.ev(p.id); }
  if (p.id === 'veg') { PL.vegInit(A.S); P.mode = null; }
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

// musiquita alegre durante la peli (nota a nota, así se para si sales)
const FILM_MEL = [523, 659, 784, 659, 698, 880, 784, 659, 587, 698, 659, 523];
function filmMusic() {
  const f = P?.film;
  if (!f) return;
  const k = Math.floor((P.t - f.t0) / 0.5);
  if (k !== f.k && k < (f.len - 2.5) / 0.5) { f.k = k; tone(FILM_MEL[k % FILM_MEL.length], 0.3, 'triangle', 0, 0.035); }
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
    if (pet) L.push({ emoji: PETS[pet.kind].emoji, label: S.pets.length > 1 ? 'Pasear con tus mascotas' : `Pasear a ${pet.name}`, mins: 30, gains: { fun: 15, energy: -4 }, petLove: 30, skill: ['sport', 5], anim: 'walk', icon: '🐾' });
  } else if (id === 'school') {
    L.push({ emoji: '📐', label: 'Clase de mates', mins: 60, gains: { fun: 5 }, skill: ['reading', 6], mini: 'math', reward: 4, anim: 'read', icon: '📐', ev: 'class' });
    L.push({ emoji: '🔤', label: 'Clase de lengua', mins: 60, gains: { fun: 5 }, skill: ['reading', 10], mini: 'words', reward: 4, anim: 'read', icon: '🔤', ev: 'class' });
    L.push({ emoji: '🎨', label: 'Clase de plástica', mins: 45, gains: { fun: 20 }, skill: ['art', 10], anim: 'talk', icon: '🎨', ev: 'class' });
    L.push({ emoji: '🎵', label: 'Clase de música', mins: 45, gains: { fun: 20 }, skill: ['music', 10], anim: 'dance', icon: '🎵', ev: 'class' });
    L.push({ emoji: '⚽', label: `Recreo con ${f.name}`, mins: 30, gains: { fun: 25, social: 35, energy: -4 }, friend: [f.id, 10], skill: ['sport', 5], anim: 'bounce', icon: '⚽' });
    L.push({ emoji: '🍎', label: 'Comer en el comedor', mins: 30, gains: { hunger: 60, social: 10 }, anim: 'eat', icon: '😋' });
  } else if (id === 'beach') {
    L.push({ emoji: '🐚', label: 'Buscar conchas', mins: 30, gains: { fun: 20 }, mini: 'shells', reward: 3, stickerOn3: 'animales', anim: 'walk', icon: '🐚' });
    L.push({ emoji: '🏰', label: 'Hacer un castillo de arena', mins: 40, gains: { fun: 35 }, skill: ['art', 6], anim: 'build', icon: '🏰' });
    L.push({ emoji: '🌊', label: 'Bañarse en el mar', mins: 30, gains: { fun: 30, hygiene: 10, energy: -5 }, skill: ['sport', 6], anim: 'bounce', icon: '💦' });
    L.push({ emoji: '🏐', label: `Jugar al voley con ${f.name}`, mins: 30, gains: { fun: 25, social: 35, energy: -5 }, friend: [f.id, 10], anim: 'bounce', icon: '🏐' });
    L.push({ emoji: '🍉', label: 'Merendar sandía (5 🪙)', cost: 5, mins: 15, gains: { hunger: 25, fun: 10 }, anim: 'eat', icon: '🍉' });
  } else if (id === 'zoo') {
    L.push({ emoji: '🐵', label: 'Dar de comer a los animales (10 🪙)', cost: 10, mins: 40, gains: { fun: 25 }, mini: 'zoo', reward: 2, stickerOn3: 'animales', anim: 'walk', icon: '🍌' });
    L.push({ emoji: '🦒', label: 'Ver los animales (10 🪙)', cost: 10, mins: 60, gains: { fun: 40 }, anim: 'walk', icon: '😍' });
    L.push({ emoji: '🐧', label: 'Espectáculo de pingüinos (10 🪙)', cost: 10, mins: 30, gains: { fun: 40 }, anim: 'bounce', icon: '🐧' });
    L.push({ emoji: '📸', label: 'Foto con un animal (5 🪙)', cost: 5, mins: 10, gains: { fun: 10 }, sticker: 'animales', anim: 'talk', icon: '📸' });
  } else if (id === 'cinema') {
    for (const fm of PL.FILMS) L.push({ emoji: fm.emoji, label: `Ver «${fm.name}» (12 🪙)`, cost: 12, mins: 90, gains: { fun: 55, energy: 5 }, film: fm, anim: 'watch', ev: 'cinema' });
    L.push({ emoji: '🎟️', label: `Invitar a ${f.name} al cine (24 🪙)`, cost: 24, mins: 90, gains: { fun: 50, social: 45 }, friend: [f.id, 15], film: PL.FILMS[Math.floor(S.t / 1440) % PL.FILMS.length], anim: 'watch', ev: 'cinema' });
  } else if (id === 'veg') {
    const v = PL.vegInit(S);
    if (P?.mode?.plant != null) {
      const i = P.mode.plant;
      for (const [k, c] of Object.entries(PL.CROPS)) L.push({ emoji: c.emoji, label: `${c.name} (${c.price} 🪙 · ${c.hours} h)`, seed: [i, k], cost: c.price, mins: 10, anim: 'bounce', icon: '🌱' });
      L.push({ emoji: '↩️', label: 'Volver', back: true });
      return L;
    }
    const ready = v.plots.map((p, i) => [p, i]).filter(([p]) => p && PL.plotProgress(p, S) >= 1);
    if (ready.length > 1) L.push({ emoji: '🧺', label: `Recoger todo (${ready.map(([p]) => PL.CROPS[p.crop].emoji).join(' ')})`, harvest: ready.map(([, i]) => i), mins: 15, anim: 'bounce', icon: '🧺' });
    v.plots.forEach((p, i) => {
      if (!p) { L.push({ emoji: '🌱', label: `Plantar en el bancal ${i + 1}`, plant: i }); return; }
      const c = PL.CROPS[p.crop];
      const k = PL.plotProgress(p, S);
      if (k >= 1) L.push({ emoji: '🧺', label: `Recoger ${c.emoji} ×${c.yield} (bancal ${i + 1})`, harvest: [i], mins: 10, anim: 'bounce', icon: c.emoji });
      else if (!p.water) L.push({ emoji: '💧', label: `Regar ${c.emoji} (bancal ${i + 1} · ${Math.round(k * 100)}%)`, water: i, mins: 10, anim: 'walk', icon: '💧' });
      else L.push({ emoji: c.emoji, label: `${c.name} creciendo: ${Math.round(k * 100)}% 💧`, info: true });
    });
    if (v.plots.length < PL.PLOTS_MAX) L.push({ emoji: '➕', label: `Otro bancal (${PL.PLOT_PRICE} 🪙)`, expand: true, cost: PL.PLOT_PRICE, mins: 30, anim: 'bounce', icon: '🛠️' });
    L.push({ emoji: '🧺', label: `En casa tienes: ${PL.storeText(S)}`, info: true });
    L.push({ emoji: '📖', label: 'Con las verduras se cocinan recetas en la cocina de casa', info: true });
  } else if (id === 'icecream') {
    L.push({ emoji: '🍦', label: 'Tomar un helado (8 🪙)', cost: 8, mins: 15, gains: { hunger: 15, fun: 20 }, anim: 'eat', icon: '😋', ev: 'icecream' });
    L.push({ emoji: '🍨', label: `Invitar a ${f.name} (16 🪙)`, cost: 16, mins: 30, gains: { hunger: 15, fun: 15, social: 35 }, friend: [f.id, 15], anim: 'eat', icon: '🍨', ev: 'icecream' });
  } else if (id === 'library') {
    L.push({ emoji: '📖', label: 'Leer un cuento', mins: 45, gains: { fun: 20 }, skill: ['reading', 12], anim: 'read', icon: '📖' });
    L.push({ emoji: '🍳', label: 'Leer un libro de cocina', mins: 30, gains: { fun: 5 }, skill: ['cooking', 12], anim: 'read', icon: '🍳' });
    L.push({ emoji: '🎵', label: 'Leer un libro de música', mins: 30, gains: { fun: 5 }, skill: ['music', 12], anim: 'read', icon: '🎵' });
    L.push({ emoji: '🎨', label: 'Leer un libro de pintura', mins: 30, gains: { fun: 5 }, skill: ['art', 12], anim: 'read', icon: '🎨' });
  } else if (id === 'pets') {
    if (pet) {
      const n = S.pets.length;
      L.push({ emoji: '🛁', label: n > 1 ? `Bañar a tus ${n} mascotas (${5 * n} 🪙)` : `Bañar a ${pet.name} (5 🪙)`, cost: 5 * n, mins: 20, gains: { fun: 10 }, petLove: 20, anim: 'talk', icon: '🫧' });
    }
    if (S.pets.length < MAX_PETS) {
      for (const [k, p] of Object.entries(PETS)) L.push({ emoji: p.emoji, label: `Adoptar ${p.art || 'un'} ${p.name.toLowerCase()} (${p.price} 🪙)`, adopt: k });
    } else L.push({ emoji: '🏠', label: `Ya tienes ${MAX_PETS} mascotas. ¡La casa está llena!`, info: true });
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
  if (a.info) { placeToast(a.label); return; }
  if (a.adopt) { await adopt(a.adopt); return; }
  if (a.back) { P.mode = null; renderActions(); return; }
  if (a.plant != null) { P.mode = { plant: a.plant }; tone(800, 0.06, 'triangle'); renderActions(); return; }
  if (a.cost && !A.spend(a.cost)) { placeToast('🪙 No tienes bastantes monedas'); sfx.wrong(); return; }
  P.busy = true;
  P.anim = a.anim || 'talk';
  P.animT0 = P.t;
  P.icon = a.icon;
  P.withFriend = !!a.friend;
  if (a.film) P.film = { id: a.film.id, t0: P.t, len: a.film.len, k: -1 };
  renderActions();
  tone(700, 0.08, 'triangle');
  let stars = null;
  if (a.mini) stars = await new Promise((r) => { setTimeout(() => openMini(a.mini, { av: S.av, age: S.av.age, onDone: r }), 500); });
  else await new Promise((r) => setTimeout(r, a.film ? a.film.len * 1000 : 2200));
  if (!P) return;
  P.busy = false;
  P.anim = null;
  P.icon = null;
  P.film = null;
  A.pass(a.mins || 5, a.gains || {});
  let msg = '😄 ¡Qué bien!';
  if (stars != null && a.reward) {
    const n = a.reward * Math.max(1, stars);
    A.earn(n);
    msg = stars >= 3 ? `🌟 ¡Perfecto! Has ganado ${n} 🪙` : `👏 ¡Muy bien! Has ganado ${n} 🪙`;
    if (stars >= 3 && a.stickerOn3) setTimeout(() => A.sticker(a.stickerOn3), 600);
    if (stars >= 3) A.ev('star3');
  }
  if (a.sticker && Math.random() < 0.6) setTimeout(() => A.sticker(a.sticker), 600);
  if (a.film) msg = `🎬 ¡Qué peli tan chula! «${a.film.name}»`;
  // huerto
  const v = S.veg;
  if (a.seed) { const [i, k] = a.seed; v.plots[i] = { crop: k, at: S.t, water: false }; P.mode = null; msg = `🌱 ¡Has plantado ${PL.CROPS[k].name.toLowerCase()}! Riégala para que crezca antes`; }
  if (a.water != null && v.plots[a.water]) { v.plots[a.water].water = true; msg = '💧 ¡Regado! Ahora crece más rápido'; }
  if (a.expand) { v.plots.push(null); msg = '🛠️ ¡Tienes un bancal nuevo!'; }
  if (a.harvest) {
    const got = [];
    for (const i of a.harvest) {
      const p = v.plots[i];
      if (!p) continue;
      const c = PL.CROPS[p.crop];
      v.store[p.crop] = (v.store[p.crop] || 0) + c.yield;
      got.push(`${c.emoji}×${c.yield}`);
      v.plots[i] = null;
    }
    msg = `🧺 ¡Cosecha! ${got.join(' ')} · Cocina recetas en casa 📖`;
    A.goal('harvest');
    A.ev('harvest');
    A.skill('cooking', 3);
  }
  if (a.skill) A.skill(a.skill[0], a.skill[1]);
  if (a.ev) A.ev(a.ev);
  if (a.friend) { A.friendUp(a.friend[0], a.friend[1]); msg = `💬 ¡Qué bien lo has pasado con ${friendById(a.friend[0]).name}!`; }
  if (a.earn) { A.earn(a.earn); msg = `👏 ¡Bravo! Has ganado ${a.earn} 🪙`; }
  if (a.petLove && S.pet) {
    for (const p of S.pets) { p.love = Math.min(100, p.love + a.petLove); p.food = Math.max(0, p.food - 8); }
    msg = S.pets.length > 1 ? '🐾 ¡A tus mascotas les ha encantado!' : `🐾 ¡A ${S.pet.name} le ha encantado!`;
  }
  if (a.petfood) { S.pantry.petfood = (S.pantry.petfood || 0) + a.petfood; msg = `🦴 Tienes ${S.pantry.petfood} raciones de comida de mascota`; }
  sfx.good();
  placeToast(msg);
  A.save();
  if (A.late()) return;
  renderActions();
}

async function adopt(kind) {
  const p = PETS[kind];
  if (A.S.pets.length >= MAX_PETS) { placeToast(`🏠 Ya tienes ${MAX_PETS} mascotas`); return; }
  if (A.S.money < p.price) { placeToast('🪙 No tienes bastantes monedas'); sfx.wrong(); return; }
  const suggestion = p.names[Math.floor(Math.random() * p.names.length)];
  const name = await A.askName(`¿Cómo se va a llamar tu ${p.name.toLowerCase()}?`, suggestion);
  if (name == null || !P) return;
  if (A.S.pets.length >= MAX_PETS) return;
  A.spend(p.price);
  const np = { kind, name: name || suggestion, food: 90, love: 70 };
  A.S.pets.push(np);
  A.S.pet = np;
  A.S.pantry.petfood = (A.S.pantry.petfood || 0) + 5;
  A.goal('pet');
  if (A.S.pets.length >= 3) A.goal('pets3');
  if (p.magic) A.goal('magicpet');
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
  filmMusic();
  drawPlace();
}

function emoji(g, ch, x, y, size, flip) {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.font = `${size}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(ch, 0, 0);
  g.restore();
}

function drawPlace() {
  const { W, H, dpr } = P;
  const g = P.canvas.getContext('2d');
  const sc = SCENES[P.place.id];
  const S = A.S;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const U = Math.min(W / 8, H / 4.5);
  let look = {};
  if (sc) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, sc.sky[0]);
    sky.addColorStop(1, sc.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    const gy = H * 0.68;
    g.fillStyle = sc.ground;
    g.fillRect(0, gy, W, H - gy);
    for (const [ch, x, y, s] of sc.deco) emoji(g, ch, x * W, y * H, U * s);
  } else look = PL.drawScene(P.place.id, g, W, H, U, P.t, P, S) || {};
  const ch = P.anim;
  const t = P.t;
  const baseY = H * 0.9;
  const h = Math.min(H * 0.62, U * 2.4);
  const meX = W * (look.x ?? (P.place.id === 'park' || P.withFriend ? 0.38 : 0.5));
  let y = look.y ?? baseY;
  let pose = look.sit ? 'sit' : 'stand';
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
      pose, step, mood: 'happy', blink: (t % 3.2) < 0.12, dir: look.dir,
      mouth: (ch === 'talk' || ch === 'eat') && Math.floor(t * 5) % 2 ? 'open' : undefined,
      hold: look.hold || (ch === 'read' ? '📖' : ch === 'eat' ? '🍦' : ch === 'build' ? '🪣' : null),
    });
  }
  if (P.place.id === 'park' || P.withFriend) {
    const f = todaysFriend(S);
    const fy = (look.y ?? baseY) - (ch === 'dance' || ch === 'bounce' ? Math.abs(Math.sin(t * 6 + 1)) * U * 0.3 : 0);
    drawAvatar(g, f.av, W * 0.66, fy, h * 0.97, { dir: look.dir, pose: look.sit ? 'sit' : ch === 'bounce' || ch === 'dance' ? 'walk' : 'stand', step: t * 8, mood: 'happy', blink: (t % 2.7) < 0.12, mouth: ch === 'talk' && Math.floor(t * 4 + 1) % 2 ? 'open' : undefined, hold: ch === 'eat' ? '🍨' : null });
    g.font = `800 ${U * 0.28}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(43,35,64,0.8)';
    if (!look.front) g.fillText(f.name, W * 0.66, baseY + U * 0.25);
  }
  look.front?.();
  if (S.pet && (P.place.id === 'park' || P.place.id === 'pets')) {
    S.pets.forEach((sp, i) => {
      const px = (ch === 'walk' ? meX - U * 1.0 + Math.sin(t * 2 + i) * U * 0.2 : W * 0.18) - i * U * 0.55;
      emoji(g, PETS[sp.kind].emoji, px, baseY - U * 0.35 - Math.abs(Math.sin(t * 8 + i)) * U * 0.1 * (ch === 'walk' ? 1 : 0) + i * U * 0.08, U * 0.8 * (PETS[sp.kind].size || 1), true);
    });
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
  // mascotas
  const pet = S.pets?.length
    ? el('div', { className: 'diary-list' }, ...S.pets.map((sp) => el('div', { className: 'diary-row' }, el('span', { className: 'diary-pet', textContent: PETS[sp.kind].emoji }),
      el('span', { className: 'diary-mid' }, el('b', { textContent: `${sp.name} · ${PETS[sp.kind].name}` }), el('span', { className: 'shop-owned', textContent: `🍖 ${Math.round(sp.food)}% · ❤️ ${Math.round(sp.love)}%` })))))
    : el('p', { className: 'hint', textContent: 'Aún no tienes mascota. Adopta una en la tienda de Mascotas del barrio 🐾' });
  // familia: tu edad, el próximo cumpleaños y el hermanito
  const fam = A.family();
  const family = el('div', { className: 'diary-list' },
    el('div', { className: 'diary-row' }, el('span', { className: 'need-emoji', textContent: '🎂' }),
      el('span', { className: 'diary-mid' }, el('b', { textContent: `${S.av.name}: ${fam.age} años · ${fam.stage}` }), el('span', { className: 'shop-owned', textContent: fam.bdayIn === 0 ? '🎉 ¡Hoy es tu cumpleaños!' : `Próximo cumpleaños: en ${fam.bdayIn} ${fam.bdayIn === 1 ? 'día' : 'días'} (cada cumpleaños creces un poco)` }))),
    fam.baby
      ? el('div', { className: 'diary-row' }, el('span', { className: 'need-emoji', textContent: '👶' }),
        el('span', { className: 'diary-mid' }, el('b', { textContent: `${fam.baby.name} · ${fam.baby.stage}` }), el('span', { className: 'shop-owned', textContent: fam.baby.next ? `📏 Para crecer: ${fam.baby.pts} de ${fam.baby.next} cuidados ⭐` : '⭐ ¡Ya es peque y juega contigo!' })))
      : el('div', { className: 'diary-row' }, el('span', { className: 'need-emoji', textContent: '🐦' }),
        el('span', { className: 'diary-mid' }, el('b', { textContent: '¿Un hermanito?' }), el('span', { className: 'shop-owned', textContent: 'Pídeselo a la cigüeña con el 📱 teléfono' }))));
  // objetivos
  const shown = GOALS.filter((g) => !g.season || S.goals[g.id] || xmasInfo().on);
  const done = shown.filter((g) => S.goals[g.id]).length;
  const goals = el('div', { className: 'diary-list' }, ...shown.map((g) => el('div', { className: `diary-goal ${S.goals[g.id] ? 'done' : ''}` },
    el('span', { className: 'diary-check', textContent: S.goals[g.id] ? '✅' : '⬜' }),
    el('span', { className: 'need-emoji', textContent: g.emoji }),
    el('span', { className: 'diary-mid', textContent: g.name }),
    el('span', { className: 'diary-reward', textContent: `+${g.reward} 🪙` }))));
  // recetas del huerto
  const book = S.veg?.book || {};
  const recipes = el('div', { className: 'diary-list' }, ...PL.VEG_RECIPES.map((r) => el('div', { className: `diary-goal ${book[r.id] ? 'done' : ''}` },
    el('span', { className: 'diary-check', textContent: book[r.id] ? '✅' : '⬜' }),
    el('span', { className: 'need-emoji', textContent: r.emoji }),
    el('span', { className: 'diary-mid', textContent: `${r.name}: ${PL.needText(r)}` }),
    el('span', { className: 'diary-reward', textContent: book[r.id] ? `×${book[r.id]}` : '' }))));
  const cooked = PL.VEG_RECIPES.filter((r) => book[r.id]).length;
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
  body.replaceChildren(help, mini, easy, sec(`📸 Álbum de fotos (${album.length})`), photos, sec(`🌟 Álbum de pegatinas (${stickerCount(S)} de ${STICKERS.length})`), albumView(S), sec(`🏆 Objetivos (${done} de ${shown.length})`), goals, sec('🌟 Habilidades'), skills, sec('👫 Amigos'), friends, sec('👨‍👩‍👧 Familia'), family, sec(`📖 Recetas del huerto (${cooked} de ${PL.VEG_RECIPES.length})`), recipes, sec(`🐾 Mascotas (${S.pets?.length || 0} de ${MAX_PETS})`), pet);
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

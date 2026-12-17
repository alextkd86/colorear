import { HAIR_BOY, HAIR_GIRL, hairId, frontBack, frontCap, backHead, backOver, sideBehind, sideCap, setHairLook, flyaways } from './life-hair.js';
// Mi Vida: el personaje. Dibujado con canvas en "unidades" (0 = suelo, -100 = arriba de la cabeza).
// Proporciones de niño/niña de verdad, cuerpo distinto para chico y chica, manos con dedos, zapatos con forma,
// ropa con sombras y detalles. Se ve de frente, de espaldas y de lado, andando, de pie o sentado.
// Todo es original: formas sencillas, sin personajes conocidos.

export const SKINS = ['#ffe0cc', '#f6cba9', '#e8b38a', '#c98e62', '#9c6942', '#6b4429', '#fff1e6', '#d9a066', '#4a2c1a'];
// en el creador, de más clara a más oscura
export const SKINS_UI = ['#fff1e6', '#ffe0cc', '#f6cba9', '#e8b38a', '#d9a066', '#c98e62', '#9c6942', '#6b4429', '#4a2c1a'];
const BASE_SKINS = SKINS.slice(0, 6); // los vecinos siguen teniendo el mismo tono
export const HAIR_COLORS = ['#2a1c13', '#553521', '#8a5a2e', '#c4894a', '#e9c46f', '#c4532b', '#ef7fb4', '#8e6bd1', '#4a9ae6', '#3fbfa8', '#f3e0a8', '#7b2e22'];
const NATURAL_HAIR = ['#2a1c13', '#553521', '#8a5a2e', '#c4894a', '#e9c46f', '#c4532b', '#f3e0a8', '#7b2e22'];
export const EYE_COLORS = ['#5b3a29', '#2f7fd6', '#3f9a4f', '#8d6e63', '#7e57c2', '#212121', '#7f9bb0'];
export const CLOTH_COLORS = ['#ef5350', '#ff9800', '#ffd54f', '#66bb6a', '#26a69a', '#29b6f6', '#3949ab', '#ab47bc', '#f06292', '#ffffff', '#9e9e9e', '#37474f',
  '#4a6fa5', '#d7c4a3', '#8d6e63', '#ce93d8', '#80cbc4', '#f8bbd0', '#b71c1c', '#212121'];
export { HAIR_BOY, HAIR_GIRL, hairId } from './life-hair.js';
export const HAIR_STYLES = [...HAIR_BOY, ...HAIR_GIRL];
export const hairFor = (gender) => (gender === 'chico' ? HAIR_BOY : HAIR_GIRL);

// Ropa por separado para chico y chica
export const TOPS_BOY = [['camiseta', 'Camiseta'], ['polo', 'Polo'], ['larga', 'Manga larga'], ['sudadera', 'Sudadera'], ['camisa', 'Camisa de cuadros'], ['chaqueta', 'Chaqueta'], ['deporte', 'Camiseta de fútbol']];
export const TOPS_GIRL = [['camiseta', 'Camiseta'], ['blusa', 'Blusa'], ['tirantes', 'Top de tirantes'], ['larga', 'Manga larga'], ['sudadera', 'Sudadera'], ['rebeca', 'Rebeca'], ['vestido', 'Vestido'], ['vestidolargo', 'Vestido largo']];
export const BOTTOMS_BOY = [['pantalon', 'Vaqueros'], ['chandal', 'Chándal'], ['corto', 'Bermudas']];
export const BOTTOMS_GIRL = [['pantalon', 'Vaqueros'], ['mallas', 'Mallas'], ['corto', 'Pantalón corto'], ['falda', 'Falda'], ['faldalarga', 'Falda larga']];
export const SHOES_BOY = [['zapatillas', 'Zapatillas'], ['botas', 'Botas'], ['sandalias', 'Sandalias'], ['zapatos', 'Zapatos']];
export const SHOES_GIRL = [['zapatillas', 'Zapatillas'], ['bailarinas', 'Bailarinas'], ['botas', 'Botas'], ['sandalias', 'Sandalias']];
export const ACCS_BOY = [['nada', 'Nada'], ['gafas', 'Gafas'], ['gorra', 'Gorra'], ['gorro', 'Gorro de lana'], ['auriculares', 'Auriculares']];
export const ACCS_GIRL = [['nada', 'Nada'], ['lazo', 'Lazo'], ['diadema', 'Diadema'], ['horquillas', 'Horquillas'], ['flor', 'Flor'], ['gafas', 'Gafas'], ['pendientes', 'Pendientes'], ['gorro', 'Gorro de lana']];
export const PRINTS_BOY = [['nada', 'Liso'], ['rayas', 'Rayas'], ['rayo', 'Rayo'], ['balon', 'Balón'], ['dino', 'Dinosaurio'], ['cohete', 'Cohete'], ['estrella', 'Estrella']];
export const PRINTS_GIRL = [['nada', 'Liso'], ['rayas', 'Rayas'], ['corazon', 'Corazón'], ['flor', 'Flor'], ['arcoiris', 'Arcoíris'], ['gato', 'Gatito'], ['estrella', 'Estrella']];
const union = (a, b) => [...a, ...b.filter(([id]) => !a.some(([j]) => j === id))];
export const TOPS = union(TOPS_BOY, TOPS_GIRL);
export const BOTTOMS = union(BOTTOMS_BOY, BOTTOMS_GIRL);
export const ACCESSORIES = union(ACCS_BOY, ACCS_GIRL);
export const SHOES = union(SHOES_BOY, SHOES_GIRL);
export const PRINTS = union(PRINTS_BOY, PRINTS_GIRL);
export const topsFor = (g) => (g === 'chico' ? TOPS_BOY : TOPS_GIRL);
export const bottomsFor = (g) => (g === 'chico' ? BOTTOMS_BOY : BOTTOMS_GIRL);
export const shoesFor = (g) => (g === 'chico' ? SHOES_BOY : SHOES_GIRL);
export const accsFor = (g) => (g === 'chico' ? ACCS_BOY : ACCS_GIRL);
export const printsFor = (g) => (g === 'chico' ? PRINTS_BOY : PRINTS_GIRL);
const PRINTABLE = new Set(['camiseta', 'larga', 'sudadera', 'tirantes', 'pijama']);
export const canPrint = (top) => PRINTABLE.has(top);

// Ropa especial (se compra en la tienda de ropa del barrio)
export const SPECIAL_TOPS = [
  ['princesa', 'Vestido de princesa'], ['hada', 'Vestido de hada'], ['karate', 'Traje de kárate'], ['superheroe', 'Traje de superhéroe'],
  ['astronauta', 'Traje de astronauta'], ['pirata', 'Ropa de pirata'], ['dino', 'Disfraz de dinosaurio'], ['chef', 'Chaqueta de chef'],
  ['jersey', 'Jersey de Navidad'], ['gala', 'Mi vestido de gala'], ['principe', 'Mi traje de príncipe'],
];
// Vestido de gala y traje de príncipe: se diseñan en el Taller del Reino mágico
export const GALA_STYLES = [['campana', 'Princesa', '🔔'], ['capas', 'Volantes', '🍰'], ['sirena', 'Sirena', '🧜'], ['corto', 'Corto de fiesta', '💃']];
export const GALA_PATTERNS = [['nada', 'Liso', '⬜'], ['purpurina', 'Purpurina', '✨'], ['estrellas', 'Estrellas', '⭐'], ['corazones', 'Corazones', '💖'], ['flores', 'Flores', '🌸'], ['lunares', 'Lunares', '⚪']];
export const GALA_SLEEVES = [['globo', 'Globo', '🎈'], ['tirantes', 'Tirantes', '🎀'], ['largas', 'Largas', '🧥']];
export const GALA_COLORS = ['#f48fb1', '#f06292', '#ce93d8', '#ab47bc', '#90caf9', '#4fc3f7', '#80deea', '#a5d6a7', '#fff59d', '#ffcc80', '#ef5350', '#ffffff', '#b39ddb', '#ffd54f'];
export const defaultGala = () => ({ style: 'campana', color: '#f48fb1', color2: '#ffd54f', pattern: 'purpurina', sleeves: 'globo' });
export const defaultPrince = () => ({ color: '#3949ab', sash: '#ffd54f', cape: '#c62828' });
export const SPECIAL_BOTTOMS = [['tutu', 'Tutú']];
// salón de belleza: maquillaje y pintacaras (se quita al ducharse)
export const SHADOW_COLORS = ['#f48fb1', '#ce93d8', '#90caf9', '#80deea', '#a5d6a7', '#ffd54f', '#ffab91', '#b39ddb'];
export const LIP_COLORS = ['#e57373', '#f06292', '#ec407a', '#ba68c8', '#ff8a65', '#d81b60'];
export const CHEEKS = [['nada', 'Nada', '✖️'], ['colorete', 'Colorete', '🌸'], ['brillos', 'Brillos', '✨'], ['corazon', 'Corazón', '💖'], ['estrellas', 'Estrellas', '⭐']];
export const FACE_PAINTS = [['nada', 'Nada', '✖️'], ['mariposa', 'Mariposa', '🦋'], ['gato', 'Gatito', '🐱'], ['tigre', 'Tigre', '🐯'], ['rayo', 'Rayo', '⚡'], ['arcoiris', 'Arcoíris', '🌈'], ['flor', 'Flor', '🌼'], ['antifaz', 'Antifaz de héroe', '🦸']];
export const PAINT_COLORS = ['#ab47bc', '#42a5f5', '#ef5350', '#66bb6a', '#ffa726', '#f06292', '#26c6da', '#212121'];
export const SPECIAL_ACCS = [['corona', 'Corona'], ['tiara', 'Tiara'], ['orejas', 'Orejas de gato'], ['sombrero', 'Sombrero'], ['panuelo', 'Pañuelo pirata'], ['gorrochef', 'Gorro de chef'], ['casco', 'Casco espacial'], ['gorronavidad', 'Gorro de Papá Noel'], ['renos', 'Cuernos de reno']];

export function defaultAvatar(gender = 'chica') {
  return gender === 'chico'
    ? { name: '', gender, skin: SKINS[1], hair: 'corto', hairColor: HAIR_COLORS[1], eyes: EYE_COLORS[0], lashes: false, freckles: false, top: 'camiseta', topColor: CLOTH_COLORS[5], print: 'rayo', bottom: 'pantalon', bottomColor: CLOTH_COLORS[12], shoes: CLOTH_COLORS[0], shoeType: 'zapatillas', acc: 'nada', accColor: CLOTH_COLORS[0] }
    : { name: '', gender, skin: SKINS[0], hair: 'largo', hairColor: HAIR_COLORS[4], eyes: EYE_COLORS[1], lashes: true, freckles: false, top: 'blusa', topColor: CLOTH_COLORS[8], print: 'nada', bottom: 'falda', bottomColor: CLOTH_COLORS[6], shoes: CLOTH_COLORS[0], shoeType: 'bailarinas', acc: 'lazo', accColor: CLOTH_COLORS[0] };
}

function makeAvatar(gender, r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const g = gender || pick(['chico', 'chica']);
  const girl = g === 'chica';
  const top = pick(topsFor(g))[0];
  let bottom = pick(bottomsFor(g))[0];
  if (top === 'vestido' || top === 'vestidolargo') bottom = 'pantalon';
  return {
    ...defaultAvatar(g),
    skin: pick(BASE_SKINS),
    hair: pick(hairFor(g))[0],
    hairColor: pick(NATURAL_HAIR),
    eyes: pick(EYE_COLORS),
    freckles: r() < 0.25,
    top,
    topColor: pick(CLOTH_COLORS),
    print: pick(printsFor(g))[0],
    bottom,
    bottomColor: pick(['#4a6fa5', '#3949ab', '#37474f', '#212121', '#d7c4a3', '#8d6e63', ...(girl ? ['#f06292', '#ab47bc', '#ce93d8'] : ['#66bb6a', '#9e9e9e'])]),
    shoes: pick(CLOTH_COLORS),
    shoeType: pick(shoesFor(g))[0],
    acc: r() < 0.5 ? 'nada' : pick(accsFor(g))[0],
    accColor: pick(CLOTH_COLORS),
  };
}
export function randomAvatar(gender) {
  return makeAvatar(gender, Math.random);
}
// Personaje siempre igual a partir de una semilla (para los vecinos).
export function seededAvatar(seed, gender) {
  let t = [...String(seed)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 11);
  const r = () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return makeAvatar(gender || 'chica', r);
}

// ---------------------------------------------------------------- utilidades
export function shade(col, f) {
  let r; let gg; let b;
  if (col[0] === '#') {
    const n = parseInt(col.slice(1), 16);
    r = (n >> 16) & 255; gg = (n >> 8) & 255; b = n & 255;
  } else {
    [r, gg, b] = col.match(/\d+/g).map(Number);
  }
  const c = (v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${c(r)},${c(gg)},${c(b)})`;
}
// mezcla de dos colores (#rrggbb)
export function mixCol(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
// detalle: con el personaje grande se pintan hebras de pelo, pestañas finas, etc.
let DET = true;
const isLight = (c) => ['#ffffff', '#fafafa', '#f5f5f5', '#eceff1', '#ffd54f', '#d7c4a3', '#f8bbd0', '#f3e0a8'].includes(c);
const lineOf = (c) => shade(isLight(c) ? '#cccccc' : c, 0.82);

const LW = 0.55; // grosor de los contornos (en lo real casi no hay)
function fs(g, fill, line, lw = 0.45) {
  g.fillStyle = fill;
  g.fill();
  if (line) { g.lineWidth = lw * LW; g.strokeStyle = line; g.stroke(); }
}
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  else g.rect(x, y, w, h);
}
function emoji(g, ch, x, y, size) {
  g.font = `${size}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(ch, x, y);
}
// relleno con luz desde la izquierda
function shaded(g, col, x0, x1, line, lw = 0.45) {
  // como un cilindro con la luz a la izquierda: borde algo oscuro, brillo, color y sombra a la derecha
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, shade(col, 0.96));
  gr.addColorStop(0.22, shade(col, 1.1));
  gr.addColorStop(0.55, col);
  gr.addColorStop(0.85, shade(col, 0.84));
  gr.addColorStop(1, shade(col, 0.76));
  g.fillStyle = gr;
  g.fill();
  if (line) { g.lineWidth = lw * LW; g.strokeStyle = line; g.stroke(); }
}
// Forma alargada (brazo, pierna, manga...) que pasa por varios puntos con distinto grosor.
function taper(g, pts, ws, flat = false) {
  const n = pts.length;
  const L = [];
  const R = [];
  let nx0 = 0; let ny0 = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0]; let dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const nx = -dy; const ny = dx;
    if (i === 0) { nx0 = nx; ny0 = ny; }
    L.push([pts[i][0] + nx * ws[i], pts[i][1] + ny * ws[i]]);
    R.push([pts[i][0] - nx * ws[i], pts[i][1] - ny * ws[i]]);
  }
  const through = (arr) => {
    for (let i = 1; i < arr.length - 1; i++) {
      const m = [(arr[i][0] + arr[i + 1][0]) / 2, (arr[i][1] + arr[i + 1][1]) / 2];
      g.quadraticCurveTo(arr[i][0], arr[i][1], m[0], m[1]);
    }
    g.lineTo(arr[arr.length - 1][0], arr[arr.length - 1][1]);
  };
  g.beginPath();
  g.moveTo(L[0][0], L[0][1]);
  through(L);
  const e = pts[n - 1];
  const aE = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]);
  if (flat) g.lineTo(R[n - 1][0], R[n - 1][1]);
  else g.arc(e[0], e[1], ws[n - 1], aE, aE - Math.PI, true);
  const RR = R.slice().reverse();
  through(RR);
  const a0 = Math.atan2(ny0, nx0);
  g.arc(pts[0][0], pts[0][1], ws[0], a0 + Math.PI, a0, true);
  g.closePath();
}
function xr(pts, ws) {
  let a = Infinity; let b = -Infinity;
  pts.forEach((p, i) => { a = Math.min(a, p[0] - ws[i]); b = Math.max(b, p[0] + ws[i]); });
  return [a, b];
}
function limb(g, pts, ws, col, line, flat) {
  taper(g, pts, ws, flat);
  const [a, b] = xr(pts, ws);
  shaded(g, col, a, b, line);
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ---------------------------------------------------------------- colores y cuerpo
const LONG_SLEEVE = new Set(['larga', 'sudadera', 'camisa', 'chaqueta', 'rebeca', 'pijama', 'superheroe', 'astronauta', 'dino', 'chef', 'pirata', 'jersey', 'karate', 'principe']);
const isFull = (P) => FULL_SKIRT.has(P.top) || (P.top === 'gala' && P.gala.style !== 'corto');
const NO_SLEEVE = new Set(['tirantes']);
const PUFF = new Set(['blusa', 'princesa', 'vestido', 'vestidolargo']);
const DRESS = new Set(['vestido', 'vestidolargo', 'princesa', 'hada', 'gala']);
const FULL_SKIRT = new Set(['princesa', 'vestidolargo']);
const COVER_LEGS = new Set(['pantalon', 'chandal', 'mallas']);

const BODY = {
  chico: { sh: 10.4, ax: 9.1, ch: 9.3, wa: 8.6, hp: 8.9, lx: 4.5, up: 2.45, fo: 2.1, wr: 1.5, th: 4.3, kn: 3.0, ca: 3.25, an: 1.8, neck: 2.6, foot: 2.95, hand: 1.12 },
  chica: { sh: 9.5, ax: 8.3, ch: 8.7, wa: 7.6, hp: 9.0, lx: 4.35, up: 2.2, fo: 1.85, wr: 1.32, th: 4.2, kn: 2.85, ca: 3.1, an: 1.62, neck: 2.3, foot: 2.7, hand: 1.04 },
};
const KNEE_Y = -24.8;
const ANKLE_Y = -5;
// Todo lo de la cintura para arriba se dibuja UP unidades más abajo: piernas algo más cortas, como un niño.
const UP = 2;

function palette(av, opt) {
  const pj = opt.pajama;
  const girl = av.gender === 'chica';
  const top = pj ? 'pijama' : av.top;
  let bottom = pj ? 'pantalon' : av.bottom;
  const gala = !pj && top === 'gala' ? { ...defaultGala(), ...(av.gala || {}) } : null;
  const prince = !pj && top === 'principe' ? { ...defaultPrince(), ...(av.prince || {}) } : null;
  const topColor = pj ? (girl ? '#f8bbd0' : '#90caf9') : gala ? gala.color : prince ? prince.color : av.topColor;
  let bottomColor = pj ? topColor : av.bottomColor;
  if (prince) { bottom = 'pantalon'; bottomColor = '#fafafa'; }
  if (top === 'karate') { bottom = 'pantalon'; bottomColor = '#fafafa'; }
  if (top === 'superheroe') { bottom = 'mallas'; bottomColor = topColor; }
  if (top === 'astronauta') { bottom = 'pantalon'; bottomColor = '#eceff1'; }
  if (top === 'dino') { bottom = 'mallas'; bottomColor = topColor; }
  if (top === 'chef') { bottom = 'pantalon'; bottomColor = '#37474f'; }
  if (top === 'hada' && bottom !== 'mallas') bottom = 'nada';
  if (DRESS.has(top) && top !== 'hada') bottom = 'nada';
  const acc = pj ? 'nada' : top === 'astronauta' ? 'casco' : av.acc;
  const realTop = top === 'karate' ? '#fafafa' : top === 'chef' ? '#ffffff' : top === 'astronauta' ? '#eceff1' : topColor;
  const shoes = pj ? '#f8bbd0' : top === 'astronauta' ? '#90a4ae' : top === 'superheroe' ? shade(topColor, 0.7) : prince ? '#3e2723' : av.shoes;
  const shoeType = pj ? 'zapatillas' : top === 'astronauta' || top === 'superheroe' || prince ? 'botas' : av.shoeType || (girl ? 'bailarinas' : 'zapatillas');
  return {
    girl,
    B: BODY[girl ? 'chica' : 'chico'],
    skin: av.skin,
    skinS: shade(av.skin, 0.9),
    skinL: shade(av.skin, 0.8),
    lip: mixCol(av.skin, girl ? '#c4545c' : '#b5605c', girl ? 0.5 : 0.38),
    skinD: shade(av.skin, 0.8),
    makeup: pj ? null : av.makeup || null,
    hair: av.hairColor,
    hairS: shade(av.hairColor, 0.74),
    hairL: shade(av.hairColor, 0.5),
    hairEdge: shade(av.hairColor, 0.86),
    hairH: shade(av.hairColor, ['#2a1c13', '#553521'].includes(av.hairColor) ? 1.12 : 1.25),
    top,
    pj,
    gala,
    prince,
    topColor: realTop,
    accentColor: gala ? gala.color2 : prince ? prince.sash : topColor,
    topL: lineOf(realTop),
    bottom,
    bottomColor,
    bottomL: lineOf(bottomColor),
    shoes,
    shoesL: lineOf(shoes),
    shoeType,
    print: pj ? 'estrella' : av.print || 'nada',
    acc,
    accColor: av.accColor || '#ef5350',
    eyes: av.eyes,
    lashes: av.lashes,
    freckles: av.freckles,
  };
}

// ---------------------------------------------------------------- cabeza
// En el cuerpo, la cabeza se dibuja un 10 % más grande (proporciones de niño) con la barbilla en CHIN_AT.
const HK = 0.98;
const CHIN = -79.5;
const CHIN_AT = -78.3;
// Edades: los peques son más bajitos y con la cabeza más grande; los mayores, más altos y con el cuerpo más largo.
// s = tamaño, sy = estirar el cuerpo (la cabeza no se estira), hk = tamaño de la cabeza.
export const AGE_STAGES = [
  { id: 'bebe', name: 'Bebé', min: 0, max: 1, s: 0.52, sy: 0.82, hk: 1.38 },
  { id: 'chiqui', name: 'Chiquitín', min: 2, max: 3, s: 0.66, sy: 0.88, hk: 1.22 },
  { id: 'peque', name: 'Peque', min: 4, max: 5, s: 0.86, sy: 0.95, hk: 1.08 },
  { id: 'nino', name: 'Niño', min: 6, max: 8, s: 1, sy: 1, hk: HK },
  { id: 'mayor', name: 'Mayor', min: 9, max: 11, s: 1.07, sy: 1.08, hk: 0.92 },
  { id: 'teen', name: 'Adolescente', min: 12, max: 99, s: 1.13, sy: 1.14, hk: 0.87 },
];
export const DEFAULT_AGE = 7;
export const MIN_AGE = 4;
export const MAX_AGE = 14;
export function ageStage(age) {
  const a = age == null ? DEFAULT_AGE : age;
  return AGE_STAGES.find((x) => a >= x.min && a <= x.max) || AGE_STAGES[3];
}
export const stageName = (age, gender) => {
  const st = ageStage(age);
  if (st.id === 'nino') return gender === 'chica' ? 'Niña' : 'Niño';
  if (st.id === 'chiqui') return gender === 'chica' ? 'Chiquitina' : 'Chiquitín';
  return st.name;
};
// altura de la cabeza (arriba del todo) respecto a la de un niño normal: sirve para poner bocadillos encima
export function ageHeight(age) {
  const st = ageStage(age);
  return (st.s * (78.3 * st.sy + 21 * st.hk)) / (78.3 + 21 * HK);
}
let HKV = HK;
let SYV = 1;
function inHead(g, fn) {
  g.save();
  g.translate(0, CHIN_AT);
  g.scale(HKV, HKV / SYV);
  g.translate(0, -CHIN);
  fn();
  g.restore();
}
// colorete suave
function blush(g, x, y, rx, ry, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, rx);
  gr.addColorStop(0, `rgba(255,110,120,${a})`);
  gr.addColorStop(1, 'rgba(255,110,120,0)');
  g.fillStyle = gr;
  ell(g, x, y, rx, ry);
  g.fill();
}
const HX = 0;
const HY = -89.6;
const HR = 10.2;

function faceShape(g, P) {
  g.beginPath();
  g.moveTo(-7.7, -91);
  g.bezierCurveTo(-7.9, -97.8, -4.4, -99.8, 0, -99.8);
  g.bezierCurveTo(4.4, -99.8, 7.9, -97.8, 7.7, -91);
  if (P.girl) {
    g.bezierCurveTo(7.7, -86.4, 6.5, -82.3, 3.4, -80.5);
    g.bezierCurveTo(1.8, -79.4, -1.8, -79.4, -3.4, -80.5);
    g.bezierCurveTo(-6.5, -82.3, -7.7, -86.4, -7.7, -91);
  } else {
    g.bezierCurveTo(7.8, -85.9, 7, -82.2, 4, -80.4);
    g.bezierCurveTo(2.1, -79.3, -2.1, -79.3, -4, -80.4);
    g.bezierCurveTo(-7, -82.2, -7.8, -85.9, -7.7, -91);
  }
  g.closePath();
}
function skinFill(g, P, face = false) {
  const gr = g.createRadialGradient(-2.2, -91.8, 1, -0.6, -89.6, 11.8);
  gr.addColorStop(0, shade(P.skin, 1.07));
  gr.addColorStop(0.55, P.skin);
  gr.addColorStop(0.85, shade(P.skin, 0.93));
  gr.addColorStop(1, shade(P.skin, 0.86));
  g.fillStyle = gr;
  g.fill();
  g.lineWidth = 0.18;
  g.strokeStyle = P.skinL;
  g.stroke();
  if (face) {
    // volumen: la luz viene de arriba a la izquierda
    g.save();
    g.clip();
    const side = g.createLinearGradient(1, 0, 8.4, 0);
    side.addColorStop(0, 'rgba(110,45,35,0)');
    side.addColorStop(1, 'rgba(110,45,35,0.2)');
    g.fillStyle = side; g.fillRect(-9, -101, 18, 23);
    const left = g.createLinearGradient(-8.4, 0, -5, 0);
    left.addColorStop(0, 'rgba(110,45,35,0.12)');
    left.addColorStop(1, 'rgba(110,45,35,0)');
    g.fillStyle = left; g.fillRect(-9, -101, 5, 23);
    const jaw = g.createLinearGradient(0, -84.5, 0, -79.4);
    jaw.addColorStop(0, 'rgba(110,45,35,0)');
    jaw.addColorStop(1, 'rgba(110,45,35,0.14)');
    g.fillStyle = jaw; g.fillRect(-9, -85, 18, 6);
    // sombra del pelo en la frente
    const fh = g.createLinearGradient(0, -99, 0, -93.5);
    fh.addColorStop(0, 'rgba(90,40,30,0.22)');
    fh.addColorStop(1, 'rgba(90,40,30,0)');
    g.fillStyle = fh; g.fillRect(-9, -101, 18, 8);
    // pómulos y frente con luz
    for (const [hx, hy, hr, ha] of [[-3.9, -87.4, 2.4, 0.12], [-1.4, -94.4, 3.2, 0.12], [0, -89.4, 1.4, 0.08]]) {
      const hg = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hg.addColorStop(0, `rgba(255,255,255,${ha})`);
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hg; g.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
    }
    // barbilla con luz, sombra bajo los pómulos y sienes
    const ch = g.createRadialGradient(-0.4, -80.9, 0, -0.4, -80.9, 1.8);
    ch.addColorStop(0, 'rgba(255,255,255,0.13)'); ch.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ch; g.fillRect(-2.5, -83, 5, 4);
    for (const s of [-1, 1]) {
      const cs = g.createRadialGradient(s * 5.6, -84.4, 0, s * 5.6, -84.4, 2.4);
      cs.addColorStop(0, `rgba(110,45,35,${s > 0 ? 0.1 : 0.05})`); cs.addColorStop(1, 'rgba(110,45,35,0)');
      g.fillStyle = cs; g.fillRect(s * 5.6 - 2.5, -87, 5, 5);
      const tp = g.createRadialGradient(s * 7, -93, 0, s * 7, -93, 2.6);
      tp.addColorStop(0, 'rgba(110,45,35,0.12)'); tp.addColorStop(1, 'rgba(110,45,35,0)');
      g.fillStyle = tp; g.fillRect(s * 7 - 2.7, -96, 5.4, 6);
    }
    // la piel se transparenta un poco roja en la punta de la nariz
    const nr = g.createRadialGradient(0, -86.6, 0, 0, -86.6, 1.5);
    nr.addColorStop(0, 'rgba(220,90,80,0.1)'); nr.addColorStop(1, 'rgba(220,90,80,0)');
    g.fillStyle = nr; g.fillRect(-1.6, -88.2, 3.2, 3.2);
    // poros y pequeñas manchitas (fijas, no parpadean)
    if (DET) {
      for (let i = 0; i < 140; i++) {
        const a = Math.sin(i * 91.7) * 43758.5453;
        const b = Math.sin(i * 47.3 + 1.3) * 12543.123;
        const x = (a - Math.floor(a) - 0.5) * 15;
        const y = -90 + (b - Math.floor(b) - 0.5) * 20;
        g.fillStyle = i % 3 ? 'rgba(120,60,50,0.03)' : 'rgba(255,255,255,0.04)';
        g.fillRect(x, y, 0.11, 0.11);
      }
    }
    // cuencas de los ojos un poco más oscuras
    for (const s of [-1, 1]) {
      const eg = g.createRadialGradient(s * 3.05, -89.6, 0.5, s * 3.05, -89.6, 3.4);
      eg.addColorStop(0, 'rgba(120,55,45,0.1)');
      eg.addColorStop(1, 'rgba(120,55,45,0)');
      g.fillStyle = eg; g.fillRect(s * 3.05 - 3.5, -93, 7, 7);
    }
    g.restore();
  }
}
function ear(g, P, x, flip) {
  g.beginPath();
  g.moveTo(x, -91.2);
  g.bezierCurveTo(x + flip * 2.2, -92, x + flip * 2.2, -86, x - flip * 0.1, -85.8);
  g.closePath();
  const gr = g.createLinearGradient(x, 0, x + flip * 2, 0);
  gr.addColorStop(0, shade(P.skin, 0.84));
  gr.addColorStop(1, P.skin);
  fs(g, gr, P.skinL, 0.28);
  g.beginPath(); g.moveTo(x + flip * 0.4, -90.2); g.quadraticCurveTo(x + flip * 1.5, -89, x + flip * 0.5, -87.2);
  g.strokeStyle = 'rgba(120,55,45,0.35)'; g.lineWidth = 0.35; g.stroke();
  ell(g, x + flip * 0.75, -88.6, 0.45, 0.8); g.fillStyle = 'rgba(120,55,45,0.18)'; g.fill();
}

function eye(g, P, ex, ey, s, opt) {
  const closed = opt.eyesClosed || opt.blink;
  g.lineCap = 'round';
  // ojos de corazón (enamorado de algo) y de estrella (¡qué ilusión!)
  if ((opt.mood === 'love' || opt.mood === 'star') && !opt.eyesClosed) {
    const k = 1 + Math.sin((opt.faceT || 0) * 8) * 0.08;
    if (opt.mood === 'love') {
      g.beginPath(); g.moveTo(ex, ey + 1.5 * k);
      g.bezierCurveTo(ex - 2.6 * k, ey - 0.1, ex - 1.2 * k, ey - 2.3 * k, ex, ey - 0.8 * k);
      g.bezierCurveTo(ex + 1.2 * k, ey - 2.3 * k, ex + 2.6 * k, ey - 0.1, ex, ey + 1.5 * k);
      g.fillStyle = '#ec407a'; g.fill(); g.strokeStyle = '#ad1457'; g.lineWidth = 0.25; g.stroke();
    } else {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = (i % 2 ? 0.85 : 2.1) * k; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); }
      g.closePath(); g.fillStyle = '#ffca28'; g.fill(); g.strokeStyle = '#f57f17'; g.lineWidth = 0.25; g.stroke();
    }
    ell(g, ex - 0.6, ey - 0.7, 0.35, 0.35); g.fillStyle = '#ffffff'; g.fill();
    return;
  }
  // ojo cerrado: raya de pestañas fina, pestañitas hacia abajo (o hacia arriba si sonríe) y el pliegue del párpado
  const shut = (up) => {
    const c = up ? -1.25 : 0.95;
    g.beginPath(); g.moveTo(ex - s * 1.65, ey + (up ? 0.45 : 0)); g.quadraticCurveTo(ex + s * 0.05, ey + c, ex + s * 1.75, ey + (up ? 0.35 : -0.1));
    g.strokeStyle = '#2a1a14'; g.lineWidth = 0.34; g.stroke();
    g.lineWidth = P.lashes ? 0.08 : 0.06;
    const n = P.lashes ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const t = 0.3 + (i / (n - 1)) * 0.65;
      const x = ex - s * 1.65 + s * 3.4 * t;
      const y = ey + (up ? 0.45 : 0) * (1 - t) + c * 2 * t * (1 - t) + (up ? 0.35 : -0.1) * t * t;
      const L = (P.lashes ? 0.5 : 0.28) * (0.5 + t * 0.6);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * L * 0.5, y + L * (up ? 0.3 : 0.85)); g.stroke();
    }
    g.beginPath(); g.moveTo(ex - s * 1.3, ey - (up ? 1.9 : 1.1)); g.quadraticCurveTo(ex, ey - (up ? 2.6 : 1.8), ex + s * 1.5, ey - (up ? 1.7 : 0.9));
    g.strokeStyle = 'rgba(120,60,50,0.22)'; g.lineWidth = 0.22; g.stroke();
    if (up) { g.beginPath(); g.moveTo(ex - s * 1.1, ey + 1.1); g.quadraticCurveTo(ex, ey + 0.7, ex + s * 1.2, ey + 1); g.strokeStyle = 'rgba(120,60,50,0.18)'; g.stroke(); }
  };
  if (opt.mood === 'wink' && s > 0 && !opt.eyesClosed) { shut(true); return; }
  // ojos de risa (al celebrar o con cosquillas)
  if ((opt.laugh || opt.mood === 'laugh') && !opt.eyesClosed) { shut(true); return; }
  if (closed) { shut(false); return; }
  const sleepy = opt.mood === 'sleepy';
  const surpr = opt.mood === 'surprised';
  const top = sleepy ? 0.9 : surpr ? 2.15 : 1.66;
  // forma del ojo: el lagrimal (dentro) más bajo y el rabillo (fuera) un poco más alto
  const ix = ex - s * 1.7; // lagrimal
  const ox = ex + s * 1.85; // rabillo
  const almond = () => {
    g.beginPath();
    g.moveTo(ix, ey + 0.25);
    g.bezierCurveTo(ex - s * 0.9, ey - top * 0.95, ex + s * 0.9, ey - top * 1.02, ox, ey - 0.2);
    g.bezierCurveTo(ex + s * 1.1, ey + 1.05, ex - s * 0.7, ey + 1.15, ix, ey + 0.25);
    g.closePath();
  };
  // blanco del ojo: con sombra en las esquinas (es una bola)
  almond();
  const wg = g.createRadialGradient(ex, ey, 0.3, ex, ey, 2.2);
  wg.addColorStop(0, '#fbf8f6');
  wg.addColorStop(0.7, '#eee6e2');
  wg.addColorStop(1, '#d9c9c3');
  g.fillStyle = wg;
  g.fill();
  g.save();
  almond();
  g.clip();
  const lx = ex + (opt.look || 0) * 0.55;
  const iy = ey + 0.02;
  const ir = P.girl ? 1.08 : 1.03;
  // iris con anillo oscuro por fuera, fibras y más claro alrededor de la pupila
  const gr = g.createRadialGradient(lx, iy, 0.15, lx, iy, ir);
  gr.addColorStop(0, shade(P.eyes, 1.35));
  gr.addColorStop(0.45, shade(P.eyes, 1.12));
  gr.addColorStop(0.8, P.eyes);
  gr.addColorStop(1, shade(P.eyes, 0.45));
  ell(g, lx, iy, ir, ir);
  g.fillStyle = gr;
  g.fill();
  if (DET) {
    g.lineWidth = 0.07;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      g.strokeStyle = i % 2 ? `rgba(255,255,255,0.22)` : 'rgba(0,0,0,0.18)';
      g.beginPath();
      g.moveTo(lx + Math.cos(a) * ir * 0.48, iy + Math.sin(a) * ir * 0.48);
      g.lineTo(lx + Math.cos(a + 0.08) * ir * 0.92, iy + Math.sin(a + 0.08) * ir * 0.92);
      g.stroke();
    }
  }
  ell(g, lx, iy, ir, ir);
  g.strokeStyle = shade(P.eyes, 0.35); g.lineWidth = 0.16; g.stroke();
  // pupila
  const pr = ir * (sleepy ? 0.36 : 0.42);
  const pg = g.createRadialGradient(lx, iy, 0, lx, iy, pr);
  pg.addColorStop(0, '#050505');
  pg.addColorStop(0.85, '#0c0c0c');
  pg.addColorStop(1, 'rgba(12,12,12,0.6)');
  ell(g, lx, iy, pr, pr);
  g.fillStyle = pg;
  g.fill();
  // sombra del párpado de arriba sobre el ojo
  const sh = g.createLinearGradient(0, ey - top * 0.75, 0, ey + 0.2);
  sh.addColorStop(0, 'rgba(60,30,25,0.45)');
  sh.addColorStop(1, 'rgba(60,30,25,0)');
  g.fillStyle = sh;
  g.fillRect(ex - 2.2, ey - 2.6, 4.4, 2.9);
  // brillos (reflejo de una ventana) y algo de luz que rebota abajo del iris
  rrect(g, lx - 0.62, iy - 0.6, 0.38, 0.32, 0.08); g.fillStyle = 'rgba(255,255,255,0.92)'; g.fill();
  ell(g, lx + 0.38, iy + 0.36, 0.09, 0.07); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
  const bl = g.createRadialGradient(lx + 0.15, iy + 0.6, 0, lx + 0.15, iy + 0.6, ir * 0.7);
  bl.addColorStop(0, 'rgba(255,255,255,0.16)'); bl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = bl; g.fillRect(lx - ir, iy, ir * 2, ir);
  g.restore();
  // lagrimal rosita
  ell(g, ix + s * 0.22, ey + 0.28, 0.3, 0.22); g.fillStyle = 'rgba(214,120,115,0.55)'; g.fill();
  // línea de pestañas de arriba (más gruesa hacia fuera)
  g.beginPath();
  g.moveTo(ix - s * 0.05, ey + 0.2);
  g.bezierCurveTo(ex - s * 0.9, ey - top * 0.97, ex + s * 0.9, ey - top * 1.05, ox + s * 0.04, ey - 0.22);
  g.bezierCurveTo(ex + s * 0.95, ey - top * 0.94, ex - s * 0.8, ey - top * 0.86, ix + s * 0.1, ey + 0.12);
  g.closePath();
  g.fillStyle = '#2a1a14';
  g.fill();
  // luz sobre el párpado (entre las pestañas y el pliegue)
  if (!sleepy) {
    const lh = g.createRadialGradient(ex - s * 0.1, ey - top - 0.35, 0, ex - s * 0.1, ey - top - 0.35, 1.3);
    lh.addColorStop(0, 'rgba(255,255,255,0.14)'); lh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lh; g.fillRect(ex - 1.5, ey - top - 1.7, 3, 2.7);
  }
  // pestañas finas
  if (DET || P.lashes) {
    const n = P.lashes ? 13 : 9;
    g.strokeStyle = '#21140f';
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const t = 0.25 + (i / (n - 1)) * 0.75;
      // punto sobre la curva de arriba
      const u = 1 - t;
      const bx = u * u * u * ix + 3 * u * u * t * (ex - s * 0.9) + 3 * u * t * t * (ex + s * 0.9) + t * t * t * ox;
      const by = u * u * u * (ey + 0.2) + 3 * u * u * t * (ey - top * 0.97) + 3 * u * t * t * (ey - top * 1.05) + t * t * t * (ey - 0.25);
      const L = (P.lashes ? 0.5 : 0.26) * (0.45 + t * 0.7);
      g.lineWidth = P.lashes ? 0.075 : 0.055;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + s * L * 0.25, by - L * 0.8, bx + s * L * 0.85, by - L * 1.05);
      g.stroke();
    }
    if (P.lashes && DET) {
      g.globalAlpha = 0.45; g.lineWidth = 0.05;
      for (let i = 0; i < 5; i++) {
        const bx = ex + s * (-0.2 + i * 0.4);
        const by = ey + 0.95 - i * 0.12;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 0.12, by + 0.22); g.stroke();
      }
      g.globalAlpha = 1;
    }

  }
  // pliegue del párpado
  if (!sleepy) {
    g.beginPath(); g.moveTo(ex - s * 1.45, ey - 1.45); g.bezierCurveTo(ex - s * 0.6, ey - top - 0.85, ex + s * 0.9, ey - top - 0.8, ex + s * 1.75, ey - 1.0);
    g.strokeStyle = 'rgba(120,60,50,0.18)'; g.lineWidth = 0.2; g.stroke();
  }
  // párpado de abajo: borde húmedo y sombra suave
  g.beginPath(); g.moveTo(ix + s * 0.3, ey + 0.55); g.bezierCurveTo(ex - s * 0.5, ey + 1.25, ex + s * 0.9, ey + 1.1, ox - s * 0.2, ey + 0.1);
  g.strokeStyle = 'rgba(160,80,70,0.35)'; g.lineWidth = 0.18; g.stroke();
  g.beginPath(); g.moveTo(ix + s * 0.4, ey + 1.1); g.quadraticCurveTo(ex, ey + 1.85, ox - s * 0.4, ey + 0.8);
  g.strokeStyle = 'rgba(120,60,50,0.06)'; g.lineWidth = 0.35; g.stroke();
}

function brows(g, P, av, opt) {
  const col = P.hairL;
  const lift = opt.mood === 'surprised' ? -0.9 : 0;
  const sad = opt.mood === 'sad';
  const th = P.girl ? 0.6 : 0.78; // grosor
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = s * 3.05;
    const y0 = -92.55 + lift + (sad ? -0.5 : 0); // inicio (dentro)
    const y2 = -92.45 + lift + (sad ? 0.7 : 0); // cola (fuera)
    const peak = -93.05 + lift;
    const x0 = ex - s * 1.7;
    const x1 = ex + s * 0.3;
    const x2 = ex + s * 2.15;
    g.beginPath();
    g.moveTo(x0, y0 + th * 0.35);
    g.quadraticCurveTo(x0 - s * 0.05, y0 - th * 0.4, x0 + s * 0.6, y0 - th * 0.5);
    g.quadraticCurveTo(x1 - s * 0.2, peak - th * 0.45, x1 + s * 0.3, peak - th * 0.3);
    g.quadraticCurveTo(x2 - s * 0.5, y2 - th * 0.35, x2, y2);
    g.quadraticCurveTo(x2 - s * 0.6, y2 - th * 0.05, x1 + s * 0.2, peak + th * 0.35);
    g.quadraticCurveTo(x0 + s * 0.6, y0 + th * 0.5, x0, y0 + th * 0.35);
    g.closePath();
    const bg = g.createLinearGradient(x0, 0, x2, 0);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.72;
    g.fillStyle = col;
    g.fill();
    g.globalAlpha = 1;
    if (DET) {
      // pelitos dentro de la ceja: hacia arriba al principio y tumbados hacia fuera en la cola
      g.save();
      g.clip();
      g.lineWidth = 0.06;
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        const x = x0 + (x2 - x0) * t;
        const y = t < 0.55 ? y0 + (peak - y0) * (t / 0.55) : peak + (y2 - peak) * ((t - 0.55) / 0.45);
        const ang = t < 0.2 ? -1.25 : -0.3;
        g.strokeStyle = i % 2 ? shade(col, 0.7) : shade(col, 1.25);
        g.beginPath();
        g.moveTo(x, y + th * 0.5);
        g.lineTo(x + s * Math.cos(ang) * 0.9, y + th * 0.5 + Math.sin(ang) * 0.9);
        g.stroke();
      }
      g.restore();
    }
  }
}

function mouth(g, P, opt) {
  const my = -83.3;
  g.lineCap = 'round';
  // hablando: la boca se abre y se cierra
  if (opt.mouth === 'talk') {
    const o = (Math.sin((opt.faceT || 0) * 15) + 1) / 2;
    ell(g, 0, my + 0.4, 1.3 + o * 0.3, 0.35 + o * 1.1); fs(g, '#8e2f2f', null);
    if (o > 0.4) { ell(g, 0, my + 0.9 + o * 0.4, 0.8, 0.35); g.fillStyle = '#ef8a8a'; g.fill(); }
    return;
  }
  if ((opt.mood === 'love' || opt.mood === 'star' || opt.mood === 'laugh') && opt.mouth !== 'yawn') opt = { ...opt, mouth: 'open' };
  if (opt.mouth === 'yawn') {
    ell(g, 0, my + 0.2, 1.7, 2.1); fs(g, '#7a2323', null);
    ell(g, 0, my + 1.2, 1.1, 0.6); fs(g, '#ef8a8a', null);
    return;
  }
  if (opt.mood === 'surprised') { ell(g, 0, my, 1, 1.2); fs(g, '#8e2b2b', null); return; }
  if (opt.mouth === 'open') {
    const lip = P.makeup?.lips || P.lip;
    g.beginPath(); g.moveTo(-2.1, my - 0.45); g.quadraticCurveTo(0, my - 0.05, 2.1, my - 0.45); g.bezierCurveTo(1.4, my + 2.6, -1.4, my + 2.6, -2.1, my - 0.45); g.closePath();
    const mg = g.createLinearGradient(0, my - 0.4, 0, my + 2.2);
    mg.addColorStop(0, '#3a0f12'); mg.addColorStop(1, '#6e2228');
    g.fillStyle = mg; g.fill();
    g.save(); g.clip();
    // dientes de arriba
    g.fillStyle = '#f6f1ea'; g.beginPath(); g.moveTo(-1.8, my - 0.6); g.lineTo(1.8, my - 0.6); g.lineTo(1.5, my + 0.35); g.quadraticCurveTo(0, my + 0.55, -1.5, my + 0.35); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(150,130,120,0.35)'; g.lineWidth = 0.08;
    for (const x of [-0.95, -0.4, 0, 0.4, 0.95]) { g.beginPath(); g.moveTo(x, my - 0.5); g.lineTo(x, my + 0.4); g.stroke(); }
    // lengua
    ell(g, 0.1, my + 1.75, 1.3, 0.7); g.fillStyle = '#d9676d'; g.fill();
    ell(g, -0.25, my + 1.55, 0.45, 0.18); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fill();
    g.restore();
    // labios alrededor
    g.beginPath(); g.moveTo(-2.1, my - 0.45); g.quadraticCurveTo(0, my - 0.05, 2.1, my - 0.45);
    g.strokeStyle = shade(lip, 0.9); g.lineWidth = 0.45; g.stroke();
    g.beginPath(); g.moveTo(2.1, my - 0.45); g.bezierCurveTo(1.4, my + 2.6, -1.4, my + 2.6, -2.1, my - 0.45);
    g.strokeStyle = lip; g.lineWidth = 0.55; g.stroke();
    return;
  }
  if (opt.mood === 'sad') {
    g.beginPath(); g.moveTo(-1.7, my + 0.6); g.quadraticCurveTo(0, my - 0.8, 1.7, my + 0.6);
    g.strokeStyle = '#8e3b3b'; g.lineWidth = 0.55; g.stroke();
    return;
  }
  if (opt.mood === 'meh' || opt.mood === 'sleepy') {
    g.beginPath(); g.moveTo(-1.3, my); g.lineTo(1.3, my);
    g.strokeStyle = '#8e3b3b'; g.lineWidth = 0.55; g.stroke();
    return;
  }
  // sonrisa con labios: el de arriba con el arco de cupido y el de abajo más lleno y con brillo
  const lip = P.makeup?.lips || P.lip;
  const W = P.girl ? 1.95 : 2.05;
  const line = (gg) => { gg.moveTo(-W, my - 0.3); gg.bezierCurveTo(-1.1, my + 0.35, 1.1, my + 0.35, W, my - 0.3); };
  // labio de arriba
  g.beginPath();
  g.moveTo(-W, my - 0.3);
  g.bezierCurveTo(-1.4, my - 0.55, -0.75, my - 1.05, -0.32, my - 0.98);
  g.quadraticCurveTo(0, my - 0.85, 0.32, my - 0.98);
  g.bezierCurveTo(0.75, my - 1.05, 1.4, my - 0.55, W, my - 0.3);
  g.bezierCurveTo(1.1, my + 0.35, -1.1, my + 0.35, -W, my - 0.3);
  g.closePath();
  g.fillStyle = shade(lip, 0.9);
  g.fill();
  // labio de abajo
  g.beginPath();
  line(g);
  g.bezierCurveTo(1.3, my + 1.25, -1.3, my + 1.25, -W, my - 0.3);
  g.closePath();
  const lg = g.createLinearGradient(0, my, 0, my + 1.2);
  lg.addColorStop(0, shade(lip, 1.04));
  lg.addColorStop(1, shade(lip, 0.92));
  g.fillStyle = lg;
  g.fill();
  ell(g, -0.3, my + 0.42, 0.5, 0.13, -0.1); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
  // la raya entre los labios
  g.beginPath(); line(g);
  g.strokeStyle = 'rgba(90,25,25,0.75)'; g.lineWidth = 0.22; g.stroke();
  // comisuras
  g.beginPath(); g.moveTo(-W - 0.15, my - 0.2); g.quadraticCurveTo(-W - 0.1, my - 0.55, -W + 0.15, my - 0.6); g.moveTo(W + 0.15, my - 0.2); g.quadraticCurveTo(W + 0.1, my - 0.55, W - 0.15, my - 0.6);
  g.strokeStyle = 'rgba(110,45,40,0.3)'; g.lineWidth = 0.2; g.stroke();
}

function makeupUnder(g, P) {
  const M = P.makeup;
  if (!M) return;
  const pc = M.paintColor || '#ab47bc';
  if (M.paint === 'mariposa') {
    // alas de mariposa alrededor de los ojos
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 0.6, -89.5);
      g.bezierCurveTo(s * 2, -96.8, s * 7.6, -96.4, s * 6.4, -90.4);
      g.bezierCurveTo(s * 7.4, -86.4, s * 3.4, -84.8, s * 0.6, -88.6);
      g.closePath();
      g.globalAlpha = 0.55; g.fillStyle = pc; g.fill(); g.globalAlpha = 1;
      g.strokeStyle = shade(pc, 0.6); g.lineWidth = 0.3; g.stroke();
      for (const [dx, dy, r] of [[4.6, -94, 0.7], [5.6, -88, 0.5], [2.6, -94.6, 0.45]]) { ell(g, s * dx, dy, r, r); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill(); }
    }
    g.beginPath(); g.moveTo(0, -92.8); g.lineTo(0, -88); g.strokeStyle = shade(pc, 0.5); g.lineWidth = 0.5; g.stroke();
  }
  if (M.paint === 'antifaz') {
    g.beginPath();
    g.moveTo(-6.8, -90.4); g.quadraticCurveTo(-6.6, -93.2, -3.4, -92.6); g.quadraticCurveTo(0, -92.4, 3.4, -92.6); g.quadraticCurveTo(6.6, -93.2, 6.8, -90.4);
    g.quadraticCurveTo(6.4, -86.8, 3.2, -87.4); g.quadraticCurveTo(0.8, -87.6, 0, -88.4); g.quadraticCurveTo(-0.8, -87.6, -3.2, -87.4); g.quadraticCurveTo(-6.4, -86.8, -6.8, -90.4);
    g.closePath(); g.fillStyle = pc; g.fill(); g.strokeStyle = shade(pc, 0.6); g.lineWidth = 0.3; g.stroke();
    for (const s of [-1, 1]) { ell(g, s * 3.05, -89.3, 2.3, 1.5); g.fillStyle = P.skin; g.fill(); }
  }
  if (M.eyes) {
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 1.2, -89.2); g.quadraticCurveTo(s * 3.2, -92.6, s * 5.3, -89.6); g.quadraticCurveTo(s * 3.2, -90.6, s * 1.2, -89.2);
      g.globalAlpha = 0.7; g.fillStyle = M.eyes; g.fill(); g.globalAlpha = 1;
    }
  }
}
function makeupOver(g, P, opt) {
  const M = P.makeup;
  if (!M) return;
  const pc = M.paintColor || '#ab47bc';
  g.lineCap = 'round';
  // mejillas
  for (const s of [-1, 1]) {
    const cx = s * 4.7;
    const cy = -85.4;
    if (M.cheeks === 'colorete') { blush(g, cx, cy, 2.4, 1.5, 0.7); }
    if (M.cheeks === 'brillos') for (const [dx, dy, r] of [[-0.9, -0.4, 0.55], [0.8, 0.3, 0.45], [0.1, 1, 0.35], [1.2, -0.9, 0.3]]) { sparkleShape(g, cx + dx, cy + dy, r * 1.4); g.fillStyle = ['#fff59d', '#ffffff', '#f8bbd0', '#b3e5fc'][Math.round(r * 10) % 4]; g.fill(); }
    if (M.cheeks === 'corazon' && s > 0) heartShape(g, cx + 0.3, cy - 0.2, 1.3, '#ec407a');
    if (M.cheeks === 'estrellas') starShape(g, cx + 0.2 * s, cy, 1.1, s > 0 ? '#ffd54f' : '#ce93d8');
  }
  // pintacaras
  if (M.paint === 'gato') {
    ell(g, 0.3, -86.4, 0.9, 0.65); g.fillStyle = '#3b2a22'; g.fill();
    g.strokeStyle = '#3b2a22'; g.lineWidth = 0.3;
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 2.6, -85.4 + k * 0.6); g.lineTo(s * 6.6, -85.8 + k * 1.3); g.stroke(); }
  }
  if (M.paint === 'tigre') {
    g.strokeStyle = '#ef6c00'; g.lineWidth = 0.7;
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(s * 7.2, -88 + k * 1.6); g.quadraticCurveTo(s * 5.6, -87.4 + k * 1.6, s * 4.6, -88.1 + k * 1.8); g.stroke(); }
      g.beginPath(); g.moveTo(s * 1.4, -97.4); g.lineTo(s * 2.4, -94.8); g.stroke();
    }
    g.beginPath(); g.moveTo(0, -98); g.lineTo(0, -95.4); g.stroke();
    ell(g, 0.3, -86.5, 0.7, 0.5); g.fillStyle = '#3b2a22'; g.fill();
  }
  if (M.paint === 'rayo') { boltPath(g); g.fillStyle = pc; g.fill(); g.strokeStyle = shade(pc, 0.6); g.lineWidth = 0.2; g.stroke(); }
  if (M.paint === 'arcoiris') rainbowArc(g, -4.6, -84.6, 2.4);
  if (M.paint === 'flor') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ell(g, 4.9 + Math.cos(a) * 0.85, -85.6 + Math.sin(a) * 0.85, 0.62, 0.62); g.fillStyle = pc; g.fill(); }
    ell(g, 4.9, -85.6, 0.5, 0.5); g.fillStyle = '#ffd54f'; g.fill();
  }
}
function boltPath(g) {
  g.beginPath(); g.moveTo(5.8, -91.2); g.lineTo(3.6, -86.9); g.lineTo(5, -86.9); g.lineTo(3.9, -83.8); g.lineTo(6.8, -88.1); g.lineTo(5.3, -88.1); g.lineTo(6.6, -91.2); g.closePath();
}
function rainbowArc(g, x, y, r) {
  ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'].forEach((c, i) => { g.beginPath(); g.arc(x, y, r - i * r * 0.133, Math.PI, 0); g.strokeStyle = c; g.lineWidth = r * 0.142; g.stroke(); });
}
function sparkleShape(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.closePath();
}

// nariz: el tabique con sombra a la derecha, la punta con brillo y las aletas y agujeros suaves
function nose(g, P) {
  const br = g.createLinearGradient(0.2, 0, 1.6, 0);
  br.addColorStop(0, 'rgba(120,55,45,0)');
  br.addColorStop(0.5, 'rgba(120,55,45,0.16)');
  br.addColorStop(1, 'rgba(120,55,45,0)');
  g.fillStyle = br;
  g.beginPath(); g.moveTo(0.3, -91.2); g.quadraticCurveTo(1.3, -89, 1.5, -86.8); g.lineTo(0.5, -86.8); g.quadraticCurveTo(0.6, -89, 0.1, -91.2); g.closePath(); g.fill();
  // punta
  const tip = g.createRadialGradient(-0.15, -86.9, 0, 0, -86.7, 1.3);
  tip.addColorStop(0, 'rgba(255,255,255,0.28)');
  tip.addColorStop(0.5, 'rgba(255,220,210,0.08)');
  tip.addColorStop(1, 'rgba(120,55,45,0)');
  ell(g, 0, -86.75, 1.3, 1);
  g.fillStyle = tip;
  g.fill();
  // aletas
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 0.95, -87.05); g.quadraticCurveTo(s * 1.55, -86.6, s * 1.2, -85.95);
    g.strokeStyle = s > 0 ? 'rgba(110,50,40,0.38)' : 'rgba(110,50,40,0.22)'; g.lineWidth = 0.22; g.stroke();
  }
  // agujeros
  for (const s of [-1, 1]) { ell(g, s * 0.62, -86.0, 0.36, 0.17, s * 0.35); g.fillStyle = 'rgba(80,35,28,0.5)'; g.fill(); }
  // sombra bajo la nariz
  ell(g, 0.2, -85.45, 1.1, 0.32); g.fillStyle = 'rgba(110,50,40,0.13)'; g.fill();
  // surco del labio (sombra suave)
  const ph = g.createLinearGradient(-0.6, 0, 0.6, 0);
  ph.addColorStop(0, 'rgba(110,50,40,0.06)'); ph.addColorStop(0.5, 'rgba(110,50,40,0)'); ph.addColorStop(1, 'rgba(110,50,40,0.09)');
  g.fillStyle = ph; g.fillRect(-0.6, -85.3, 1.2, 1.1);
}

function faceFront(g, P, av, opt) {
  makeupUnder(g, P);
  if (DET && opt.mood !== 'sad' && opt.mood !== 'sleepy') {
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 1.65, -86.3); g.quadraticCurveTo(s * 2.6, -84.8, s * 2.55, -83.4);
      g.strokeStyle = 'rgba(120,55,45,0.07)'; g.lineWidth = 0.4; g.stroke();
    }
  }
  for (const s of [-1, 1]) {
    const ex = s * 3.05;
    g.save(); g.translate(ex, -89); g.scale(0.94, 0.94); g.translate(-ex, 89);
    eye(g, P, ex, -89, s, opt);
    g.restore();
  }
  brows(g, P, av, opt);
  nose(g, P);
  // mofletes (más colorados si está enamorado o le da vergüenza)
  const shy = opt.mood === 'love' || opt.mood === 'shy';
  for (const s of [-1, 1]) blush(g, s * 4.5, -85.6, shy ? 2.8 : 2.7, shy ? 1.8 : 1.6, shy ? 0.6 : P.girl ? 0.2 : 0.12);
  // sombra bajo el labio
  const lg2 = g.createRadialGradient(0, -81.9, 0, 0, -81.9, 1.4);
  lg2.addColorStop(0, 'rgba(130,60,50,0.16)'); lg2.addColorStop(1, 'rgba(130,60,50,0)');
  g.fillStyle = lg2; g.fillRect(-1.5, -83.3, 3, 2.8);
  if (P.freckles) {
    g.fillStyle = shade(P.skin, 0.7);
    for (const [fx, fy] of [[-4.4, -86.6], [-3.4, -86], [-5.1, -85.8], [4.4, -86.6], [3.4, -86], [5.1, -85.8], [-1.4, -87.2], [1.4, -87.2], [-2.3, -86.4], [2.3, -86.4]]) { ell(g, fx, fy, 0.22, 0.22); g.fill(); }
  }
  makeupOver(g, P, opt);
  mouth(g, P, opt);
}

function headFront(g, P, av, opt) {
  for (const s of [-1, 1]) ear(g, P, s * 7.5, s);
  faceShape(g, P);
  skinFill(g, P, true);
  faceFront(g, P, av, opt);
  if (P.top === 'dino') { dinoHood(g, P, 'front'); return; }
  frontCap(g, P, av);
}

function headBack(g, P, av) {
  for (const s of [-1, 1]) ear(g, P, s * 7.5, s);
  ell(g, 0, -90, 7.8, 9.9);
  skinFill(g, P);
  if (P.top === 'dino') { dinoHood(g, P, 'back'); return; }
  backHead(g, P, av);
}

function headSide(g, P, av, opt) {
  // mirando a la derecha (+x)
  if (P.top !== 'dino') sideBehind(g, P, av);
  g.beginPath();
  g.moveTo(-7, -92);
  g.bezierCurveTo(-7.4, -98.4, -2.6, -100.2, 1.2, -99.9);
  g.bezierCurveTo(5.6, -99.6, 7.6, -96.6, 7.4, -92.6);
  g.quadraticCurveTo(7.2, -90.6, 7.6, -89.6);
  g.quadraticCurveTo(8.9, -87.4, 8.6, -86.6);
  g.quadraticCurveTo(8.1, -86, 7.4, -86.1);
  g.quadraticCurveTo(7.7, -84.7, 7.3, -83.9);
  g.quadraticCurveTo(7.7, -83.1, 7, -82.4);
  g.quadraticCurveTo(6.9, -80.4, P.girl ? 4.8 : 5.2, -80.1);
  g.quadraticCurveTo(1.6, -80.4, -0.2, -82.6);
  g.quadraticCurveTo(-3.6, -83.4, -5.6, -85.8);
  g.quadraticCurveTo(-7.1, -88.4, -7, -92);
  g.closePath();
  skinFill(g, P);
  // oreja
  g.beginPath(); g.ellipse(-0.6, -88.2, 1.5, 2.3, 0.1, 0, Math.PI * 2); fs(g, P.skin, P.skinL, 0.4);
  g.beginPath(); g.arc(-0.5, -88.2, 0.9, -1.2, 1.4); g.strokeStyle = P.skinD; g.lineWidth = 0.35; g.stroke();
  const ey = -89.1;
  g.lineCap = 'round';
  if ((opt.mood === 'love' || opt.mood === 'star') && !opt.eyesClosed) {
    eye(g, P, 5.3, ey, 1, { ...opt, mood: opt.mood });
  } else if (opt.eyesClosed || opt.blink || ((opt.laugh || opt.mood === 'laugh' || opt.mood === 'wink'))) {
    g.beginPath(); g.moveTo(3.8, ey); g.quadraticCurveTo(5, ey + (opt.eyesClosed || opt.blink ? 0.8 : -1.2), 6.3, ey); g.strokeStyle = '#3b2a22'; g.lineWidth = 0.5; g.stroke();
  } else {
    // de lado el ojo es una cuña: se ve el iris de canto
    const wedge = () => { g.beginPath(); g.moveTo(4.0, ey + 0.1); g.quadraticCurveTo(5.3, ey - 1.45, 6.45, ey - 0.2); g.quadraticCurveTo(5.9, ey + 0.9, 4.0, ey + 0.1); g.closePath(); };
    wedge();
    const wg = g.createLinearGradient(4, 0, 6.5, 0);
    wg.addColorStop(0, '#d8c8c2'); wg.addColorStop(0.6, '#f6f1ee'); wg.addColorStop(1, '#e6dad5');
    g.fillStyle = wg; g.fill();
    g.save(); wedge(); g.clip();
    const ig = g.createRadialGradient(5.95, ey - 0.15, 0.1, 5.95, ey - 0.15, 1.05);
    ig.addColorStop(0, shade(P.eyes, 1.3)); ig.addColorStop(0.75, P.eyes); ig.addColorStop(1, shade(P.eyes, 0.45));
    ell(g, 5.95, ey - 0.15, 0.62, 1.05); g.fillStyle = ig; g.fill();
    ell(g, 6.1, ey - 0.15, 0.24, 0.46); g.fillStyle = '#080808'; g.fill();
    const lsh = g.createLinearGradient(0, ey - 1.3, 0, ey + 0.1);
    lsh.addColorStop(0, 'rgba(60,30,25,0.45)'); lsh.addColorStop(1, 'rgba(60,30,25,0)');
    g.fillStyle = lsh; g.fillRect(3.8, ey - 1.6, 3, 1.7);
    ell(g, 5.8, ey - 0.55, 0.18, 0.16); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill();
    g.restore();
    // raya de pestañas y pestañas hacia delante
    g.beginPath(); g.moveTo(3.95, ey + 0.05); g.quadraticCurveTo(5.3, ey - 1.5, 6.55, ey - 0.25); g.quadraticCurveTo(5.3, ey - 1.15, 4.1, ey); g.closePath();
    g.fillStyle = '#2a1a14'; g.fill();
    g.strokeStyle = '#21140f'; g.lineWidth = P.lashes ? 0.09 : 0.06;
    for (let i = 0; i < (P.lashes ? 6 : 4); i++) {
      const t = 0.45 + i * 0.1;
      const x = 3.95 * (1 - t) * (1 - t) + 2 * 5.3 * t * (1 - t) + 6.55 * t * t;
      const y = (ey + 0.05) * (1 - t) * (1 - t) + 2 * (ey - 1.5) * t * (1 - t) + (ey - 0.25) * t * t;
      const L = P.lashes ? 0.7 : 0.4;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.4, y - L * 0.5, x + L * 0.9, y - L * 0.55); g.stroke();
    }
    g.beginPath(); g.moveTo(4.3, ey - 1.1); g.quadraticCurveTo(5.4, ey - 2.05, 6.4, ey - 1.0); g.strokeStyle = 'rgba(120,60,50,0.2)'; g.lineWidth = 0.2; g.stroke();
    g.beginPath(); g.moveTo(4.3, ey + 0.35); g.quadraticCurveTo(5.5, ey + 0.95, 6.3, ey + 0.1); g.strokeStyle = 'rgba(150,75,65,0.3)'; g.lineWidth = 0.15; g.stroke();
  }
  g.beginPath(); g.moveTo(3.6, -91.8); g.quadraticCurveTo(5.4, -92.9 + (opt.mood === 'surprised' ? -0.8 : 0), 7, -92.1);
  g.strokeStyle = P.hairL; g.lineWidth = P.girl ? 0.55 : 0.85; g.stroke();
  blush(g, 4.4, -85.5, 2.1, 1.2, P.girl ? 0.42 : 0.26);
  if (P.freckles) { g.fillStyle = shade(P.skin, 0.7); for (const [fx, fy] of [[4, -86.6], [5.2, -86], [3.4, -85.8]]) { ell(g, fx, fy, 0.22, 0.22); g.fill(); } }
  const M = P.makeup;
  if (M) {
    if (M.cheeks === 'colorete') blush(g, 4.3, -85.4, 2.3, 1.4, 0.7);
    if (M.cheeks === 'corazon') heartShape(g, 4.2, -85.6, 1.2, '#ec407a');
    if (M.cheeks === 'estrellas') starShape(g, 4.2, -85.5, 1.1, '#ffd54f');
    if (M.cheeks === 'brillos') { sparkleShape(g, 3.8, -85.8, 0.8); g.fillStyle = '#fff59d'; g.fill(); sparkleShape(g, 4.9, -85, 0.6); g.fillStyle = '#ffffff'; g.fill(); }
    if (M.paint === 'gato') { g.strokeStyle = '#3b2a22'; g.lineWidth = 0.3; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(6.2, -85.6 + k * 0.6); g.lineTo(3.2, -85.9 + k * 1.2); g.stroke(); } }
    if (M.paint === 'tigre') { g.strokeStyle = '#ef6c00'; g.lineWidth = 0.7; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(1.6, -88 + k * 1.6); g.quadraticCurveTo(2.8, -87.4 + k * 1.6, 3.6, -88.1 + k * 1.8); g.stroke(); } }
    if (M.paint === 'flor') flowerShape(g, 4.2, -85.6, 1.6, M.paintColor || '#ab47bc');
    if (M.paint === 'rayo') { g.save(); g.translate(4.3, -84.6); g.scale(0.7, 0.7); g.translate(-5.2, 87.5); boltPath(g); g.fillStyle = M.paintColor || '#ab47bc'; g.fill(); g.restore(); }
    if (M.paint === 'arcoiris') rainbowArc(g, 4.2, -84.8, 2);
    if (M.paint === 'antifaz') {
      g.beginPath(); g.moveTo(2.4, -92.4); g.quadraticCurveTo(6.6, -93.2, 7.2, -90.2); g.quadraticCurveTo(6.6, -87.2, 3.2, -87.6); g.closePath();
      g.ellipse(5.3, -89.3, 1.6, 1.3, 0, 0, Math.PI * 2);
      g.fillStyle = M.paintColor || '#ab47bc'; g.fill('evenodd');
    }
    if (M.eyes) { g.beginPath(); g.moveTo(3.8, -90.2); g.quadraticCurveTo(5.4, -92.2, 6.6, -90.5); g.quadraticCurveTo(5.4, -91.1, 3.8, -90.2); g.globalAlpha = 0.7; g.fillStyle = M.eyes; g.fill(); g.globalAlpha = 1; }
  }
  if (opt.mouth === 'talk') { const o = (Math.sin((opt.faceT || 0) * 15) + 1) / 2; ell(g, 7, -83.3, 0.7, 0.3 + o * 0.7); fs(g, '#8e2b2b', null); }
  else if (opt.mouth === 'open' || opt.mouth === 'yawn' || ['love', 'star', 'laugh'].includes(opt.mood)) { ell(g, 7, -83.4, 0.8, 1); fs(g, '#8e2b2b', null); }
  else {
    const lp = P.makeup?.lips || P.lip;
    g.beginPath(); g.moveTo(6.3, -84.3); g.quadraticCurveTo(7.1, -84.75, 7.55, -84.25); g.quadraticCurveTo(7.6, -83.75, 7.35, -83.5); g.lineTo(6.4, -83.5); g.closePath();
    g.fillStyle = shade(lp, 0.9); g.fill();
    g.beginPath(); g.moveTo(6.45, -83.4); g.lineTo(7.35, -83.4); g.quadraticCurveTo(7.55, -82.95, 7.2, -82.65); g.quadraticCurveTo(6.8, -82.55, 6.5, -82.85); g.closePath();
    g.fillStyle = lp; g.fill();
    g.beginPath(); g.moveTo(6.1, -83.55); g.quadraticCurveTo(6.8, -83.35, 7.4, -83.45); g.strokeStyle = 'rgba(90,25,25,0.7)'; g.lineWidth = 0.16; g.stroke();
  }
  if (P.top === 'dino') { dinoHood(g, P, 'side'); return; }
  sideCap(g, P, av);
}

function dinoHood(g, P, view) {
  const c = P.accentColor;
  const L = shade(c, 0.6);
  if (view === 'front') {
    g.beginPath();
    g.moveTo(-10.4, -82);
    g.bezierCurveTo(-11.6, -100, -5.6, -103, 0, -103);
    g.bezierCurveTo(5.6, -103, 11.6, -100, 10.4, -82);
    g.lineTo(8.4, -83.4);
    g.bezierCurveTo(9.4, -95.6, 5, -97.6, 0, -97.6);
    g.bezierCurveTo(-5, -97.6, -9.4, -95.6, -8.4, -83.4);
    g.closePath();
    fs(g, c, L, 0.6);
    for (const [x, y, s] of [[-5.6, -101, 2.4], [0, -103.4, 2.9], [5.6, -101, 2.4]]) {
      g.beginPath(); g.moveTo(x - s, y + 1); g.quadraticCurveTo(x, y - s * 1.6, x + s, y + 1); g.closePath(); fs(g, '#ffd54f', shade('#ffd54f', 0.6), 0.5);
    }
    for (const s of [-1, 1]) { ell(g, s * 4, -99.6, 1.2, 1.2); fs(g, '#fff', null); ell(g, s * 4, -99.6, 0.6, 0.6); fs(g, '#222', null); }
  } else {
    if (view === 'back') { ell(g, 0, -91, 10.6, 11.6); fs(g, c, L, 0.6); }
    else {
      g.beginPath(); g.moveTo(8, -99); g.bezierCurveTo(3, -104, -10, -102, -10.4, -90); g.bezierCurveTo(-10.4, -82, -5, -79, -1.6, -79); g.lineTo(-0.8, -86); g.bezierCurveTo(-2.4, -94, 2, -98, 8, -95.4); g.closePath();
      fs(g, c, L, 0.6);
    }
    for (let i = 0; i < 4; i++) {
      const x = view === 'side' ? 2.6 - i * 3.6 : 0;
      const y = view === 'side' ? -102.4 + i * 2.2 : -101.6 + i * 4.6;
      g.beginPath(); g.moveTo(x - 2.2, y + 1.2); g.quadraticCurveTo(x - (view === 'side' ? 1 : 0), y - 3.2, x + 2.2, y + 1.2); g.closePath(); fs(g, '#ffd54f', shade('#ffd54f', 0.6), 0.5);
    }
  }
}

// ---------------------------------------------------------------- complementos de la cabeza
function accessory(g, P, view) {
  const a = P.acc;
  const c = P.accColor;
  const L = lineOf(c);
  const side = view === 'side';
  const back = view === 'back';
  g.lineCap = 'round';
  if (a === 'gafas' && !back) {
    g.strokeStyle = '#37474f'; g.lineWidth = 0.55;
    if (side) {
      rrect(g, 3.4, -91, 3.6, 3, 1.2); g.fillStyle = 'rgba(200,230,255,0.25)'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(3.4, -89.8); g.lineTo(-0.4, -90.2); g.stroke();
    } else {
      for (const s of [-1, 1]) { rrect(g, s * 3.05 - 2.2, -91, 4.4, 3.6, 1.4); g.fillStyle = 'rgba(200,230,255,0.22)'; g.fill(); g.stroke(); }
      g.beginPath(); g.moveTo(-0.85, -89.6); g.quadraticCurveTo(0, -90.3, 0.85, -89.6); g.stroke();
      g.beginPath(); g.moveTo(-5.25, -89.8); g.lineTo(-7.6, -90.4); g.moveTo(5.25, -89.8); g.lineTo(7.6, -90.4); g.stroke();
    }
  } else if (a === 'gorra') {
    g.beginPath(); g.moveTo(-9.2, -93); g.bezierCurveTo(-9.6, -103.4, 9.6, -103.4, 9.2, -93); g.quadraticCurveTo(0, -94.6, -9.2, -93); g.closePath();
    shaded(g, c, -9.6, 9.6, L);
    g.strokeStyle = L; g.lineWidth = 0.35; g.beginPath(); g.moveTo(0, -102.6); g.lineTo(0, -94); g.moveTo(-4.6, -101.4); g.quadraticCurveTo(-5.6, -97, -5.4, -93.8); g.moveTo(4.6, -101.4); g.quadraticCurveTo(5.6, -97, 5.4, -93.8); g.stroke();
    if (side) { g.beginPath(); g.moveTo(5, -94.2); g.quadraticCurveTo(11.6, -94.8, 13.4, -92.8); g.quadraticCurveTo(9.6, -91.8, 5, -93); g.closePath(); fs(g, shade(c, 0.85), L, 0.4); }
    else if (!back) { g.beginPath(); g.moveTo(-8.4, -93.4); g.quadraticCurveTo(0, -95.2, 8.4, -93.4); g.quadraticCurveTo(0, -90, -8.4, -93.4); g.closePath(); fs(g, shade(c, 0.8), L, 0.4); }
    ell(g, 0, -102.6, 0.9, 0.6); fs(g, shade(c, 1.2), null);
  } else if (a === 'gorro') {
    g.beginPath(); g.moveTo(-9.2, -94); g.bezierCurveTo(-9.8, -104.6, 9.8, -104.6, 9.2, -94); g.closePath();
    shaded(g, c, -9.8, 9.8, L);
    g.strokeStyle = shade(c, 0.85); g.lineWidth = 0.35;
    for (let x = -7; x <= 7; x += 2) { g.beginPath(); g.moveTo(x, -95.6); g.quadraticCurveTo(x * 0.9, -100, x * 0.6, -102.6); g.stroke(); }
    rrect(g, -9.6, -96.2, 19.2, 3.2, 1.4); shaded(g, shade(c, 0.9), -9.6, 9.6, L);
    ell(g, 0, -104.6, 2.2, 2); fs(g, '#ffffff', '#cfd8dc', 0.4);
  } else if (a === 'auriculares') {
    g.beginPath();
    if (side) g.ellipse(-0.4, -91, 8.4, 10.6, 0, Math.PI * 1.15, Math.PI * 1.85);
    else g.ellipse(0, -91, 9.4, 11, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.strokeStyle = '#37474f'; g.lineWidth = 1.2; g.stroke();
    for (const x of side ? [-0.6] : [-8.8, 8.8]) { rrect(g, x - 1.5, -91.6, 3, 4.6, 1.4); shaded(g, c, x - 1.5, x + 1.5, L); }
  } else if (a === 'lazo') {
    const bx = side ? -2.6 : back ? -5.2 : 5.2;
    const by = -99.4;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(bx + s * 2, by - 3.4, bx + s * 4.6, by - 2.6, bx + s * 4, by); g.bezierCurveTo(bx + s * 4.6, by + 2.6, bx + s * 2, by + 3.2, bx, by); g.closePath(); shaded(g, c, bx - 4, bx + 4, L); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + s * 1.2, by + 2.4, bx + s * 1.8, by + 4); g.strokeStyle = c; g.lineWidth = 0.9; g.stroke(); }
    ell(g, bx, by, 1.1, 1.2); fs(g, shade(c, 0.85), L, 0.4);
  } else if (a === 'diadema') {
    g.beginPath();
    if (side) g.ellipse(0.2, -91.4, 8, 9.8, 0, Math.PI * 1.25, Math.PI * 1.8);
    else g.ellipse(0, -91.4, 9, 9.6, 0, Math.PI * 1.06, Math.PI * 1.94);
    g.strokeStyle = c; g.lineWidth = 1.3; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.35; g.stroke();
  } else if (a === 'horquillas' && !back) {
    for (const [x, y, r] of side ? [[3.6, -96.4, -0.3], [1.6, -97.6, -0.4]] : [[5.6, -95.8, 0.6], [6.6, -93.6, 0.8]]) {
      g.save(); g.translate(x, y); g.rotate(r); rrect(g, -2, -0.45, 4, 0.9, 0.45); fs(g, c, L, 0.3); ell(g, 1.5, 0, 0.7, 0.7); fs(g, '#ffd54f', null); g.restore();
    }
  } else if (a === 'flor') {
    const fx = side ? -1.6 : back ? -6 : 6;
    const fy = -97.4;
    for (let i = 0; i < 5; i++) { const an = (i / 5) * Math.PI * 2; ell(g, fx + Math.cos(an) * 1.4, fy + Math.sin(an) * 1.4, 1.3, 1.3); fs(g, c, L, 0.3); }
    ell(g, fx, fy, 0.9, 0.9); fs(g, '#ffd54f', '#c49000', 0.3);
  } else if (a === 'pendientes' && !back) {
    for (const x of side ? [-0.6] : [-7.6, 7.6]) { ell(g, x, -85.2, 0.6, 0.6); fs(g, '#ffd54f', '#c49000', 0.3); g.beginPath(); g.arc(x, -84, 0.9, 0, Math.PI * 2); g.strokeStyle = c; g.lineWidth = 0.4; g.stroke(); }
  } else if (a === 'corona' || a === 'tiara') {
    const big = a === 'corona';
    const y0 = big ? -99.8 : -98.4;
    const w = (big ? 6.6 : 5.2) * (side ? 0.7 : 1);
    const ox = side ? 0 : 0;
    g.beginPath();
    g.moveTo(ox - w, y0);
    const pts = big ? [[-w, y0 - 5], [-w / 2, y0 - 2], [0, y0 - 6.2], [w / 2, y0 - 2], [w, y0 - 5]] : [[-w, y0 - 1.6], [-w / 2, y0 - 2.4], [0, y0 - 4.8], [w / 2, y0 - 2.4], [w, y0 - 1.6]];
    for (const [px, py] of pts) g.lineTo(ox + px, py);
    g.lineTo(ox + w, y0);
    g.closePath();
    shaded(g, big ? '#ffca28' : '#eceff1', ox - w, ox + w, big ? '#b8860b' : '#9e9e9e');
    ell(g, ox, y0 - (big ? 2.6 : 1.8), 0.95, 0.95); fs(g, big ? '#e53935' : '#f06292', null);
    if (big) for (const s of [-1, 1]) { ell(g, ox + s * w * 0.55, y0 - 1, 0.6, 0.6); fs(g, '#42a5f5', null); }
  } else if (a === 'orejas') {
    for (const s of side ? [1] : [-1, 1]) {
      const ox = side ? -2 : 0;
      g.beginPath(); g.moveTo(ox + s * 2.6, -99.4); g.lineTo(ox + s * 7, -106); g.lineTo(ox + s * 8.4, -97); g.closePath(); fs(g, c, L, 0.5);
      g.beginPath(); g.moveTo(ox + s * 4.4, -99.2); g.lineTo(ox + s * 6.8, -103.6); g.lineTo(ox + s * 7.4, -98.2); g.closePath(); fs(g, '#f8bbd0', null);
    }
  } else if (a === 'sombrero') {
    ell(g, 0, -96.4, side ? 13 : 14.6, side ? 2 : 2.8); shaded(g, c, -14.6, 14.6, L);
    g.beginPath(); g.moveTo(-6.6, -96.4); g.bezierCurveTo(-7.4, -107, 7.4, -107, 6.6, -96.4); g.closePath(); shaded(g, c, -7.4, 7.4, L);
    g.fillStyle = shade(c, 0.65); g.fillRect(-6.8, -99, 13.6, 1.8);
  } else if (a === 'panuelo') {
    g.beginPath(); g.moveTo(-9.4, -93); g.bezierCurveTo(-9.6, -104, 9.6, -104, 9.4, -93); g.quadraticCurveTo(0, -95.4, -9.4, -93); g.closePath();
    shaded(g, '#e53935', -9.6, 9.6, '#8e1b1b');
    g.fillStyle = '#fff';
    for (const [dx, dy] of [[-4.6, -98.4], [0, -100.6], [4.6, -98.4], [-2, -96.4], [2.4, -96.4]]) { ell(g, dx, dy, 0.6, 0.6); g.fill(); }
    const kx = side || back ? -8.6 : 9.6;
    g.beginPath(); g.moveTo(kx, -93.6); g.lineTo(kx + (kx < 0 ? -3.2 : 3.2), -91); g.lineTo(kx + (kx < 0 ? -1.4 : 1.4), -89.4); g.closePath(); fs(g, '#e53935', '#8e1b1b', 0.4);
    if (!back && !side) { ell(g, 3.05, -89, 2.3, 2); fs(g, '#212121', null); g.beginPath(); g.moveTo(0.8, -90.4); g.lineTo(-7.6, -93); g.moveTo(5.3, -90.2); g.lineTo(7.6, -91); g.strokeStyle = '#212121'; g.lineWidth = 0.45; g.stroke(); }
  } else if (a === 'gorrochef') {
    rrect(g, -6.6, -104, 13.2, 6.4, 1); fs(g, '#ffffff', '#bdbdbd', 0.4);
    for (const dx of [-4, 0, 4]) { ell(g, dx, -105.6, 4, 3.8); fs(g, '#ffffff', '#bdbdbd', 0.4); }
    g.fillStyle = '#ffffff'; g.fillRect(-6, -105.6, 12, 5);
  } else if (a === 'gorronavidad') {
    const tip = side ? [-10, -100] : back ? [-8.4, -103] : [9.2, -103];
    g.beginPath();
    g.moveTo(-9.4, -95.4);
    g.bezierCurveTo(-8, -106, 5, -109.4, tip[0] * 0.4, -108);
    g.quadraticCurveTo(tip[0] * 0.9, -108, tip[0], tip[1]);
    g.quadraticCurveTo(tip[0] * 0.6, -104, 9.4, -95.4);
    g.closePath();
    shaded(g, '#e53935', -9.4, 9.4, '#8e1b1b');
    rrect(g, -10, -97.2, 20, 3.4, 1.7); fs(g, '#ffffff', '#cfd8dc', 0.4);
    ell(g, tip[0], tip[1], 2, 2); fs(g, '#ffffff', '#cfd8dc', 0.4);
  } else if (a === 'renos') {
    g.beginPath();
    if (side) g.ellipse(0.2, -91.4, 8, 9.8, 0, Math.PI * 1.25, Math.PI * 1.8);
    else g.ellipse(0, -91.4, 9, 9.6, 0, Math.PI * 1.06, Math.PI * 1.94);
    g.strokeStyle = '#6d4c41'; g.lineWidth = 1.2; g.stroke();
    g.strokeStyle = '#8d6e63'; g.lineWidth = 1.4;
    for (const sx of side ? [0.6] : [-1, 1]) {
      const bx = side ? -1 : sx * 4.8;
      const dir = side ? -1 : sx;
      g.beginPath();
      g.moveTo(bx, -100); g.quadraticCurveTo(bx + dir * 1.6, -105.4, bx + dir * 4.8, -108.6);
      g.moveTo(bx + dir * 1.2, -104); g.lineTo(bx - dir * 1.2, -107.2);
      g.moveTo(bx + dir * 3.2, -106.8); g.lineTo(bx + dir * 3.6, -110);
      g.stroke();
    }
  } else if (a === 'casco') {
    ell(g, side ? 1 : 0, -90.6, 12.6, 12.6);
    g.fillStyle = 'rgba(178,235,242,0.28)'; g.fill();
    g.lineWidth = 1.3; g.strokeStyle = '#cfd8dc'; g.stroke();
    if (!back) { g.beginPath(); g.ellipse(side ? 1 : 0, -90.6, 9.8, 9.8, 0, Math.PI * 1.15, Math.PI * 1.45); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.3; g.stroke(); }
    rrect(g, -7.4, -79.4, 14.8, 2.6, 1.2); fs(g, '#cfd8dc', '#90a4ae', 0.4);
  }
}

// ---------------------------------------------------------------- estampados de la camiseta
function printArt(g, kind, cx, cy, k = 1, topColor = '#ffffff') {
  if (!kind || kind === 'nada' || kind === 'rayas') return;
  g.save();
  g.translate(cx, cy);
  g.scale(k, k);
  const ink = isLight(topColor) ? '#37474f' : '#ffffff';
  if (kind === 'estrella') {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 1.2 : 2.9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); fs(g, '#ffd54f', '#c49000', 0.3);
  } else if (kind === 'corazon') {
    g.beginPath(); g.moveTo(0, 2.4); g.bezierCurveTo(-3.6, -0.4, -2.4, -3.4, 0, -1.4); g.bezierCurveTo(2.4, -3.4, 3.6, -0.4, 0, 2.4); g.closePath(); fs(g, '#e53935', '#8e1b1b', 0.3);
  } else if (kind === 'rayo') {
    g.beginPath(); g.moveTo(0.8, -3.2); g.lineTo(-1.8, 0.4); g.lineTo(-0.1, 0.4); g.lineTo(-0.9, 3.2); g.lineTo(1.9, -0.6); g.lineTo(0.2, -0.6); g.closePath(); fs(g, '#ffd54f', '#c49000', 0.3);
  } else if (kind === 'flor') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ell(g, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 1.3, 1.3); fs(g, '#f48fb1', '#c2185b', 0.25); }
    ell(g, 0, 0, 1, 1); fs(g, '#ffd54f', null);
  } else if (kind === 'balon') {
    ell(g, 0, 0, 2.8, 2.8); fs(g, '#ffffff', '#424242', 0.35);
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; g.lineTo(Math.cos(a) * 1, Math.sin(a) * 1); } g.closePath(); fs(g, '#212121', null);
    g.strokeStyle = '#424242'; g.lineWidth = 0.3;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; g.beginPath(); g.moveTo(Math.cos(a), Math.sin(a)); g.lineTo(Math.cos(a) * 2.6, Math.sin(a) * 2.6); g.stroke(); }
  } else if (kind === 'dino') {
    g.beginPath(); g.moveTo(-3, 2); g.quadraticCurveTo(-3, -0.6, -0.6, -0.8); g.quadraticCurveTo(0.6, -3.2, 2.6, -2.4); g.quadraticCurveTo(3.4, -1.6, 2, -1); g.lineTo(1, -0.6); g.quadraticCurveTo(2.2, 0.4, 1.4, 2); g.lineTo(0.6, 2); g.lineTo(0.4, 1); g.lineTo(-1.2, 1.2); g.lineTo(-1.4, 2); g.closePath();
    fs(g, '#66bb6a', '#2e7d32', 0.3);
    ell(g, 2, -2, 0.3, 0.3); fs(g, '#212121', null);
  } else if (kind === 'cohete') {
    g.beginPath(); g.moveTo(0, -3.2); g.quadraticCurveTo(1.6, -1.6, 1.2, 1.6); g.lineTo(-1.2, 1.6); g.quadraticCurveTo(-1.6, -1.6, 0, -3.2); g.closePath(); fs(g, '#eceff1', '#78909c', 0.3);
    ell(g, 0, -0.8, 0.6, 0.6); fs(g, '#29b6f6', null);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.2, 0.4); g.lineTo(s * 2.2, 2); g.lineTo(s * 1.1, 1.6); g.closePath(); fs(g, '#ef5350', null); }
    g.beginPath(); g.moveTo(-0.7, 1.6); g.lineTo(0, 3.4); g.lineTo(0.7, 1.6); g.closePath(); fs(g, '#ff9800', null);
  } else if (kind === 'arcoiris') {
    ['#ef5350', '#ff9800', '#ffd54f', '#66bb6a', '#29b6f6', '#7e57c2'].forEach((c, i) => { g.beginPath(); g.arc(0, 1.6, 3.2 - i * 0.45, Math.PI, 0); g.strokeStyle = c; g.lineWidth = 0.5; g.stroke(); });
    ell(g, -2.6, 1.8, 1, 0.6); fs(g, '#ffffff', null); ell(g, 2.6, 1.8, 1, 0.6); fs(g, '#ffffff', null);
  } else if (kind === 'gato') {
    ell(g, 0, 0.3, 2.6, 2.2); fs(g, ink, null);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.8, -1.4); g.lineTo(s * 2.4, -3.2); g.lineTo(s * 2.5, -0.6); g.closePath(); fs(g, ink, null); }
    const ink2 = ink === '#ffffff' ? '#37474f' : '#ffffff';
    for (const s of [-1, 1]) { ell(g, s * 0.95, 0, 0.35, 0.5); fs(g, ink2, null); }
    ell(g, 0, 0.9, 0.3, 0.22); fs(g, '#f48fb1', null);
  }
  g.restore();
}

// ---------------------------------------------------------------- cuerpo (de frente y de espaldas)
function torsoOutline(g, B, hemY, hemW, back) {
  const { sh, ch, wa } = B;
  const nw = B.neck + 1.5;
  g.beginPath();
  g.moveTo(-nw, -75.6);
  g.quadraticCurveTo(-sh + 1.6, -75.4, -sh, -72.6);
  g.quadraticCurveTo(-sh - 0.3, -70.2, -ch, -66.2);
  g.quadraticCurveTo(-wa - 0.4, -61, -wa, -56.4);
  g.quadraticCurveTo(-wa - (hemW - wa) * 0.15, -52, -hemW, hemY);
  g.quadraticCurveTo(0, hemY + 0.9, hemW, hemY);
  g.quadraticCurveTo(wa + (hemW - wa) * 0.15, -52, wa, -56.4);
  g.quadraticCurveTo(wa + 0.4, -61, ch, -66.2);
  g.quadraticCurveTo(sh + 0.3, -70.2, sh, -72.6);
  g.quadraticCurveTo(sh - 1.6, -75.4, nw, -75.6);
  if (back) g.quadraticCurveTo(0, -76, -nw, -75.6);
  else g.quadraticCurveTo(0, -73.4, -nw, -75.6);
  g.closePath();
}

function folds(g, P, B) {
  g.strokeStyle = DET ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.1)';
  g.lineWidth = DET ? 0.9 : 0.4;
  g.beginPath();
  g.moveTo(-B.ch + 1.2, -66); g.quadraticCurveTo(-B.wa + 2, -62, -B.wa + 1.2, -58);
  g.moveTo(B.ch - 1.2, -66); g.quadraticCurveTo(B.wa - 2, -62, B.wa - 1.2, -58);
  g.stroke();
  if (!DET) return;
  // arrugas suaves de la tela: sombra ancha y una luz al lado
  for (const [x0, y0, cx, cy, x1, y1] of [[-B.ch + 0.6, -67.5, -B.ch + 2.6, -64.5, -B.ch + 3.4, -61.5], [B.ch - 0.6, -67.8, B.ch - 2.4, -65, B.ch - 3, -62.2], [-B.wa + 1.4, -58.4, -B.wa + 3, -57.2, -B.wa + 4.4, -57.5]]) {
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1);
    g.strokeStyle = 'rgba(0,0,0,0.035)'; g.lineWidth = 1.4; g.stroke();
    g.beginPath(); g.moveTo(x0 + 0.6, y0 - 0.5); g.quadraticCurveTo(cx + 0.6, cy - 0.5, x1 + 0.5, y1 - 0.6);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 0.8; g.stroke();
  }
}
// textura de tela: ruido fino que se repite (se crea una vez)
let CLOTH = null;
const CLOTH_PAT = new WeakMap();
function clothPattern(g) {
  if (typeof document === 'undefined') return null;
  if (!CLOTH) {
    CLOTH = document.createElement('canvas');
    CLOTH.width = CLOTH.height = 48;
    const c = CLOTH.getContext('2d');
    for (let i = 0; i < 900; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233) * 12543.123;
      c.fillStyle = i % 2 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';
      c.fillRect(Math.floor((a - Math.floor(a)) * 48), Math.floor((b - Math.floor(b)) * 48), 1, 1);
    }
    // trama: hilos en cruz
    c.fillStyle = 'rgba(0,0,0,0.04)';
    for (let i = 0; i < 48; i += 2) { c.fillRect(0, i, 48, 1); c.fillRect(i, 0, 1, 48); }
  }
  let p = CLOTH_PAT.get(g);
  if (!p) {
    p = g.createPattern(CLOTH, 'repeat');
    if (p && p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix().scale(0.09));
    CLOTH_PAT.set(g, p);
  }
  return p;
}
// luz y sombra del pecho y los costados (encima de la ropa)
function torsoLight(g, P, back) {
  const B = P.B;
  if (DET && !['tirantes', 'superheroe'].includes(P.top)) {
    // textura de tela en toda la prenda de arriba
    const pat = clothPattern(g);
    const dress = DRESS.has(P.top);
    if (pat) {
      g.save();
      torsoOutline(g, B, dress ? -55.6 : -46.6, dress ? B.wa : B.hp + 0.3, back);
      g.clip();
      g.globalAlpha = 0.6;
      g.fillStyle = pat; g.fillRect(-14, -78, 28, 34);
      g.restore();
    }
  }
  g.save();
  torsoOutline(g, B, DRESS.has(P.top) ? -55.6 : -46.6, DRESS.has(P.top) ? B.wa : B.hp + 0.3, back);
  g.clip();
  const lg = g.createRadialGradient(-2.6, -67.5, 0.5, -2, -65, 9);
  lg.addColorStop(0, 'rgba(255,255,255,0.13)');
  lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg;
  g.fillRect(-14, -78, 28, 34);
  // lado derecho y parte de abajo más oscuros (volumen)
  const rs = g.createLinearGradient(2, 0, B.sh + 1, 0);
  rs.addColorStop(0, 'rgba(0,0,0,0)'); rs.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = rs; g.fillRect(0, -78, 14, 34);
  // axilas y bajo el cuello
  for (const s of [-1, 1]) {
    const ag = g.createRadialGradient(s * (B.ch + 0.4), -67.5, 0, s * (B.ch + 0.4), -67.5, 3.4);
    ag.addColorStop(0, 'rgba(0,0,0,0.16)'); ag.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ag; g.fillRect(s * (B.ch + 0.4) - 3.5, -71, 7, 7);
  }
  if (!back) {
    const ng = g.createRadialGradient(0, -75.2, 0, 0, -75.2, 3.2);
    ng.addColorStop(0, 'rgba(0,0,0,0.1)'); ng.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ng; g.fillRect(-3.5, -78.5, 7, 6);
  }
  g.restore();
}

function stripes(g, col, x0, x1, y0, y1, step = 2.4) {
  g.fillStyle = col;
  for (let y = y0; y < y1; y += step) g.fillRect(x0, y, x1 - x0, step * 0.45);
}

function topFront(g, P, back) {
  const B = P.B;
  const t = P.top;
  const c = P.topColor;
  const L = P.topL;
  const dress = DRESS.has(t);
  const hemY = dress ? -55.6 : -46.8;
  const hemW = dress ? B.wa + 0.2 : P.girl ? B.hp - 0.1 : Math.max(B.wa, B.hp) + 0.3;
  // capucha por detrás del cuello
  if (t === 'sudadera' && !back) { ell(g, 0, -75.4, B.neck + 3.8, 2.4); shaded(g, shade(c, 0.85), -6, 6, L); }
  if (t === 'tirantes') {
    torsoOutline(g, B, hemY, hemW, back);
    shaded(g, P.skin, -B.sh, B.sh, P.skinL);
    g.save();
    g.beginPath(); g.rect(-20, -70.2, 40, 30); g.clip();
    torsoOutline(g, B, hemY, hemW, back);
    shaded(g, c, -B.sh, B.sh, L);
    g.restore();
    g.beginPath();
    for (let i = 0; i <= 8; i++) { const x = -B.ch + 0.6 + (i * (2 * B.ch - 1.2)) / 8; g.lineTo(x, -70.2 + (i % 2 ? 0.5 : 0)); }
    g.strokeStyle = L; g.lineWidth = 0.4; g.stroke();
    g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * (B.ch - 2.4), -70); g.lineTo(s * (B.sh - 2.8), -74.8); g.strokeStyle = c; g.lineWidth = 1.1; g.stroke(); }
    if (!back) printArt(g, P.print, 0, -63, 0.95, c);
    return;
  }
  torsoOutline(g, B, hemY, hemW, back);
  shaded(g, c, -B.sh, B.sh, L);
  // dibujos sobre la tela (recortados a la camiseta)
  g.save();
  torsoOutline(g, B, hemY, hemW, back);
  g.clip();
  if (P.print === 'rayas' && PRINTABLE.has(t)) stripes(g, isLight(c) ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.35)', -12, 12, -72, -46);
  if (t === 'camisa') {
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 0.6;
    for (let x = -11; x <= 11; x += 2.6) { g.beginPath(); g.moveTo(x, -76); g.lineTo(x, -45); g.stroke(); }
    for (let y = -74; y <= -46; y += 2.6) { g.beginPath(); g.moveTo(-12, y); g.lineTo(12, y); g.stroke(); }
  }
  if (t === 'pirata') stripes(g, '#e53935', -12, 12, -72, -46, 3.2);
  if (t === 'deporte') { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-B.wa - 1, -70, 1.4, 25); g.fillRect(B.wa - 0.4, -70, 1.4, 25); }
  if (t === 'pijama') { g.fillStyle = 'rgba(255,255,255,0.7)'; for (const [x, y] of [[-5, -66], [3, -62], [-2, -55], [6, -52], [-6, -50], [5, -69]]) { ell(g, x, y, 0.7, 0.7); g.fill(); } }
  if (t === 'jersey') {
    g.fillStyle = '#ffffff'; g.fillRect(-12, -66.8, 24, 0.9); g.fillRect(-12, -50, 24, 0.9);
    for (let x = -11; x < 12; x += 2.2) { g.beginPath(); g.moveTo(x, -65.2); g.lineTo(x + 0.8, -64.4); g.lineTo(x, -63.6); g.lineTo(x - 0.8, -64.4); g.closePath(); g.fill(); }
  }
  if (t === 'rebeca' || t === 'jersey') { g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 0.4; for (let x = -11; x <= 11; x += 1.2) { g.beginPath(); g.moveTo(x, -76); g.lineTo(x, -45); g.stroke(); } }
  g.restore();
  folds(g, P, B);
  // bajo de la prenda
  g.beginPath(); g.moveTo(-hemW + 0.3, hemY - 0.6); g.quadraticCurveTo(0, hemY + 0.3, hemW - 0.3, hemY - 0.6);
  g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 0.4; g.stroke();
  if (back) {
    if (t === 'sudadera') { g.beginPath(); g.moveTo(-5.4, -75.4); g.quadraticCurveTo(-6, -66, 0, -64.4); g.quadraticCurveTo(6, -66, 5.4, -75.4); g.closePath(); shaded(g, shade(c, 0.88), -6, 6, L); }
    if (t === 'karate') { g.fillStyle = P.accentColor; g.fillRect(-B.wa - 0.4, -50.6, 2 * B.wa + 0.8, 2.4); }
    if (t === 'superheroe') { g.fillStyle = '#ffd54f'; g.fillRect(-B.wa - 0.4, -50.6, 2 * B.wa + 0.8, 2); }
    if (t === 'chaqueta' || t === 'rebeca') { g.beginPath(); g.moveTo(0, -75.4); g.lineTo(0, -47); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.4; g.stroke(); }
    if (t === 'deporte') { g.fillStyle = '#ffffff'; g.font = 'bold 9px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 0, -61); }
    return;
  }
  // detalles de delante
  const neck = () => { g.beginPath(); g.moveTo(-B.neck - 1.7, -75.5); g.quadraticCurveTo(0, -73, B.neck + 1.7, -75.5); g.strokeStyle = shade(c, 0.82); g.lineWidth = 0.9; g.stroke(); };
  if (t === 'camiseta' || t === 'larga' || t === 'pijama') { neck(); printArt(g, P.print, 0, -63, 1, c); }
  else if (t === 'polo') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -73.4); g.lineTo(s * 3.6, -76); g.quadraticCurveTo(s * 3.8, -73.4, s * 2.6, -72); g.closePath(); fs(g, shade(c, 1.12), L, 0.35); }
    g.beginPath(); g.moveTo(0, -73.4); g.lineTo(0, -68.8); g.strokeStyle = L; g.lineWidth = 0.4; g.stroke();
    g.fillStyle = '#ffffff'; for (const y of [-71.8, -69.8]) { ell(g, 0.5, y, 0.35, 0.35); g.fill(); }
    printArt(g, P.print === 'nada' || P.print === 'rayas' ? 'estrella' : P.print, -4.4, -68, 0.38, c);
  } else if (t === 'sudadera') {
    g.beginPath(); g.moveTo(-B.neck - 2, -75.6); g.quadraticCurveTo(0, -70.6, B.neck + 2, -75.6); g.strokeStyle = shade(c, 0.75); g.lineWidth = 0.9; g.stroke();
    g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 0.45;
    g.beginPath(); g.moveTo(-1.3, -73.4); g.quadraticCurveTo(-1.6, -70.4, -1.4, -68.2); g.moveTo(1.3, -73.4); g.quadraticCurveTo(1.6, -70.4, 1.4, -68.2); g.stroke();
    printArt(g, P.print, 0, -62.6, 0.85, c);
    g.beginPath(); g.moveTo(-5.4, -49.4); g.lineTo(-4.2, -55); g.quadraticCurveTo(0, -56, 4.2, -55); g.lineTo(5.4, -49.4); g.closePath(); shaded(g, shade(c, 0.93), -5.4, 5.4, L, 0.35);
    g.fillStyle = shade(c, 0.85); g.fillRect(-hemW + 0.3, -48.6, 2 * hemW - 0.6, 1.4);
  } else if (t === 'camisa') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -72.8); g.lineTo(s * 3.8, -76); g.lineTo(s * 3, -71.6); g.closePath(); fs(g, shade(c, 1.15), L, 0.35); }
    g.beginPath(); g.moveTo(0, -72.8); g.lineTo(0, -47.2); g.strokeStyle = L; g.lineWidth = 0.35; g.stroke();
    g.fillStyle = '#ffffff'; for (const y of [-69, -64, -59, -54, -49.6]) { ell(g, 0.6, y, 0.35, 0.35); g.fill(); }
  } else if (t === 'chaqueta' || t === 'rebeca') {
    // camiseta de debajo
    const inner = t === 'chaqueta' ? '#f5f5f5' : shade(c, 1.55);
    g.beginPath(); g.moveTo(-3.6, -75.2); g.quadraticCurveTo(0, -73.4, 3.6, -75.2); g.lineTo(2.8, -47); g.lineTo(-2.8, -47); g.closePath(); fs(g, inner, lineOf(inner), 0.3);
    if (t === 'chaqueta') printArt(g, P.print === 'nada' || P.print === 'rayas' ? 'rayo' : P.print, 0, -63, 0.6, inner);
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 3.6, -75.4); g.lineTo(s * 1.9, -66); g.lineTo(s * 2.4, -47); g.strokeStyle = L; g.lineWidth = 0.5; g.stroke();
      if (t === 'chaqueta') { g.beginPath(); g.moveTo(s * 3.8, -75.4); g.lineTo(s * 6.4, -71.4); g.lineTo(s * 2.6, -68); g.closePath(); fs(g, shade(c, 0.88), L, 0.35); }
      else { g.fillStyle = '#ffffff'; for (const y of [-64, -58, -52]) { ell(g, s * 2.6, y, 0.4, 0.4); g.fill(); } }
      g.beginPath(); g.moveTo(s * 7, -55); g.lineTo(s * 4, -55); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.4; g.stroke();
    }
    if (t === 'chaqueta') { g.fillStyle = '#cfd8dc'; g.fillRect(-2.6, -48.6, 0.7, 1.8); g.fillRect(1.9, -48.6, 0.7, 1.8); }
  } else if (t === 'deporte') {
    g.beginPath(); g.moveTo(-B.neck - 1.7, -75.5); g.lineTo(0, -71.6); g.lineTo(B.neck + 1.7, -75.5); g.strokeStyle = '#ffffff'; g.lineWidth = 0.9; g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'bold 7px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 0, -62.4);
  } else if (t === 'blusa') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -73.6); g.quadraticCurveTo(s * 1.4, -76.2, s * 4.2, -75.6); g.quadraticCurveTo(s * 4.2, -72.4, 0, -73.2); g.closePath(); fs(g, '#ffffff', '#bdbdbd', 0.3); }
    g.fillStyle = shade(c, 0.75); for (const y of [-70, -66, -62, -58]) { ell(g, 0, y, 0.38, 0.38); g.fill(); }
    g.beginPath(); for (let i = 0; i <= 10; i++) { const x = -hemW + (i * 2 * hemW) / 10; g.lineTo(x, -46.8 + (i % 2 ? 0.6 : 0)); } g.strokeStyle = shade(c, 0.8); g.lineWidth = 0.4; g.stroke();
  } else if (t === 'karate') {
    g.beginPath(); g.moveTo(-3.6, -75.4); g.lineTo(3.4, -56); g.moveTo(3.6, -75.4); g.lineTo(-0.6, -64.4); g.strokeStyle = '#bdbdbd'; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = P.accentColor; g.fillRect(-B.wa - 0.4, -50.6, 2 * B.wa + 0.8, 2.4);
    g.beginPath(); g.moveTo(0.6, -48.4); g.lineTo(-1.2, -43); g.moveTo(1.6, -48.4); g.lineTo(3, -43.2); g.strokeStyle = P.accentColor; g.lineWidth = 1.2; g.stroke();
  } else if (t === 'superheroe') {
    ell(g, 0, -64.4, 3.4, 3.4); fs(g, '#ffd54f', '#c49000', 0.4);
    printArt(g, 'estrella', 0, -64.4, 0.85, '#ffd54f');
    g.fillStyle = '#ffd54f'; g.fillRect(-B.wa - 0.4, -50.6, 2 * B.wa + 0.8, 2);
  } else if (t === 'astronauta') {
    rrect(g, -4.6, -66, 9.2, 6.4, 1.2); fs(g, '#cfd8dc', '#90a4ae', 0.4);
    for (const [x, col] of [[-2.4, '#ef5350'], [0, '#ffd54f'], [2.4, '#66bb6a']]) { ell(g, x, -62.8, 0.8, 0.8); fs(g, col, null); }
    ell(g, -6, -70, 1.2, 1.2); fs(g, '#42a5f5', null);
  } else if (t === 'pirata') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2.8, -75.4); g.lineTo(s * B.sh, -72.6); g.lineTo(s * (B.wa + 0.3), -47.2); g.lineTo(s * 3.6, -47.2); g.closePath(); shaded(g, P.accentColor, -B.sh, B.sh, lineOf(P.accentColor)); }
    g.fillStyle = '#4e342e'; g.fillRect(-hemW, -50.4, 2 * hemW, 2.2);
    ell(g, 0, -49.3, 1.2, 1.2); fs(g, '#ffd54f', null);
  } else if (t === 'dino') {
    g.beginPath(); g.moveTo(-4.6, -71); g.quadraticCurveTo(0, -72.6, 4.6, -71); g.lineTo(4, -48); g.lineTo(-4, -48); g.closePath(); fs(g, shade(c, 1.3), null);
    g.strokeStyle = shade(c, 1.05); g.lineWidth = 0.4; for (const y of [-66, -61, -56, -51]) { g.beginPath(); g.moveTo(-4.2, y); g.lineTo(4.2, y); g.stroke(); }
  } else if (t === 'chef') {
    g.fillStyle = '#bdbdbd'; for (const [x, y] of [[-2.4, -66], [2.4, -66], [-2.4, -60], [2.4, -60], [-2.4, -54], [2.4, -54]]) { ell(g, x, y, 0.55, 0.55); g.fill(); }
    g.beginPath(); g.moveTo(-3.6, -75.6); g.lineTo(0, -71.4); g.lineTo(3.6, -75.6); g.closePath(); fs(g, '#e53935', '#8e1b1b', 0.35);
  } else if (t === 'jersey') {
    g.beginPath(); g.moveTo(0, -61.4); g.lineTo(-2.8, -56.2); g.lineTo(2.8, -56.2); g.closePath(); fs(g, '#2e7d32', null);
    g.beginPath(); g.moveTo(0, -63.4); g.lineTo(-2, -59.4); g.lineTo(2, -59.4); g.closePath(); fs(g, '#388e3c', null);
    ell(g, 0, -63.6, 0.7, 0.7); fs(g, '#ffd54f', null);
    neck();
  } else if (t === 'principe') {
    // botones dorados, banda cruzada, cinturón y hombreras
    const gold = '#ffd54f';
    g.fillStyle = gold;
    for (const y of [-71, -66.4, -61.8, -57.2, -52.6]) for (const x of [-2.6, 2.6]) { ell(g, x, y, 0.55, 0.55); g.fill(); }
    g.beginPath(); g.moveTo(-B.sh + 2.6, -74.2); g.lineTo(B.wa - 0.4, -50.6); g.lineTo(B.wa - 0.4, -47.8); g.lineTo(-B.sh + 2.6, -71); g.closePath(); fs(g, P.accentColor, shade(P.accentColor, 0.6), 0.35);
    g.fillStyle = '#4e342e'; g.fillRect(-B.wa - 0.4, -50.2, 2 * B.wa + 0.8, 2);
    rrect(g, -1.2, -50.6, 2.4, 2.8, 0.4); fs(g, gold, '#b28704', 0.3);
    g.beginPath(); g.moveTo(-B.neck - 1.6, -75.5); g.quadraticCurveTo(0, -73, B.neck + 1.6, -75.5); g.strokeStyle = gold; g.lineWidth = 0.9; g.stroke();
    for (const sd of [-1, 1]) {
      ell(g, sd * (B.sh - 1.4), -74.4, 2.6, 1.3); fs(g, gold, '#b28704', 0.35);
      g.strokeStyle = gold; g.lineWidth = 0.35;
      for (let i = 0; i < 5; i++) { const fx = sd * (B.sh - 3.2 + i * 0.9); g.beginPath(); g.moveTo(fx, -73.4); g.lineTo(fx, -71.4); g.stroke(); }
    }
  } else if (dress) {
    neck();
    if (t === 'gala') {
      // escote con ribete del color del adorno y brillos en el cuerpo
      g.strokeStyle = P.accentColor; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(-B.neck - 1.6, -75.2); g.quadraticCurveTo(0, -70.8, B.neck + 1.6, -75.2); g.stroke();
      ell(g, 0, -71.2, 0.9, 0.9); fs(g, '#ffffff', shade(P.accentColor, 0.7), 0.3);
      if (P.gala.pattern === 'purpurina' || P.gala.pattern === 'estrellas') {
        g.fillStyle = 'rgba(255,255,255,0.85)';
        for (const [x, y] of [[-4, -66], [3.6, -63], [-2, -60], [4.4, -58.6], [-5, -58]]) { ell(g, x, y, 0.35, 0.35); g.fill(); }
      }
    }
    if (t === 'princesa') { g.strokeStyle = '#ffd54f'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-B.neck - 1.4, -75); g.quadraticCurveTo(0, -71.6, B.neck + 1.4, -75); g.stroke(); }
  }
}

// Falda (de la falda, del vestido o del tutú). De frente o de lado.
function skirt(g, P, view, sit) {
  const t = P.top;
  const dress = DRESS.has(t);
  const c = dress ? P.topColor : P.bottomColor;
  const L = dress ? P.topL : P.bottomL;
  const k = view === 'side' ? 0.62 : 1;
  const ox = view === 'side' ? 0.6 : 0;
  const B = P.B;
  const waistY = dress ? -56.8 : -51.6;
  const waistW = (dress ? B.wa : B.wa + 0.6) * k;
  if (sit) {
    g.beginPath(); g.moveTo(-waistW, waistY); g.lineTo(waistW, waistY); g.lineTo(12 * k, -38.6); g.quadraticCurveTo(0, -36.6, -12 * k, -38.6); g.closePath();
    shaded(g, c, -12, 12, L);
    if (dress) { g.fillStyle = shade(c, 0.82); g.fillRect(-waistW, waistY - 0.4, 2 * waistW, 1.6); }
    return;
  }
  let hem;
  let w;
  if (t === 'gala') { galaSkirt(g, P, view, k, ox, waistY, waistW); return; }
  const long = isFull(P) || (!dress && P.bottom === 'faldalarga');
  if (t === 'princesa') { hem = -2 - UP; w = 19; }
  else if (t === 'vestidolargo' || P.bottom === 'faldalarga') { hem = -10 - UP; w = 13.4; }
  else if (t === 'hada') { hem = -32; w = 14; }
  else if (dress) { hem = -33; w = 13.2; }
  else if (P.bottom === 'tutu') { hem = -38.6; w = 16.4; }
  else { hem = -35.4; w = 12; }
  g.beginPath();
  g.moveTo(ox - waistW, waistY);
  if (long) g.bezierCurveTo(ox - (waistW + 2) , waistY + 10, ox - w * k * 0.92, hem - 12, ox - w * k, hem);
  else g.quadraticCurveTo(ox - (waistW + 2.4 * k), waistY + 6, ox - w * k, hem);
  // bajo ondulado
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const x = ox - w * k + (i * 2 * w * k) / n;
    g.quadraticCurveTo(x - (w * k) / n, hem + (i % 2 ? 1.4 : 0.6), x, hem + (i === n ? 0 : 0.2));
  }
  if (long) g.bezierCurveTo(ox + w * k * 0.92, hem - 12, ox + (waistW + 2), waistY + 10, ox + waistW, waistY);
  else g.quadraticCurveTo(ox + (waistW + 2.4 * k), waistY + 6, ox + waistW, waistY);
  g.closePath();
  shaded(g, c, ox - w * k, ox + w * k, L);
  // pliegues
  if (DET) {
    g.save();
    g.clip();
    g.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const x0 = ox + i * 2 * k;
      const x1 = ox + i * 4.3 * k * (w / 12);
      g.beginPath(); g.moveTo(x0, waistY + 2); g.quadraticCurveTo(ox + i * 3.2 * k, (waistY + hem) / 2, x1, hem + 1);
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); g.moveTo(x0 + 0.9, waistY + 2.5); g.quadraticCurveTo(ox + i * 3.2 * k + 1.1, (waistY + hem) / 2, x1 + 1.3, hem + 1);
      g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 0.9; g.stroke();
    }
    const pat = clothPattern(g);
    if (pat) { g.globalAlpha = 0.6; g.fillStyle = pat; g.fillRect(-25, waistY, 50, hem - waistY + 3); g.globalAlpha = 1; }
    g.restore();
  } else {
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.4;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(ox + i * 2.2 * k, waistY + 2); g.quadraticCurveTo(ox + i * 3.4 * k, (waistY + hem) / 2, ox + i * 4.6 * k * (w / 12), hem - 0.6); g.stroke(); }
  }
  if (P.bottom === 'tutu' && !dress) {
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.5;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(ox + i * 1.4 * k, waistY + 1); g.lineTo(ox + i * 3.6 * k, hem); g.stroke(); }
  }
  if (t === 'princesa') {
    g.strokeStyle = shade(c, 1.3); g.lineWidth = 0.8;
    for (const [y, ww] of [[-30, 13], [-16, 16.4]]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const x = ox - ww * k + (i * 2 * ww * k) / 8; if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(x - (ww * k) / 8, y + 2, x, y); } g.stroke(); }
    g.fillStyle = '#fff59d';
    for (const [x, y] of [[-7, -40], [4, -35], [-10, -22], [9, -14], [0, -24], [-4, -10], [12, -26], [-13, -8]]) { ell(g, ox + x * k, y, 0.6, 0.6); g.fill(); }
  }
  if (dress) { g.fillStyle = shade(c, 0.8); g.fillRect(ox - waistW, waistY - 0.6, 2 * waistW, 1.8); if (view !== 'side' && t === 'vestido') { ell(g, 0, waistY + 0.3, 1.2, 0.9); fs(g, shade(c, 0.7), null); } }
  if (t === 'hada') { g.beginPath(); for (let i = 0; i <= 6; i++) { const x = ox - w * k + (i * 2 * w * k) / 6; g.lineTo(x, hem + (i % 2 ? 2.6 : 0)); } g.strokeStyle = shade(c, 0.7); g.lineWidth = 0.5; g.stroke(); }
}

// Falda del vestido de gala: princesa (campana), volantes, sirena o corto; con estampado y lazo.
function galaSkirt(g, P, view, k, ox, waistY, waistW) {
  const G2 = P.gala;
  const c = P.topColor;
  const c2 = P.accentColor;
  const L = P.topL;
  const longHem = -2 - UP;
  const scallop = (w, hem, n = 8, d = 1.4) => {
    for (let i = 1; i <= n; i++) {
      const x = ox - w * k + (i * 2 * w * k) / n;
      g.quadraticCurveTo(x - (w * k) / n, hem + (i % 2 ? d : d * 0.4), x, hem + (i === n ? 0 : 0.2));
    }
  };
  const bell = (w, hem, top = waistY, tw = waistW) => {
    g.beginPath();
    g.moveTo(ox - tw, top);
    g.bezierCurveTo(ox - (tw + 3) * (view === 'side' ? 0.8 : 1), top + 9, ox - w * k * 0.95, hem - 14, ox - w * k, hem);
    scallop(w, hem);
    g.bezierCurveTo(ox + w * k * 0.95, hem - 14, ox + (tw + 3) * (view === 'side' ? 0.8 : 1), top + 9, ox + tw, top);
    g.closePath();
  };
  let outline;
  if (G2.style === 'sirena') {
    outline = () => {
      g.beginPath();
      g.moveTo(ox - waistW, waistY);
      g.bezierCurveTo(ox - (waistW + 2.6) * (view === 'side' ? 0.7 : 1), waistY + 8, ox - 8 * k, -30, ox - 6.4 * k, -22);
      g.quadraticCurveTo(ox - 9 * k, -12, ox - 17 * k, longHem);
      scallop(17, longHem, 10, 1.8);
      g.quadraticCurveTo(ox + 9 * k, -12, ox + 6.4 * k, -22);
      g.bezierCurveTo(ox + 8 * k, -30, ox + (waistW + 2.6) * (view === 'side' ? 0.7 : 1), waistY + 8, ox + waistW, waistY);
      g.closePath();
    };
  } else if (G2.style === 'corto') outline = () => bell(15.5, -33);
  else outline = () => bell(G2.style === 'capas' ? 18.5 : 20.5, longHem);
  outline();
  shaded(g, c, ox - 20 * k, ox + 20 * k, L);
  // volantes: capas de abajo arriba
  if (G2.style === 'capas') {
    for (const [hy, ww, col] of [[-16, 15.6, shade(c2, 1.25)], [-30, 12.4, c]]) {
      g.beginPath();
      g.moveTo(ox - ww * k, hy);
      scallop(ww, hy, 8, 1.8);
      g.lineTo(ox + ww * k * 0.9, hy - 9);
      g.quadraticCurveTo(ox, hy - 11, ox - ww * k * 0.9, hy - 9);
      g.closePath();
      shaded(g, col, ox - ww * k, ox + ww * k, L);
    }
  }
  if (G2.style === 'sirena') {
    g.strokeStyle = shade(c2, 1.1); g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(ox - 6.6 * k, -22); g.quadraticCurveTo(ox, -20, ox + 6.6 * k, -22); g.stroke();
  }
  // estampado (recortado a la falda)
  g.save();
  outline();
  g.clip();
  const motif = G2.pattern;
  if (motif !== 'nada') {
    const step = motif === 'lunares' ? 4.4 : 6;
    let row = 0;
    for (let y = waistY + 4; y < longHem + 2; y += step, row++) {
      for (let x = -22 + (row % 2) * (step / 2); x <= 22; x += step) {
        const px = ox + x * k;
        if (motif === 'purpurina') {
          const r = ((x * 7 + y * 13) & 3) === 0 ? 0.55 : 0.32;
          g.fillStyle = ((x * 3 + y) & 1) ? 'rgba(255,255,255,0.9)' : shade(c2, 1.15);
          ell(g, px, y, r, r); g.fill();
        } else if (motif === 'lunares') { g.fillStyle = 'rgba(255,255,255,0.8)'; ell(g, px, y, 0.9, 0.9); g.fill(); }
        else if (motif === 'estrellas') starShape(g, px, y, 1.3, c2);
        else if (motif === 'corazones') heartShape(g, px, y, 1.2, c2);
        else if (motif === 'flores') flowerShape(g, px, y, 1.3, c2);
      }
    }
  }
  // pliegues y brillo
  g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = 0.45;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(ox + i * 2 * k, waistY + 2); g.quadraticCurveTo(ox + i * 3.6 * k, -30, ox + i * 5.6 * k, longHem); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.ellipse(ox - 6 * k, -30, 3 * k, 14, 0.15, 0, Math.PI * 2); g.fill();
  g.restore();
  // fajín y lazo
  g.fillStyle = c2; g.fillRect(ox - waistW, waistY - 0.8, 2 * waistW, 2.2);
  if (view !== 'back') {
    const bx = ox + (view === 'side' ? -waistW * 0.4 : -waistW * 0.55);
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(bx, waistY + 0.3); g.lineTo(bx + sd * 3, waistY - 1.6); g.lineTo(bx + sd * 3, waistY + 2.2); g.closePath(); fs(g, c2, shade(c2, 0.6), 0.3); }
    g.beginPath(); g.moveTo(bx - 0.6, waistY + 1); g.lineTo(bx - 1.8, waistY + 6); g.moveTo(bx + 0.6, waistY + 1); g.lineTo(bx + 1.6, waistY + 5.6); g.strokeStyle = c2; g.lineWidth = 0.9; g.stroke();
    ell(g, bx, waistY + 0.3, 0.9, 0.9); fs(g, shade(c2, 0.85), null);
  }
}
function starShape(g, x, y, r, col) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const rr2 = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  g.closePath(); g.fillStyle = col; g.fill();
}
function heartShape(g, x, y, r, col) {
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  g.fillStyle = col; g.fill();
}
function flowerShape(g, x, y, r, col) {
  g.fillStyle = col;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ell(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.45); g.fill(); }
  g.fillStyle = '#fff59d'; ell(g, x, y, r * 0.35, r * 0.35); g.fill();
}

function wings(g, view) {
  g.save();
  g.globalAlpha = 0.78;
  const k = view === 'side' ? 0.5 : 1;
  for (const s of view === 'side' ? [-1] : [-1, 1]) {
    ell(g, s * 11 * k, -68, 7.6 * k, 5.4, s * -0.5); fs(g, '#e1f5fe', '#81d4fa', 0.6);
    ell(g, s * 9.4 * k, -58, 5 * k, 3.8, s * 0.5); fs(g, '#f3e5f5', '#ce93d8', 0.6);
  }
  g.restore();
}
function cape(g, view, color) {
  const L = shade(color, 0.6);
  g.beginPath();
  if (view === 'side') { g.moveTo(-3.4, -74); g.bezierCurveTo(-10, -62, -13, -42, -14, -24); g.quadraticCurveTo(-9, -22, -4.4, -26); g.lineTo(-2.6, -70); g.closePath(); }
  else if (view === 'back') { g.moveTo(-9.4, -74); g.lineTo(9.4, -74); g.lineTo(13, -24); g.quadraticCurveTo(0, -20, -13, -24); g.closePath(); }
  else { g.moveTo(-10, -73); g.lineTo(-14.6, -26); g.quadraticCurveTo(0, -22, 14.6, -26); g.lineTo(10, -73); g.closePath(); }
  shaded(g, color, -14, 14, L);
}
function backpack(g, view) {
  if (view === 'side') { rrect(g, -9, -72, 5, 17, 1.6); fs(g, '#cfd8dc', '#90a4ae', 0.5); return; }
  rrect(g, -8.6, -72, 17.2, 18, 2.4); fs(g, '#cfd8dc', '#90a4ae', 0.5);
}
function tail(g, P, view) {
  const c = P.accentColor;
  g.beginPath();
  if (view === 'side') { g.moveTo(-4.4, -54); g.quadraticCurveTo(-14, -48, -19, -32); g.quadraticCurveTo(-11, -40, -4.4, -46); }
  else { g.moveTo(-3.4, -52); g.quadraticCurveTo(-10, -46, -14, -32); g.quadraticCurveTo(-7, -38, 3.4, -48); }
  g.closePath();
  fs(g, c, shade(c, 0.6), 0.5);
}

// ---------------------------------------------------------------- manos y zapatos
// Mano: (x, y) es la muñeca, (dx, dy) hacia dónde apuntan los dedos. thumb: lado del pulgar (+1 / -1 en el mundo).
function hand(g, P, x, y, dx, dy, thumb, open, dark) {
  const rot = Math.atan2(dy, dx) - Math.PI / 2;
  const k = P.B.hand;
  const skin = dark ? P.skinS : P.skin;
  const ts = thumb * (Math.cos(rot) >= 0 ? 1 : -1);
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(k, k);
  g.lineJoin = 'round';
  if (!open && DET) {
    // dedos (del meñique al índice), un poco doblados hacia dentro
    const F = [[-ts * 0.95, 4.1, 0.5], [-ts * 0.33, 4.75, 0.56], [ts * 0.3, 4.85, 0.56], [ts * 0.92, 4.45, 0.52]];
    for (const [fx, tip, w] of F) {
      g.beginPath();
      g.moveTo(fx - w, 2.2);
      g.bezierCurveTo(fx - w, 3.4, fx - w * 0.9, tip - 0.3, fx - w * 0.2, tip);
      g.quadraticCurveTo(fx + w * 0.4, tip + 0.1, fx + w * 0.85, tip - 0.5);
      g.bezierCurveTo(fx + w, 3.4, fx + w, 2.6, fx + w, 2.2);
      g.closePath();
      shaded(g, skin, fx - w, fx + w, P.skinL, 0.3);
      // uña
      ell(g, fx + w * 0.1, tip - 0.45, w * 0.45, 0.42); g.fillStyle = 'rgba(255,225,215,0.55)'; g.fill();
      // nudillo
      ell(g, fx, 3.2, w * 0.5, 0.18); g.fillStyle = 'rgba(120,55,45,0.12)'; g.fill();
    }
    // dorso de la mano
    g.beginPath();
    g.moveTo(-1.15, -0.4);
    g.bezierCurveTo(-1.55, 0.9, -1.6, 1.9, -1.5, 2.7);
    g.quadraticCurveTo(0, 3.1, 1.5, 2.7);
    g.bezierCurveTo(1.6, 1.9, 1.55, 0.9, 1.15, -0.4);
    g.closePath();
    shaded(g, skin, -1.6, 1.6, P.skinL, 0.3);
    // tendones suaves y sombra entre dedos
    g.strokeStyle = 'rgba(120,55,45,0.1)'; g.lineWidth = 0.18;
    for (const x of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(x * 0.5, 0.6); g.lineTo(x, 2.6); g.stroke(); }
    // pulgar por delante
    g.beginPath(); g.moveTo(ts * 1.0, 0.4); g.bezierCurveTo(ts * 2.1, 0.9, ts * 2.3, 2.4, ts * 1.95, 3.3); g.quadraticCurveTo(ts * 1.6, 3.75, ts * 1.2, 3.25); g.bezierCurveTo(ts * 1.2, 2.4, ts * 0.9, 1.6, ts * 0.7, 1.3); g.closePath();
    shaded(g, shade(skin, 0.98), ts > 0 ? 0.7 : -2.3, ts > 0 ? 2.3 : -0.7, P.skinL, 0.3);
    ell(g, ts * 1.72, 2.95, 0.32, 0.36, ts * 0.3); g.fillStyle = 'rgba(255,225,215,0.5)'; g.fill();
  } else if (!open) {
    g.beginPath();
    g.moveTo(-1.15, -0.4);
    g.bezierCurveTo(-1.65, 1.3, -1.8, 3.2, -1.2, 4.5);
    g.quadraticCurveTo(0, 5.5, 1.25, 4.5);
    g.bezierCurveTo(1.8, 3.2, 1.65, 1.3, 1.15, -0.4);
    g.closePath();
    shaded(g, skin, -1.8, 1.8, P.skinL, 0.4);
    g.beginPath(); g.moveTo(ts * 1.05, 0.5); g.quadraticCurveTo(ts * 2.5, 1.2, ts * 2.1, 3); g.quadraticCurveTo(ts * 1.5, 3.5, ts * 1.05, 2.6); g.closePath();
    fs(g, skin, P.skinL, 0.4);
    g.strokeStyle = 'rgba(120,60,50,0.35)'; g.lineWidth = 0.3;
    g.beginPath(); g.moveTo(-0.45, 3.4); g.lineTo(-0.5, 4.8); g.moveTo(0.35, 3.4); g.lineTo(0.35, 4.9); g.stroke();
  } else {
    rrect(g, -1.35, -0.4, 2.7, 3.2, 1.1);
    shaded(g, skin, -1.4, 1.4, P.skinL, 0.4);
    g.lineCap = 'round';
    const fingers = [[-1, 2.3, -0.16], [-0.35, 2.7, -0.05], [0.35, 2.6, 0.05], [1, 2.1, 0.16]];
    for (const [fx, len, a] of fingers) {
      g.beginPath(); g.moveTo(fx, 2.2); g.lineTo(fx + Math.sin(a) * len, 2.2 + Math.cos(a) * len);
      g.strokeStyle = P.skinL; g.lineWidth = 0.85; g.stroke();
      g.strokeStyle = skin; g.lineWidth = 0.55; g.stroke();
    }
    g.beginPath(); g.moveTo(ts * 1.1, 0.8); g.lineTo(ts * 2.6, 2.2);
    g.strokeStyle = P.skinL; g.lineWidth = 0.95; g.stroke();
    g.strokeStyle = skin; g.lineWidth = 0.65; g.stroke();
  }
  g.restore();
}

// Zapato de frente. (x, y) = tobillo, s = lado (-1 / 1)
function shoeFront(g, P, x, y, s, dark) {
  const B = P.B;
  const type = P.shoeType;
  const c = dark ? shade(P.shoes, 0.88) : P.shoes;
  const L = P.shoesL;
  const bot = y + 5;
  const w = B.foot;
  const cx = x + s * 0.3;
  const upper = (top = 4.1) => {
    g.beginPath();
    g.moveTo(cx - w * 0.75, bot - top);
    g.bezierCurveTo(cx - w * 1.05, bot - top * 0.65, cx - w * 1.1, bot - 1.3, cx - w, bot - 0.9);
    g.lineTo(cx + w, bot - 0.9);
    g.bezierCurveTo(cx + w * 1.1, bot - 1.3, cx + w * 1.05, bot - top * 0.65, cx + w * 0.75, bot - top);
    g.quadraticCurveTo(cx, bot - top - 0.8, cx - w * 0.75, bot - top);
    g.closePath();
  };
  if (type === 'botas') {
    rrect(g, x - B.an - 1.3, bot - 11, 2 * (B.an + 1.3), 9, 1.2); shaded(g, c, x - 3, x + 3, L);
    rrect(g, x - B.an - 1.5, bot - 11.2, 2 * (B.an + 1.5), 1.8, 0.8); shaded(g, shade(c, 0.85), x - 3, x + 3, L);
    upper(3.8); shaded(g, c, cx - w, cx + w, L);
    rrect(g, cx - w * 1.05, bot - 1.2, w * 2.1, 1.2, 0.5); fs(g, shade(c, 0.45), null);
    return;
  }
  if (type === 'sandalias' || type === 'bailarinas') {
    // pie (piel)
    g.beginPath(); g.moveTo(cx - w * 0.7, bot - 3.8); g.bezierCurveTo(cx - w * 1.05, bot - 2.4, cx - w, bot - 1, cx - w * 0.9, bot - 0.8); g.lineTo(cx + w * 0.9, bot - 0.8); g.bezierCurveTo(cx + w, bot - 1, cx + w * 1.05, bot - 2.4, cx + w * 0.7, bot - 3.8); g.quadraticCurveTo(cx, bot - 4.4, cx - w * 0.7, bot - 3.8); g.closePath();
    shaded(g, dark ? P.skinS : P.skin, cx - w, cx + w, P.skinL);
    if (type === 'sandalias') {
      rrect(g, cx - w * 1.05, bot - 1.1, w * 2.1, 1.1, 0.5); fs(g, shade(c, 0.7), null);
      g.strokeStyle = c; g.lineWidth = 0.9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - w * 0.85, bot - 1.8); g.lineTo(cx + w * 0.85, bot - 1.8); g.moveTo(cx - w * 0.7, bot - 3.4); g.quadraticCurveTo(cx, bot - 2.6, cx + w * 0.7, bot - 3.4); g.stroke();
    } else {
      g.beginPath(); g.moveTo(cx - w, bot - 2.3); g.quadraticCurveTo(cx, bot - 1.6, cx + w, bot - 2.3); g.bezierCurveTo(cx + w * 1.08, bot - 1.3, cx + w, bot - 0.8, cx + w * 0.9, bot - 0.5); g.lineTo(cx - w * 0.9, bot - 0.5); g.bezierCurveTo(cx - w, bot - 0.8, cx - w * 1.08, bot - 1.3, cx - w, bot - 2.3); g.closePath();
      shaded(g, c, cx - w, cx + w, L);
      ell(g, cx, bot - 2, 0.9, 0.5); fs(g, shade(c, 0.75), null);
      for (const k of [-1, 1]) { ell(g, cx + k * 0.8, bot - 2.1, 0.7, 0.45, k * 0.4); fs(g, shade(c, 0.8), null); }
    }
    return;
  }
  upper();
  shaded(g, c, cx - w, cx + w, L);
  if (type === 'zapatos') {
    rrect(g, cx - w * 1.05, bot - 1.1, w * 2.1, 1.1, 0.5); fs(g, shade(c, 0.45), null);
    ell(g, cx - w * 0.3, bot - 2.4, w * 0.35, 0.4); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
    return;
  }
  rrect(g, cx - w * 1.06, bot - 1.25, w * 2.12, 1.25, 0.55); fs(g, '#f5f5f5', '#bdbdbd', 0.3);
  g.strokeStyle = isLight(c) ? '#9e9e9e' : 'rgba(255,255,255,0.9)'; g.lineWidth = 0.35; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - 0.8, bot - 3.4); g.lineTo(cx + 0.8, bot - 3.2); g.moveTo(cx - 0.85, bot - 2.6); g.lineTo(cx + 0.85, bot - 2.4); g.stroke();
  ell(g, cx - w * 0.45, bot - 1.9, w * 0.3, 0.35); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
}

// Zapato de lado (mirando a la derecha). (x, y) = tobillo
function shoeSide(g, P, x, y, dark) {
  const type = P.shoeType;
  const c = dark ? shade(P.shoes, 0.88) : P.shoes;
  const L = P.shoesL;
  const bot = y + 5;
  const k = P.girl ? 0.92 : 1;
  const shape = (top = 4.3) => {
    g.beginPath();
    g.moveTo(x - 2.3 * k, bot - top);
    g.lineTo(x + 1 * k, bot - top - 0.2);
    g.quadraticCurveTo(x + 3.8 * k, bot - 3.4, x + 5.4 * k, bot - 1.8);
    g.quadraticCurveTo(x + 6 * k, bot - 0.5, x + 4.8 * k, bot - 0.3);
    g.lineTo(x - 2.6 * k, bot - 0.3);
    g.quadraticCurveTo(x - 3 * k, bot - top * 0.6, x - 2.3 * k, bot - top);
    g.closePath();
  };
  if (type === 'botas') {
    rrect(g, x - 2.5, bot - 11, 4.6, 8.4, 1.1); shaded(g, c, x - 2.5, x + 2.1, L);
    shape(); shaded(g, c, x - 2.6, x + 6, L);
    rrect(g, x - 2.8 * k, bot - 1.2, 8.6 * k, 1.2, 0.5); fs(g, shade(c, 0.45), null);
    return;
  }
  if (type === 'sandalias' || type === 'bailarinas') {
    g.beginPath(); g.moveTo(x - 2.2 * k, bot - 3.6); g.quadraticCurveTo(x + 3 * k, bot - 3.4, x + 5.2 * k, bot - 1.4); g.quadraticCurveTo(x + 5.6 * k, bot - 0.4, x + 4.6 * k, bot - 0.4); g.lineTo(x - 2.4 * k, bot - 0.4); g.quadraticCurveTo(x - 2.8 * k, bot - 2.2, x - 2.2 * k, bot - 3.6); g.closePath();
    shaded(g, dark ? P.skinS : P.skin, x - 2.6, x + 5.6, P.skinL);
    if (type === 'sandalias') {
      rrect(g, x - 2.7 * k, bot - 1, 8.4 * k, 1, 0.5); fs(g, shade(c, 0.7), null);
      g.strokeStyle = c; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x + 2.6 * k, bot - 3); g.lineTo(x + 3.4 * k, bot - 0.9); g.moveTo(x - 1.6 * k, bot - 3.4); g.lineTo(x - 1.2 * k, bot - 0.9); g.stroke();
    } else {
      g.beginPath(); g.moveTo(x - 2.5 * k, bot - 2.2); g.quadraticCurveTo(x + 2.6 * k, bot - 1.8, x + 5.3 * k, bot - 1.5); g.quadraticCurveTo(x + 5.7 * k, bot - 0.4, x + 4.6 * k, bot - 0.3); g.lineTo(x - 2.5 * k, bot - 0.3); g.closePath();
      shaded(g, c, x - 2.6, x + 6, L);
      ell(g, x + 3.6 * k, bot - 1.9, 0.8, 0.5); fs(g, shade(c, 0.75), null);
    }
    return;
  }
  shape();
  shaded(g, c, x - 2.6, x + 6, L);
  if (type === 'zapatos') {
    rrect(g, x - 2.8 * k, bot - 1.1, 8.6 * k, 1.1, 0.5); fs(g, shade(c, 0.45), null);
    ell(g, x + 3 * k, bot - 2.6, 1.2, 0.35, -0.4); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill();
    return;
  }
  rrect(g, x - 2.9 * k, bot - 1.25, 8.9 * k, 1.25, 0.55); fs(g, '#f5f5f5', '#bdbdbd', 0.3);
  g.fillStyle = isLight(c) ? '#9e9e9e' : 'rgba(255,255,255,0.9)';
  for (const [lx, ly] of [[0.6, -4.2], [1.6, -3.9], [2.6, -3.5]]) { ell(g, x + lx * k, bot + ly, 0.35, 0.28); g.fill(); }
}

// ---------------------------------------------------------------- piernas y brazos
// Pierna con la ropa que tenga. pts = [cadera, rodilla, pantorrilla, tobillo]
function legDraw(g, P, pts, dark, shin) {
  const B = P.B;
  const b = P.bottom;
  const dress = DRESS.has(P.top);
  const skin = dark ? P.skinS : P.skin;
  const pc = dark ? shade(P.bottomColor, 0.88) : P.bottomColor;
  const covered = !dress && COVER_LEGS.has(b);
  if (!covered) {
    limb(g, pts, [B.th, B.kn, B.ca, B.an], skin, P.skinL);
    const k = pts[1];
    if (DET) {
      const kg = g.createRadialGradient(k[0] - 0.4, k[1] - 0.4, 0, k[0], k[1], B.kn * 1.1);
      kg.addColorStop(0, 'rgba(255,255,255,0.16)'); kg.addColorStop(0.6, 'rgba(255,255,255,0.03)'); kg.addColorStop(1, 'rgba(120,55,45,0)');
      g.fillStyle = kg; ell(g, k[0], k[1], B.kn * 1.1, B.kn * 1.3); g.fill();
      g.beginPath(); g.moveTo(k[0] - B.kn * 0.55, k[1] + 1.4); g.quadraticCurveTo(k[0], k[1] + 2.1, k[0] + B.kn * 0.55, k[1] + 1.4);
      g.strokeStyle = 'rgba(120,55,45,0.1)'; g.lineWidth = 0.35; g.stroke();
      // espinilla con brillo
      const sh2 = lerp(k, pts[3], 0.45);
      ell(g, sh2[0] - 0.5, sh2[1], 0.5, 4.5); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
    } else {
      g.beginPath(); g.moveTo(k[0] - B.kn * 0.5, k[1] + 0.5); g.quadraticCurveTo(k[0], k[1] + 1.4, k[0] + B.kn * 0.5, k[1] + 0.5);
      g.strokeStyle = 'rgba(120,60,50,0.18)'; g.lineWidth = 0.3; g.stroke();
    }
  }
  if (dress || b === 'nada' || (shin && b === 'corto')) return;
  if (b === 'pantalon') {
    const ws = P.girl ? [B.th + 0.45, B.kn + 0.7, B.ca + 0.45, B.an + 1.05] : [B.th + 0.6, B.kn + 1.05, B.ca + 0.6, B.an + 1.65];
    limb(g, pts, ws, pc, P.bottomL);
    // costura y dobladillo
    const [, , , a] = pts;
    if (DET) {
      g.save();
      taper(g, pts, ws);
      g.clip();
      const pat = clothPattern(g);
      if (pat) { g.globalAlpha = 0.9; g.fillStyle = pat; g.fillRect(-20, -50, 40, 50); g.globalAlpha = 1; }
      const kn = pts[1];
      for (const [dy, w2, al] of [[-1.6, 0.9, 0.12], [0.2, 1, 0.14], [1.8, 0.8, 0.1]]) {
        g.beginPath(); g.moveTo(kn[0] - ws[1] * w2, kn[1] + dy); g.quadraticCurveTo(kn[0], kn[1] + dy + 0.9, kn[0] + ws[1] * w2, kn[1] + dy - 0.3);
        g.strokeStyle = `rgba(0,0,0,${al})`; g.lineWidth = 0.55; g.stroke();
        g.beginPath(); g.moveTo(kn[0] - ws[1] * w2, kn[1] + dy - 0.5); g.quadraticCurveTo(kn[0], kn[1] + dy + 0.4, kn[0] + ws[1] * w2, kn[1] + dy - 0.8);
        g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 0.35; g.stroke();
      }
      for (const dy of [-2.6, -4.4]) {
        g.beginPath(); g.moveTo(a[0] - ws[3], a[1] + dy); g.quadraticCurveTo(a[0], a[1] + dy - 0.7, a[0] + ws[3], a[1] + dy + 0.2);
        g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.5; g.stroke();
      }
      g.restore();
      const side = pts[0][0] >= 0 ? 1 : -1;
      g.setLineDash([0.5, 0.45]);
      g.strokeStyle = 'rgba(230,170,80,0.55)'; g.lineWidth = 0.14;
      g.beginPath(); g.moveTo(pts[0][0] + side * (ws[0] - 0.6), pts[0][1] + 3); g.lineTo(pts[1][0] + side * (ws[1] - 0.5), pts[1][1]); g.lineTo(a[0] + side * (ws[3] - 0.45), a[1] - 2); g.stroke();
      g.setLineDash([]);
    } else {
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 0.35;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1] + 3); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(a[0], a[1] - 2); g.stroke();
    }
    rrect(g, a[0] - ws[3] - 0.1, a[1] - 1.4, 2 * ws[3] + 0.2, 1.6, 0.6); fs(g, shade(pc, 1.1), P.bottomL, 0.3);
  } else if (b === 'chandal') {
    limb(g, pts, [B.th + 0.8, B.kn + 1.1, B.ca + 0.9, B.an + 0.6], pc, P.bottomL);
    const a = pts[3];
    rrect(g, a[0] - B.an - 0.8, a[1] - 1.6, 2 * B.an + 1.6, 1.8, 0.8); fs(g, shade(pc, 0.85), P.bottomL, 0.3);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.6;
    const side = pts[0][0] >= 0 ? 1 : -1;
    g.beginPath(); g.moveTo(pts[0][0] + side * (B.th + 0.4), pts[0][1] + 2); g.lineTo(pts[1][0] + side * (B.kn + 0.8), pts[1][1]); g.lineTo(a[0] + side * (B.an + 0.5), a[1] - 1.8); g.stroke();
  } else if (b === 'mallas') {
    limb(g, pts, [B.th + 0.15, B.kn + 0.12, B.ca + 0.12, B.an + 0.12], pc, P.bottomL);
  } else if (b === 'corto') {
    const t = P.girl ? 0.38 : 0.62;
    const end = lerp(pts[0], pts[1], t);
    limb(g, [pts[0], end], [B.th + 0.9, B.th + 0.4], pc, P.bottomL);
    if (!P.girl) { g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(end[0] - B.th, end[1] - 1.2); g.lineTo(end[0] + B.th, end[1] - 1.2); g.stroke(); }
  }
}

// Parte de arriba del pantalón (entre las piernas)
function hips(g, P) {
  const B = P.B;
  const b = P.bottom;
  if (DRESS.has(P.top) || !(COVER_LEGS.has(b) || b === 'corto')) return;
  g.beginPath();
  g.moveTo(-B.wa - 0.4, -52);
  g.lineTo(B.wa + 0.4, -52);
  g.quadraticCurveTo(B.hp + 0.6, -49, B.hp + 0.3, -46);
  g.lineTo(1.2, -43.6);
  g.quadraticCurveTo(0, -42.6, -1.2, -43.6);
  g.lineTo(-B.hp - 0.3, -46);
  g.quadraticCurveTo(-B.hp - 0.6, -49, -B.wa - 0.4, -52);
  g.closePath();
  shaded(g, P.bottomColor, -B.hp, B.hp, P.bottomL);
  if (b === 'pantalon') { g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(0.4, -47.4); g.quadraticCurveTo(0.6, -45, 0, -43.6); g.stroke(); }
}

// Brazo: pts = [hombro, codo, muñeca]. La manga según la ropa.
function armDraw(g, P, pts, dark, opts = {}) {
  const B = P.B;
  const t = P.top;
  const skin = dark ? P.skinS : P.skin;
  const sc = dark ? shade(P.topColor, 0.88) : P.topColor;
  const long = LONG_SLEEVE.has(t) || (t === 'gala' && P.gala.sleeves === 'largas');
  const noSleeve = NO_SLEEVE.has(t) || (t === 'gala' && P.gala.sleeves === 'tirantes');
  const puff = PUFF.has(t) || (t === 'gala' && P.gala.sleeves === 'globo');
  const [S, E, W] = pts;
  if (long) {
    limb(g, pts, [B.up + 0.75, B.fo + 0.7, B.wr + 0.8], sc, P.topL);
    if (t === 'sudadera' || t === 'jersey' || t === 'rebeca' || t === 'pijama') {
      const a = lerp(E, W, 0.82);
      limb(g, [a, W], [B.wr + 0.9, B.wr + 0.85], shade(sc, 0.88), P.topL);
    }
  } else {
    limb(g, pts, [B.up, B.fo, B.wr], skin, P.skinL);
    if (!noSleeve) {
      if (puff) {
        ell(g, S[0] + (E[0] - S[0]) * 0.14, S[1] + (E[1] - S[1]) * 0.18, B.up + 1.4, 2.8, Math.atan2(E[1] - S[1], E[0] - S[0]) - Math.PI / 2);
        shaded(g, sc, S[0] - 3, S[0] + 3, P.topL);
      } else {
        const a = lerp(S, E, 0.46);
        limb(g, [lerp(S, E, -0.05), a], [B.up + 0.9, B.up + 1.05], sc, P.topL, true);
        g.beginPath(); const d = Math.hypot(E[0] - S[0], E[1] - S[1]) || 1; const nx = -(E[1] - S[1]) / d; const ny = (E[0] - S[0]) / d; const w2 = B.up + 0.75;
        g.moveTo(a[0] + nx * w2, a[1] + ny * w2 - 0.6); g.lineTo(a[0] - nx * w2, a[1] - ny * w2 - 0.6); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 0.35; g.stroke();
      }
    }
  }
  // mano
  const d = [W[0] - E[0], W[1] - E[1]];
  hand(g, P, W[0], W[1], d[0], d[1], opts.thumb ?? (S[0] > 0 ? -1 : 1), opts.open, dark);
}

// ---------------------------------------------------------------- dibujo completo
// (x, y) = punto entre los pies, h = altura en píxeles.
// opt: { dir: front|back|left|right, pose: stand|walk|sit, step, blink, eyesClosed, mood, mouth, hold, pajama, look,
//        breath (segundos: respirar), arms: wave|cheer|yawn, armT (segundos) }
export function drawAvatar(g, av, x, y, h, opt = {}) {
  const u = h / 100;
  const P = palette(av, opt);
  const B = P.B;
  let dir = opt.dir || 'front';
  const pose = opt.pose || 'stand';
  if (pose === 'sit') dir = 'front';
  const view = dir === 'left' || dir === 'right' ? 'side' : dir;
  const step = opt.step || 0;
  const walking = pose === 'walk';
  const sit = pose === 'sit';
  const bob = walking ? Math.abs(Math.sin(step)) * 1.2 : 0;
  const AG = ageStage(opt.age ?? av.age);
  HKV = AG.hk;
  SYV = AG.sy;
  g.save();
  g.translate(x, y);
  g.scale(dir === 'left' ? -u : u, u);
  g.scale(AG.s, AG.s * AG.sy);
  g.translate(0, -bob);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // nivel de detalle según lo grande que se vea (en píxeles de la pantalla)
  const m = g.getTransform ? g.getTransform() : null;
  DET = !m || Math.hypot(m.a, m.b) * HKV > 2.6;
  setHairLook(P, DET);
  const dress = DRESS.has(P.top);
  const fullSkirt = isFull(P);
  const hasSkirt = dress || P.bottom === 'falda' || P.bottom === 'faldalarga' || P.bottom === 'tutu';
  const capeColor = ['#ef5350', '#ff9800', '#f06292', '#b71c1c'].includes(P.accentColor) ? '#1e88e5' : '#e53935';

  if (view === 'side') {
    const sw = walking ? Math.sin(step) : 0;
    const legPts = (k) => {
      const a = sw * 0.5 * k;
      const hip = [0.2, -47.4 + UP];
      const knee = [hip[0] + Math.sin(a) * 20.6, hip[1] + Math.cos(a) * 20.6];
      const bend = Math.max(0, -k * sw) * 0.7;
      const ank = [knee[0] + Math.sin(a - bend) * 19.8, Math.min(knee[1] + Math.cos(a - bend) * 19.8, -4.6)];
      return [hip, knee, lerp(knee, ank, 0.45), ank];
    };
    const armPts = (k) => {
      const a = -sw * 0.55 * k;
      const s = [0.4, -72.2];
      const e = [s[0] + Math.sin(a) * 12.6, s[1] + Math.cos(a) * 12.6];
      const w = [e[0] + Math.sin(a + 0.25) * 11, e[1] + Math.cos(a + 0.25) * 11];
      return [s, e, w];
    };
    g.save();
    g.translate(0, UP);
    if (P.top === 'superheroe' || P.prince) cape(g, 'side', P.prince ? P.prince.cape : capeColor);
    if (P.top === 'hada') wings(g, 'side');
    if (P.top === 'astronauta') backpack(g, 'side');
    if (P.top === 'dino') tail(g, P, 'side');
    if (!opt.hold) armDraw(g, P, armPts(-1), true, { thumb: 1 });
    g.restore();
    for (const k of [-1, 1]) {
      const lp = legPts(k);
      if (!fullSkirt) legDraw(g, P, lp, k < 0);
      shoeSide(g, P, lp[3][0], lp[3][1], k < 0);
    }
    g.translate(0, UP);
    // cadera de perfil
    if (COVER_LEGS.has(P.bottom) || P.bottom === 'corto') {
      if (!dress) { rrect(g, -5.8, -52, 11.2, 8.6, 3.2); shaded(g, P.bottomColor, -5.8, 5.4, P.bottomL); }
    }
    if (hasSkirt) skirt(g, P, 'side');
    // cuello y torso de perfil
    limb(g, [[0.6, -80.2], [0.6, -74.4]], [B.neck * 0.9, B.neck * 1.05], P.skinS, P.skinL);
    const fr = P.girl ? 4.5 : 5.2;
    const hemY = dress ? -55.6 : -46.8;
    g.beginPath();
    g.moveTo(-3.6, -75.2);
    g.quadraticCurveTo(-6, -72.6, -5.6, -66);
    g.quadraticCurveTo(-4.8, -59.6, P.girl ? -4.6 : -5, -56.4);
    g.quadraticCurveTo(P.girl ? -6.4 : -5.8, -51, -5.8, hemY);
    g.lineTo(fr - 0.2, hemY);
    g.quadraticCurveTo(fr, -51, fr - (P.girl ? 0.8 : 0.4), -56.4);
    g.quadraticCurveTo(fr + 0.2, -61, fr + 0.4, -65.6);
    g.quadraticCurveTo(fr + 0.2, -73, 2.4, -75.4);
    g.closePath();
    if (P.top === 'tirantes') {
      shaded(g, P.skin, -5.4, 5, P.skinL);
      g.save(); g.beginPath(); g.rect(-10, -70.2, 20, 30); g.clip();
      g.beginPath(); g.moveTo(-5.4, -72); g.lineTo(fr + 1, -72); g.lineTo(fr + 1, hemY); g.lineTo(-5.6, hemY); g.closePath();
      shaded(g, P.topColor, -5.4, 5, P.topL); g.restore();
      g.beginPath(); g.moveTo(0, -70); g.lineTo(0.4, -75); g.strokeStyle = P.topColor; g.lineWidth = 1.1; g.stroke();
    } else shaded(g, P.topColor, -5.4, fr, P.topL);
    if (P.top === 'sudadera') { g.beginPath(); g.moveTo(-3.4, -76); g.quadraticCurveTo(-7, -75, -5.6, -69); g.quadraticCurveTo(-3.4, -71, -2.4, -75); g.closePath(); shaded(g, shade(P.topColor, 0.88), -7, -2, P.topL); }
    if (P.top === 'karate') { g.fillStyle = P.accentColor; g.fillRect(-5, -50.6, fr + 5, 2.4); }
    if (P.top === 'pirata') { g.save(); g.clip(); stripes(g, '#e53935', -6, 6, -72, -46, 3.2); g.restore(); }
    if (P.print === 'rayas' && PRINTABLE.has(P.top)) { g.save(); g.beginPath(); g.rect(-5.6, -76, fr + 6, 30); g.clip(); stripes(g, isLight(P.topColor) ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.35)', -6, 6, -72, -46); g.restore(); }
    g.save(); g.translate(0.4, 0.9);
    inHead(g, () => { headSide(g, P, av, opt); accessory(g, P, 'side'); });
    g.restore();
    if (opt.hold) {
      armDraw(g, P, [[0.4, -72.2], [5.4, -62], [10.6, -64]], false, { thumb: -1 });
      emoji(g, opt.hold, 12.6, -67, 10);
    } else if (opt.arms === 'cheer' || opt.arms === 'wave') {
      const w = Math.sin((opt.armT || 0) * 13);
      armDraw(g, P, [[0.4, -72.2], [4.6, -82], [6 + w * 2, -92]], false, { open: true, thumb: 1 });
    } else armDraw(g, P, armPts(1), false, { thumb: -1 });
    g.restore();
    return;
  }

  const back = view === 'back';
  const sw = walking ? Math.sin(step) : 0;
  // el pelo largo y la falda se balancean al andar, al bailar y un poquito al respirar
  const sway = opt.sway ?? (walking ? Math.sin(step) * 0.075 : opt.arms === 'cheer' || opt.arms === 'open' ? Math.sin((opt.armT || 0) * 7) * 0.06 : opt.breath != null ? Math.sin(opt.breath * 1.7) * 0.022 : 0);
  const swayAt = (py, k = 1) => { g.translate(0, py); g.transform(1, 0, -sway * k, 1, 0, 0); g.translate(0, -py); };
  if (sit) g.translate(0, UP);
  if (!back) {
    g.save();
    if (!sit) g.translate(0, UP);
    if (P.top === 'superheroe' || P.prince) { g.save(); swayAt(-74, 0.8); cape(g, 'front', P.prince ? P.prince.cape : capeColor); g.restore(); }
    if (P.top === 'hada') wings(g, 'front');
    if (P.top === 'dino') tail(g, P, 'front');
    if (P.top !== 'dino') { g.save(); swayAt(-95); inHead(g, () => frontBack(g, P, av)); g.restore(); }
    g.restore();
  }
  // piernas
  for (const s of [-1, 1]) {
    const lift = walking ? Math.max(0, Math.sin(step + (s > 0 ? Math.PI : 0))) * 3 : 0;
    const hx = s * B.lx;
    if (sit) {
      const hip = [hx, -46.4];
      const knee = [hx * 1.06, -40.8];
      const ank = [hx * 1.06, -19.6];
      if (!fullSkirt) legDraw(g, P, [knee, lerp(knee, ank, 0.35), lerp(knee, ank, 0.6), ank], false, true);
      shoeFront(g, P, ank[0], ank[1], s, false);
      if (s > 0 && !fullSkirt) {
        // regazo: los muslos vienen hacia nosotros y se ven cortos
        const cov = (COVER_LEGS.has(P.bottom) || P.bottom === 'corto') && !dress;
        const lc = cov ? P.bottomColor : P.skin;
        const ll = cov ? P.bottomL : P.skinL;
        for (const k of [-1, 1]) {
          const kx = k * B.lx * 1.03;
          const w = B.th + (cov ? 0.55 : 0.15);
          rrect(g, kx - w, -48.2, 2 * w, 9.4, w * 0.9);
          shaded(g, lc, kx - w, kx + w, ll);
          ell(g, kx, -40.6, w * 0.7, 0.5); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fill();
        }
      }
      continue;
    }
    const hip = [hx, -47.6 + UP];
    const knee = [hx * 0.97, KNEE_Y - lift * 0.5];
    const ank = [hx * 0.95, ANKLE_Y - lift];
    legDraw(g, P, [hip, knee, lerp(knee, ank, 0.42), ank], false);
    shoeFront(g, P, ank[0], ank[1], s, false);
  }
  if (!sit) g.translate(0, UP);
  if (!sit) hips(g, P);
  if (hasSkirt) { g.save(); if (!sit) swayAt(-52, -0.9); skirt(g, P, 'front', sit && !fullSkirt); g.restore(); }
  // respirar (de pie y quieto): sube y baja un poco el cuerpo
  if (opt.breath != null && !walking && !sit) g.translate(0, -(Math.sin(opt.breath * 2.4) + 1) * 0.35);
  // cuello
  limb(g, [[0, -80.4], [0, -74.6]], [B.neck, B.neck + 0.4], P.skinS, P.skinL);
  if (!back) {
    // sombra de la barbilla en el cuello
    const cg = g.createLinearGradient(0, -79.6, 0, -76.2);
    cg.addColorStop(0, 'rgba(90,40,30,0.32)'); cg.addColorStop(1, 'rgba(90,40,30,0)');
    g.fillStyle = cg; g.fillRect(-B.neck - 0.4, -80, B.neck * 2 + 0.8, 4);
  } else { ell(g, 0, -77.6, B.neck + 0.3, 1.4); g.fillStyle = 'rgba(90,40,30,0.18)'; g.fill(); }
  // brazos (detrás del torso: así el hombro queda natural)
  const gest = opt.arms;
  const at = opt.armT || 0;
  for (const s of [-1, 1]) {
    const S = [s * (B.ax - 0.9), -70.4];
    if (opt.hold && s > 0 && !back) continue;
    if (gest === 'yawn' && s < 0 && !back) continue; // la mano va a la boca (se pinta después)
    if (gest === 'cheer') {
      const w = Math.sin(at * 14 + (s > 0 ? 0 : 1.5)) * 1.4;
      armDraw(g, P, [S, [s * (B.ax + 4.6), -81.4 + w * 0.3], [s * (B.ax + 6.2) + w * 0.4, -91.6 + w]], false, { open: true, thumb: -s });
      continue;
    }
    if (gest === 'wave' && s > 0 && !back) {
      const w = Math.sin(at * 13);
      armDraw(g, P, [S, [B.ax + 6, -79.4], [B.ax + 6.2 + w * 3, -90.4 + Math.abs(w) * 0.5]], false, { open: true, thumb: -1 });
      continue;
    }
    if ((gest === 'talk' || gest === 'clap') && !back) continue; // van por delante del cuerpo (se pintan después)
    if (gest === 'open') {
      const w = Math.sin(at * 4 + (s > 0 ? 0 : 1)) * 1.2;
      armDraw(g, P, [S, [s * (B.ax + 5.4), -69 + w * 0.3], [s * (B.ax + 10.6), -67.4 + w]], back, { open: true, thumb: -s });
      continue;
    }
    // brazos colgando (al andar se balancean)
    const swing = sw * (s > 0 ? 1 : -1) * 3.2;
    armDraw(g, P, [S, [s * (B.ax + 1.3), -59.6 + swing * 0.25], [s * (B.ax + 1.7) + swing * 0.45, -48.4 + swing]], back);
  }
  topFront(g, P, back);
  if (P.top !== 'dino' && P.top !== 'astronauta') torsoLight(g, P, back);
  if ((gest === 'talk' || gest === 'clap') && !back) {
    for (const s of [-1, 1]) {
      const S = [s * B.ax, -71.8];
      if (gest === 'talk') {
        // manos que acompañan al hablar
        const w = Math.sin(at * (s > 0 ? 5 : 3.6) + (s > 0 ? 0 : 2));
        const up = s > 0 ? 1 : 0.4;
        armDraw(g, P, [S, [s * (B.ax + 1.8), -61.8], [s * (B.ax - 0.6 + w * 1.5 * up), -62.5 - up * (3.4 + w * 1.8)]], false, { open: true, thumb: -s });
      } else {
        const o = (Math.sin(at * 16) + 1) / 2;
        armDraw(g, P, [S, [s * (B.ax + 2.2), -61.4], [s * (1.1 + o * 2.6), -66.6]], false, { open: true, thumb: -s });
      }
    }
  }
  if (back && (P.top === 'superheroe' || P.prince)) cape(g, 'back', P.prince ? P.prince.cape : capeColor);
  if (back && P.top === 'astronauta') backpack(g, 'back');
  if (back && P.top === 'hada') wings(g, 'back');
  if (back && P.top === 'dino') tail(g, P, 'back');
  if (back) {
    inHead(g, () => {
      headBack(g, P, av);
      if (P.top !== 'dino') { g.save(); swayAt(-96); backOver(g, P, av); g.restore(); }
      accessory(g, P, 'back');
    });
  } else {
    inHead(g, () => {
      headFront(g, P, av, gest === 'yawn' ? { ...opt, mouth: 'yawn', eyesClosed: true } : gest === 'cheer' ? { ...opt, laugh: true, mouth: 'open' } : opt);
      accessory(g, P, 'front');
    });
    if (gest === 'yawn') armDraw(g, P, [[-B.ax, -71.6], [-B.ax - 2, -63], [-2.4, -77.8]], false, { thumb: 1 });
    if (opt.hold) {
      armDraw(g, P, [[B.ax, -72.2], [B.ax + 2.6, -60.4], [B.ax - 2.2, -56.6]], false, { thumb: 1 });
      emoji(g, opt.hold, B.ax - 2.6, -59.6, 10);
    }
  }
  g.restore();
}

// Solo la cabeza de frente (en la cama o en la bañera). r = radio de la cabeza en píxeles.
export function drawHead(g, av, hx, hy, r, opt = {}) {
  const k = r / HR;
  const P = palette(av, { pajama: true });
  g.save();
  g.translate(hx - HX * k, hy - HY * k);
  g.scale(k, k);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (P.top === 'dino') P.top = 'pijama';
  const m = g.getTransform ? g.getTransform() : null;
  DET = !m || Math.hypot(m.a, m.b) > 2.6;
  setHairLook(P, DET);
  frontBack(g, P, av);
  headFront(g, P, av, { eyesClosed: opt.eyesClosed !== false, mood: 'happy' });
  g.restore();
}

// Dibujo grande para la pantalla de creación.
export function drawPortrait(canvas, av, opt = {}) {
  const g = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  g.clearRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#e3f2fd');
  grad.addColorStop(1, '#fff6e9');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // zoom 0: de cuerpo entero; 1: de cerca (cara y pelo)
  const z = Math.max(0, Math.min(1, opt.zoom || 0));
  const e = z * z * (3 - 2 * z);
  const ah = ageHeight(opt.age ?? av.age);
  const h = (H * (0.86 + (2.16 - 0.86) * e)) / (Math.max(1, ah) * (1 - e) + e);
  // de cerca: la cara queda en el mismo sitio aunque sea más alto o más bajo
  const foot = H * (0.95 + (2.28 - 0.95) * e) + e * (ah - 1) * h * 1.02;
  g.fillStyle = `rgba(0,0,0,${0.08 * (1 - e)})`;
  g.beginPath(); g.ellipse(W / 2, foot, W * 0.17, H * 0.025, 0, 0, Math.PI * 2); g.fill();
  drawAvatar(g, av, W / 2, foot, h, opt);
}

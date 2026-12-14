// Mi Vida: el personaje. Dibujado con canvas en "unidades" (0 = suelo, -100 = arriba de la cabeza).
// Se puede ver de frente, de espaldas y de lado (izquierda / derecha), andando, de pie o sentado.
// Todo es original: formas sencillas, sin personajes conocidos.

export const SKINS = ['#ffe0cc', '#f6cba9', '#e8b38a', '#c98e62', '#9c6942', '#6b4429'];
export const HAIR_COLORS = ['#2a1c13', '#553521', '#8a5a2e', '#c4894a', '#e9c46f', '#c4532b', '#ef7fb4', '#8e6bd1', '#4a9ae6', '#3fbfa8'];
export const EYE_COLORS = ['#5b3a29', '#2f7fd6', '#3f9a4f', '#8d6e63', '#7e57c2', '#212121'];
export const CLOTH_COLORS = ['#ef5350', '#ff9800', '#ffd54f', '#66bb6a', '#26a69a', '#29b6f6', '#3949ab', '#ab47bc', '#f06292', '#ffffff', '#9e9e9e', '#37474f'];
export const HAIR_STYLES = [
  ['corto', 'Corto'], ['flequillo', 'Flequillo'], ['rizado', 'Rizado'], ['rapado', 'Rapado'], ['melena', 'Melena'],
  ['largo', 'Largo'], ['ondas', 'Ondas'], ['coleta', 'Coleta'], ['coletas', 'Dos coletas'], ['trenza', 'Trenza'], ['mono', 'Moño'],
];
export const TOPS = [['camiseta', 'Camiseta'], ['larga', 'Manga larga'], ['sudadera', 'Sudadera'], ['camisa', 'Camisa'], ['vestido', 'Vestido']];
export const BOTTOMS = [['pantalon', 'Pantalón'], ['corto', 'Pantalón corto'], ['falda', 'Falda']];
export const ACCESSORIES = [['nada', 'Nada'], ['gafas', 'Gafas'], ['gorra', 'Gorra'], ['lazo', 'Lazo'], ['diadema', 'Diadema']];
// Ropa especial (se compra en la tienda de ropa del barrio)
export const SPECIAL_TOPS = [
  ['princesa', 'Vestido de princesa'], ['hada', 'Vestido de hada'], ['karate', 'Traje de kárate'], ['superheroe', 'Traje de superhéroe'],
  ['astronauta', 'Traje de astronauta'], ['pirata', 'Ropa de pirata'], ['dino', 'Disfraz de dinosaurio'], ['chef', 'Chaqueta de chef'],
];
export const SPECIAL_BOTTOMS = [['tutu', 'Tutú']];
export const SPECIAL_ACCS = [['corona', 'Corona'], ['tiara', 'Tiara'], ['orejas', 'Orejas de gato'], ['sombrero', 'Sombrero'], ['panuelo', 'Pañuelo pirata'], ['gorrochef', 'Gorro de chef'], ['casco', 'Casco espacial']];

const LONG = new Set(['largo', 'ondas']);

export function defaultAvatar(gender = 'chica') {
  return gender === 'chico'
    ? { name: '', gender, skin: SKINS[1], hair: 'corto', hairColor: HAIR_COLORS[1], eyes: EYE_COLORS[0], lashes: false, freckles: false, top: 'camiseta', topColor: CLOTH_COLORS[5], bottom: 'pantalon', bottomColor: CLOTH_COLORS[6], shoes: CLOTH_COLORS[11], acc: 'nada', accColor: CLOTH_COLORS[0] }
    : { name: '', gender, skin: SKINS[0], hair: 'largo', hairColor: HAIR_COLORS[4], eyes: EYE_COLORS[1], lashes: true, freckles: false, top: 'vestido', topColor: CLOTH_COLORS[8], bottom: 'pantalon', bottomColor: CLOTH_COLORS[6], shoes: CLOTH_COLORS[9], acc: 'lazo', accColor: CLOTH_COLORS[0] };
}

export function randomAvatar(gender) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const g = gender || pick(['chico', 'chica']);
  const girl = g === 'chica';
  return {
    ...defaultAvatar(g),
    skin: pick(SKINS),
    hair: pick(girl ? ['melena', 'largo', 'ondas', 'coleta', 'coletas', 'trenza', 'mono', 'rizado'] : ['corto', 'flequillo', 'rizado', 'rapado', 'melena']),
    hairColor: pick(HAIR_COLORS.slice(0, 6)),
    eyes: pick(EYE_COLORS),
    freckles: Math.random() < 0.3,
    top: pick(girl ? ['camiseta', 'larga', 'sudadera', 'vestido'] : ['camiseta', 'larga', 'sudadera', 'camisa']),
    topColor: pick(CLOTH_COLORS),
    bottom: pick(girl ? ['pantalon', 'falda', 'corto'] : ['pantalon', 'corto']),
    bottomColor: pick(CLOTH_COLORS),
    shoes: pick(CLOTH_COLORS),
    acc: pick(girl ? ['nada', 'lazo', 'diadema', 'gafas'] : ['nada', 'gorra', 'gafas']),
    accColor: pick(CLOTH_COLORS),
  };
}

// Personaje siempre igual a partir de una semilla (para los vecinos).
export function seededAvatar(seed, gender) {
  let t = [...String(seed)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 11);
  const r = () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const girl = gender === 'chica';
  return {
    ...defaultAvatar(gender),
    skin: pick(SKINS),
    hair: pick(girl ? ['melena', 'largo', 'ondas', 'coleta', 'coletas', 'trenza', 'mono', 'rizado'] : ['corto', 'flequillo', 'rizado', 'rapado', 'corto']),
    hairColor: pick(HAIR_COLORS.slice(0, 6)),
    eyes: pick(EYE_COLORS),
    freckles: r() < 0.3,
    top: pick(girl ? ['camiseta', 'sudadera', 'vestido', 'larga'] : ['camiseta', 'sudadera', 'camisa', 'larga']),
    topColor: pick(CLOTH_COLORS),
    bottom: pick(girl ? ['pantalon', 'falda', 'corto'] : ['pantalon', 'corto']),
    bottomColor: pick(CLOTH_COLORS),
    shoes: pick(CLOTH_COLORS),
    acc: pick(girl ? ['nada', 'lazo', 'diadema', 'gafas'] : ['nada', 'gorra', 'gafas']),
    accColor: pick(CLOTH_COLORS),
  };
}

// ---------- utilidades ----------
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

function fs(g, fill, line, lw = 0.9) {
  g.fillStyle = fill;
  g.fill();
  if (line) {
    g.lineWidth = lw;
    g.strokeStyle = line;
    g.stroke();
  }
}

// Trozo de cuerpo redondeado (brazo, pierna) entre varios puntos.
function limb(g, pts, w, fill, line) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (line) { g.strokeStyle = line; g.lineWidth = w + 1.6; g.stroke(); }
  g.strokeStyle = fill;
  g.lineWidth = w;
  g.stroke();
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
  g.fillText(ch, x, y);
}

// Colores del personaje
function palette(av, opt) {
  const pj = opt.pajama;
  const top = pj ? 'pijama' : av.top;
  let bottom = pj ? 'pantalon' : av.bottom;
  const topColor = pj ? '#90caf9' : av.topColor;
  let bottomColor = pj ? '#90caf9' : av.bottomColor;
  if (top === 'karate') { bottom = 'pantalon'; bottomColor = '#fafafa'; }
  if (top === 'superheroe') { bottom = 'pantalon'; bottomColor = topColor; }
  if (top === 'astronauta') { bottom = 'pantalon'; bottomColor = '#eceff1'; }
  if (top === 'dino') { bottom = 'pantalon'; bottomColor = topColor; }
  if (top === 'chef') { bottom = 'pantalon'; bottomColor = '#37474f'; }
  const acc = pj ? 'nada' : top === 'astronauta' ? 'casco' : av.acc;
  const realTop = top === 'karate' ? '#fafafa' : top === 'chef' ? '#ffffff' : top === 'astronauta' ? '#eceff1' : topColor;
  const shoes = pj ? '#f8bbd0' : top === 'astronauta' ? '#90a4ae' : av.shoes;
  return {
    skin: av.skin,
    skinS: shade(av.skin, 0.86),
    skinL: shade(av.skin, 0.6),
    hair: av.hairColor,
    hairS: shade(av.hairColor, 0.72),
    hairL: shade(av.hairColor, 0.5),
    hairH: shade(av.hairColor, 1.35),
    top,
    topColor: realTop,
    accentColor: topColor,
    topL: shade(realTop === '#ffffff' || realTop === '#fafafa' || realTop === '#eceff1' ? '#bdbdbd' : realTop, 0.68),
    bottom,
    bottomColor,
    bottomL: shade(bottomColor === '#ffffff' || bottomColor === '#fafafa' ? '#bdbdbd' : bottomColor, 0.68),
    shoes,
    shoesL: shade(shoes === '#ffffff' ? '#bdbdbd' : shoes, 0.6),
    acc,
    accColor: av.accColor || '#ef5350',
    eyes: av.eyes,
  };
}

const LONG_SLEEVE = new Set(['larga', 'sudadera', 'camisa', 'pijama', 'superheroe', 'astronauta', 'dino', 'chef', 'pirata']);
const FULL_SKIRT = new Set(['princesa']);
const DRESS = new Set(['vestido', 'princesa', 'hada']);

// ---------- cabeza ----------
const HX = 0;
const HY = -84;
const HR = 12;

function hairCap(g, P, av) {
  // casquete de pelo (vista de frente)
  const st = av.hair;
  g.beginPath();
  if (st === 'rapado') {
    g.moveTo(-11.6, -84);
    g.bezierCurveTo(-12, -95, -5, -97, 0, -97);
    g.bezierCurveTo(5, -97, 12, -95, 11.6, -84);
    g.quadraticCurveTo(8, -92, 0, -92.5);
    g.quadraticCurveTo(-8, -92, -11.6, -84);
    g.globalAlpha = 0.75;
    fs(g, P.hair, null);
    g.globalAlpha = 1;
    return;
  }
  g.moveTo(-12.4, -78);
  g.bezierCurveTo(-14, -94, -7, -99.5, 0, -99.5);
  g.bezierCurveTo(7, -99.5, 14, -94, 12.4, -78);
  if (st === 'flequillo') {
    g.lineTo(11.3, -84);
    g.quadraticCurveTo(10, -88.5, 7, -88.8);
    for (let i = 0; i < 4; i++) { const x0 = 7 - i * 3.5; g.quadraticCurveTo(x0 - 1.75, -87, x0 - 3.5, -88.8); }
    g.quadraticCurveTo(-10, -88.5, -11.3, -84);
  } else if (st === 'corto') {
    g.lineTo(11.5, -85);
    g.quadraticCurveTo(10, -90.5, 5, -91);
    g.quadraticCurveTo(-1, -91.5, -4, -88.5);
    g.quadraticCurveTo(-8, -86.5, -11.5, -84);
  } else if (st === 'rizado') {
    g.lineTo(11.5, -84);
    g.quadraticCurveTo(10.5, -89, 7, -89);
    g.quadraticCurveTo(5.5, -91.5, 3, -89.6);
    g.quadraticCurveTo(0, -92, -3, -89.6);
    g.quadraticCurveTo(-5.5, -91.5, -7, -89);
    g.quadraticCurveTo(-10.5, -89, -11.5, -84);
  } else if (LONG.has(st) || st === 'melena') {
    g.lineTo(11.6, -80);
    g.quadraticCurveTo(10, -88, 4.5, -90.5);
    g.quadraticCurveTo(1.5, -92, 0, -94);
    g.quadraticCurveTo(-1.5, -92, -4.5, -90.5);
    g.quadraticCurveTo(-10, -88, -11.6, -80);
  } else {
    // recogido (coleta, coletas, trenza, moño): frente despejada
    g.lineTo(11.8, -83);
    g.quadraticCurveTo(9, -91, 0, -92.2);
    g.quadraticCurveTo(-9, -91, -11.8, -83);
  }
  g.closePath();
  fs(g, P.hair, P.hairL, 0.7);
  // brillo
  g.beginPath();
  g.moveTo(-6, -96.2);
  g.quadraticCurveTo(-1, -98, 4, -96.6);
  g.strokeStyle = P.hairH;
  g.lineWidth = 1.2;
  g.lineCap = 'round';
  g.stroke();
}

function braid(g, P, x0, y0, x1, y1) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    ell(g, x + (i % 2 ? 0.7 : -0.7), y, 2.6 - t * 0.6, 2.4, (i % 2 ? 0.5 : -0.5));
    fs(g, P.hair, P.hairL, 0.6);
  }
  ell(g, x1, y1 + 2.4, 1.6, 1.1);
  fs(g, P.accColor, shade(P.accColor, 0.6), 0.5);
}

// Pelo de detrás (de frente se pinta antes que el cuerpo: así cae por la espalda)
function hairBackFront(g, P, av) {
  const st = av.hair;
  if (st === 'largo' || st === 'ondas') {
    g.beginPath();
    g.moveTo(-12.6, -86);
    if (st === 'ondas') {
      g.bezierCurveTo(-16, -74, -12.5, -66, -16, -58);
      g.quadraticCurveTo(-17, -52, -13, -50);
      g.quadraticCurveTo(0, -46, 13, -50);
      g.quadraticCurveTo(17, -52, 16, -58);
      g.bezierCurveTo(12.5, -66, 16, -74, 12.6, -86);
    } else {
      g.bezierCurveTo(-15, -74, -14.6, -62, -14.4, -52);
      g.quadraticCurveTo(0, -47, 14.4, -52);
      g.bezierCurveTo(14.6, -62, 15, -74, 12.6, -86);
    }
    g.closePath();
    fs(g, P.hairS, P.hairL, 0.7);
  } else if (st === 'melena') {
    g.beginPath();
    g.moveTo(-12.6, -87);
    g.quadraticCurveTo(-14.5, -78, -13.8, -73);
    g.quadraticCurveTo(0, -70, 13.8, -73);
    g.quadraticCurveTo(14.5, -78, 12.6, -87);
    g.closePath();
    fs(g, P.hairS, P.hairL, 0.7);
  } else if (st === 'rizado') {
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * 0.95 + (i / 10) * Math.PI * 1.1;
      ell(g, Math.cos(a) * 12, -86 + Math.sin(a) * 12, 4.2, 4.2);
      fs(g, P.hairS, P.hairL, 0.6);
    }
    for (const s of [-1, 1]) { ell(g, s * 12.5, -80, 4, 4.4); fs(g, P.hairS, P.hairL, 0.6); }
  } else if (st === 'coleta') {
    g.beginPath();
    g.moveTo(7, -95);
    g.bezierCurveTo(17, -95, 19, -84, 17, -74);
    g.quadraticCurveTo(15.5, -66, 13, -64);
    g.quadraticCurveTo(15, -74, 12.5, -84);
    g.closePath();
    fs(g, P.hairS, P.hairL, 0.7);
  } else if (st === 'coletas') {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 10, -89);
      g.bezierCurveTo(s * 19, -88, s * 20, -78, s * 18, -70);
      g.quadraticCurveTo(s * 16.5, -65, s * 14, -64);
      g.quadraticCurveTo(s * 16, -74, s * 11.5, -82);
      g.closePath();
      fs(g, P.hairS, P.hairL, 0.7);
    }
  } else if (st === 'mono') {
    ell(g, 0, -100, 5.6, 5);
    fs(g, P.hair, P.hairL, 0.7);
    g.beginPath(); g.arc(0, -100, 3.2, Math.PI * 1.1, Math.PI * 1.7); g.strokeStyle = P.hairH; g.lineWidth = 0.9; g.stroke();
  }
}

// Mechones de delante (caen por los lados de la cara, sobre los hombros)
function hairFrontLocks(g, P, av) {
  const st = av.hair;
  if (st === 'largo' || st === 'ondas' || st === 'melena') {
    const end = st === 'melena' ? -74 : -57;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 12.6, -84);
      if (st === 'ondas') {
        g.bezierCurveTo(s * 15.5, -76, s * 11.5, -70, s * 14.6, end + 4);
        g.quadraticCurveTo(s * 13.5, end, s * 10.5, end + 1);
        g.bezierCurveTo(s * 11.6, end + 6, s * 8.6, -70, s * 9.6, -79);
      } else {
        g.bezierCurveTo(s * 14.6, -78, s * 14.2, end + 8, s * 13.4, end + 1);
        g.quadraticCurveTo(s * 12, end - 0.5, s * 10.4, end + 1.5);
        g.bezierCurveTo(s * 10.6, end + 8, s * 9.4, -74, s * 9.8, -80);
      }
      g.closePath();
      fs(g, P.hair, P.hairL, 0.7);
    }
  } else if (st === 'trenza') {
    braid(g, P, -9.5, -80, -10.5, -56);
  } else if (st === 'coletas') {
    for (const s of [-1, 1]) { ell(g, s * 10.6, -88.5, 1.8, 1.4); fs(g, P.accColor, shade(P.accColor, 0.6), 0.5); }
  } else if (st === 'coleta') {
    ell(g, 10.5, -92, 1.8, 1.4); fs(g, P.accColor, shade(P.accColor, 0.6), 0.5);
  }
}

function faceFront(g, P, av, opt) {
  const closed = opt.eyesClosed || opt.blink;
  const ey = -83.2;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = s * 4.4;
    if (closed) {
      g.beginPath();
      g.arc(ex, ey - 0.6, 2.3, 0.15 * Math.PI, 0.85 * Math.PI);
      g.strokeStyle = P.skinL; g.lineWidth = 0.9; g.stroke();
      if (av.lashes) { g.beginPath(); g.moveTo(ex + s * 2.1, ey + 0.3); g.lineTo(ex + s * 3, ey + 1.1); g.stroke(); }
      continue;
    }
    const sleepy = opt.mood === 'sleepy';
    const ry = sleepy ? 1.3 : 2.2;
    ell(g, ex, ey, 2.6, ry);
    fs(g, '#ffffff', null);
    g.save();
    ell(g, ex, ey, 2.6, ry);
    g.clip();
    const lx = (opt.look || 0) * 0.8;
    ell(g, ex + lx, ey + 0.2, 1.75, 1.85);
    fs(g, P.eyes, null);
    ell(g, ex + lx, ey + 0.2, 0.95, 1);
    fs(g, '#1b1b1b', null);
    ell(g, ex + lx - 0.6, ey - 0.6, 0.55, 0.55);
    fs(g, '#ffffff', null);
    g.restore();
    g.beginPath();
    g.ellipse(ex, ey, 2.7, ry + 0.1, 0, Math.PI * 1.05, Math.PI * 1.95);
    g.strokeStyle = '#3b2a22'; g.lineWidth = av.lashes ? 0.95 : 0.7; g.stroke();
    if (av.lashes) {
      g.beginPath();
      g.moveTo(ex + s * 2.2, ey - 1.3); g.lineTo(ex + s * 3.4, ey - 2.3);
      g.moveTo(ex + s * 1.2, ey - 2); g.lineTo(ex + s * 1.9, ey - 3.1);
      g.stroke();
    }
  }
  // cejas
  for (const s of [-1, 1]) {
    const lift = opt.mood === 'surprised' ? -1.2 : 0;
    const sad = opt.mood === 'sad';
    g.beginPath();
    g.moveTo(s * 2, -87.4 + (sad ? -0.6 : lift));
    g.quadraticCurveTo(s * 4.4, -89 + lift, s * 6.6, -87.6 + (sad ? 1 : lift));
    g.strokeStyle = av.hair === 'rapado' ? P.hairS : P.hairL; g.lineWidth = 0.95; g.stroke();
  }
  // nariz
  g.beginPath();
  g.moveTo(-0.9, -79.4);
  g.quadraticCurveTo(0, -78.6, 0.9, -79.4);
  g.strokeStyle = P.skinL; g.lineWidth = 0.6; g.stroke();
  // mofletes
  g.fillStyle = 'rgba(255,110,130,0.28)';
  for (const s of [-1, 1]) { ell(g, s * 6.6, -78.8, 2, 1.2); g.fill(); }
  // pecas
  if (av.freckles) {
    g.fillStyle = shade(av.skin, 0.65);
    for (const [fx, fy] of [[-5.8, -80.4], [-4.6, -79.6], [-6.4, -79.2], [5.8, -80.4], [4.6, -79.6], [6.4, -79.2], [-1.8, -80.8], [1.8, -80.8]]) { ell(g, fx, fy, 0.3, 0.3); g.fill(); }
  }
  // boca
  const my = -76.4;
  if (opt.mouth === 'open' || opt.mood === 'surprised') {
    ell(g, 0, my, 1.8, 1.5);
    fs(g, '#8e2b2b', null);
    ell(g, 0, my + 0.7, 1.1, 0.6);
    fs(g, '#ef8a8a', null);
  } else if (opt.mood === 'sad') {
    g.beginPath(); g.arc(0, my + 2.2, 2.4, 1.2 * Math.PI, 1.8 * Math.PI);
    g.strokeStyle = '#8e3b3b'; g.lineWidth = 0.85; g.stroke();
  } else if (opt.mood === 'meh' || opt.mood === 'sleepy') {
    g.beginPath(); g.moveTo(-1.6, my); g.lineTo(1.6, my);
    g.strokeStyle = '#8e3b3b'; g.lineWidth = 0.85; g.stroke();
  } else {
    g.beginPath(); g.moveTo(-2.6, my - 0.6); g.quadraticCurveTo(0, my + 2.2, 2.6, my - 0.6);
    g.quadraticCurveTo(0, my + 0.6, -2.6, my - 0.6);
    fs(g, '#a83a3a', '#8e2b2b', 0.5);
  }
}

function headFront(g, P, av, opt) {
  for (const s of [-1, 1]) { ell(g, s * 11.3, -83, 1.9, 2.7); fs(g, P.skin, P.skinL, 0.6); }
  g.beginPath();
  g.moveTo(-11.2, -86);
  g.bezierCurveTo(-11.6, -95, -6, -96.5, 0, -96.5);
  g.bezierCurveTo(6, -96.5, 11.6, -95, 11.2, -86);
  g.bezierCurveTo(11, -78, 6.5, -72.8, 0, -72.8);
  g.bezierCurveTo(-6.5, -72.8, -11, -78, -11.2, -86);
  g.closePath();
  fs(g, P.skin, P.skinL, 0.7);
  faceFront(g, P, av, opt);
  if (P.top === 'dino') { dinoHood(g, P, 'front'); return; }
  hairCap(g, P, av);
  hairFrontLocks(g, P, av);
}

function headBack(g, P, av) {
  for (const s of [-1, 1]) { ell(g, s * 11.3, -83, 1.9, 2.7); fs(g, P.skin, P.skinL, 0.6); }
  ell(g, 0, -84.5, 11.2, 12);
  fs(g, P.skin, P.skinL, 0.7);
  if (P.top === 'dino') { dinoHood(g, P, 'back'); return; }
  const st = av.hair;
  if (st === 'rapado') { g.globalAlpha = 0.75; ell(g, 0, -86, 11.4, 11); fs(g, P.hair, null); g.globalAlpha = 1; return; }
  if (st === 'rizado') {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ell(g, Math.cos(a) * 10, -86 + Math.sin(a) * 10, 4.6, 4.6); fs(g, P.hair, P.hairL, 0.6); }
    ell(g, 0, -86, 10, 10); fs(g, P.hair, null);
    return;
  }
  g.beginPath();
  g.moveTo(-12.4, -80);
  g.bezierCurveTo(-14, -95, -7, -99.5, 0, -99.5);
  g.bezierCurveTo(7, -99.5, 14, -95, 12.4, -80);
  g.quadraticCurveTo(0, -73, -12.4, -80);
  g.closePath();
  fs(g, P.hair, P.hairL, 0.7);
  g.beginPath(); g.moveTo(0, -99); g.lineTo(0, -80); g.strokeStyle = P.hairS; g.lineWidth = 0.6; g.stroke();
}

// Pelo por la espalda (vista de espaldas: se pinta encima del cuerpo)
function hairBackOverBody(g, P, av) {
  const st = av.hair;
  if (P.top === 'dino') return;
  if (st === 'largo' || st === 'ondas') {
    g.beginPath();
    g.moveTo(-12.6, -84);
    g.bezierCurveTo(-14.5, -72, -14, -60, -13.6, -52);
    g.quadraticCurveTo(0, -47, 13.6, -52);
    g.bezierCurveTo(14, -60, 14.5, -72, 12.6, -84);
    g.closePath();
    fs(g, P.hair, P.hairL, 0.7);
    g.strokeStyle = P.hairS; g.lineWidth = 0.6;
    for (const x of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, -80); g.quadraticCurveTo(x + 1.5, -64, x, -52); g.stroke(); }
  } else if (st === 'melena') {
    g.beginPath();
    g.moveTo(-12.6, -86);
    g.quadraticCurveTo(-14.2, -77, -13.6, -73);
    g.quadraticCurveTo(0, -70, 13.6, -73);
    g.quadraticCurveTo(14.2, -77, 12.6, -86);
    g.closePath();
    fs(g, P.hair, P.hairL, 0.7);
  } else if (st === 'coleta') {
    g.beginPath();
    g.moveTo(-3, -92); g.bezierCurveTo(-5, -82, -4, -70, 0, -62); g.bezierCurveTo(4, -70, 5, -82, 3, -92); g.closePath();
    fs(g, P.hair, P.hairL, 0.7);
    ell(g, 0, -91, 2.2, 1.4); fs(g, P.accColor, null);
  } else if (st === 'coletas') {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 10, -89); g.bezierCurveTo(s * 19, -88, s * 20, -78, s * 18, -70); g.quadraticCurveTo(s * 16.5, -65, s * 14, -64); g.quadraticCurveTo(s * 16, -74, s * 11.5, -82); g.closePath();
      fs(g, P.hair, P.hairL, 0.7);
      ell(g, s * 10.6, -88.5, 1.8, 1.4); fs(g, P.accColor, null);
    }
  } else if (st === 'trenza') {
    braid(g, P, 0, -80, 0, -54);
  } else if (st === 'mono') {
    ell(g, 0, -98, 5.6, 5); fs(g, P.hair, P.hairL, 0.7);
  }
}

function headSide(g, P, av, opt) {
  // mirando a la derecha (+x)
  const st = av.hair;
  if (P.top !== 'dino') {
    if (st === 'largo' || st === 'ondas') {
      g.beginPath(); g.moveTo(-3, -96); g.bezierCurveTo(-14, -92, -14, -70, -11, -52); g.quadraticCurveTo(-6, -50, -4, -54); g.bezierCurveTo(-5, -66, -3, -78, 2, -86); g.closePath();
      fs(g, P.hairS, P.hairL, 0.7);
    } else if (st === 'melena') {
      g.beginPath(); g.moveTo(-3, -96); g.bezierCurveTo(-14, -92, -14, -78, -11, -73); g.quadraticCurveTo(-4, -71, -2, -75); g.closePath();
      fs(g, P.hairS, P.hairL, 0.7);
    } else if (st === 'coleta' || st === 'coletas') {
      g.beginPath(); g.moveTo(-8, -93); g.bezierCurveTo(-19, -92, -19, -78, -15, -66); g.quadraticCurveTo(-13, -72, -10, -84); g.closePath();
      fs(g, P.hairS, P.hairL, 0.7);
    } else if (st === 'trenza') {
      braid(g, P, -9, -84, -10, -58);
    } else if (st === 'mono') {
      ell(g, -5, -98, 5.2, 4.8); fs(g, P.hair, P.hairL, 0.7);
    } else if (st === 'rizado') {
      for (let i = 0; i < 8; i++) { const a = Math.PI * 0.6 + (i / 7) * Math.PI * 1.2; ell(g, -1 + Math.cos(a) * 11, -86 + Math.sin(a) * 11, 4.4, 4.4); fs(g, P.hairS, P.hairL, 0.6); }
    }
  }
  g.beginPath();
  g.moveTo(-9.5, -86);
  g.bezierCurveTo(-10, -95, -4, -96.5, 1.5, -96.5);
  g.bezierCurveTo(7, -96.5, 10.6, -92, 10.4, -86);
  g.quadraticCurveTo(10.6, -82.5, 11.8, -80.6);
  g.quadraticCurveTo(11.2, -79.4, 10.2, -79.4);
  g.bezierCurveTo(10, -75, 6, -72.6, 1, -72.8);
  g.bezierCurveTo(-5, -73, -9.2, -78, -9.5, -86);
  g.closePath();
  fs(g, P.skin, P.skinL, 0.7);
  ell(g, -1.5, -83, 1.8, 2.6); fs(g, P.skin, P.skinL, 0.6);
  const ey = -83.2;
  g.lineCap = 'round';
  if (opt.eyesClosed || opt.blink) {
    g.beginPath(); g.arc(6, ey - 0.6, 1.8, 0.2 * Math.PI, 0.8 * Math.PI); g.strokeStyle = P.skinL; g.lineWidth = 0.9; g.stroke();
  } else {
    ell(g, 6.3, ey, 1.6, 2.1); fs(g, '#ffffff', null);
    ell(g, 7, ey + 0.2, 1.1, 1.7); fs(g, P.eyes, null);
    ell(g, 7.2, ey + 0.2, 0.6, 1); fs(g, '#1b1b1b', null);
    ell(g, 6.6, ey - 0.6, 0.4, 0.4); fs(g, '#ffffff', null);
    g.beginPath(); g.ellipse(6.3, ey, 1.8, 2.2, 0, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = '#3b2a22'; g.lineWidth = 0.8; g.stroke();
    if (av.lashes) { g.beginPath(); g.moveTo(7.6, ey - 1.6); g.lineTo(8.8, ey - 2.6); g.stroke(); }
  }
  g.beginPath(); g.moveTo(4.4, -87.6); g.quadraticCurveTo(6.4, -88.8, 8.4, -87.6); g.strokeStyle = P.hairL; g.lineWidth = 0.9; g.stroke();
  g.fillStyle = 'rgba(255,110,130,0.28)'; ell(g, 5.5, -78.8, 2, 1.2); g.fill();
  if (av.freckles) { g.fillStyle = shade(av.skin, 0.65); for (const [fx, fy] of [[5, -80.4], [6.4, -79.6], [4.2, -79.4]]) { ell(g, fx, fy, 0.3, 0.3); g.fill(); } }
  if (opt.mouth === 'open') { ell(g, 8.6, -76.4, 1.1, 1.3); fs(g, '#8e2b2b', null); }
  else { g.beginPath(); g.moveTo(7.2, -76.8); g.quadraticCurveTo(8.4, -75.6, 9.4, -76.6); g.strokeStyle = '#8e3b3b'; g.lineWidth = 0.8; g.stroke(); }
  if (P.top === 'dino') { dinoHood(g, P, 'side'); return; }
  g.beginPath();
  if (st === 'rapado') {
    g.globalAlpha = 0.75;
    g.moveTo(-9.6, -84); g.bezierCurveTo(-10, -95, -3, -97, 2, -97); g.bezierCurveTo(7, -97, 9.6, -94, 9.4, -91); g.quadraticCurveTo(0, -92, -9.6, -84);
    fs(g, P.hair, null);
    g.globalAlpha = 1;
    return;
  }
  const front = st === 'flequillo' ? -88.5 : st === 'corto' ? -90.5 : LONG.has(st) || st === 'melena' ? -90 : -92;
  g.moveTo(-10.6, -78);
  g.bezierCurveTo(-11.6, -95, -4, -99.6, 2, -99.6);
  g.bezierCurveTo(8, -99.6, 11.4, -95, 10.8, front);
  g.quadraticCurveTo(6, front - 1.2, 2.5, front + 0.8);
  g.quadraticCurveTo(0, -86, -3.6, -84);
  g.quadraticCurveTo(-6, -80, -6.5, -76);
  g.closePath();
  fs(g, P.hair, P.hairL, 0.7);
  g.beginPath(); g.moveTo(-4, -97); g.quadraticCurveTo(1, -98.6, 5, -97.2); g.strokeStyle = P.hairH; g.lineWidth = 1.2; g.stroke();
}

function dinoHood(g, P, view) {
  const c = P.accentColor;
  const L = shade(c, 0.6);
  if (view === 'front') {
    g.beginPath();
    g.moveTo(-13.4, -76);
    g.bezierCurveTo(-15, -98, -7, -101, 0, -101);
    g.bezierCurveTo(7, -101, 15, -98, 13.4, -76);
    g.lineTo(10.6, -78);
    g.bezierCurveTo(11.4, -92, 6, -94.5, 0, -94.5);
    g.bezierCurveTo(-6, -94.5, -11.4, -92, -10.6, -78);
    g.closePath();
    fs(g, c, L, 0.8);
    for (const [x, y, s] of [[-7, -98.5, 3], [0, -101.5, 3.6], [7, -98.5, 3]]) {
      g.beginPath(); g.moveTo(x - s, y + 1); g.lineTo(x, y - s * 1.2); g.lineTo(x + s, y + 1); g.closePath(); fs(g, '#ffd54f', shade('#ffd54f', 0.6), 0.6);
    }
    for (const s of [-1, 1]) { ell(g, s * 5, -96.8, 1.4, 1.4); fs(g, '#fff', null); ell(g, s * 5, -96.8, 0.7, 0.7); fs(g, '#222', null); }
  } else {
    if (view === 'back') { ell(g, 0, -86, 13, 13.5); fs(g, c, L, 0.8); }
    else {
      g.beginPath(); g.moveTo(9, -96); g.bezierCurveTo(4, -102, -12, -100, -12.5, -86); g.bezierCurveTo(-12.5, -76, -6, -72, -2, -72); g.lineTo(-1, -80); g.bezierCurveTo(-3, -90, 2, -95, 9, -92); g.closePath();
      fs(g, c, L, 0.8);
    }
    for (let i = 0; i < 4; i++) {
      const x = view === 'side' ? 3 - i * 4.5 : 0;
      const y = view === 'side' ? -99.5 + i * 2.6 : -99 + i * 5.5;
      g.beginPath(); g.moveTo(x - 2.6, y + 1.5); g.lineTo(x - (view === 'side' ? 1.5 : 0), y - 3.5); g.lineTo(x + 2.6, y + 1.5); g.closePath(); fs(g, '#ffd54f', shade('#ffd54f', 0.6), 0.6);
    }
  }
}

// ---------- complementos ----------
function accessory(g, P, view) {
  const a = P.acc;
  const c = P.accColor;
  const L = shade(c, 0.6);
  const side = view === 'side';
  const back = view === 'back';
  g.lineCap = 'round';
  if (a === 'gafas' && !back) {
    g.strokeStyle = '#37474f'; g.lineWidth = 0.9;
    if (side) { g.beginPath(); g.arc(6.5, -83.2, 2.8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(3.8, -83.5); g.lineTo(-1, -84); g.stroke(); }
    else {
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 4.4, -83.2, 3.1, 0, Math.PI * 2); g.stroke(); }
      g.beginPath(); g.moveTo(-1.3, -83.6); g.quadraticCurveTo(0, -84.6, 1.3, -83.6); g.stroke();
    }
  } else if (a === 'gorra') {
    g.beginPath();
    g.moveTo(-12.6, -88); g.bezierCurveTo(-13, -100, 13, -100, 12.6, -88); g.closePath();
    fs(g, c, L, 0.8);
    if (side) { g.beginPath(); g.moveTo(8, -89); g.quadraticCurveTo(15, -89.5, 17, -87.5); g.quadraticCurveTo(13, -86.5, 8, -87.6); g.closePath(); fs(g, shade(c, 0.85), L, 0.7); }
    else if (!back) { ell(g, 0, -88, 12, 2.6); fs(g, shade(c, 0.85), L, 0.7); }
    ell(g, 0, -99, 1.2, 0.9); fs(g, shade(c, 1.2), null);
  } else if (a === 'lazo') {
    const bx = side ? -2 : back ? -7 : 7;
    const by = -97;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 4.6, by - 3); g.quadraticCurveTo(bx + s * 5.6, by, bx + s * 4.6, by + 3); g.closePath(); fs(g, c, L, 0.6); }
    ell(g, bx, by, 1.4, 1.4); fs(g, shade(c, 0.85), L, 0.5);
  } else if (a === 'diadema') {
    g.beginPath();
    if (side) g.ellipse(1, -86, 10.6, 12.6, 0, Math.PI * 1.2, Math.PI * 1.75);
    else g.ellipse(0, -86, 12.3, 12.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.strokeStyle = c; g.lineWidth = 1.8; g.stroke();
  } else if (a === 'corona' || a === 'tiara') {
    const big = a === 'corona';
    const y0 = big ? -97 : -95.5;
    const w = (big ? 8.5 : 6.5) * (side ? 0.75 : 1);
    g.beginPath();
    g.moveTo(-w, y0);
    const pts = big ? [[-w, y0 - 6], [-w / 2, y0 - 2.5], [0, y0 - 7.5], [w / 2, y0 - 2.5], [w, y0 - 6]] : [[-w, y0 - 2], [-w / 2, y0 - 3], [0, y0 - 6], [w / 2, y0 - 3], [w, y0 - 2]];
    for (const [px, py] of pts) g.lineTo(px, py);
    g.lineTo(w, y0);
    g.closePath();
    fs(g, big ? '#ffca28' : '#e0e0e0', big ? '#b8860b' : '#9e9e9e', 0.7);
    ell(g, 0, y0 - (big ? 3 : 2.2), 1.2, 1.2); fs(g, big ? '#e53935' : '#f06292', null);
    if (big) for (const s of [-1, 1]) { ell(g, s * w * 0.55, y0 - 1.2, 0.8, 0.8); fs(g, '#42a5f5', null); }
  } else if (a === 'orejas') {
    for (const s of side ? [1] : [-1, 1]) {
      const ox = side ? -2 : 0;
      g.beginPath(); g.moveTo(ox + s * 4, -96); g.lineTo(ox + s * 9.5, -104); g.lineTo(ox + s * 11, -93); g.closePath(); fs(g, c, L, 0.7);
      g.beginPath(); g.moveTo(ox + s * 6, -96); g.lineTo(ox + s * 9.2, -101); g.lineTo(ox + s * 10, -94.5); g.closePath(); fs(g, '#f8bbd0', null);
    }
  } else if (a === 'sombrero') {
    ell(g, 0, -92, side ? 15 : 17, side ? 2.4 : 3.2); fs(g, c, L, 0.8);
    g.beginPath(); g.moveTo(-8, -92); g.bezierCurveTo(-9, -104, 9, -104, 8, -92); g.closePath(); fs(g, c, L, 0.8);
    g.fillStyle = shade(c, 0.7); g.fillRect(-8, -95, 16, 2);
  } else if (a === 'panuelo') {
    g.beginPath(); g.moveTo(-12.8, -88); g.bezierCurveTo(-13, -101, 13, -101, 12.8, -88); g.quadraticCurveTo(0, -91, -12.8, -88); g.closePath();
    fs(g, '#e53935', '#8e1b1b', 0.7);
    g.fillStyle = '#fff';
    for (const [dx, dy] of [[-6, -94], [0, -96.5], [6, -94]]) { ell(g, dx, dy, 0.9, 0.9); g.fill(); }
    const kx = side || back ? -10 : 12;
    g.beginPath(); g.moveTo(kx, -89); g.lineTo(kx + (kx < 0 ? -4 : 4), -86); g.lineTo(kx + (kx < 0 ? -2 : 2), -84); g.closePath(); fs(g, '#e53935', '#8e1b1b', 0.6);
    if (!back && !side) { ell(g, 4.4, -83.2, 3, 2.6); fs(g, '#212121', null); g.beginPath(); g.moveTo(1.4, -85); g.lineTo(-11, -89); g.strokeStyle = '#212121'; g.lineWidth = 0.6; g.stroke(); }
  } else if (a === 'gorrochef') {
    rrect(g, -8, -100, 16, 8, 1); fs(g, '#ffffff', '#bdbdbd', 0.7);
    for (const dx of [-5, 0, 5]) { ell(g, dx, -102, 5, 4.6); fs(g, '#ffffff', '#bdbdbd', 0.7); }
    g.fillStyle = '#ffffff'; g.fillRect(-7.4, -102, 14.8, 6);
  } else if (a === 'casco') {
    ell(g, side ? 1 : 0, -85, 15.5, 15.5);
    g.fillStyle = 'rgba(178,235,242,0.28)'; g.fill();
    g.lineWidth = 1.6; g.strokeStyle = '#cfd8dc'; g.stroke();
    if (!back) { g.beginPath(); g.ellipse(side ? 1 : 0, -85, 12, 12, 0, Math.PI * 1.15, Math.PI * 1.45); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.6; g.stroke(); }
    rrect(g, -9, -72, 18, 3, 1.4); fs(g, '#cfd8dc', '#90a4ae', 0.6);
  }
}

// ---------- cuerpo ----------
function torsoPath(g, view) {
  g.beginPath();
  if (view === 'side') {
    g.moveTo(-5.6, -70.5);
    g.quadraticCurveTo(0.5, -72.5, 6.4, -70.5);
    g.quadraticCurveTo(8.4, -60, 6.8, -46.5);
    g.lineTo(-5.6, -46.5);
    g.quadraticCurveTo(-7.4, -58, -5.6, -70.5);
  } else {
    g.moveTo(-12.4, -66.5);
    g.quadraticCurveTo(-12.4, -71, -7.5, -71.4);
    g.lineTo(7.5, -71.4);
    g.quadraticCurveTo(12.4, -71, 12.4, -66.5);
    g.quadraticCurveTo(11, -56, 10.2, -46.5);
    g.lineTo(-10.2, -46.5);
    g.quadraticCurveTo(-11, -56, -12.4, -66.5);
  }
  g.closePath();
}

function topDetails(g, P, view) {
  const t = P.top;
  const L = P.topL;
  g.lineCap = 'round';
  if (view === 'back') {
    if (t === 'sudadera') {
      g.beginPath(); g.moveTo(-8, -71); g.quadraticCurveTo(0, -60, 8, -71); g.quadraticCurveTo(0, -66, -8, -71); g.closePath(); fs(g, shade(P.topColor, 0.9), L, 0.6);
    }
    if (t === 'karate') { g.fillStyle = P.accentColor; g.fillRect(-10.4, -50, 20.8, 3.2); }
    if (t === 'superheroe') { g.fillStyle = '#ffd54f'; g.fillRect(-10.3, -50, 20.6, 2.8); }
    if (t === 'pirata') { g.strokeStyle = '#e53935'; g.lineWidth = 1.6; for (const y of [-66, -61, -56, -51]) { g.beginPath(); g.moveTo(-9.5, y); g.lineTo(9.5, y); g.stroke(); } }
    return;
  }
  if (view === 'side') {
    if (t === 'karate') { g.fillStyle = P.accentColor; g.fillRect(-6.5, -50, 14, 3.2); }
    if (t === 'superheroe') { ell(g, 4, -62, 2.6, 2.6); fs(g, '#ffd54f', '#c49000', 0.5); }
    if (t === 'pirata') { g.strokeStyle = '#e53935'; g.lineWidth = 1.6; for (const y of [-66, -61, -56, -51]) { g.beginPath(); g.moveTo(-6, y); g.lineTo(7, y); g.stroke(); } }
    if (t === 'vestido' || t === 'princesa' || t === 'hada') { g.fillStyle = shade(P.topColor, 0.82); g.fillRect(-6.4, -50.5, 14, 2.2); }
    return;
  }
  if (t === 'camiseta' || t === 'larga' || t === 'pijama') {
    g.beginPath(); g.moveTo(-4, -71.3); g.quadraticCurveTo(0, -67.6, 4, -71.3); g.strokeStyle = L; g.lineWidth = 0.8; g.stroke();
    if (t === 'pijama') { g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y] of [[-6, -64], [3, -60], [-2, -54], [6, -52], [-7, -50], [5, -67]]) { ell(g, x, y, 0.9, 0.9); g.fill(); } }
  } else if (t === 'sudadera') {
    g.beginPath(); g.moveTo(-7.6, -71.4); g.quadraticCurveTo(0, -64, 7.6, -71.4); g.strokeStyle = L; g.lineWidth = 0.9; g.stroke();
    g.beginPath(); g.moveTo(-1.6, -67.5); g.lineTo(-1.8, -62); g.moveTo(1.6, -67.5); g.lineTo(1.8, -62); g.strokeStyle = '#ffffff'; g.lineWidth = 0.6; g.stroke();
    rrect(g, -6.5, -56, 13, 6.5, 2.5); fs(g, shade(P.topColor, 0.92), L, 0.6);
  } else if (t === 'camisa') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -67); g.lineTo(s * 4.6, -71.6); g.lineTo(s * 3.4, -65.4); g.closePath(); fs(g, shade(P.topColor, 1.25), L, 0.6); }
    g.fillStyle = L; for (const y of [-63, -58, -53]) { ell(g, 0, y, 0.6, 0.6); g.fill(); }
  } else if (t === 'karate') {
    g.beginPath(); g.moveTo(-5, -71.2); g.lineTo(3.5, -54); g.moveTo(5, -71.2); g.lineTo(-1, -60); g.strokeStyle = '#bdbdbd'; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = P.accentColor; g.fillRect(-10.4, -50, 20.8, 3.2);
    g.beginPath(); g.moveTo(1, -47.5); g.lineTo(-1.5, -41.5); g.moveTo(2, -47.5); g.lineTo(3.8, -41.8); g.strokeStyle = P.accentColor; g.lineWidth = 1.6; g.stroke();
  } else if (t === 'superheroe') {
    ell(g, 0, -62, 4.4, 4.4); fs(g, '#ffd54f', '#c49000', 0.6);
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 1.4 : 3.2; g.lineTo(Math.cos(a) * r, -62 + Math.sin(a) * r); }
    g.closePath(); fs(g, '#e53935', null);
    g.fillStyle = '#ffd54f'; g.fillRect(-10.3, -50, 20.6, 2.8);
  } else if (t === 'astronauta') {
    rrect(g, -6, -64, 12, 8, 1.5); fs(g, '#cfd8dc', '#90a4ae', 0.6);
    for (const [x, c] of [[-3, '#ef5350'], [0, '#ffd54f'], [3, '#66bb6a']]) { ell(g, x, -60, 1, 1); fs(g, c, null); }
    ell(g, -8, -68, 1.6, 1.6); fs(g, '#42a5f5', null);
  } else if (t === 'pirata') {
    g.strokeStyle = '#e53935'; g.lineWidth = 1.6;
    for (const y of [-66, -61, -56, -51]) { g.beginPath(); g.moveTo(-9.5, y); g.lineTo(9.5, y); g.stroke(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3.5, -71.2); g.lineTo(s * 12, -66); g.lineTo(s * 10.2, -46.6); g.lineTo(s * 4.5, -46.6); g.closePath(); fs(g, P.accentColor, shade(P.accentColor, 0.6), 0.6); }
    g.fillStyle = '#4e342e'; g.fillRect(-10.3, -50, 20.6, 2.6);
    ell(g, 0, -48.7, 1.6, 1.6); fs(g, '#ffd54f', null);
  } else if (t === 'dino') {
    g.beginPath(); g.moveTo(-6, -66); g.quadraticCurveTo(0, -68, 6, -66); g.lineTo(5.4, -48); g.lineTo(-5.4, -48); g.closePath(); fs(g, shade(P.topColor, 1.3), null);
  } else if (t === 'chef') {
    g.fillStyle = '#bdbdbd'; for (const [x, y] of [[-3, -64], [3, -64], [-3, -58], [3, -58], [-3, -52], [3, -52]]) { ell(g, x, y, 0.7, 0.7); g.fill(); }
    g.beginPath(); g.moveTo(-4.5, -71.4); g.lineTo(0, -66.5); g.lineTo(4.5, -71.4); g.closePath(); fs(g, '#e53935', '#8e1b1b', 0.5);
  } else if (t === 'vestido' || t === 'princesa' || t === 'hada') {
    g.beginPath(); g.moveTo(-4, -71.3); g.quadraticCurveTo(0, -67.6, 4, -71.3); g.strokeStyle = P.topL; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = shade(P.topColor, 0.82); g.fillRect(-10.3, -50.5, 20.6, 2.2);
    if (t === 'princesa') { ell(g, 0, -49.4, 1.5, 1.5); fs(g, '#ffd54f', null); for (const s of [-1, 1]) { ell(g, s * 11.6, -68, 4.2, 3.4); fs(g, shade(P.topColor, 1.2), P.topL, 0.6); } }
  }
}

function skirt(g, P, view) {
  const t = P.top;
  const c = DRESS.has(t) ? P.topColor : P.bottomColor;
  const L = DRESS.has(t) ? P.topL : P.bottomL;
  const sideK = view === 'side' ? 0.6 : 1;
  const ox = view === 'side' ? 0.6 : 0;
  if (FULL_SKIRT.has(t)) {
    g.beginPath();
    g.moveTo(ox - 10 * sideK, -49);
    g.bezierCurveTo(ox - 14 * sideK, -38, ox - 19 * sideK, -20, ox - 20 * sideK, -4);
    g.quadraticCurveTo(ox, 1, ox + 20 * sideK, -4);
    g.bezierCurveTo(ox + 19 * sideK, -20, ox + 14 * sideK, -38, ox + 10 * sideK, -49);
    g.closePath();
    fs(g, c, L, 0.8);
    g.strokeStyle = shade(c, 1.3); g.lineWidth = 1;
    for (const [y, w] of [[-30, 15], [-17, 18]]) {
      g.beginPath();
      for (let i = 0; i <= 8; i++) { const x = ox - w * sideK + (i * 2 * w * sideK) / 8; if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(x - (w * sideK) / 8, y + 2.4, x, y); }
      g.stroke();
    }
    g.fillStyle = '#fff59d';
    for (const [x, y] of [[-8, -40], [5, -35], [-12, -22], [10, -14], [0, -24], [-4, -10], [14, -26]]) { ell(g, ox + x * sideK, y, 0.7, 0.7); g.fill(); }
    return;
  }
  const tutu = P.bottom === 'tutu' && !DRESS.has(t);
  const hem = t === 'hada' ? -31 : DRESS.has(t) ? -33 : tutu ? -38 : -35;
  const w = tutu ? 17 : t === 'hada' ? 15.5 : 14.5;
  g.beginPath();
  g.moveTo(ox - 10 * sideK, -49.5);
  g.quadraticCurveTo(ox - 13 * sideK, -42, ox - w * sideK, hem);
  g.quadraticCurveTo(ox, hem + 2.6, ox + w * sideK, hem);
  g.quadraticCurveTo(ox + 13 * sideK, -42, ox + 10 * sideK, -49.5);
  g.closePath();
  fs(g, c, L, 0.8);
  if (tutu) {
    g.strokeStyle = shade(c, 1.35); g.lineWidth = 0.8;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(ox + i * 2.6 * sideK, -48); g.lineTo(ox + i * 4.6 * sideK, hem + 1); g.stroke(); }
  }
  if (t === 'hada') {
    g.beginPath(); for (let i = 0; i <= 6; i++) { const x = ox - w * sideK + (i * 2 * w * sideK) / 6; g.lineTo(x, hem + (i % 2 ? 3.4 : 0)); } g.strokeStyle = shade(c, 0.7); g.lineWidth = 0.6; g.stroke();
  }
}

function wings(g, view) {
  g.save();
  g.globalAlpha = 0.75;
  const k = view === 'side' ? 0.5 : 1;
  for (const s of view === 'side' ? [-1] : [-1, 1]) {
    ell(g, s * 13 * k, -66, 9 * k, 6.5, s * -0.5); fs(g, '#e1f5fe', '#81d4fa', 0.8);
    ell(g, s * 11 * k, -54, 6 * k, 4.6, s * 0.5); fs(g, '#f3e5f5', '#ce93d8', 0.8);
  }
  g.restore();
}

function cape(g, view, color) {
  const L = shade(color, 0.6);
  g.beginPath();
  if (view === 'side') {
    g.moveTo(-4, -71); g.bezierCurveTo(-12, -60, -15, -40, -16, -22); g.quadraticCurveTo(-10, -20, -5, -24); g.lineTo(-3, -68); g.closePath();
  } else if (view === 'back') {
    g.moveTo(-11, -71); g.lineTo(11, -71); g.lineTo(15, -22); g.quadraticCurveTo(0, -18, -15, -22); g.closePath();
  } else {
    g.moveTo(-12, -70); g.lineTo(-17, -24); g.quadraticCurveTo(0, -20, 17, -24); g.lineTo(12, -70); g.closePath();
  }
  fs(g, color, L, 0.8);
}

function backpack(g, view) {
  if (view === 'side') { rrect(g, -10.5, -70, 6, 20, 2); fs(g, '#cfd8dc', '#90a4ae', 0.7); return; }
  rrect(g, -11, -70, 22, 22, 3); fs(g, '#cfd8dc', '#90a4ae', 0.7);
}

function tail(g, P, view) {
  const c = P.accentColor;
  g.beginPath();
  if (view === 'side') { g.moveTo(-5, -52); g.quadraticCurveTo(-16, -46, -22, -30); g.quadraticCurveTo(-13, -38, -5, -44); }
  else { g.moveTo(-4, -50); g.quadraticCurveTo(-12, -44, -16, -30); g.quadraticCurveTo(-8, -36, 4, -46); }
  g.closePath();
  fs(g, c, shade(c, 0.6), 0.8);
}

// Pierna (de cadera a tobillo) y zapato.
function leg(g, P, pts, footDir, isPants, shortPants, dark) {
  const skin = dark ? P.skinS : P.skin;
  const pc = dark ? shade(P.bottomColor, 0.85) : P.bottomColor;
  limb(g, pts, 7.4, isPants ? pc : skin, isPants ? P.bottomL : P.skinL);
  if (shortPants) {
    const [a, b] = pts;
    limb(g, [a, [a[0] + (b[0] - a[0]) * 0.6, a[1] + (b[1] - a[1]) * 0.6]], 8.6, pc, P.bottomL);
  }
  const [ax, ay] = pts[pts.length - 1];
  ell(g, ax + footDir * 1.8, ay + 1.6, footDir ? 4.8 : 4, 2.7);
  fs(g, dark ? shade(P.shoes, 0.85) : P.shoes, P.shoesL, 0.8);
  if (!footDir) { ell(g, ax, ay + 0.6, 2.6, 0.9); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill(); }
}

function arm(g, P, pts, dark, longSleeve) {
  const skin = dark ? P.skinS : P.skin;
  const sleeveC = dark ? shade(P.topColor, 0.85) : P.topColor;
  if (longSleeve) {
    limb(g, pts, 5.4, sleeveC, P.topL);
  } else {
    limb(g, pts, 5, skin, P.skinL);
    const [s, e] = pts;
    limb(g, [[s[0] - (e[0] - s[0]) * 0.05, s[1] + 0.6], [s[0] + (e[0] - s[0]) * 0.42, s[1] + (e[1] - s[1]) * 0.42]], 5.6, sleeveC, P.topL);
  }
  const h = pts[pts.length - 1];
  ell(g, h[0], h[1] + 0.8, 2.9, 3.1);
  fs(g, skin, P.skinL, 0.7);
}

// ---------- dibujo completo ----------
// (x, y) = punto entre los pies, h = altura en píxeles.
// opt: { dir: front|back|left|right, pose: stand|walk|sit, step, blink, eyesClosed, mood, mouth, hold, pajama, look }
export function drawAvatar(g, av, x, y, h, opt = {}) {
  const u = h / 100;
  const P = palette(av, opt);
  let dir = opt.dir || 'front';
  const pose = opt.pose || 'stand';
  if (pose === 'sit') dir = 'front';
  const view = dir === 'left' || dir === 'right' ? 'side' : dir;
  const step = opt.step || 0;
  const walking = pose === 'walk';
  const sit = pose === 'sit';
  const bob = walking ? Math.abs(Math.sin(step)) * 1.6 : 0;
  g.save();
  g.translate(x, y);
  g.scale(dir === 'left' ? -u : u, u);
  g.translate(0, -bob);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const dress = DRESS.has(P.top);
  const fullSkirt = FULL_SKIRT.has(P.top);
  const isPants = P.bottom === 'pantalon' && !dress;
  const shortPants = P.bottom === 'corto' && !dress;
  const hasSkirt = dress || P.bottom === 'falda' || P.bottom === 'tutu';
  const longSleeve = LONG_SLEEVE.has(P.top);
  const capeColor = P.accentColor === '#ef5350' || P.accentColor === '#ff9800' || P.accentColor === '#f06292' ? '#1e88e5' : '#e53935';

  if (view === 'side') {
    const sw = walking ? Math.sin(step) : 0;
    const legPts = (k) => {
      const a = sw * 0.5 * k;
      const kx = Math.sin(a) * 20;
      const ky = -46 + Math.cos(a) * 20;
      const bend = Math.max(0, -k * sw) * 0.6;
      const ax = kx + Math.sin(a - bend) * 19;
      const ay = Math.min(ky + Math.cos(a - bend) * 19, -3);
      return [[0, -46], [kx, ky], [ax, ay]];
    };
    const armPts = (k) => {
      const a = -sw * 0.55 * k;
      const s = [0.5, -68];
      const e = [s[0] + Math.sin(a) * 12, s[1] + Math.cos(a) * 12];
      const w = [e[0] + Math.sin(a + 0.3) * 11, e[1] + Math.cos(a + 0.3) * 11];
      return [s, e, w];
    };
    if (P.top === 'superheroe') cape(g, 'side', capeColor);
    if (P.top === 'hada') wings(g, 'side');
    if (P.top === 'astronauta') backpack(g, 'side');
    if (P.top === 'dino') tail(g, P, 'side');
    if (!opt.hold) arm(g, P, armPts(-1), true, longSleeve);
    const back = legPts(-1);
    if (!fullSkirt) leg(g, P, back, 1, isPants, shortPants, true);
    else { ell(g, back[2][0] + 1.6, -1.4, 4.4, 2.6); fs(g, shade(P.shoes, 0.85), P.shoesL, 0.8); }
    limb(g, [[0.5, -75], [0.5, -69]], 5.4, P.skinS, P.skinL);
    const front = legPts(1);
    if (!fullSkirt) leg(g, P, front, 1, isPants, shortPants, false);
    else { ell(g, front[2][0] + 1.6, -1.4, 4.4, 2.6); fs(g, P.shoes, P.shoesL, 0.8); }
    if (isPants || shortPants) { rrect(g, -6, -50, 13, 6, 2.5); fs(g, P.bottomColor, P.bottomL, 0.7); }
    if (hasSkirt) skirt(g, P, 'side');
    torsoPath(g, 'side');
    fs(g, P.topColor, P.topL, 0.8);
    topDetails(g, P, 'side');
    headSide(g, P, av, opt);
    accessory(g, P, 'side');
    if (opt.hold) {
      arm(g, P, [[0.5, -68], [6, -58], [11, -60]], false, longSleeve);
      emoji(g, opt.hold, 13, -63, 11);
    } else arm(g, P, armPts(1), false, longSleeve);
    g.restore();
    return;
  }

  const back = view === 'back';
  const sw = walking ? Math.sin(step) : 0;
  if (!back) {
    if (P.top === 'superheroe') cape(g, 'front', capeColor);
    if (P.top === 'hada') wings(g, 'front');
    if (P.top === 'dino') tail(g, P, 'front');
    if (P.top !== 'dino') hairBackFront(g, P, av);
  }
  // piernas
  for (const s of [-1, 1]) {
    const lift = walking ? Math.max(0, Math.sin(step + (s > 0 ? Math.PI : 0))) * 3 : 0;
    const hx = s * 4.8;
    if (sit) {
      if (fullSkirt) { ell(g, hx * 1.1, -15.6, 4, 2.8); fs(g, P.shoes, P.shoesL, 0.8); continue; }
      const legColor = isPants ? P.bottomColor : P.skin;
      const lineC = isPants ? P.bottomL : P.skinL;
      limb(g, [[hx, -40], [hx + s * 0.4, -18]], 7, legColor, lineC);
      ell(g, hx, -43, 4.8, 4.4); fs(g, isPants || shortPants ? P.bottomColor : legColor, isPants || shortPants ? P.bottomL : lineC, 0.8);
      ell(g, hx + s * 0.6, -15.6, 4, 2.8); fs(g, P.shoes, P.shoesL, 0.8);
      continue;
    }
    if (fullSkirt) {
      ell(g, hx * 1.1, -2.2 - lift, 4.2, 2.6); fs(g, P.shoes, P.shoesL, 0.8);
      continue;
    }
    leg(g, P, [[hx, -46], [hx + s * 0.4, -26 - lift * 0.5], [hx + s * 0.4, -4.5 - lift]], 0, isPants, shortPants, false);
  }
  if ((isPants || shortPants) && !sit) { rrect(g, -10.4, -50, 20.8, 7, 3); fs(g, P.bottomColor, P.bottomL, 0.8); }
  if (hasSkirt) {
    if (sit && !fullSkirt) {
      // sentado: la falda cae sobre las rodillas
      const c = dress ? P.topColor : P.bottomColor;
      g.beginPath(); g.moveTo(-10, -50); g.lineTo(10, -50); g.lineTo(12.5, -38); g.quadraticCurveTo(0, -35.5, -12.5, -38); g.closePath();
      fs(g, c, dress ? P.topL : P.bottomL, 0.8);
    } else skirt(g, P, 'front');
  }
  limb(g, [[0, -76], [0, -69]], 6, P.skinS, P.skinL);
  torsoPath(g, 'front');
  fs(g, P.topColor, P.topL, 0.8);
  topDetails(g, P, back ? 'back' : 'front');
  if (back && P.top === 'superheroe') cape(g, 'back', capeColor);
  if (back && P.top === 'astronauta') backpack(g, 'back');
  if (back && P.top === 'hada') wings(g, 'back');
  if (back && P.top === 'dino') tail(g, P, 'back');
  // brazos
  for (const s of [-1, 1]) {
    if (opt.hold && s > 0 && !back) continue;
    const swing = sw * (s > 0 ? 1 : -1) * 2.2;
    arm(g, P, [[s * 11.6, -68], [s * 13.8, -56 + swing * 0.3], [s * 13.2 + swing * 0.4, -45.5 + swing]], false, longSleeve);
  }
  if (back) {
    headBack(g, P, av);
    hairBackOverBody(g, P, av);
    accessory(g, P, 'back');
  } else {
    headFront(g, P, av, opt);
    accessory(g, P, 'front');
    if (opt.hold) {
      arm(g, P, [[11.6, -68], [14.6, -57], [8.5, -53]], false, longSleeve);
      emoji(g, opt.hold, 8.5, -58, 11);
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
  const a2 = { ...av };
  if (P.top === 'dino') P.top = 'pijama';
  hairBackFront(g, P, a2);
  headFront(g, P, a2, { eyesClosed: opt.eyesClosed !== false, mood: 'happy' });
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
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.beginPath(); g.ellipse(W / 2, H * 0.94, W * 0.2, H * 0.03, 0, 0, Math.PI * 2); g.fill();
  drawAvatar(g, av, W / 2, H * 0.94, H * 0.84, opt);
}

// Mi Vida: dibujo del personaje (vista de frente, estilo infantil) con canvas.
// Todo es original: formas sencillas, sin personajes conocidos.

export const SKINS = ['#ffe3cf', '#f8d0b0', '#e8b48a', '#c98d5e', '#9a6640', '#6b4428'];
export const HAIR_COLORS = ['#2b1d14', '#5d3a1e', '#a0622d', '#e8b84a', '#f2d77c', '#d8572a', '#e0e0e0', '#ec7fb3', '#7e57c2', '#42a5f5'];
export const EYE_COLORS = ['#4e342e', '#1e88e5', '#43a047', '#8d6e63', '#7e57c2', '#212121'];
export const CLOTH_COLORS = ['#ef5350', '#ff9800', '#ffd54f', '#66bb6a', '#26a69a', '#29b6f6', '#3949ab', '#ab47bc', '#f06292', '#ffffff', '#9e9e9e', '#37474f'];
export const HAIR_STYLES = [
  ['corto', 'Corto'], ['flequillo', 'Flequillo'], ['melena', 'Melena'], ['largo', 'Largo'], ['coleta', 'Coleta'],
  ['coletas', 'Dos coletas'], ['mono', 'Moño'], ['rizado', 'Rizado'], ['rapado', 'Rapado'],
];
export const TOPS = [['camiseta', 'Camiseta'], ['sudadera', 'Sudadera'], ['camisa', 'Camisa'], ['vestido', 'Vestido']];
export const BOTTOMS = [['pantalon', 'Pantalón'], ['corto', 'Pantalón corto'], ['falda', 'Falda']];
export const ACCESSORIES = [['nada', 'Nada'], ['gafas', 'Gafas'], ['gorra', 'Gorra'], ['lazo', 'Lazo'], ['diadema', 'Diadema']];

export function defaultAvatar(gender = 'chica') {
  return gender === 'chico'
    ? { name: '', gender, skin: SKINS[1], hair: 'corto', hairColor: HAIR_COLORS[1], eyes: EYE_COLORS[0], top: 'camiseta', topColor: CLOTH_COLORS[5], bottom: 'pantalon', bottomColor: CLOTH_COLORS[6], shoes: CLOTH_COLORS[11], acc: 'nada', accColor: CLOTH_COLORS[0] }
    : { name: '', gender, skin: SKINS[0], hair: 'largo', hairColor: HAIR_COLORS[3], eyes: EYE_COLORS[1], top: 'vestido', topColor: CLOTH_COLORS[8], bottom: 'pantalon', bottomColor: CLOTH_COLORS[6], shoes: CLOTH_COLORS[9], acc: 'lazo', accColor: CLOTH_COLORS[0] };
}

export function randomAvatar(gender) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const g = gender || pick(['chico', 'chica']);
  return {
    ...defaultAvatar(g),
    skin: pick(SKINS), hair: pick(HAIR_STYLES)[0], hairColor: pick(HAIR_COLORS), eyes: pick(EYE_COLORS),
    top: pick(TOPS)[0], topColor: pick(CLOTH_COLORS), bottom: pick(BOTTOMS)[0], bottomColor: pick(CLOTH_COLORS),
    shoes: pick(CLOTH_COLORS), acc: pick(ACCESSORIES)[0], accColor: pick(CLOTH_COLORS),
  };
}

const INK = '#3b2f2f';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}

function fillStroke(g, color, lw) {
  g.fillStyle = color;
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = INK;
  g.stroke();
}

// Cabeza (también se usa sola cuando duerme en la cama).
export function drawHead(g, av, hx, hy, r, opt = {}) {
  const lw = Math.max(1, r * 0.08);
  const hair = av.hairColor;
  // pelo de detrás
  g.lineJoin = 'round';
  if (av.hair === 'melena') { rr(g, hx - r * 1.12, hy - r * 0.5, r * 2.24, r * 1.6, r * 0.6); fillStroke(g, hair, lw); }
  if (av.hair === 'largo') { rr(g, hx - r * 1.15, hy - r * 0.5, r * 2.3, r * 2.6, r * 0.7); fillStroke(g, hair, lw); }
  if (av.hair === 'coleta') {
    g.beginPath(); g.ellipse(hx + r * 1.05, hy + r * 0.3, r * 0.42, r * 0.95, -0.35, 0, Math.PI * 2); fillStroke(g, hair, lw);
  }
  if (av.hair === 'coletas') {
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * r * 1.12, hy + r * 0.35, r * 0.4, r * 0.85, s * 0.3, 0, Math.PI * 2); fillStroke(g, hair, lw); }
  }
  if (av.hair === 'mono') { g.beginPath(); g.arc(hx, hy - r * 1.05, r * 0.45, 0, Math.PI * 2); fillStroke(g, hair, lw); }
  if (av.hair === 'rizado') {
    g.fillStyle = hair;
    for (let a = 0; a < 12; a++) {
      const ang = Math.PI * 0.85 + (a / 11) * Math.PI * 1.3;
      g.beginPath(); g.arc(hx + Math.cos(ang) * r * 1.0, hy + Math.sin(ang) * r * 1.0, r * 0.38, 0, Math.PI * 2);
      g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    }
  }
  // orejas y cara
  for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * r * 0.98, hy + r * 0.12, r * 0.2, 0, Math.PI * 2); fillStroke(g, av.skin, lw); }
  g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); fillStroke(g, av.skin, lw);

  // pelo de delante
  g.fillStyle = hair;
  if (av.hair === 'rapado') {
    g.globalAlpha = 0.55;
    g.beginPath(); g.arc(hx, hy, r * 0.98, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill();
    g.globalAlpha = 1;
  } else if (av.hair === 'rizado') {
    for (let a = 0; a < 7; a++) {
      const ang = Math.PI * 1.1 + (a / 6) * Math.PI * 0.8;
      g.beginPath(); g.arc(hx + Math.cos(ang) * r * 0.78, hy + Math.sin(ang) * r * 0.78, r * 0.34, 0, Math.PI * 2);
      g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    }
  } else {
    g.beginPath();
    g.arc(hx, hy, r * 1.04, Math.PI * 1.0, Math.PI * 2.0);
    if (av.hair === 'flequillo') {
      g.lineTo(hx + r * 1.02, hy - r * 0.1);
      for (let k = 4; k >= 0; k--) g.lineTo(hx - r + (k * 2 * r) / 4.5, hy - r * (k % 2 ? 0.22 : 0.32));
      g.lineTo(hx - r * 1.02, hy - r * 0.1);
    } else if (av.hair === 'corto') {
      g.lineTo(hx + r * 0.95, hy - r * 0.2);
      g.quadraticCurveTo(hx + r * 0.3, hy - r * 0.62, hx - r * 0.2, hy - r * 0.45);
      g.quadraticCurveTo(hx - r * 0.7, hy - r * 0.35, hx - r * 0.95, hy - r * 0.1);
    } else if (av.hair === 'melena' || av.hair === 'largo') {
      g.lineTo(hx + r * 1.0, hy + r * 0.25);
      g.quadraticCurveTo(hx + r * 0.75, hy - r * 0.55, hx - r * 0.1, hy - r * 0.6);
      g.quadraticCurveTo(hx - r * 0.75, hy - r * 0.4, hx - r * 1.0, hy + r * 0.25);
    } else {
      g.lineTo(hx + r * 0.98, hy - r * 0.15);
      g.quadraticCurveTo(hx, hy - r * 0.7, hx - r * 0.98, hy - r * 0.15);
    }
    g.closePath();
    fillStroke(g, hair, lw);
    if (av.hair === 'coleta' || av.hair === 'coletas') {
      g.fillStyle = av.accColor || '#ef5350';
      const ties = av.hair === 'coleta' ? [[r * 0.92, -r * 0.05]] : [[-r * 1.0, 0], [r * 1.0, 0]];
      for (const [dx, dy] of ties) { g.beginPath(); g.arc(hx + dx, hy + dy, r * 0.14, 0, Math.PI * 2); g.fill(); }
    }
  }

  // cara
  const ey = hy + r * 0.12;
  const ex = r * 0.38;
  if (opt.eyesClosed || opt.blink) {
    g.strokeStyle = INK;
    g.lineWidth = lw * 1.3;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * ex, ey, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  } else {
    for (const s of [-1, 1]) {
      g.fillStyle = INK; g.beginPath(); g.ellipse(hx + s * ex, ey, r * 0.15, r * 0.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = av.eyes; g.beginPath(); g.ellipse(hx + s * ex, ey + r * 0.04, r * 0.11, r * 0.13, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(hx + s * ex - r * 0.04, ey - r * 0.06, r * 0.05, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = 'rgba(255,120,140,0.35)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * r * 0.62, hy + r * 0.42, r * 0.17, r * 0.1, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = INK;
  g.lineWidth = lw * 1.2;
  g.beginPath();
  const my = hy + r * 0.5;
  if (opt.mouth === 'open') { g.ellipse(hx, my, r * 0.14, r * 0.12, 0, 0, Math.PI * 2); g.fillStyle = '#c62828'; g.fill(); g.stroke(); }
  else if (opt.mood === 'sad') { g.arc(hx, my + r * 0.18, r * 0.2, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (opt.mood === 'meh') { g.moveTo(hx - r * 0.15, my + r * 0.04); g.lineTo(hx + r * 0.15, my + r * 0.04); g.stroke(); }
  else { g.arc(hx, my - r * 0.05, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }

  // accesorios
  if (av.acc === 'gafas') {
    g.strokeStyle = INK; g.lineWidth = lw * 1.2;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * ex, ey, r * 0.24, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(hx - ex + r * 0.24, ey); g.lineTo(hx + ex - r * 0.24, ey); g.stroke();
  }
  if (av.acc === 'gorra') {
    g.beginPath(); g.arc(hx, hy - r * 0.1, r * 1.02, Math.PI, Math.PI * 2); g.closePath(); fillStroke(g, av.accColor, lw);
    g.beginPath(); g.ellipse(hx + r * 0.35, hy - r * 0.1, r * 0.85, r * 0.2, 0, 0, Math.PI * 2); fillStroke(g, shade(av.accColor, 0.8), lw);
  }
  if (av.acc === 'lazo') {
    const bx = hx + r * 0.6; const by = hy - r * 0.85;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * r * 0.5, by - r * 0.28); g.lineTo(bx + s * r * 0.5, by + r * 0.28); g.closePath(); fillStroke(g, av.accColor, lw);
    }
    g.beginPath(); g.arc(bx, by, r * 0.12, 0, Math.PI * 2); fillStroke(g, shade(av.accColor, 0.85), lw);
  }
  if (av.acc === 'diadema') {
    g.strokeStyle = av.accColor; g.lineWidth = r * 0.16;
    g.beginPath(); g.arc(hx, hy + r * 0.05, r * 0.98, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  }
}

// Personaje completo. (x, y) = punto entre los pies. h = altura total en píxeles.
// opt: { pose: 'stand' | 'walk' | 'sit', step, blink, mood, mouth, hold }
export function drawAvatar(g, av, x, y, h, opt = {}) {
  const u = h / 100;
  const lw = Math.max(1, u * 1.6);
  const pose = opt.pose || 'stand';
  const step = opt.step || 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(step)) * u * 2.5 : 0;
  const sit = pose === 'sit';
  g.save();
  g.translate(x, y - bob);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const dress = av.top === 'vestido';
  // piernas
  const legTop = sit ? -30 : -28;
  const legBot = sit ? -14 : -4;
  for (const s of [-1, 1]) {
    const lift = pose === 'walk' ? Math.max(0, Math.sin(step + (s > 0 ? Math.PI : 0))) * 4 : 0;
    const lx = s * 6.5 * u;
    const top = legTop * u;
    const bot = (legBot - lift) * u;
    let legColor = av.skin;
    if (!dress && av.bottom === 'pantalon') legColor = av.bottomColor;
    rr(g, lx - 4 * u, top, 8 * u, bot - top, 3 * u); fillStroke(g, legColor, lw);
    if (!dress && av.bottom === 'corto') { rr(g, lx - 4.4 * u, top, 8.8 * u, 12 * u, 2 * u); fillStroke(g, av.bottomColor, lw); }
    g.beginPath(); g.ellipse(lx + s * 1.2 * u, bot + u, 6 * u, 3.8 * u, 0, 0, Math.PI * 2); fillStroke(g, av.shoes, lw);
  }
  // falda / vestido
  if (dress) {
    g.beginPath(); g.moveTo(-14 * u, -40 * u); g.lineTo(14 * u, -40 * u); g.lineTo(20 * u, (sit ? -22 : -16) * u); g.lineTo(-20 * u, (sit ? -22 : -16) * u); g.closePath();
    fillStroke(g, av.topColor, lw);
  } else if (av.bottom === 'falda') {
    g.beginPath(); g.moveTo(-14 * u, -30 * u); g.lineTo(14 * u, -30 * u); g.lineTo(19 * u, (sit ? -20 : -17) * u); g.lineTo(-19 * u, (sit ? -20 : -17) * u); g.closePath();
    fillStroke(g, av.bottomColor, lw);
  } else if (av.bottom !== 'corto' || true) {
    rr(g, -14 * u, -32 * u, 28 * u, 6 * u, 2 * u); fillStroke(g, av.bottomColor, lw);
  }
  // cuerpo
  rr(g, -14 * u, -58 * u, 28 * u, 28 * u, 7 * u); fillStroke(g, av.topColor, lw);
  if (av.top === 'sudadera') {
    g.beginPath(); g.moveTo(-9 * u, -58 * u); g.quadraticCurveTo(0, -50 * u, 9 * u, -58 * u); g.strokeStyle = INK; g.lineWidth = lw; g.stroke();
    rr(g, -8 * u, -42 * u, 16 * u, 7 * u, 3 * u); fillStroke(g, shade(av.topColor, 0.88), lw);
  } else if (av.top === 'camisa') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -52 * u); g.lineTo(s * 7 * u, -58 * u); g.lineTo(s * 3 * u, -50 * u); g.closePath(); fillStroke(g, '#ffffff', lw); }
    g.fillStyle = INK;
    for (const yy of [-46, -40, -34]) { g.beginPath(); g.arc(0, yy * u, 1.1 * u, 0, Math.PI * 2); g.fill(); }
  } else if (dress) {
    g.fillStyle = shade(av.topColor, 0.85); g.fillRect(-14 * u, -42 * u, 28 * u, 3 * u);
  }
  // brazos
  const longSleeves = av.top === 'sudadera' || av.top === 'camisa';
  for (const s of [-1, 1]) {
    const swing = pose === 'walk' ? Math.sin(step + (s > 0 ? 0 : Math.PI)) * 3 : 0;
    const ax = s * 18 * u;
    const holdUp = opt.hold && s > 0;
    if (holdUp) {
      rr(g, ax - 3.5 * u, -56 * u, 7 * u, 14 * u, 3.5 * u); fillStroke(g, longSleeves ? av.topColor : av.skin, lw);
      g.beginPath(); g.arc(ax, -60 * u, 4 * u, 0, Math.PI * 2); fillStroke(g, av.skin, lw);
      g.font = `${12 * u}px system-ui, "Apple Color Emoji", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(opt.hold, ax + 2 * u, -66 * u);
      continue;
    }
    rr(g, ax - 3.5 * u, (-56 + swing) * u, 7 * u, 22 * u, 3.5 * u); fillStroke(g, longSleeves ? av.topColor : av.skin, lw);
    if (!longSleeves) { rr(g, ax - 4 * u, (-57 + swing) * u, 8 * u, 8 * u, 3 * u); fillStroke(g, av.topColor, lw); }
    g.beginPath(); g.arc(ax, (-33 + swing) * u, 4 * u, 0, Math.PI * 2); fillStroke(g, av.skin, lw);
  }
  // cuello y cabeza
  rr(g, -4 * u, -62 * u, 8 * u, 6 * u, 2 * u); fillStroke(g, av.skin, lw);
  drawHead(g, av, 0, -78 * u, 19 * u, opt);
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
  g.beginPath(); g.ellipse(W / 2, H * 0.9, W * 0.2, H * 0.03, 0, 0, Math.PI * 2); g.fill();
  drawAvatar(g, av, W / 2, H * 0.9, H * 0.82, opt);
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
    hair: pick(girl ? ['melena', 'largo', 'coleta', 'coletas', 'mono', 'rizado'] : ['corto', 'flequillo', 'rapado', 'rizado', 'corto']),
    hairColor: pick(HAIR_COLORS.slice(0, 6)),
    eyes: pick(EYE_COLORS),
    top: pick(girl ? ['camiseta', 'sudadera', 'vestido', 'camisa'] : ['camiseta', 'sudadera', 'camisa']),
    topColor: pick(CLOTH_COLORS),
    bottom: pick(girl ? ['pantalon', 'falda', 'corto'] : ['pantalon', 'corto']),
    bottomColor: pick(CLOTH_COLORS),
    shoes: pick(CLOTH_COLORS),
    acc: pick(girl ? ['nada', 'lazo', 'diadema', 'gafas'] : ['nada', 'gorra', 'gafas']),
    accColor: pick(CLOTH_COLORS),
  };
}

// Crea tu personaje: princesa o luchador, con partes y colores a elegir.
// Al guardar se convierte en una lámina (ya coloreada) del perfil.
import { $, el, sfx, profile, show, showPicker } from './common.js';
import { db } from './db.js';
import { lineFromSvgUrl, loadImage, canvasToBlob } from './lineart.js';

const f = (v) => Number(v).toFixed(1);
const INK = '#000';

// ---------- piezas de dibujo ----------
function limb(x, y, len, w, ang, fill) {
  return `<rect x="${f(x - w / 2)}" y="${f(y - w / 2)}" width="${f(w)}" height="${f(len + w)}" rx="${f(w / 2)}" transform="rotate(${f(ang)} ${f(x)} ${f(y)})" fill="${fill}"/>`;
}
function tip(x, y, len, ang) {
  const a = (ang * Math.PI) / 180;
  return [x - len * Math.sin(a), y + len * Math.cos(a)];
}
function star(cx, cy, R, fill, n = 5, k = 0.45) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? R * k : R;
    const a = ((-90 + (i * 180) / n) * Math.PI) / 180;
    pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}
function heart(cx, cy, s, fill) {
  const p = (x, y) => `${f(cx + x * s)} ${f(cy + y * s)}`;
  return `<path d="M${p(0, 0.9)} C${p(-1, 0.2)} ${p(-0.9, -0.6)} ${p(-0.45, -0.6)} C${p(-0.15, -0.6)} ${p(0, -0.35)} ${p(0, -0.2)} C${p(0, -0.35)} ${p(0.15, -0.6)} ${p(0.45, -0.6)} C${p(0.9, -0.6)} ${p(1, 0.2)} ${p(0, 0.9)} Z" fill="${fill}"/>`;
}
function blob(circles, fill) {
  const a = circles.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke-width="14" fill="${fill}"/>`).join('');
  const b = circles.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke="none" fill="${fill}"/>`).join('');
  return a + b;
}
function flower(cx, cy, r, petal, center) {
  let s = '';
  for (let a = 0; a < 360; a += 72) {
    s += `<ellipse cx="${f(cx)}" cy="${f(cy - r * 1.6)}" rx="${f(r)}" ry="${f(r * 1.5)}" transform="rotate(${a} ${f(cx)} ${f(cy)})" fill="${petal}"/>`;
  }
  return `${s}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${center}"/>`;
}
function scallop(x0, x1, y, n, depth) {
  const w = (x1 - x0) / n;
  let s = '';
  for (let i = 0; i < n; i++) {
    const xa = x1 - i * w;
    const xb = xa - w;
    s += ` Q${f((xa + xb) / 2)} ${f(y + depth)} ${f(xb)} ${f(y)}`;
  }
  return s;
}
function place(svg, x, y, s, flip = false) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -s : s)} ${f(s)})" stroke-width="${f(7 / s)}">${svg}</g>`;
}
function bolt(x, y, s, fill, flip = false) {
  const pts = [[0, 0], [30, 0], [18, 34], [38, 34], [-4, 96], [6, 48], [-14, 48]];
  const sx = flip ? -1 : 1;
  return `<polygon points="${pts.map(([px, py]) => `${f(x + sx * px * s)},${f(y + py * s)}`).join(' ')}" fill="${fill}"/>`;
}

// ---------- princesa ----------
const POSES_P = { abajo: [25, -25], saludo: [30, -140], arriba: [150, -150] };
function princess(o, C) {
  const [la, ra] = POSES_P[o.pose] || POSES_P.abajo;
  const H = C.hair;
  const cap = `<path d="M-64 -80 Q-70 -148 0 -146 Q70 -148 64 -80 Z" fill="${H}"/>`;
  let back = '';
  let front = '';
  let afterBody = '';
  if (o.hair === 'larga') back = `<path d="M-64 -80 Q-70 -148 0 -146 Q70 -148 64 -80 L84 70 Q42 86 0 72 Q-42 86 -84 70 Z" fill="${H}"/>`;
  else if (o.hair === 'ondulada') back = `<path d="M-64 -84 Q-72 -148 0 -146 Q72 -148 64 -84 Q92 -40 74 0 Q100 40 78 85 Q40 100 0 86 Q-40 100 -78 85 Q-100 40 -74 0 Q-92 -40 -64 -84 Z" fill="${H}"/>`;
  else if (o.hair === 'rizada') {
    const cs = [150, 175, 200, 225, 250, 270, 290, 315, 340, 5, 30].map((a) => {
      const r = (a * Math.PI) / 180;
      return [72 * Math.cos(r), -72 + 72 * Math.sin(r), 34];
    });
    cs.push([-78, -10, 32], [78, -10, 32], [-70, 32, 28], [70, 32, 28]);
    back = blob(cs, H);
  } else if (o.hair === 'coleta') {
    back = `<path d="M30 -140 Q120 -150 112 -60 Q106 0 128 44 Q72 26 78 -60 Q80 -110 30 -120 Z" fill="${H}"/>${cap}`;
    front = `<circle cx="40" cy="-134" r="12" fill="${C.trim}"/>`;
  } else if (o.hair === 'trenza') {
    back = cap;
    for (let i = 0; i < 6; i++) afterBody += `<ellipse cx="${-50 - i * 3}" cy="${-28 + i * 30}" rx="17" ry="20" fill="${H}"/>`;
    afterBody += `<path d="M-68 150 L-80 178 L-56 178 Z" fill="${H}"/><rect x="-74" y="140" width="18" height="10" rx="3" fill="${C.trim}"/>`;
  } else if (o.hair === 'mono') back = `<circle cx="0" cy="-150" r="32" fill="${H}"/>${cap}`;

  let bangs = o.hair === 'coleta' || o.hair === 'trenza'
    ? `<path d="M-62 -60 Q-66 -134 0 -136 Q66 -134 62 -60 Q55 -105 10 -110 Q-30 -105 -62 -60 Z" fill="${H}"/>`
    : `<path d="M-62 -66 Q-62 -134 0 -136 Q62 -134 62 -66 Q50 -100 24 -100 Q12 -92 0 -104 Q-12 -92 -24 -100 Q-50 -100 -62 -66 Z" fill="${H}"/>`;
  if (o.hair === 'rizada') bangs = blob([[-40, -122, 22], [-14, -132, 22], [14, -132, 22], [40, -122, 22]], H);

  let crown = '';
  if (o.crown === 'corona') {
    crown = `<path d="M-34 -128 L-40 -172 L-18 -150 L0 -186 L18 -150 L40 -172 L34 -128 Q0 -138 -34 -128 Z" fill="${C.crown}"/>`
      + `<circle cx="0" cy="-150" r="7" fill="${C.gem1}"/><circle cx="-40" cy="-176" r="6" fill="${C.gem2}"/><circle cx="0" cy="-190" r="6" fill="${C.gem2}"/><circle cx="40" cy="-176" r="6" fill="${C.gem2}"/>`;
  } else if (o.crown === 'tiara') {
    crown = `<path d="M-46 -124 Q-32 -150 -14 -148 Q0 -174 14 -148 Q32 -150 46 -124 Q0 -142 -46 -124 Z" fill="${C.crown}"/>${heart(0, -150, 9, C.gem1)}`;
  } else if (o.crown === 'flores') {
    for (const a of [200, 230, 270, 310, 340]) {
      const r = (a * Math.PI) / 180;
      crown += flower(64 * Math.cos(r), -72 + 66 * Math.sin(r), 7, C.crown, C.gem2);
    }
  }

  const face = `<circle cx="0" cy="-72" r="60" fill="${C.skin}"/>`
    + `<ellipse cx="-22" cy="-66" rx="9" ry="12" fill="${INK}"/><ellipse cx="22" cy="-66" rx="9" ry="12" fill="${INK}"/>`
    + '<circle cx="-19" cy="-71" r="3.5" fill="#fff" stroke="none"/><circle cx="25" cy="-71" r="3.5" fill="#fff" stroke="none"/>'
    + '<path d="M-34 -88 Q-23 -95 -12 -89" fill="none" stroke-width="5"/><path d="M34 -88 Q23 -95 12 -89" fill="none" stroke-width="5"/>'
    + '<line x1="-30" y1="-72" x2="-38" y2="-75" stroke-width="4"/><line x1="30" y1="-72" x2="38" y2="-75" stroke-width="4"/>'
    + `<ellipse cx="-38" cy="-46" rx="9" ry="6" fill="${C.cheek}"/><ellipse cx="38" cy="-46" rx="9" ry="6" fill="${C.cheek}"/>`
    + '<path d="M-11 -45 Q0 -35 11 -45" fill="none"/>';

  let arms = '';
  for (const [x0, ang] of [[-40, la], [40, ra]]) {
    arms += limb(x0, 12, 86, 22, ang, C.skin);
    const [hx, hy] = tip(x0, 12, 86, ang);
    arms += `<circle cx="${f(hx)}" cy="${f(hy)}" r="12" fill="${C.skin}"/>`;
  }
  const sleeves = `<ellipse cx="-40" cy="8" rx="17" ry="13" fill="${C.trim}"/><ellipse cx="40" cy="8" rx="17" ry="13" fill="${C.trim}"/>`;
  const bodice = `<path d="M-38 0 L38 0 L46 75 L-46 75 Z" fill="${C.dress}"/><path d="M-26 0 Q0 22 26 0" fill="none"/>`
    + `<path d="M0 75 L-22 62 L-22 88 Z" fill="${C.trim}"/><path d="M0 75 L22 62 L22 88 Z" fill="${C.trim}"/><circle cx="0" cy="75" r="7" fill="${C.trim}"/>`;

  let legs = '';
  let skirt = '';
  if (o.dress === 'campana') {
    const sk = 'M-46 75 L46 75 Q112 190 150 300 Q0 335 -150 300 Q-112 190 -46 75 Z';
    skirt = `<clipPath id="skp"><path d="${sk}"/></clipPath><path d="${sk}" fill="${C.dress}"/>`
      + `<path clip-path="url(#skp)" d="M-170 250 Q-120 275 -75 252 Q-37 278 0 254 Q37 278 75 252 Q120 275 170 250 L170 340 L-170 340 Z" fill="${C.trim}"/>`
      + `<path d="${sk}" fill="none"/>`;
    for (const [x, y] of [[-60, 160], [50, 150], [-95, 225], [95, 230], [0, 200]]) skirt += star(x, y, 9, C.trim);
  } else if (o.dress === 'volantes') {
    const tiers = [[120, 215, 162, 312], [84, 145, 128, 240], [46, 75, 92, 168]];
    tiers.forEach(([tw, ty, bw, by], i) => {
      skirt += `<path d="M${-tw} ${ty} L${tw} ${ty} L${bw} ${by}${scallop(-bw, bw, by, 8, 16)} Z" fill="${i % 2 ? C.trim : C.dress}"/>`;
    });
  } else {
    legs = limb(-20, 200, 70, 20, 0, C.skin) + limb(20, 200, 70, 20, 0, C.skin)
      + `<ellipse cx="-26" cy="282" rx="20" ry="11" fill="${C.trim}"/><ellipse cx="26" cy="282" rx="20" ry="11" fill="${C.trim}"/>`;
    skirt = `<path d="M-46 75 L46 75 Q150 130 205 215${scallop(-205, 205, 215, 9, 22)} Q-150 130 -46 75 Z" fill="${C.dress}"/>`
      + '<path d="M-20 80 Q-60 150 -70 222 M20 80 Q60 150 70 222 M0 80 L0 228" fill="none"/>';
  }
  return back + legs + skirt + arms + bodice + sleeves + afterBody
    + `<rect x="-11" y="-20" width="22" height="26" fill="${C.skin}"/>` + face + bangs + front + crown;
}

function princessBg(o, C) {
  let s = `<rect x="0" y="0" width="600" height="600" fill="${C.bg}" stroke="none"/>`;
  s += `<path d="M0 520 Q300 495 600 520 V600 H0 Z" fill="${C.ground}"/>`;
  if (o.bg === 'corazones') {
    for (const [x, y, k] of [[80, 90, 30], [520, 110, 26], [90, 330, 22], [510, 330, 30], [70, 470, 18], [530, 470, 20]]) s += heart(x, y, k, C.deco1);
  } else if (o.bg === 'estrellas') {
    for (const [x, y, k] of [[80, 80, 28], [520, 100, 24], [100, 300, 18], [500, 320, 26], [60, 460, 16], [540, 470, 18], [300, 40, 14]]) s += star(x, y, k, C.deco2);
  } else if (o.bg === 'castillo') {
    s += `<g transform="translate(0 0)"><rect x="380" y="330" width="180" height="190" fill="${C.deco3}"/><rect x="360" y="250" width="56" height="270" fill="${C.deco3}"/><path d="M350 250 L388 180 L426 250 Z" fill="${C.deco1}"/><rect x="524" y="250" width="56" height="270" fill="${C.deco3}"/><path d="M514 250 L552 180 L590 250 Z" fill="${C.deco1}"/><path d="M445 520 V470 a25 25 0 0 1 50 0 V520 Z" fill="${C.deco4}"/></g>`;
    s += `<g transform="translate(-340 0)"><rect x="380" y="330" width="180" height="190" fill="${C.deco3}"/><rect x="360" y="250" width="56" height="270" fill="${C.deco3}"/><path d="M350 250 L388 180 L426 250 Z" fill="${C.deco1}"/><rect x="524" y="250" width="56" height="270" fill="${C.deco3}"/><path d="M514 250 L552 180 L590 250 Z" fill="${C.deco1}"/></g>`;
  } else if (o.bg === 'flores') {
    for (const [x, y] of [[70, 520], [140, 560], [460, 560], [530, 520], [90, 120], [510, 130]]) s += flower(x, y, 12, C.deco1, C.deco2);
  }
  return s;
}

// ---------- luchador ----------
const POSES_F = {
  puno: { la: 160, ra: -90, ll: 28, rl: -28, larm: 60, rarm: 112, lleg: 100, rleg: 100 },
  guardia: { la: 160, ra: -160, ll: 26, rl: -26, larm: 62, rarm: 62, lleg: 100, rleg: 100 },
  poder: { la: 35, ra: -35, ll: 24, rl: -24, larm: 72, rarm: 72, lleg: 100, rleg: 100 },
  patada: { la: 125, ra: -150, ll: 8, rl: -108, larm: 80, rarm: 80, lleg: 100, rleg: 108 },
  victoria: { la: 25, ra: -165, ll: 14, rl: -14, larm: 80, rarm: 92, lleg: 100, rleg: 100 },
};
function fighter(o, C) {
  const P = POSES_F[o.pose] || POSES_F.puno;
  const band = `<path d="M-65 -94 Q0 -124 65 -94 L65 -78 Q0 -108 -65 -78 Z" fill="${C.belt}"/>`;
  const tails = `<path d="M52 -100 Q100 -118 126 -84 Q102 -92 58 -88 Z" fill="${C.belt}"/><path d="M54 -92 Q100 -80 114 -46 Q92 -66 58 -80 Z" fill="${C.belt}"/>`;
  let behind = '';
  let over = '';
  const Hc = C.hair;
  if (o.hair === 'cinta') {
    behind = tails;
    over = `<path d="M-64 -76 Q-64 -142 0 -142 Q64 -142 64 -76 Q52 -104 28 -106 L18 -94 L6 -110 L-8 -95 L-22 -108 L-32 -96 Q-54 -100 -64 -76 Z" fill="${Hc}"/>${band}`;
  } else if (o.hair === 'coleta') {
    behind = `<path d="M20 -136 Q100 -162 120 -96 Q130 -50 108 -14 Q104 -76 44 -112 Z" fill="${Hc}"/>`;
    over = `<path d="M-64 -70 Q-66 -142 0 -142 Q66 -142 64 -70 Q50 -110 4 -112 Q-34 -110 -64 -70 Z" fill="${Hc}"/><circle cx="34" cy="-128" r="11" fill="${C.belt}"/>`
      + `<path d="M-65 -96 Q0 -126 65 -96 L65 -82 Q0 -112 -65 -82 Z" fill="${C.belt}"/>`;
  } else if (o.hair === 'calvo') {
    behind = tails;
    over = band;
  } else if (o.hair === 'cresta') {
    over = `<path d="M-60 -92 Q-40 -132 0 -136 Q40 -132 60 -92 Q30 -110 0 -108 Q-30 -110 -60 -92 Z" fill="${Hc}"/><path d="M-16 -128 Q-30 -178 0 -186 Q30 -178 16 -128 Z" fill="${Hc}"/>`;
  } else if (o.hair === 'rizos') {
    over = blob([[-56, -100, 22], [-36, -126, 24], [-8, -138, 24], [22, -136, 24], [48, -118, 22], [62, -92, 18], [-64, -80, 16]], Hc)
      + `<path d="M-65 -92 Q0 -118 65 -92 L65 -78 Q0 -104 -65 -78 Z" fill="${C.belt}"/>`;
  } else if (o.hair === 'ninja') {
    behind = tails;
    over = `<path d="M-66 -82 Q-66 -142 0 -142 Q66 -142 66 -82 Q0 -98 -66 -82 Z" fill="${C.suit}"/><path d="M-64 -52 Q0 -40 64 -52 Q62 -14 0 -6 Q-62 -14 -64 -52 Z" fill="${C.suit}"/>`;
  }
  let face = `<circle cx="-62" cy="-66" r="12" fill="${C.skin}"/><circle cx="62" cy="-66" r="12" fill="${C.skin}"/><circle cx="0" cy="-70" r="64" fill="${C.skin}"/>`
    + `<ellipse cx="-24" cy="-64" rx="9" ry="12" fill="${INK}"/><ellipse cx="24" cy="-64" rx="9" ry="12" fill="${INK}"/>`
    + '<circle cx="-21" cy="-68" r="3.5" fill="#fff" stroke="none"/><circle cx="27" cy="-68" r="3.5" fill="#fff" stroke="none"/>';
  face += o.face === 'sonrisa'
    ? '<path d="M-40 -84 Q-26 -92 -12 -84" fill="none"/><path d="M40 -84 Q26 -92 12 -84" fill="none"/>'
    : '<path d="M-40 -86 L-12 -78" stroke-width="9" fill="none"/><path d="M40 -86 L12 -78" stroke-width="9" fill="none"/>';
  if (o.hair !== 'ninja') {
    if (o.face === 'grito') face += `<path d="M-16 -42 Q0 -16 16 -42 Z" fill="${C.mouth}"/>`;
    else if (o.face === 'sonrisa') face += '<path d="M-18 -40 Q0 -26 18 -40" fill="none"/>';
    else face += '<path d="M-14 -36 L14 -38" fill="none"/>';
  }
  let legs = '';
  for (const [x0, ang, ln] of [[-24, P.ll, P.lleg], [24, P.rl, P.rleg]]) {
    legs += limb(x0, 128, ln, 42, ang, C.pants);
    const [fx, fy] = tip(x0, 128, ln + 14, ang);
    legs += `<ellipse cx="${f(fx)}" cy="${f(fy)}" rx="25" ry="15" transform="rotate(${f(ang)} ${f(fx)} ${f(fy)})" fill="${C.shoe}"/>`;
  }
  const pants = `<path d="M-46 104 L46 104 L52 138 L-52 138 Z" fill="${C.pants}"/>`;
  let arms = '';
  for (const [x0, ang, ln] of [[-44, P.la, P.larm], [44, P.ra, P.rarm]]) {
    const skinArm = o.suit === 'ninja' ? C.suit : C.skin;
    arms += limb(x0, 18, ln, 28, ang, skinArm);
    if (o.suit === 'kimono') arms += limb(x0, 18, 30, 40, ang, C.suit);
    else {
      const [wx, wy] = tip(x0, 18, ln - 14, ang);
      arms += limb(wx, wy, 8, 32, ang, C.belt);
    }
    const [fx, fy] = tip(x0, 18, ln, ang);
    arms += `<circle cx="${f(fx)}" cy="${f(fy)}" r="19" fill="${o.suit === 'ninja' ? C.suit : C.skin}"/>`;
  }
  let torso;
  if (o.suit === 'sin_mangas') torso = `<path d="M-46 2 L46 2 L46 106 L-46 106 Z" fill="${C.suit}"/><path d="M-22 2 Q0 18 22 2" fill="none"/>`;
  else if (o.suit === 'ninja') torso = `<path d="M-50 2 L50 2 L46 106 L-46 106 Z" fill="${C.suit}"/><path d="M-50 2 L46 106 M50 2 L28 30" fill="none"/>`;
  else torso = `<path d="M-52 2 L52 2 L46 106 L-46 106 Z" fill="${C.suit}"/><path d="M-30 2 L4 60 M30 2 L4 60 L-14 92" fill="none"/>`;
  torso += `<rect x="-50" y="92" width="100" height="18" rx="4" fill="${C.belt}"/>`;
  const knot = `<rect x="-9" y="90" width="18" height="22" rx="4" fill="${C.belt}"/><path d="M-6 110 L-18 146 L-4 146 Z" fill="${C.belt}"/><path d="M6 110 L18 142 L4 142 Z" fill="${C.belt}"/>`;
  return behind + legs + pants + torso + knot + `<rect x="-14" y="-16" width="28" height="22" fill="${C.skin}"/>` + face + over + arms;
}

function fighterBg(o, C) {
  let s = `<rect x="0" y="0" width="600" height="600" fill="${C.bg}" stroke="none"/>`;
  if (o.bg === 'montanas') {
    s += `<path d="M0 420 L110 250 L190 360 L300 210 L420 380 L500 280 L600 400 V600 H0 Z" fill="${C.deco3}"/>`;
    s += `<path d="M80 296 L110 250 L140 296 Q125 286 110 300 Q95 286 80 296 Z" fill="${C.deco4}"/><path d="M262 268 L300 210 L338 268 Q320 256 300 272 Q280 256 262 268 Z" fill="${C.deco4}"/>`;
  }
  s += `<path d="M0 520 Q300 500 600 520 V600 H0 Z" fill="${C.ground}"/>`;
  if (o.bg === 'rayos') {
    s += bolt(60, 70, 1.1, C.deco2) + bolt(470, 60, 1.1, C.deco2, true) + bolt(80, 300, 0.8, C.deco2, true) + bolt(500, 290, 0.8, C.deco2);
  } else if (o.bg === 'explosion') {
    s += star(300, 280, 270, C.deco2, 14, 0.7) + star(300, 280, 190, C.deco1, 12, 0.65);
  } else if (o.bg === 'estrellas') {
    for (const [x, y, k] of [[80, 80, 28], [520, 100, 24], [100, 300, 18], [500, 320, 26], [300, 40, 14], [60, 450, 16], [540, 450, 18]]) s += star(x, y, k, C.deco2);
  }
  return s;
}

// ---------- configuración ----------
const SKIN = ['#ffe0c7', '#f5c69a', '#d9a066', '#a86b3c', '#6b4226'];
const HAIR = ['#3b2314', '#6d4c41', '#f4c542', '#e65100', '#212121', '#f48fb1', '#7e57c2', '#64b5f6', '#ffffff'];
const CLOTH = ['#ef5350', '#ff9800', '#ffd54f', '#66bb6a', '#29b6f6', '#3949ab', '#ab47bc', '#f06292', '#ffffff', '#212121', '#80deea', '#ffccbc'];
const CROWN = ['#fdd835', '#cfd8dc', '#f48fb1', '#80deea', '#ce93d8'];
const BG = ['#ffffff', '#e1f5fe', '#fce4ec', '#fff9c4', '#e8f5e9', '#ede7f6', '#ffe0b2', '#263238'];

const KINDS = {
  princesa: {
    name: 'Princesa', emoji: '👸',
    parts: [
      { id: 'hair', icon: '💇‍♀️', name: 'Pelo', options: [['larga', 'Larga'], ['ondulada', 'Ondulada'], ['rizada', 'Rizada'], ['coleta', 'Coleta'], ['trenza', 'Trenza'], ['mono', 'Moño']], colorKey: 'hair', colors: HAIR },
      { id: 'crown', icon: '👑', name: 'Corona', options: [['corona', 'Corona'], ['tiara', 'Tiara'], ['flores', 'Flores'], ['nada', 'Sin corona']], colorKey: 'crown', colors: CROWN },
      { id: 'dress', icon: '👗', name: 'Vestido', options: [['campana', 'Clásico'], ['volantes', 'Volantes'], ['vuelo', 'Bailarina']], colorKey: 'dress', colors: CLOTH },
      { id: 'trim', icon: '🎀', name: 'Adornos', colorKey: 'trim', colors: CLOTH },
      { id: 'pose', icon: '🙋‍♀️', name: 'Postura', options: [['abajo', 'Quieta'], ['saludo', 'Saludando'], ['arriba', '¡Bien!']] },
      { id: 'skin', icon: '🖐️', name: 'Piel', colorKey: 'skin', colors: SKIN },
      { id: 'bg', icon: '🏞️', name: 'Fondo', options: [['nada', 'Nada'], ['corazones', 'Corazones'], ['estrellas', 'Estrellas'], ['castillo', 'Castillo'], ['flores', 'Flores']], colorKey: 'bg', colors: BG },
    ],
    defaults: { hair: 'larga', crown: 'corona', dress: 'campana', pose: 'saludo', bg: 'corazones' },
    colors: { hair: '#f4c542', crown: '#fdd835', dress: '#f06292', trim: '#ffffff', skin: '#ffe0c7', bg: '#fce4ec' },
  },
  luchador: {
    name: 'Luchador', emoji: '🥋',
    parts: [
      { id: 'hair', icon: '💇', name: 'Pelo', options: [['cinta', 'Con cinta'], ['coleta', 'Coleta'], ['calvo', 'Calvo'], ['cresta', 'Cresta'], ['rizos', 'Rizos'], ['ninja', 'Ninja']], colorKey: 'hair', colors: HAIR },
      { id: 'suit', icon: '🥋', name: 'Traje', options: [['kimono', 'Kimono'], ['sin_mangas', 'Sin mangas'], ['ninja', 'Ninja']], colorKey: 'suit', colors: CLOTH },
      { id: 'belt', icon: '🎗️', name: 'Cinturón', colorKey: 'belt', colors: CLOTH },
      { id: 'pants', icon: '👖', name: 'Pantalón', colorKey: 'pants', colors: CLOTH },
      { id: 'pose', icon: '💪', name: 'Postura', options: [['puno', 'Puñetazo'], ['guardia', 'Guardia'], ['poder', 'Poder'], ['patada', 'Patada'], ['victoria', 'Victoria']] },
      { id: 'face', icon: '😠', name: 'Cara', options: [['grito', '¡Grito!'], ['sonrisa', 'Sonrisa'], ['serio', 'Serio']] },
      { id: 'skin', icon: '🖐️', name: 'Piel', colorKey: 'skin', colors: SKIN },
      { id: 'bg', icon: '🏞️', name: 'Fondo', options: [['nada', 'Nada'], ['rayos', 'Rayos'], ['explosion', 'Explosión'], ['montanas', 'Montañas'], ['estrellas', 'Estrellas']], colorKey: 'bg', colors: BG },
    ],
    defaults: { hair: 'cinta', suit: 'kimono', pose: 'puno', face: 'grito', bg: 'montanas' },
    colors: { hair: '#3b2314', suit: '#ffffff', belt: '#ef5350', pants: '#ffffff', skin: '#f5c69a', bg: '#e1f5fe' },
  },
};

const st = { kind: 'princesa', opts: {}, cols: {}, part: 0 };

function palette(white) {
  const c = st.cols;
  const W = (v) => (white ? '#ffffff' : v);
  return {
    skin: W(c.skin), hair: W(c.hair), dress: W(c.dress), trim: W(c.trim), crown: W(c.crown),
    suit: W(c.suit), belt: W(c.belt), pants: W(c.pants), bg: W(c.bg),
    gem1: W('#e53935'), gem2: W('#29b6f6'), cheek: W('#f8a5c2'), mouth: W('#c62828'), shoe: W('#5d4037'),
    ground: W(st.kind === 'princesa' ? '#c8e6c9' : '#d7ccc8'),
    deco1: W('#f48fb1'), deco2: W('#fdd835'), deco3: W('#b0bec5'), deco4: W('#ffffff'),
  };
}

export function characterSvg(white = false) {
  const C = palette(white);
  const o = st.opts;
  const body = st.kind === 'princesa'
    ? princessBg(o, C) + place(princess(o, C), 300, 232, 0.98)
    : fighterBg(o, C) + place(fighter(o, C), 300, 262, 1.02);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600"><g stroke="#000" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}

// ---------- pantalla ----------
export function initCreator() {
  $('#go-creator').onclick = openPicker;
  $('#cr-back').onclick = openPicker;
  $('#cr-random').onclick = randomize;
  $('#cr-save').onclick = save;
}

function openPicker() {
  showPicker({
    title: '🪄 Crea tu personaje',
    sections: [{
      title: '¿Qué quieres crear?',
      kind: 'tiles',
      items: Object.entries(KINDS).map(([id, k]) => ({
        emoji: k.emoji,
        label: k.name,
        color: id === 'princesa' ? '#fce4ec' : '#e3f2fd',
        onClick: () => openCreator(id),
      })),
    }],
  });
}

function openCreator(kind) {
  st.kind = kind;
  st.opts = { ...KINDS[kind].defaults };
  st.cols = { ...KINDS[kind].colors };
  st.part = 0;
  $('#cr-title').textContent = `${KINDS[kind].emoji} Mi ${KINDS[kind].name.toLowerCase()}`;
  renderTabs();
  renderPart();
  render();
  show('creator');
}

function render() {
  $('#cr-preview').innerHTML = characterSvg(false);
}

function renderTabs() {
  const parts = KINDS[st.kind].parts;
  $('#cr-tabs').replaceChildren(...parts.map((p, i) => {
    const b = el('button', { className: `cr-tab ${i === st.part ? 'active' : ''}` },
      el('span', { className: 'cr-tab-icon', textContent: p.icon }),
      el('span', { className: 'cr-tab-name', textContent: p.name }));
    b.onclick = () => { st.part = i; sfx.click(); renderTabs(); renderPart(); };
    return b;
  }));
}

function renderPart() {
  const p = KINDS[st.kind].parts[st.part];
  const opts = $('#cr-options');
  opts.replaceChildren(...(p.options || []).map(([id, label]) => {
    const b = el('button', { className: `cr-opt ${st.opts[p.id] === id ? 'active' : ''}`, textContent: label });
    b.onclick = () => { st.opts[p.id] = id; sfx.click(); renderPart(); render(); };
    return b;
  }));
  opts.hidden = !p.options;
  const cols = $('#cr-colors');
  cols.replaceChildren(...(p.colors || []).map((c) => {
    const b = el('button', { className: `swatch ${st.cols[p.colorKey] === c ? 'active' : ''}`, ariaLabel: c });
    b.style.setProperty('--c', c);
    b.onclick = () => { st.cols[p.colorKey] = c; sfx.click(); renderPart(); render(); };
    return b;
  }));
  cols.hidden = !p.colors;
}

function randomize() {
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  for (const p of KINDS[st.kind].parts) {
    if (p.options) st.opts[p.id] = pickOne(p.options)[0];
    if (p.colors) st.cols[p.colorKey] = pickOne(p.colors);
  }
  sfx.good();
  renderPart();
  render();
}

function svgUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function save() {
  const btn = $('#cr-save');
  btn.disabled = true;
  try {
    const p = profile();
    const size = 1024;
    const line = await lineFromSvgUrl(svgUrl(characterSvg(true)), size);
    const img = await loadImage(svgUrl(characterSvg(false)));
    const color = document.createElement('canvas');
    color.width = size;
    color.height = size;
    color.getContext('2d').drawImage(img, 0, 0, size, size);
    const thumbC = document.createElement('canvas');
    thumbC.width = 320;
    thumbC.height = 320;
    thumbC.getContext('2d').drawImage(img, 0, 0, 320, 320);
    const id = `c${Date.now()}`;
    const name = st.kind === 'princesa' ? 'Mi princesa' : 'Mi luchador';
    await db.put('sheets', { id, name, owner: p.id, line: await canvasToBlob(line), created: Date.now() });
    await db.put('progress', {
      key: `${p.id}|${id}`,
      color: await canvasToBlob(color),
      thumb: await canvasToBlob(thumbC, 'image/jpeg', 0.85),
      updated: Date.now(),
    });
    sfx.win();
    showSaved();
  } finally {
    btn.disabled = false;
  }
}

function showSaved() {
  const t = $('#cr-toast');
  t.hidden = false;
  clearTimeout(showSaved.timer);
  showSaved.timer = setTimeout(() => { t.hidden = true; }, 3500);
}

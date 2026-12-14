// Mi Vida: peinados. Los chicos y las chicas tienen peinados distintos.
// Coordenadas en "unidades" del personaje: la cabeza está centrada en (0, -84) con radio ~12.

export const HAIR = {
  // ---- chicos ----
  corto: { g: 'chico', name: 'Corto', len: 'short', fringe: 'swept' },
  raya: { g: 'chico', name: 'Raya al lado', len: 'short', fringe: 'part' },
  tupe: { g: 'chico', name: 'Tupé', len: 'short', fringe: 'quiff' },
  despeinado: { g: 'chico', name: 'Despeinado', len: 'short', fringe: 'messy' },
  flequillo: { g: 'chico', name: 'Flequillo', len: 'short', fringe: 'bangs' },
  cresta: { g: 'chico', name: 'Cresta', len: 'short', fringe: 'mohawk' },
  rizos: { g: 'chico', name: 'Rizos', len: 'short', fringe: 'curly', vol: 'curly' },
  afro: { g: 'chico', name: 'Afro', len: 'short', fringe: 'curly', vol: 'afro' },
  surfero: { g: 'chico', name: 'Media melena', len: 'mid', fringe: 'swept' },
  rapado: { g: 'chico', name: 'Rapado', len: 'short', fringe: 'buzz' },
  // ---- chicas ----
  largo: { g: 'chica', name: 'Largo liso', len: 'long', fringe: 'middle' },
  ondas: { g: 'chica', name: 'Ondas', len: 'long', wave: 'wave', fringe: 'middle' },
  rizada: { g: 'chica', name: 'Rizos largos', len: 'long', wave: 'curl', fringe: 'middle' },
  princesa: { g: 'chica', name: 'Princesa', len: 'long', wave: 'wave', fringe: 'bangs', crown: true },
  melena: { g: 'chica', name: 'Melena', len: 'bob', fringe: 'bangs' },
  coleta: { g: 'chica', name: 'Coleta', len: 'up', tail: 'high', fringe: 'up' },
  lateral: { g: 'chica', name: 'Coleta de lado', len: 'up', tail: 'side', fringe: 'middle' },
  coletas: { g: 'chica', name: 'Dos coletas', len: 'up', tail: 'two', fringe: 'bangs' },
  trenza: { g: 'chica', name: 'Trenza', len: 'up', tail: 'braid', fringe: 'up' },
  trenzas: { g: 'chica', name: 'Dos trenzas', len: 'up', tail: 'twobraids', fringe: 'middle' },
  mono: { g: 'chica', name: 'Moño', len: 'up', tail: 'bun', fringe: 'up' },
};
export const HAIR_BOY = Object.entries(HAIR).filter(([, h]) => h.g === 'chico').map(([id, h]) => [id, h.name]);
export const HAIR_GIRL = Object.entries(HAIR).filter(([, h]) => h.g === 'chica').map(([id, h]) => [id, h.name]);

// peinados de versiones anteriores
export function hairId(av) {
  if (HAIR[av.hair]) return av.hair;
  if (av.hair === 'rizado') return av.gender === 'chica' ? 'rizada' : 'rizos';
  return av.gender === 'chica' ? 'largo' : 'corto';
}

// ---------- utilidades ----------
function fs(g, fill, line, lw = 0.7) {
  g.fillStyle = fill;
  g.fill();
  if (line) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); }
}
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}
// degradado: más claro arriba (brillo del pelo)
function grad(g, P, y0, y1, dark) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, dark ? P.hair : P.hairH);
  gr.addColorStop(0.45, dark ? P.hairS : P.hair);
  gr.addColorStop(1, dark ? P.hairL : P.hairS);
  return gr;
}
function strands(g, P, lines, w = 0.55) {
  g.strokeStyle = P.hairS;
  g.lineWidth = w;
  g.lineCap = 'round';
  for (const l of lines) {
    g.beginPath();
    g.moveTo(l[0], l[1]);
    if (l.length === 6) g.quadraticCurveTo(l[2], l[3], l[4], l[5]);
    else g.lineTo(l[2], l[3]);
    g.stroke();
  }
}
function shine(g, P, x0, y0, x1, y1, cx, cy) {
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x1, y1);
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 1.3;
  g.lineCap = 'round';
  g.stroke();
}
function tie(g, P, x, y, r = 1.7) {
  ell(g, x, y, r, r * 0.8);
  fs(g, P.accColor, 'rgba(0,0,0,0.35)', 0.5);
}

// mechones sueltos redondeados (despeinado)
function tufts(g, P, list) {
  for (const [x, y, a] of list) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(-2, 1.6); g.quadraticCurveTo(-1.8, -2.6, 0.6, -2.8); g.quadraticCurveTo(0.2, -0.6, 2, 1.6); g.closePath();
    fs(g, P.hair, P.hairL, 0.5);
    g.restore();
  }
}

function braid(g, P, x0, y0, x1, y1, n = 7, w = 2.6) {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    ell(g, x + (i % 2 ? 0.7 : -0.7), y, w - t * 0.6, 2.4, (i % 2 ? 0.5 : -0.5));
    fs(g, P.hair, P.hairL, 0.6);
    g.beginPath(); g.moveTo(x - 1.2, y - 0.6); g.lineTo(x + 0.8, y + 0.8); g.strokeStyle = P.hairH; g.lineWidth = 0.5; g.stroke();
  }
  tie(g, P, x1, y1 + 2.4, 1.5);
  // puntas
  g.beginPath(); g.moveTo(x1 - 1.4, y1 + 3.4); g.lineTo(x1, y1 + 6.4); g.lineTo(x1 + 1.4, y1 + 3.4); g.closePath(); fs(g, P.hair, P.hairL, 0.5);
}

// melena larga (contorno) — y1 = punta, wave: liso / ondas / rizos
function longShape(g, P, x0, y1, wave, fill, side) {
  g.beginPath();
  if (side) {
    g.moveTo(-3, -96);
    g.bezierCurveTo(-14, -92, -14.5, -70, -11.5, y1);
    g.quadraticCurveTo(-6, y1 + 2, -3.5, y1 - 2);
    g.bezierCurveTo(-5, -66, -3, -78, 2, -86);
    g.closePath();
  } else {
    g.moveTo(-x0, -86);
    if (wave === 'wave') {
      g.bezierCurveTo(-x0 - 3.4, -74, -x0 + 0.2, -66, -x0 - 3.4, -58);
      g.quadraticCurveTo(-x0 - 4.4, y1 - 2, -x0 - 0.4, y1);
      g.quadraticCurveTo(0, y1 + 4, x0 + 0.4, y1);
      g.quadraticCurveTo(x0 + 4.4, y1 - 2, x0 + 3.4, -58);
      g.bezierCurveTo(x0 - 0.2, -66, x0 + 3.4, -74, x0, -86);
    } else {
      g.bezierCurveTo(-x0 - 2.4, -74, -x0 - 2, -62, -x0 - 1.8, y1);
      g.quadraticCurveTo(0, y1 + 5, x0 + 1.8, y1);
      g.bezierCurveTo(x0 + 2, -62, x0 + 2.4, -74, x0, -86);
    }
    g.closePath();
  }
  fs(g, fill, P.hairL, 0.7);
  if (wave === 'curl') {
    // rizos por el borde
    const pts = side ? [[-12, -80], [-13, -72], [-12.5, -64], [-11.5, -56], [-8, -53], [-4.5, -56]] : [[-14, -80], [-15, -72], [-15, -64], [-14.5, -56], [-10, -51], [-4, -50], [2, -50], [8, -51], [13.5, -56], [15, -64], [15, -72], [14, -80]];
    for (const [x, y] of pts) { ell(g, x, y, 3, 3); fs(g, fill, P.hairL, 0.6); }
  }
}

// ---------- vista de frente ----------
// Lo que va detrás del cuerpo (se pinta antes que el cuerpo).
export function frontBack(g, P, av) {
  const h = HAIR[hairId(av)];
  if (h.len === 'long') {
    longShape(g, P, 12.6, h.crown ? -50 : -52, h.wave, grad(g, P, -96, -50, true));
    strands(g, P, [[-9, -78, -10.5, -66, -9.5, -55], [9, -78, 10.5, -66, 9.5, -55]]);
  } else if (h.len === 'bob') {
    g.beginPath();
    g.moveTo(-12.6, -87); g.quadraticCurveTo(-14.8, -78, -14, -72.5); g.quadraticCurveTo(0, -69.5, 14, -72.5); g.quadraticCurveTo(14.8, -78, 12.6, -87); g.closePath();
    fs(g, grad(g, P, -96, -70, true), P.hairL);
  } else if (h.len === 'mid') {
    g.beginPath();
    g.moveTo(-12.6, -87); g.quadraticCurveTo(-14, -80, -13, -75); g.quadraticCurveTo(0, -71.5, 13, -75); g.quadraticCurveTo(14, -80, 12.6, -87); g.closePath();
    fs(g, grad(g, P, -96, -72, true), P.hairL);
  }
  if (h.vol === 'afro') {
    for (let i = 0; i < 14; i++) { const a = Math.PI * 0.8 + (i / 13) * Math.PI * 1.4; ell(g, Math.cos(a) * 13.5, -88 + Math.sin(a) * 12.5, 5, 5); fs(g, P.hairS, P.hairL, 0.6); }
    ell(g, 0, -88, 14.5, 13.5); fs(g, P.hairS, null);
  } else if (h.vol === 'curly') {
    for (let i = 0; i < 9; i++) { const a = Math.PI * 1.0 + (i / 8) * Math.PI; ell(g, Math.cos(a) * 11.6, -87 + Math.sin(a) * 11.4, 3.6, 3.6); fs(g, P.hairS, P.hairL, 0.6); }
  }
  if (h.tail === 'high') {
    g.beginPath();
    g.moveTo(7, -96); g.bezierCurveTo(18, -97, 20.5, -84, 18, -72); g.quadraticCurveTo(16.5, -64, 13.5, -61); g.quadraticCurveTo(16, -72, 12.5, -85); g.closePath();
    fs(g, grad(g, P, -97, -60, true), P.hairL);
    strands(g, P, [[13, -92, 17.5, -82, 15.5, -68]]);
  } else if (h.tail === 'two') {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 10, -90); g.bezierCurveTo(s * 20, -89, s * 21, -78, s * 18.8, -69); g.quadraticCurveTo(s * 17.2, -63.5, s * 14.4, -62.5); g.quadraticCurveTo(s * 16.6, -74, s * 11.5, -83); g.closePath();
      fs(g, grad(g, P, -92, -62, true), P.hairL);
      strands(g, P, [[s * 13, -86, s * 18, -78, s * 16.5, -67]]);
    }
  } else if (h.tail === 'bun') {
    ell(g, 0, -100.5, 6, 5.2); fs(g, grad(g, P, -106, -96), P.hairL);
    g.beginPath(); g.arc(0, -100.5, 3.4, Math.PI * 1.1, Math.PI * 1.8); g.strokeStyle = P.hairS; g.lineWidth = 0.7; g.stroke();
  }
}

// Casquete y mechones de delante (después de la cara)
export function frontCap(g, P, av) {
  const h = HAIR[hairId(av)];
  const fill = grad(g, P, -100, -80);
  g.beginPath();
  if (h.fringe === 'buzz' || h.fringe === 'mohawk') {
    g.moveTo(-11.6, -84);
    g.bezierCurveTo(-12, -95, -5, -97, 0, -97);
    g.bezierCurveTo(5, -97, 12, -95, 11.6, -84);
    g.quadraticCurveTo(8, -91.6, 0, -92.2);
    g.quadraticCurveTo(-8, -91.6, -11.6, -84);
    g.globalAlpha = 0.7;
    fs(g, P.hair, null);
    g.globalAlpha = 1;
    if (h.fringe === 'mohawk') {
      g.beginPath();
      g.moveTo(-3.4, -92.5);
      g.bezierCurveTo(-4, -101, -2, -104.5, 0, -104.5);
      g.bezierCurveTo(2, -104.5, 4, -101, 3.4, -92.5);
      g.quadraticCurveTo(0, -91, -3.4, -92.5);
      fs(g, fill, P.hairL);
      strands(g, P, [[-1, -93, -1.2, -102], [1.2, -93, 1.2, -102]]);
    }
    return;
  }
  g.moveTo(-12.4, -78);
  g.bezierCurveTo(-14, -94, -7, -99.5, 0, -99.5);
  g.bezierCurveTo(7, -99.5, 14, -94, 12.4, -78);
  switch (h.fringe) {
    case 'bangs':
      g.lineTo(11.3, -84);
      g.quadraticCurveTo(10, -88.5, 7, -88.8);
      for (let i = 0; i < 4; i++) { const x0 = 7 - i * 3.5; g.quadraticCurveTo(x0 - 1.75, -87, x0 - 3.5, -88.8); }
      g.quadraticCurveTo(-10, -88.5, -11.3, -84);
      break;
    case 'swept':
      g.lineTo(11.5, -85);
      g.quadraticCurveTo(10, -90.5, 5, -91);
      g.quadraticCurveTo(-1, -91.5, -4, -88.5);
      g.quadraticCurveTo(-8, -86.5, -11.5, -84);
      break;
    case 'part':
      g.lineTo(11.6, -84);
      g.quadraticCurveTo(9.5, -90, 3, -91.5);
      g.quadraticCurveTo(-2.5, -92.6, -4.4, -95.6);
      g.quadraticCurveTo(-7.5, -92, -11.6, -85);
      break;
    case 'quiff':
      g.lineTo(11.6, -85);
      g.quadraticCurveTo(10, -91, 6, -92);
      g.quadraticCurveTo(0, -92.5, -5, -91.5);
      g.quadraticCurveTo(-9.5, -89.5, -11.6, -84);
      break;
    case 'messy':
      g.lineTo(11.6, -84);
      g.quadraticCurveTo(10.6, -88.6, 8.4, -87.4); g.quadraticCurveTo(7, -91, 4.6, -88.4);
      g.quadraticCurveTo(2.6, -91.6, 0, -88.8); g.quadraticCurveTo(-2.6, -91.6, -4.6, -88.4);
      g.quadraticCurveTo(-7, -91, -8.4, -87.4); g.quadraticCurveTo(-10.6, -88.6, -11.6, -84);
      break;
    case 'curly':
      g.lineTo(11.5, -84);
      g.quadraticCurveTo(10.5, -89, 7, -89);
      g.quadraticCurveTo(5.5, -91.5, 3, -89.6);
      g.quadraticCurveTo(0, -92, -3, -89.6);
      g.quadraticCurveTo(-5.5, -91.5, -7, -89);
      g.quadraticCurveTo(-10.5, -89, -11.5, -84);
      break;
    case 'middle':
      g.lineTo(11.6, -80);
      g.quadraticCurveTo(10, -88, 4.5, -90.5);
      g.quadraticCurveTo(1.5, -92, 0, -94);
      g.quadraticCurveTo(-1.5, -92, -4.5, -90.5);
      g.quadraticCurveTo(-10, -88, -11.6, -80);
      break;
    default: // up: recogido, frente despejada
      g.lineTo(11.8, -83);
      g.quadraticCurveTo(9, -91, 0, -92.2);
      g.quadraticCurveTo(-9, -91, -11.8, -83);
  }
  g.closePath();
  fs(g, fill, P.hairL);
  // mechones dibujados
  if (h.fringe === 'up') strands(g, P, [[-8, -91, -4, -95, 0, -96.5], [8, -91, 4, -95, 0, -96.5], [-3.5, -92, 0, -96.5]]);
  else if (h.fringe === 'middle') strands(g, P, [[-2, -93, -6, -92, -9, -86], [2, -93, 6, -92, 9, -86]]);
  else if (h.fringe === 'part') strands(g, P, [[-3.6, -95, 2, -94, 9, -88], [-4.6, -94, -8, -92, -10.5, -86]]);
  else if (h.fringe !== 'curly') strands(g, P, [[-6, -95, -6.5, -91], [0, -96.5, 0.5, -92], [6, -95, 6.5, -91]]);
  if (h.vol === 'curly' || h.vol === 'afro') {
    for (const [x, y] of [[-8, -95], [-3, -98], [3, -98], [8, -95]]) { ell(g, x, y, 3, 2.6); fs(g, P.hair, P.hairL, 0.5); }
  }
  if (h.fringe === 'quiff') {
    g.beginPath();
    g.moveTo(-6, -94); g.bezierCurveTo(-5, -104, 7, -106, 9, -98); g.quadraticCurveTo(6, -100, 3, -97); g.quadraticCurveTo(-1, -95, -6, -94);
    fs(g, grad(g, P, -106, -94), P.hairL);
    strands(g, P, [[-3, -96, 2, -103, 7, -100]]);
  }
  if (h.fringe === 'messy') tufts(g, P, [[-4.5, -98.6, -0.7], [0.5, -99.8, 0.1], [5.5, -98.6, 0.8]]);
  if (h.fringe !== 'curly') shine(g, P, -6, -96.2, 4, -96.6, -1, -98);
  if (h.crown) {
    // trenza de corona (princesa)
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 1.1 + (i / 8) * Math.PI * 0.8;
      ell(g, Math.cos(a) * 10.2, -85 + Math.sin(a) * 10.4, 1.6, 1.2, a + Math.PI / 2);
      fs(g, P.hairS, P.hairL, 0.4);
    }
    ell(g, 7.6, -93.6, 1.3, 1.3); fs(g, '#ffffff', '#f8bbd0', 0.4);
    ell(g, -7.6, -93.6, 1.3, 1.3); fs(g, '#ffffff', '#f8bbd0', 0.4);
  }
  frontLocks(g, P, h);
}

function frontLocks(g, P, h) {
  if (h.len === 'long' || h.len === 'bob' || h.len === 'mid' || h.tail === 'twobraids' || h.tail === 'side') {
    const end = h.len === 'bob' ? -73.5 : h.len === 'mid' ? -75.5 : -57;
    const sides = h.tail === 'side' ? [1] : [-1, 1];
    if (h.len === 'long' || h.len === 'bob' || h.len === 'mid') {
      for (const s of sides) {
        g.beginPath();
        g.moveTo(s * 12.6, -84);
        if (h.wave === 'wave') {
          g.bezierCurveTo(s * 15.5, -76, s * 11.5, -70, s * 14.6, end + 4);
          g.quadraticCurveTo(s * 13.5, end, s * 10.5, end + 1);
          g.bezierCurveTo(s * 11.6, end + 6, s * 8.6, -70, s * 9.6, -79);
        } else {
          g.bezierCurveTo(s * 14.6, -78, s * 14.2, end + 8, s * 13.4, end + 1);
          g.quadraticCurveTo(s * 12, end - 0.5, s * 10.4, end + 1.5);
          g.bezierCurveTo(s * 10.6, end + 8, s * 9.4, -74, s * 9.8, -80);
        }
        g.closePath();
        fs(g, grad(g, P, -88, end), P.hairL);
        if (h.wave === 'curl') for (let i = 0; i < 4; i++) { ell(g, s * (12 + (i % 2)), -78 + i * 5.5, 2.4, 2.4); fs(g, P.hair, P.hairL, 0.5); }
        strands(g, P, [[s * 11.6, -82, s * 12.8, -72, s * 12, end + 3]]);
      }
    }
  }
  if (h.tail === 'braid') braid(g, P, -9.5, -80, -10.5, -56);
  if (h.tail === 'twobraids') { braid(g, P, -9.8, -80, -11, -58, 6, 2.3); braid(g, P, 9.8, -80, 11, -58, 6, 2.3); }
  if (h.tail === 'side') {
    tie(g, P, -10.4, -86);
    g.beginPath();
    g.moveTo(-12, -85); g.bezierCurveTo(-16, -80, -15.5, -66, -13.5, -56); g.quadraticCurveTo(-11.8, -52, -10.4, -56);
    g.bezierCurveTo(-11, -66, -10.5, -78, -9, -85); g.closePath();
    fs(g, grad(g, P, -88, -54), P.hairL);
    strands(g, P, [[-11.6, -82, -13.5, -70, -12.4, -58]]);
  }
  if (h.tail === 'two') for (const s of [-1, 1]) tie(g, P, s * 10.8, -88.6);
  if (h.tail === 'high') tie(g, P, 10.6, -92.4);
}

// ---------- vista de espaldas ----------
export function backHead(g, P, av) {
  const h = HAIR[hairId(av)];
  if (h.fringe === 'buzz' || h.fringe === 'mohawk') {
    g.globalAlpha = 0.7; ell(g, 0, -86, 11.4, 11); fs(g, P.hair, null); g.globalAlpha = 1;
    if (h.fringe === 'mohawk') { g.beginPath(); g.moveTo(-3, -78); g.quadraticCurveTo(-4.5, -102, 0, -104); g.quadraticCurveTo(4.5, -102, 3, -78); g.closePath(); fs(g, grad(g, P, -104, -78), P.hairL); }
    return;
  }
  if (h.vol === 'afro') {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ell(g, Math.cos(a) * 12.5, -88 + Math.sin(a) * 12, 5, 5); fs(g, P.hair, P.hairL, 0.6); }
    ell(g, 0, -88, 13.5, 13); fs(g, P.hair, null);
    return;
  }
  if (h.vol === 'curly') {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ell(g, Math.cos(a) * 10, -86 + Math.sin(a) * 10, 4.2, 4.2); fs(g, P.hair, P.hairL, 0.6); }
    ell(g, 0, -86, 10, 10); fs(g, P.hair, null);
    return;
  }
  g.beginPath();
  g.moveTo(-12.4, -80);
  g.bezierCurveTo(-14, -95, -7, -99.5, 0, -99.5);
  g.bezierCurveTo(7, -99.5, 14, -95, 12.4, -80);
  g.quadraticCurveTo(0, -73, -12.4, -80);
  g.closePath();
  fs(g, grad(g, P, -100, -74), P.hairL);
  strands(g, P, [[0, -99, 0, -80], [-5, -97, -7, -88, -7, -79], [5, -97, 7, -88, 7, -79]]);
  if (h.fringe === 'quiff') { g.beginPath(); g.moveTo(-6, -97); g.quadraticCurveTo(0, -105, 7, -99); g.quadraticCurveTo(0, -100, -6, -97); fs(g, P.hair, P.hairL); }
  if (h.fringe === 'messy') tufts(g, P, [[-5, -98, -0.6], [0, -99.2, 0], [5, -98, 0.6]]);
}

// Pelo por la espalda (de espaldas, se pinta encima del cuerpo)
export function backOver(g, P, av) {
  const h = HAIR[hairId(av)];
  if (h.len === 'long') {
    longShape(g, P, 12.6, -52, h.wave, grad(g, P, -96, -50));
    strands(g, P, [[-6, -80, -4.5, -64, -6, -53], [0, -80, 1.5, -64, 0, -51], [6, -80, 7.5, -64, 6, -53]]);
  } else if (h.len === 'bob' || h.len === 'mid') {
    const y1 = h.len === 'bob' ? -72.5 : -75;
    g.beginPath();
    g.moveTo(-12.6, -86); g.quadraticCurveTo(-14.4, -78, -13.6, y1); g.quadraticCurveTo(0, y1 + 3, 13.6, y1); g.quadraticCurveTo(14.4, -78, 12.6, -86); g.closePath();
    fs(g, grad(g, P, -96, y1), P.hairL);
  }
  if (h.tail === 'high') {
    g.beginPath(); g.moveTo(-3, -93); g.bezierCurveTo(-5.5, -82, -4.5, -70, 0, -61); g.bezierCurveTo(4.5, -70, 5.5, -82, 3, -93); g.closePath();
    fs(g, grad(g, P, -93, -61), P.hairL); tie(g, P, 0, -92);
  } else if (h.tail === 'two') {
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 10, -90); g.bezierCurveTo(s * 20, -89, s * 21, -78, s * 18.8, -69); g.quadraticCurveTo(s * 17.2, -63.5, s * 14.4, -62.5); g.quadraticCurveTo(s * 16.6, -74, s * 11.5, -83); g.closePath();
      fs(g, grad(g, P, -92, -62), P.hairL); tie(g, P, s * 10.8, -88.6);
    }
  } else if (h.tail === 'braid') braid(g, P, 0, -80, 0, -54);
  else if (h.tail === 'twobraids') { braid(g, P, -6, -80, -7, -58, 6, 2.3); braid(g, P, 6, -80, 7, -58, 6, 2.3); }
  else if (h.tail === 'side') {
    g.beginPath(); g.moveTo(9, -86); g.bezierCurveTo(16, -80, 15.5, -66, 13.5, -56); g.quadraticCurveTo(11.8, -52, 10.4, -56); g.bezierCurveTo(11, -66, 10.5, -78, 7, -84); g.closePath();
    fs(g, grad(g, P, -88, -54), P.hairL); tie(g, P, 10, -86);
  } else if (h.tail === 'bun') { ell(g, 0, -98.5, 6, 5.2); fs(g, grad(g, P, -104, -94), P.hairL); }
}

// ---------- de lado (mirando a la derecha) ----------
export function sideBehind(g, P, av) {
  const h = HAIR[hairId(av)];
  if (h.len === 'long') longShape(g, P, 0, -52, h.wave, grad(g, P, -96, -52, true), true);
  else if (h.len === 'bob' || h.len === 'mid') {
    const y1 = h.len === 'bob' ? -73 : -75.5;
    g.beginPath(); g.moveTo(-3, -96); g.bezierCurveTo(-14, -92, -14.4, -80, -11.5, y1); g.quadraticCurveTo(-5, y1 - 1, -2, y1 - 3); g.closePath();
    fs(g, grad(g, P, -96, y1, true), P.hairL);
  }
  if (h.vol === 'afro') { for (let i = 0; i < 10; i++) { const a = Math.PI * 0.5 + (i / 9) * Math.PI * 1.5; ell(g, -1 + Math.cos(a) * 12.5, -88 + Math.sin(a) * 12, 5, 5); fs(g, P.hairS, P.hairL, 0.6); } ell(g, -1, -88, 13, 12.5); fs(g, P.hairS, null); }
  else if (h.vol === 'curly') { for (let i = 0; i < 8; i++) { const a = Math.PI * 0.6 + (i / 7) * Math.PI * 1.2; ell(g, -1 + Math.cos(a) * 11, -86 + Math.sin(a) * 11, 4, 4); fs(g, P.hairS, P.hairL, 0.6); } }
  if (h.tail === 'high' || h.tail === 'two' || h.tail === 'side') {
    g.beginPath(); g.moveTo(-8, -94); g.bezierCurveTo(-19.5, -93, -19.5, -78, -15.5, -64); g.quadraticCurveTo(-13.5, -72, -10, -85); g.closePath();
    fs(g, grad(g, P, -95, -64, true), P.hairL);
    tie(g, P, -9.4, -91);
  } else if (h.tail === 'braid' || h.tail === 'twobraids') braid(g, P, -9, -84, -10, -58, 6, 2.4);
  else if (h.tail === 'bun') { ell(g, -5.5, -98.5, 5.6, 5); fs(g, grad(g, P, -104, -94), P.hairL); }
}

export function sideCap(g, P, av) {
  const h = HAIR[hairId(av)];
  g.beginPath();
  if (h.fringe === 'buzz' || h.fringe === 'mohawk') {
    g.globalAlpha = 0.7;
    g.moveTo(-9.6, -84); g.bezierCurveTo(-10, -95, -3, -97, 2, -97); g.bezierCurveTo(7, -97, 9.6, -94, 9.4, -91); g.quadraticCurveTo(0, -92, -9.6, -84);
    fs(g, P.hair, null);
    g.globalAlpha = 1;
    if (h.fringe === 'mohawk') { g.beginPath(); g.moveTo(-9, -88); g.bezierCurveTo(-8, -102, 4, -106, 8, -96); g.quadraticCurveTo(0, -97, -9, -88); fs(g, grad(g, P, -105, -88), P.hairL); }
    return;
  }
  const front = { bangs: -88.5, swept: -90.5, part: -90.5, quiff: -91, messy: -89, curly: -90, middle: -90, up: -92 }[h.fringe] ?? -90;
  g.moveTo(-10.6, -78);
  g.bezierCurveTo(-11.6, -95, -4, -99.6, 2, -99.6);
  g.bezierCurveTo(8, -99.6, 11.4, -95, 10.8, front);
  g.quadraticCurveTo(6, front - 1.2, 2.5, front + 0.8);
  g.quadraticCurveTo(0, -86, -3.6, -84);
  g.quadraticCurveTo(-6, -80, -6.5, -76);
  g.closePath();
  fs(g, grad(g, P, -100, -78), P.hairL);
  strands(g, P, [[-6, -96, -8, -88, -7.5, -80], [0, -98, -2, -92, -3, -86]]);
  if (h.fringe === 'quiff') { g.beginPath(); g.moveTo(-2, -97); g.bezierCurveTo(2, -106, 12, -104, 12, -96); g.quadraticCurveTo(8, -98, 5, -96); g.closePath(); fs(g, grad(g, P, -105, -95), P.hairL); }
  if (h.fringe === 'messy') tufts(g, P, [[-5, -98.2, -0.7], [0, -99.2, -0.1], [5, -98.6, 0.5]]);
  if (h.vol === 'curly' || h.vol === 'afro') for (const [x, y] of [[-6, -97], [-1, -99], [4, -98]]) { ell(g, x, y, 3, 2.6); fs(g, P.hair, P.hairL, 0.5); }
  if (h.crown) for (let i = 0; i <= 5; i++) { ell(g, -7 + i * 3, -96.5 + Math.abs(i - 2.5) * 0.6, 1.5, 1.1); fs(g, P.hairS, P.hairL, 0.4); }
  if (h.fringe !== 'curly') shine(g, P, -4, -97, 5, -97.2, 1, -98.6);
}

// Mi Vida: peinados. Los chicos y las chicas tienen peinados distintos.
// Se dibujan con mechones (formas que terminan en punta), con degradado, brillo y algunas hebras sueltas.
// Coordenadas en "unidades" del personaje: la cabeza va de -100 (arriba) a -79.5 (barbilla), centro (0, -89.6).

export const HAIR = {
  // ---- chicos ----
  corto: { g: 'chico', name: 'Corto' },
  raya: { g: 'chico', name: 'Raya al lado' },
  tupe: { g: 'chico', name: 'Tupé' },
  despeinado: { g: 'chico', name: 'Despeinado' },
  flequillo: { g: 'chico', name: 'Flequillo' },
  cresta: { g: 'chico', name: 'Cresta' },
  rizos: { g: 'chico', name: 'Rizos' },
  afro: { g: 'chico', name: 'Afro' },
  surfero: { g: 'chico', name: 'Media melena', len: -81 },
  rapado: { g: 'chico', name: 'Rapado' },
  // ---- chicas ----
  largo: { g: 'chica', name: 'Largo liso', len: -55, long: true },
  ondas: { g: 'chica', name: 'Ondas', len: -56, long: true, wave: true },
  rizada: { g: 'chica', name: 'Rizos largos', len: -60, long: true, curly: true },
  princesa: { g: 'chica', name: 'Princesa', len: -52, long: true, wave: true },
  media: { g: 'chica', name: 'Por los hombros', len: -72, long: true },
  semirecogido: { g: 'chica', name: 'Semirrecogido', len: -57, long: true },
  melena: { g: 'chica', name: 'Melena con flequillo', len: -81 },
  coleta: { g: 'chica', name: 'Coleta' },
  lateral: { g: 'chica', name: 'Coleta de lado' },
  coletas: { g: 'chica', name: 'Dos coletas' },
  trenza: { g: 'chica', name: 'Trenza' },
  trenzas: { g: 'chica', name: 'Dos trenzas' },
  mono: { g: 'chica', name: 'Moño' },
};
export const HAIR_BOY = Object.entries(HAIR).filter(([, h]) => h.g === 'chico').map(([id, h]) => [id, h.name]);
export const HAIR_GIRL = Object.entries(HAIR).filter(([, h]) => h.g === 'chica').map(([id, h]) => [id, h.name]);

// peinados de versiones anteriores
export function hairId(av) {
  if (HAIR[av.hair]) return av.hair;
  if (av.hair === 'rizado') return av.gender === 'chica' ? 'rizada' : 'rizos';
  return av.gender === 'chica' ? 'largo' : 'corto';
}

// ---------------------------------------------------------------- utilidades
// Para que el pelo parezca de verdad: cada masa de pelo lleva un brillo alrededor de la coronilla
// y, si el personaje se ve grande, muchas hebras finas claras y oscuras. El borde es suave (no una raya negra).
let CUR = null;
let DETAIL = true;
export function setHairLook(P, detail) { CUR = P; DETAIL = detail; }
// pelitos sueltos por encima de la cabeza (solo de cerca)
export function flyaways(g, P, av) {
  const id = hairId(av);
  if (!DETAIL || id === 'rapado' || id === 'afro') return;
  g.lineCap = 'round';
  g.strokeStyle = P.hairH;
  g.lineWidth = 0.06;
  g.globalAlpha = 0.55;
  const list = [[-6.8, -98.6, -8.4, -101.8, -9.6, -100.6], [-3.2, -100.9, -4.6, -103.4, -6.6, -103], [1.2, -101.2, 0.6, -103.6, -1.4, -104], [4.4, -100.6, 6.2, -103, 7.8, -102.2], [7.4, -97.8, 9.6, -99.6, 10.4, -98], [-1.6, -101.1, -1.2, -102.8, 0.6, -103.2]];
  for (const [x0, y0, cx, cy, x1, y1] of list) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
  g.globalAlpha = 1;
}
function hairTex(g, N = 60) {
  const P = CUR;
  g.save();
  g.clip();
  // brillo en anillo (como la luz en el pelo de verdad)
  const rg = g.createRadialGradient(-1.2, -101.5, 3.2, -1.2, -101.5, 9.5);
  rg.addColorStop(0, 'rgba(255,255,255,0)');
  rg.addColorStop(0.5, 'rgba(255,250,240,0.2)');
  rg.addColorStop(0.62, 'rgba(255,250,240,0.26)');
  rg.addColorStop(0.8, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(-14, -114, 28, 26);
  if (DETAIL && N) {
    g.lineCap = 'round';
    for (let i = 0; i <= N; i++) {
      const k = (i / N) * 2 - 1;
      const j = Math.sin(i * 12.9898) * 0.5; // un poco desordenado
      const a = Math.abs(k);
      const clump = i % 7 === 3; // separación entre mechones: más oscura y ancha
      g.strokeStyle = clump ? P.hairL : i % 3 === 0 ? P.hairH : i % 3 === 1 ? P.hairL : P.hairS;
      g.globalAlpha = clump ? 0.2 : i % 3 === 1 ? 0.28 : 0.36;
      g.lineWidth = clump ? 0.55 : 0.08 + (i % 4) * 0.035;
      g.beginPath();
      g.moveTo(k * 1.4 + j * 0.3, -101.8);
      g.bezierCurveTo(k * 7.5 + j, -101.5 + a * 1.5, k * 9.8 + j * 0.4, -97 + a, k * (9.9 + a * 0.6) + j * 0.5, -91);
      g.bezierCurveTo(k * (10.4 + a * 0.8) + j, -80, k * (9.6 + a * 1.6) - j, -66, k * (10 + a * 1.4) + j * 2, -44);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.restore();
}
function fs(g, fill, line, lw = 0.45) {
  g.fillStyle = fill;
  g.fill();
  const tex = CUR && line === CUR.hairL;
  if (tex) { line = CUR.hairEdge; lw *= 0.4; }
  if (line) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); }
  if (tex) hairTex(g);
}
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}
function grad(g, P, y0, y1, dark) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, dark ? P.hair : P.hairH);
  gr.addColorStop(0.35, dark ? P.hairS : P.hair);
  gr.addColorStop(1, dark ? P.hairL : P.hairS);
  return gr;
}
// Mechón: de la raíz a la punta (curva con dos puntos de control), ancho w en la raíz y punta afilada.
function lock(g, P, r, c1, c2, t, w, col, line = true) {
  let dx = c1[0] - r[0]; let dy = c1[1] - r[1];
  let L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L; const ny = dx / L;
  dx = c2[0] - c1[0]; dy = c2[1] - c1[1];
  L = Math.hypot(dx, dy) || 1;
  const mx = -dy / L; const my = dx / L;
  g.beginPath();
  g.moveTo(r[0] + nx * w, r[1] + ny * w);
  g.bezierCurveTo(c1[0] + nx * w * 0.85, c1[1] + ny * w * 0.85, c2[0] + mx * w * 0.45, c2[1] + my * w * 0.45, t[0], t[1]);
  g.bezierCurveTo(c2[0] - mx * w * 0.45, c2[1] - my * w * 0.45, c1[0] - nx * w * 0.85, c1[1] - ny * w * 0.85, r[0] - nx * w, r[1] - ny * w);
  // raíz redondeada
  const bx = -(c1[0] - r[0]); const by = -(c1[1] - r[1]); const bl = Math.hypot(bx, by) || 1;
  g.quadraticCurveTo(r[0] + (bx / bl) * w * 0.6, r[1] + (by / bl) * w * 0.6, r[0] + nx * w, r[1] + ny * w);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  if (line) { g.strokeStyle = P.hairEdge || P.hairL; g.lineWidth = 0.2; g.stroke(); }
  if (CUR) hairTex(g, 22);
}
// hebras finas (textura)
function strands(g, P, list, w = 0.32, col) {
  g.strokeStyle = col || P.hairS;
  g.lineWidth = w * 0.6;
  g.globalAlpha = 0.7;
  g.lineCap = 'round';
  for (const s of list) {
    g.beginPath();
    g.moveTo(s[0], s[1]);
    if (s.length === 8) g.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]);
    else if (s.length === 6) g.quadraticCurveTo(s[2], s[3], s[4], s[5]);
    else g.lineTo(s[2], s[3]);
    g.stroke();
  }
  g.globalAlpha = 1;
}
// brillo del pelo
function shine(g, x0, y0, cx, cy, x1, y1, a = 0.24, w = 1.3) {
  a *= 0.45;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1);
  g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.stroke();
  g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25 + 0.1); g.quadraticCurveTo(cx, cy + 0.2, x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6 + 0.1);
  g.strokeStyle = `rgba(255,255,255,${a * 0.8})`; g.lineWidth = w * 0.45; g.stroke();
}
// coletero o lazo pequeño
function tie(g, P, x, y, r = 1.2, rot = 0) {
  ell(g, x, y, r * 1.15, r * 0.8, rot);
  fs(g, P.accColor, 'rgba(0,0,0,0.35)', 0.4);
  ell(g, x - r * 0.3, y - r * 0.25, r * 0.35, r * 0.2, rot); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
}
// rizo (círculo con espiral)
function curl(g, P, x, y, r, col) {
  ell(g, x, y, r, r);
  fs(g, col || P.hair, P.hairL, 0.3);
  g.beginPath(); g.arc(x + r * 0.1, y + r * 0.1, r * 0.55, Math.PI * 0.9, Math.PI * 2.1);
  g.strokeStyle = P.hairS; g.lineWidth = 0.35; g.stroke();
}
// Mechón rizado: una cinta que ondula de (x, y0) a y1 y se estrecha al final.
function ringlet(g, P, x, y0, y1, amp, w, col, ph = 0) {
  const n = 48;
  const L = [];
  const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 + (y1 - y0) * t;
    const cx = x + Math.sin(t * Math.PI * 5 + ph) * amp * (0.4 + t * 0.6);
    // empieza fino (nace bajo el pelo), se ensancha y acaba en punta
    const ww = w * Math.min(1, Math.sqrt(t * 6)) * (1 - t * 0.5);
    // la cinta "gira": se estrecha un poco en cada vuelta
    const tw = ww * (0.78 + 0.22 * Math.abs(Math.cos(t * Math.PI * 5 + ph)));
    L.push([cx - tw, y]);
    R.push([cx + tw, y]);
  }
  const smooth = (arr) => {
    for (let i = 1; i < arr.length - 1; i++) {
      const m = [(arr[i][0] + arr[i + 1][0]) / 2, (arr[i][1] + arr[i + 1][1]) / 2];
      g.quadraticCurveTo(arr[i][0], arr[i][1], m[0], m[1]);
    }
    g.lineTo(arr[arr.length - 1][0], arr[arr.length - 1][1]);
  };
  g.beginPath();
  g.moveTo(L[0][0], L[0][1]);
  smooth(L);
  g.quadraticCurveTo((L[n][0] + R[n][0]) / 2, y1 + w * 0.8, R[n][0], R[n][1]);
  smooth(R.slice().reverse());
  g.closePath();
  g.fillStyle = col;
  g.fill();
  g.strokeStyle = P.hairEdge || P.hairL; g.lineWidth = 0.2; g.stroke();
  if (CUR) hairTex(g, 12);
  g.beginPath();
  // brillo en cada vuelta
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 0.35;
  for (let k = 0; k < 5; k++) {
    const t = (k + 0.25) / 5;
    const y = y0 + (y1 - y0) * t;
    const cx = x + Math.sin(t * Math.PI * 5 + ph) * amp * (0.4 + t * 0.6);
    g.beginPath(); g.moveTo(cx - w * 0.4, y - 0.6); g.quadraticCurveTo(cx, y - 1.1, cx + w * 0.4, y - 0.3); g.stroke();
  }
}

// trenza: segmentos que se cruzan, del punto a al b
function braid(g, P, ax, ay, bx, by, n = 8, w = 1.9) {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    const ww = w * (1 - t * 0.35);
    const off = i % 2 ? 0.45 : -0.45;
    ell(g, x + off, y, ww, ww * 0.95 + 0.4, off > 0 ? 0.6 : -0.6);
    fs(g, i % 2 ? P.hair : P.hairS, P.hairL, 0.3);
    g.beginPath(); g.moveTo(x + off - ww * 0.6, y - ww * 0.4); g.quadraticCurveTo(x + off, y - ww * 0.1, x + off + ww * 0.55, y + ww * 0.5);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.3; g.stroke();
  }
  tie(g, P, bx, by + w * 0.9, 1.05);
  lock(g, P, [bx, by + w * 1.3], [bx + 0.3, by + w * 2], [bx - 0.2, by + w * 2.6], [bx + 0.3, by + w * 3.5], 1.2, P.hair);
}

// Flequillo: una masa de pelo con el borde de abajo ondulado suave y algunas hebras.
function fringe(g, P, y, x0 = -7.8, x1 = 7.8, sweep = 0, messy = 0) {
  const MESS = [0.2, 1.5, 0.4, 2, 0.1, 1.3, 0.7];
  g.beginPath();
  g.moveTo(x0 - 0.7, -94.4);
  g.bezierCurveTo(x0 - 0.9, -99.6, -4.6, -101.2, 0, -101.2);
  g.bezierCurveTo(4.6, -101.2, x1 + 0.9, -99.6, x1 + 0.7, -94.4);
  g.quadraticCurveTo(x1 + 0.5, y + 1.2, x1, y + 0.6);
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const xa = x0 + ((i + 1) * (x1 - x0)) / n;
    const xb = x0 + (i * (x1 - x0)) / n;
    const dip = y + (i % 2 ? 0.55 : 0.15) + Math.abs(i - n / 2) * 0.12 + MESS[i] * messy;
    g.quadraticCurveTo((xa + xb) / 2 + sweep * 0.4, dip + 0.5, xb, y + (i % 2 ? 0.1 : 0.35) - messy * 0.6);
  }
  g.quadraticCurveTo(x0 - 0.5, y + 1.2, x0 - 0.7, -94.4);
  g.closePath();
  fs(g, grad(g, P, -101, y), P.hairL, 0.35);
  const list = [];
  for (let i = 0; i < 6; i++) { const x = x0 + 1.2 + i * ((x1 - x0 - 2.4) / 5); list.push([x * 0.6, -99.4, x * 0.9 + sweep * 0.3, -96, x + sweep * 0.5, y + 0.2]); }
  strands(g, P, list, 0.3);
}

// ---------------------------------------------------------------- casquete de delante
// Parte de arriba de la cabeza. inner: línea del nacimiento del pelo (de derecha a izquierda).
function cap(g, P, opts = {}) {
  const side = opts.side ?? 8.9;
  const low = opts.low ?? -88.6;
  const top = opts.top ?? -101.2;
  const burn = opts.burn ?? 1.6;
  g.beginPath();
  g.moveTo(-side + 0.7, low);
  g.bezierCurveTo(-side - 0.6, -95.4, -5.8, top, 0, top);
  g.bezierCurveTo(5.8, top, side + 0.6, -95.4, side - 0.7, low);
  g.quadraticCurveTo(side - burn * 0.55, low + 0.8, side - burn - 0.2, low - 0.5);
  if (opts.inner) opts.inner(g);
  else {
    g.quadraticCurveTo(7.4, -93.6, 4.2, -95.6);
    g.quadraticCurveTo(0, -96.6, -4.2, -95.6);
    g.quadraticCurveTo(-7.4, -93.6, -side + burn + 0.2, low - 0.5);
  }
  g.quadraticCurveTo(-side + burn * 0.55, low + 0.8, -side + 0.7, low);
  g.closePath();
  fs(g, opts.fill || grad(g, P, top, low), P.hairL, 0.4);
}

function partInner(px) {
  return (g) => {
    g.quadraticCurveTo(7.6, -94.6, px + 1.2, -97.6);
    g.lineTo(px - 1.2, -97.6);
    g.quadraticCurveTo(-7.6, -94.6, -7.4, -88.6);
  };
}

// melena larga por detrás (de frente se ve a los lados de la cara y de los hombros)
function longBack(g, P, len, wave, curly, wide = 0) {
  const w = 10.6 + wide;
  g.beginPath();
  g.moveTo(0, -101);
  g.bezierCurveTo(-7, -101, -9.6, -97, -9.6, -91);
  if (wave) {
    g.bezierCurveTo(-9.8, -84, -12.6, -80, -11.2, -73);
    g.bezierCurveTo(-10, -67, -13.4, -63, -w - 1, len + 1.6);
  } else g.bezierCurveTo(-9.8, -82, -w - 0.6, -76, -w, len + 1.6);
  // puntas de abajo
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x0 = -w + (i * 2 * w) / n;
    const x1 = -w + ((i + 1) * 2 * w) / n;
    const tipY = len + (i % 2 ? 0.6 : 1.4) - Math.abs(i - (n - 1) / 2) * 0.35;
    g.quadraticCurveTo(x0 + (x1 - x0) * 0.2, tipY + 0.3, (x0 + x1) / 2, tipY);
    g.quadraticCurveTo(x0 + (x1 - x0) * 0.8, tipY + 0.3, x1, len + 1.6 + (wave ? (i % 2) * 0.8 : 0));
  }
  if (wave) {
    g.bezierCurveTo(13.4, -63, 10, -67, 11.2, -73);
    g.bezierCurveTo(12.6, -80, 9.8, -84, 9.6, -91);
  } else g.bezierCurveTo(w + 0.6, -76, 9.8, -82, 9.6, -91);
  g.bezierCurveTo(9.6, -97, 7, -101, 0, -101);
  g.closePath();
  fs(g, grad(g, P, -101, len, true), P.hairL, 0.4);
  // borde de pelo de verdad: hebras finas que se salen un poco por los lados y puntas abiertas
  if (DETAIL && !curly) {
    g.lineCap = 'round';
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const j = Math.sin(i * 7.31 + sd) * 0.5 + 0.5;
        const x0 = sd * (9.2 + j * 0.4);
        g.strokeStyle = i % 2 ? P.hairH : P.hairS;
        g.globalAlpha = 0.5;
        g.lineWidth = 0.07 + j * 0.05;
        g.beginPath();
        g.moveTo(x0, -88 + i * 1.5);
        if (wave) g.bezierCurveTo(sd * (11 + j), -78 + i, sd * (10 + j * 1.6), -68 + i, sd * (w + 0.4 + j * 0.8), len + 1 + j * 1.5);
        else g.bezierCurveTo(sd * (10 + j * 0.6), -80 + i, sd * (w + 0.2 + j * 0.6), -70, sd * (w + 0.3 + j * 0.7), len + 1.2 + j * 1.6);
        g.stroke();
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = -w + 0.6 + (i / 15) * (2 * w - 1.2);
      const j = Math.sin(i * 3.7) * 0.5 + 0.5;
      g.strokeStyle = i % 2 ? P.hairS : P.hair;
      g.globalAlpha = 0.6;
      g.lineWidth = 0.08;
      g.beginPath(); g.moveTo(x, len - 1); g.quadraticCurveTo(x + (j - 0.5) * 0.8, len + 1, x + (j - 0.5) * 1.2, len + 1.6 + j * 1.2); g.stroke();
    }
    g.globalAlpha = 1;
  }
  if (curly) {
    for (const s of [-1, 1]) {
      ringlet(g, P, s * (10.2 + wide), -90, len + 3, 1.1, 2.2, P.hairS, s);
      ringlet(g, P, s * (7.4 + wide * 0.5), -86, len + 4, 1, 2.1, P.hair, 1 + s);
    }
    for (let i = 0; i < 3; i++) ringlet(g, P, -3 + i * 3, -82, len + 4.5, 0.9, 1.9, i % 2 ? P.hair : P.hairS, i);
  }
}

// mechones que caen por delante de los hombros
function frontLocks(g, P, len, wave, sides = [-1, 1]) {
  for (const s of sides) {
    if (wave) {
      lock(g, P, [s * 7.4, -92], [s * 10.6, -84], [s * 8.2, -74], [s * 10.4, len + 1], 2.1, P.hair);
      lock(g, P, [s * 7.8, -90], [s * 9.8, -80], [s * 11.6, -72], [s * 9.4, len + 4], 1.6, P.hairS);
      lock(g, P, [s * 10, len + 8], [s * 11.4, len + 5], [s * 10.6, len + 2], [s * 9.2, len + 1.4], 1, P.hair);
    } else {
      lock(g, P, [s * 7.4, -92], [s * 10.2, -84], [s * 9.2, -72], [s * 9.8, len + 1], 2.1, P.hair);
      lock(g, P, [s * 7.8, -90], [s * 10.6, -80], [s * 10.6, -70], [s * 11, len + 3.2], 1.4, P.hairS);
    }
    strands(g, P, [[s * 8.2, -86, s * 9.2, -76, s * 9.3, len + 5]], 0.3);
  }
}

// ---------------------------------------------------------------- vista de frente
// Lo que va detrás del cuerpo (se pinta antes que el cuerpo).
export function frontBack(g, P, av) {
  const id = hairId(av);
  const h = HAIR[id];
  if (h.long) longBack(g, P, h.len, h.wave, h.curly, id === 'rizada' ? 1.6 : 0);
  if (id === 'surfero' || id === 'melena') {
    const y1 = h.len;
    g.beginPath();
    g.moveTo(-9.4, -93);
    g.bezierCurveTo(-10.6, -88, -10.6, -84, -10, y1 + 0.6);
    g.quadraticCurveTo(-8.2, y1 + 0.8, -6, y1 - 1.8);
    g.lineTo(6, y1 - 1.8);
    g.quadraticCurveTo(8.2, y1 + 0.8, 10, y1 + 0.6);
    g.bezierCurveTo(10.6, -84, 10.6, -88, 9.4, -93);
    g.closePath();
    fs(g, grad(g, P, -100, y1, true), P.hairL, 0.4);
  }
  if (id === 'afro') {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      ell(g, Math.cos(a) * 11.6, -94 + Math.sin(a) * 10.4, 2.6, 2.6);
      fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.3);
    }
    ell(g, 0, -94, 11.8, 10.6);
    fs(g, grad(g, P, -105, -84, true), null);
  }
  if (id === 'coleta') {
    // la coleta alta asoma por detrás de la cabeza y cae hacia la espalda
    lock(g, P, [4, -100.4], [13, -103], [14.5, -86], [10.4, -66], 3.6, P.hair);
    lock(g, P, [5, -100], [11.4, -100], [12.4, -86], [12.6, -70], 2.2, P.hairS);
    strands(g, P, [[6, -100.6, 12.8, -100, 12.4, -84, 11, -70]], 0.3);
  }
  if (id === 'semirecogido') {
    lock(g, P, [0, -101], [-2, -104], [3, -105.5], [4.5, -103.4], 1.6, P.hairS);
  }
}

// Casquete y mechones de delante (después de la cara)
export function frontCap(g, P, av) {
  const id = hairId(av);
  switch (id) {
    case 'corto':
      cap(g, P, { inner: (gg) => { gg.quadraticCurveTo(7.6, -93.4, 5, -95.6); gg.quadraticCurveTo(1, -97, -3, -96); gg.quadraticCurveTo(-7.2, -94.4, -7.3, -88.6); } });
      // flequillo peinado hacia un lado (masa suave con el borde ondulado)
      g.beginPath();
      g.moveTo(7.7, -94.2);
      g.bezierCurveTo(6.4, -100.6, -2, -101.6, -6.6, -98.6);
      g.quadraticCurveTo(-8.5, -96.8, -7.9, -93.4);
      g.quadraticCurveTo(-6.6, -92.6, -5.4, -93.8);
      g.quadraticCurveTo(-4, -93.1, -2.6, -94.4);
      g.quadraticCurveTo(-1, -93.9, 0.4, -95.1);
      g.quadraticCurveTo(2.2, -94.8, 3.8, -95.8);
      g.quadraticCurveTo(5.8, -95.4, 7.7, -94.2);
      g.closePath();
      fs(g, grad(g, P, -101.5, -93), P.hairL, 0.35);
      strands(g, P, [[6, -99.4, 1, -99.4, -5, -95], [4.4, -97.6, 0, -97.8, -2.6, -95], [7, -96.6, 4, -97.4, 1.6, -96]], 0.3);
      shine(g, -3.6, -99.6, 0, -100.8, 4, -99.4);
      break;
    case 'raya':
      cap(g, P, { inner: partInner(-3) });
      for (let i = 0; i < 5; i++) {
        const y = -100.2 + i * 0.4;
        lock(g, P, [-3, y + 0.2], [1, y - 1.4 + i * 0.3], [6.2, y + 1.6 + i * 0.6], [8.4, -92.4 + i * 0.9], 1.5, i % 2 ? P.hair : P.hairH);
      }
      lock(g, P, [-3.4, -99.8], [-6, -99], [-7.8, -96.2], [-8.2, -91.6], 1.5, P.hair);
      lock(g, P, [-3.6, -98.6], [-5.6, -97.4], [-6.8, -95.6], [-7.6, -92.6], 1.1, P.hairS);
      g.beginPath(); g.moveTo(-3, -101); g.quadraticCurveTo(-3.2, -99, -3.1, -97.6); g.strokeStyle = P.hairL; g.lineWidth = 0.5; g.stroke();
      shine(g, -1, -99.8, 3, -100.2, 6.4, -98.4);
      break;
    case 'tupe':
      cap(g, P, { top: -100.6, side: 8.6 });
      // parte de delante levantada y peinada hacia un lado
      g.beginPath();
      g.moveTo(-6.4, -95.4);
      g.bezierCurveTo(-7.2, -100, -3.4, -102.6, 1.6, -102.5);
      g.bezierCurveTo(5.6, -102.4, 8, -100.2, 7.4, -96.8);
      g.quadraticCurveTo(5, -99, 1.2, -98.6);
      g.quadraticCurveTo(-2.6, -98.2, -4, -95.6);
      g.quadraticCurveTo(-5.2, -94.8, -6.4, -95.4);
      g.closePath();
      fs(g, grad(g, P, -103.6, -95), P.hairL, 0.4);
      strands(g, P, [[-5.2, -96, -5.6, -100.4, 1.4, -101.8], [-2.8, -96.8, -2.4, -100, 4.4, -101], [0, -98.6, 3.6, -100, 6.6, -98.4]]);
      shine(g, -4.4, -99.2, -2, -101.8, 2.6, -102, 0.36, 1.1);
      break;
    case 'despeinado':
      cap(g, P, { top: -101.8 });
      fringe(g, P, -94.8, -7.4, 7.4, 1.6, 0.9);
      // mechones sueltos arriba, tumbados (nada de pinchos)
      lock(g, P, [-2.4, -99.6], [-0.6, -101.2], [1.8, -101.4], [3.6, -100.6], 1.2, P.hair);
      lock(g, P, [2.2, -99.4], [3.6, -100.8], [5.2, -100.4], [6.4, -99], 1.1, P.hairS);
      shine(g, -3.8, -99.8, 0, -101.2, 3.8, -99.8, 0.32);
      break;
    case 'flequillo':
      cap(g, P, { low: -87.4, burn: 1.4 });
      fringe(g, P, -92.8, -7.6, 7.6, 0.6);
      shine(g, -4.2, -99.4, 0, -100.8, 4.2, -99.4);
      break;
    case 'cresta':
      // lados muy cortos y arriba más largo, peinado hacia arriba (redondeado)
      g.globalAlpha = 0.7;
      cap(g, P, { side: 8.2, top: -100.4, low: -89.4, burn: 0.9 });
      g.globalAlpha = 1;
      // arriba más largo, peinado hacia arriba y un poco hacia delante, con el borde suave
      g.beginPath();
      g.moveTo(-5.2, -95.6);
      g.quadraticCurveTo(-6, -100, -3.6, -101.8);
      g.quadraticCurveTo(-2.6, -103.4, -0.8, -102.6);
      g.quadraticCurveTo(0.6, -104.2, 2.4, -103);
      g.quadraticCurveTo(4.6, -103, 5, -100.6);
      g.quadraticCurveTo(6.6, -99, 5.6, -95.8);
      g.quadraticCurveTo(4, -97.2, 2, -96.6);
      g.quadraticCurveTo(0, -97.6, -1.8, -96.6);
      g.quadraticCurveTo(-3.6, -97, -5.2, -95.6);
      g.closePath();
      fs(g, grad(g, P, -104, -96), P.hairL, 0.4);
      strands(g, P, [[-3.8, -96.8, -4.2, -100, -2.4, -102.2], [-0.6, -97.2, -0.8, -100.6, 1, -102.6], [2.8, -97, 3.6, -100, 4.2, -101.4]], 0.32);
      shine(g, -3.4, -100.2, -1, -102.6, 2.4, -102.2, 0.3, 0.9);
      break;
    case 'rizos':
      cap(g, P, { top: -101.6 });
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * 1.02 + (i / 12) * Math.PI * 0.96;
        curl(g, P, Math.cos(a) * 8.4, -92.4 + Math.sin(a) * 8.6, 2.1, i % 2 ? P.hairS : P.hair);
      }
      for (let i = 0; i < 5; i++) curl(g, P, -5 + i * 2.5, -95.2 + (i % 2) * 0.6, 1.8, i % 2 ? P.hair : P.hairS);
      break;
    case 'afro':
      g.beginPath();
      g.moveTo(-8.4, -88);
      g.quadraticCurveTo(-6.6, -95.4, 0, -95.6);
      g.quadraticCurveTo(6.6, -95.4, 8.4, -88);
      g.quadraticCurveTo(12, -96, 0, -104.6);
      g.quadraticCurveTo(-12, -96, -8.4, -88);
      g.closePath();
      fs(g, grad(g, P, -105, -88), null);
      for (let i = 0; i < 16; i++) {
        const x = -9 + (i % 8) * 2.6; const y = -101 + Math.floor(i / 8) * 3.4;
        g.beginPath(); g.arc(x, y, 1.1, 0.2, Math.PI * 1.4); g.strokeStyle = P.hairS; g.lineWidth = 0.4; g.stroke();
      }
      shine(g, -4, -101.4, 0, -103.4, 4, -101.4, 0.25, 1.6);
      break;
    case 'surfero':
      cap(g, P, { low: -86, inner: partInner(0) });
      for (const s of [-1, 1]) {
        lock(g, P, [s * 0.6, -100.6], [s * 4, -100], [s * 7.6, -95.6], [s * 7.8, -89.6], 1.8, P.hairH);
        lock(g, P, [s * 2, -100.2], [s * 6.4, -98.4], [s * 9.2, -92.4], [s * 8.4, -86], 1.8, P.hair);
        lock(g, P, [s * 7.8, -95], [s * 9.8, -89], [s * 9.4, -84.4], [s * 10.6, -81.6], 1.6, P.hairS);
      }
      shine(g, -5.6, -98.4, -2.6, -100.6, -0.6, -100.4, 0.35, 1);
      shine(g, 0.8, -100.4, 2.8, -100.6, 5.6, -98.4, 0.35, 1);
      break;
    case 'rapado':
      g.globalAlpha = 0.75;
      cap(g, P, { side: 8.1, top: -100.4, low: -89.4, burn: 0.8 });
      g.globalAlpha = 1;
      g.fillStyle = P.hairS;
      for (let i = 0; i < 40; i++) {
        const a = Math.PI * 1.08 + (((i * 7) % 40) / 40) * Math.PI * 0.84;
        const r = 5 + ((i * 13) % 7) * 0.45;
        ell(g, Math.cos(a) * r, -91 + Math.sin(a) * r * 1.05, 0.18, 0.18); g.fill();
      }
      break;
    // ---- chicas ----
    case 'largo':
    case 'ondas':
    case 'rizada':
    case 'semirecogido': {
      const h = HAIR[id];
      frontLocks(g, P, h.len, h.wave);
      cap(g, P, { low: -90.4, side: 9.8, burn: 2.1, inner: partInner(0) });
      if (id === 'rizada') {
        for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; const k = i % 4; curl(g, P, s * (2 + k * 1.9), -100 + k * 1.8, 1.9, k % 2 ? P.hair : P.hairS); }
      } else {
        for (const s of [-1, 1]) {
          lock(g, P, [s * 0.5, -100.8], [s * 4.6, -100.2], [s * 7.8, -97], [s * 9.2, -92.6], 2, P.hairH);
          lock(g, P, [s * 2.4, -100.2], [s * 6.4, -98.6], [s * 8.8, -95], [s * 9.6, -91], 1.6, P.hair);
        }
      }
      if (id === 'rizada') for (const s of [-1, 1]) { ringlet(g, P, s * 9.4, -91, -64, 1, 2.1, P.hair, s * 2); ringlet(g, P, s * 10.8, -88, -60, 0.9, 1.7, P.hairS, s); }
      if (id === 'semirecogido') { g.beginPath(); g.moveTo(-7.4, -96.2); g.quadraticCurveTo(0, -99.4, 7.4, -96.2); g.strokeStyle = P.hairEdge || P.hairL; g.lineWidth = 0.3; g.stroke(); }
      shine(g, -6, -97.6, -3.4, -100.4, -1, -100.6);
      shine(g, 1, -100.6, 3.4, -100.4, 6, -97.6, 0.3);
      break;
    }
    case 'princesa':
      frontLocks(g, P, -52, true);
      cap(g, P, { low: -90.4, side: 9.8, burn: 2.1, inner: partInner(-3.4) });
      // flequillo de lado
      for (let i = 0; i < 4; i++) lock(g, P, [-3.4, -100 + i * 0.5], [0, -99.6 + i * 0.6], [5, -97 + i * 0.9], [8.4, -92 + i * 1.2], 1.7 - i * 0.15, i % 2 ? P.hair : P.hairH);
      lock(g, P, [-3.6, -100], [-6.4, -98.6], [-8.4, -94], [-8.6, -88.6], 1.6, P.hair);
      // corona de trenza
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * 1.08 + (i / 12) * Math.PI * 0.84;
        ell(g, Math.cos(a) * 8.6, -91.6 + Math.sin(a) * 9.4, 1.35, 0.95, a + Math.PI / 2 + (i % 2 ? 0.5 : -0.5));
        fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.25);
      }
      shine(g, -2, -100.8, 2, -101.4, 6, -99.6, 0.3);
      break;
    case 'media':
      for (const s of [-1, 1]) {
        lock(g, P, [s * 7.4, -92], [s * 10, -84], [s * 9.4, -77.6], [s * 11.4, -72], 2.2, P.hair);
        lock(g, P, [s * 7.8, -90], [s * 10.4, -81], [s * 10.6, -76.4], [s * 12.4, -73.4], 1.4, P.hairS);
      }
      cap(g, P, { low: -90.4, side: 9.8, burn: 2.1, inner: partInner(2.4) });
      for (let i = 0; i < 4; i++) lock(g, P, [2.4, -100.4 + i * 0.4], [-1, -100 + i * 0.5], [-6, -96.8 + i * 0.8], [-8.4, -91.4 + i * 1.2], 1.7 - i * 0.15, i % 2 ? P.hair : P.hairH);
      lock(g, P, [2.6, -100.2], [5.6, -99.2], [8.2, -95.6], [8.6, -90], 1.7, P.hair);
      shine(g, -5, -98.6, -1, -101, 3, -100.4);
      break;
    case 'melena':
      for (const s of [-1, 1]) {
        lock(g, P, [s * 7.6, -92], [s * 10.2, -88], [s * 10.4, -84], [s * 9.6, -80.4], 2.1, P.hair);
        lock(g, P, [s * 8, -90.5], [s * 10.6, -86.5], [s * 10.8, -83], [s * 10.4, -80.8], 1.4, P.hairS);
      }
      cap(g, P, { low: -89.6, side: 9.8, burn: 2.1, inner: (gg) => { gg.quadraticCurveTo(8, -93, 7, -93); gg.lineTo(-7, -93); gg.quadraticCurveTo(-8, -93, -7.5, -90); } });
      fringe(g, P, -92.5, -7.4, 7.4, 0);
      shine(g, -4.6, -99, 0, -100.8, 4.6, -99);
      break;
    case 'coleta':
    case 'mono':
    case 'lateral':
    case 'trenza': {
      // pelo recogido y peinado hacia atrás
      cap(g, P, { low: -89, inner: (gg) => { gg.quadraticCurveTo(7.6, -94.6, 3.6, -96.6); gg.quadraticCurveTo(0, -97.4, -3.6, -96.6); gg.quadraticCurveTo(-7.6, -94.6, -7.4, -89); } });
      const tx = id === 'lateral' || id === 'trenza' ? -9 : 0;
      const ty = id === 'lateral' || id === 'trenza' ? -90 : -102;
      // hebras peinadas hacia donde está la coleta (sin pasar por la frente)
      if (tx) strands(g, P, [[5.4, -96.4, 2, -100.6, -8.2, -95.5], [2, -97, -1, -100.4, -8.4, -94.2], [-1.6, -97, -4, -99.6, -8.6, -93], [-5, -96.4, -6.6, -97.6, -8.6, -92]], 0.35);
      else strands(g, P, [[-5, -96.4, -4, -99.4, tx * 0.6, ty + 1], [-1.6, -97, -1, -100, tx * 0.4, ty + 0.5], [2, -97, 1.6, -100, tx * 0.3 + 0.6, ty + 0.6], [5.4, -96.2, 4.6, -99.4, tx * 0.2 + 1.4, ty + 1]], 0.35);
      if (id === 'mono') {
        ell(g, 0, -103.4, 4.4, 3.6);
        fs(g, grad(g, P, -107, -100), P.hairL, 0.4);
        g.beginPath(); g.arc(0.2, -103.4, 2.6, Math.PI * 0.8, Math.PI * 2.3); g.strokeStyle = P.hairS; g.lineWidth = 0.45; g.stroke();
        g.beginPath(); g.arc(0, -103.6, 1.2, Math.PI, Math.PI * 2.6); g.stroke();
        tie(g, P, 0, -100.4, 1.1);
        strands(g, P, [[-7.4, -92.6, -8.6, -88, -7.6, -84.4], [7.4, -92.6, 8.6, -88, 7.6, -84.4]], 0.35, P.hair);
      }
      if (id === 'coleta') tie(g, P, 5, -100.6, 1.2, 0.6);
      if (id === 'lateral') {
        tie(g, P, -8.8, -90.4, 1.3, 1.2);
        lock(g, P, [-9, -89.6], [-12.6, -84], [-9.6, -74], [-11.4, -62], 3.4, P.hair);
        lock(g, P, [-9.4, -88.6], [-11.6, -82], [-11.4, -72], [-9.6, -64.6], 2, P.hairS);
        strands(g, P, [[-10, -86, -11.6, -78, -10.6, -66]]);
      }
      if (id === 'trenza') braid(g, P, -9.2, -87.6, -10.4, -60, 11, 2.2);
      shine(g, -4, -99.6, 0, -100.8, 4, -99.6);
      break;
    }
    case 'coletas':
      cap(g, P, { low: -89, inner: partInner(0) });
      for (const s of [-1, 1]) {
        lock(g, P, [s * 8.8, -94], [s * 14, -92], [s * 14.6, -80], [s * 11.6, -70], 3.2, P.hair);
        lock(g, P, [s * 9.4, -93], [s * 12.6, -90], [s * 12, -80], [s * 13.6, -73], 1.8, P.hairS);
        strands(g, P, [[s * 10, -92.6, s * 13.6, -88, s * 12.4, -76]]);
        tie(g, P, s * 9.2, -94.2, 1.3, s * 0.6);
      }
      shine(g, -5, -99, -2, -100.6, -0.8, -100.6);
      break;
    case 'trenzas':
      cap(g, P, { low: -88.6, inner: partInner(0) });
      for (const s of [-1, 1]) braid(g, P, s * 8.4, -88.4, s * 9.6, -60, 10, 2);
      shine(g, -5, -99, -2, -100.6, -0.8, -100.6);
      break;
    default:
      cap(g, P);
  }
}

// ---------------------------------------------------------------- vista de espaldas
export function backHead(g, P, av) {
  const id = hairId(av);
  const h = HAIR[id];
  if (id === 'afro') {
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; ell(g, Math.cos(a) * 11.4, -93.6 + Math.sin(a) * 10.4, 2.6, 2.6); fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.3); }
    ell(g, 0, -93.6, 11.6, 10.6); fs(g, grad(g, P, -105, -84), null);
    return;
  }
  const nape = h.long ? -85 : id === 'surfero' || id === 'melena' ? h.len + 1 : id === 'flequillo' ? -83.6 : -84.4;
  g.globalAlpha = id === 'rapado' ? 0.75 : id === 'cresta' ? 0.7 : 1;
  g.beginPath();
  g.moveTo(-8.9, -89);
  g.bezierCurveTo(-9.4, -97.4, -5.6, -101.2, 0, -101.2);
  g.bezierCurveTo(5.6, -101.2, 9.4, -97.4, 8.9, -89);
  if (id === 'surfero' || id === 'melena') { g.bezierCurveTo(10.6, -85, 10.4, nape + 1, 9.6, nape); g.quadraticCurveTo(0, nape - 1.6, -9.6, nape); g.bezierCurveTo(-10.4, nape + 1, -10.6, -85, -8.9, -89); }
  else {
    g.quadraticCurveTo(7.4, -86, 4, nape);
    for (let i = 0; i < 4; i++) { const x0 = 4 - i * 2; g.quadraticCurveTo(x0 - 0.6, nape + 1.4, x0 - 1, nape + 0.2); g.quadraticCurveTo(x0 - 1.4, nape + 0.8, x0 - 2, nape); }
    g.quadraticCurveTo(-7.4, -86, -8.9, -89);
  }
  g.closePath();
  fs(g, grad(g, P, -101, nape), P.hairL, 0.4);
  g.globalAlpha = 1;
  if (id === 'rizos') for (let i = 0; i < 14; i++) curl(g, P, -7 + (i % 5) * 3.5, -98 + Math.floor(i / 5) * 4.6, 2, i % 2 ? P.hairS : P.hair);
  if (id === 'tupe') { g.beginPath(); g.moveTo(-5, -99); g.bezierCurveTo(-5, -105, 4, -106, 6, -100); g.quadraticCurveTo(0, -101.4, -5, -99); fs(g, P.hair, P.hairL, 0.4); }
  if (id === 'cresta') { g.beginPath(); g.moveTo(-3.8, -88.6); g.bezierCurveTo(-4.6, -96, -3.6, -103.6, 0, -103.8); g.bezierCurveTo(3.6, -103.6, 4.6, -96, 3.8, -88.6); g.quadraticCurveTo(0, -87.4, -3.8, -88.6); g.closePath(); fs(g, grad(g, P, -104, -86), P.hairL, 0.4); }
  if (id !== 'rapado' && id !== 'rizos') {
    strands(g, P, [[0, -100.6, -0.3, -95, 0, -86.6], [-4, -100, -6.2, -95, -5.4, -86.4], [4, -100, 6.2, -95, 5.4, -86.4], [-7, -97, -8.6, -92, -7.8, -87.4], [7, -97, 8.6, -92, 7.8, -87.4]]);
    shine(g, -4.4, -99.6, 0, -101, 4.4, -99.6, 0.3);
  }
  if (id === 'mono') { ell(g, 0, -102.6, 4.4, 3.6); fs(g, grad(g, P, -106, -99), P.hairL, 0.4); g.beginPath(); g.arc(0, -102.6, 2.4, 0, Math.PI * 1.6); g.strokeStyle = P.hairS; g.lineWidth = 0.45; g.stroke(); tie(g, P, 0, -99.8, 1.1); }
}

function bowBack(g, P, y) {
  ell(g, 0, y, 2.2, 1.6); fs(g, P.hairS, P.hairL, 0.3);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.lineTo(s * 3.4, y - 1.8); g.quadraticCurveTo(s * 4.2, y, s * 3.4, y + 1.8); g.closePath(); fs(g, P.accColor, 'rgba(0,0,0,0.3)', 0.4); }
}

// Pelo por la espalda (de espaldas, se pinta encima del cuerpo)
export function backOver(g, P, av) {
  const id = hairId(av);
  const h = HAIR[id];
  if (h.long) {
    longBack(g, P, h.len, h.wave, h.curly, id === 'rizada' ? 1.6 : 0);
    if (h.curly) for (let i = 0; i < 9; i++) { const a = Math.PI * 1.1 + (i / 8) * Math.PI * 0.8; g.beginPath(); g.arc(Math.cos(a) * 6, -93 + Math.sin(a) * 5.4, 1.3, 0.2, Math.PI * 1.5); g.strokeStyle = P.hairS; g.lineWidth = 0.45; g.stroke(); }
    if (!h.curly) {
      const L = h.len;
      strands(g, P, [[-5, -96, -6.6, -80, -5, L + 3], [-1.2, -99, -1.8, -80, -1, L + 2.4], [2.8, -98, 3.4, -80, 2.6, L + 3], [6.4, -95, 7.6, -80, 6.6, L + 3]], 0.35);
      shine(g, -5, -97, 0, -99.6, 5, -97, 0.28);
    }
    if (id === 'semirecogido') bowBack(g, P, -95);
    if (id === 'princesa') for (let i = 0; i <= 8; i++) { const a = Math.PI * 1.1 + (i / 8) * Math.PI * 0.8; ell(g, Math.cos(a) * 8, -93 + Math.sin(a) * 7.6, 1.3, 0.9, a + Math.PI / 2); fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.25); }
    return;
  }
  if (id === 'coleta') {
    tie(g, P, 0, -99.6, 1.3);
    lock(g, P, [0, -99], [-2.4, -92], [2.4, -82], [-0.6, -66], 3.4, P.hair);
    lock(g, P, [0.6, -98], [2.6, -90], [-1.2, -80], [1.6, -68], 1.8, P.hairS);
    strands(g, P, [[0, -96, -1.4, -88, 0.6, -72]]);
  } else if (id === 'lateral') {
    tie(g, P, 8.8, -90.4, 1.3);
    lock(g, P, [9, -89.6], [12, -84], [10.6, -76], [11, -66], 3, P.hair);
  } else if (id === 'coletas') {
    for (const s of [-1, 1]) {
      lock(g, P, [s * 8.8, -94], [s * 14, -92], [s * 14.6, -80], [s * 11.6, -70], 3.2, P.hair);
      tie(g, P, s * 9, -94.2, 1.3);
    }
    g.beginPath(); g.moveTo(0, -101); g.lineTo(0, -86.4); g.strokeStyle = P.hairL; g.lineWidth = 0.4; g.stroke();
  } else if (id === 'trenzas') {
    g.beginPath(); g.moveTo(0, -101); g.lineTo(0, -86.4); g.strokeStyle = P.hairL; g.lineWidth = 0.4; g.stroke();
    for (const s of [-1, 1]) braid(g, P, s * 8.6, -88, s * 9.8, -74, 5, 2);
  } else if (id === 'trenza') {
    braid(g, P, 8.8, -88, 10.4, -72, 6, 2.1);
  }
}

// ---------------------------------------------------------------- de lado (mirando a la derecha)
export function sideBehind(g, P, av) {
  const id = hairId(av);
  const h = HAIR[id];
  if (h.long) {
    const L = h.len;
    g.beginPath();
    g.moveTo(2, -101);
    g.bezierCurveTo(-6, -101, -9.4, -96, -9.2, -88);
    if (h.wave) g.bezierCurveTo(-11.6, -80, -8, -72, -11.2, L + 3);
    else g.bezierCurveTo(-9.8, -80, -10.6, -70, -10.4, L + 3);
    g.quadraticCurveTo(-8.6, L - 1, -7, L + 2);
    g.quadraticCurveTo(-5.8, L - 0.6, -4.2, L + 2.6);
    g.bezierCurveTo(-4, -70, -3.4, -80, -2.4, -84);
    g.closePath();
    fs(g, grad(g, P, -101, L, true), P.hairL, 0.4);
    if (h.curly) { ringlet(g, P, -8.4, -90, L + 3, 1, 2.2, P.hairS, 0); ringlet(g, P, -5.6, -86, L + 4, 0.9, 2, P.hair, 1.5); }
    if (!h.curly) strands(g, P, [[-6.6, -92, -8.6, -80, -8, L + 4], [-4.6, -88, -6.2, -76, -5.6, L + 3]], 0.35);
  } else if (id === 'surfero' || id === 'melena') {
    g.beginPath();
    g.moveTo(1, -101); g.bezierCurveTo(-6, -101, -9.6, -96, -9.4, -88);
    g.bezierCurveTo(-9.6, -84, -9.4, h.len + 2, -8, h.len); g.quadraticCurveTo(-4, h.len - 0.6, -1.4, h.len + 1.4); g.lineTo(-1.6, -88); g.closePath();
    fs(g, grad(g, P, -101, h.len, true), P.hairL, 0.4);
  } else if (id === 'afro') {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; ell(g, -1 + Math.cos(a) * 11, -93.6 + Math.sin(a) * 10.2, 2.6, 2.6); fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.3); }
    ell(g, -1, -93.6, 11.2, 10.4); fs(g, grad(g, P, -105, -84, true), null);
  } else if (id === 'coleta') {
    tie(g, P, -5.8, -99.4, 1.3);
    lock(g, P, [-6.4, -99.4], [-13.4, -99], [-12, -86], [-9.6, -68], 3.4, P.hair);
    lock(g, P, [-6.6, -98.6], [-11, -96], [-11.6, -84], [-12, -72], 1.8, P.hairS);
  } else if (id === 'coletas') {
    lock(g, P, [-6.4, -95], [-12, -94], [-13, -82], [-10.4, -71], 3, P.hair);
    tie(g, P, -6.6, -95.2, 1.3);
  } else if (id === 'lateral' || id === 'trenza') {
    lock(g, P, [-6, -90], [-10, -84], [-9, -76], [-9.6, -66], 2.4, P.hairS);
  } else if (id === 'trenzas') {
    braid(g, P, -4.6, -86.6, -4, -62, 10, 2);
  }
}

export function sideCap(g, P, av) {
  const id = hairId(av);
  const h = HAIR[id];
  if (id === 'afro') {
    g.beginPath(); g.moveTo(6.8, -94); g.quadraticCurveTo(4, -96.6, 0, -96); g.quadraticCurveTo(-2, -92, -1.4, -86.6); g.quadraticCurveTo(-8, -88, -8, -96); g.quadraticCurveTo(-4, -104.6, 3, -103.6); g.quadraticCurveTo(8, -101, 6.8, -94); g.closePath();
    fs(g, grad(g, P, -104, -88), null);
    return;
  }
  const longish = h.long || id === 'surfero' || id === 'melena';
  g.globalAlpha = id === 'rapado' ? 0.75 : id === 'cresta' ? 0.7 : 1;
  const nape = longish ? -82 : -84.4;
  g.beginPath();
  g.moveTo(7.4, -93.4);
  g.bezierCurveTo(7.6, -98.2, 4, -101.2, -0.4, -101.2);
  g.bezierCurveTo(-5.8, -101.2, -9.4, -96.6, -8.8, -90);
  g.quadraticCurveTo(-8.4, -86.4, -6.4, nape);
  if (!longish) { g.quadraticCurveTo(-5.4, nape + 0.6, -4.8, nape - 0.2); g.quadraticCurveTo(-4, nape + 0.4, -3.2, nape - 0.3); }
  g.quadraticCurveTo(-2.6, -84.6, -2.2, -85.4);
  g.quadraticCurveTo(-2.2, -88.6, -2, -90.8);
  g.quadraticCurveTo(-0.4, -91.6, 1, -91.2);
  // patilla delante de la oreja
  g.quadraticCurveTo(1.5, -89.4, 1.4, -87.4);
  g.quadraticCurveTo(2.2, -87.8, 2.5, -89.4);
  g.quadraticCurveTo(2.8, -92, 3.8, -93.4);
  g.quadraticCurveTo(5.4, -94.2, 7.4, -93.4);
  g.closePath();
  fs(g, grad(g, P, -101.2, -84), P.hairL, 0.4);
  g.globalAlpha = 1;
  if (id === 'rapado') return;
  if (id === 'tupe') { g.beginPath(); g.moveTo(-3, -100.8); g.bezierCurveTo(0, -103.4, 6, -104, 8.6, -101.2); g.quadraticCurveTo(8.8, -98.6, 7.4, -96.4); g.quadraticCurveTo(6.4, -100, -3, -100.8); fs(g, grad(g, P, -104, -96), P.hairL, 0.4); strands(g, P, [[-1, -101.4, 4, -102.8, 7.8, -100.8]]); }
  else if (id === 'cresta') { g.beginPath(); g.moveTo(6.2, -97.8); g.bezierCurveTo(6.8, -101.4, 4, -103.4, 0.4, -103.2); g.bezierCurveTo(-3.4, -103, -5.6, -101.4, -6.4, -99.4); g.quadraticCurveTo(0, -101, 6.2, -97.8); g.closePath(); fs(g, grad(g, P, -103.4, -98), P.hairL, 0.4); strands(g, P, [[5, -99, 2.4, -102.4, -2, -102.4]], 0.32); }
  else if (id === 'despeinado') { lock(g, P, [-5, -99.4], [-2, -101.2], [2, -100.8], [5.6, -98.6], 1.3, P.hair); lock(g, P, [3, -98.6], [5.4, -98], [7, -95.6], [7.4, -93], 1.4, P.hairH); }
  else if (id === 'rizos') for (let i = 0; i < 7; i++) curl(g, P, 5 - i * 2.4, -99.6 + Math.abs(i - 3) * 0.7, 2, i % 2 ? P.hairS : P.hair);
  else if (id === 'mono') { ell(g, -3.4, -102.6, 4, 3.4); fs(g, grad(g, P, -106, -99), P.hairL, 0.4); tie(g, P, -1.8, -100.2, 1.1); }
  else if (id === 'flequillo' || id === 'melena') lock(g, P, [3, -100], [5.6, -98.6], [7.4, -95.6], [7.8, -92.4], 1.8, P.hairH);
  else if (id === 'princesa') { lock(g, P, [0, -100.6], [4.6, -99.6], [7.8, -96], [8.2, -91.6], 1.7, P.hairH); for (let i = 0; i <= 6; i++) { ell(g, 5.4 - i * 2.2, -98.6 + Math.abs(i - 3) * 0.5, 1.3, 0.9, 0.4); fs(g, i % 2 ? P.hairS : P.hair, P.hairL, 0.25); } }
  else if (!['coleta', 'lateral', 'trenza', 'trenzas', 'coletas', 'semirecogido'].includes(id)) lock(g, P, [1, -100.6], [4.6, -99.8], [6.8, -97.4], [8.2, -93.6], 1.6, P.hairH);
  if (longish && !h.curly) lock(g, P, [-2.6, -93.4], [-3.2, -88], [-2.6, -84], [-3.8, -80], 1.4, P.hairS);
  if (h.curly) ringlet(g, P, -3.2, -92, -72, 0.8, 1.6, P.hair, 0.5);
  strands(g, P, [[5, -99.6, 0, -99.2, -6.6, -94], [4, -97, -1, -96.6, -5.6, -89]], 0.35);
  shine(g, 4.4, -99.8, 1, -101.4, -3.6, -100.2, 0.32, 1.1);
}

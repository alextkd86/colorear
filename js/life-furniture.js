// Mi Vida: muebles dibujados con canvas en vista 3/4 (desplazados hacia arriba según su altura).
// Cada mueble ocupa w×h casillas. (px, py) = esquina superior izquierda de su sitio en el suelo.
import { TREE_PAL, TREE_TOP, TREE_TINSEL } from './life-games.js';

const INK = 'rgba(59,47,47,0.85)';

// los colores calculados se guardan para no repetir la cuenta en cada fotograma
const SHADES = new Map();
export function shade(col, f) {
  const key = col + '|' + f;
  const hit = SHADES.get(key);
  if (hit) return hit;
  if (SHADES.size > 4000) SHADES.clear();
  const out = shadeRaw(col, f);
  SHADES.set(key, out);
  return out;
}
function shadeRaw(col, f) {
  let r; let g; let b;
  if (col.startsWith('#')) {
    const n = parseInt(col.slice(1), 16);
    r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
  } else {
    [r, g, b] = col.match(/\d+/g).map(Number);
  }
  const c = (v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

// caja del último rectángulo redondeado (para pintarlo con volumen)
let LAST = null;
function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  else g.rect(x, y, w, h);
  LAST = [x, y, w, h];
}
// borde: el mismo color, más oscuro (queda más suave que una línea negra)
const edgeOf = (c) => (typeof c === 'string' && (c[0] === '#' || c.startsWith('rgb(')) ? shade(c, 0.52) : INK);

function paint(g, color, T, stroke = true) {
  if (LAST && typeof color === 'string' && (color[0] === '#' || color.startsWith('rgb('))) {
    const [, y, , h] = LAST;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, shade(color, 1.1));
    gr.addColorStop(0.55, color);
    gr.addColorStop(1, shade(color, 0.9));
    g.fillStyle = gr;
  } else g.fillStyle = color;
  LAST = null;
  g.fill();
  if (stroke) {
    g.lineWidth = Math.max(1, T * 0.035);
    g.strokeStyle = edgeOf(color);
    g.stroke();
  }
}

// Caja: cara de arriba y cara de delante (con luz arriba y sombra abajo).
export function box(g, x, y, w, d, hz, color, T, r = 0.08) {
  const rad = T * r;
  rr(g, x, y + d - hz, w, hz, rad);
  paint(g, shade(color, 0.8), T);
  if (hz > T * 0.2) {
    g.fillStyle = 'rgba(0,0,0,0.08)';
    g.fillRect(x + rad * 0.5, y + d - Math.min(hz * 0.18, T * 0.1), w - rad, Math.min(hz * 0.18, T * 0.1) - 1);
  }
  rr(g, x, y - hz, w, d, rad);
  paint(g, color, T);
  // brillo en el borde de arriba
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = Math.max(1, T * 0.025);
  g.beginPath();
  g.moveTo(x + Math.max(rad, T * 0.06), y - hz + Math.max(1, T * 0.03));
  g.lineTo(x + w - Math.max(rad, T * 0.06), y - hz + Math.max(1, T * 0.03));
  g.stroke();
}

function emoji(g, ch, x, y, size) {
  g.font = `${size}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000'; // los emojis toman la transparencia del relleno: así salen enteros
  g.fillText(ch, x, y);
}

// ---------- dibujos ----------
const DRAW = {
  bed(g, x, y, T, it, W) {
    const w = 2 * T;
    const d = 3 * T;
    // cabecero contra la pared
    rr(g, x + T * 0.05, y - T * 0.9, w - T * 0.1, T * 1.0, T * 0.3);
    paint(g, it.color2 || '#a1887f', T);
    box(g, x + T * 0.08, y + T * 0.1, w - T * 0.16, d - T * 0.2, T * 0.35, '#c8a27a', T);
    // colchón
    rr(g, x + T * 0.15, y - T * 0.25, w - T * 0.3, d - T * 0.45, T * 0.2);
    paint(g, '#ffffff', T);
    // almohada
    rr(g, x + T * 0.35, y - T * 0.12, w - T * 0.7, T * 0.55, T * 0.22);
    paint(g, '#fffaf0', T);
    const sleeper = W.hideId === it.uid;
    if (sleeper) W.drawHead(g, x + w / 2, y + T * 0.18, T * 0.34);
    // manta
    const top = sleeper ? y + T * 0.45 : y + T * 0.75;
    rr(g, x + T * 0.12, top, w - T * 0.24, y + d - T * 0.55 - top, T * 0.18);
    paint(g, it.color || '#7986cb', T);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 3; i++) g.fillRect(x + T * 0.12, top + T * (0.35 + i * 0.55), w - T * 0.24, T * 0.1);
    if (sleeper) {
      g.fillStyle = '#5c6bc0';
      const z = (W.time * 0.8) % 1;
      g.globalAlpha = 1 - z;
      emoji(g, '💤', x + w * 0.85, y - T * 0.3 - z * T * 0.8, T * 0.6);
      g.globalAlpha = 1;
    }
  },

  nightstand(g, x, y, T, it, W) {
    box(g, x + T * 0.1, y + T * 0.1, T * 0.8, T * 0.8, T * 0.55, '#bc8f6a', T);
    rr(g, x + T * 0.3, y + T * 0.55, T * 0.4, T * 0.08, T * 0.04);
    paint(g, '#8d6e63', T, false);
    // lámpara
    const lx = x + T * 0.5;
    const ly = y - T * 0.45;
    g.fillStyle = '#6d4c41';
    g.fillRect(lx - T * 0.04, ly - T * 0.35, T * 0.08, T * 0.4);
    g.beginPath();
    g.moveTo(lx - T * 0.32, ly - T * 0.3);
    g.lineTo(lx + T * 0.32, ly - T * 0.3);
    g.lineTo(lx + T * 0.2, ly - T * 0.72);
    g.lineTo(lx - T * 0.2, ly - T * 0.72);
    g.closePath();
    paint(g, W.lights ? '#fff59d' : '#ffe0b2', T);
  },

  bookshelf(g, x, y, T) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.2, w - T * 0.1, T * 0.7, T * 1.7, '#a1887f', T);
    const cols = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043', '#26c6da'];
    for (let s = 0; s < 3; s++) {
      const sy = y + T * 0.9 - T * 1.6 + s * T * 0.5;
      g.fillStyle = '#6d4c41';
      g.fillRect(x + T * 0.12, sy + T * 0.42, w - T * 0.24, T * 0.06);
      let bx = x + T * 0.16;
      let k = s * 3;
      while (bx < x + w - T * 0.3) {
        const bw = T * (0.1 + ((k * 7) % 3) * 0.04);
        const bh = T * (0.3 + ((k * 5) % 3) * 0.04);
        g.fillStyle = cols[k % cols.length];
        g.fillRect(bx, sy + T * 0.42 - bh, bw, bh);
        bx += bw + T * 0.03;
        k++;
      }
    }
  },

  sofa(g, x, y, T, it) {
    const w = 3 * T;
    const c = it.color || '#4db6ac';
    rr(g, x + T * 0.1, y - T * 0.75, w - T * 0.2, T * 1.05, T * 0.3); // respaldo
    paint(g, shade(c, 0.9), T);
    box(g, x + T * 0.15, y + T * 0.3, w - T * 0.3, T * 0.65, T * 0.35, c, T, 0.15); // asiento
    for (let i = 0; i < 3; i++) {
      rr(g, x + T * (0.25 + i * 0.85), y - T * 0.6, T * 0.75, T * 0.6, T * 0.2);
      paint(g, shade(c, 1.08), T);
    }
    for (const sx of [x, x + w - T * 0.32]) box(g, sx, y + T * 0.05, T * 0.32, T * 0.9, T * 0.55, shade(c, 0.95), T, 0.15);
  },

  plant(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    box(g, x + T * 0.25, y + T * 0.35, T * 0.5, T * 0.5, T * 0.45, '#e57373', T, 0.15);
    const droop = W.plantWater < 30 ? 0.6 : 0;
    g.fillStyle = W.plantWater < 30 ? '#9ccc65' : '#43a047';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.45 + Math.sin(W.time * 1.5 + i) * 0.04;
      const len = T * (0.75 - droop * 0.3);
      g.save();
      g.translate(cx, y + T * 0.05);
      g.rotate(a + Math.PI / 2 + (i < 3 ? -1 : 1) * droop * 0.6);
      g.beginPath();
      g.ellipse(0, -len / 2, T * 0.14, len / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    if (W.plantFlower) emoji(g, '🌸', cx, y - T * 0.65, T * 0.4);
  },

  shower(g, x, y, T, it, W) {
    const w = 2 * T;
    // azulejos de la pared
    rr(g, x + T * 0.05, y - T * 1.1, w - T * 0.1, T * 1.4, T * 0.1);
    paint(g, '#e0f7fa', T);
    g.strokeStyle = '#b2ebf2';
    g.lineWidth = 1;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + T * 0.05, y - T * 1.1 + i * T * 0.23); g.lineTo(x + w - T * 0.05, y - T * 1.1 + i * T * 0.23); g.stroke(); }
    // plato de ducha
    box(g, x + T * 0.1, y + T * 0.3, w - T * 0.2, T * 1.6, T * 0.12, '#ffffff', T);
    // alcachofa
    g.fillStyle = '#90a4ae';
    g.fillRect(x + w / 2 - T * 0.04, y - T * 1.0, T * 0.08, T * 0.3);
    rr(g, x + w / 2 - T * 0.22, y - T * 0.75, T * 0.44, T * 0.14, T * 0.07);
    paint(g, '#b0bec5', T);
    if (W.useId === it.uid) {
      g.strokeStyle = 'rgba(79,195,247,0.7)';
      g.lineWidth = Math.max(1, T * 0.04);
      for (let i = 0; i < 7; i++) {
        const sx = x + w / 2 - T * 0.18 + i * T * 0.06;
        const off = ((W.time * 3 + i * 0.37) % 1) * T * 0.4;
        g.beginPath(); g.moveTo(sx, y - T * 0.55 + off); g.lineTo(sx + (i - 3) * T * 0.03, y - T * 0.35 + off); g.stroke();
      }
    }
  },
  // cristal de la ducha: se dibuja encima de quien se ducha
  showerFront(g, x, y, T, it, W) {
    const w = 2 * T;
    rr(g, x + T * 0.08, y + 2 * T - T * 1.35, w - T * 0.16, T * 1.3, T * 0.12);
    g.fillStyle = W.useId === it.uid ? 'rgba(236,247,252,0.88)' : 'rgba(178,235,242,0.35)';
    g.fill();
    g.lineWidth = Math.max(1, T * 0.05);
    g.strokeStyle = '#90a4ae';
    g.stroke();
    if (W.useId === it.uid) {
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 5; i++) {
        const bx = x + T * 0.3 + i * T * 0.35;
        const by = y + T * 0.6 - ((W.time * 0.6 + i * 0.21) % 1) * T * 0.9;
        g.beginPath(); g.arc(bx, by, T * (0.12 + (i % 2) * 0.06), 0, Math.PI * 2); g.fill();
      }
    } else {
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.beginPath(); g.moveTo(x + T * 0.4, y + T * 0.85); g.lineTo(x + T * 0.7, y + T * 0.95 - T * 0.6); g.stroke();
    }
  },

  tv(g, x, y, T, it, W) {
    const w = 3 * T;
    box(g, x + T * 0.2, y + T * 0.2, w - T * 0.4, T * 0.6, T * 0.45, '#8d6e63', T);
    // televisión de espaldas (mira al sofá)
    const tx = x + T * 0.55;
    const tw = w - T * 1.1;
    if (W.tvId === it.uid) {
      const hue = (W.time * 60) % 360;
      g.fillStyle = `hsla(${hue},90%,70%,0.45)`;
      g.beginPath(); g.ellipse(x + w / 2, y - T * 0.9, tw * 0.75, T * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    rr(g, tx, y - T * 1.2, tw, T * 0.95, T * 0.08);
    paint(g, '#37474f', T);
    rr(g, tx + T * 0.15, y - T * 1.05, tw - T * 0.3, T * 0.12, T * 0.05);
    paint(g, '#546e7a', T, false);
    g.fillStyle = W.tvId === it.uid ? '#69f0ae' : '#b0bec5';
    g.beginPath(); g.arc(tx + tw - T * 0.15, y - T * 0.38, T * 0.05, 0, Math.PI * 2); g.fill();
  },

  rug(g, x, y, T, it) {
    const c = it.color || '#f48fb1';
    const m = T * 0.15;
    rr(g, x + m, y + m, 3 * T - 2 * m, 3 * T - 2 * m, T * 0.35);
    paint(g, c, T, false);
    rr(g, x + m * 2.2, y + m * 2.2, 3 * T - 4.4 * m, 3 * T - 4.4 * m, T * 0.25);
    g.lineWidth = T * 0.06;
    g.setLineDash([T * 0.12, T * 0.1]);
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = shade(c, 1.15);
    for (const [dx, dy] of [[1, 1], [2, 1], [1.5, 1.5], [1, 2], [2, 2]]) {
      g.beginPath(); g.arc(x + dx * T, y + dy * T, T * 0.16, 0, Math.PI * 2); g.fill();
    }
  },

  fridge(g, x, y, T) {
    box(g, x + T * 0.12, y + T * 0.1, T * 0.8, T * 0.8, T * 1.6, '#eceff1', T, 0.12);
    g.fillStyle = '#90a4ae';
    g.fillRect(x + T * 0.15, y + T * 0.9 - T * 0.95, T * 0.74, T * 0.04);
    g.fillRect(x + T * 0.2, y + T * 0.9 - T * 1.4, T * 0.05, T * 0.3);
    g.fillRect(x + T * 0.2, y + T * 0.9 - T * 0.85, T * 0.05, T * 0.35);
    emoji(g, '⭐', x + T * 0.65, y + T * 0.9 - T * 1.25, T * 0.22);
  },

  stove(g, x, y, T, it, W) {
    box(g, x + T * 0.08, y + T * 0.1, T * 0.84, T * 0.8, T * 0.75, '#fafafa', T, 0.08);
    const top = y + T * 0.1 - T * 0.75;
    for (const [dx, dy] of [[0.3, 0.25], [0.65, 0.25], [0.3, 0.6], [0.65, 0.6]]) {
      g.beginPath(); g.arc(x + T * dx, top + T * dy, T * 0.11, 0, Math.PI * 2);
      paint(g, W.useId === it.uid ? '#ff7043' : '#455a64', T, false);
    }
    g.fillStyle = '#263238';
    rr(g, x + T * 0.2, y + T * 0.9 - T * 0.5, T * 0.6, T * 0.3, T * 0.05); g.fill();
    if (W.useId === it.uid) {
      box(g, x + T * 0.18, top + T * 0.45, T * 0.6, T * 0.35, T * 0.3, '#b0bec5', T, 0.15);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 3; i++) {
        const k = (W.time * 0.7 + i / 3) % 1;
        g.globalAlpha = 1 - k;
        g.beginPath(); g.arc(x + T * (0.35 + i * 0.12), top - k * T * 0.8, T * (0.08 + k * 0.08), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }
  },

  sink(g, x, y, T, it, W) {
    box(g, x + T * 0.08, y + T * 0.1, T * 0.84, T * 0.8, T * 0.75, '#ffffff', T, 0.08);
    const top = y + T * 0.1 - T * 0.75;
    rr(g, x + T * 0.22, top + T * 0.18, T * 0.56, T * 0.45, T * 0.15);
    paint(g, '#cfd8dc', T);
    g.fillStyle = '#78909c';
    g.fillRect(x + T * 0.46, top + T * 0.02, T * 0.08, T * 0.22);
    if (W.useId === it.uid) {
      g.fillStyle = 'rgba(79,195,247,0.8)';
      g.fillRect(x + T * 0.48, top + T * 0.22, T * 0.04, T * 0.25);
    }
  },

  table(g, x, y, T, it, W) {
    const w = 2 * T;
    g.fillStyle = '#8d6e63';
    for (const lx of [x + T * 0.2, x + w - T * 0.3]) g.fillRect(lx, y + T * 0.2, T * 0.1, T * 0.65);
    box(g, x + T * 0.05, y + T * 0.15, w - T * 0.1, T * 0.7, T * 0.12, '#d7a86e', T, 0.1);
    const top = y + T * 0.15 - T * 0.12;
    if (W.plate && W.plate.id === it.uid) {
      g.beginPath(); g.ellipse(x + T * 0.5, top + T * 0.35, T * 0.3, T * 0.2, 0, 0, Math.PI * 2);
      paint(g, '#ffffff', T);
      emoji(g, W.plate.food, x + T * 0.5, top + T * 0.3, T * 0.38);
    } else {
      emoji(g, '🌼', x + w / 2, top + T * 0.2, T * 0.35);
    }
  },

  chair(g, x, y, T, it) {
    const c = it.color || '#a1887f';
    rr(g, x + T * 0.2, y - T * 0.7, T * 0.6, T * 0.9, T * 0.15); // respaldo
    paint(g, shade(c, 0.9), T);
    g.fillStyle = shade(c, 0.7);
    g.fillRect(x + T * 0.22, y + T * 0.55, T * 0.08, T * 0.35);
    g.fillRect(x + T * 0.7, y + T * 0.55, T * 0.08, T * 0.35);
    box(g, x + T * 0.15, y + T * 0.2, T * 0.7, T * 0.55, T * 0.15, c, T, 0.12);
  },

  desk(g, x, y, T, it, W) {
    const w = 2 * T;
    g.fillStyle = '#6d4c41';
    for (const lx of [x + T * 0.12, x + w - T * 0.22]) g.fillRect(lx, y + T * 0.1, T * 0.1, T * 0.8);
    box(g, x + T * 0.05, y + T * 0.05, w - T * 0.1, T * 0.8, T * 0.12, '#bcaaa4', T, 0.08);
    const top = y + T * 0.05 - T * 0.12;
    // ordenador de espaldas
    if (W.useId === it.uid) {
      const hue = (W.time * 90) % 360;
      g.fillStyle = `hsla(${hue},90%,70%,0.4)`;
      g.beginPath(); g.ellipse(x + w * 0.42, top - T * 0.2, T * 0.75, T * 0.45, 0, 0, Math.PI * 2); g.fill();
    }
    rr(g, x + T * 0.25, top - T * 0.55, T * 0.95, T * 0.6, T * 0.06);
    paint(g, '#455a64', T);
    g.fillStyle = '#455a64';
    g.fillRect(x + T * 0.68, top, T * 0.1, T * 0.15);
    emoji(g, '🖍️', x + w - T * 0.45, top + T * 0.4, T * 0.3);
  },

  door(g, x, y, T) {
    rr(g, x + T * 0.1, y + T * 0.25, T * 0.8, T * 0.5, T * 0.15);
    paint(g, '#a5d6a7', T, false);
    emoji(g, '🚪', x + T * 0.5, y + T * 0.55, T * 0.45);
  },
};


// ---------- más muebles ----------
Object.assign(DRAW, {
  diningBack(g, x, y, T, it) {
    DRAW.chair(g, x, y, T, { color: it.color || '#f48fb1' });
    DRAW.chair(g, x + T, y, T, { color: it.color2 || '#81d4fa' });
  },
  diningFront(g, x, y, T, it, W) { DRAW.table(g, x, y + T, T, it, W); },
  deskBack(g, x, y, T, it) { DRAW.chair(g, x, y, T, { color: it.color || '#ffcc80' }); },
  deskFront(g, x, y, T, it, W) { DRAW.desk(g, x, y + T, T, it, W); },

  bedroyal(g, x, y, T, it, W) {
    DRAW.bed(g, x, y, T, { ...it, color: it.color || '#f48fb1', color2: '#ffffff' }, W);
    const w = 2 * T;
    g.fillStyle = '#ffd54f';
    for (const px of [x + T * 0.08, x + w - T * 0.2]) {
      rr(g, px, y - T * 1.3, T * 0.12, T * 1.4, T * 0.05); paint(g, '#ffd54f', T);
      rr(g, px, y + T * 2.3 - T * 1.1, T * 0.12, T * 1.2, T * 0.05); paint(g, '#ffd54f', T);
    }
    g.fillStyle = 'rgba(248,187,208,0.55)';
    g.beginPath();
    g.moveTo(x, y - T * 1.25); g.quadraticCurveTo(x + w / 2, y - T * 0.7, x + w, y - T * 1.25);
    g.lineTo(x + w, y - T * 1.05); g.quadraticCurveTo(x + w / 2, y - T * 0.45, x, y - T * 1.05); g.closePath(); g.fill();
    emoji(g, '👑', x + w / 2, y - T * 1.25, T * 0.4);
  },

  armchair(g, x, y, T, it) {
    const c = it.color || '#ffb74d';
    rr(g, x + T * 0.1, y - T * 0.6, T * 0.8, T * 0.9, T * 0.25);
    paint(g, shade(c, 0.9), T);
    box(g, x + T * 0.12, y + T * 0.3, T * 0.76, T * 0.6, T * 0.32, c, T, 0.15);
    for (const sx of [x + T * 0.02, x + T * 0.76]) box(g, sx, y + T * 0.1, T * 0.22, T * 0.8, T * 0.5, shade(c, 0.95), T, 0.15);
  },

  floorlamp(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    g.beginPath(); g.ellipse(cx, y + T * 0.7, T * 0.25, T * 0.1, 0, 0, Math.PI * 2); paint(g, '#6d4c41', T);
    g.fillStyle = '#6d4c41';
    g.fillRect(cx - T * 0.04, y - T * 0.9, T * 0.08, T * 1.6);
    g.beginPath();
    g.moveTo(cx - T * 0.35, y - T * 0.8); g.lineTo(cx + T * 0.35, y - T * 0.8);
    g.lineTo(cx + T * 0.22, y - T * 1.3); g.lineTo(cx - T * 0.22, y - T * 1.3); g.closePath();
    paint(g, W.lights ? '#fff59d' : '#ffe0b2', T);
  },

  bathtub(g, x, y, T, it, W) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.1, w - T * 0.1, T * 0.85, T * 0.45, '#ffffff', T, 0.3);
    const top = y + T * 0.1 - T * 0.45;
    rr(g, x + T * 0.2, top + T * 0.12, w - T * 0.4, T * 0.6, T * 0.25);
    paint(g, '#b3e5fc', T, false);
    g.fillStyle = '#90a4ae';
    g.fillRect(x + T * 0.15, top - T * 0.1, T * 0.08, T * 0.25);
    if (W.hideId === it.uid) {
      W.drawHead(g, x + T * 0.65, top + T * 0.25, T * 0.3, false);
      g.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(x + T * (0.35 + i * 0.22), top + T * (0.5 + (i % 2) * 0.12) + Math.sin(W.time * 3 + i) * T * 0.03, T * (0.12 + (i % 3) * 0.04), 0, Math.PI * 2);
        g.fill();
      }
    }
    box(g, x + T * 0.05, y + T * 0.5, w - T * 0.1, T * 0.45, T * 0.3, '#ffffff', T, 0.2);
  },

  toybox(g, x, y, T, it) {
    emoji(g, '🧸', x + T * 0.4, y - T * 0.2, T * 0.55);
    box(g, x + T * 0.1, y + T * 0.2, T * 0.8, T * 0.7, T * 0.45, it.color || '#4fc3f7', T, 0.1);
    emoji(g, '⭐', x + T * 0.5, y + T * 0.68, T * 0.25);
  },

  easel(g, x, y, T, it, W) {
    g.strokeStyle = '#8d6e63';
    g.lineWidth = T * 0.07;
    g.beginPath();
    g.moveTo(x + T * 0.2, y + T * 0.8); g.lineTo(x + T * 0.5, y - T * 1.0);
    g.moveTo(x + T * 0.8, y + T * 0.8); g.lineTo(x + T * 0.5, y - T * 1.0);
    g.stroke();
    rr(g, x + T * 0.12, y - T * 0.85, T * 0.76, T * 0.8, T * 0.04);
    paint(g, '#ffffff', T);
    const k = W.useId === it.uid ? Math.floor(W.time * 2) : 3;
    const blobs = [['#ef5350', 0.3, -0.6], ['#42a5f5', 0.6, -0.45], ['#ffca28', 0.4, -0.3], ['#66bb6a', 0.65, -0.7]];
    blobs.slice(0, 1 + (k % 4)).forEach(([c, bx, by]) => { g.fillStyle = c; g.beginPath(); g.arc(x + T * bx, y + T * by, T * 0.1, 0, Math.PI * 2); g.fill(); });
    emoji(g, '🎨', x + T * 0.75, y + T * 0.55, T * 0.35);
  },

  piano(g, x, y, T, it) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.15, w - T * 0.1, T * 0.75, T * 1.0, it.color || '#3e2723', T, 0.08);
    const ky = y + T * 0.9 - T * 0.65;
    rr(g, x + T * 0.12, ky, w - T * 0.24, T * 0.22, T * 0.03);
    paint(g, '#ffffff', T);
    g.fillStyle = '#212121';
    for (let i = 0; i < 11; i++) if (i % 7 !== 2 && i % 7 !== 6) g.fillRect(x + T * (0.22 + i * 0.15), ky, T * 0.07, T * 0.13);
    emoji(g, '🎵', x + w * 0.75, y - T * 0.65, T * 0.3);
  },

  aquarium(g, x, y, T, it, W) {
    const w = 2 * T;
    box(g, x + T * 0.1, y + T * 0.2, w - T * 0.2, T * 0.7, T * 0.5, '#8d6e63', T, 0.05);
    const top = y + T * 0.2 - T * 0.5;
    rr(g, x + T * 0.1, top - T * 0.95, w - T * 0.2, T * 1.0, T * 0.08);
    g.fillStyle = 'rgba(79,195,247,0.65)'; g.fill();
    g.lineWidth = Math.max(1, T * 0.05); g.strokeStyle = '#90a4ae'; g.stroke();
    g.fillStyle = '#ffe082'; g.fillRect(x + T * 0.12, top - T * 0.12, w - T * 0.24, T * 0.1);
    const fx = (W.time * 0.25) % 1;
    emoji(g, '🐠', x + T * (0.3 + fx * 1.3), top - T * 0.45, T * 0.35);
    emoji(g, '🐟', x + T * (1.6 - fx * 1.2), top - T * 0.7, T * 0.28);
    emoji(g, '🌿', x + T * 0.35, top - T * 0.1, T * 0.3);
  },

  emojiPot(g, x, y, T, it, W) {
    box(g, x + T * 0.28, y + T * 0.4, T * 0.44, T * 0.44, T * 0.38, it.pot || '#e57373', T, 0.15);
    const dry = W.plantWater < 30;
    g.save();
    if (dry) g.globalAlpha = 0.75;
    emoji(g, it.leaf || '🌷', x + T * 0.5, y + T * 0.15, T * (it.size || 0.75));
    g.restore();
  },
  bigplant(g, x, y, T, it, W) { DRAW.emojiPot(g, x, y, T, { pot: '#a1887f', leaf: '🪴', size: 1.15 }, W); },
  cactus(g, x, y, T, it, W) { DRAW.emojiPot(g, x, y, T, { pot: '#ffb74d', leaf: '🌵', size: 0.8 }, W); },
  flowers(g, x, y, T, it, W) { DRAW.emojiPot(g, x, y, T, { pot: '#4fc3f7', leaf: it.leaf || '🌷', size: 0.75 }, W); },
  tree(g, x, y, T) {
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.beginPath(); g.ellipse(x + T * 0.5, y + T * 0.8, T * 0.6, T * 0.2, 0, 0, Math.PI * 2); g.fill();
    emoji(g, '🌳', x + T * 0.5, y + T * 0.95 - T * 1.0, T * 2.0);
  },
  flowerbed(g, x, y, T) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.2, w - T * 0.1, T * 0.65, T * 0.2, '#8d6e63', T, 0.2);
    ['🌷', '🌼', '🌸', '🌻'].forEach((f, i) => emoji(g, f, x + T * (0.3 + i * 0.47), y + T * (0.35 + (i % 2) * 0.1), T * 0.45));
  },
  trampoline(g, x, y, T, it) {
    const cx = x + T;
    const cy = y + T * 0.95;
    g.strokeStyle = '#546e7a'; g.lineWidth = T * 0.08;
    for (const dx of [-0.75, 0.75]) { g.beginPath(); g.moveTo(cx + dx * T, cy); g.lineTo(cx + dx * T, cy + T * 0.6); g.stroke(); }
    g.beginPath(); g.ellipse(cx, cy, T * 0.95, T * 0.6, 0, 0, Math.PI * 2); paint(g, it.color || '#42a5f5', T);
    g.beginPath(); g.ellipse(cx, cy, T * 0.75, T * 0.45, 0, 0, Math.PI * 2); paint(g, '#263238', T, false);
  },
  slide(g, x, y, T) {
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.beginPath(); g.ellipse(x + T, y + T * 1.6, T * 0.9, T * 0.25, 0, 0, Math.PI * 2); g.fill();
    emoji(g, '🛝', x + T, y + T * 1.85, T * 2.1);
  },
  wardrobe(g, x, y, T, it, W) {
    const c = it.color || '#bc8f6a';
    box(g, x + T * 0.06, y + T * 0.15, T * 0.88, T * 0.75, T * 1.75, c, T, 0.06);
    const top = y + T * 0.9 - T * 1.75;
    g.strokeStyle = shade(c, 0.6);
    g.lineWidth = Math.max(1, T * 0.04);
    g.beginPath(); g.moveTo(x + T * 0.5, top + T * 0.1); g.lineTo(x + T * 0.5, y + T * 0.82); g.stroke();
    // espejo
    rr(g, x + T * 0.14, top + T * 0.15, T * 0.3, T * 0.8, T * 0.12);
    g.fillStyle = W.useId === it.uid ? '#e1f5fe' : '#b3e5fc'; g.fill();
    g.strokeStyle = '#ffd54f'; g.lineWidth = T * 0.05; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(x + T * 0.2, top + T * 0.25, T * 0.05, T * 0.4);
    g.fillStyle = '#ffd54f';
    for (const hx of [0.44, 0.56]) { g.beginPath(); g.arc(x + T * hx, top + T * 1.0, T * 0.04, 0, Math.PI * 2); g.fill(); }
    emoji(g, '👗', x + T * 0.72, top + T * 0.55, T * 0.3);
  },
  doghouse(g, x, y, T) {
    box(g, x + T * 0.1, y + T * 0.2, T * 0.8, T * 0.7, T * 0.6, '#ffb74d', T, 0.05);
    g.beginPath(); g.moveTo(x + T * 0.02, y + T * 0.9 - T * 0.6); g.lineTo(x + T * 0.5, y - T * 0.65); g.lineTo(x + T * 0.98, y + T * 0.9 - T * 0.6); g.closePath();
    paint(g, '#e53935', T);
    rr(g, x + T * 0.35, y + T * 0.45, T * 0.3, T * 0.45, T * 0.15); paint(g, '#4e342e', T, false);
  },
});


// ---------- muebles nuevos: Navidad, castillo y casa del árbol ----------
const XCOLS = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab'];
function bulbs(g, T, pts, W, r = 0.055, pal = XCOLS) {
  pts.forEach(([px, py], i) => {
    const lit = (Math.floor(W.time * 2.5) + i) % 3 !== 0;
    const c = pal[i % pal.length];
    if (lit) { g.fillStyle = c + '55'; g.beginPath(); g.arc(px, py, T * r * 2.2, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = lit ? c : shade(c, 0.55);
    g.beginPath(); g.arc(px, py, T * r, 0, Math.PI * 2); g.fill();
  });
}

Object.assign(DRAW, {
  xmastree(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    box(g, x + T * 0.32, y + T * 0.55, T * 0.36, T * 0.3, T * 0.28, '#c62828', T, 0.08);
    const base = y + T * 0.55 - T * 0.2;
    const tiers = [[0.62, 0, 0.78], [0.5, 0.5, 0.72], [0.36, 0.98, 0.64]];
    const pts = [];
    for (const [hw, up, h] of tiers) {
      g.beginPath();
      g.moveTo(cx - T * hw, base - T * up);
      g.quadraticCurveTo(cx, base - T * up + T * 0.16, cx + T * hw, base - T * up);
      g.lineTo(cx + T * 0.04, base - T * (up + h));
      g.lineTo(cx - T * 0.04, base - T * (up + h));
      g.closePath();
      paint(g, '#2e7d32', T);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.beginPath(); g.moveTo(cx - T * 0.02, base - T * (up + h) + T * 0.05); g.lineTo(cx - T * hw * 0.6, base - T * up - T * 0.02); g.lineTo(cx - T * hw * 0.2, base - T * up); g.closePath(); g.fill();
      for (let i = 0; i < 4; i++) {
        const k = (i + 0.5) / 4;
        pts.push([cx - T * hw * 0.85 + T * hw * 1.7 * k, base - T * up + T * 0.05 - Math.sin(k * Math.PI) * T * 0.06 - T * 0.06]);
      }
    }
    // espumillón
    const D = W.treeDeco;
    g.strokeStyle = (D && TREE_TINSEL[D.tinsel]) || '#ffd54f'; g.lineWidth = Math.max(1, T * 0.035);
    g.beginPath(); g.moveTo(cx - T * 0.45, base - T * 0.32); g.quadraticCurveTo(cx, base - T * 0.18, cx + T * 0.4, base - T * 0.55); g.stroke();
    g.beginPath(); g.moveTo(cx - T * 0.32, base - T * 0.85); g.quadraticCurveTo(cx, base - T * 0.72, cx + T * 0.28, base - T * 1.05); g.stroke();
    bulbs(g, T, pts, W, 0.055, (D && TREE_PAL[D.balls]) || XCOLS);
    // estrella (o la punta elegida al decorar)
    const sy = base - T * 1.66;
    const tw = 1 + Math.sin(W.time * 4) * 0.08;
    if (D && D.top && D.top !== 'star' && TREE_TOP[D.top]) emoji(g, TREE_TOP[D.top], cx, sy, T * 0.46 * tw);
    else {
      g.save(); g.translate(cx, sy); g.scale(tw, tw);
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = T * (i % 2 ? 0.09 : 0.21); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); paint(g, '#ffd740', T);
      g.restore();
    }
    if (W.xmasGifts) {
      emoji(g, '🎁', x + T * 0.12, y + T * 0.72, T * 0.42);
      emoji(g, '🎁', x + T * 0.9, y + T * 0.78, T * 0.36);
      emoji(g, '🎁', x + T * 0.52, y + T * 0.95, T * 0.32);
    }
  },
  snowman(g, x, y, T) {
    const cx = x + T * 0.5;
    const balls = [[y + T * 0.45, 0.36], [y - T * 0.12, 0.27], [y - T * 0.56, 0.2]];
    for (const [by, r] of balls) { g.beginPath(); g.arc(cx, by, T * r, 0, Math.PI * 2); paint(g, '#ffffff', T); }
    g.fillStyle = '#263238';
    for (const by of [y - T * 0.2, y - T * 0.05, y + T * 0.35]) { g.beginPath(); g.arc(cx, by, T * 0.035, 0, Math.PI * 2); g.fill(); }
    for (const dx of [-0.07, 0.07]) { g.beginPath(); g.arc(cx + T * dx, y - T * 0.6, T * 0.028, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(cx, y - T * 0.54); g.lineTo(cx + T * 0.2, y - T * 0.5); g.lineTo(cx, y - T * 0.49); g.closePath(); g.fillStyle = '#ff9800'; g.fill();
    rr(g, cx - T * 0.22, y - T * 0.36, T * 0.44, T * 0.09, T * 0.04); paint(g, '#e53935', T, false);
    g.fillStyle = '#e53935'; g.fillRect(cx + T * 0.08, y - T * 0.32, T * 0.08, T * 0.2);
    rr(g, cx - T * 0.2, y - T * 0.76, T * 0.4, T * 0.05, T * 0.02); paint(g, '#212121', T, false);
    rr(g, cx - T * 0.13, y - T * 0.98, T * 0.26, T * 0.24, T * 0.03); paint(g, '#212121', T, false);
    g.strokeStyle = '#6d4c41'; g.lineWidth = T * 0.04;
    g.beginPath(); g.moveTo(cx - T * 0.25, y - T * 0.12); g.lineTo(cx - T * 0.5, y - T * 0.3); g.moveTo(cx + T * 0.25, y - T * 0.12); g.lineTo(cx + T * 0.5, y - T * 0.32); g.stroke();
  },
  fireplace(g, x, y, T, it, W) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.25, w - T * 0.1, T * 0.65, T * 1.3, '#bf6b5c', T, 0.05);
    const top = y + T * 0.9 - T * 1.3;
    // ladrillos
    g.strokeStyle = 'rgba(80,30,20,0.35)'; g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath();
    for (let r = 1; r < 6; r++) { const ly = top + r * T * 0.22; g.moveTo(x + T * 0.07, ly); g.lineTo(x + w - T * 0.07, ly); }
    for (let r = 0; r < 6; r++) for (let k = 0; k < 5; k++) { const lx = x + T * (0.25 + k * 0.4 + (r % 2) * 0.2); g.moveTo(lx, top + r * T * 0.22); g.lineTo(lx, top + (r + 1) * T * 0.22); }
    g.stroke();
    rr(g, x + T * 0.45, y + T * 0.12, T * 1.1, T * 0.78, T * 0.35); paint(g, '#3e2723', T);
    // fuego
    const f = W.time * 6;
    for (const [dx, s, c] of [[-0.22, 0.8, '#ff7043'], [0.2, 0.85, '#ff7043'], [0, 1, '#ffb300'], [0, 0.55, '#fff176']]) {
      const hh = T * 0.5 * s * (1 + Math.sin(f + dx * 9) * 0.12);
      const fx = x + T + dx * T;
      const fy = y + T * 0.82;
      g.beginPath(); g.moveTo(fx - T * 0.16 * s, fy); g.quadraticCurveTo(fx - T * 0.18 * s, fy - hh * 0.6, fx + Math.sin(f) * T * 0.03, fy - hh); g.quadraticCurveTo(fx + T * 0.18 * s, fy - hh * 0.6, fx + T * 0.16 * s, fy); g.closePath();
      g.fillStyle = c; g.fill();
    }
    g.fillStyle = '#5d4037'; g.fillRect(x + T * 0.65, y + T * 0.8, T * 0.7, T * 0.08);
    rr(g, x - T * 0.02, top - T * 0.08, w + T * 0.04, T * 0.14, T * 0.04); paint(g, '#795548', T);
    if (W.xmas) {
      for (const [sx, c] of [[0.45, '#e53935'], [1.55, '#43a047']]) {
        const bx = x + T * sx;
        const by = top + T * 0.06;
        g.beginPath(); g.moveTo(bx - T * 0.1, by); g.lineTo(bx - T * 0.1, by + T * 0.3); g.quadraticCurveTo(bx - T * 0.1, by + T * 0.42, bx + T * 0.08, by + T * 0.42); g.lineTo(bx + T * 0.16, by + T * 0.38); g.lineTo(bx + T * 0.1, by + T * 0.26); g.lineTo(bx + T * 0.1, by); g.closePath();
        paint(g, c, T);
        rr(g, bx - T * 0.13, by - T * 0.02, T * 0.26, T * 0.09, T * 0.03); paint(g, '#ffffff', T, false);
      }
    } else emoji(g, '🕰️', x + T, top - T * 0.25, T * 0.35);
  },
  teddy(g, x, y, T) {
    emoji(g, '🧸', x + T * 0.5, y + T * 0.15, T * 1.25);
  },
  rockinghorse(g, x, y, T, it, W) {
    const rock = W.useId === it.uid ? Math.sin(W.time * 5) * 0.18 : 0;
    g.save();
    g.translate(x + T * 0.5, y + T * 0.75);
    g.rotate(rock);
    g.strokeStyle = '#8d6e63'; g.lineWidth = T * 0.09; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -T * 0.9, T * 0.95, Math.PI * 0.32, Math.PI * 0.68); g.stroke();
    g.lineWidth = T * 0.05;
    g.beginPath(); g.moveTo(-T * 0.22, -T * 0.06); g.lineTo(-T * 0.16, -T * 0.4); g.moveTo(T * 0.22, -T * 0.06); g.lineTo(T * 0.16, -T * 0.4); g.stroke();
    emoji(g, '🐴', 0, -T * 0.62, T * 0.85);
    g.restore();
  },
  throne(g, x, y, T, it) {
    const c = it.color || '#c62828';
    const cx = x + T * 0.5;
    g.beginPath();
    g.moveTo(x + T * 0.12, y + T * 0.2); g.lineTo(x + T * 0.12, y - T * 0.9);
    g.quadraticCurveTo(cx, y - T * 1.55, x + T * 0.88, y - T * 0.9); g.lineTo(x + T * 0.88, y + T * 0.2); g.closePath();
    paint(g, '#ffca28', T);
    g.beginPath();
    g.moveTo(x + T * 0.22, y + T * 0.1); g.lineTo(x + T * 0.22, y - T * 0.82);
    g.quadraticCurveTo(cx, y - T * 1.35, x + T * 0.78, y - T * 0.82); g.lineTo(x + T * 0.78, y + T * 0.1); g.closePath();
    paint(g, c, T, false);
    emoji(g, '👑', cx, y - T * 1.4, T * 0.34);
    g.fillStyle = '#ffe082';
    for (const [dx, dy] of [[0.5, -0.9], [0.35, -0.55], [0.65, -0.55]]) { g.beginPath(); g.arc(x + T * dx, y + T * dy, T * 0.035, 0, Math.PI * 2); g.fill(); }
    box(g, x + T * 0.08, y + T * 0.32, T * 0.84, T * 0.58, T * 0.36, '#ffca28', T, 0.1);
    rr(g, x + T * 0.14, y - T * 0.05, T * 0.72, T * 0.4, T * 0.14); paint(g, c, T);
    for (const sx of [x + T * 0.02, x + T * 0.78]) box(g, sx, y + T * 0.12, T * 0.2, T * 0.78, T * 0.5, '#ffb300', T, 0.12);
  },
  candelabra(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    g.beginPath(); g.ellipse(cx, y + T * 0.72, T * 0.24, T * 0.09, 0, 0, Math.PI * 2); paint(g, '#ffb300', T);
    g.fillStyle = '#ffb300';
    g.fillRect(cx - T * 0.04, y - T * 0.6, T * 0.08, T * 1.32);
    g.strokeStyle = '#ffb300'; g.lineWidth = T * 0.06;
    g.beginPath(); g.moveTo(cx - T * 0.3, y - T * 0.9); g.quadraticCurveTo(cx - T * 0.3, y - T * 0.6, cx, y - T * 0.6); g.quadraticCurveTo(cx + T * 0.3, y - T * 0.6, cx + T * 0.3, y - T * 0.9); g.stroke();
    for (const dx of [-0.3, 0, 0.3]) {
      const tx = cx + T * dx;
      const ty = y - T * (dx === 0 ? 1.15 : 0.9);
      if (dx === 0) { g.fillStyle = '#ffb300'; g.fillRect(cx - T * 0.03, y - T * 0.9, T * 0.06, T * 0.3); }
      rr(g, tx - T * 0.05, ty - T * 0.22, T * 0.1, T * 0.22, T * 0.02); paint(g, '#fffde7', T, false);
      if (W.lights) {
        const fl = 1 + Math.sin(W.time * 9 + dx * 7) * 0.15;
        g.fillStyle = 'rgba(255,213,79,0.35)'; g.beginPath(); g.arc(tx, ty - T * 0.3, T * 0.16, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ff9800'; g.beginPath(); g.ellipse(tx, ty - T * 0.29, T * 0.04, T * 0.08 * fl, 0, 0, Math.PI * 2); g.fill();
      }
    }
  },
  telescope(g, x, y, T) {
    const cx = x + T * 0.5;
    g.strokeStyle = '#5d4037'; g.lineWidth = T * 0.05; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, y - T * 0.25); g.lineTo(cx - T * 0.3, y + T * 0.75); g.moveTo(cx, y - T * 0.25); g.lineTo(cx + T * 0.3, y + T * 0.75); g.moveTo(cx, y - T * 0.25); g.lineTo(cx, y + T * 0.6); g.stroke();
    g.save(); g.translate(cx, y - T * 0.35); g.rotate(-0.55);
    rr(g, -T * 0.45, -T * 0.11, T * 0.9, T * 0.22, T * 0.06); paint(g, '#3949ab', T);
    rr(g, T * 0.38, -T * 0.15, T * 0.16, T * 0.3, T * 0.05); paint(g, '#ffca28', T);
    rr(g, -T * 0.52, -T * 0.07, T * 0.1, T * 0.14, T * 0.03); paint(g, '#212121', T, false);
    g.restore();
  },
  hammock(g, x, y, T, it) {
    const c = it.color || '#ef5350';
    for (const px of [x + T * 0.12, x + T * 1.88]) { g.fillStyle = '#8d6e63'; rr(g, px - T * 0.06, y - T * 0.6, T * 0.12, T * 1.35, T * 0.04); paint(g, '#8d6e63', T); }
    g.beginPath();
    g.moveTo(x + T * 0.12, y - T * 0.35);
    g.quadraticCurveTo(x + T, y + T * 0.65, x + T * 1.88, y - T * 0.35);
    g.quadraticCurveTo(x + T, y + T * 0.25, x + T * 0.12, y - T * 0.35);
    g.closePath();
    paint(g, c, T);
    g.save(); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 6; i++) g.fillRect(x + T * (0.3 + i * 0.28), y - T * 0.5, T * 0.1, T * 1.2);
    g.restore();
  },
  chest(g, x, y, T, it, W) {
    const open = W.useId === it.uid;
    box(g, x + T * 0.1, y + T * 0.3, T * 0.8, T * 0.6, T * 0.42, '#8d5524', T, 0.06);
    const top = y + T * 0.3 - T * 0.42;
    if (open) {
      g.fillStyle = 'rgba(255,215,64,0.5)'; g.beginPath(); g.arc(x + T * 0.5, top, T * 0.4, Math.PI, 0); g.fill();
      emoji(g, '🪙', x + T * 0.35, top - T * 0.05, T * 0.25); emoji(g, '💎', x + T * 0.62, top - T * 0.08, T * 0.25);
      rr(g, x + T * 0.1, top - T * 0.55, T * 0.8, T * 0.4, T * 0.15); paint(g, '#a0522d', T);
    } else {
      g.beginPath(); g.moveTo(x + T * 0.1, top + T * 0.12); g.quadraticCurveTo(x + T * 0.5, top - T * 0.32, x + T * 0.9, top + T * 0.12); g.closePath(); paint(g, '#a0522d', T);
    }
    g.fillStyle = '#ffca28';
    g.fillRect(x + T * 0.22, y + T * 0.3 - T * 0.42, T * 0.06, T * 0.6);
    g.fillRect(x + T * 0.72, y + T * 0.3 - T * 0.42, T * 0.06, T * 0.6);
    rr(g, x + T * 0.43, y + T * 0.38, T * 0.14, T * 0.16, T * 0.03); paint(g, '#ffca28', T);
  },
});

// ---------- versión mejorada: madera, telas, brillos y detalles ----------
function lg(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
function fr(g, x, y, w, h, r, fill, line, lw) {
  rr(g, x, y, w, h, r);
  LAST = null;
  g.fillStyle = fill;
  g.fill();
  if (line) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); }
}
function glint(g, x0, y0, x1, y1, T, a = 0.5) {
  g.strokeStyle = `rgba(255,255,255,${a})`;
  g.lineWidth = Math.max(1, T * 0.035);
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
// vetas de madera dentro de un rectángulo
function grain(g, x, y, w, h, T, seed = 1, a = 0.16) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.strokeStyle = `rgba(80,45,20,${a})`;
  g.lineWidth = Math.max(0.6, T * 0.018);
  const n = Math.max(2, Math.round(h / (T * 0.12)));
  for (let i = 0; i < n; i++) {
    const yy = y + ((i + 0.5) / n) * h;
    const k = Math.sin(seed * 12.9 + i * 3.7);
    g.beginPath();
    g.moveTo(x, yy);
    g.bezierCurveTo(x + w * 0.3, yy + k * T * 0.04, x + w * 0.6, yy - k * T * 0.05, x + w, yy + k * T * 0.02);
    g.stroke();
  }
  g.restore();
}
function knob(g, x, y, T, c = '#ffd54f') {
  g.beginPath(); g.arc(x, y, T * 0.045, 0, Math.PI * 2);
  g.fillStyle = c; g.fill();
  g.lineWidth = Math.max(1, T * 0.02); g.strokeStyle = shade(c, 0.55); g.stroke();
}
function pillow(g, x, y, w, h, T, c) {
  fr(g, x, y, w, h, h * 0.45, lg(g, 0, y, 0, y + h, [[0, shade(c, 1.12)], [1, shade(c, 0.92)]]), shade(c, 0.6), Math.max(1, T * 0.03));
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = Math.max(1, T * 0.025);
  g.beginPath(); g.moveTo(x + w * 0.2, y + h * 0.55); g.quadraticCurveTo(x + w * 0.5, y + h * 0.7, x + w * 0.8, y + h * 0.55); g.stroke();
}

Object.assign(DRAW, {
  bed(g, x, y, T, it, W) {
    const w = 2 * T;
    const d = 3 * T;
    const wood = it.color2 || '#b98a5e';
    const c = it.color || '#7986cb';
    // cabecero de madera con dos paneles
    fr(g, x + T * 0.05, y - T * 0.95, w - T * 0.1, T * 1.08, T * 0.32, lg(g, 0, y - T * 0.95, 0, y + T * 0.1, [[0, shade(wood, 1.15)], [1, shade(wood, 0.85)]]), shade(wood, 0.5), Math.max(1, T * 0.035));
    for (const px of [x + T * 0.22, x + T * 1.04]) {
      fr(g, px, y - T * 0.78, T * 0.74, T * 0.62, T * 0.18, shade(wood, 0.9), shade(wood, 0.6), Math.max(1, T * 0.02));
      grain(g, px, y - T * 0.78, T * 0.74, T * 0.62, T, px);
    }
    box(g, x + T * 0.08, y + T * 0.1, w - T * 0.16, d - T * 0.2, T * 0.35, wood, T);
    // colchón
    fr(g, x + T * 0.15, y - T * 0.25, w - T * 0.3, d - T * 0.45, T * 0.2, lg(g, 0, y - T * 0.25, 0, y + d, [[0, '#ffffff'], [1, '#eef1f6']]), '#c5cad6', Math.max(1, T * 0.03));
    // dos almohadas
    const sleeper = W.hideId === it.uid;
    pillow(g, x + T * 0.24, y - T * 0.14, T * 0.7, T * 0.5, T, '#fffaf0');
    pillow(g, x + T * 1.06, y - T * 0.14, T * 0.7, T * 0.5, T, '#fffaf0');
    if (sleeper) W.drawHead(g, x + w / 2, y + T * 0.18, T * 0.34);
    // manta con el embozo doblado y dibujo
    const top = sleeper ? y + T * 0.45 : y + T * 0.75;
    const bot = y + d - T * 0.5;
    fr(g, x + T * 0.12, top, w - T * 0.24, bot - top, T * 0.16, lg(g, x, 0, x + w, 0, [[0, shade(c, 1.12)], [0.5, c], [1, shade(c, 0.86)]]), shade(c, 0.55), Math.max(1, T * 0.035));
    g.save();
    rr(g, x + T * 0.12, top, w - T * 0.24, bot - top, T * 0.16); g.clip();
    LAST = null;
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + T * (0.35 + j * 0.44 + (i % 2) * 0.22), top + T * (0.45 + i * 0.32), T * 0.06, 0, Math.PI * 2); g.fill(); }
    // arrugas suaves
    g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = Math.max(1, T * 0.03);
    g.beginPath(); g.moveTo(x + T * 0.4, top + T * 0.5); g.quadraticCurveTo(x + T * 0.7, top + T * 1.1, x + T * 0.55, bot - T * 0.1); g.stroke();
    g.restore();
    // embozo
    fr(g, x + T * 0.1, top - T * 0.04, w - T * 0.2, T * 0.26, T * 0.12, shade(c, 1.35), shade(c, 0.6), Math.max(1, T * 0.03));
    // la manta cae por delante
    fr(g, x + T * 0.1, bot - T * 0.12, w - T * 0.2, T * 0.32, T * 0.1, shade(c, 0.82), shade(c, 0.5), Math.max(1, T * 0.03));
    if (sleeper) {
      const z = (W.time * 0.8) % 1;
      g.globalAlpha = 1 - z;
      emoji(g, '💤', x + w * 0.85, y - T * 0.3 - z * T * 0.8, T * 0.6);
      g.globalAlpha = 1;
    }
  },

  nightstand(g, x, y, T, it, W) {
    const wood = '#c49064';
    box(g, x + T * 0.1, y + T * 0.1, T * 0.8, T * 0.8, T * 0.55, wood, T);
    grain(g, x + T * 0.12, y + T * 0.1 + T * 0.8 - T * 0.53, T * 0.76, T * 0.5, T, 3);
    g.strokeStyle = shade(wood, 0.6); g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath(); g.moveTo(x + T * 0.12, y + T * 0.65); g.lineTo(x + T * 0.88, y + T * 0.65); g.stroke();
    knob(g, x + T * 0.5, y + T * 0.55, T);
    knob(g, x + T * 0.5, y + T * 0.78, T);
    // libro y lámpara
    fr(g, x + T * 0.56, y - T * 0.38, T * 0.28, T * 0.08, T * 0.02, '#ef5350', '#8e2b2b', Math.max(1, T * 0.015));
    const lx = x + T * 0.4;
    const ly = y - T * 0.4;
    g.beginPath(); g.ellipse(lx, ly, T * 0.13, T * 0.05, 0, 0, Math.PI * 2); g.fillStyle = '#8d6e63'; g.fill();
    g.fillStyle = '#6d4c41'; g.fillRect(lx - T * 0.03, ly - T * 0.32, T * 0.06, T * 0.32);
    const on = W.lights && W.darkness > 0.15;
    if (on) { g.fillStyle = 'rgba(255,224,130,0.35)'; g.beginPath(); g.arc(lx, ly - T * 0.45, T * 0.45, 0, Math.PI * 2); g.fill(); }
    g.beginPath();
    g.moveTo(lx - T * 0.27, ly - T * 0.28); g.lineTo(lx + T * 0.27, ly - T * 0.28);
    g.lineTo(lx + T * 0.17, ly - T * 0.66); g.lineTo(lx - T * 0.17, ly - T * 0.66); g.closePath();
    g.fillStyle = lg(g, 0, ly - T * 0.66, 0, ly - T * 0.28, on ? [[0, '#fff59d'], [1, '#ffe082']] : [[0, '#fff3e0'], [1, '#ffcc80']]);
    g.fill(); g.lineWidth = Math.max(1, T * 0.03); g.strokeStyle = '#c49000'; g.stroke();
  },

  floorlamp(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    g.beginPath(); g.ellipse(cx, y + T * 0.7, T * 0.25, T * 0.1, 0, 0, Math.PI * 2); g.fillStyle = '#5d4037'; g.fill();
    g.fillStyle = lg(g, cx - T * 0.05, 0, cx + T * 0.05, 0, [[0, '#8d6e63'], [1, '#4e342e']]);
    g.fillRect(cx - T * 0.04, y - T * 0.9, T * 0.08, T * 1.6);
    const on = W.lights && W.darkness > 0.15;
    if (on) { g.fillStyle = 'rgba(255,224,130,0.35)'; g.beginPath(); g.arc(cx, y - T * 1.05, T * 0.6, 0, Math.PI * 2); g.fill(); }
    g.beginPath();
    g.moveTo(cx - T * 0.36, y - T * 0.8); g.lineTo(cx + T * 0.36, y - T * 0.8);
    g.lineTo(cx + T * 0.22, y - T * 1.32); g.lineTo(cx - T * 0.22, y - T * 1.32); g.closePath();
    g.fillStyle = lg(g, 0, y - T * 1.32, 0, y - T * 0.8, on ? [[0, '#fff9c4'], [1, '#ffe082']] : [[0, '#fff3e0'], [1, '#ffcc80']]);
    g.fill(); g.lineWidth = Math.max(1, T * 0.03); g.strokeStyle = '#c49000'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = Math.max(1, T * 0.025);
    g.beginPath(); g.moveTo(cx - T * 0.12, y - T * 1.26); g.lineTo(cx - T * 0.2, y - T * 0.86); g.stroke();
  },

  bookshelf(g, x, y, T) {
    const w = 2 * T;
    const wood = '#a87b55';
    box(g, x + T * 0.05, y + T * 0.2, w - T * 0.1, T * 0.7, T * 1.7, wood, T, 0.05);
    const front = y + T * 0.9 - T * 1.7;
    // fondo de las baldas
    fr(g, x + T * 0.13, front + T * 0.1, w - T * 0.26, T * 1.5, T * 0.04, shade(wood, 0.62), null);
    const cols = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043', '#26c6da', '#8d6e63', '#ec407a'];
    for (let s = 0; s < 3; s++) {
      const sy = front + T * 0.1 + (s + 1) * T * 0.5;
      let bx = x + T * 0.16;
      let k = s * 4 + 1;
      while (bx < x + w - T * 0.32) {
        const bw = T * (0.09 + ((k * 7) % 4) * 0.025);
        const bh = T * (0.3 + ((k * 5) % 4) * 0.03);
        const cc = cols[k % cols.length];
        if (k % 11 === 5) {
          // libro tumbado
          fr(g, bx, sy - T * 0.1, T * 0.32, T * 0.09, T * 0.015, cc, shade(cc, 0.6), 1);
          bx += T * 0.35;
        } else {
          fr(g, bx, sy - T * 0.06 - bh, bw, bh, T * 0.015, lg(g, bx, 0, bx + bw, 0, [[0, shade(cc, 1.15)], [1, shade(cc, 0.85)]]), shade(cc, 0.55), 1);
          g.fillStyle = 'rgba(255,255,255,0.55)';
          g.fillRect(bx + bw * 0.15, sy - T * 0.06 - bh * 0.8, bw * 0.7, Math.max(1, T * 0.02));
          bx += bw + T * 0.02;
        }
        k++;
      }
      // balda
      fr(g, x + T * 0.1, sy - T * 0.06, w - T * 0.2, T * 0.08, T * 0.02, shade(wood, 1.05), shade(wood, 0.55), 1);
    }
    // planta encima
    const px = x + w - T * 0.35;
    const py = y + T * 0.2 - T * 1.7 + T * 0.25;
    fr(g, px - T * 0.11, py - T * 0.14, T * 0.22, T * 0.18, T * 0.04, '#e57373', '#8e3b3b', 1);
    g.fillStyle = '#43a047';
    for (const a of [-0.8, -0.3, 0.2, 0.7]) { g.save(); g.translate(px, py - T * 0.12); g.rotate(a); g.beginPath(); g.ellipse(0, -T * 0.14, T * 0.06, T * 0.15, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  },

  sofa(g, x, y, T, it) {
    const w = 3 * T;
    const c = it.color || '#4db6ac';
    // patas
    g.fillStyle = '#5d4037';
    for (const lx of [x + T * 0.25, x + w - T * 0.35]) g.fillRect(lx, y + T * 0.85, T * 0.1, T * 0.1);
    // respaldo
    fr(g, x + T * 0.1, y - T * 0.78, w - T * 0.2, T * 1.1, T * 0.32, lg(g, 0, y - T * 0.78, 0, y + T * 0.3, [[0, shade(c, 1.05)], [1, shade(c, 0.78)]]), shade(c, 0.5), Math.max(1, T * 0.035));
    // botones del capitoné
    g.fillStyle = shade(c, 0.6);
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + T * (0.5 + i * 0.5), y - T * 0.5, T * 0.035, 0, Math.PI * 2); g.fill(); }
    // cojines del respaldo
    for (let i = 0; i < 3; i++) {
      const bx = x + T * (0.26 + i * 0.84);
      fr(g, bx, y - T * 0.62, T * 0.8, T * 0.62, T * 0.22, lg(g, 0, y - T * 0.62, 0, y, [[0, shade(c, 1.18)], [1, shade(c, 0.95)]]), shade(c, 0.55), Math.max(1, T * 0.03));
    }
    // asientos
    box(g, x + T * 0.15, y + T * 0.3, w - T * 0.3, T * 0.62, T * 0.36, c, T, 0.15);
    g.strokeStyle = shade(c, 0.6); g.lineWidth = Math.max(1, T * 0.03);
    g.beginPath();
    for (const sx of [x + T * 1.07, x + T * 1.93]) { g.moveTo(sx, y + T * 0.3 - T * 0.34); g.lineTo(sx, y + T * 0.92 - T * 0.36); }
    g.stroke();
    // reposabrazos redondeados
    for (const sx of [x, x + w - T * 0.34]) {
      box(g, sx, y + T * 0.02, T * 0.34, T * 0.92, T * 0.55, shade(c, 0.95), T, 0.17);
    }
    // cojín decorativo
    const pc = shade(c, 0.6) === c ? '#ffffff' : '#fff3e0';
    g.save(); g.translate(x + T * 0.62, y - T * 0.12); g.rotate(-0.2);
    fr(g, -T * 0.22, -T * 0.2, T * 0.44, T * 0.4, T * 0.14, pc, '#bcaaa4', Math.max(1, T * 0.025));
    g.fillStyle = shade(c, 1.2); g.beginPath(); g.arc(0, 0, T * 0.08, 0, Math.PI * 2); g.fill();
    g.restore();
  },

  armchair(g, x, y, T, it) {
    const c = it.color || '#ffb74d';
    g.fillStyle = '#5d4037';
    for (const lx of [x + T * 0.18, x + T * 0.74]) g.fillRect(lx, y + T * 0.84, T * 0.08, T * 0.1);
    fr(g, x + T * 0.1, y - T * 0.62, T * 0.8, T * 0.94, T * 0.3, lg(g, 0, y - T * 0.62, 0, y + T * 0.3, [[0, shade(c, 1.1)], [1, shade(c, 0.78)]]), shade(c, 0.5), Math.max(1, T * 0.035));
    fr(g, x + T * 0.22, y - T * 0.48, T * 0.56, T * 0.5, T * 0.2, shade(c, 1.12), shade(c, 0.6), Math.max(1, T * 0.025));
    box(g, x + T * 0.12, y + T * 0.3, T * 0.76, T * 0.6, T * 0.32, c, T, 0.15);
    for (const sx of [x + T * 0.02, x + T * 0.76]) box(g, sx, y + T * 0.1, T * 0.22, T * 0.8, T * 0.5, shade(c, 0.95), T, 0.15);
  },

  tv(g, x, y, T, it, W) {
    const w = 3 * T;
    const wood = '#8d6e63';
    const on = W.tvId === it.uid;
    // mueble de la tele con puertas
    box(g, x + T * 0.2, y + T * 0.2, w - T * 0.4, T * 0.62, T * 0.48, wood, T, 0.06);
    const fy = y + T * 0.82 - T * 0.46;
    for (let i = 0; i < 3; i++) {
      const dx = x + T * (0.3 + i * 0.82);
      fr(g, dx, fy + T * 0.04, T * 0.76, T * 0.36, T * 0.04, shade(wood, 1.06), shade(wood, 0.6), 1);
      knob(g, dx + T * 0.38, fy + T * 0.22, T, '#d7ccc8');
    }
    // luz de la pantalla (la tele mira al sofá)
    const tx = x + T * 0.5;
    const tw = w - T * 1.0;
    if (on) {
      const hue = (W.time * 40) % 360;
      const fl = 0.35 + Math.sin(W.time * 9) * 0.06 + Math.sin(W.time * 23) * 0.04;
      const gr = g.createRadialGradient(x + w / 2, y - T * 1.2, T * 0.2, x + w / 2, y - T * 1.2, T * 1.6);
      gr.addColorStop(0, `hsla(${hue},85%,72%,${fl})`);
      gr.addColorStop(1, `hsla(${hue},85%,72%,0)`);
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x + w / 2, y - T * 1.2, T * 1.7, T * 1.1, 0, 0, Math.PI * 2); g.fill();
    }
    // tele plana de espaldas, con su pie
    fr(g, x + w / 2 - T * 0.3, y - T * 0.3, T * 0.6, T * 0.12, T * 0.04, '#37474f', '#1c262b', 1);
    g.fillStyle = '#37474f'; g.fillRect(x + w / 2 - T * 0.05, y - T * 0.45, T * 0.1, T * 0.18);
    fr(g, tx, y - T * 1.28, tw, T * 0.88, T * 0.07, lg(g, 0, y - T * 1.28, 0, y - T * 0.4, [[0, '#455a64'], [1, '#263238']]), '#1c262b', Math.max(1, T * 0.035));
    // rejilla de la parte de atrás
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = Math.max(1, T * 0.02);
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(tx + tw * 0.32 + i * T * 0.12, y - T * 1.08); g.lineTo(tx + tw * 0.32 + i * T * 0.12, y - T * 0.7); g.stroke(); }
    // borde iluminado si está encendida
    if (on) {
      const hue = (W.time * 40) % 360;
      g.strokeStyle = `hsla(${hue},90%,75%,0.9)`; g.lineWidth = Math.max(1, T * 0.04);
      g.beginPath(); g.moveTo(tx + T * 0.1, y - T * 1.28); g.lineTo(tx + tw - T * 0.1, y - T * 1.28); g.stroke();
    }
    g.fillStyle = on ? '#69f0ae' : '#ef5350';
    g.beginPath(); g.arc(tx + tw - T * 0.14, y - T * 0.5, T * 0.035, 0, Math.PI * 2); g.fill();
  },

  rug(g, x, y, T, it) {
    const c = it.color || '#f48fb1';
    const m = T * 0.15;
    const S = 3 * T - 2 * m;
    // flecos
    g.strokeStyle = shade(c, 1.3); g.lineWidth = Math.max(1, T * 0.025);
    for (let i = 0; i < 14; i++) {
      const fx = x + m + T * 0.15 + (i * (S - T * 0.3)) / 13;
      g.beginPath(); g.moveTo(fx, y + m); g.lineTo(fx, y + m - T * 0.1); g.moveTo(fx, y + m + S); g.lineTo(fx, y + m + S + T * 0.1); g.stroke();
    }
    fr(g, x + m, y + m, S, S, T * 0.12, c, null);
    fr(g, x + m * 1.8, y + m * 1.8, S - m * 1.6, S - m * 1.6, T * 0.1, shade(c, 1.25), null);
    fr(g, x + m * 2.6, y + m * 2.6, S - m * 3.2, S - m * 3.2, T * 0.08, c, null);
    // medallón central
    const cx = x + 1.5 * T;
    const cy = y + 1.5 * T;
    g.fillStyle = shade(c, 1.3);
    g.beginPath(); g.moveTo(cx, cy - T * 0.75); g.lineTo(cx + T * 0.75, cy); g.lineTo(cx, cy + T * 0.75); g.lineTo(cx - T * 0.75, cy); g.closePath(); g.fill();
    g.fillStyle = shade(c, 0.85);
    g.beginPath(); g.moveTo(cx, cy - T * 0.45); g.lineTo(cx + T * 0.45, cy); g.lineTo(cx, cy + T * 0.45); g.lineTo(cx - T * 0.45, cy); g.closePath(); g.fill();
    g.fillStyle = shade(c, 1.4);
    g.beginPath(); g.arc(cx, cy, T * 0.14, 0, Math.PI * 2); g.fill();
    g.fillStyle = shade(c, 1.3);
    for (const [dx, dy] of [[0.7, 0.7], [2.3, 0.7], [0.7, 2.3], [2.3, 2.3]]) { g.beginPath(); g.arc(x + dx * T, y + dy * T, T * 0.1, 0, Math.PI * 2); g.fill(); }
  },

  fridge(g, x, y, T) {
    const c = '#eef2f5';
    box(g, x + T * 0.12, y + T * 0.1, T * 0.8, T * 0.8, T * 1.6, c, T, 0.12);
    const top = y + T * 0.9 - T * 1.6;
    // puertas
    g.strokeStyle = '#90a4ae'; g.lineWidth = Math.max(1, T * 0.03);
    g.beginPath(); g.moveTo(x + T * 0.14, top + T * 0.55); g.lineTo(x + T * 0.9, top + T * 0.55); g.stroke();
    fr(g, x + T * 0.2, top + T * 0.12, T * 0.05, T * 0.32, T * 0.025, '#b0bec5', '#78909c', 1);
    fr(g, x + T * 0.2, top + T * 0.66, T * 0.05, T * 0.45, T * 0.025, '#b0bec5', '#78909c', 1);
    // brillo
    glint(g, x + T * 0.78, top + T * 0.12, x + T * 0.78, top + T * 0.45, T, 0.8);
    // imanes y un dibujo
    fr(g, x + T * 0.42, top + T * 0.68, T * 0.3, T * 0.26, T * 0.02, '#ffffff', '#cfd8dc', 1);
    g.fillStyle = '#ffca28'; g.beginPath(); g.arc(x + T * 0.52, top + T * 0.77, T * 0.05, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#66bb6a'; g.lineWidth = Math.max(1, T * 0.02); g.beginPath(); g.moveTo(x + T * 0.45, top + T * 0.9); g.lineTo(x + T * 0.69, top + T * 0.9); g.stroke();
    for (const [mx, my, mc] of [[0.57, 0.68, '#ef5350'], [0.5, 0.25, '#42a5f5'], [0.7, 0.3, '#ab47bc']]) { g.fillStyle = mc; g.beginPath(); g.arc(x + T * mx, top + T * my, T * 0.04, 0, Math.PI * 2); g.fill(); }
  },

  stove(g, x, y, T, it, W) {
    const on = W.useId === it.uid;
    box(g, x + T * 0.08, y + T * 0.1, T * 0.84, T * 0.8, T * 0.75, '#fafafa', T, 0.08);
    const top = y + T * 0.1 - T * 0.75;
    // placa negra
    fr(g, x + T * 0.13, top + T * 0.06, T * 0.74, T * 0.68, T * 0.06, lg(g, 0, top, 0, top + T * 0.75, [[0, '#37474f'], [1, '#263238']]), '#1c262b', 1);
    for (const [dx, dy] of [[0.32, 0.25], [0.68, 0.25], [0.32, 0.56], [0.68, 0.56]]) {
      const bx = x + T * dx;
      const by = top + T * dy;
      if (on) { g.fillStyle = 'rgba(255,112,67,0.45)'; g.beginPath(); g.arc(bx, by, T * 0.15, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = on ? '#ff7043' : '#607d8b'; g.lineWidth = Math.max(1, T * 0.03);
      g.beginPath(); g.arc(bx, by, T * 0.1, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(bx, by, T * 0.05, 0, Math.PI * 2); g.stroke();
    }
    // horno con cristal y mandos
    const fy = y + T * 0.9 - T * 0.73;
    for (let i = 0; i < 4; i++) knob(g, x + T * (0.24 + i * 0.17), fy + T * 0.08, T, '#90a4ae');
    fr(g, x + T * 0.18, fy + T * 0.2, T * 0.64, T * 0.42, T * 0.05, on ? lg(g, 0, fy, 0, fy + T * 0.6, [[0, '#ff8a65'], [1, '#bf360c']]) : '#263238', '#1c262b', 1);
    glint(g, x + T * 0.25, fy + T * 0.26, x + T * 0.4, fy + T * 0.26, T, 0.35);
    if (on) {
      // olla con tapa que bota y vapor
      const bob = Math.abs(Math.sin(W.time * 7)) * T * 0.03;
      box(g, x + T * 0.18, top + T * 0.45, T * 0.6, T * 0.32, T * 0.28, '#b0bec5', T, 0.15);
      g.beginPath(); g.ellipse(x + T * 0.48, top + T * 0.17 - bob, T * 0.31, T * 0.1, 0, 0, Math.PI * 2);
      g.fillStyle = '#cfd8dc'; g.fill(); g.strokeStyle = '#78909c'; g.lineWidth = 1; g.stroke();
      knob(g, x + T * 0.48, top + T * 0.12 - bob, T, '#455a64');
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 4; i++) {
        const k = (W.time * 0.7 + i / 4) % 1;
        g.globalAlpha = (1 - k) * 0.8;
        g.beginPath(); g.arc(x + T * (0.35 + i * 0.1) + Math.sin(k * 6 + i) * T * 0.05, top - k * T * 0.9, T * (0.07 + k * 0.1), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }
  },

  sink(g, x, y, T, it, W) {
    box(g, x + T * 0.08, y + T * 0.1, T * 0.84, T * 0.8, T * 0.75, '#ffffff', T, 0.08);
    const top = y + T * 0.1 - T * 0.75;
    // encimera de madera clara
    fr(g, x + T * 0.08, top, T * 0.84, T * 0.8, T * 0.08, lg(g, 0, top, 0, top + T * 0.8, [[0, '#e0c9a6'], [1, '#cdb089']]), '#9c7c52', Math.max(1, T * 0.03));
    // pila
    fr(g, x + T * 0.2, top + T * 0.2, T * 0.6, T * 0.44, T * 0.13, lg(g, 0, top + T * 0.2, 0, top + T * 0.64, [[0, '#90a4ae'], [1, '#cfd8dc']]), '#607d8b', Math.max(1, T * 0.03));
    // grifo
    g.strokeStyle = '#90a4ae'; g.lineWidth = T * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + T * 0.5, top + T * 0.12); g.quadraticCurveTo(x + T * 0.5, top - T * 0.08, x + T * 0.5, top + T * 0.02); g.stroke();
    g.beginPath(); g.moveTo(x + T * 0.5, top + T * 0.1); g.lineTo(x + T * 0.5, top - T * 0.06); g.quadraticCurveTo(x + T * 0.5, top - T * 0.14, x + T * 0.6, top - T * 0.12); g.lineTo(x + T * 0.6, top + T * 0.02); g.stroke();
    // puertas del mueble
    const fy = y + T * 0.9 - T * 0.73;
    for (const dx of [0.14, 0.52]) fr(g, x + T * dx, fy + T * 0.08, T * 0.34, T * 0.56, T * 0.04, '#f5f5f5', '#b0bec5', 1);
    knob(g, x + T * 0.43, fy + T * 0.3, T, '#90a4ae'); knob(g, x + T * 0.57, fy + T * 0.3, T, '#90a4ae');
    if (W.useId === it.uid) {
      g.fillStyle = 'rgba(79,195,247,0.85)';
      g.fillRect(x + T * 0.585, top + T * 0.02, T * 0.03, T * 0.3);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + T * (0.4 + i * 0.12), top + T * (0.42 + (i % 2) * 0.08), T * 0.05, 0, Math.PI * 2); g.fill(); }
    }
  },

  table(g, x, y, T, it, W) {
    const w = 2 * T;
    const wood = '#d2a06b';
    g.fillStyle = shade(wood, 0.6);
    for (const lx of [x + T * 0.2, x + w - T * 0.3]) g.fillRect(lx, y + T * 0.2, T * 0.1, T * 0.65);
    box(g, x + T * 0.05, y + T * 0.15, w - T * 0.1, T * 0.7, T * 0.12, wood, T, 0.1);
    const top = y + T * 0.15 - T * 0.12;
    grain(g, x + T * 0.1, top + T * 0.04, w - T * 0.2, T * 0.62, T, 7, 0.12);
    // mantelitos
    for (const px of [x + T * 0.5, x + T * 1.5]) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(px, top + T * 0.36, T * 0.26, T * 0.18, 0, 0, Math.PI * 2); g.fill(); }
    if (W.plate && W.plate.id === it.uid) {
      g.beginPath(); g.ellipse(x + T * 0.5, top + T * 0.35, T * 0.3, T * 0.2, 0, 0, Math.PI * 2);
      paint(g, '#ffffff', T);
      emoji(g, W.plate.food, x + T * 0.5, top + T * 0.3, T * 0.38);
    } else {
      // jarrón con flores
      fr(g, x + w / 2 - T * 0.08, top + T * 0.12, T * 0.16, T * 0.22, T * 0.05, '#4fc3f7', '#1e88e5', 1);
      emoji(g, '🌼', x + w / 2, top + T * 0.08, T * 0.3);
    }
  },

  chair(g, x, y, T, it) {
    const c = it.color || '#a1887f';
    const wood = '#b98a5e';
    // respaldo de barrotes
    fr(g, x + T * 0.2, y - T * 0.72, T * 0.6, T * 0.16, T * 0.07, wood, shade(wood, 0.55), Math.max(1, T * 0.025));
    g.fillStyle = shade(wood, 0.9);
    for (const bx of [0.24, 0.42, 0.58, 0.72]) g.fillRect(x + T * bx, y - T * 0.58, T * 0.05, T * 0.72);
    g.fillStyle = shade(wood, 0.7);
    g.fillRect(x + T * 0.22, y + T * 0.55, T * 0.07, T * 0.35);
    g.fillRect(x + T * 0.71, y + T * 0.55, T * 0.07, T * 0.35);
    box(g, x + T * 0.15, y + T * 0.2, T * 0.7, T * 0.55, T * 0.12, wood, T, 0.12);
    // cojín
    fr(g, x + T * 0.2, y + T * 0.08 - T * 0.06, T * 0.6, T * 0.46, T * 0.14, lg(g, 0, y, 0, y + T * 0.5, [[0, shade(c, 1.15)], [1, shade(c, 0.9)]]), shade(c, 0.55), Math.max(1, T * 0.025));
  },

  desk(g, x, y, T, it, W) {
    const w = 2 * T;
    const wood = '#c8a27a';
    const on = W.useId === it.uid;
    // cajonera
    box(g, x + T * 0.08, y + T * 0.1, T * 0.5, T * 0.75, T * 0.7, shade(wood, 0.95), T, 0.05);
    knob(g, x + T * 0.33, y + T * 0.85 - T * 0.5, T); knob(g, x + T * 0.33, y + T * 0.85 - T * 0.22, T);
    g.fillStyle = shade(wood, 0.6);
    g.fillRect(x + w - T * 0.2, y + T * 0.1, T * 0.08, T * 0.8);
    box(g, x + T * 0.05, y + T * 0.05, w - T * 0.1, T * 0.8, T * 0.12, wood, T, 0.08);
    const top = y + T * 0.05 - T * 0.12;
    grain(g, x + T * 0.1, top + T * 0.04, w - T * 0.2, T * 0.72, T, 4, 0.1);
    // luz de la pantalla
    if (on) {
      const gr = g.createRadialGradient(x + w * 0.42, top - T * 0.2, 0, x + w * 0.42, top - T * 0.2, T * 0.9);
      gr.addColorStop(0, 'rgba(129,212,250,0.5)'); gr.addColorStop(1, 'rgba(129,212,250,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + w * 0.42, top - T * 0.2, T * 0.9, 0, Math.PI * 2); g.fill();
    }
    // pantalla (de espaldas) con su pie
    g.fillStyle = '#455a64'; g.fillRect(x + T * 0.68, top, T * 0.1, T * 0.15);
    fr(g, x + T * 0.55, top + T * 0.12, T * 0.36, T * 0.08, T * 0.03, '#546e7a', '#37474f', 1);
    fr(g, x + T * 0.25, top - T * 0.56, T * 0.95, T * 0.62, T * 0.06, lg(g, 0, top - T * 0.56, 0, top, [[0, '#546e7a'], [1, '#37474f']]), '#263238', Math.max(1, T * 0.03));
    if (on) { g.strokeStyle = 'rgba(129,212,250,0.9)'; g.lineWidth = Math.max(1, T * 0.035); g.beginPath(); g.moveTo(x + T * 0.32, top - T * 0.56); g.lineTo(x + T * 1.13, top - T * 0.56); g.stroke(); }
    // teclado, taza y lápices
    fr(g, x + T * 0.42, top + T * 0.3, T * 0.7, T * 0.18, T * 0.04, '#eceff1', '#90a4ae', 1);
    fr(g, x + w - T * 0.5, top + T * 0.12, T * 0.16, T * 0.2, T * 0.04, '#ff8a65', '#bf360c', 1);
    g.strokeStyle = '#ffca28'; g.lineWidth = Math.max(1, T * 0.03);
    g.beginPath(); g.moveTo(x + w - T * 0.45, top + T * 0.14); g.lineTo(x + w - T * 0.5, top - T * 0.02); g.stroke();
    g.strokeStyle = '#42a5f5';
    g.beginPath(); g.moveTo(x + w - T * 0.4, top + T * 0.14); g.lineTo(x + w - T * 0.36, top - T * 0.03); g.stroke();
  },

  wardrobe(g, x, y, T, it, W) {
    const c = it.color || '#bc8f6a';
    box(g, x + T * 0.06, y + T * 0.15, T * 0.88, T * 0.75, T * 1.75, c, T, 0.06);
    const top = y + T * 0.9 - T * 1.75;
    // dos puertas con paneles
    for (const dx of [0.1, 0.52]) {
      fr(g, x + T * dx, top + T * 0.08, T * 0.38, T * 1.55, T * 0.04, lg(g, 0, top, 0, top + T * 1.6, [[0, shade(c, 1.08)], [1, shade(c, 0.92)]]), shade(c, 0.55), Math.max(1, T * 0.025));
      if (c === '#bc8f6a') grain(g, x + T * dx, top + T * 0.08, T * 0.38, T * 1.55, T, dx * 10, 0.12);
    }
    // espejo en la puerta izquierda
    rr(g, x + T * 0.15, top + T * 0.18, T * 0.28, T * 0.9, T * 0.13);
    LAST = null;
    g.fillStyle = lg(g, x + T * 0.15, top, x + T * 0.43, top + T, [[0, W.useId === it.uid ? '#e1f5fe' : '#b3e5fc'], [1, '#81d4fa']]);
    g.fill(); g.strokeStyle = '#ffd54f'; g.lineWidth = T * 0.045; g.stroke();
    glint(g, x + T * 0.22, top + T * 0.3, x + T * 0.3, top + T * 0.55, T, 0.75);
    // panel de la puerta derecha y pomos
    fr(g, x + T * 0.58, top + T * 0.25, T * 0.26, T * 0.5, T * 0.04, 'rgba(255,255,255,0.12)', shade(c, 0.6), 1);
    fr(g, x + T * 0.58, top + T * 0.9, T * 0.26, T * 0.55, T * 0.04, 'rgba(255,255,255,0.12)', shade(c, 0.6), 1);
    knob(g, x + T * 0.46, top + T * 0.95, T); knob(g, x + T * 0.56, top + T * 0.95, T);
    // vestido asomando por arriba
    emoji(g, '👗', x + T * 0.72, top - T * 0.02, T * 0.26);
  },

  bathtub(g, x, y, T, it, W) {
    const w = 2 * T;
    box(g, x + T * 0.05, y + T * 0.1, w - T * 0.1, T * 0.85, T * 0.45, '#ffffff', T, 0.3);
    const top = y + T * 0.1 - T * 0.45;
    // agua
    fr(g, x + T * 0.2, top + T * 0.12, w - T * 0.4, T * 0.6, T * 0.25, lg(g, 0, top, 0, top + T * 0.7, [[0, '#b3e5fc'], [1, '#4fc3f7']]), '#90caf9', 1);
    glint(g, x + T * 0.4, top + T * 0.25, x + T * 0.9, top + T * 0.25, T, 0.6);
    // grifo dorado
    g.strokeStyle = '#ffca28'; g.lineWidth = T * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + T * 0.2, top + T * 0.05); g.lineTo(x + T * 0.2, top - T * 0.12); g.quadraticCurveTo(x + T * 0.2, top - T * 0.2, x + T * 0.32, top - T * 0.16); g.stroke();
    if (W.hideId === it.uid) {
      W.drawHead(g, x + T * 0.65, top + T * 0.25, T * 0.3, false);
      g.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc(x + T * (0.35 + i * 0.22), top + T * (0.5 + (i % 2) * 0.12) + Math.sin(W.time * 3 + i) * T * 0.03, T * (0.12 + (i % 3) * 0.04), 0, Math.PI * 2);
        g.fill();
      }
      // patito
      const dx = x + T * (1.4 + Math.sin(W.time * 1.5) * 0.1);
      const dy = top + T * 0.35;
      g.fillStyle = '#ffd54f'; g.beginPath(); g.ellipse(dx, dy, T * 0.11, T * 0.07, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(dx + T * 0.07, dy - T * 0.08, T * 0.06, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff7043'; g.beginPath(); g.moveTo(dx + T * 0.12, dy - T * 0.09); g.lineTo(dx + T * 0.18, dy - T * 0.07); g.lineTo(dx + T * 0.12, dy - T * 0.05); g.fill();
    }
    box(g, x + T * 0.05, y + T * 0.5, w - T * 0.1, T * 0.45, T * 0.3, '#ffffff', T, 0.2);
    // patas
    g.fillStyle = '#ffca28';
    for (const lx of [x + T * 0.2, x + w - T * 0.3]) { g.beginPath(); g.ellipse(lx + T * 0.05, y + T * 0.95, T * 0.07, T * 0.05, 0, 0, Math.PI * 2); g.fill(); }
  },

  toybox(g, x, y, T, it) {
    const c = it.color || '#4fc3f7';
    // juguetes asomando
    g.fillStyle = '#ef5350'; g.beginPath(); g.arc(x + T * 0.68, y - T * 0.08, T * 0.14, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, T * 0.025); g.beginPath(); g.arc(x + T * 0.68, y - T * 0.08, T * 0.14, -0.5, 1.4); g.stroke();
    emoji(g, '🧸', x + T * 0.36, y - T * 0.22, T * 0.5);
    box(g, x + T * 0.1, y + T * 0.2, T * 0.8, T * 0.7, T * 0.45, c, T, 0.1);
    const fy = y + T * 0.9 - T * 0.43;
    // letras de colores
    ['A', 'B', 'C'].forEach((l, i) => {
      const bx = x + T * (0.2 + i * 0.22);
      fr(g, bx, fy + T * 0.08, T * 0.18, T * 0.2, T * 0.03, ['#ffca28', '#ef5350', '#66bb6a'][i], null);
      g.fillStyle = '#ffffff'; g.font = `900 ${T * 0.14}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(l, bx + T * 0.09, fy + T * 0.185);
    });
  },

  plant(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    // maceta de barro con borde
    g.beginPath();
    g.moveTo(x + T * 0.27, y + T * 0.05); g.lineTo(x + T * 0.73, y + T * 0.05); g.lineTo(x + T * 0.66, y + T * 0.82); g.lineTo(x + T * 0.34, y + T * 0.82); g.closePath();
    g.fillStyle = lg(g, x + T * 0.27, 0, x + T * 0.73, 0, [[0, '#ef8a65'], [1, '#c45a3a']]); g.fill();
    g.lineWidth = Math.max(1, T * 0.03); g.strokeStyle = '#8e3b2b'; g.stroke();
    fr(g, x + T * 0.23, y - T * 0.02, T * 0.54, T * 0.14, T * 0.05, '#ef8a65', '#8e3b2b', Math.max(1, T * 0.03));
    const droop = W.plantWater < 30 ? 0.6 : 0;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.4 + Math.sin(W.time * 1.5 + i) * 0.05;
      const len = T * (0.72 - droop * 0.3 - Math.abs(i - 3) * 0.04);
      g.save();
      g.translate(cx, y + T * 0.02);
      g.rotate(a + Math.PI / 2 + (i < 3 ? -1 : 1) * droop * 0.6);
      g.beginPath();
      g.ellipse(0, -len / 2, T * 0.13, len / 2, 0, 0, Math.PI * 2);
      g.fillStyle = droop ? '#9ccc65' : i % 2 ? '#43a047' : '#66bb6a';
      g.fill();
      g.strokeStyle = 'rgba(27,94,32,0.5)'; g.lineWidth = Math.max(1, T * 0.02);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.85); g.stroke();
      g.restore();
    }
    if (W.plantFlower) emoji(g, '🌸', cx, y - T * 0.65, T * 0.38);
  },

  emojiPot(g, x, y, T, it, W) {
    const pc = it.pot || '#e57373';
    g.beginPath();
    g.moveTo(x + T * 0.28, y + T * 0.38); g.lineTo(x + T * 0.72, y + T * 0.38); g.lineTo(x + T * 0.66, y + T * 0.86); g.lineTo(x + T * 0.34, y + T * 0.86); g.closePath();
    g.fillStyle = lg(g, x + T * 0.28, 0, x + T * 0.72, 0, [[0, shade(pc, 1.15)], [1, shade(pc, 0.8)]]); g.fill();
    g.lineWidth = Math.max(1, T * 0.03); g.strokeStyle = shade(pc, 0.5); g.stroke();
    fr(g, x + T * 0.24, y + T * 0.3, T * 0.52, T * 0.13, T * 0.05, shade(pc, 1.1), shade(pc, 0.5), Math.max(1, T * 0.03));
    const dry = W.plantWater < 30;
    g.save();
    if (dry) g.globalAlpha = 0.75;
    const sway = Math.sin(W.time * 1.3 + x) * 0.04;
    g.translate(x + T * 0.5, y + T * 0.36);
    g.rotate(sway);
    emoji(g, it.leaf || '🌷', 0, -T * 0.21, T * (it.size || 0.75));
    g.restore();
  },

  shower(g, x, y, T, it, W) {
    const w = 2 * T;
    // azulejos
    fr(g, x + T * 0.05, y - T * 1.1, w - T * 0.1, T * 1.4, T * 0.1, lg(g, 0, y - T * 1.1, 0, y + T * 0.3, [[0, '#e0f7fa'], [1, '#b2ebf2']]), '#80cbc4', Math.max(1, T * 0.03));
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath();
    for (let i = 1; i < 6; i++) { g.moveTo(x + T * 0.05, y - T * 1.1 + i * T * 0.23); g.lineTo(x + w - T * 0.05, y - T * 1.1 + i * T * 0.23); }
    for (let i = 1; i < 7; i++) { g.moveTo(x + T * 0.05 + i * T * 0.27, y - T * 1.1); g.lineTo(x + T * 0.05 + i * T * 0.27, y + T * 0.3); }
    g.stroke();
    // plato de ducha
    box(g, x + T * 0.1, y + T * 0.3, w - T * 0.2, T * 1.6, T * 0.12, '#ffffff', T);
    g.fillStyle = '#90a4ae'; g.beginPath(); g.arc(x + w / 2, y + T * 1.2, T * 0.06, 0, Math.PI * 2); g.fill();
    // barra y alcachofa
    g.fillStyle = '#b0bec5';
    g.fillRect(x + w / 2 - T * 0.03, y - T * 1.0, T * 0.06, T * 0.3);
    g.beginPath(); g.ellipse(x + w / 2, y - T * 0.68, T * 0.24, T * 0.09, 0, 0, Math.PI * 2);
    g.fillStyle = lg(g, 0, y - T * 0.77, 0, y - T * 0.6, [[0, '#eceff1'], [1, '#90a4ae']]); g.fill();
    g.strokeStyle = '#78909c'; g.lineWidth = 1; g.stroke();
    // bote de champú
    fr(g, x + T * 0.25, y - T * 0.55, T * 0.14, T * 0.24, T * 0.04, '#f48fb1', '#c2185b', 1);
    fr(g, x + T * 0.42, y - T * 0.5, T * 0.12, T * 0.19, T * 0.04, '#81d4fa', '#0277bd', 1);
    if (W.useId === it.uid) {
      g.strokeStyle = 'rgba(79,195,247,0.7)';
      g.lineWidth = Math.max(1, T * 0.04);
      for (let i = 0; i < 7; i++) {
        const sx = x + w / 2 - T * 0.18 + i * T * 0.06;
        const off = ((W.time * 3 + i * 0.37) % 1) * T * 0.4;
        g.beginPath(); g.moveTo(sx, y - T * 0.55 + off); g.lineTo(sx + (i - 3) * T * 0.03, y - T * 0.35 + off); g.stroke();
      }
    }
  },
  // árbol dibujado: tronco, copa en capas con luz y algunas manzanas; se mece un poco con el viento
  tree(g, x, y, T, it, W) {
    const cx = x + T * 0.5;
    const t = W?.time || 0;
    g.fillStyle = 'rgba(40,60,20,0.18)';
    g.beginPath(); g.ellipse(cx, y + T * 0.82, T * 0.62, T * 0.2, 0, 0, Math.PI * 2); g.fill();
    // tronco
    g.beginPath();
    g.moveTo(cx - T * 0.13, y + T * 0.85); g.quadraticCurveTo(cx - T * 0.08, y + T * 0.2, cx - T * 0.1, y - T * 0.35);
    g.lineTo(cx + T * 0.1, y - T * 0.35); g.quadraticCurveTo(cx + T * 0.08, y + T * 0.2, cx + T * 0.15, y + T * 0.85);
    g.closePath();
    g.fillStyle = lg(g, cx - T * 0.15, 0, cx + T * 0.15, 0, [[0, '#8d6e63'], [0.5, '#795548'], [1, '#5d4037']]); g.fill();
    g.strokeStyle = 'rgba(62,39,35,0.5)'; g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath(); g.moveTo(cx - T * 0.02, y + T * 0.7); g.lineTo(cx - T * 0.03, y + T * 0.35); g.moveTo(cx + T * 0.05, y + T * 0.5); g.lineTo(cx + T * 0.04, y + T * 0.2); g.stroke();
    // copa
    const sw = Math.sin(t * 1.1 + x * 0.01) * T * 0.03;
    const top = y - T * 0.75;
    const blobs = [[-0.32, 0.12, 0.36], [0.32, 0.12, 0.36], [0, 0.2, 0.4], [-0.2, -0.22, 0.38], [0.22, -0.22, 0.38], [0, -0.45, 0.36]];
    g.fillStyle = '#2e7d32';
    for (const [dx, dy, r] of blobs) { g.beginPath(); g.arc(cx + dx * T + sw, top + dy * T, r * T, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#43a047';
    for (const [dx, dy, r] of blobs) { g.beginPath(); g.arc(cx + dx * T + sw - T * 0.04, top + dy * T - T * 0.05, r * T * 0.82, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#66bb6a';
    for (const [dx, dy, r] of blobs.slice(3)) { g.beginPath(); g.arc(cx + dx * T + sw - T * 0.08, top + dy * T - T * 0.1, r * T * 0.5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.arc(cx - T * 0.25 + sw, top - T * 0.45, T * 0.12, 0, Math.PI * 2); g.fill();
    // manzanas
    for (const [dx, dy] of [[-0.35, 0.15], [0.3, 0.05], [0.05, -0.2], [-0.12, 0.38], [0.38, 0.35]]) {
      const ax = cx + dx * T + sw;
      const ay = top + dy * T;
      g.fillStyle = '#e53935'; g.beginPath(); g.arc(ax, ay, T * 0.065, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(ax - T * 0.02, ay - T * 0.02, T * 0.02, 0, Math.PI * 2); g.fill();
    }
  },
  // tobogán dibujado: escalera, plataforma y rampa de colores
  slide(g, x, y, T, it) {
    const c = it?.color || '#ff7043';
    g.fillStyle = 'rgba(40,60,20,0.16)';
    g.beginPath(); g.ellipse(x + T, y + T * 1.55, T * 0.95, T * 0.28, 0, 0, Math.PI * 2); g.fill();
    const lx0 = x + T * 1.35;
    const lx1 = x + T * 1.75;
    const gy = y + T * 1.7;
    const py = y - T * 0.15;
    // escalera
    g.strokeStyle = '#90a4ae'; g.lineWidth = T * 0.07; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lx0, gy); g.lineTo(lx0, py); g.moveTo(lx1, gy); g.lineTo(lx1, py); g.stroke();
    g.strokeStyle = '#cfd8dc'; g.lineWidth = T * 0.05;
    g.beginPath();
    for (let k = 1; k < 6; k++) { const ry = gy - (gy - py) * (k / 6); g.moveTo(lx0, ry); g.lineTo(lx1, ry); }
    g.stroke();
    // plataforma con barandilla
    box(g, lx0 - T * 0.08, py - T * 0.05, lx1 - lx0 + T * 0.16, T * 0.3, T * 0.1, '#ffca28', T, 0.04);
    g.strokeStyle = '#ffca28'; g.lineWidth = T * 0.05;
    g.beginPath(); g.moveTo(lx0 - T * 0.05, py - T * 0.15); g.quadraticCurveTo((lx0 + lx1) / 2, py - T * 0.45, lx1 + T * 0.05, py - T * 0.15); g.stroke();
    // rampa
    const a = [lx0 - T * 0.05, py];
    const b = [x + T * 0.12, y + T * 1.5];
    g.lineCap = 'round';
    g.strokeStyle = shade(c, 0.65); g.lineWidth = T * 0.46;
    g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(a[0] - T * 0.5, a[1] + T * 0.2, b[0] + T * 0.55, b[1] - T * 0.5, b[0], b[1]); g.stroke();
    g.strokeStyle = c; g.lineWidth = T * 0.36;
    g.stroke();
    g.strokeStyle = shade(c, 1.35); g.lineWidth = T * 0.12;
    g.stroke();
    g.lineCap = 'butt';
    // patas
    g.strokeStyle = '#90a4ae'; g.lineWidth = T * 0.05;
    g.beginPath(); g.moveTo(x + T * 0.7, y + T * 0.95); g.lineTo(x + T * 0.7, y + T * 1.55); g.stroke();
  },
  // cuna de madera con barrotes y un móvil de estrellas que gira; dentro puede estar el hermanito
  crib(g, x, y, T, it, W) {
    const c = it.color || '#f5deb3';
    const x0 = x + T * 0.06;
    const w = T * 0.88;
    const top = y + T * 0.1;
    const bot = y + T * 0.88;
    const hz = T * 0.62;
    // patas
    g.fillStyle = shade(c, 0.7);
    for (const px of [x0 + T * 0.02, x0 + w - T * 0.08]) g.fillRect(px, bot - T * 0.12, T * 0.06, T * 0.12);
    // cabecero de atrás
    fr(g, x0, top - hz - T * 0.1, w, hz * 0.9, T * 0.12, lg(g, 0, top - hz, 0, top, [[0, shade(c, 1.08)], [1, shade(c, 0.9)]]), shade(c, 0.55), Math.max(1, T * 0.02));
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath(); g.arc(x0 + w / 2, top - hz * 0.62, T * 0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f48fb1';
    g.beginPath(); g.arc(x0 + w / 2, top - hz * 0.62, T * 0.04, 0, Math.PI * 2); g.fill();
    // colchón con sábana
    fr(g, x0 + T * 0.04, top - T * 0.18, w - T * 0.08, bot - top - T * 0.05, T * 0.08, '#ffffff', '#cfd8dc', Math.max(1, T * 0.015));
    g.fillStyle = 'rgba(144,202,249,0.35)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x0 + T * (0.15 + j * 0.28), top + T * (0.0 + i * 0.16), T * 0.025, 0, Math.PI * 2); g.fill(); }
    // el bebé dentro
    if (W?.babyCrib === it.uid && W.drawBaby) W.drawBaby(g, x0 + w / 2, top + T * 0.3, T);
    // barandilla de delante con barrotes
    const ry = bot - hz * 0.55;
    g.strokeStyle = shade(c, 0.85); g.lineWidth = T * 0.035;
    g.beginPath();
    for (let k = 0; k <= 6; k++) { const bx = x0 + T * 0.04 + (w - T * 0.08) * (k / 6); g.moveTo(bx, ry); g.lineTo(bx, bot - T * 0.02); }
    g.stroke();
    fr(g, x0, ry - T * 0.05, w, T * 0.08, T * 0.04, shade(c, 1.05), shade(c, 0.6), Math.max(1, T * 0.015));
    fr(g, x0, bot - T * 0.06, w, T * 0.07, T * 0.03, shade(c, 0.9), shade(c, 0.6), Math.max(1, T * 0.015));
    // postes
    for (const px of [x0, x0 + w - T * 0.07]) fr(g, px, top - hz * 0.95, T * 0.07, bot - top + hz * 0.95, T * 0.03, shade(c, 0.95), shade(c, 0.55), Math.max(1, T * 0.015));
    // móvil de estrellas
    const mx = x0 + w - T * 0.035;
    const my = top - hz * 1.15;
    g.strokeStyle = '#bdbdbd'; g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath(); g.moveTo(mx, top - hz * 0.95); g.lineTo(mx, my); g.lineTo(mx - T * 0.3, my); g.stroke();
    const rot = (W?.time || 0) * 1.2;
    const cols = ['#ffd54f', '#81d4fa', '#f48fb1'];
    for (let i = 0; i < 3; i++) {
      const a = rot + (i * Math.PI * 2) / 3;
      const sx = mx - T * 0.3 + Math.cos(a) * T * 0.16;
      const sy = my + T * 0.18 + Math.sin(a) * T * 0.04;
      g.beginPath(); g.moveTo(mx - T * 0.3, my); g.lineTo(sx, sy - T * 0.05); g.stroke();
      g.fillStyle = cols[i];
      g.beginPath();
      for (let k = 0; k < 10; k++) { const rr2 = k % 2 ? T * 0.025 : T * 0.055; const aa = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(sx + Math.cos(aa) * rr2, sy + Math.sin(aa) * rr2); }
      g.closePath(); g.fill();
    }
  },
});

// ---------- tipos ----------
// use: sitio del personaje relativo al mueble (dx, dy en casillas), pose y orden de dibujo (sort relativo).
// hide: el personaje no se dibuja (el mueble dibuja su cabeza: cama, bañera).
export const TYPES = {
  bed: { name: 'Cama', emoji: '🛏️', cat: 'dormir', price: 250, w: 2, h: 3, tall: 0.9, draw: DRAW.bed, use: { dx: 0.5, dy: 1, hide: true }, acts: ['sleep', 'nap'], colors: ['#7986cb', '#81c784', '#ffb74d', '#f06292'] },
  bedroyal: { name: 'Cama de princesa', emoji: '👑', cat: 'dormir', price: 900, w: 2, h: 3, tall: 1.4, draw: DRAW.bedroyal, use: { dx: 0.5, dy: 1, hide: true }, acts: ['sleep', 'nap'], colors: ['#f48fb1', '#ce93d8', '#80deea'] },
  nightstand: { name: 'Mesilla con lámpara', emoji: '💡', cat: 'dormir', price: 60, w: 1, h: 1, tall: 1.3, draw: DRAW.nightstand, acts: ['lights'], light: true },
  floorlamp: { name: 'Lámpara de pie', emoji: '💡', cat: 'salon', price: 80, w: 1, h: 1, tall: 1.4, draw: DRAW.floorlamp, acts: ['lights'], light: true },
  bookshelf: { name: 'Estantería', emoji: '📚', cat: 'salon', price: 150, w: 2, h: 1, tall: 1.8, draw: DRAW.bookshelf, acts: ['read'] },
  wardrobe: { name: 'Armario', emoji: '👗', cat: 'dormir', price: 200, w: 1, h: 1, tall: 1.8, draw: DRAW.wardrobe, acts: ['dress'], colors: ['#bc8f6a', '#f8bbd0', '#90caf9', '#ffffff'] },
  sofa: { name: 'Sofá', emoji: '🛋️', cat: 'salon', price: 300, w: 3, h: 1, tall: 0.8, draw: DRAW.sofa, use: { dx: 1, dy: 0.3, pose: 'sit', sort: 1.05 }, acts: ['tv', 'rest', 'read'], colors: ['#4db6ac', '#ef5350', '#7e57c2', '#ffb74d'] },
  armchair: { name: 'Sillón', emoji: '💺', cat: 'salon', price: 120, w: 1, h: 1, tall: 0.7, draw: DRAW.armchair, use: { dx: 0, dy: 0.3, pose: 'sit', sort: 1.05 }, acts: ['rest', 'read'], colors: ['#ffb74d', '#4fc3f7', '#f06292'] },
  tv: { name: 'Tele', emoji: '📺', cat: 'salon', price: 350, w: 3, h: 1, tall: 1.2, draw: DRAW.tv, acts: ['tv'] },
  rug: { name: 'Alfombra', emoji: '🟪', cat: 'decor', price: 60, w: 3, h: 3, tall: 0, draw: DRAW.rug, flat: true, walk: true, acts: [], colors: ['#f48fb1', '#81d4fa', '#ffcc80', '#a5d6a7', '#ce93d8'] },
  fridge: { name: 'Nevera', emoji: '🧊', cat: 'cocina', price: 300, w: 1, h: 1, tall: 1.7, draw: DRAW.fridge, acts: ['snack', 'cook'] },
  stove: { name: 'Cocina', emoji: '🍳', cat: 'cocina', price: 250, w: 1, h: 1, tall: 0.8, draw: DRAW.stove, acts: ['cook'] },
  sink: { name: 'Fregadero', emoji: '🚰', cat: 'cocina', price: 120, w: 1, h: 1, tall: 0.8, draw: DRAW.sink, acts: ['wash', 'water'] },
  dining: { name: 'Mesa con sillas', emoji: '🍽️', cat: 'cocina', price: 200, w: 2, h: 2, tall: 0.8, draw: DRAW.diningBack, front: DRAW.diningFront, backSort: 1, use: { dx: 0, dy: 0.1, pose: 'sit', sort: 1.5 }, acts: ['eat'] },
  desk: { name: 'Escritorio con ordenador', emoji: '💻', cat: 'salon', price: 400, w: 2, h: 2, tall: 0.8, draw: DRAW.deskBack, front: DRAW.deskFront, backSort: 1, use: { dx: 0, dy: 0.1, pose: 'sit', sort: 1.5 }, acts: ['pcplay', 'pcwork'] },
  shower: { name: 'Ducha', emoji: '🚿', cat: 'bano', price: 350, w: 2, h: 2, tall: 1.4, draw: DRAW.shower, front: DRAW.showerFront, backSort: 0.5, use: { dx: 0.5, dy: 1.05, pose: 'stand', sort: 1.95 }, acts: ['shower'] },
  bathtub: { name: 'Bañera', emoji: '🛁', cat: 'bano', price: 600, w: 2, h: 1, tall: 0.6, draw: DRAW.bathtub, use: { dx: 0.5, dy: 0, hide: true }, acts: ['bath'] },
  toybox: { name: 'Caja de juguetes', emoji: '🧸', cat: 'diversion', price: 90, w: 1, h: 1, tall: 0.9, draw: DRAW.toybox, acts: ['toys'], colors: ['#4fc3f7', '#f06292', '#aed581'] },
  easel: { name: 'Caballete de pintar', emoji: '🎨', cat: 'diversion', price: 150, w: 1, h: 1, tall: 1.1, draw: DRAW.easel, acts: ['paint'] },
  piano: { name: 'Piano', emoji: '🎹', cat: 'diversion', price: 800, w: 2, h: 1, tall: 1.2, draw: DRAW.piano, acts: ['piano'] },
  aquarium: { name: 'Acuario', emoji: '🐠', cat: 'diversion', price: 500, w: 2, h: 1, tall: 1.5, draw: DRAW.aquarium, acts: ['fish'] },
  trampoline: { name: 'Cama elástica', emoji: '🤸', cat: 'jardin', price: 450, w: 2, h: 2, tall: 0.5, draw: DRAW.trampoline, use: { dx: 0.5, dy: 0.6, pose: 'stand', sort: 2.05 }, acts: ['jump'], colors: ['#42a5f5', '#ef5350'] },
  slide: { name: 'Tobogán', emoji: '🛝', cat: 'jardin', price: 600, w: 2, h: 2, tall: 1.2, draw: DRAW.slide, acts: ['slide'] },
  doghouse: { name: 'Caseta de perro', emoji: '🐕', cat: 'jardin', price: 200, w: 1, h: 1, tall: 1.0, draw: DRAW.doghouse, acts: [] },
  plant: { name: 'Planta', emoji: '🪴', cat: 'decor', price: 30, w: 1, h: 1, tall: 0.9, draw: DRAW.plant, acts: ['waterplant'] },
  bigplant: { name: 'Planta grande', emoji: '🪴', cat: 'decor', price: 70, w: 1, h: 1, tall: 1.2, draw: DRAW.bigplant, acts: ['waterplant'] },
  cactus: { name: 'Cactus', emoji: '🌵', cat: 'decor', price: 25, w: 1, h: 1, tall: 0.9, draw: DRAW.cactus, acts: ['waterplant'] },
  flowers: { name: 'Maceta de flores', emoji: '🌷', cat: 'decor', price: 40, w: 1, h: 1, tall: 0.9, draw: DRAW.flowers, acts: ['waterplant'] },
  flowerbed: { name: 'Jardinera', emoji: '🌼', cat: 'jardin', price: 50, w: 2, h: 1, tall: 0.6, draw: DRAW.flowerbed, acts: ['waterplant'] },
  crib: { name: 'Cuna', emoji: '👶', cat: 'dormir', price: 120, w: 1, h: 1, tall: 1.1, draw: DRAW.crib, acts: ['baby'] },
  tree: { name: 'Árbol', emoji: '🌳', cat: 'jardin', price: 120, w: 1, h: 1, tall: 2.0, draw: DRAW.tree, acts: [] },
  xmastree: { name: 'Árbol de Navidad', emoji: '🎄', cat: 'decor', price: 150, w: 1, h: 1, tall: 2.0, draw: DRAW.xmastree, acts: ['xmaslook'], season: 'xmas' },
  snowman: { name: 'Muñeco de nieve', emoji: '⛄', cat: 'jardin', price: 80, w: 1, h: 1, tall: 1.2, draw: DRAW.snowman, acts: ['snowplay'], season: 'xmas' },
  fireplace: { name: 'Chimenea', emoji: '🔥', cat: 'salon', price: 450, w: 2, h: 1, tall: 1.5, draw: DRAW.fireplace, acts: ['warm'] },
  teddy: { name: 'Osito gigante', emoji: '🧸', cat: 'diversion', price: 250, w: 1, h: 1, tall: 1.1, draw: DRAW.teddy, acts: ['hug'] },
  rockinghorse: { name: 'Caballito de balancín', emoji: '🐴', cat: 'diversion', price: 300, w: 1, h: 1, tall: 1.0, draw: DRAW.rockinghorse, acts: ['ride'] },
  throne: { name: 'Trono', emoji: '👑', cat: 'salon', price: 1200, w: 1, h: 1, tall: 1.6, draw: DRAW.throne, use: { dx: 0, dy: 0.3, pose: 'sit', sort: 1.05 }, acts: ['rest', 'royal'], colors: ['#c62828', '#7b1fa2', '#1565c0', '#ec407a'] },
  candelabra: { name: 'Candelabro', emoji: '🕯️', cat: 'decor', price: 180, w: 1, h: 1, tall: 1.5, draw: DRAW.candelabra, acts: ['lights'], light: true },
  telescope: { name: 'Telescopio', emoji: '🔭', cat: 'diversion', price: 500, w: 1, h: 1, tall: 1.0, draw: DRAW.telescope, acts: ['stars'] },
  hammock: { name: 'Hamaca', emoji: '🏝️', cat: 'jardin', price: 280, w: 2, h: 1, tall: 0.8, draw: DRAW.hammock, use: { dx: 0.5, dy: 0.1, pose: 'sit', sort: 1.05 }, acts: ['hammock'], colors: ['#ef5350', '#42a5f5', '#66bb6a'] },
  chest: { name: 'Cofre del tesoro', emoji: '💰', cat: 'decor', price: 350, w: 1, h: 1, tall: 0.7, draw: DRAW.chest, acts: ['treasure'] },
};
for (const [k, t] of Object.entries(TYPES)) t.id = k;

export const CATEGORIES = [
  ['dormir', '🛏️', 'Dormir'], ['salon', '🛋️', 'Salón'], ['cocina', '🍳', 'Cocina'], ['bano', '🛁', 'Baño'],
  ['diversion', '🎮', 'Diversión'], ['decor', '🪴', 'Decoración'], ['jardin', '🌳', 'Jardín'],
];

// ---------- casas ----------
// # pared   . madera   , baldosa   c moqueta   g césped   p camino   w piscina   f valla   D paso   E puerta de la calle
const STUDIO_MAP = [
  '#############',
  '#...........#',
  '#...........#',
  '#...........#',
  '#...........#',
  '#...........#',
  '#...........#',
  '#...........#',
  '#...........#',
  '######E######',
];
const CASITA_MAP = [
  '################',
  '#ccccc#....#,,,#',
  '#ccccc#....D,,,#',
  '#ccccc#....#,,,#',
  '#ccccc#....#####',
  '#cccccD........#',
  '#ccccc#........#',
  '#ccccc#........#',
  '#ccccc#........#',
  '#ccccc#........#',
  '##########E#####',
];
const GARDEN_MAP = [
  '##################',
  '#ccccc#......#,,,#',
  '#ccccc#......#,,,#',
  '#cccccD......D,,,#',
  '#ccccc#......#####',
  '#ccccc#..........#',
  '#ccccc#..........#',
  '#ccccc#..........#',
  '#########D########',
  'fggggggggpgggggggf',
  'fggggggggpgggggggf',
  'fggggggggpgggggggf',
  'fffffffffEffffffff',
];
const MANSION_MAP = [
  '####################',
  '#cccccc#......#,,,,#',
  '#cccccc#......D,,,,#',
  '#ccccccD......#,,,,#',
  '#cccccc#......#,,,,#',
  '####D###......######',
  '#cccccc#......,,,,,#',
  '#cccccc#......,,,,,#',
  '#ccccccD......,,,,,#',
  '#cccccc#......,,,,,#',
  '#cccccc#......,,,,,#',
  '#########D##########',
  'fggggggggpgggggggggf',
  'fggggggggpggwwwwwggf',
  'fggggggggpggwwwwwggf',
  'fffffffffEffffffffff',
];
const TREE_MAP = [
  '##################',
  '#cccc#.......#,,,#',
  '#cccc#.......#,,,#',
  '#ccccD.......D,,,#',
  '#cccc#.......#####',
  '#cccc#.......,,,,#',
  '#cccc#.......,,,,#',
  '#########D########',
  'fggggggggpgggggggf',
  'fggggggggpgggggggf',
  'fggggggggpgggggggf',
  'fffffffffEffffffff',
];
const CASTLE_MAP = [
  '######################',
  '#cccccc#,,,,,,#,,,,,,#',
  '#cccccc#,,,,,,#,,,,,,#',
  '#ccccccD,,,,,,D,,,,,,#',
  '#cccccc#,,,,,,#,,,,,,#',
  '###D####,,,,,,########',
  '#cccccc#,,,,,,#......#',
  '#cccccc#,,,,,,D......#',
  '#ccccccD,,,,,,#......#',
  '#cccccc#,,,,,,#......#',
  '#cccccc#,,,,,,#......#',
  '##########D###########',
  'fgggggggggpggggggggggf',
  'fgggggggggpggwwwwwgggf',
  'fgggggggggpggwwwwwgggf',
  'ffffffffffEfffffffffff',
];
const I = (type, x, y, color) => ({ type, x, y, ...(color ? { color } : {}) });

export const HOUSES = [
  {
    id: 'studio', paper: 'stripes', curtain: '#ff8a65', wains: '#fff3e0', name: 'Estudio', emoji: '🏠', price: 0, map: STUDIO_MAP, wall: '#ffe0b2', carpet: '#f8bbd0',
    windows: [8.6], clock: 2.2, pic: 5.3,
    items: [I('bed', 1, 1, '#7986cb'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('sofa', 6, 1, '#4db6ac'), I('plant', 9, 1), I('shower', 10, 1),
      I('tv', 6, 3), I('rug', 3, 4, '#f48fb1'), I('fridge', 11, 4), I('stove', 11, 5), I('sink', 11, 6), I('dining', 7, 4), I('desk', 1, 6), I('wardrobe', 11, 8)],
  },
  {
    id: 'casita', paper: 'dots', curtain: '#64b5f6', wains: '#ffffff', name: 'Casita', emoji: '🏡', price: 500, map: CASITA_MAP, wall: '#e1f5fe', carpet: '#d1c4e9',
    windows: [9.2], clock: 2.6, pic: 4.6,
    items: [I('bed', 1, 1, '#81c784'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('rug', 2, 5, '#ffcc80'), I('desk', 1, 7), I('toybox', 5, 9),
      I('shower', 13, 1), I('sink', 12, 1), I('plant', 7, 1), I('sofa', 8, 1, '#7e57c2'), I('tv', 8, 3), I('armchair', 9, 9, '#ffb74d'),
      I('fridge', 14, 5), I('stove', 14, 6), I('sink', 14, 7), I('dining', 11, 6), I('floorlamp', 7, 9), I('flowers', 13, 9), I('wardrobe', 5, 4, '#f8bbd0')],
  },
  {
    id: 'garden', paper: 'flowers', curtain: '#81c784', wains: '#fffde7', name: 'Casa con jardín', emoji: '🌳', price: 1500, map: GARDEN_MAP, wall: '#fff9c4', carpet: '#c8e6c9',
    windows: [9.4, 11.6], clock: 2.4, pic: 4.6,
    items: [I('bed', 1, 1, '#ffb74d'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('rug', 3, 4, '#81d4fa'), I('desk', 1, 6),
      I('shower', 14, 1), I('sink', 16, 1), I('plant', 7, 1), I('sofa', 8, 1, '#ef5350'), I('bigplant', 12, 1), I('tv', 8, 3),
      I('fridge', 16, 5), I('stove', 16, 6), I('sink', 16, 7), I('dining', 13, 5), I('floorlamp', 7, 7), I('easel', 11, 7),
      I('trampoline', 2, 9), I('flowerbed', 5, 9), I('wardrobe', 1, 5, '#90caf9'), I('tree', 1, 9), I('tree', 16, 9), I('slide', 12, 9), I('flowers', 8, 11)],
  },
  {
    id: 'mansion', paper: 'diamonds', curtain: '#ba68c8', wains: '#ffffff', name: 'Mansión', emoji: '🏰', price: 5000, map: MANSION_MAP, wall: '#f3e5f5', carpet: '#f8bbd0',
    windows: [9.2, 12.0], clock: 2.6, pic: 5.0,
    items: [I('bedroyal', 1, 1, '#f48fb1'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('wardrobe', 6, 1, '#ffffff'), I('rug', 4, 2, '#ce93d8'),
      I('toybox', 1, 6), I('easel', 2, 6), I('piano', 4, 6), I('rug', 3, 8, '#ffcc80'), I('trampoline', 1, 9),
      I('plant', 8, 1), I('sofa', 9, 1, '#7e57c2'), I('bigplant', 13, 1), I('tv', 9, 3), I('armchair', 8, 4, '#f06292'), I('aquarium', 12, 6), I('desk', 10, 9), I('floorlamp', 13, 10),
      I('bathtub', 15, 1), I('sink', 18, 1), I('shower', 17, 3),
      I('fridge', 18, 6), I('stove', 18, 7), I('sink', 18, 8), I('dining', 15, 8),
      I('tree', 1, 12), I('flowerbed', 2, 14), I('slide', 5, 12), I('tree', 18, 12), I('flowers', 10, 14), I('doghouse', 7, 13)],
  },
  {
    id: 'treehouse', paper: 'wood', curtain: '#a1887f', name: 'Casa del árbol', emoji: '🌲', price: 3000, map: TREE_MAP, wall: '#c8a27a', carpet: '#aed581', theme: 'tree',
    windows: [8.2, 14.9], clock: 2.4, pic: 10.6,
    items: [I('bed', 1, 1, '#81c784'), I('nightstand', 3, 1), I('wardrobe', 4, 1, '#bc8f6a'), I('desk', 1, 5), I('toybox', 4, 6, '#aed581'),
      I('sofa', 7, 1, '#ffb74d'), I('bookshelf', 10, 1), I('bigplant', 12, 1), I('tv', 7, 3), I('telescope', 12, 4), I('rug', 8, 4, '#ffcc80'),
      I('sink', 14, 1), I('shower', 15, 1),
      I('sink', 14, 5), I('stove', 15, 5), I('fridge', 16, 5), I('dining', 7, 5),
      I('tree', 1, 8), I('hammock', 2, 9, '#42a5f5'), I('flowerbed', 5, 8), I('trampoline', 12, 8, '#66bb6a'), I('tree', 16, 8), I('chest', 15, 10), I('flowers', 7, 10)],
  },
  {
    id: 'castle', paper: 'stone', curtain: '#e57373', name: 'Castillo de princesa', emoji: '🏰', price: 10000, map: CASTLE_MAP, wall: '#ede7f6', carpet: '#f8bbd0', theme: 'castle',
    windows: [10.35, 17.2], clock: 4.6, pic: 2.4,
    items: [I('bedroyal', 1, 1, '#f48fb1'), I('nightstand', 3, 1), I('wardrobe', 4, 1, '#ffffff'), I('bookshelf', 5, 1), I('candelabra', 1, 4), I('rug', 3, 2, '#ce93d8'),
      I('candelabra', 8, 1), I('throne', 9, 1, '#c62828'), I('throne', 12, 1, '#7b1fa2'), I('candelabra', 13, 1), I('rug', 9, 2, '#f48fb1'),
      I('bigplant', 8, 4), I('fireplace', 12, 4), I('sofa', 9, 6, '#ec407a'), I('tv', 9, 8), I('piano', 8, 10), I('aquarium', 12, 10),
      I('bathtub', 15, 1), I('sink', 17, 1), I('shower', 19, 1), I('flowers', 20, 4),
      I('fridge', 20, 6), I('stove', 20, 7), I('sink', 20, 8), I('dining', 16, 8), I('chest', 15, 10), I('floorlamp', 15, 6),
      I('toybox', 1, 6), I('easel', 2, 6), I('teddy', 4, 6), I('telescope', 6, 6), I('rockinghorse', 1, 8), I('trampoline', 1, 9, '#ef5350'), I('desk', 5, 9),
      I('tree', 1, 12), I('flowerbed', 2, 14), I('slide', 6, 12), I('flowers', 9, 14), I('tree', 20, 12), I('hammock', 18, 14, '#ef5350'), I('doghouse', 12, 14)],
  },
];
export const houseById = (id) => HOUSES.find((h) => h.id === id) || HOUSES[0];

export const WALKABLE = new Set(['.', ',', 'c', 'g', 'p', 'D', 'E']);
export const PLACEABLE = new Set(['.', ',', 'c', 'g', 'p']);

// la hierba del jardín cambia con la estación
let SEASON = 'verano';
const GRASS = { primavera: ['#a5d6a7', '#9fd09f'], verano: ['#9ccc65', '#94c45d'], otono: ['#c9c26a', '#bfb85f'], invierno: ['#f3f6fa', '#e9eff5'] };
const FLOOR = {
  '.': ['#e3bf8f', '#e3bf8f'],
  D: ['#e3bf8f', '#e3bf8f'],
  ',': ['#f5f5f5', '#dcedf5'],
  g: ['#9ccc65', '#94c45d'],
  p: ['#d7ccc8', '#cfc2bd'],
  E: ['#a5d6a7', '#a5d6a7'],
};

// número fijo por casilla (para que los detalles no bailen)
const hash = (x, y, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// Texturas del suelo: tablas de madera, juntas de baldosa, hierba, piedras...
function floorDetail(g, T, c, x, y, house) {
  const X = x * T;
  const Y = y * T;
  if (c === '.' || c === 'D') {
    // tablas de madera: cada tabla con su tono, juntas y vetas
    const ph = T / 3;
    for (let i = 0; i < 3; i++) {
      const row = y * 3 + i;
      const off = (hash(0, row, 7) * 2.3) % 1;
      // tablas de 1,5 casillas: dónde está la junta en esta fila
      const jx = ((x + off * 1.5) % 1.5) / 1.5;
      const segs = jx < 0.67 ? [[0, jx * 1.5 > 1 ? 1 : jx * 1.5], [jx * 1.5, 1]] : [[0, 1]];
      for (const [a, b] of segs) {
        if (b <= a) continue;
        const k = hash(Math.floor(x + a * 1.5 - off), row, 3);
        g.fillStyle = k < 0.33 ? 'rgba(255,255,255,0.1)' : k < 0.66 ? 'rgba(120,70,30,0.07)' : 'rgba(120,70,30,0)';
        g.fillRect(X + a * T, Y + i * ph, (b - a) * T, ph);
      }
      g.strokeStyle = 'rgba(110,70,35,0.25)';
      g.lineWidth = Math.max(0.6, T * 0.02);
      g.beginPath();
      g.moveTo(X, Y + i * ph); g.lineTo(X + T, Y + i * ph);
      if (jx < 0.67) { g.moveTo(X + jx * 1.5 * T, Y + i * ph); g.lineTo(X + jx * 1.5 * T, Y + (i + 1) * ph); }
      g.stroke();
      // veta
      g.strokeStyle = 'rgba(110,70,35,0.1)';
      g.beginPath();
      const gy = Y + i * ph + ph * (0.35 + hash(x, row, 4) * 0.3);
      g.moveTo(X + T * 0.05, gy); g.quadraticCurveTo(X + T * 0.5, gy + ph * (hash(x, row, 5) - 0.5) * 0.6, X + T * 0.95, gy);
      g.stroke();
    }
    if (hash(x, y) < 0.18) {
      g.fillStyle = 'rgba(110,70,35,0.14)';
      g.beginPath(); g.ellipse(X + T * (0.2 + hash(x, y, 1) * 0.6), Y + T * (0.17 + Math.floor(hash(x, y, 2) * 3) / 3), T * 0.045, T * 0.022, 0, 0, Math.PI * 2); g.fill();
    }
  } else if (c === ',') {
    // baldosas con junta y brillo
    g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.0)' : 'rgba(144,202,249,0.12)';
    g.fillRect(X, Y, T, T);
    g.strokeStyle = 'rgba(120,144,156,0.35)';
    g.lineWidth = Math.max(0.6, T * 0.03);
    g.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath(); g.moveTo(X + T * 0.1, Y + T * 0.1); g.lineTo(X + T * 0.45, Y + T * 0.1); g.lineTo(X + T * 0.1, Y + T * 0.45); g.closePath(); g.fill();
  } else if (c === 'c') {
    // moqueta: pelo suave
    g.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(X + T * hash(x, y, i), Y + T * hash(x, y, i + 5), T * 0.022, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.04)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X + T * hash(x, y, i + 11), Y + T * hash(x, y, i + 17), T * 0.03, 0, Math.PI * 2); g.fill(); }
  } else if (c === 'g' && SEASON === 'invierno') {
    // nieve: brillos y alguna huella
    g.fillStyle = 'rgba(144,202,249,0.35)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X + T * hash(x, y, i), Y + T * hash(x, y, i + 4), T * 0.025, 0, Math.PI * 2); g.fill(); }
    if (hash(x, y, 9) < 0.1) emoji(g, '❄️', X + T * 0.5, Y + T * 0.5, T * 0.22);
  } else if (c === 'g') {
    g.strokeStyle = SEASON === 'otono' ? 'rgba(141,110,40,0.55)' : 'rgba(56,142,60,0.55)';
    g.lineWidth = Math.max(0.6, T * 0.03);
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const bx = X + T * (0.15 + hash(x, y, i) * 0.7);
      const by = Y + T * (0.3 + hash(x, y, i + 3) * 0.6);
      g.moveTo(bx - T * 0.05, by); g.lineTo(bx - T * 0.08, by - T * 0.12);
      g.moveTo(bx, by); g.lineTo(bx, by - T * 0.15);
      g.moveTo(bx + T * 0.05, by); g.lineTo(bx + T * 0.08, by - T * 0.12);
    }
    g.stroke();
    const fl = SEASON === 'otono' ? ['🍂', '🍁'] : SEASON === 'primavera' ? ['🌷', '🌸'] : ['🌼', '🌻'];
    if (hash(x, y, 9) < (SEASON === 'primavera' ? 0.2 : 0.12)) emoji(g, hash(x, y, 10) < 0.5 ? fl[0] : fl[1], X + T * 0.5, Y + T * 0.5, T * 0.28);
  } else if (c === 'p') {
    g.fillStyle = '#bcaaa4';
    g.strokeStyle = 'rgba(93,64,55,0.35)';
    g.lineWidth = Math.max(0.6, T * 0.02);
    g.beginPath(); g.ellipse(X + T * 0.5, Y + T * 0.5, T * 0.36, T * 0.28, hash(x, y) - 0.5, 0, Math.PI * 2); g.fill(); g.stroke();
  }
}

// Sombra suave debajo de un mueble.
export function furnitureShadow(g, T, it, t) {
  if (t.flat || t.noShadow) return;
  const x = it.x * T;
  const y = it.y * T;
  const w = t.w * T;
  const d = t.h * T;
  // sombra difuminada (dos capas)
  g.fillStyle = 'rgba(40,25,20,0.07)';
  rr(g, x - T * 0.02, y + T * 0.1, w + T * 0.1, d + T * 0.02, T * 0.35);
  g.fill();
  g.fillStyle = 'rgba(40,25,20,0.1)';
  rr(g, x + T * 0.08, y + T * 0.2, w - T * 0.08, d - T * 0.14, T * 0.25);
  g.fill();
  LAST = null;
}

// Colores del cielo (arriba, abajo) a cada hora del día.
const SKY = [[0, '#0d1b4c', '#283593'], [330, '#0d1b4c', '#283593'], [390, '#ff9e80', '#ffe0b2'], [480, '#64b5f6', '#e1f5fe'], [1020, '#64b5f6', '#e1f5fe'], [1110, '#ff8a65', '#ffcc80'], [1200, '#5c6bc0', '#ff8a65'], [1260, '#0d1b4c', '#283593'], [1440, '#0d1b4c', '#283593']];
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function skyAt(min, weather) {
  if (weather === 'rain' || weather === 'snow') return min >= 1230 || min < 360 ? ['#37474f', '#546e7a'] : ['#90a4ae', '#cfd8dc'];
  for (let i = 0; i < SKY.length - 1; i++) {
    const [m0, t0, b0] = SKY[i];
    const [m1, t1, b1] = SKY[i + 1];
    if (min >= m0 && min <= m1) { const k = (min - m0) / Math.max(1, m1 - m0); return [mix(t0, t1, k), mix(b0, b1, k)]; }
  }
  return ['#64b5f6', '#e1f5fe'];
}

// Suelo que no se mueve (baldosas, tablas y sombras junto a las paredes).
function floorStatic(g, T, house, x0, y0, x1, y1) {
  const map = house.map;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const c = map[y]?.[x];
      if (!c || c === '#' || c === 'f') continue;
      if (c === 'c') g.fillStyle = (x + y) % 2 ? house.carpet : shade(house.carpet, 0.96);
      else if (c === 'w') continue; else if (c === 'g') g.fillStyle = GRASS[SEASON][(x + y) % 2]; else g.fillStyle = (FLOOR[c] || FLOOR['.'])[(x + y) % 2];
      g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
      floorDetail(g, T, c, x, y, house);
      if (c === 'E') emoji(g, '🚪', x * T + T * 0.5, y * T + T * 0.55, T * 0.5);
    }
  }
  // sombra suave junto a las paredes de dentro
  for (let y = Math.max(1, y0); y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = map[y]?.[x];
    if (!c || c === '#' || c === 'f' || c === 'w' || c === 'E' || c === 'g' || c === 'p') continue;
    const X = x * T;
    const Y = y * T;
    const k = T * 0.22;
    g.fillStyle = 'rgba(60,40,30,0.07)';
    if (map[y][x - 1] === '#') { g.fillRect(X, Y, k, T); g.fillRect(X, Y, k * 0.45, T); }
    if (map[y][x + 1] === '#') { g.fillRect(X + T - k, Y, k, T); g.fillRect(X + T - k * 0.45, Y, k * 0.45, T); }
    if (y > 1 && map[y - 1]?.[x] === '#') { g.fillRect(X, Y, T, k * 1.3); g.fillRect(X, Y, T, k * 0.6); }
  }
  // sombra suave al pie de la pared del fondo
  if (y0 <= 1) {
    const sh = g.createLinearGradient(0, T, 0, T * 1.35);
    sh.addColorStop(0, 'rgba(60,40,30,0.16)');
    sh.addColorStop(1, 'rgba(60,40,30,0)');
    g.fillStyle = sh;
    g.fillRect(x0 * T, T, (x1 - x0 + 1) * T, T * 0.35);
  }
}

// Pared del fondo que no se mueve: papel pintado, zócalo, molduras y cuadro.
function wallStatic(g, T, house, wallH) {
  const cols = house.map[0].length;
  const theme = house.theme;
  const wy0 = T - wallH;
  const WW = cols * T;
  g.fillStyle = lg(g, 0, wy0, 0, T, [[0, shade(house.wall, 1.04)], [1, shade(house.wall, 0.94)]]);
  g.fillRect(0, wy0, WW, wallH);
  if (theme === 'castle') {
    // piedras con relieve
    const bh = T * 0.34;
    for (let r = 0; r * bh < wallH; r++) {
      const ly = wy0 + r * bh;
      for (let k = (r % 2) * 0.35 - 0.35, i = 0; k < cols; k += 0.7, i++) {
        const v = hash(i, r, 2);
        g.fillStyle = v < 0.33 ? 'rgba(255,255,255,0.14)' : v < 0.66 ? 'rgba(110,90,140,0.08)' : 'rgba(0,0,0,0)';
        g.fillRect(k * T + 1, ly + 1, T * 0.7 - 2, Math.min(bh, T - ly) - 2);
      }
    }
    g.strokeStyle = 'rgba(110,90,140,0.3)';
    g.lineWidth = Math.max(1, T * 0.025);
    g.beginPath();
    for (let r = 0; r * bh < wallH; r++) {
      const ly = wy0 + r * bh;
      g.moveTo(0, ly); g.lineTo(WW, ly);
      for (let k = (r % 2) * 0.35; k < cols; k += 0.7) { g.moveTo(k * T, ly); g.lineTo(k * T, Math.min(T, ly + bh)); }
    }
    g.stroke();
  } else if (theme === 'tree') {
    const bh = T * 0.28;
    for (let r = 0; r * bh < wallH; r++) {
      g.fillStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(90,60,30,0.08)';
      g.fillRect(0, wy0 + r * bh, WW, bh);
      g.strokeStyle = 'rgba(90,60,30,0.12)'; g.lineWidth = Math.max(0.6, T * 0.015);
      for (let k = 0; k < cols; k += 2.3) { g.beginPath(); g.moveTo((k + hash(r, k, 1)) * T, wy0 + r * bh + bh * 0.5); g.quadraticCurveTo((k + 0.6) * T, wy0 + r * bh + bh * 0.3, (k + 1.4) * T, wy0 + r * bh + bh * 0.55); g.stroke(); }
    }
    g.strokeStyle = 'rgba(90,60,30,0.3)';
    g.lineWidth = Math.max(1, T * 0.025);
    g.beginPath();
    for (let r = 1; r * bh < wallH; r++) { g.moveTo(0, wy0 + r * bh); g.lineTo(WW, wy0 + r * bh); }
    g.stroke();
  } else {
    // papel pintado
    const pc = shade(house.wall, 0.86);
    const pl = shade(house.wall, 1.25);
    const paper = house.paper || 'stripes';
    const pTop = wy0;
    const pBot = T - wallH * 0.4;
    g.save();
    g.beginPath(); g.rect(0, pTop, WW, pBot - pTop); g.clip();
    if (paper === 'stripes') {
      for (let k = 0; k < cols * 2; k++) {
        g.fillStyle = k % 2 ? pl : 'rgba(0,0,0,0)';
        g.fillRect(k * T * 0.5, pTop, T * 0.5, pBot - pTop);
        g.fillStyle = pc;
        g.fillRect(k * T * 0.5 + T * 0.23, pTop, Math.max(1, T * 0.04), pBot - pTop);
      }
    } else if (paper === 'dots') {
      g.fillStyle = pc;
      for (let r = 0; r < 8; r++) for (let k = 0; k < cols * 2 + 1; k++) { g.beginPath(); g.arc(k * T * 0.5 + (r % 2) * T * 0.25, pTop + T * 0.15 + r * T * 0.22, T * 0.045, 0, Math.PI * 2); g.fill(); }
    } else if (paper === 'flowers') {
      for (let r = 0; r < 5; r++) for (let k = 0; k < cols + 1; k++) {
        const fx = k * T + (r % 2) * T * 0.5;
        const fy = pTop + T * 0.2 + r * T * 0.3;
        g.fillStyle = pc;
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * T * 0.05, fy + Math.sin(a) * T * 0.05, T * 0.04, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = shade(house.wall, 0.75); g.beginPath(); g.arc(fx, fy, T * 0.025, 0, Math.PI * 2); g.fill();
      }
    } else if (paper === 'diamonds') {
      g.strokeStyle = pc; g.lineWidth = Math.max(1, T * 0.02);
      for (let r = 0; r < 6; r++) for (let k = 0; k < cols * 2 + 1; k++) {
        const dx = k * T * 0.5 + (r % 2) * T * 0.25;
        const dy = pTop + T * 0.12 + r * T * 0.22;
        g.beginPath(); g.moveTo(dx, dy - T * 0.1); g.lineTo(dx + T * 0.08, dy); g.lineTo(dx, dy + T * 0.1); g.lineTo(dx - T * 0.08, dy); g.closePath(); g.stroke();
        g.fillStyle = pc; g.beginPath(); g.arc(dx, dy, T * 0.02, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();
    // zócalo de madera pintada abajo, con paneles y moldura
    const wy = pBot;
    const wc = house.wains || '#ffffff';
    g.fillStyle = lg(g, 0, wy, 0, T, [[0, shade(wc, 1.0)], [1, shade(wc, 0.9)]]);
    g.fillRect(0, wy, WW, T - wy);
    g.strokeStyle = shade(wc, 0.82); g.lineWidth = Math.max(1, T * 0.025);
    for (let k = 0.15; k < cols; k += 1.1) { rr(g, k * T, wy + T * 0.12, T * 0.9, T - wy - T * 0.3, T * 0.04); LAST = null; g.stroke(); }
    g.fillStyle = shade(wc, 0.85); g.fillRect(0, wy - T * 0.03, WW, T * 0.07);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, wy - T * 0.03, WW, Math.max(1, T * 0.02));
  }
  // rodapié y moldura de arriba
  g.fillStyle = theme === 'castle' ? '#9575cd' : theme === 'tree' ? '#8d6e63' : '#bcaaa4';
  g.fillRect(0, T - T * 0.12, WW, T * 0.12);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, T - T * 0.12, WW, Math.max(1, T * 0.02));
  g.fillStyle = theme === 'castle' ? '#b39ddb' : '#8d6e63';
  g.fillRect(0, wy0 - T * 0.12, WW, T * 0.14);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, wy0 - T * 0.12, WW, Math.max(1, T * 0.025));
  g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(0, wy0 + T * 0.02, WW, T * 0.05);
  if (theme === 'castle') {
    g.fillStyle = '#b39ddb';
    for (let k = 0; k < cols; k += 0.8) { rr(g, k * T, wy0 - T * 0.34, T * 0.42, T * 0.26, T * 0.03); paint(g, '#b39ddb', T, false); }
  } else if (theme === 'tree') {
    for (let k = 0; k < cols * 2; k++) {
      g.fillStyle = k % 3 ? '#66bb6a' : '#43a047';
      g.beginPath(); g.arc(k * T * 0.5 + T * 0.25, wy0 - T * 0.12, T * (0.26 + (k % 2) * 0.06), 0, Math.PI * 2); g.fill();
    }
  }
  // cuadro
  const px0 = house.pic * T;
  const py0 = T - wallH + T * 0.3;
  fr(g, px0 - T * 0.06, py0 - T * 0.06, T * 1.02, T * 0.77, T * 0.04, '#d4a056', '#8d6e3a', Math.max(1, T * 0.025));
  if (theme === 'castle' || theme === 'tree') {
    fr(g, px0, py0, T * 0.9, T * 0.65, T * 0.03, '#fff8e1', null);
    emoji(g, theme === 'castle' ? '🦄' : '🦉', px0 + T * 0.45, py0 + T * 0.33, T * 0.45);
  } else {
    g.save(); rr(g, px0, py0, T * 0.9, T * 0.65, T * 0.03); LAST = null; g.clip();
    g.fillStyle = lg(g, 0, py0, 0, py0 + T * 0.65, [[0, '#81d4fa'], [1, '#e1f5fe']]); g.fillRect(px0, py0, T * 0.9, T * 0.65);
    g.fillStyle = '#fff176'; g.beginPath(); g.arc(px0 + T * 0.7, py0 + T * 0.18, T * 0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7986cb'; g.beginPath(); g.moveTo(px0, py0 + T * 0.5); g.lineTo(px0 + T * 0.3, py0 + T * 0.2); g.lineTo(px0 + T * 0.55, py0 + T * 0.5); g.closePath(); g.fill();
    g.fillStyle = '#9fa8da'; g.beginPath(); g.moveTo(px0 + T * 0.35, py0 + T * 0.5); g.lineTo(px0 + T * 0.62, py0 + T * 0.27); g.lineTo(px0 + T * 0.9, py0 + T * 0.5); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(px0 + T * 0.24, py0 + T * 0.26); g.lineTo(px0 + T * 0.3, py0 + T * 0.2); g.lineTo(px0 + T * 0.36, py0 + T * 0.26); g.closePath(); g.fill();
    g.fillStyle = '#81c784'; g.fillRect(px0, py0 + T * 0.48, T * 0.9, T * 0.2);
    g.restore();
  }
}

// El suelo y la pared fijos se guardan en una imagen para no redibujarlos en cada fotograma.
let FLOOR_CACHE = null;
let LAST_T = 0;
export function drawRoom(g, T, house, W) {
  const map = house.map;
  const cols = map[0].length;
  const rows = map.length;
  const dpr = W.dpr || 0;
  SEASON = GRASS[W.season] ? W.season : 'verano';
  const stable = Math.abs(T - LAST_T) < 0.001;
  LAST_T = T;
  const top = Math.ceil((W.wallH - T + T * 0.6) * dpr) / (dpr || 1);
  const pw = Math.ceil(cols * T * dpr);
  const ph = Math.ceil((rows * T + top) * dpr);
  if (dpr && stable && pw * ph <= 6e6 && typeof document !== 'undefined') {
    const key = `${house.id}|${T.toFixed(3)}|${dpr}|${W.wallH.toFixed(3)}|${SEASON}`;
    if (!FLOOR_CACHE || FLOOR_CACHE.key !== key) {
      const cv = FLOOR_CACHE?.cv || document.createElement('canvas');
      cv.width = pw;
      cv.height = ph;
      const cg = cv.getContext('2d');
      cg.setTransform(dpr, 0, 0, dpr, 0, top * dpr);
      cg.clearRect(0, -top, cols * T, rows * T + top);
      floorStatic(cg, T, house, 0, 0, cols - 1, rows - 1);
      wallStatic(cg, T, house, W.wallH);
      FLOOR_CACHE = { key, cv };
    }
    g.drawImage(FLOOR_CACHE.cv, 0, -top, pw / dpr, ph / dpr);
  } else {
    const v = W.view;
    const x0 = v ? Math.max(0, Math.floor(v.x / T) - 1) : 0;
    const y0 = v ? Math.max(0, Math.floor(v.y / T) - 1) : 0;
    const x1 = v ? Math.min(cols - 1, Math.ceil((v.x + v.w) / T) + 1) : cols - 1;
    const y1 = v ? Math.min(rows - 1, Math.ceil((v.y + v.h) / T) + 1) : rows - 1;
    floorStatic(g, T, house, x0, y0, x1, y1);
    wallStatic(g, T, house, W.wallH);
  }
  // agua de la piscina (se mueve)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (map[y][x] !== 'w') continue;
      g.fillStyle = '#4fc3f7';
      g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = T * 0.05;
      g.beginPath();
      const o = Math.sin(W.time * 2 + x) * T * 0.1;
      g.moveTo(x * T + T * 0.15, y * T + T * 0.5 + o); g.quadraticCurveTo(x * T + T * 0.5, y * T + T * 0.35 + o, x * T + T * 0.85, y * T + T * 0.5 + o);
      g.stroke();
    }
  }
  // borde de la piscina
  g.strokeStyle = '#e0e0e0';
  g.lineWidth = T * 0.12;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (map[y][x] !== 'w') continue;
    const n = (dx, dy) => map[y + dy]?.[x + dx] === 'w';
    g.beginPath();
    if (!n(0, -1)) { g.moveTo(x * T, y * T); g.lineTo(x * T + T, y * T); }
    if (!n(0, 1)) { g.moveTo(x * T, y * T + T); g.lineTo(x * T + T, y * T + T); }
    if (!n(-1, 0)) { g.moveTo(x * T, y * T); g.lineTo(x * T, y * T + T); }
    if (!n(1, 0)) { g.moveTo(x * T + T, y * T); g.lineTo(x * T + T, y * T + T); }
    g.stroke();
  }
  // luz que entra por las ventanas (de día; al atardecer, naranja y más larga) con motas de polvo
  if (W.darkness < 0.3 && W.weather !== 'rain' && W.weather !== 'snow') {
    const a = 0.24 * (1 - W.darkness / 0.3);
    const h = (W.clockMin || 600) / 60;
    const late = h > 16.5 ? Math.min(1, (h - 16.5) / 2) : 0;
    const col = late ? `255,${Math.round(248 - 70 * late)},${Math.round(214 - 120 * late)}` : '255,248,214';
    const len = 4.2 + late * 1.5;
    const lean = 0.9 + late * 0.8;
    for (const wxT of house.windows) {
      const x0 = wxT * T;
      const ww = T * 1.3;
      const gr = g.createLinearGradient(0, T, 0, T * len);
      gr.addColorStop(0, `rgba(${col},${a})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x0 + T * 0.05, T); g.lineTo(x0 + ww - T * 0.05, T);
      g.lineTo(x0 + ww + T * lean, T * len); g.lineTo(x0 + T * (lean - 0.3), T * len);
      g.closePath(); g.fill();
      // motas de polvo que flotan en la luz
      g.fillStyle = `rgba(255,255,255,${0.55 * (1 - W.darkness / 0.3)})`;
      for (let i = 0; i < 7; i++) {
        const k = ((W.time * 0.05 + hash(i, 3, wxT)) % 1);
        const my = T * (1.2 + k * (len - 1.6));
        const mx = x0 + ww * hash(i, 5, wxT) + (my / T - 1) * T * (lean / len) * 0.8 + Math.sin(W.time * 0.7 + i) * T * 0.08;
        g.beginPath(); g.arc(mx, my, T * 0.018, 0, Math.PI * 2); g.fill();
      }
    }
  }
  // pared del fondo: lo que se mueve (lo fijo va en wallStatic)
  const wallH = W.wallH;
  const theme = house.theme;
  const wy0 = T - wallH;
  // ventanas: cielo según la hora, sol o luna, nubes, estrellas y cortinas
  const mins = W.clockMin;
  const sky = skyAt(mins, W.weather);
  for (const wxT of house.windows) {
    const wx = wxT * T;
    const wy = T - wallH + T * 0.22;
    const ww = T * 1.3;
    const wh = T * 0.95;
    // hueco con sombra
    fr(g, wx - T * 0.06, wy - T * 0.06, ww + T * 0.12, wh + T * 0.12, T * 0.12, 'rgba(0,0,0,0.12)', null);
    g.save();
    rr(g, wx, wy, ww, wh, T * 0.1);
    LAST = null;
    g.clip();
    g.fillStyle = lg(g, 0, wy, 0, wy + wh, [[0, sky[0]], [1, sky[1]]]);
    g.fillRect(wx, wy, ww, wh);
    const wet = W.weather === 'rain' || W.weather === 'snow';
    const h = mins / 60;
    if (!wet) {
      if (h >= 6.5 && h < 20) {
        // sol que cruza la ventana durante el día
        const k = (h - 6.5) / 13.5;
        const sx = wx + ww * (0.1 + k * 0.8);
        const sy = wy + wh * (0.75 - Math.sin(k * Math.PI) * 0.5);
        const sg = g.createRadialGradient(sx, sy, 0, sx, sy, T * 0.4);
        sg.addColorStop(0, 'rgba(255,241,118,0.9)'); sg.addColorStop(1, 'rgba(255,241,118,0)');
        g.fillStyle = sg; g.fillRect(sx - T * 0.4, sy - T * 0.4, T * 0.8, T * 0.8);
        g.fillStyle = h > 18 || h < 7.5 ? '#ffab40' : '#fff176';
        g.beginPath(); g.arc(sx, sy, T * 0.13, 0, Math.PI * 2); g.fill();
      } else {
        // estrellas y luna
        for (let i = 0; i < 9; i++) {
          const tw = 0.5 + 0.5 * Math.sin(W.time * 3 + i * 1.7);
          g.fillStyle = `rgba(255,255,255,${0.4 + tw * 0.6})`;
          g.beginPath(); g.arc(wx + ww * hash(i, 1, wxT), wy + wh * hash(i, 2, wxT) * 0.8, T * (0.015 + (i % 3) * 0.008), 0, Math.PI * 2); g.fill();
        }
        const mx = wx + ww * 0.7;
        const my = wy + wh * 0.3;
        g.fillStyle = '#fff9c4'; g.beginPath(); g.arc(mx, my, T * 0.14, 0, Math.PI * 2); g.fill();
        g.fillStyle = sky[0]; g.beginPath(); g.arc(mx + T * 0.06, my - T * 0.04, T * 0.12, 0, Math.PI * 2); g.fill();
      }
    }
    // nubes que pasan
    const cloudC = wet ? 'rgba(236,239,241,0.95)' : h >= 20 || h < 6 ? 'rgba(120,130,170,0.5)' : 'rgba(255,255,255,0.85)';
    for (let i = 0; i < (wet ? 3 : 2); i++) {
      const cx = wx + ((W.time * T * 0.06 + i * ww * 0.6 + wxT * T) % (ww + T * 0.8)) - T * 0.4;
      const cy = wy + wh * (0.25 + i * 0.3);
      g.fillStyle = cloudC;
      for (const [dx, dy, r] of [[0, 0, 0.13], [0.13, -0.05, 0.12], [0.25, 0, 0.1], [0.12, 0.04, 0.12]]) { g.beginPath(); g.arc(cx + dx * T, cy + dy * T, r * T, 0, Math.PI * 2); g.fill(); }
    }
    if (wet) {
      g.fillStyle = g.strokeStyle = W.weather === 'rain' ? 'rgba(66,165,245,0.8)' : '#ffffff';
      g.lineWidth = Math.max(1, T * 0.025);
      for (let i = 0; i < 12; i++) {
        const px = wx + ((i * 0.37 * ww + W.time * (W.weather === 'rain' ? 0 : 6)) % ww);
        const py = wy + ((i * 0.61 * wh + W.time * (W.weather === 'rain' ? 60 : 10)) % wh);
        if (W.weather === 'rain') { g.beginPath(); g.moveTo(px, py); g.lineTo(px - T * 0.03, py + T * 0.12); g.stroke(); }
        else { g.beginPath(); g.arc(px, py, T * 0.035, 0, Math.PI * 2); g.fill(); }
      }
    }
    // reflejo del cristal
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.moveTo(wx + ww * 0.1, wy + wh); g.lineTo(wx + ww * 0.35, wy); g.lineTo(wx + ww * 0.5, wy); g.lineTo(wx + ww * 0.25, wy + wh); g.closePath(); g.fill();
    g.restore();
    // marco y cruz
    rr(g, wx, wy, ww, wh, T * 0.1);
    LAST = null;
    g.lineWidth = T * 0.1; g.strokeStyle = '#ffffff'; g.stroke();
    g.lineWidth = Math.max(1, T * 0.02); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = T * 0.06;
    g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    // alféizar
    fr(g, wx - T * 0.12, wy + wh + T * 0.02, ww + T * 0.24, T * 0.1, T * 0.03, '#ffffff', '#cfd8dc', 1);
    // cortinas recogidas
    const cc = house.curtain || '#ff8a65';
    const sway = Math.sin(W.time * 0.8 + wxT) * T * 0.015;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? wx - T * 0.22 : wx + ww - T * 0.12;
      const cw = T * 0.34;
      g.beginPath();
      g.moveTo(x0, wy - T * 0.12);
      g.lineTo(x0 + cw, wy - T * 0.12);
      if (side < 0) { g.quadraticCurveTo(x0 + cw * 0.9 + sway, wy + wh * 0.5, x0 + cw * 0.55, wy + wh * 0.62); g.quadraticCurveTo(x0 + cw * 0.85, wy + wh * 0.85, x0 + cw * 0.9, wy + wh + T * 0.12); }
      else { g.quadraticCurveTo(x0 + cw * 0.1 + sway, wy + wh * 0.5, x0 + cw * 0.45, wy + wh * 0.62); g.quadraticCurveTo(x0 + cw * 0.15, wy + wh * 0.85, x0 + cw * 0.1, wy + wh + T * 0.12); }
      g.lineTo(side < 0 ? x0 : x0 + cw, wy + wh + T * 0.12);
      g.closePath();
      g.fillStyle = lg(g, x0, 0, x0 + cw, 0, [[0, shade(cc, 0.85)], [0.3, shade(cc, 1.15)], [0.6, cc], [1, shade(cc, 0.8)]]);
      g.fill();
      g.lineWidth = Math.max(1, T * 0.025); g.strokeStyle = shade(cc, 0.55); g.stroke();
      // lazo
      fr(g, x0 + cw * (side < 0 ? 0.35 : 0.3), wy + wh * 0.58, cw * 0.35, T * 0.06, T * 0.03, shade(cc, 0.7), null);
    }
    // barra
    fr(g, wx - T * 0.3, wy - T * 0.17, ww + T * 0.6, T * 0.06, T * 0.03, '#8d6e63', '#5d4037', 1);
    for (const ex of [wx - T * 0.3, wx + ww + T * 0.3]) { g.fillStyle = '#ffca28'; g.beginPath(); g.arc(ex, wy - T * 0.14, T * 0.05, 0, Math.PI * 2); g.fill(); }
  }
  // reloj
  const cx = house.clock * T;
  const cy = T - wallH + T * 0.6;
  g.beginPath(); g.arc(cx, cy, T * 0.36, 0, Math.PI * 2);
  g.fillStyle = '#8d6e63'; g.fill();
  g.beginPath(); g.arc(cx, cy, T * 0.3, 0, Math.PI * 2);
  g.fillStyle = lg(g, 0, cy - T * 0.3, 0, cy + T * 0.3, [[0, '#ffffff'], [1, '#f1ede6']]); g.fill();
  g.strokeStyle = '#5d4037'; g.lineWidth = Math.max(1, T * 0.025);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const r0 = i % 3 ? 0.24 : 0.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * T * r0, cy + Math.sin(a) * T * r0); g.lineTo(cx + Math.cos(a) * T * 0.27, cy + Math.sin(a) * T * 0.27); g.stroke(); }
  g.strokeStyle = INK;
  g.lineCap = 'round';
  g.lineWidth = T * 0.05;
  const ha = ((mins / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = (mins % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ha) * T * 0.16, cy + Math.sin(ha) * T * 0.16); g.stroke();
  g.lineWidth = T * 0.03;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ma) * T * 0.25, cy + Math.sin(ma) * T * 0.25); g.stroke();
  // banderines del castillo
  if (theme === 'castle') {
    const fy = wy0 + T * 0.04;
    g.strokeStyle = '#7e57c2'; g.lineWidth = Math.max(1, T * 0.02);
    g.beginPath(); g.moveTo(0, fy); g.lineTo(cols * T, fy); g.stroke();
    const fc = ['#f48fb1', '#ce93d8', '#ffd54f', '#80deea'];
    for (let k = 0, i = 0; k < cols; k += 0.55, i++) {
      g.beginPath(); g.moveTo(k * T, fy); g.lineTo((k + 0.45) * T, fy); g.lineTo((k + 0.225) * T, fy + T * 0.3); g.closePath();
      g.fillStyle = fc[i % fc.length]; g.fill();
    }
  }
  // guirnalda de Navidad
  if (W.xmas) {
    const gy = wy0 + T * (theme === 'castle' ? 0.42 : 0.1);
    g.strokeStyle = '#2e7d32'; g.lineWidth = T * 0.11; g.lineCap = 'round';
    g.beginPath();
    for (let k = 0; k < cols; k += 1.5) { g.moveTo(k * T, gy); g.quadraticCurveTo((k + 0.75) * T, gy + T * 0.32, (k + 1.5) * T, gy); }
    g.stroke();
    const pts = [];
    for (let k = 0; k < cols; k += 0.5) { const f = (k % 1.5) / 1.5; pts.push([k * T, gy + Math.sin(f * Math.PI) * T * 0.24]); }
    bulbs(g, T, pts, W, 0.05);
    for (let k = 0.75; k < cols; k += 3) emoji(g, '🎀', k * T, gy + T * 0.2, T * 0.26);
  }
}

// Un trozo de pared bajita (o de valla) en la casilla (x, y). Se dibuja ordenado con los muebles.
export function drawWallTile(g, T, map, x, y, theme, house) {
  const c = map[y][x];
  const fence = c === 'f';
  const isW = (dx, dy) => { const k = map[y + dy]?.[x + dx]; return k === (fence ? 'f' : '#'); };
  const cx = x * T + T / 2;
  const cy = y * T + T / 2;
  if (fence) {
    // valla de madera: listones con punta
    const col = theme === 'tree' ? '#a1887f' : '#ffffff';
    const hz = T * 0.5;
    g.fillStyle = shade(col, 0.82);
    if (isW(-1, 0) || isW(1, 0)) { g.fillRect(isW(-1, 0) ? x * T : cx, cy - hz * 0.55, isW(-1, 0) && isW(1, 0) ? T : T / 2, T * 0.07); g.fillRect(isW(-1, 0) ? x * T : cx, cy - hz * 0.2, isW(-1, 0) && isW(1, 0) ? T : T / 2, T * 0.07); }
    const posts = isW(0, -1) || isW(0, 1) ? [0.5] : [0.2, 0.5, 0.8];
    for (const k of posts) {
      const px = x * T + k * T;
      g.beginPath();
      g.moveTo(px - T * 0.07, cy + T * 0.08); g.lineTo(px - T * 0.07, cy - hz); g.lineTo(px, cy - hz - T * 0.09); g.lineTo(px + T * 0.07, cy - hz); g.lineTo(px + T * 0.07, cy + T * 0.08); g.closePath();
      g.fillStyle = lg(g, px - T * 0.07, 0, px + T * 0.07, 0, [[0, col], [1, shade(col, 0.85)]]); g.fill();
      g.lineWidth = Math.max(1, T * 0.02); g.strokeStyle = shade(col, 0.6); g.stroke();
    }
    if (isW(0, -1) || isW(0, 1)) { g.fillStyle = shade(col, 0.82); g.fillRect(cx - T * 0.05, isW(0, -1) ? y * T : cy, T * 0.1, isW(0, -1) && isW(0, 1) ? T : T / 2); }
    return;
  }
  // pared cortada (como en una casa de muñecas): arriba claro y la cara de delante pintada
  const th = T * 0.38;
  const hz = T * (theme === 'castle' ? 0.42 : 0.36);
  const top = theme === 'castle' ? '#d6cceb' : theme === 'tree' ? '#b08d6c' : '#f4ece3';
  const face = theme === 'castle' ? '#b9a9d6' : theme === 'tree' ? '#8d6e63' : shade(house?.wall || '#ffe0b2', 0.92);
  const parts = [];
  if (isW(-1, 0)) parts.push([x * T, cy - th / 2, T / 2 + 0.5, th]);
  if (isW(1, 0)) parts.push([cx - 0.5, cy - th / 2, T / 2 + 1, th]);
  if (isW(0, -1) && y > 1) parts.push([cx - th / 2, y * T - 0.5, th, T / 2 + 1]);
  if (isW(0, 1)) parts.push([cx - th / 2, cy, th, T / 2 + 1]);
  parts.push([cx - th / 2, cy - th / 2, th, th]);
  // caras de delante (solo donde no sigue la pared hacia abajo)
  for (const [px, py, pw, ph] of parts) {
    if (py + ph >= cy + th / 2 - 1 && !(isW(0, 1) && pw === th && px === cx - th / 2)) {
      g.fillStyle = face;
      g.fillRect(px, py + ph - hz, pw, hz);
      g.fillStyle = 'rgba(0,0,0,0.07)';
      g.fillRect(px, py + ph - hz * 0.45, pw, hz * 0.45);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(px, py + ph - Math.max(1, T * 0.03), pw, Math.max(1, T * 0.03));
    }
  }
  for (const [px, py, pw, ph] of parts) {
    g.fillStyle = top;
    g.fillRect(px, py - hz, pw, ph);
  }
  // borde fino solo donde la pared termina
  g.strokeStyle = 'rgba(80,60,50,0.35)';
  g.lineWidth = Math.max(1, T * 0.02);
  g.beginPath();
  const L = cx - th / 2;
  const R = cx + th / 2;
  const U = cy - th / 2 - hz;
  const D = cy + th / 2 - hz;
  if (!isW(-1, 0)) { g.moveTo(L, U); g.lineTo(L, D); }
  if (!isW(1, 0)) { g.moveTo(R, U); g.lineTo(R, D); }
  if (!isW(0, -1) || y <= 1) { g.moveTo(L, U); g.lineTo(R, U); }
  if (!isW(0, 1)) { g.moveTo(L, D); g.lineTo(R, D); }
  if (isW(-1, 0) || isW(1, 0)) {
    const a = isW(-1, 0) ? x * T : L;
    const b = isW(1, 0) ? x * T + T : R;
    if (isW(0, -1) && y > 1) { g.moveTo(a, U); g.lineTo(L, U); g.moveTo(R, U); g.lineTo(b, U); }
    else { g.moveTo(a, U); g.lineTo(b, U); }
    if (!isW(0, 1)) { g.moveTo(a, D); g.lineTo(b, D); } else { g.moveTo(a, D); g.lineTo(L, D); g.moveTo(R, D); g.lineTo(b, D); }
  }
  if (isW(0, -1) && y > 1) { g.moveTo(L, y * T - hz); g.lineTo(L, U); g.moveTo(R, y * T - hz); g.lineTo(R, U); }
  if (isW(0, 1)) { g.moveTo(L, D); g.lineTo(L, y * T + T - hz); g.moveTo(R, D); g.lineTo(R, y * T + T - hz); }
  g.stroke();
  if (theme === 'castle' && (x + y) % 2 === 0) box(g, cx - th * 0.35, cy - th * 0.35, th * 0.7, th * 0.7, hz * 1.35, '#d1c4e9', T, 0);
}

// Casa completa: suelo, paredes y muebles ordenados de atrás a delante. extra = [{ s, d() }] (personaje...).
// opt.override: { uid, x, y } para dibujar un mueble en otro sitio (al arrastrarlo).
export function drawHouse(g, T, house, items, W, extra = [], opt = {}) {
  drawRoom(g, T, house, W);
  const pos = (it) => (opt.override && opt.override.uid === it.uid ? opt.override : it);
  for (const it of items) {
    const t = TYPES[it.type];
    if (t.flat) { const p = pos(it); t.draw(g, p.x * T, p.y * T, T, it, W); }
  }
  for (const it of items) {
    const t = TYPES[it.type];
    if (!t.flat) furnitureShadow(g, T, pos(it), t);
  }
  opt.afterFloor?.();
  const ents = [...extra];
  for (const it of items) {
    const t = TYPES[it.type];
    if (t.flat) continue;
    const p = pos(it);
    ents.push({ s: p.y + (t.front ? t.backSort ?? 0.5 : t.h), d: () => t.draw(g, p.x * T, p.y * T, T, it, W) });
    if (t.front) ents.push({ s: p.y + t.h, d: () => t.front(g, p.x * T, p.y * T, T, it, W) });
  }
  const map = house.map;
  for (let y = 1; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      const c = map[y][x];
      if (c === '#' || c === 'f') ents.push({ s: y + 0.5, d: () => drawWallTile(g, T, map, x, y, house.theme, house) });
    }
  }
  ents.sort((a, b) => a.s - b.s);
  for (const e of ents) e.d();
}

export const worldSize = (house) => ({ cols: house.map[0].length, rows: house.map.length });

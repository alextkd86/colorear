// Mi Vida: muebles dibujados con canvas en vista 3/4 (desplazados hacia arriba según su altura).
// Cada mueble ocupa w×h casillas. (px, py) = esquina superior izquierda de su sitio en el suelo.

const INK = 'rgba(59,47,47,0.85)';

export function shade(col, f) {
  let r; let g; let b;
  if (col.startsWith('#')) {
    const n = parseInt(col.slice(1), 16);
    r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
  } else {
    [r, g, b] = col.match(/\d+/g).map(Number);
  }
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  else g.rect(x, y, w, h);
}

function paint(g, color, T, stroke = true) {
  g.fillStyle = color;
  g.fill();
  if (stroke) {
    g.lineWidth = Math.max(1, T * 0.04);
    g.strokeStyle = INK;
    g.stroke();
  }
}

// Caja: cara de arriba y cara de delante.
export function box(g, x, y, w, d, hz, color, T, r = 0.08) {
  const rad = T * r;
  rr(g, x, y + d - hz, w, hz, rad);
  paint(g, shade(color, 0.8), T);
  rr(g, x, y - hz, w, d, rad);
  paint(g, color, T);
}

function emoji(g, ch, x, y, size) {
  g.font = `${size}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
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
    const sleeper = W.sleeper;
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
    if (W.using === 'shower') {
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
    g.fillStyle = W.using === 'shower' ? 'rgba(236,247,252,0.88)' : 'rgba(178,235,242,0.35)';
    g.fill();
    g.lineWidth = Math.max(1, T * 0.05);
    g.strokeStyle = '#90a4ae';
    g.stroke();
    if (W.using === 'shower') {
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
    if (W.tvOn) {
      const hue = (W.time * 60) % 360;
      g.fillStyle = `hsla(${hue},90%,70%,0.45)`;
      g.beginPath(); g.ellipse(x + w / 2, y - T * 0.9, tw * 0.75, T * 0.6, 0, 0, Math.PI * 2); g.fill();
    }
    rr(g, tx, y - T * 1.2, tw, T * 0.95, T * 0.08);
    paint(g, '#37474f', T);
    rr(g, tx + T * 0.15, y - T * 1.05, tw - T * 0.3, T * 0.12, T * 0.05);
    paint(g, '#546e7a', T, false);
    g.fillStyle = W.tvOn ? '#69f0ae' : '#b0bec5';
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
      paint(g, W.using === 'stove' ? '#ff7043' : '#455a64', T, false);
    }
    g.fillStyle = '#263238';
    rr(g, x + T * 0.2, y + T * 0.9 - T * 0.5, T * 0.6, T * 0.3, T * 0.05); g.fill();
    if (W.using === 'stove') {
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
    if (W.using === 'sink') {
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
    if (W.plate) {
      g.beginPath(); g.ellipse(x + T * (W.plate.x + 0.5), top + T * 0.35, T * 0.3, T * 0.2, 0, 0, Math.PI * 2);
      paint(g, '#ffffff', T);
      emoji(g, W.plate.food, x + T * (W.plate.x + 0.5), top + T * 0.3, T * 0.38);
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
    if (W.using === 'pc') {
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

// Tipos de mueble. use = sitio donde se pone el personaje (casilla, puede tener decimales).
// approach = casilla desde la que se entra; pose: stand | sit | lie | hidden.
export const TYPES = {
  bed: { name: 'Cama', emoji: '🛏️', w: 2, h: 3, draw: DRAW.bed },
  nightstand: { name: 'Lámpara', emoji: '💡', w: 1, h: 1, draw: DRAW.nightstand },
  bookshelf: { name: 'Estantería', emoji: '📚', w: 2, h: 1, draw: DRAW.bookshelf },
  sofa: { name: 'Sofá', emoji: '🛋️', w: 3, h: 1, draw: DRAW.sofa },
  plant: { name: 'Planta', emoji: '🪴', w: 1, h: 1, draw: DRAW.plant },
  shower: { name: 'Ducha', emoji: '🚿', w: 2, h: 2, draw: DRAW.shower, front: DRAW.showerFront },
  tv: { name: 'Tele', emoji: '📺', w: 3, h: 1, draw: DRAW.tv },
  rug: { name: 'Alfombra', emoji: '🟠', w: 3, h: 3, draw: DRAW.rug, flat: true, walk: true },
  fridge: { name: 'Nevera', emoji: '🧊', w: 1, h: 1, draw: DRAW.fridge },
  stove: { name: 'Cocina', emoji: '🍳', w: 1, h: 1, draw: DRAW.stove },
  sink: { name: 'Fregadero', emoji: '🚰', w: 1, h: 1, draw: DRAW.sink },
  table: { name: 'Mesa', emoji: '🍽️', w: 2, h: 1, draw: DRAW.table },
  chair: { name: 'Silla', emoji: '🪑', w: 1, h: 1, draw: DRAW.chair },
  desk: { name: 'Escritorio', emoji: '💻', w: 2, h: 1, draw: DRAW.desk },
  door: { name: 'Puerta', emoji: '🚪', w: 1, h: 1, draw: DRAW.door, flat: true, walk: true },
};

// Casa estudio: 13×10 casillas contando paredes. Dentro: x 1..11, y 1..8. Puerta abajo en x=6.
export const STUDIO = {
  cols: 13,
  rows: 10,
  door: { x: 6, y: 9 },
  wall: '#ffe0b2',
  floor: ['#e8c9a0', '#dfbd92'],
  items: [
    { id: 'bed', type: 'bed', x: 1, y: 1, color: '#7986cb', use: { x: 1.5, y: 2, pose: 'lie' }, approach: [3, 2] },
    { id: 'lamp', type: 'nightstand', x: 3, y: 1, approach: [3, 2] },
    { id: 'shelf', type: 'bookshelf', x: 4, y: 1, approach: [4, 2] },
    { id: 'sofa', type: 'sofa', x: 6, y: 1, color: '#4db6ac', use: { x: 7, y: 1.3, pose: 'sit', sort: 2.05 }, approach: [7, 2] },
    { id: 'plant', type: 'plant', x: 9, y: 1, approach: [9, 2] },
    { id: 'shower', type: 'shower', x: 10, y: 1, use: { x: 10.5, y: 2.05, pose: 'stand', sort: 2.95 }, approach: [9, 2] },
    { id: 'tv', type: 'tv', x: 6, y: 3, approach: [7, 2] },
    { id: 'rug', type: 'rug', x: 3, y: 4, color: '#f48fb1' },
    { id: 'fridge', type: 'fridge', x: 11, y: 4, approach: [10, 4] },
    { id: 'stove', type: 'stove', x: 11, y: 5, approach: [10, 5] },
    { id: 'sink', type: 'sink', x: 11, y: 6, approach: [10, 6] },
    { id: 'chair1', type: 'chair', x: 7, y: 4, color: '#f48fb1', use: { x: 7, y: 4.1, pose: 'sit', sort: 5.5 }, approach: [6, 4] },
    { id: 'chair2', type: 'chair', x: 8, y: 4, color: '#81d4fa', use: { x: 8, y: 4.1, pose: 'sit', sort: 5.5 }, approach: [9, 4] },
    { id: 'table', type: 'table', x: 7, y: 5, approach: [6, 5] },
    { id: 'deskchair', type: 'chair', x: 1, y: 6, color: '#ffcc80', use: { x: 1, y: 6.1, pose: 'sit', sort: 7.5 }, approach: [2, 6] },
    { id: 'desk', type: 'desk', x: 1, y: 7, approach: [2, 6] },
    { id: 'door', type: 'door', x: 6, y: 9, approach: [6, 8] },
  ],
};

// Dibujo de la pared del fondo (con ventana) y de las paredes bajas recortadas.
export function drawRoom(g, T, house, W) {
  const { cols, rows } = house;
  // suelo
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      g.fillStyle = house.floor[(x + y) % 2];
      g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 1; y < rows - 1; y++) g.fillRect(T, y * T, (cols - 2) * T, 1);
  // pared del fondo
  const wallH = W.wallH;
  g.fillStyle = house.wall;
  g.fillRect(0, T - wallH, cols * T, wallH);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = 0; x < cols * 2; x++) if (x % 2) g.fillRect(x * T * 0.5, T - wallH, T * 0.5, wallH);
  g.fillStyle = '#a1887f';
  g.fillRect(0, T - T * 0.12, cols * T, T * 0.12);
  g.fillStyle = '#8d6e63';
  g.fillRect(0, T - wallH - T * 0.12, cols * T, T * 0.14);
  // ventana
  const wx = 8.6 * T;
  const wy = T - wallH + T * 0.22;
  const ww = T * 1.3;
  const wh = T * 0.95;
  const night = W.darkness > 0.3;
  const sky = g.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, night ? '#1a237e' : '#81d4fa');
  sky.addColorStop(1, night ? '#3949ab' : '#e1f5fe');
  rr(g, wx, wy, ww, wh, T * 0.1);
  g.fillStyle = sky;
  g.fill();
  g.lineWidth = T * 0.1;
  g.strokeStyle = '#fff';
  g.stroke();
  g.lineWidth = T * 0.06;
  g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
  emoji(g, night ? '🌙' : '☀️', wx + ww * 0.27, wy + wh * 0.28, T * 0.32);
  if (!night) emoji(g, '☁️', wx + ww * 0.72, wy + wh * 0.72, T * 0.3);
  else emoji(g, '⭐', wx + ww * 0.75, wy + wh * 0.72, T * 0.2);
  // reloj de pared
  const cx = 2.2 * T;
  const cy = T - wallH + T * 0.6;
  g.beginPath(); g.arc(cx, cy, T * 0.32, 0, Math.PI * 2);
  paint(g, '#ffffff', T);
  const mins = W.clockMin;
  g.strokeStyle = INK;
  g.lineCap = 'round';
  g.lineWidth = T * 0.05;
  const ha = ((mins / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = (mins % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ha) * T * 0.16, cy + Math.sin(ha) * T * 0.16); g.stroke();
  g.lineWidth = T * 0.03;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ma) * T * 0.25, cy + Math.sin(ma) * T * 0.25); g.stroke();
  // cuadro
  rr(g, 5.3 * T, T - wallH + T * 0.3, T * 0.9, T * 0.65, T * 0.05);
  paint(g, '#fff8e1', T);
  emoji(g, '🌈', 5.75 * T, T - wallH + T * 0.63, T * 0.45);
}

// Paredes laterales y de abajo, bajitas, para ver dentro (como una casa de muñecas).
export function drawLowWalls(g, T, house) {
  const { cols, rows, door } = house;
  const hz = T * 0.3;
  const c = '#bcaaa4';
  box(g, 0, T, T * 0.45, (rows - 1) * T, hz, c, T, 0.05);
  box(g, (cols - 0.45) * T, T, T * 0.45, (rows - 1) * T, hz, c, T, 0.05);
  box(g, 0, (rows - 1) * T + T * 0.3, door.x * T, T * 0.45, hz, c, T, 0.05);
  box(g, (door.x + 1) * T, (rows - 1) * T + T * 0.3, (cols - door.x - 1) * T, T * 0.45, hz, c, T, 0.05);
}

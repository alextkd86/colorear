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
function bulbs(g, T, pts, W, r = 0.055) {
  pts.forEach(([px, py], i) => {
    const lit = (Math.floor(W.time * 2.5) + i) % 3 !== 0;
    const c = XCOLS[i % XCOLS.length];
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
    g.strokeStyle = '#ffd54f'; g.lineWidth = Math.max(1, T * 0.035);
    g.beginPath(); g.moveTo(cx - T * 0.45, base - T * 0.32); g.quadraticCurveTo(cx, base - T * 0.18, cx + T * 0.4, base - T * 0.55); g.stroke();
    g.beginPath(); g.moveTo(cx - T * 0.32, base - T * 0.85); g.quadraticCurveTo(cx, base - T * 0.72, cx + T * 0.28, base - T * 1.05); g.stroke();
    bulbs(g, T, pts, W);
    // estrella
    const sy = base - T * 1.66;
    const tw = 1 + Math.sin(W.time * 4) * 0.08;
    g.save(); g.translate(cx, sy); g.scale(tw, tw);
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = T * (i % 2 ? 0.09 : 0.21); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); paint(g, '#ffd740', T);
    g.restore();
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
    id: 'studio', name: 'Estudio', emoji: '🏠', price: 0, map: STUDIO_MAP, wall: '#ffe0b2', carpet: '#f8bbd0',
    windows: [8.6], clock: 2.2, pic: 5.3,
    items: [I('bed', 1, 1, '#7986cb'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('sofa', 6, 1, '#4db6ac'), I('plant', 9, 1), I('shower', 10, 1),
      I('tv', 6, 3), I('rug', 3, 4, '#f48fb1'), I('fridge', 11, 4), I('stove', 11, 5), I('sink', 11, 6), I('dining', 7, 4), I('desk', 1, 6), I('wardrobe', 11, 8)],
  },
  {
    id: 'casita', name: 'Casita', emoji: '🏡', price: 500, map: CASITA_MAP, wall: '#e1f5fe', carpet: '#d1c4e9',
    windows: [9.2], clock: 2.6, pic: 4.6,
    items: [I('bed', 1, 1, '#81c784'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('rug', 2, 5, '#ffcc80'), I('desk', 1, 7), I('toybox', 5, 9),
      I('shower', 13, 1), I('sink', 12, 1), I('plant', 7, 1), I('sofa', 8, 1, '#7e57c2'), I('tv', 8, 3), I('armchair', 9, 9, '#ffb74d'),
      I('fridge', 14, 5), I('stove', 14, 6), I('sink', 14, 7), I('dining', 11, 6), I('floorlamp', 7, 9), I('flowers', 13, 9), I('wardrobe', 5, 4, '#f8bbd0')],
  },
  {
    id: 'garden', name: 'Casa con jardín', emoji: '🌳', price: 1500, map: GARDEN_MAP, wall: '#fff9c4', carpet: '#c8e6c9',
    windows: [9.4, 11.6], clock: 2.4, pic: 4.6,
    items: [I('bed', 1, 1, '#ffb74d'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('rug', 3, 4, '#81d4fa'), I('desk', 1, 6),
      I('shower', 14, 1), I('sink', 16, 1), I('plant', 7, 1), I('sofa', 8, 1, '#ef5350'), I('bigplant', 12, 1), I('tv', 8, 3),
      I('fridge', 16, 5), I('stove', 16, 6), I('sink', 16, 7), I('dining', 13, 5), I('floorlamp', 7, 7), I('easel', 11, 7),
      I('trampoline', 2, 9), I('flowerbed', 5, 9), I('wardrobe', 1, 5, '#90caf9'), I('tree', 1, 9), I('tree', 16, 9), I('slide', 12, 9), I('flowers', 8, 11)],
  },
  {
    id: 'mansion', name: 'Mansión', emoji: '🏰', price: 5000, map: MANSION_MAP, wall: '#f3e5f5', carpet: '#f8bbd0',
    windows: [9.2, 12.0], clock: 2.6, pic: 5.0,
    items: [I('bedroyal', 1, 1, '#f48fb1'), I('nightstand', 3, 1), I('bookshelf', 4, 1), I('wardrobe', 6, 1, '#ffffff'), I('rug', 4, 2, '#ce93d8'),
      I('toybox', 1, 6), I('easel', 2, 6), I('piano', 4, 6), I('rug', 3, 8, '#ffcc80'), I('trampoline', 1, 9),
      I('plant', 8, 1), I('sofa', 9, 1, '#7e57c2'), I('bigplant', 13, 1), I('tv', 9, 3), I('armchair', 8, 4, '#f06292'), I('aquarium', 12, 6), I('desk', 10, 9), I('floorlamp', 13, 10),
      I('bathtub', 15, 1), I('sink', 18, 1), I('shower', 17, 3),
      I('fridge', 18, 6), I('stove', 18, 7), I('sink', 18, 8), I('dining', 15, 8),
      I('tree', 1, 12), I('flowerbed', 2, 14), I('slide', 5, 12), I('tree', 18, 12), I('flowers', 10, 14), I('doghouse', 7, 13)],
  },
  {
    id: 'treehouse', name: 'Casa del árbol', emoji: '🌲', price: 3000, map: TREE_MAP, wall: '#c8a27a', carpet: '#aed581', theme: 'tree',
    windows: [8.2, 14.9], clock: 2.4, pic: 10.6,
    items: [I('bed', 1, 1, '#81c784'), I('nightstand', 3, 1), I('wardrobe', 4, 1, '#bc8f6a'), I('desk', 1, 5), I('toybox', 4, 6, '#aed581'),
      I('sofa', 7, 1, '#ffb74d'), I('bookshelf', 10, 1), I('bigplant', 12, 1), I('tv', 7, 3), I('telescope', 12, 4), I('rug', 8, 4, '#ffcc80'),
      I('sink', 14, 1), I('shower', 15, 1),
      I('sink', 14, 5), I('stove', 15, 5), I('fridge', 16, 5), I('dining', 7, 5),
      I('tree', 1, 8), I('hammock', 2, 9, '#42a5f5'), I('flowerbed', 5, 8), I('trampoline', 12, 8, '#66bb6a'), I('tree', 16, 8), I('chest', 15, 10), I('flowers', 7, 10)],
  },
  {
    id: 'castle', name: 'Castillo de princesa', emoji: '🏰', price: 10000, map: CASTLE_MAP, wall: '#ede7f6', carpet: '#f8bbd0', theme: 'castle',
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

const FLOOR = {
  '.': ['#e8c9a0', '#dfbd92'],
  D: ['#e8c9a0', '#dfbd92'],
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
    g.strokeStyle = 'rgba(120,80,40,0.22)';
    g.lineWidth = Math.max(0.6, T * 0.025);
    g.beginPath();
    for (let i = 1; i < 3; i++) { g.moveTo(X, Y + (T * i) / 3); g.lineTo(X + T, Y + (T * i) / 3); }
    for (let i = 0; i < 3; i++) {
      const jx = X + T * ((i % 2 ? 0.35 : 0.8) + (y % 2) * 0.1);
      g.moveTo(jx, Y + (T * i) / 3); g.lineTo(jx, Y + (T * (i + 1)) / 3);
    }
    g.stroke();
    if (hash(x, y) < 0.35) {
      g.fillStyle = 'rgba(120,80,40,0.14)';
      g.beginPath(); g.ellipse(X + T * (0.2 + hash(x, y, 1) * 0.6), Y + T * (0.17 + Math.floor(hash(x, y, 2) * 3) / 3), T * 0.05, T * 0.025, 0, 0, Math.PI * 2); g.fill();
    }
  } else if (c === ',') {
    g.strokeStyle = 'rgba(120,144,156,0.28)';
    g.lineWidth = Math.max(0.6, T * 0.025);
    g.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath(); g.moveTo(X + T * 0.12, Y + T * 0.12); g.lineTo(X + T * 0.4, Y + T * 0.12); g.lineTo(X + T * 0.12, Y + T * 0.4); g.closePath(); g.fill();
  } else if (c === 'c') {
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(X + T * hash(x, y, i), Y + T * hash(x, y, i + 5), T * 0.03, 0, Math.PI * 2); g.fill(); }
  } else if (c === 'g') {
    g.strokeStyle = 'rgba(56,142,60,0.55)';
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
    if (hash(x, y, 9) < 0.12) emoji(g, hash(x, y, 10) < 0.5 ? '🌼' : '🌸', X + T * 0.5, Y + T * 0.5, T * 0.28);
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
  g.fillStyle = 'rgba(40,25,20,0.13)';
  rr(g, x + T * 0.06, y + T * 0.16, w - T * 0.02, d - T * 0.08, T * 0.25);
  g.fill();
}

// Suelo, piscina y pared del fondo.
export function drawRoom(g, T, house, W) {
  const map = house.map;
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      const c = map[y][x];
      if (c === '#' || c === 'f') continue;
      if (c === 'c') g.fillStyle = (x + y) % 2 ? house.carpet : shade(house.carpet, 0.96);
      else if (c === 'w') {
        g.fillStyle = '#4fc3f7';
        g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = T * 0.05;
        g.beginPath();
        const o = Math.sin(W.time * 2 + x) * T * 0.1;
        g.moveTo(x * T + T * 0.15, y * T + T * 0.5 + o); g.quadraticCurveTo(x * T + T * 0.5, y * T + T * 0.35 + o, x * T + T * 0.85, y * T + T * 0.5 + o);
        g.stroke();
        continue;
      } else g.fillStyle = (FLOOR[c] || FLOOR['.'])[(x + y) % 2];
      g.fillRect(x * T, y * T, T + 0.5, T + 0.5);
      floorDetail(g, T, c, x, y, house);
      if (c === 'E') emoji(g, '🚪', x * T + T * 0.5, y * T + T * 0.55, T * 0.5);
    }
  }
  // luz que entra por las ventanas (de día)
  if (W.darkness < 0.3 && W.weather !== 'rain' && W.weather !== 'snow') {
    const a = 0.22 * (1 - W.darkness / 0.3);
    for (const wxT of house.windows) {
      const x0 = wxT * T;
      const ww = T * 1.3;
      const gr = g.createLinearGradient(0, T, 0, T * 4.2);
      gr.addColorStop(0, `rgba(255,248,214,${a})`);
      gr.addColorStop(1, 'rgba(255,248,214,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x0 + T * 0.05, T); g.lineTo(x0 + ww - T * 0.05, T);
      g.lineTo(x0 + ww + T * 0.9, T * 4.2); g.lineTo(x0 + T * 0.6, T * 4.2);
      g.closePath(); g.fill();
    }
  }
  // sombra suave al pie de la pared del fondo
  const sh = g.createLinearGradient(0, T, 0, T * 1.35);
  sh.addColorStop(0, 'rgba(60,40,30,0.16)');
  sh.addColorStop(1, 'rgba(60,40,30,0)');
  g.fillStyle = sh;
  g.fillRect(0, T, map[0].length * T, T * 0.35);
  // borde de la piscina
  g.strokeStyle = '#e0e0e0';
  g.lineWidth = T * 0.12;
  for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) {
    if (map[y][x] !== 'w') continue;
    const n = (dx, dy) => map[y + dy]?.[x + dx] === 'w';
    g.beginPath();
    if (!n(0, -1)) { g.moveTo(x * T, y * T); g.lineTo(x * T + T, y * T); }
    if (!n(0, 1)) { g.moveTo(x * T, y * T + T); g.lineTo(x * T + T, y * T + T); }
    if (!n(-1, 0)) { g.moveTo(x * T, y * T); g.lineTo(x * T, y * T + T); }
    if (!n(1, 0)) { g.moveTo(x * T + T, y * T); g.lineTo(x * T + T, y * T + T); }
    g.stroke();
  }
  // pared del fondo
  const cols = map[0].length;
  const wallH = W.wallH;
  const theme = house.theme;
  const wy0 = T - wallH;
  g.fillStyle = house.wall;
  g.fillRect(0, wy0, cols * T, wallH);
  if (theme === 'castle') {
    // piedras
    const bh = T * 0.34;
    g.strokeStyle = 'rgba(110,90,140,0.25)';
    g.lineWidth = Math.max(1, T * 0.025);
    g.beginPath();
    for (let r = 0; r * bh < wallH; r++) {
      const ly = wy0 + r * bh;
      g.moveTo(0, ly); g.lineTo(cols * T, ly);
      for (let k = (r % 2) * 0.35; k < cols; k += 0.7) { g.moveTo(k * T, ly); g.lineTo(k * T, Math.min(T, ly + bh)); }
    }
    g.stroke();
  } else if (theme === 'tree') {
    // tablas de madera
    const bh = T * 0.28;
    for (let r = 0; r * bh < wallH; r++) {
      g.fillStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(90,60,30,0.08)';
      g.fillRect(0, wy0 + r * bh, cols * T, bh);
    }
    g.strokeStyle = 'rgba(90,60,30,0.3)';
    g.lineWidth = Math.max(1, T * 0.025);
    g.beginPath();
    for (let r = 1; r * bh < wallH; r++) { g.moveTo(0, wy0 + r * bh); g.lineTo(cols * T, wy0 + r * bh); }
    g.stroke();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = 0; x < cols * 2; x++) if (x % 2) g.fillRect(x * T * 0.5, wy0, T * 0.5, wallH);
  }
  g.fillStyle = theme === 'castle' ? '#9575cd' : '#a1887f';
  g.fillRect(0, T - T * 0.12, cols * T, T * 0.12);
  g.fillStyle = theme === 'castle' ? '#b39ddb' : '#8d6e63';
  g.fillRect(0, wy0 - T * 0.12, cols * T, T * 0.14);
  if (theme === 'castle') {
    // almenas
    g.fillStyle = '#b39ddb';
    for (let k = 0; k < cols; k += 0.8) g.fillRect(k * T, wy0 - T * 0.34, T * 0.42, T * 0.24);
  } else if (theme === 'tree') {
    // hojas por encima
    for (let k = 0; k < cols * 2; k++) {
      g.fillStyle = k % 3 ? '#66bb6a' : '#43a047';
      g.beginPath(); g.arc(k * T * 0.5 + T * 0.25, wy0 - T * 0.12, T * (0.26 + (k % 2) * 0.06), 0, Math.PI * 2); g.fill();
    }
  }
  const night = W.darkness > 0.3;
  for (const wxT of house.windows) {
    const wx = wxT * T;
    const wy = T - wallH + T * 0.22;
    const ww = T * 1.3;
    const wh = T * 0.95;
    const sky = g.createLinearGradient(0, wy, 0, wy + wh);
    const wet = W.weather === 'rain' || W.weather === 'snow';
    sky.addColorStop(0, night ? '#1a237e' : wet ? '#90a4ae' : '#81d4fa');
    sky.addColorStop(1, night ? '#3949ab' : wet ? '#cfd8dc' : '#e1f5fe');
    rr(g, wx, wy, ww, wh, T * 0.1);
    g.fillStyle = sky;
    g.fill();
    g.lineWidth = T * 0.1;
    g.strokeStyle = '#fff';
    g.stroke();
    g.lineWidth = T * 0.06;
    g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    if (W.weather === 'rain' || W.weather === 'snow') {
      g.save();
      rr(g, wx, wy, ww, wh, T * 0.1);
      g.clip();
      emoji(g, '☁️', wx + ww * 0.3, wy + wh * 0.25, T * 0.4);
      emoji(g, '☁️', wx + ww * 0.75, wy + wh * 0.2, T * 0.35);
      g.fillStyle = g.strokeStyle = W.weather === 'rain' ? 'rgba(66,165,245,0.8)' : '#ffffff';
      g.lineWidth = Math.max(1, T * 0.025);
      for (let i = 0; i < 10; i++) {
        const px = wx + ((i * 0.37 * ww + W.time * (W.weather === 'rain' ? 0 : 6)) % ww);
        const py = wy + ((i * 0.61 * wh + W.time * (W.weather === 'rain' ? 60 : 10)) % wh);
        if (W.weather === 'rain') { g.beginPath(); g.moveTo(px, py); g.lineTo(px - T * 0.03, py + T * 0.12); g.stroke(); }
        else { g.beginPath(); g.arc(px, py, T * 0.035, 0, Math.PI * 2); g.fill(); }
      }
      g.restore();
    } else {
      emoji(g, night ? '🌙' : '☀️', wx + ww * 0.27, wy + wh * 0.28, T * 0.32);
      emoji(g, night ? '⭐' : '☁️', wx + ww * 0.72, wy + wh * 0.72, T * (night ? 0.2 : 0.3));
    }
  }
  // reloj
  const cx = house.clock * T;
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
  rr(g, house.pic * T, T - wallH + T * 0.3, T * 0.9, T * 0.65, T * 0.05);
  paint(g, '#fff8e1', T);
  emoji(g, theme === 'castle' ? '🦄' : theme === 'tree' ? '🦉' : '🌈', house.pic * T + T * 0.45, T - wallH + T * 0.63, T * 0.45);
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
export function drawWallTile(g, T, map, x, y, theme) {
  const c = map[y][x];
  const fence = c === 'f';
  const isW = (dx, dy) => { const k = map[y + dy]?.[x + dx]; return k === (fence ? 'f' : '#'); };
  const th = T * (fence ? 0.18 : 0.42);
  const hz = T * (fence ? 0.45 : theme === 'castle' ? 0.4 : 0.32);
  const col = fence ? (theme === 'tree' ? '#a1887f' : '#ffffff') : theme === 'castle' ? '#c5b8e0' : theme === 'tree' ? '#a1887f' : '#bcaaa4';
  const cx = x * T + T / 2;
  const cy = y * T + T / 2;
  // brazos hacia las paredes vecinas
  if (isW(-1, 0)) box(g, x * T, cy - th / 2, T / 2, th, hz, col, T, 0);
  if (isW(1, 0)) box(g, cx, cy - th / 2, T / 2 + 0.5, th, hz, col, T, 0);
  if (isW(0, -1) && y > 1) box(g, cx - th / 2, y * T, th, T / 2, hz, col, T, 0);
  if (isW(0, 1)) box(g, cx - th / 2, cy, th, T / 2 + 0.5, hz, col, T, 0);
  box(g, cx - th / 2, cy - th / 2, th, th, hz * (fence ? 1.25 : 1), col, T, 0);
  if (theme === 'castle' && !fence && (x + y) % 2 === 0) box(g, cx - th * 0.35, cy - th * 0.35, th * 0.7, th * 0.7, hz * 1.35, '#d1c4e9', T, 0);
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
      if (c === '#' || c === 'f') ents.push({ s: y + 0.5, d: () => drawWallTile(g, T, map, x, y, house.theme) });
    }
  }
  ents.sort((a, b) => a.s - b.s);
  for (const e of ents) e.d();
}

export const worldSize = (house) => ({ cols: house.map[0].length, rows: house.map.length });

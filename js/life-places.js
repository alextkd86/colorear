// Mi Vida: sitios nuevos del barrio (colegio, playa, zoo, cine y mi huerto) y las recetas del huerto.

// ---------- 🌱 mi huerto ----------
// hours = horas del juego que tarda en crecer (regado tarda menos)
export const CROPS = {
  carrot: { emoji: '🥕', name: 'Zanahoria', hours: 2, price: 2, yield: 3 },
  lettuce: { emoji: '🥬', name: 'Lechuga', hours: 2, price: 2, yield: 2 },
  tomato: { emoji: '🍅', name: 'Tomate', hours: 3, price: 3, yield: 3 },
  potato: { emoji: '🥔', name: 'Patata', hours: 3, price: 3, yield: 3 },
  strawberry: { emoji: '🍓', name: 'Fresa', hours: 4, price: 4, yield: 4 },
  corn: { emoji: '🌽', name: 'Maíz', hours: 5, price: 4, yield: 3 },
  pumpkin: { emoji: '🎃', name: 'Calabaza', hours: 6, price: 5, yield: 1 },
};
export const VEG_RECIPES = [
  { id: 'salad', emoji: '🥗', name: 'Ensalada', need: { lettuce: 1, tomato: 1 }, gain: { hunger: 55, fun: 10 } },
  { id: 'juice', emoji: '🧃', name: 'Zumo de zanahoria', need: { carrot: 2 }, gain: { hunger: 25, energy: 20 } },
  { id: 'spaghetti', emoji: '🍝', name: 'Espaguetis con tomate', need: { tomato: 2 }, gain: { hunger: 70 } },
  { id: 'fries', emoji: '🍟', name: 'Patatas fritas', need: { potato: 2 }, gain: { hunger: 50, fun: 20 } },
  { id: 'popcorn', emoji: '🍿', name: 'Palomitas', need: { corn: 1 }, gain: { hunger: 15, fun: 30 } },
  { id: 'strawcake', emoji: '🍰', name: 'Tarta de fresas', need: { strawberry: 3 }, gain: { hunger: 40, fun: 40 } },
  { id: 'soup', emoji: '🍲', name: 'Crema de calabaza', need: { pumpkin: 1, carrot: 1 }, gain: { hunger: 80, energy: 10 } },
  { id: 'stew', emoji: '🥘', name: 'Guiso de la huerta', need: { potato: 1, carrot: 1, tomato: 1 }, gain: { hunger: 90, fun: 15 } },
];
export const PLOTS_START = 4;
export const PLOTS_MAX = 6;
export const PLOT_PRICE = 150;

export function vegInit(S) {
  if (!S.veg) S.veg = { plots: Array(PLOTS_START).fill(null), store: {}, book: {} };
  if (!S.veg.store) S.veg.store = {};
  if (!S.veg.book) S.veg.book = {};
  return S.veg;
}
// 0 = recién plantado ... 1 = listo para recoger
export function plotProgress(p, S) {
  if (!p) return 0;
  const c = CROPS[p.crop];
  const need = c.hours * 60 * (p.water ? 0.6 : 1);
  return Math.max(0, Math.min(1, (S.t - p.at) / need));
}
export const storeText = (S) => {
  const st = S.veg?.store || {};
  const parts = Object.entries(st).filter(([, n]) => n > 0).map(([k, n]) => `${CROPS[k].emoji}${n}`);
  return parts.length ? parts.join(' ') : 'nada todavía';
};
export const needText = (r) => Object.entries(r.need).map(([k, n]) => CROPS[k].emoji.repeat(n)).join(' + ');
export const canCook = (r, S) => Object.entries(r.need).every(([k, n]) => (S.veg?.store?.[k] || 0) >= n);

// ---------- 🎬 cine: pelis cortas dibujadas (historias inventadas) ----------
export const FILMS = [
  { id: 'moon', emoji: '🚀', name: 'Viaje a la Luna', len: 16 },
  { id: 'dino', emoji: '🦕', name: 'El dinosaurio bailarín', len: 16 },
  { id: 'sea', emoji: '🐠', name: 'Aventura bajo el mar', len: 16 },
];

function em(g, ch, x, y, s, rot = 0, flip = false) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.font = `${s}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(ch, 0, 0);
  g.restore();
}
const ease = (u) => u * u * (3 - 2 * u);
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

// Dibuja la peli dentro del rectángulo (x, y, w, h). t = segundos desde que empezó.
export function drawFilm(g, id, x, y, w, h, t, len) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const s = Math.min(w, h);
  if (id === 'moon') {
    g.fillStyle = '#0d1b3e'; g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) {
      const sx = x + ((i * 97) % 100) / 100 * w;
      const sy = y + ((i * 53) % 100) / 100 * h;
      g.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))})`;
      g.fillRect(sx, sy, 2, 2);
    }
    // la Tierra abajo y la Luna arriba
    em(g, '🌍', x + w * 0.15, y + h * (0.85 + seg(t, 3, 8) * 0.4), s * 0.35);
    const mz = 0.25 + ease(seg(t, 2, 9)) * 0.35;
    em(g, '🌕', x + w * 0.78, y + h * 0.3, s * mz);
    let rx; let ry; let rot = -0.6;
    if (t < 9) { const u = ease(seg(t, 0.5, 9)); rx = x + w * (0.12 + u * 0.6); ry = y + h * (0.9 - u * 0.55); }
    else { rx = x + w * 0.72; ry = y + h * 0.42; rot = 0; }
    if (t < 9) for (let i = 0; i < 6; i++) em(g, '💨', rx - (i + 1) * s * 0.05, ry + (i + 1) * s * 0.05, s * 0.06 * (1 - i / 7));
    em(g, '🚀', rx, ry, s * 0.18, rot + 0.8);
    if (t > 9.5) {
      const u = seg(t, 9.5, 12);
      em(g, '🧑‍🚀', x + w * 0.6, y + h * (0.32 - Math.abs(Math.sin(t * 2)) * 0.05 * u), s * 0.14 * u);
      em(g, '🚩', x + w * 0.83, y + h * 0.18, s * 0.1 * u);
    }
    if (t > 12) em(g, '⭐', x + w * (0.3 + Math.sin(t * 3) * 0.05), y + h * 0.2, s * 0.08);
  } else if (id === 'dino') {
    const sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#ffcc80'); sky.addColorStop(1, '#fff3e0');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    em(g, '🌋', x + w * 0.8, y + h * 0.55, s * 0.4);
    em(g, '🌴', x + w * 0.12, y + h * 0.6, s * 0.35);
    g.fillStyle = '#8bc34a'; g.fillRect(x, y + h * 0.78, w, h * 0.22);
    const beat = Math.abs(Math.sin(t * 5));
    const dx = t < 4 ? x + w * (-0.1 + seg(t, 0, 4) * 0.55) : x + w * 0.45;
    em(g, '🦕', dx, y + h * 0.66 - beat * h * (t > 4 ? 0.1 : 0.03), s * 0.32, t > 4 ? Math.sin(t * 5) * 0.15 : 0, true);
    if (t > 4) for (let i = 0; i < 3; i++) em(g, ['🎵', '🎶', '🎵'][i], x + w * (0.3 + i * 0.18), y + h * (0.25 - ((t * 0.5 + i * 0.3) % 1) * 0.15), s * 0.08);
    if (t > 8) {
      const u = seg(t, 8, 10);
      em(g, '🦖', x + w * (1.1 - u * 0.4), y + h * 0.66 - Math.abs(Math.sin(t * 5 + 1)) * h * 0.08, s * 0.26, Math.sin(t * 5 + 1) * 0.15);
    }
    if (t > 11) em(g, '🥳', x + w * 0.45, y + h * 0.25, s * 0.12);
  } else {
    const sea = g.createLinearGradient(0, y, 0, y + h);
    sea.addColorStop(0, '#4fc3f7'); sea.addColorStop(1, '#01579b');
    g.fillStyle = sea; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffe0b2'; g.fillRect(x, y + h * 0.88, w, h * 0.12);
    em(g, '🪸', x + w * 0.1, y + h * 0.8, s * 0.2);
    em(g, '🌿', x + w * 0.9, y + h * 0.8, s * 0.2);
    for (let i = 0; i < 8; i++) {
      const by = y + h - ((t * 0.12 + i * 0.13) % 1) * h;
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(x + w * ((i * 0.37) % 1), by, 3 + (i % 3) * 2, 0, Math.PI * 2); g.stroke();
    }
    const fx = x + w * (0.1 + ((t * 0.06) % 1) * 0.85);
    em(g, '🐠', fx, y + h * (0.45 + Math.sin(t * 2) * 0.08), s * 0.16, 0, true);
    if (t > 4) em(g, '🐙', x + w * 0.7, y + h * (0.7 + Math.sin(t * 3) * 0.03), s * 0.16, Math.sin(t * 2) * 0.2);
    if (t > 7) { const u = seg(t, 7, 11); em(g, '🐳', x + w * (1.2 - u * 0.9), y + h * 0.28, s * 0.28, 0, false); }
    if (t > 11) { em(g, '💎', x + w * 0.5, y + h * 0.8, s * 0.12); em(g, '✨', x + w * 0.5, y + h * (0.7 - (t % 1) * 0.1), s * 0.08); }
  }
  // final
  if (t > len - 2.5) {
    const u = seg(t, len - 2.5, len - 1.5);
    g.fillStyle = `rgba(0,0,0,${u * 0.6})`; g.fillRect(x, y, w, h);
    g.globalAlpha = u;
    g.fillStyle = '#fff';
    g.font = `900 ${s * 0.16}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('FIN', x + w / 2, y + h / 2);
    g.globalAlpha = 1;
  }
  g.restore();
}

// ---------- fondos de los sitios nuevos ----------
// Devuelve dónde se pone el personaje (x relativo y si se sienta).
export function drawScene(id, g, W, H, U, t, P, S) {
  const gy = H * 0.68;
  if (id === 'school') {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#fffde7'); sky.addColorStop(1, '#fff8e1');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // pizarra
    const bx = W * 0.12; const by = H * 0.08; const bw = W * 0.5; const bh = H * 0.36;
    g.fillStyle = '#8d6e63'; g.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
    g.fillStyle = '#2e7d32'; g.fillRect(bx, by, bw, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = `800 ${U * 0.42}px system-ui, sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('2 + 3 = 5', bx + bw * 0.08, by + bh * 0.3);
    g.fillText('A B C', bx + bw * 0.08, by + bh * 0.7);
    em(g, '⭐', bx + bw * 0.8, by + bh * 0.3, U * 0.4);
    em(g, '🕐', W * 0.82, H * 0.15, U * 0.6);
    em(g, '🌍', W * 0.82, H * 0.42, U * 0.6);
    g.fillStyle = '#bcaaa4'; g.fillRect(0, gy, W, H - gy);
    // pupitres
    for (const k of [0.18, 0.82]) {
      g.fillStyle = '#ffb74d'; g.fillRect(W * k - U * 0.6, gy + U * 0.2, U * 1.2, U * 0.18);
      g.fillStyle = '#8d6e63'; g.fillRect(W * k - U * 0.5, gy + U * 0.38, U * 0.08, U * 0.6); g.fillRect(W * k + U * 0.42, gy + U * 0.38, U * 0.08, U * 0.6);
      em(g, k < 0.5 ? '📒' : '✏️', W * k, gy + U * 0.05, U * 0.35);
    }
    return {};
  }
  if (id === 'beach') {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.45);
    sky.addColorStop(0, '#81d4fa'); sky.addColorStop(1, '#e1f5fe');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    em(g, '☀️', W * 0.85, H * 0.14, U * 0.7);
    em(g, '☁️', W * ((0.2 + t * 0.01) % 1.2) - W * 0.1, H * 0.12, U * 0.6);
    // mar con olas
    const sy = H * 0.42;
    g.fillStyle = '#29b6f6'; g.fillRect(0, sy, W, H * 0.2);
    g.fillStyle = '#4fc3f7';
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, sy + H * 0.16 + Math.sin(x * 0.03 + t * 2) * H * 0.015);
    g.lineTo(W, sy); g.lineTo(0, sy); g.closePath(); g.fill();
    em(g, '⛵', W * ((0.1 + t * 0.015) % 1.1), sy + H * 0.04, U * 0.5);
    // arena
    g.fillStyle = '#ffe0b2';
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, H * 0.6 + Math.sin(x * 0.03 + t * 2) * H * 0.012);
    g.lineTo(W, H); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= W; x += 8) g.lineTo(x, H * 0.6 + Math.sin(x * 0.03 + t * 2) * H * 0.012);
    g.stroke();
    em(g, '⛱️', W * 0.15, H * 0.66, U * 1.2);
    em(g, '🐚', W * 0.28, H * 0.9, U * 0.3);
    em(g, '⭐', W * 0.86, H * 0.92, U * 0.28);
    if (P.anim === 'build') {
      const u = Math.min(1, (P.t - (P.animT0 || 0)) / 2);
      em(g, '🏰', W * 0.72, H * 0.86 - U * 0.4 * u, U * (0.3 + 0.7 * u));
    } else em(g, '🪣', W * 0.75, H * 0.88, U * 0.4);
    return {};
  }
  if (id === 'zoo') {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#b3e5fc'); sky.addColorStop(1, '#e8f5e9');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a5d6a7'; g.fillRect(0, gy, W, H - gy);
    // vallas y animales que se mueven
    g.strokeStyle = '#8d6e63'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, H * 0.55); g.lineTo(W, H * 0.55); g.moveTo(0, H * 0.62); g.lineTo(W, H * 0.62);
    for (let x = 0; x < W; x += U * 0.6) { g.moveTo(x, H * 0.5); g.lineTo(x, gy); }
    g.stroke();
    em(g, '🌳', W * 0.06, H * 0.35, U * 1.4);
    em(g, '🦒', W * 0.2, H * 0.38 + Math.sin(t * 1.2) * 3, U * 1.2);
    em(g, '🐘', W * 0.4, H * 0.45, U * 1.1, 0, Math.sin(t * 0.5) > 0);
    em(g, '🦁', W * 0.62, H * 0.48, U * 0.8);
    em(g, '🐧', W * (0.8 + Math.sin(t) * 0.05), H * 0.5, U * 0.6, 0, Math.cos(t) > 0);
    em(g, '🦩', W * 0.93, H * 0.45, U * 0.7);
    em(g, '🐒', W * 0.5, H * 0.18 + Math.abs(Math.sin(t * 3)) * U * 0.1, U * 0.6);
    return {};
  }
  if (id === 'cinema') {
    g.fillStyle = '#2b1d33'; g.fillRect(0, 0, W, H);
    // telón
    const sx = W * 0.14; const sy = H * 0.06; const sw = W * 0.72; const sh = H * 0.5;
    g.fillStyle = '#b71c1c';
    g.fillRect(0, 0, sx, H * 0.7); g.fillRect(sx + sw, 0, W - sx - sw, H * 0.7);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    for (let x = 0; x < sx; x += 12) g.fillRect(x, 0, 4, H * 0.7);
    for (let x = sx + sw; x < W; x += 12) g.fillRect(x, 0, 4, H * 0.7);
    g.fillStyle = '#7f0000'; g.fillRect(0, 0, W, H * 0.05);
    // pantalla
    g.fillStyle = '#eceff1'; g.fillRect(sx, sy, sw, sh);
    if (P.film) drawFilm(g, P.film.id, sx + 4, sy + 4, sw - 8, sh - 8, P.t - P.film.t0, P.film.len);
    else {
      g.fillStyle = '#37474f'; g.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
      em(g, '🎬', W / 2, sy + sh / 2, U * 0.9);
    }
    // butacas (con peli, el personaje se sienta de espaldas y las butacas van delante)
    const seats = () => {
      for (let i = 0; i < 7; i++) {
        const cx = W * (0.08 + i * 0.14);
        g.fillStyle = '#8e0000';
        g.beginPath(); if (g.roundRect) g.roundRect(cx - U * 0.45, H * 0.8, U * 0.9, H * 0.2 + 10, 10); else g.rect(cx - U * 0.45, H * 0.8, U * 0.9, H * 0.2); g.fill();
        g.fillStyle = '#c62828';
        g.beginPath(); if (g.roundRect) g.roundRect(cx - U * 0.4, H * 0.82, U * 0.8, H * 0.2, 8); else g.rect(cx - U * 0.4, H * 0.82, U * 0.8, H * 0.2); g.fill();
      }
      if (P.film) em(g, '🍿', W * 0.5 + U * 0.55, H * 0.8, U * 0.45);
    };
    if (!P.film) { seats(); return {}; }
    return { dir: 'back', y: H * 1.04, front: seats };
  }
  if (id === 'veg') {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#b3e5fc'); sky.addColorStop(1, '#f1f8e9');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    em(g, '☀️', W * 0.9, H * 0.12, U * 0.6);
    em(g, '🏡', W * 0.08, H * 0.28, U * 1.1);
    em(g, '🌻', W * 0.93, H * 0.42, U * 0.7);
    g.fillStyle = '#9ccc65'; g.fillRect(0, H * 0.45, W, H * 0.55);
    // bancales
    const veg = S.veg;
    const n = veg?.plots.length || PLOTS_START;
    const cols = n > 4 ? 3 : 2;
    const rows = Math.ceil(n / cols);
    const x0 = W * 0.5; const x1 = W * 0.98;
    const y0 = H * 0.5; const y1 = H * 0.96;
    const pw = (x1 - x0) / cols; const ph = (y1 - y0) / rows;
    for (let i = 0; i < n; i++) {
      const c = i % cols; const r = Math.floor(i / cols);
      const px = x0 + c * pw + pw * 0.08; const py = y0 + r * ph + ph * 0.12;
      const w = pw * 0.84; const h = ph * 0.76;
      g.fillStyle = '#795548';
      g.beginPath(); if (g.roundRect) g.roundRect(px, py, w, h, 8); else g.rect(px, py, w, h); g.fill();
      g.fillStyle = '#5d4037';
      for (let k = 1; k < 3; k++) g.fillRect(px + 4, py + (h * k) / 3, w - 8, 2);
      g.fillStyle = '#fff';
      g.font = `900 ${U * 0.22}px system-ui, sans-serif`;
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(String(i + 1), px + 5, py + 3);
      const p = veg?.plots[i];
      if (!p) continue;
      const k = plotProgress(p, S);
      const cr = CROPS[p.crop];
      for (let j = 0; j < 3; j++) {
        const cx = px + w * (0.22 + j * 0.28);
        const cy = py + h * 0.7;
        const sway = Math.sin(t * 2 + j + i) * 0.08;
        if (k < 0.25) { g.fillStyle = '#4e342e'; g.beginPath(); g.ellipse(cx, cy, w * 0.07, h * 0.06, 0, 0, Math.PI * 2); g.fill(); }
        else if (k < 1) em(g, '🌱', cx, cy - h * 0.08 * k, U * (0.2 + 0.25 * k), sway);
        else { em(g, '🌿', cx, cy - h * 0.12, U * 0.42, sway); em(g, cr.emoji, cx, cy - h * 0.12, U * 0.34, sway); }
      }
      if (p.water && k < 1) em(g, '💧', px + w - U * 0.2, py + U * 0.2, U * 0.25);
      if (k >= 1) em(g, '✨', px + w - U * 0.2, py + U * 0.2 - Math.abs(Math.sin(t * 3)) * 4, U * 0.25);
      else {
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(px + 6, py + h - 8, w - 12, 4);
        g.fillStyle = '#66bb6a'; g.fillRect(px + 6, py + h - 8, (w - 12) * k, 4);
      }
    }
    return { x: 0.25 };
  }
  return null;
}

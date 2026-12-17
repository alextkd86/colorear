// Mi Vida: dibujos del Reino mágico (castillo, carroza, caballos, unicornio, dragón y salón de baile).
// Todo dibujado con formas sencillas y originales.

export function sh(col, f) {
  const n = parseInt(col.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
const lg = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
export function em(g, ch, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot);
  g.font = `${s}px system-ui, "Apple Color Emoji", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000';
  g.fillText(ch, 0, 0); g.restore();
}
export function star(g, x, y, r, col, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.closePath(); g.fillStyle = col; g.fill();
}
export function heart(g, x, y, r, col) {
  g.beginPath(); g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  g.fillStyle = col; g.fill();
}
export function sparkle(g, x, y, r, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
  g.restore();
}

// ---------- cielo del reino ----------
export function sky(g, W, H, t, night = false) {
  g.fillStyle = night ? lg(g, 0, 0, 0, H, [[0, '#1a1446'], [0.6, '#4a2c7a'], [1, '#8e5bb5']]) : lg(g, 0, 0, 0, H, [[0, '#b39ddb'], [0.35, '#f8bbd0'], [0.7, '#ffe0f0'], [1, '#fff8e1']]);
  g.fillRect(0, 0, W, H);
  if (night) {
    for (let i = 0; i < 60; i++) {
      const x = ((i * 131) % 1000) / 1000 * W; const y = ((i * 71) % 1000) / 1000 * H * 0.6;
      g.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + i))})`; g.fillRect(x, y, 2, 2);
    }
  }
}
export function rainbow(g, cx, cy, r, a = 0.55) {
  const cols = ['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5', '#7e57c2'];
  g.save(); g.globalAlpha = a; g.lineWidth = r * 0.06;
  cols.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r - i * r * 0.06, Math.PI, Math.PI * 2); g.stroke(); });
  g.restore();
}
export function cloud(g, x, y, s, a = 0.9) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
  for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, -0.15, 0.42], [0.85, 0.05, 0.38], [-0.4, 0.08, 0.35]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
export function hills(g, W, y, amp, col, t, speed = 0, freq = 0.006) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, y + 400);
  for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, y - Math.sin((x + t * speed) * freq) * amp - Math.sin((x + t * speed) * freq * 2.3 + 1) * amp * 0.4);
  g.lineTo(W, y + 400); g.closePath(); g.fill();
}
export function tree(g, x, y, s, col = '#66bb6a') {
  g.fillStyle = '#8d6e63'; g.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
  g.fillStyle = sh(col, 0.8); g.beginPath(); g.arc(x, y - s * 0.75, s * 0.42, 0, Math.PI * 2); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(x - s * 0.08, y - s * 0.82, s * 0.34, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(x - s * 0.18, y - s * 0.95, s * 0.12, 0, Math.PI * 2); g.fill();
}
export function flower(g, x, y, s, col) {
  g.strokeStyle = '#43a047'; g.lineWidth = Math.max(1, s * 0.12); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s); g.stroke();
  g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.3, y - s + Math.sin(a) * s * 0.3, s * 0.25, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#fff59d'; g.beginPath(); g.arc(x, y - s, s * 0.18, 0, Math.PI * 2); g.fill();
}

// ---------- castillo ----------
// (cx, by) = centro de la base; s = ancho total
export function castle(g, cx, by, s, t) {
  const wall = '#fce4ec'; const wallS = '#f8bbd0'; const roof = '#9575cd'; const roof2 = '#7e57c2';
  const tower = (x, w, h, roofH, col = wall) => {
    g.fillStyle = lg(g, x - w / 2, 0, x + w / 2, 0, [[0, sh(col, 1.05)], [0.6, col], [1, sh(col, 0.88)]]);
    g.fillRect(x - w / 2, by - h, w, h);
    // ventana
    g.fillStyle = '#fff59d'; rr(g, x - w * 0.14, by - h * 0.72, w * 0.28, h * 0.16, w * 0.14); g.fill();
    g.strokeStyle = sh(col, 0.75); g.lineWidth = Math.max(1, s * 0.004); g.stroke();
    // tejado en punta
    g.fillStyle = lg(g, x - w * 0.6, 0, x + w * 0.6, 0, [[0, sh(roof, 1.15)], [1, roof2]]);
    g.beginPath(); g.moveTo(x - w * 0.62, by - h); g.lineTo(x, by - h - roofH); g.lineTo(x + w * 0.62, by - h); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(x - w * 0.62, by - h); g.lineTo(x, by - h - roofH); g.lineTo(x - w * 0.2, by - h); g.closePath(); g.fill();
    // bandera
    const fx = x; const fy = by - h - roofH;
    g.strokeStyle = '#8d6e63'; g.lineWidth = Math.max(1, s * 0.004); g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - s * 0.06); g.stroke();
    g.fillStyle = '#ec407a'; g.beginPath(); g.moveTo(fx, fy - s * 0.06);
    const wv = Math.sin(t * 4 + x) * s * 0.006;
    g.quadraticCurveTo(fx + s * 0.025, fy - s * 0.06 + wv, fx + s * 0.05, fy - s * 0.05 + wv * 2); g.lineTo(fx, fy - s * 0.035); g.closePath(); g.fill();
  };
  // torres de atrás
  tower(cx - s * 0.3, s * 0.12, s * 0.42, s * 0.16, wallS);
  tower(cx + s * 0.3, s * 0.12, s * 0.42, s * 0.16, wallS);
  // cuerpo central
  g.fillStyle = lg(g, cx - s * 0.32, 0, cx + s * 0.32, 0, [[0, sh(wall, 1.03)], [0.5, wall], [1, sh(wall, 0.9)]]);
  g.fillRect(cx - s * 0.3, by - s * 0.3, s * 0.6, s * 0.3);
  // almenas
  g.fillStyle = wall;
  for (let i = 0; i < 9; i++) g.fillRect(cx - s * 0.3 + i * s * 0.0675, by - s * 0.33, s * 0.04, s * 0.04);
  // torre del centro, más alta
  tower(cx, s * 0.18, s * 0.55, s * 0.22);
  // torres delanteras pequeñas
  tower(cx - s * 0.42, s * 0.1, s * 0.3, s * 0.12);
  tower(cx + s * 0.42, s * 0.1, s * 0.3, s * 0.12);
  // ventanas del cuerpo
  for (const k of [-0.2, 0.2]) { g.fillStyle = '#fff59d'; rr(g, cx + k * s - s * 0.025, by - s * 0.22, s * 0.05, s * 0.07, s * 0.025); g.fill(); }
  // puerta
  g.fillStyle = '#8d6e63';
  g.beginPath(); g.moveTo(cx - s * 0.06, by); g.lineTo(cx - s * 0.06, by - s * 0.1); g.arc(cx, by - s * 0.1, s * 0.06, Math.PI, 0); g.lineTo(cx + s * 0.06, by); g.closePath(); g.fill();
  g.strokeStyle = '#ffd54f'; g.lineWidth = Math.max(1, s * 0.006); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(1, s * 0.003); g.beginPath(); g.moveTo(cx, by); g.lineTo(cx, by - s * 0.15); g.stroke();
  // corazón dorado encima de la puerta
  heart(g, cx, by - s * 0.21, s * 0.02, '#ffd54f');
  // brillos
  for (let i = 0; i < 6; i++) sparkle(g, cx + Math.sin(t * 0.7 + i * 2) * s * 0.4, by - s * (0.2 + ((t * 0.08 + i * 0.17) % 1) * 0.6), s * 0.012, 0.8);
}

// ---------- caballo (también sirve de unicornio) ----------
// (x, y) = punto del suelo bajo el cuerpo; s = largo del cuerpo; mira a la derecha
export function horse(g, x, y, s, t, opt = {}) {
  const body = opt.body || '#ffffff';
  const mane = opt.mane || ['#ffd54f'];
  const run = opt.run ?? 1;
  const ph = t * 10 * run;
  const bodyY = y - s * 0.62 - Math.abs(Math.sin(ph)) * s * 0.04 * run;
  const leg = (bx, k, back) => {
    const a = Math.sin(ph + k) * 0.5 * run;
    const hx = x + bx * s; const hy = bodyY + s * 0.12;
    const kx = hx + Math.sin(a) * s * 0.22; const ky = hy + Math.cos(a) * s * 0.22;
    const b2 = a + (Math.sin(ph + k + 1) > 0 ? -0.6 : 0.1) * run;
    const fx = kx + Math.sin(b2) * s * 0.24; const fy = Math.min(y, ky + Math.cos(b2) * s * 0.24);
    g.strokeStyle = back ? sh(body, 0.86) : body; g.lineWidth = s * 0.075; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    g.fillStyle = opt.hoof || '#ffd54f'; g.beginPath(); g.ellipse(fx + s * 0.015, fy, s * 0.045, s * 0.03, 0, 0, Math.PI * 2); g.fill();
  };
  // sombra
  if (!opt.noShadow) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(x, y + s * 0.02, s * 0.5, s * 0.07, 0, 0, Math.PI * 2); g.fill(); }
  leg(-0.32, 0, true); leg(0.26, Math.PI, true);
  // cola
  const tw = Math.sin(t * 6) * s * 0.05;
  mane.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = s * 0.07; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - s * 0.42, bodyY - s * 0.05 + i * s * 0.03);
    g.quadraticCurveTo(x - s * 0.7, bodyY + s * 0.05 + tw, x - s * 0.62 + i * s * 0.03, bodyY + s * 0.38 + tw);
    g.stroke();
  });
  // cuerpo
  g.fillStyle = lg(g, 0, bodyY - s * 0.2, 0, bodyY + s * 0.2, [[0, sh(body, 1.05)], [1, sh(body, 0.86)]]);
  g.beginPath(); g.ellipse(x, bodyY, s * 0.46, s * 0.2, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = Math.max(1, s * 0.01); g.stroke();
  // alas (si vuela)
  if (opt.wings) {
    const fl = Math.sin(t * 12) * 0.5;
    g.save(); g.translate(x - s * 0.05, bodyY - s * 0.12); g.rotate(-0.6 + fl);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.45, -s * 0.42, -s * 0.5); g.quadraticCurveTo(-s * 0.3, -s * 0.28, -s * 0.38, -s * 0.18); g.quadraticCurveTo(-s * 0.2, -s * 0.1, 0, 0); g.fill();
    g.strokeStyle = '#ce93d8'; g.lineWidth = Math.max(1, s * 0.012); g.stroke();
    g.restore();
  }
  // cuello y cabeza
  g.fillStyle = lg(g, x + s * 0.2, 0, x + s * 0.6, 0, [[0, sh(body, 0.95)], [1, body]]);
  g.beginPath(); g.moveTo(x + s * 0.18, bodyY - s * 0.1); g.quadraticCurveTo(x + s * 0.3, bodyY - s * 0.45, x + s * 0.44, bodyY - s * 0.6); g.lineTo(x + s * 0.6, bodyY - s * 0.48); g.quadraticCurveTo(x + s * 0.5, bodyY - s * 0.2, x + s * 0.44, bodyY + s * 0.06); g.closePath(); g.fill();
  g.save(); g.translate(x + s * 0.58, bodyY - s * 0.52); g.rotate(0.55);
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, s * 0.19, s * 0.12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = opt.nose || '#f8bbd0'; g.beginPath(); g.ellipse(s * 0.14, s * 0.01, s * 0.065, s * 0.075, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(s * 0.16, -s * 0.01, s * 0.012, 0, Math.PI * 2); g.fill();
  g.restore();
  g.fillStyle = 'rgba(244,143,177,0.55)'; g.beginPath(); g.ellipse(x + s * 0.6, bodyY - s * 0.48, s * 0.035, s * 0.022, 0.5, 0, Math.PI * 2); g.fill();
  // oreja
  g.fillStyle = body; g.beginPath(); g.moveTo(x + s * 0.48, bodyY - s * 0.6); g.lineTo(x + s * 0.5, bodyY - s * 0.72); g.lineTo(x + s * 0.55, bodyY - s * 0.6); g.closePath(); g.fill();
  // ojo
  g.fillStyle = '#4a148c'; g.beginPath(); g.ellipse(x + s * 0.575, bodyY - s * 0.565, s * 0.032, s * 0.04, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x + s * 0.585, bodyY - s * 0.58, s * 0.012, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#4a148c'; g.lineWidth = Math.max(1, s * 0.008);
  g.beginPath(); g.moveTo(x + s * 0.56, bodyY - s * 0.6); g.lineTo(x + s * 0.55, bodyY - s * 0.62); g.moveTo(x + s * 0.58, bodyY - s * 0.605); g.lineTo(x + s * 0.58, bodyY - s * 0.63); g.stroke();
  // cuerno (unicornio)
  if (opt.horn) {
    g.fillStyle = lg(g, x + s * 0.55, 0, x + s * 0.62, 0, [[0, '#fff59d'], [1, '#ffb300']]);
    g.beginPath(); g.moveTo(x + s * 0.53, bodyY - s * 0.64); g.lineTo(x + s * 0.66, bodyY - s * 0.92); g.lineTo(x + s * 0.6, bodyY - s * 0.62); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = Math.max(1, s * 0.008);
    for (let k = 1; k < 4; k++) { const u = k / 4; g.beginPath(); g.moveTo(x + s * (0.53 + 0.13 * u), bodyY - s * (0.64 + 0.28 * u)); g.lineTo(x + s * (0.6 + 0.06 * u), bodyY - s * (0.62 + 0.3 * u)); g.stroke(); }
  }
  // crin
  mane.forEach((c, i) => {
    g.strokeStyle = c; g.lineWidth = s * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + s * (0.47 - i * 0.02), bodyY - s * (0.62 - i * 0.03));
    g.quadraticCurveTo(x + s * (0.34 - i * 0.03), bodyY - s * (0.45 - i * 0.04) + Math.sin(t * 7 + i) * s * 0.02, x + s * (0.24 - i * 0.03), bodyY - s * (0.15 - i * 0.03));
    g.stroke();
  });
  if (opt.plume) { g.fillStyle = opt.plume; g.beginPath(); g.ellipse(x + s * 0.5, bodyY - s * 0.76, s * 0.04, s * 0.1, -0.3, 0, Math.PI * 2); g.fill(); }
  leg(-0.3, Math.PI, false); leg(0.28, 0, false);
  return { saddleX: x - s * 0.02, saddleY: bodyY - s * 0.16 };
}
export const RAINBOW_MANE = ['#f48fb1', '#ce93d8', '#90caf9', '#a5d6a7', '#fff59d'];

// ---------- dragón bebé (mira a la derecha) ----------
export function dragon(g, x, y, s, t, opt = {}) {
  const c = opt.color || '#66bb6a';
  const belly = '#fff59d';
  const flap = Math.sin(t * 9);
  const bodyY = y - s * 0.55 + Math.sin(t * 4) * s * 0.03;
  if (!opt.noShadow) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(x, y + s * 0.02, s * 0.5, s * 0.07, 0, 0, Math.PI * 2); g.fill(); }
  // ala de atrás
  const wing = (k, col) => {
    g.save(); g.translate(x - s * 0.05, bodyY - s * 0.15); g.rotate(-0.4 - flap * 0.6 * k);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(-s * 0.1, -s * 0.55); g.quadraticCurveTo(-s * 0.2, -s * 0.35, -s * 0.32, -s * 0.42); g.quadraticCurveTo(-s * 0.32, -s * 0.22, -s * 0.48, -s * 0.24); g.quadraticCurveTo(-s * 0.3, -s * 0.05, 0, 0); g.fill();
    g.restore();
  };
  wing(0.8, sh(opt.wing || '#ce93d8', 0.85));
  // cola
  g.strokeStyle = c; g.lineWidth = s * 0.12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - s * 0.3, bodyY); g.quadraticCurveTo(x - s * 0.6, bodyY + s * 0.1 + Math.sin(t * 5) * s * 0.05, x - s * 0.75, bodyY - s * 0.12); g.stroke();
  g.fillStyle = '#ff7043'; g.beginPath(); g.moveTo(x - s * 0.75, bodyY - s * 0.2); g.lineTo(x - s * 0.88, bodyY - s * 0.1); g.lineTo(x - s * 0.74, bodyY - s * 0.04); g.closePath(); g.fill();
  // patas
  g.fillStyle = sh(c, 0.85);
  for (const lx of [-0.2, 0.2]) { g.beginPath(); g.ellipse(x + lx * s, bodyY + s * 0.22, s * 0.08, s * 0.12, 0, 0, Math.PI * 2); g.fill(); }
  // cuerpo
  g.fillStyle = lg(g, 0, bodyY - s * 0.25, 0, bodyY + s * 0.25, [[0, sh(c, 1.12)], [1, sh(c, 0.85)]]);
  g.beginPath(); g.ellipse(x, bodyY, s * 0.38, s * 0.24, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = belly; g.beginPath(); g.ellipse(x + s * 0.06, bodyY + s * 0.08, s * 0.24, s * 0.13, 0, 0, Math.PI * 2); g.fill();
  // pinchos de la espalda
  g.fillStyle = '#ff7043';
  for (let i = 0; i < 4; i++) { const px = x - s * 0.22 + i * s * 0.13; g.beginPath(); g.moveTo(px - s * 0.04, bodyY - s * 0.21); g.lineTo(px, bodyY - s * 0.31); g.lineTo(px + s * 0.04, bodyY - s * 0.21); g.closePath(); g.fill(); }
  // cabeza
  const hx = x + s * 0.42; const hy = bodyY - s * 0.32;
  g.fillStyle = sh(c, 1.05); g.beginPath(); g.ellipse(hx, hy, s * 0.2, s * 0.17, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(hx + s * 0.16, hy + s * 0.05, s * 0.12, s * 0.09, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff59d'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(hx - s * 0.05 + k * s * 0.06, hy - s * 0.14); g.lineTo(hx - s * 0.1 + k * s * 0.06, hy - s * 0.3); g.lineTo(hx + k * s * 0.06, hy - s * 0.15); g.closePath(); g.fill(); }
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx + s * 0.04, hy - s * 0.03, s * 0.055, s * 0.065, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#263238'; g.beginPath(); g.ellipse(hx + s * 0.055, hy - s * 0.02, s * 0.03, s * 0.042, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + s * 0.065, hy - s * 0.04, s * 0.012, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(244,143,177,0.7)'; g.beginPath(); g.ellipse(hx + s * 0.1, hy + s * 0.07, s * 0.04, s * 0.025, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#263238'; g.lineWidth = Math.max(1, s * 0.012); g.beginPath(); g.arc(hx + s * 0.18, hy + s * 0.06, s * 0.04, 0.2, 1.4); g.stroke();
  if (opt.puff) { for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(255,${150 + i * 40},80,${0.7 - i * 0.2})`; g.beginPath(); g.arc(hx + s * (0.32 + i * 0.1), hy + s * 0.04, s * (0.05 + i * 0.02), 0, Math.PI * 2); g.fill(); } }
  wing(1, opt.wing || '#ce93d8');
  return { saddleX: x - s * 0.02, saddleY: bodyY - s * 0.2 };
}

// ---------- carroza dorada (mira a la derecha) ----------
export function carriage(g, x, y, s, t, drawHead) {
  const wheel = (wx, r) => {
    g.save(); g.translate(wx, y - r);
    g.strokeStyle = '#ffb300'; g.lineWidth = Math.max(2, s * 0.025);
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.rotate(t * 6);
    g.lineWidth = Math.max(1, s * 0.01);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(0, 0, r * 0.18, 0, Math.PI * 2); g.fill();
    g.restore();
  };
  const by = y - s * 0.32 - Math.abs(Math.sin(t * 8)) * s * 0.012;
  wheel(x - s * 0.32, s * 0.2);
  // cabina
  g.fillStyle = lg(g, 0, by - s * 0.45, 0, by + s * 0.1, [[0, '#fff3e0'], [0.5, '#f8bbd0'], [1, '#ec407a']]);
  g.beginPath();
  g.moveTo(x - s * 0.42, by); g.bezierCurveTo(x - s * 0.5, by - s * 0.3, x - s * 0.3, by - s * 0.5, x, by - s * 0.5);
  g.bezierCurveTo(x + s * 0.3, by - s * 0.5, x + s * 0.5, by - s * 0.3, x + s * 0.42, by);
  g.quadraticCurveTo(x, by + s * 0.12, x - s * 0.42, by); g.closePath(); g.fill();
  g.strokeStyle = '#ffb300'; g.lineWidth = Math.max(2, s * 0.02); g.stroke();
  // ventana con el personaje
  g.save();
  g.beginPath(); g.ellipse(x, by - s * 0.24, s * 0.15, s * 0.17, 0, 0, Math.PI * 2);
  g.fillStyle = '#e1f5fe'; g.fill(); g.clip();
  if (drawHead) drawHead(g, x, by - s * 0.18, s * 0.11);
  g.restore();
  g.strokeStyle = '#ffb300'; g.lineWidth = Math.max(2, s * 0.018); g.beginPath(); g.ellipse(x, by - s * 0.24, s * 0.15, s * 0.17, 0, 0, Math.PI * 2); g.stroke();
  // corona encima
  g.fillStyle = '#ffd54f';
  g.beginPath(); g.moveTo(x - s * 0.1, by - s * 0.5); g.lineTo(x - s * 0.1, by - s * 0.6); g.lineTo(x - s * 0.05, by - s * 0.55); g.lineTo(x, by - s * 0.63); g.lineTo(x + s * 0.05, by - s * 0.55); g.lineTo(x + s * 0.1, by - s * 0.6); g.lineTo(x + s * 0.1, by - s * 0.5); g.closePath(); g.fill();
  // adornos
  heart(g, x - s * 0.3, by - s * 0.12, s * 0.035, '#ffd54f');
  heart(g, x + s * 0.3, by - s * 0.12, s * 0.035, '#ffd54f');
  wheel(x + s * 0.32, s * 0.16);
}

// ---------- salón de baile ----------
export function ballroom(g, W, H, t) {
  // pared
  g.fillStyle = lg(g, 0, 0, 0, H * 0.6, [[0, '#7e57c2'], [1, '#f3e5f5']]); g.fillRect(0, 0, W, H);
  // ventanales con la noche y la luna
  const nw = Math.max(3, Math.round(W / 220));
  for (let i = 0; i < nw; i++) {
    const wx = (W / nw) * (i + 0.5); const ww = Math.min(110, W / nw * 0.5); const wy = H * 0.08; const wh = H * 0.42;
    g.fillStyle = lg(g, 0, wy, 0, wy + wh, [[0, '#1a237e'], [1, '#5c6bc0']]);
    g.beginPath(); g.moveTo(wx - ww / 2, wy + wh); g.lineTo(wx - ww / 2, wy + ww / 2); g.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww / 2, wy + wh); g.closePath(); g.fill();
    g.strokeStyle = '#ffd54f'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = 'rgba(255,213,79,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx, wy + wh); g.moveTo(wx - ww / 2, wy + wh * 0.55); g.lineTo(wx + ww / 2, wy + wh * 0.55); g.stroke();
    for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i + k))})`; g.fillRect(wx - ww * 0.3 + k * ww * 0.2, wy + ww * 0.3 + (k % 2) * wh * 0.15, 2, 2); }
  }
  // cortinas a los lados
  for (const sd of [0, 1]) {
    const cx = sd ? W : 0;
    g.fillStyle = lg(g, cx, 0, sd ? W - W * 0.12 : W * 0.12, 0, [[0, '#ad1457'], [1, '#ec407a']]);
    g.beginPath(); g.moveTo(cx, 0); g.lineTo(sd ? W - W * 0.13 : W * 0.13, 0); g.quadraticCurveTo(sd ? W - W * 0.05 : W * 0.05, H * 0.35, sd ? W - W * 0.08 : W * 0.08, H * 0.7); g.lineTo(cx, H * 0.7); g.closePath(); g.fill();
  }
  // suelo de mármol a cuadros con perspectiva
  const fy = H * 0.55;
  g.fillStyle = '#fce4ec'; g.fillRect(0, fy, W, H - fy);
  for (let r = 0; r < 8; r++) {
    const y0 = fy + (H - fy) * Math.pow(r / 8, 1.6); const y1 = fy + (H - fy) * Math.pow((r + 1) / 8, 1.6);
    const n = 12;
    for (let c = 0; c < n; c++) {
      if ((r + c) % 2) continue;
      const k0 = 0.35 + 0.65 * (r / 8); const k1 = 0.35 + 0.65 * ((r + 1) / 8);
      const xa0 = W / 2 + (c / n - 0.5) * W * 1.6 * k0; const xb0 = W / 2 + ((c + 1) / n - 0.5) * W * 1.6 * k0;
      const xa1 = W / 2 + (c / n - 0.5) * W * 1.6 * k1; const xb1 = W / 2 + ((c + 1) / n - 0.5) * W * 1.6 * k1;
      g.fillStyle = '#e1bee7'; g.beginPath(); g.moveTo(xa0, y0); g.lineTo(xb0, y0); g.lineTo(xb1, y1); g.lineTo(xa1, y1); g.closePath(); g.fill();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(W / 2, fy + (H - fy) * 0.45, W * 0.3, (H - fy) * 0.2, 0, 0, Math.PI * 2); g.fill();
  // lámparas de araña
  for (const k of [0.3, 0.7]) chandelier(g, W * k, H * 0.02, Math.min(W, H) * 0.16, t);
}
function chandelier(g, x, y, s, t) {
  g.strokeStyle = '#ffd54f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + s * 0.3); g.stroke();
  g.fillStyle = 'rgba(255,236,179,0.25)'; g.beginPath(); g.arc(x, y + s * 0.45, s * 0.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffb300'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + s * 0.45, s * 0.42, s * 0.1, 0, 0, Math.PI); g.stroke();
  for (let i = 0; i < 5; i++) {
    const cx = x - s * 0.38 + i * s * 0.19; const cy = y + s * 0.45 + Math.sin((i / 4) * Math.PI) * s * 0.1;
    g.fillStyle = '#fff8e1'; g.fillRect(cx - 2, cy - s * 0.1, 4, s * 0.1);
    g.fillStyle = `rgba(255,${180 + Math.round(Math.sin(t * 9 + i) * 30)},80,0.95)`; g.beginPath(); g.ellipse(cx, cy - s * 0.13, 3, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(225,245,254,0.9)'; g.beginPath(); g.moveTo(cx, cy + 2); g.lineTo(cx - 3, cy + 9); g.lineTo(cx, cy + 14); g.lineTo(cx + 3, cy + 9); g.closePath(); g.fill();
  }
}

// ---------- tienda del taller de vestidos ----------
export function atelierShop(g, x, by, s, t) {
  g.fillStyle = '#fff3e0'; g.fillRect(x - s / 2, by - s * 0.6, s, s * 0.6);
  g.strokeStyle = '#d7ccc8'; g.lineWidth = 2; g.strokeRect(x - s / 2, by - s * 0.6, s, s * 0.6);
  // tejado
  g.fillStyle = '#ce93d8'; g.beginPath(); g.moveTo(x - s * 0.6, by - s * 0.6); g.lineTo(x, by - s * 0.95); g.lineTo(x + s * 0.6, by - s * 0.6); g.closePath(); g.fill();
  // toldo de rayas
  const n = 6;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#fff' : '#f06292';
    const x0 = x - s / 2 + (i * s) / n;
    g.beginPath(); g.moveTo(x0, by - s * 0.52); g.lineTo(x0 + s / n, by - s * 0.52); g.lineTo(x0 + s / n, by - s * 0.42); g.quadraticCurveTo(x0 + s / n / 2, by - s * 0.36, x0, by - s * 0.42); g.closePath(); g.fill();
  }
  // escaparate con un vestido
  g.fillStyle = '#e1f5fe'; g.fillRect(x - s * 0.4, by - s * 0.34, s * 0.46, s * 0.28);
  g.strokeStyle = '#ffb300'; g.lineWidth = 2; g.strokeRect(x - s * 0.4, by - s * 0.34, s * 0.46, s * 0.28);
  const dx = x - s * 0.17; const dy = by - s * 0.3;
  g.fillStyle = '#f48fb1'; g.beginPath(); g.moveTo(dx - s * 0.03, dy); g.lineTo(dx + s * 0.03, dy); g.lineTo(dx + s * 0.09, dy + s * 0.22); g.quadraticCurveTo(dx, dy + s * 0.25, dx - s * 0.09, dy + s * 0.22); g.closePath(); g.fill();
  sparkle(g, dx + s * 0.06, dy + s * 0.05, s * 0.02, 0.5 + 0.5 * Math.sin(t * 3));
  // puerta
  g.fillStyle = '#a1887f'; g.fillRect(x + s * 0.12, by - s * 0.34, s * 0.24, s * 0.34);
  g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(x + s * 0.32, by - s * 0.17, s * 0.015, 0, Math.PI * 2); g.fill();
}

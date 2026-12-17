// Mi Vida: el Taller de tartas y el Salón de belleza (lavar y peinar, maquillaje, pintacaras y desfile de moda).
import { $, el, tone, say } from './common.js';
import * as AV from './life-avatar.js';
import * as K from './life-kingdom-art.js';
import { FRIENDS } from './life-town.js';

let ST = null;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- abrir y cerrar ----------
// api: { S, pass(mins, gains), earn(n), goal(id), ev(name), sticker(group), save(), setLook(look), addTreat(id), onExit() }
// kind: 'cake' (Taller de tartas) o 'beauty' (Salón de belleza)
export function openStudio(api, kind) {
  if (ST) return;
  const box = $('#life-studio');
  box.hidden = false;
  const cv = el('canvas', { className: 'kg-cv' });
  const ui = el('div', { className: 'kg-ui' });
  box.replaceChildren(cv, ui);
  ST = { api, S: api.S, kind, box, cv, g: cv.getContext('2d'), ui, mode: '', t: 0, mt: 0, parts: [], last: performance.now(), W: 0, H: 0, ptr: null };
  resize();
  ST.onResize = () => resize();
  addEventListener('resize', ST.onResize);
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  if (kind === 'cake') startCake();
  else startSalon();
  ST.raf = requestAnimationFrame(loop);
}

function closeStudio() {
  if (!ST) return;
  cancelAnimationFrame(ST.raf);
  removeEventListener('resize', ST.onResize);
  ST.box.hidden = true;
  ST.box.replaceChildren();
  const api = ST.api;
  ST = null;
  api.save();
  api.onExit?.();
}

function resize() {
  const r = ST.box.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  ST.W = r.width;
  ST.H = r.height;
  ST.dpr = dpr;
  ST.cv.width = Math.round(r.width * dpr);
  ST.cv.height = Math.round(r.height * dpr);
}

// zona del dibujo cuando hay panel de opciones (a la derecha en horizontal, abajo en vertical)
function area() {
  const { W, H } = ST;
  if (!ST.panel) return { w: W, h: H, land: W > H };
  return W > H ? { w: W * 0.5, h: H, land: true } : { w: W, h: H * 0.45, land: false };
}

function loop(now) {
  if (!ST) return;
  ST.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - ST.last) / 1000);
  ST.last = now;
  if (document.hidden || !$('#rest').hidden) return;
  ST.t += dt;
  ST.mt += dt;
  const g = ST.g;
  g.setTransform(ST.dpr, 0, 0, ST.dpr, 0, 0);
  const fn = { cake: drawCakeRoom, judge: drawJudge, salon: drawSalon, runway: drawRunway }[ST.mode];
  fn?.(g, dt);
  if (!ST) return;
  drawParts(g, dt);
}

function setMode(mode) {
  ST.mode = mode;
  ST.mt = 0;
  ST.panel = false;
  ST.ui.replaceChildren();
}

// ---------- partículas ----------
function burst(x, y, n = 12, kind = 'sparkle') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 60 + Math.random() * 120;
    ST.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.8 + Math.random() * 0.4, kind: kind === 'mix' ? (i % 3 ? 'sparkle' : 'heart') : kind, col: ['#f48fb1', '#ce93d8', '#ffd54f', '#90caf9'][i % 4] });
  }
}
function confetti(n = 60) {
  const cols = ['#f06292', '#ffd54f', '#4fc3f7', '#81c784', '#ba68c8', '#ff8a65'];
  for (let i = 0; i < n; i++) ST.parts.push({ x: Math.random() * ST.W, y: -10 - Math.random() * ST.H * 0.3, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 80, t: 0, life: 2.6, kind: 'conf', col: cols[i % cols.length], r: Math.random() * 6 });
}
function floatText(x, y, text, col = '#ffffff') { ST.parts.push({ x, y, vx: 0, vy: -50, t: 0, life: 1, kind: 'text', text, col }); }
function drawParts(g, dt) {
  const keep = [];
  for (const p of ST.parts) {
    p.t += dt;
    if (p.t > p.life) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind !== 'text' && p.kind !== 'conf' && p.kind !== 'foam') p.vy += 140 * dt;
    const a = 1 - p.t / p.life;
    if (p.kind === 'sparkle') K.sparkle(g, p.x, p.y, 7 * a + 2, a);
    else if (p.kind === 'heart') { g.globalAlpha = a; K.heart(g, p.x, p.y, 7, p.col); g.globalAlpha = 1; }
    else if (p.kind === 'star') { g.globalAlpha = a; K.star(g, p.x, p.y, 7, p.col); g.globalAlpha = 1; }
    else if (p.kind === 'drop') { g.globalAlpha = a; g.fillStyle = '#81d4fa'; g.beginPath(); g.ellipse(p.x, p.y, 2.5, 5, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
    else if (p.kind === 'smoke') { g.globalAlpha = a * 0.5; g.fillStyle = '#bdbdbd'; g.beginPath(); g.arc(p.x, p.y, 4 + p.t * 10, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
    else if (p.kind === 'conf') { p.r += dt * 6; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-4, -2, 8, 4); g.restore(); }
    else if (p.kind === 'text') {
      g.globalAlpha = Math.min(1, a * 2);
      g.font = '900 24px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = 'rgba(74,20,140,0.8)'; g.strokeText(p.text, p.x, p.y);
      g.fillStyle = p.col; g.fillText(p.text, p.x, p.y);
      g.globalAlpha = 1;
    }
    keep.push(p);
  }
  ST.parts = keep;
}
function emoji(g, e, x, y, size) {
  g.font = `${size}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(e, x, y);
}

// ---------- sonidos ----------
const ding = () => { tone(1047, 0.1, 'triangle', 0, 0.06); tone(1568, 0.15, 'sine', 0.06, 0.04); };
const plop = () => tone(500 + Math.random() * 300, 0.07, 'sine', 0, 0.07, 900);
const yay = () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.12, 0.06));

// ---------- entrada del puntero ----------
function pt(e) { const r = ST.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function onDown(e) {
  if (!ST) return;
  const p = pt(e);
  ST.ptr = p;
  if (ST.mode === 'cake') cakeTap(p);
  if (ST.mode === 'salon') salonRub(p, true);
}
function onMove(e) {
  if (!ST || !ST.ptr) return;
  const p = pt(e);
  if (ST.mode === 'salon') salonRub(p, false);
}
function onUp() { if (ST) ST.ptr = null; }

// ---------- panel de opciones (mismo estilo que el taller del reino) ----------
function makePanel() {
  ST.panel = true;
  return el('div', { className: 'kg-panel st-panel' });
}
function row(panel, title, items) { panel.append(el('div', { className: 'kg-row' }, el('div', { className: 'kg-row-t', textContent: title }), el('div', { className: 'kg-opts' }, ...items))); }
function opt(label, on, fn) { const b = el('button', { className: `kg-opt ${on ? 'on' : ''}`, textContent: label }); b.onclick = () => { tone(880, 0.05, 'triangle'); fn(); }; return b; }
function swatch(col, on, fn, text = '') {
  const b = el('button', { className: `kg-sw ${on ? 'on' : ''}`, textContent: text });
  b.style.background = col;
  b.onclick = () => { tone(990, 0.05, 'sine'); fn(); };
  return b;
}
function exitBtn() {
  const b = el('button', { className: 'kg-back', textContent: '🏘️', ariaLabel: 'Volver al barrio' });
  b.onclick = () => { tone(600, 0.06, 'triangle'); closeStudio(); };
  return b;
}
function results(title, stars, lines, again, againText, stickerGroup) {
  const api = ST.api;
  yay();
  say(stars >= 3 ? '¡Tres estrellas! ¡Perfecto!' : '¡Muy bien!');
  const card = el('div', { className: 'kg-result' },
    el('div', { className: 'kg-r-title', textContent: title }),
    el('div', { className: 'kg-r-stars', textContent: '⭐'.repeat(stars) + '☆'.repeat(3 - stars) }),
    ...lines.map((l) => el('div', { className: 'kg-r-line', textContent: l })));
  const b1 = el('button', { className: 'big-btn', textContent: againText });
  const b2 = el('button', { className: 'big-btn primary', textContent: '🏘️ Volver al barrio' });
  b1.onclick = () => again();
  b2.onclick = () => closeStudio();
  card.append(el('div', { className: 'kg-r-btns' }, b1, b2));
  ST.ui.replaceChildren(card);
  api.save();
  if (stars >= 3) api.ev('star3');
  if (stickerGroup) setTimeout(() => api.sticker(stickerGroup), 900);
}

// =====================================================================
// 🎂 TALLER DE TARTAS
// =====================================================================
const SHAPES = [['redonda', 'Redonda', '⚪'], ['corazon', 'Corazón', '💗'], ['dos', 'Dos pisos', '🎂'], ['tres', 'Tres pisos', '🏰']];
const SPONGES = [['vainilla', 'Vainilla', '#f6d79b'], ['chocolate', 'Chocolate', '#7b5141'], ['fresa', 'Fresa', '#f7a8c4'], ['limon', 'Limón', '#fff08a'], ['menta', 'Menta', '#b2e5c0'], ['arcoiris', 'Arcoíris', 'rainbow']];
const CREAMS = ['#fff8f0', '#f8bbd0', '#f48fb1', '#ce93d8', '#b3e5fc', '#80deea', '#c5e1a5', '#fff59d', '#ffcc80', '#8d6e63'];
const DRIPS = [['', 'Sin'], ['#5d4037', 'Chocolate'], ['#ec407a', 'Fresa'], ['#ffb74d', 'Caramelo'], ['#64b5f6', 'Azul'], ['#ba68c8', 'Lila'], ['#ffffff', 'Blanco']];
const RAINBOW = ['#ef9a9a', '#ffcc80', '#fff59d', '#a5d6a7', '#90caf9', '#ce93d8'];
const TOPS = [
  ['fresa', '🍓', 'Fresa'], ['cereza', '🍒', 'Cereza'], ['arandano', '🫐', 'Arándanos'], ['vela', '🕯️', 'Vela'],
  ['estrella', '⭐', 'Estrella'], ['corazon', '💖', 'Corazón'], ['flor', '🌸', 'Flor'], ['macaron', '🍬', 'Macaron'],
  ['nata', '🍦', 'Nata'], ['fideos', '🌈', 'Fideos'], ['perlas', '⚪', 'Perlas'], ['cuerno', '🦄', 'Cuerno mágico'],
  ['chocolate', '🍫', 'Chocolate'], ['piruleta', '🍭', 'Piruleta'],
];
const MAX_TOPS = 40;

function startCake() {
  ST.cake = { shape: 'redonda', sponge: 'vainilla', cream: '#f8bbd0', drip: '', tops: [], tool: 'fresa', tab: 'forma', seed: Math.random() * 1000, blown: false };
  ST.api.goal('cakeshop');
  say('¡Vamos a decorar una tarta!');
  [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.1, 0.05));
  setMode('cake');
  renderCake();
}

function renderCake() {
  const C = ST.cake;
  const panel = makePanel();
  const tabs = [['forma', '🎂 Forma'], ['sabor', '🍰 Sabor'], ['nata', '🍦 Nata'], ['adornos', '🍓 Adornos']];
  panel.append(el('div', { className: 'kg-tabs st-tabs' }, ...tabs.map(([k, l]) => {
    const b = el('button', { className: `kg-tab ${C.tab === k ? 'on' : ''}`, textContent: l });
    b.onclick = () => { C.tab = k; tone(700, 0.05, 'triangle'); renderCake(); };
    return b;
  })));
  const redo = () => { C.wob = 0.4; renderCake(); };
  if (C.tab === 'forma') {
    row(panel, 'Forma de la tarta', SHAPES.map(([id, n, e]) => opt(`${e} ${n}`, C.shape === id, () => { C.shape = id; C.tops = []; redo(); })));
    panel.append(el('div', { className: 'st-hint', textContent: '👉 Luego elige el sabor, la nata y los adornos' }));
  } else if (C.tab === 'sabor') {
    row(panel, 'Bizcocho', SPONGES.map(([id, n, col]) => {
      const b = swatch(col === 'rainbow' ? 'linear-gradient(90deg,#ef9a9a,#fff59d,#90caf9,#ce93d8)' : col, C.sponge === id, () => { C.sponge = id; redo(); });
      b.title = n;
      return b;
    }));
    panel.append(el('div', { className: 'st-hint', textContent: SPONGES.map((s) => s[1]).join(' · ') }));
  } else if (C.tab === 'nata') {
    row(panel, 'Color de la nata', CREAMS.map((c) => swatch(c, C.cream === c, () => { C.cream = c; redo(); })));
    row(panel, 'Chorreón', DRIPS.map(([c, n]) => (c ? swatch(c, C.drip === c, () => { C.drip = c; redo(); }) : swatch('#eeeeee', !C.drip, () => { C.drip = ''; redo(); }, '✖️'))));
  } else {
    row(panel, 'Elige un adorno y toca la tarta', TOPS.map(([id, e, n]) => {
      const b = opt(`${e} ${n}`, C.tool === id, () => { C.tool = id; renderCake(); });
      return b;
    }));
    const undo = el('button', { className: 'big-btn', textContent: '↩️ Quitar' });
    undo.onclick = () => { if (C.tops.pop()) tone(300, 0.08, 'sine'); };
    const clear = el('button', { className: 'big-btn', textContent: '🧽 Limpiar' });
    clear.onclick = () => { C.tops = []; tone(250, 0.12, 'sine', 0, 0.05, 150); };
    panel.append(el('div', { className: 'kg-row kg-opts' }, undo, clear));
  }
  const rnd = el('button', { className: 'big-btn', textContent: '🎲 Sorpréndeme' });
  rnd.onclick = () => {
    C.shape = pick(SHAPES)[0]; C.sponge = pick(SPONGES)[0]; C.cream = pick(CREAMS); C.drip = pick(DRIPS)[0];
    C.tops = [];
    const L = cakeLayout();
    const n = 6 + Math.floor(Math.random() * 6);
    for (let i = 0; i < n; i++) {
      const top = L.tiers[L.tiers.length - 1];
      const a = (i / n) * Math.PI * 2;
      C.tops.push({ k: pick(TOPS)[0], x: (top.cx - L.cx + Math.cos(a) * top.w * 0.32) / L.s, y: (top.yt - L.by + Math.sin(a) * top.ry * 0.6) / L.s, r: Math.random() });
    }
    [660, 880, 1100].forEach((f, i) => tone(f, 0.08, 'triangle', i * 0.06));
    redo();
  };
  const done = el('button', { className: 'big-btn primary', textContent: '✅ ¡Terminada!' });
  done.onclick = () => finishCake();
  panel.append(el('div', { className: 'kg-row kg-btns' }, rnd, done));
  ST.ui.replaceChildren(panel, exitBtn());
}

// medidas de la tarta en la pantalla
function cakeLayout(full = false) {
  const C = ST.cake;
  const a = full ? { w: ST.W, h: ST.H } : area();
  const s = full && ST.W <= ST.H ? ST.W * 0.5 : Math.min(a.w * 0.58, a.h * 0.62) * (full ? 0.75 : 1);
  const cx = a.w / 2;
  const by = full ? ST.H * 0.7 : a.h * 0.8;
  const spec = { redonda: [[1, 0.42]], corazon: [[1, 0.4]], dos: [[1, 0.32], [0.68, 0.28]], tres: [[1, 0.26], [0.74, 0.24], [0.5, 0.22]] }[C.shape];
  const tiers = [];
  let y = by;
  for (const [w, h] of spec) {
    const tw = w * s;
    const th = h * s;
    tiers.push({ cx, w: tw, h: th, yb: y, yt: y - th, ry: tw * 0.17, heart: C.shape === 'corazon' });
    y -= th;
  }
  return { cx, by, s, tiers };
}

// forma de arriba de un piso: elipse o corazón aplastado
function topPath(g, T, y) {
  g.beginPath();
  if (T.heart) {
    const r = T.w * 0.5;
    const k = 0.36; // aplastado: se ve un poco desde arriba
    g.moveTo(T.cx, y + r * 0.95 * k);
    g.bezierCurveTo(T.cx - r * 1.25, y + r * 0.1 * k, T.cx - r * 0.75, y - r * 1.15 * k, T.cx, y - r * 0.45 * k);
    g.bezierCurveTo(T.cx + r * 0.75, y - r * 1.15 * k, T.cx + r * 1.25, y + r * 0.1 * k, T.cx, y + r * 0.95 * k);
    g.closePath();
  } else g.ellipse(T.cx, y, T.w / 2, T.ry, 0, 0, Math.PI * 2);
}
// puntos del borde de delante (para el chorreón y las bolitas de nata)
function frontEdge(T, y, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    if (T.heart) {
      const r = T.w * 0.5;
      const k = 0.36;
      // aproximación: media elipse de delante, con la punta del corazón en medio
      const x = T.cx + (u * 2 - 1) * r * 0.98;
      const tip = (1 - Math.abs(u * 2 - 1)) ** 1.6;
      pts.push([x, y + r * k * (0.15 + 0.8 * tip) * Math.sin(Math.PI * u) ** 0.4]);
    } else {
      const a = Math.PI - u * Math.PI;
      pts.push([T.cx + Math.cos(a) * T.w / 2, y + Math.sin(a) * T.ry]);
    }
  }
  return pts;
}
function spongeColor(C, f) {
  if (C.sponge === 'arcoiris') return RAINBOW[Math.min(5, Math.floor(f * 6))];
  return SPONGES.find((s) => s[0] === C.sponge)[2];
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function drawTier(g, C, T, idx, t) {
  // el lado: rodajas apiladas (bizcocho y capas de nata)
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const y = T.yb - f * T.h;
    const layer = f * 5; // bizcocho - nata - bizcocho - nata - bizcocho
    const isCream = C.sponge !== 'arcoiris' && (Math.abs(layer - 2) < 0.4 || Math.abs(layer - 3.6) < 0.4);
    const col = isCream ? C.cream : spongeColor(C, f);
    topPath(g, T, y);
    g.fillStyle = col;
    g.fill();
  }
  // sombra en los lados para que parezca redonda
  g.save();
  g.beginPath();
  g.rect(T.cx - T.w / 2 - 2, T.yt, T.w + 4, T.h + T.ry * 1.2);
  g.clip();
  const sh = g.createLinearGradient(T.cx - T.w / 2, 0, T.cx + T.w / 2, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0.16)'); sh.addColorStop(0.3, 'rgba(0,0,0,0)'); sh.addColorStop(0.75, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(0,0,0,0.2)');
  topPath(g, T, T.yb);
  g.rect(T.cx - T.w / 2, T.yt, T.w, T.h);
  g.fillStyle = sh;
  g.fill();
  g.restore();
  // chorreón de colores
  const edge = frontEdge(T, T.yt, 18);
  if (C.drip) {
    g.strokeStyle = C.drip;
    g.lineCap = 'round';
    g.lineWidth = T.w * 0.05;
    g.beginPath();
    edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.lineWidth = T.w * 0.045;
    edge.forEach(([x, y], i) => {
      if (i % 2) return;
      const L = T.h * (0.18 + (((C.seed + i * 37 + idx * 11) % 10) / 10) * 0.42);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + L); g.stroke();
      g.fillStyle = C.drip; g.beginPath(); g.arc(x, y + L, T.w * 0.03, 0, Math.PI * 2); g.fill();
    });
  }
  // la nata de arriba
  topPath(g, T, T.yt);
  g.fillStyle = C.cream;
  g.fill();
  g.strokeStyle = shade(C.cream === '#fff8f0' ? '#e0d6cc' : C.cream, 0.85);
  g.lineWidth = 1.5;
  g.stroke();
  g.save(); topPath(g, T, T.yt); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse(T.cx - T.w * 0.15, T.yt - T.ry * 0.3, T.w * 0.22, T.ry * 0.35, -0.1, 0, Math.PI * 2); g.fill();
  g.restore();
  // bolitas de nata en el borde de arriba y abajo
  const bead = (x, y, r, col) => {
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2); g.fill();
  };
  const r = Math.max(2.5, T.w * 0.035);
  frontEdge(T, T.yb, 14).forEach(([x, y]) => bead(x, y, r, C.cream));
  edge.forEach(([x, y], i) => { if (i % 2 === 0) bead(x, y - r * 0.3, r * 0.9, C.cream); });
}

function drawCake(g, C, L, t) {
  // plato con pie
  const bw = L.tiers[0].w * 0.72;
  g.fillStyle = '#eceff1';
  g.beginPath(); g.ellipse(L.cx, L.by + L.s * 0.05, bw * 0.95, L.s * 0.14, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#cfd8dc'; g.fillRect(L.cx - L.s * 0.05, L.by + L.s * 0.05, L.s * 0.1, L.s * 0.16);
  g.beginPath(); g.ellipse(L.cx, L.by + L.s * 0.21, L.s * 0.24, L.s * 0.05, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b0bec5'; g.lineWidth = 2; g.beginPath(); g.ellipse(L.cx, L.by + L.s * 0.05, bw * 0.95, L.s * 0.14, 0, 0, Math.PI * 2); g.stroke();
  ST.cakeL = L;
  L.tiers.forEach((T, i) => drawTier(g, C, T, i, t));
  // adornos (de atrás hacia delante)
  const list = C.tops.map((o) => ({ ...o, px: L.cx + o.x * L.s, py: L.by + o.y * L.s })).sort((a, b) => a.py - b.py);
  for (const o of list) drawTop(g, o, L.s * 0.15, t, C.blown);
}

function drawTop(g, o, sz, t, blown) {
  const { px: x, py: y } = o;
  const k = o.k;
  const col = ['#f48fb1', '#ce93d8', '#90caf9', '#a5d6a7', '#fff59d', '#ffcc80'][Math.floor(o.r * 6)];
  if (k === 'vela') {
    const h = sz * 1.3;
    g.fillStyle = col; g.fillRect(x - sz * 0.12, y - h, sz * 0.24, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = sz * 0.06;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - sz * 0.12, y - h * (i / 4) + sz * 0.08); g.lineTo(x + sz * 0.12, y - h * (i / 4) - sz * 0.08); g.stroke(); }
    g.strokeStyle = '#424242'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y - h - sz * 0.15); g.stroke();
    if (!blown) {
      const fl = 1 + Math.sin(t * 20 + o.r * 9) * 0.12;
      const gl = g.createRadialGradient(x, y - h - sz * 0.35, 0, x, y - h - sz * 0.35, sz * 0.7);
      gl.addColorStop(0, 'rgba(255,236,179,0.7)'); gl.addColorStop(1, 'rgba(255,236,179,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(x, y - h - sz * 0.35, sz * 0.7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffb300';
      g.beginPath(); g.moveTo(x, y - h - sz * 0.62 * fl); g.quadraticCurveTo(x + sz * 0.2, y - h - sz * 0.25, x, y - h - sz * 0.12); g.quadraticCurveTo(x - sz * 0.2, y - h - sz * 0.25, x, y - h - sz * 0.62 * fl); g.fill();
      g.fillStyle = '#fff59d'; g.beginPath(); g.ellipse(x, y - h - sz * 0.26, sz * 0.06, sz * 0.12, 0, 0, Math.PI * 2); g.fill();
    }
    return;
  }
  if (k === 'estrella') { K.star(g, x, y - sz * 0.3, sz * 0.5, '#ffd54f'); return; }
  if (k === 'corazon') { K.heart(g, x, y - sz * 0.3, sz * 0.45, '#ec407a'); return; }
  if (k === 'flor') {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + o.r; g.fillStyle = col; g.beginPath(); g.arc(x + Math.cos(a) * sz * 0.22, y - sz * 0.2 + Math.sin(a) * sz * 0.14, sz * 0.2, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(x, y - sz * 0.2, sz * 0.12, 0, Math.PI * 2); g.fill();
    return;
  }
  if (k === 'macaron') {
    const c2 = shade(col.length === 7 ? col : '#f48fb1', 0.9);
    g.fillStyle = c2; g.beginPath(); g.ellipse(x, y - sz * 0.15, sz * 0.36, sz * 0.16, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffde7'; g.fillRect(x - sz * 0.33, y - sz * 0.38, sz * 0.66, sz * 0.12);
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y - sz * 0.42, sz * 0.36, sz * 0.18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x - sz * 0.1, y - sz * 0.48, sz * 0.12, sz * 0.05, 0, 0, Math.PI * 2); g.fill();
    return;
  }
  if (k === 'nata') {
    const cream = ST.cake.cream;
    for (let i = 0; i < 4; i++) {
      const r = sz * (0.34 - i * 0.07);
      g.fillStyle = i % 2 ? cream : shade(cream === '#fff8f0' ? '#f5ece2' : cream, 0.94);
      g.beginPath(); g.ellipse(x, y - sz * (0.1 + i * 0.13), r, r * 0.55, 0, 0, Math.PI * 2); g.fill();
    }
    g.beginPath(); g.moveTo(x - sz * 0.06, y - sz * 0.5); g.quadraticCurveTo(x, y - sz * 0.75, x + sz * 0.06, y - sz * 0.52); g.fill();
    return;
  }
  if (k === 'fideos') {
    const cols = ['#ef5350', '#ffd54f', '#66bb6a', '#42a5f5', '#ab47bc', '#ff8a65'];
    g.lineCap = 'round'; g.lineWidth = Math.max(1.5, sz * 0.07);
    for (let i = 0; i < 12; i++) {
      const a = o.r * 50 + i * 2.4;
      const d = (i / 12) * sz * 0.55;
      const px = x + Math.cos(a) * d;
      const py = y - sz * 0.05 + Math.sin(a) * d * 0.45;
      g.strokeStyle = cols[i % 6];
      g.beginPath(); g.moveTo(px - Math.cos(a * 3) * sz * 0.07, py - Math.sin(a * 3) * sz * 0.04); g.lineTo(px + Math.cos(a * 3) * sz * 0.07, py + Math.sin(a * 3) * sz * 0.04); g.stroke();
    }
    return;
  }
  if (k === 'perlas') {
    for (let i = 0; i < 7; i++) {
      const a = o.r * 40 + i * 0.9;
      const d = (i / 7) * sz * 0.45;
      const px = x + Math.cos(a) * d;
      const py = y - sz * 0.06 + Math.sin(a) * d * 0.45;
      const gr = g.createRadialGradient(px - sz * 0.03, py - sz * 0.03, 0, px, py, sz * 0.09);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, i % 3 ? '#e0e0e0' : '#ffd54f');
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, sz * 0.08, 0, Math.PI * 2); g.fill();
    }
    return;
  }
  if (k === 'cuerno') {
    const h = sz * 1.2;
    g.fillStyle = '#ffd54f';
    g.beginPath(); g.moveTo(x - sz * 0.22, y - sz * 0.1); g.lineTo(x, y - h); g.lineTo(x + sz * 0.22, y - sz * 0.1); g.closePath(); g.fill();
    g.strokeStyle = '#ffa000'; g.lineWidth = Math.max(1, sz * 0.05);
    for (let i = 1; i < 5; i++) { const f = i / 5; g.beginPath(); g.moveTo(x - sz * 0.22 * (1 - f), y - sz * 0.1 - (h - sz * 0.1) * f + sz * 0.04); g.lineTo(x + sz * 0.22 * (1 - f), y - sz * 0.1 - (h - sz * 0.1) * f - sz * 0.06); g.stroke(); }
    if (Math.sin(t * 3 + o.r * 6) > 0.7) K.sparkle(g, x + sz * 0.15, y - h * 0.8, sz * 0.18, 1);
    return;
  }
  const e = { fresa: '🍓', cereza: '🍒', arandano: '🫐', chocolate: '🍫', piruleta: '🍭' }[k] || '🍓';
  emoji(g, e, x, y - sz * 0.35, sz * 0.95);
}

function cakeTap(p) {
  const C = ST.cake;
  if (C.tab !== 'adornos') {
    // tocar la tarta lleva directamente a los adornos
    const L = ST.cakeL;
    if (L && hitCake(L, p)) { C.tab = 'adornos'; renderCake(); }
    return;
  }
  const L = ST.cakeL;
  if (!L || !hitCake(L, p)) return;
  if (C.tops.length >= MAX_TOPS) { floatText(p.x, p.y - 20, '¡Ya no cabe más!', '#fff59d'); tone(200, 0.1, 'sine'); return; }
  C.tops.push({ k: C.tool, x: (p.x - L.cx) / L.s, y: (p.y + L.s * 0.04 - L.by) / L.s, r: Math.random() });
  plop();
  burst(p.x, p.y, 5, 'sparkle');
  if (C.tops.length === 1) say('¡Qué rico!');
}
function hitCake(L, p) {
  for (const T of L.tiers) {
    if (Math.abs(p.x - T.cx) < T.w * 0.5 && p.y > T.yt - T.ry * 1.1 && p.y < T.yb + T.ry * 0.9) return true;
  }
  return false;
}

function drawKitchenBg(g, w, h, t) {
  // pared de azulejos, ventana con cortinas y la encimera
  g.fillStyle = '#fff3e0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,183,77,0.25)'; g.lineWidth = 1;
  for (let x = 0; x < w; x += 28) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.72); g.stroke(); }
  for (let y = 0; y < h * 0.72; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  // banderines
  const n = Math.ceil(w / 40);
  for (let i = 0; i < n; i++) {
    const x = i * 40 + 20;
    const y = h * 0.06 + Math.sin(i * 0.8) * 3;
    g.fillStyle = ['#f48fb1', '#ffd54f', '#81d4fa', '#a5d6a7', '#ce93d8'][i % 5];
    g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.lineTo(x, y + 22); g.closePath(); g.fill();
  }
  g.strokeStyle = '#8d6e63'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, h * 0.06); g.lineTo(w, h * 0.06); g.stroke();
  // encimera
  g.fillStyle = '#ffccbc'; g.fillRect(0, h * 0.72, w, h * 0.28);
  g.fillStyle = '#ffab91'; g.fillRect(0, h * 0.72, w, 8);
  for (let x = -20; x < w; x += 46) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, h * 0.75, 24, h * 0.25); }
  // tarros y batidora a los lados
  emoji(g, '🧁', w * 0.1, h * 0.68, Math.min(40, w * 0.08));
  emoji(g, '🥣', w * 0.9, h * 0.68, Math.min(40, w * 0.08));
  if (Math.sin(t * 2) > 0.95) K.sparkle(g, w * 0.12, h * 0.6, 8, 1);
}

function drawCakeRoom(g) {
  const C = ST.cake;
  const t = ST.t;
  const a = area();
  drawKitchenBg(g, a.w, a.h, t);
  const L = cakeLayout();
  // al cambiar algo, la tarta da un saltito
  C.wob = Math.max(0, (C.wob || 0) - 0.03);
  g.save();
  const sq = Math.sin(C.wob * 20) * C.wob * 0.15;
  g.translate(L.cx, L.by); g.scale(1 + sq, 1 - sq); g.translate(-L.cx, -L.by);
  drawCake(g, C, L, t);
  g.restore();
  ST.cakeL = L;
  if (C.tab === 'adornos' && !C.tops.length) {
    g.font = '900 18px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.9)';
    const ty = Math.max(30, L.tiers[L.tiers.length - 1].yt - L.s * 0.32);
    g.strokeText('👆 Toca la tarta para poner adornos', a.w / 2, ty); g.fillStyle = '#6d4c41'; g.fillText('👆 Toca la tarta para poner adornos', a.w / 2, ty);
  }
}

// ---- terminar: soplar las velas y que un amigo la pruebe ----
function finishCake() {
  const C = ST.cake;
  const friend = pick(FRIENDS);
  C.judge = { friend, t: 0, step: 0, score: 0 };
  C.blown = false;
  setMode('judge');
  ST.ui.append(exitBtn());
  const candles = C.tops.some((o) => o.k === 'vela');
  if (candles) {
    const blow = el('button', { className: 'big-btn primary st-blow', textContent: '🌬️ ¡Sopla las velas!' });
    blow.onclick = () => { blowCandles(); blow.remove(); };
    ST.ui.append(blow);
    say('¡Sopla las velas!');
    C.judge.wait = true;
  } else say(`${friend.name} va a probar tu tarta`);
  tone(660, 0.1, 'triangle');
}
function blowCandles() {
  const C = ST.cake;
  const L = ST.cakeL;
  C.blown = true;
  C.judge.wait = false;
  C.judge.t = 0;
  for (const o of C.tops) if (o.k === 'vela') for (let i = 0; i < 3; i++) ST.parts.push({ x: L.cx + o.x * L.s, y: L.by + o.y * L.s - L.s * 0.2, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 20, t: 0, life: 1.4, kind: 'smoke' });
  tone(300, 0.4, 'sawtooth', 0, 0.02, 120);
  setTimeout(() => { if (ST) { confetti(70); yay(); say('¡Bieeen!'); } }, 350);
}
function drawJudge(g, dt) {
  const C = ST.cake;
  const J = C.judge;
  const { W, H } = ST;
  const t = ST.t;
  if (!J.wait) J.t += dt;
  drawKitchenBg(g, W, H, t);
  const land = W > H;
  const L = cakeLayout(true);
  L.cx = W * (land ? 0.4 : 0.36);
  L.tiers.forEach((T) => { T.cx = L.cx; });
  drawCake(g, C, L, t);
  ST.cakeL = L;
  // el amigo llega y la prueba
  const f = J.friend;
  const fh = land ? Math.min(H * 0.62, W * 0.5) : H * 0.42;
  const fx = W * (land ? 0.78 : 0.8) - Math.max(0, 1 - J.t * 1.5) * W * 0.4;
  const tasting = J.t > 1.1 && J.t < 2.3;
  const happy = J.t >= 2.3;
  AV.drawAvatar(g, f.av, fx, H * 0.95, fh, {
    pose: J.t < 0.7 ? 'walk' : 'stand', step: t * 9, dir: J.t < 0.7 ? 'left' : 'front', faceT: t, breath: t,
    mood: happy ? (J.stars >= 3 ? 'love' : 'star') : 'happy', hold: tasting || happy ? '🍰' : null, mouth: tasting && Math.floor(t * 6) % 2 ? 'open' : undefined,
    arms: happy && !J.wait ? 'cheer' : undefined, armT: t, blink: !happy && t % 3 < 0.1,
  });
  if (J.wait) return;
  if (J.step === 0 && J.t > 1.1) { J.step = 1; tone(500, 0.1, 'sine'); tone(620, 0.1, 'sine', 0.15); floatText(fx, H * 0.95 - fh * 1.02, '¡Ñam, ñam!', '#fff59d'); }
  if (J.step === 1 && J.t > 2.3) {
    J.step = 2;
    const kinds = new Set(C.tops.map((o) => o.k)).size;
    const n = C.tops.length;
    const small = (ST.S.av.age ?? 7) <= 6;
    J.stars = (small ? n >= 4 && kinds >= 2 : n >= 6 && kinds >= 3) ? 3 : n >= 2 ? 2 : 1;
    J.hearts = Math.min(5, J.stars + 1 + (C.drip ? 1 : 0) + (C.shape === 'dos' || C.shape === 'tres' ? 1 : 0));
    burst(fx, H * 0.95 - fh * 0.9, 24, 'mix');
    const line = J.stars >= 3 ? pick(['¡Es la tarta más rica del mundo!', '¡Qué bonita y qué rica!', '¡Quiero otro trozo!']) : pick(['¡Mmm, qué rica!', '¡Está muy buena!']);
    say(`${f.name}: ${line}`);
    J.line = line;
    ding();
  }
  if (J.step >= 2) {
    // corazones de nota
    const n = J.hearts;
    const sz = Math.min(30, W * 0.05);
    for (let i = 0; i < 5; i++) {
      const on = i < n && J.t > 2.4 + i * 0.25;
      if (on && J.lit !== undefined && i >= J.lit) { tone(880 + i * 120, 0.08, 'triangle'); }
      K.heart(g, W / 2 + (i - 2) * sz * 1.5, H * 0.12, sz * 0.5, on ? '#ec407a' : 'rgba(255,255,255,0.7)');
    }
    J.lit = [0, 1, 2, 3, 4].filter((i) => i < n && J.t > 2.4 + i * 0.25).length;
    g.font = `900 ${Math.min(22, W * 0.045)}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = '#ffffff';
    g.strokeText(`${f.name}: «${J.line}»`, W / 2, H * 0.22); g.fillStyle = '#6d4c41'; g.fillText(`${f.name}: «${J.line}»`, W / 2, H * 0.22);
  }
  if (J.step === 2 && J.t > 4.4) {
    J.step = 3;
    const api = ST.api;
    const coins = 10 + J.stars * 10;
    api.earn(coins);
    api.pass(40, { fun: 25, hunger: 25 });
    api.addTreat('cake');
    api.ev('cake');
    api.goal('cake');
    if (J.stars >= 3) api.goal('cake3');
    ST.S.cakesMade = (ST.S.cakesMade || 0) + 1;
    results('🎂 ¡Qué tarta tan bonita!', J.stars, [`${'💖'.repeat(J.hearts)} de ${f.name}`, `🪙 +${coins}`, '🎂 Te llevas un trozo a casa (está en la nevera)'], () => startCake(), '🎂 Otra tarta', J.stars >= 3 ? 'estilo' : null);
  }
}

// =====================================================================
// 💄 SALÓN DE BELLEZA
// =====================================================================
function startSalon() {
  const av = ST.S.av;
  ST.salon = {
    look: { hair: av.hair, hairColor: av.hairColor, makeup: { eyes: '', lips: '', cheeks: 'nada', paint: 'nada', paintColor: AV.PAINT_COLORS[0], ...(av.makeup || {}) } },
    tab: 'lavar', wash: 'frotar', foam: [], rinse: 0, dry: 0, drying: false, snip: 0, mood: 0, changed: false,
  };
  ST.api.goal('salon');
  say(av.gender === 'chico' ? '¡Bienvenido al salón de belleza!' : '¡Bienvenida al salón de belleza!');
  [659, 784, 988].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.1, 0.05));
  setMode('salon');
  renderSalon();
}

function salonAv() {
  const B = ST.salon;
  const m = B.look.makeup;
  const empty = !m.eyes && !m.lips && m.cheeks === 'nada' && m.paint === 'nada';
  return { ...ST.S.av, hair: B.look.hair, hairColor: B.look.hairColor, makeup: empty ? null : m };
}

function renderSalon() {
  const B = ST.salon;
  const panel = makePanel();
  const tabs = [['lavar', '🫧 Lavar'], ['peinado', '💇 Peinado'], ['color', '🎨 Color'], ['maquillaje', '💄 Maquillaje'], ['pinta', '🦋 Pintacaras']];
  panel.append(el('div', { className: 'kg-tabs st-tabs' }, ...tabs.map(([k, l]) => {
    const b = el('button', { className: `kg-tab ${B.tab === k ? 'on' : ''}`, textContent: l });
    b.onclick = () => { B.tab = k; tone(700, 0.05, 'triangle'); renderSalon(); };
    return b;
  })));
  const change = () => { B.changed = true; B.mood = 1.2; renderSalon(); };
  const m = B.look.makeup;
  if (B.tab === 'lavar') {
    const txt = { frotar: '👆 Frota el pelo con el dedo para hacer espuma', aclarar: '🚿 ¡Mucha espuma! Ahora aclara', secar: '💨 Mantén pulsado el secador', listo: '✨ ¡Pelo limpio y brillante!' }[B.wash];
    panel.append(el('div', { className: 'st-hint big', textContent: txt }));
    if (B.wash === 'frotar') {
      const bar = el('div', { className: 'st-bar' }, el('span', { style: `width:${Math.min(100, B.foam.length * 4)}%` }));
      panel.append(bar);
    }
    if (B.wash === 'aclarar') {
      const b = el('button', { className: 'big-btn primary', textContent: '🚿 Aclarar' });
      b.onclick = () => { B.rinse = 1.6; tone(400, 1.2, 'sawtooth', 0, 0.01, 300); b.disabled = true; };
      panel.append(b);
    }
    if (B.wash === 'secar') {
      const b = el('button', { className: 'big-btn primary st-dryer', textContent: '💨 Secador' });
      const on = (e) => { e.preventDefault(); B.drying = true; };
      const off = () => { B.drying = false; };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
      panel.append(b, el('div', { className: 'st-bar' }, el('span', { style: `width:${Math.min(100, (B.dry / 2.2) * 100)}%` })));
    }
    if (B.wash === 'listo') {
      const b = el('button', { className: 'big-btn', textContent: '🔁 Lavar otra vez' });
      b.onclick = () => { B.wash = 'frotar'; B.foam = []; B.dry = 0; renderSalon(); };
      const n = el('button', { className: 'big-btn primary', textContent: '💇 ¡A peinar!' });
      n.onclick = () => { B.tab = 'peinado'; renderSalon(); };
      panel.append(el('div', { className: 'kg-row kg-opts' }, b, n));
    }
  } else if (B.tab === 'peinado') {
    row(panel, 'Peinado', AV.hairFor(ST.S.av.gender).map(([id, n]) => opt(n, B.look.hair === id, () => { B.look.hair = id; B.snip = 0.8; snipSound(); change(); })));
  } else if (B.tab === 'color') {
    row(panel, 'Color del pelo', AV.HAIR_COLORS.map((c) => swatch(c, B.look.hairColor === c, () => { B.look.hairColor = c; sprayFx(); change(); })));
  } else if (B.tab === 'maquillaje') {
    row(panel, 'Sombra de ojos', [swatch('#eeeeee', !m.eyes, () => { m.eyes = ''; change(); }, '✖️'), ...AV.SHADOW_COLORS.map((c) => swatch(c, m.eyes === c, () => { m.eyes = c; change(); }))]);
    row(panel, 'Labios', [swatch('#eeeeee', !m.lips, () => { m.lips = ''; change(); }, '✖️'), ...AV.LIP_COLORS.map((c) => swatch(c, m.lips === c, () => { m.lips = c; change(); }))]);
    row(panel, 'Mejillas', AV.CHEEKS.map(([id, n, e]) => opt(`${e} ${n}`, m.cheeks === id, () => { m.cheeks = id; change(); })));
  } else {
    row(panel, 'Dibujo', AV.FACE_PAINTS.map(([id, n, e]) => opt(`${e} ${n}`, m.paint === id, () => { m.paint = id; change(); })));
    row(panel, 'Color de la pintura', AV.PAINT_COLORS.map((c) => swatch(c, m.paintColor === c, () => { m.paintColor = c; change(); })));
  }
  const rnd = el('button', { className: 'big-btn', textContent: '🎲 Sorpréndeme' });
  rnd.onclick = () => {
    const girl = ST.S.av.gender !== 'chico';
    B.look.hair = pick(AV.hairFor(ST.S.av.gender))[0];
    B.look.hairColor = pick(AV.HAIR_COLORS);
    Object.assign(m, girl
      ? { eyes: pick(AV.SHADOW_COLORS), lips: pick(AV.LIP_COLORS), cheeks: pick(AV.CHEEKS.slice(1))[0], paint: Math.random() < 0.4 ? pick(AV.FACE_PAINTS.slice(1))[0] : 'nada', paintColor: pick(AV.PAINT_COLORS) }
      : { eyes: '', lips: '', cheeks: Math.random() < 0.5 ? 'nada' : pick(AV.CHEEKS.slice(1))[0], paint: pick(AV.FACE_PAINTS.slice(1))[0], paintColor: pick(AV.PAINT_COLORS) });
    [660, 880, 1100].forEach((f, i) => tone(f, 0.08, 'triangle', i * 0.06));
    sprayFx();
    change();
  };
  const keep = el('button', { className: 'big-btn primary', textContent: '✨ ¡Me gusta!' });
  keep.onclick = () => { commitLook(); keep.textContent = '💖 ¡Guardado!'; };
  const show = el('button', { className: 'big-btn primary st-show', textContent: '👠 ¡Al desfile!' });
  show.onclick = () => { commitLook(true); startRunwayChoice(); };
  panel.append(el('div', { className: 'kg-row kg-btns' }, rnd, keep, show));
  ST.ui.replaceChildren(panel, exitBtn());
}

function commitLook(quiet = false) {
  const B = ST.salon;
  const look = salonAv();
  ST.api.setLook({ hair: look.hair, hairColor: look.hairColor, makeup: look.makeup });
  if (B.changed) { ST.api.goal('makeover'); ST.api.ev('makeover'); }
  if (!B.paid) { B.paid = true; ST.api.pass(30, { fun: 20 }); }
  B.mood = 2;
  if (!quiet) {
    burst(area().w / 2, area().h * 0.35, 26, 'mix');
    yay();
    say(pick(['¡Qué guapa estás!', '¡Estás genial!', '¡Me encanta tu look!']).replace('guapa', ST.S.av.gender === 'chico' ? 'guapo' : 'guapa'));
  }
}

function snipSound() { [0, 0.12].forEach((d) => { tone(2400, 0.03, 'square', d, 0.03); tone(1800, 0.03, 'square', d + 0.04, 0.03); }); }
function sprayFx() {
  const a = area();
  for (let i = 0; i < 14; i++) ST.parts.push({ x: a.w * 0.5 + (Math.random() - 0.5) * a.w * 0.3, y: a.h * 0.25 + Math.random() * a.h * 0.15, vx: (Math.random() - 0.5) * 40, vy: -20, t: 0, life: 0.7, kind: 'star', col: ['#fff59d', '#f8bbd0', '#b3e5fc'][i % 3] });
  tone(3000, 0.25, 'sawtooth', 0, 0.006, 2000);
}

// dónde está la cabeza en la pantalla (para la espuma)
function salonHead() {
  const a = area();
  const hc = a.h * 0.47;
  const hh = a.h * 0.46; // alto de la cabeza aprox.
  return { x: a.w / 2, y: hc - hh * 0.12, r: hh * 0.5 };
}
function salonRub(p, first) {
  const B = ST.salon;
  if (B.tab !== 'lavar' || B.wash !== 'frotar') return;
  const hd = salonHead();
  if (Math.hypot(p.x - hd.x, (p.y - hd.y) * 1.2) > hd.r * 1.05) return;
  const last = B.foam[B.foam.length - 1];
  if (!first && last && Math.hypot(p.x - last.x, p.y - last.y) < hd.r * 0.12) return;
  B.foam.push({ x: p.x, y: p.y, r: hd.r * (0.12 + Math.random() * 0.1), ph: Math.random() * 6 });
  tone(900 + Math.random() * 500, 0.04, 'sine', 0, 0.03, 1400);
  const bar = ST.ui.querySelector('.st-bar span');
  if (bar) bar.style.width = `${Math.min(100, B.foam.length * 4)}%`;
  if (B.foam.length >= 25) { B.wash = 'aclarar'; say('¡Cuánta espuma! Ahora aclara'); renderSalon(); }
}

function drawSalonBg(g, w, h, t) {
  // pared de rayas, espejo con bombillas y plantas
  g.fillStyle = '#f3e5f5'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 40) { g.fillStyle = 'rgba(206,147,216,0.22)'; g.fillRect(x, 0, 20, h); }
  const mw = Math.min(w * 0.78, h * 0.8);
  const mh = h * 0.78;
  const mx = w / 2 - mw / 2;
  const my = h * 0.04;
  g.fillStyle = '#e1f5fe';
  g.beginPath(); if (g.roundRect) g.roundRect(mx, my, mw, mh, mw * 0.45); else g.rect(mx, my, mw, mh); g.fill();
  g.strokeStyle = '#f8bbd0'; g.lineWidth = 10; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(mx + mw * 0.22, my + mh * 0.3, mw * 0.05, mh * 0.18, 0.3, 0, Math.PI * 2); g.fill();
  // bombillas alrededor
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const bx = w / 2 + Math.cos(a) * (mw / 2 + 4);
    const by = my + mh / 2 + Math.sin(a) * (mh / 2 + 4);
    const on = Math.sin(t * 3 + i) > -0.3;
    g.fillStyle = on ? '#fff59d' : '#fffde7';
    g.beginPath(); g.arc(bx, by, 6, 0, Math.PI * 2); g.fill();
    if (on) { g.fillStyle = 'rgba(255,245,157,0.3)'; g.beginPath(); g.arc(bx, by, 11, 0, Math.PI * 2); g.fill(); }
  }
  emoji(g, '🪴', w * 0.07, h * 0.9, Math.min(46, w * 0.1));
  emoji(g, '🧴', w * 0.92, h * 0.88, Math.min(34, w * 0.08));
}

function drawSalon(g, dt) {
  const B = ST.salon;
  const t = ST.t;
  const a = area();
  drawSalonBg(g, a.w, a.h, t);
  // el sillón
  const cw = a.w * 0.5;
  g.fillStyle = '#ec407a';
  g.beginPath(); if (g.roundRect) g.roundRect(a.w / 2 - cw / 2, a.h * 0.62, cw, a.h * 0.5, 30); else g.rect(a.w / 2 - cw / 2, a.h * 0.62, cw, a.h * 0.5); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(a.w / 2 - cw / 2 + 12, a.h * 0.66, 10, a.h * 0.3);
  // el personaje de cerca
  B.mood = Math.max(0, B.mood - dt);
  B.snip = Math.max(0, B.snip - dt);
  if (B.rinse > 0) {
    B.rinse -= dt;
    B.foam = B.foam.filter(() => Math.random() > dt * 2.5);
    const hd = salonHead();
    for (let i = 0; i < 3; i++) ST.parts.push({ x: hd.x + (Math.random() - 0.5) * hd.r * 2, y: hd.y - hd.r * 1.3, vx: 0, vy: 160, t: 0, life: 0.7, kind: 'drop' });
    if (B.rinse <= 0) { B.foam = []; B.wash = 'secar'; say('¡Ahora a secar!'); renderSalon(); }
  }
  if (B.drying && B.wash === 'secar') {
    B.dry += dt;
    if (Math.random() < 0.3) tone(180 + Math.random() * 40, 0.06, 'sawtooth', 0, 0.01);
    const bar = ST.ui.querySelector('.st-bar span');
    if (bar) bar.style.width = `${Math.min(100, (B.dry / 2.2) * 100)}%`;
    if (B.dry >= 2.2) {
      B.wash = 'listo'; B.drying = false; B.mood = 2;
      ST.api.pass(15, { hygiene: 20, fun: 5 });
      burst(a.w / 2, a.h * 0.3, 24, 'sparkle');
      ding();
      say('¡Qué pelo tan limpio y brillante!');
      renderSalon();
    }
  }
  const h = a.h * 1.7;
  const foot = a.h * 0.47 + h * 0.885;
  const wind = B.drying ? Math.sin(t * 22) * 0.16 : 0;
  const happy = B.mood > 0;
  AV.drawAvatar(g, salonAv(), a.w / 2, foot, h, {
    mood: happy ? (B.mood > 1.4 ? 'star' : 'love') : B.wash === 'frotar' && B.foam.length && B.tab === 'lavar' ? 'laugh' : B.drying ? 'surprised' : 'happy',
    laugh: B.tab === 'lavar' && B.wash === 'frotar' && B.foam.length > 0, faceT: t, breath: t, blink: !happy && t % 3.4 < 0.12, sway: wind || undefined,
    eyesClosed: B.rinse > 0,
  });
  // espuma
  for (const f of B.foam) {
    const r = f.r * (1 + Math.sin(t * 3 + f.ph) * 0.06);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(f.x, f.y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(144,202,249,0.6)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(179,229,252,0.7)'; g.beginPath(); g.arc(f.x - r * 0.3, f.y - r * 0.3, r * 0.22, 0, Math.PI * 2); g.fill();
  }
  // secador
  if (B.wash === 'secar' && B.tab === 'lavar') {
    const hd = salonHead();
    const sx = hd.x + hd.r * 1.25;
    const sy = hd.y - hd.r * 0.2 + (B.drying ? Math.sin(t * 15) * 4 : 0);
    drawDryer(g, sx, sy, hd.r * 0.55, B.drying, t);
  }
  // tijeras al cambiar el peinado
  if (B.snip > 0) {
    const hd = salonHead();
    emoji(g, '✂️', hd.x + hd.r * 0.9 + Math.sin(t * 30) * 4, hd.y - hd.r * 0.6, hd.r * 0.4);
  }
  if (happy && Math.random() < 0.3) ST.parts.push({ x: a.w / 2 + (Math.random() - 0.5) * a.w * 0.5, y: a.h * (0.15 + Math.random() * 0.5), vx: 0, vy: -20, t: 0, life: 0.7, kind: 'sparkle' });
}

function drawDryer(g, x, y, s, on, t) {
  // aire que sale hacia el pelo
  if (on) {
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const ph = (t * 3 + i * 0.25) % 1;
      const yy = y + (i - 1.5) * s * 0.18;
      g.globalAlpha = 1 - ph;
      g.beginPath(); g.moveTo(x - s * 0.55 - ph * s * 0.9, yy); g.quadraticCurveTo(x - s * 0.75 - ph * s * 0.9, yy - s * 0.12, x - s * 0.95 - ph * s * 0.9, yy); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // asa
  g.save();
  g.translate(x + s * 0.25, y + s * 0.1);
  g.rotate(-0.25);
  g.fillStyle = '#8e24aa';
  g.beginPath(); if (g.roundRect) g.roundRect(-s * 0.13, 0, s * 0.26, s * 0.75, s * 0.1); else g.rect(-s * 0.13, 0, s * 0.26, s * 0.75); g.fill();
  g.fillStyle = '#f8bbd0'; g.fillRect(-s * 0.07, s * 0.2, s * 0.14, s * 0.12);
  g.restore();
  // cuerpo y boquilla
  g.fillStyle = '#ba68c8';
  g.beginPath(); if (g.roundRect) g.roundRect(x - s * 0.45, y - s * 0.2, s * 0.85, s * 0.4, s * 0.2); else g.rect(x - s * 0.45, y - s * 0.2, s * 0.85, s * 0.4); g.fill();
  g.fillStyle = '#9c27b0';
  g.beginPath(); g.moveTo(x - s * 0.45, y - s * 0.15); g.lineTo(x - s * 0.62, y - s * 0.11); g.lineTo(x - s * 0.62, y + s * 0.11); g.lineTo(x - s * 0.45, y + s * 0.15); g.closePath(); g.fill();
  g.fillStyle = '#e1bee7'; g.beginPath(); g.arc(x + s * 0.4, y, s * 0.22, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#9c27b0'; g.lineWidth = 2;
  for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + s * 0.4 + i * s * 0.08, y - s * 0.17); g.lineTo(x + s * 0.4 + i * s * 0.08, y + s * 0.17); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - s * 0.3, y - s * 0.14, s * 0.5, s * 0.06);
}

// =====================================================================
// 👠 DESFILE DE MODA
// =====================================================================
const SPECIAL_E = { princesa: '👸', hada: '🧚', superheroe: '🦸', astronauta: '🚀', pirata: '🏴‍☠️', dino: '🦖', karate: '🥋', chef: '👨‍🍳', jersey: '🎄', gala: '👗', principe: '🤴' };
const SPECIAL_N = Object.fromEntries(AV.SPECIAL_TOPS);
function outfits() {
  const S = ST.S;
  const av = S.av;
  const list = [{ label: '😊 Lo que llevo', av }];
  const owned = (S.wardrobe || []).filter((k) => k.startsWith('top:')).map((k) => k.slice(4)).filter((k) => SPECIAL_E[k] && k !== av.top);
  if ((S.gowns || []).length && av.top !== 'gala' && !owned.includes('gala')) owned.unshift('gala');
  for (const k of owned.slice(0, 5)) {
    const o = { ...av, top: k };
    if (k === 'gala') { o.gala = av.gala || S.gowns?.[0] || AV.defaultGala(); }
    if (k === 'principe') o.prince = av.prince || AV.defaultPrince();
    list.push({ label: `${SPECIAL_E[k]} ${SPECIAL_N[k] || k}`, av: o });
  }
  return list;
}
function startRunwayChoice() {
  setMode('runway');
  ST.run = null;
  const list = outfits();
  if (list.length === 1) { startRunway(list[0].av); return; }
  const card = el('div', { className: 'kg-result kg-choose' },
    el('div', { className: 'kg-r-title', textContent: '👠 ¿Qué te pones para el desfile?' }),
    el('div', { className: 'kg-r-btns' }, ...list.map((o) => {
      const b = el('button', { className: 'big-btn', textContent: o.label });
      b.onclick = () => { tone(880, 0.06, 'triangle'); startRunway(o.av); };
      return b;
    })));
  ST.ui.replaceChildren(card, exitBtn());
}
const WALK = 7.5; // segundos de pasarela
function startRunway(av) {
  const friends = [...FRIENDS].sort(() => Math.random() - 0.5).slice(0, 3);
  ST.run = { av, wt: 0, pose: 0, poseKind: '', prompts: [{ at: 1.6 }, { at: 3.9 }, { at: 6.1 }], hits: 0, phase: 'walk', judges: friends, scores: [], jt: 0, flash: 0 };
  setMode('runway');
  ST.ui.replaceChildren(exitBtn());
  const btn = el('button', { className: 'st-pose', textContent: '⭐ ¡POSE!' });
  btn.onclick = () => runwayPose();
  btn.hidden = true;
  ST.ui.append(btn);
  ST.run.btn = btn;
  say('¡Empieza el desfile! Cuando brille la estrella, toca ¡Pose!');
  [392, 523, 659, 784].forEach((f, i) => tone(f, 0.14, 'square', i * 0.12, 0.03));
}
function activePrompt(R) { return R.prompts.find((p) => !p.done && R.wt >= p.at - 0.1 && R.wt <= p.at + 1.4); }
function runwayPose() {
  const R = ST.run;
  if (!R || R.phase !== 'walk' || R.pose > 0) return;
  const p = activePrompt(R);
  if (!p) return;
  p.done = true;
  p.hit = true;
  R.hits++;
  R.pose = 1.1;
  R.poseKind = ['open', 'wave', 'cheer'][R.hits - 1] || 'cheer';
  R.flash = 0.25;
  R.btn.hidden = true;
  [1047, 1319, 1568].forEach((f, i) => tone(f, 0.12, 'triangle', i * 0.07, 0.05));
  tone(220, 0.25, 'sawtooth', 0.05, 0.015, 440); // ¡Ooooh!
  floatText(ST.W / 2, ST.H * 0.3, pick(['¡Guau!', '¡Qué estilo!', '¡Precioso!', '¡Genial!']), '#fff59d');
}
function drawStage(g, W, H, t, R) {
  // fondo oscuro con focos
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#311b92'); bg.addColorStop(1, '#4a148c');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const hz = H * 0.36;
  // cartel con luces
  const sw = Math.min(W * 0.62, 320);
  const sy = Math.min(H * 0.06, 30);
  const shh = Math.min(H * 0.12, 58);
  g.fillStyle = '#880e4f';
  g.beginPath(); if (g.roundRect) g.roundRect(W / 2 - sw / 2, sy, sw, shh, 14); else g.rect(W / 2 - sw / 2, sy, sw, shh); g.fill();
  for (let i = 0; i < 16; i++) {
    const on = (Math.floor(t * 6) + i) % 3 !== 0;
    g.fillStyle = on ? '#fff59d' : '#f48fb1';
    const u = i / 16;
    g.beginPath(); g.arc(W / 2 - sw / 2 + u * sw + sw / 32, sy, 3.5, 0, Math.PI * 2); g.arc(W / 2 - sw / 2 + u * sw + sw / 32, sy + shh, 3.5, 0, Math.PI * 2); g.fill();
  }
  g.font = `900 ${Math.min(30, shh * 0.5)}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.fillText('✨ DESFILE ✨', W / 2, sy + shh / 2);
  // pasarela en perspectiva
  const nw = W * 0.12;
  const fw = W * 0.62;
  g.fillStyle = '#f8bbd0';
  g.beginPath(); g.moveTo(W / 2 - nw / 2, hz); g.lineTo(W / 2 + nw / 2, hz); g.lineTo(W / 2 + fw / 2, H); g.lineTo(W / 2 - fw / 2, H); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.moveTo(W / 2 - nw * 0.1, hz); g.lineTo(W / 2 + nw * 0.1, hz); g.lineTo(W / 2 + fw * 0.08, H); g.lineTo(W / 2 - fw * 0.08, H); g.closePath(); g.fill();
  // bombillas en los bordes
  for (let i = 0; i < 12; i++) {
    const u = (i + ((t * 2) % 1)) / 12;
    const y = hz + (H - hz) * u * u;
    const half = nw / 2 + (fw / 2 - nw / 2) * ((y - hz) / (H - hz));
    const r = 2 + u * 5;
    g.fillStyle = i % 2 ? '#fff59d' : '#80deea';
    g.beginPath(); g.arc(W / 2 - half, y, r, 0, Math.PI * 2); g.arc(W / 2 + half, y, r, 0, Math.PI * 2); g.fill();
  }
  // público a los lados con flashes de fotos
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const y = hz + 20 + (H - hz - 20) * u;
      const half = nw / 2 + (fw / 2 - nw / 2) * ((y - hz) / (H - hz));
      const x = W / 2 + side * (half + 26 + u * 40 + (i % 2) * 18);
      const r = 10 + u * 16;
      g.fillStyle = ['#ef9a9a', '#90caf9', '#a5d6a7', '#ffe082', '#ce93d8'][(i + (side > 0 ? 2 : 0)) % 5];
      g.beginPath(); g.arc(x, y - r * 1.4, r * 0.7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0); g.fill();
      if (Math.random() < (R && R.flash > 0 ? 0.25 : 0.01)) K.sparkle(g, x + side * -8, y - r * 1.8, 9 + r * 0.4, 1);
    }
  }
  // focos
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const s of [-1, 1]) {
    const ax = W / 2 + s * W * 0.45;
    const tx = W / 2 + Math.sin(t * 0.9 + s) * W * 0.12;
    const gr = g.createLinearGradient(ax, 0, tx, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(ax - 10, 0); g.lineTo(ax + 10, 0); g.lineTo(tx + 90, H); g.lineTo(tx - 90, H); g.closePath(); g.fill();
  }
  g.restore();
  return hz;
}
function drawRunway(g, dt) {
  const R = ST.run;
  const { W, H } = ST;
  const t = ST.t;
  if (!R) { drawStage(g, W, H, t, null); return; }
  const hz = drawStage(g, W, H, t, R);
  if (R.phase === 'walk') {
    if (R.pose > 0) R.pose -= dt;
    else R.wt += dt;
    const p = activePrompt(R);
    R.btn.hidden = !p || R.pose > 0;
    for (const q of R.prompts) if (!q.done && R.wt > q.at + 1.4) q.done = true;
    if (R.wt >= WALK) { R.phase = 'final'; R.jt = 0; R.flash = 0.4; R.btn.hidden = true; confetti(60); yay(); }
  }
  R.flash = Math.max(0, R.flash - dt);
  // el personaje viene por la pasarela hacia nosotros
  const u = Math.min(1, R.wt / WALK);
  const e = u * u * (3 - 2 * u) * 0.25 + u * 0.75;
  let y = hz + 10 + (H * 0.97 - hz - 10) * e;
  const hb = Math.min(H, W * 1.25);
  let h = hb * (0.14 + 0.62 * e);
  if (R.phase === 'judges' || R.phase === 'done') {
    const k = Math.min(1, R.jt / 0.6);
    y += (H * 0.68 - y) * k;
    h += (hb * 0.46 - h) * k;
  }
  const posing = R.pose > 0 || R.phase !== 'walk';
  const kind = R.phase !== 'walk' ? 'cheer' : R.poseKind;
  const spin = posing && kind === 'open';
  const dir = spin ? ['front', 'right', 'back', 'left'][Math.floor(t * 8) % 4] : 'front';
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(W / 2, y, h * 0.16, h * 0.04, 0, 0, Math.PI * 2); g.fill();
  if (R.phase === 'judges' || R.phase === 'done') {
    // ya ha llegado: se queda al lado y los jueces dan la nota
  }
  AV.drawAvatar(g, R.av, W / 2 + (posing ? 0 : Math.sin(R.wt * 4.4) * h * 0.02), y, h, {
    pose: posing ? 'stand' : 'walk', step: R.wt * 8.8, dir, faceT: t, breath: t,
    mood: posing ? (kind === 'wave' ? 'wink' : 'star') : 'happy', arms: posing ? kind : undefined, armT: t,
    sway: spin ? Math.sin(t * 14) * 0.12 : undefined, blink: !posing && t % 3 < 0.1,
  });
  if (posing && Math.random() < 0.5) ST.parts.push({ x: W / 2 + (Math.random() - 0.5) * h * 0.5, y: y - Math.random() * h, vx: 0, vy: -30, t: 0, life: 0.7, kind: 'sparkle' });
  // la estrella que dice cuándo posar
  const pr = R.phase === 'walk' && R.pose <= 0 && activePrompt(R);
  if (pr) {
    const k = 1 + Math.sin(t * 12) * 0.12;
    K.star(g, W / 2, y - h * 1.12, Math.min(40, H * 0.06) * k, '#ffd54f');
  }
  // flash de fotos
  if (R.flash > 0) { g.fillStyle = `rgba(255,255,255,${R.flash * 1.2})`; g.fillRect(0, 0, W, H); }
  if (R.wt < 1.5 && R.phase === 'walk') {
    g.font = '900 20px system-ui, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 5; g.strokeStyle = 'rgba(49,27,146,0.9)';
    g.strokeText('⭐ Cuando brille la estrella, ¡toca POSE!', W / 2, H * 0.28); g.fillStyle = '#fff'; g.fillText('⭐ Cuando brille la estrella, ¡toca POSE!', W / 2, H * 0.28);
  }
  if (R.phase === 'final') {
    R.jt += dt;
    if (R.jt > 1.6) { R.phase = 'judges'; R.jt = 0; scoreRunway(); }
  }
  if (R.phase === 'judges' || R.phase === 'done') drawJudges(g, dt);
}
function scoreRunway() {
  const R = ST.run;
  const av = R.av;
  const special = SPECIAL_E[av.top] || ['tiara', 'corona'].includes(av.acc) ? 1 : 0;
  const look = av.makeup || ST.salon?.changed ? 1 : 0;
  const small = (ST.S.av.age ?? 7) <= 6 ? 1 : 0;
  R.scores = R.judges.map((_, i) => Math.min(10, 7 + special + look + small + (R.hits > i ? 1 : 0) + (Math.random() < 0.4 ? 1 : 0)));
  // nunca menos de 7 y con 3 poses, como mínimo un 9
  if (R.hits >= 3) R.scores = R.scores.map((s) => Math.max(9, s));
}
function drawJudges(g, dt) {
  const R = ST.run;
  const { W, H } = ST;
  const t = ST.t;
  R.jt += dt;
  // mesa del jurado
  const th = Math.min(H * 0.3, 170);
  const ty = H - th * 0.55;
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, ty - th * 0.75, W, th * 1.4);
  const n = R.judges.length;
  for (let i = 0; i < n; i++) {
    const x = W * (0.2 + i * 0.3);
    const f = R.judges[i];
    const shown = R.jt > 0.6 + i * 0.9;
    g.save();
    g.beginPath(); g.rect(x - th * 0.5, ty - th * 0.85, th, th * 0.95); g.clip();
    AV.drawAvatar(g, f.av, x, ty + th * 1.6, th * 2.3, { mood: shown ? (R.scores[i] >= 9 ? 'love' : 'star') : 'happy', faceT: t, breath: t + i, blink: !shown && t % 3 < 0.1, arms: shown ? 'cheer' : undefined, armT: t });
    g.restore();
    g.fillStyle = '#8d6e63'; g.fillRect(x - th * 0.55, ty, th * 1.1, th * 0.2);
    if (shown) {
      if (!R[`s${i}`]) { R[`s${i}`] = 1; tone(523 + R.scores[i] * 60, 0.15, 'triangle', 0, 0.07); burst(x, ty - th * 0.9, 8, 'star'); }
      const cw = th * 0.42;
      g.fillStyle = '#ffffff';
      g.beginPath(); if (g.roundRect) g.roundRect(x - cw / 2 + th * 0.28, ty - th * 1.05, cw, cw * 0.8, 8); else g.rect(x - cw / 2 + th * 0.28, ty - th * 1.05, cw, cw * 0.8); g.fill();
      g.strokeStyle = '#ab47bc'; g.lineWidth = 3; g.stroke();
      g.font = `900 ${cw * 0.55}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#6a1b9a'; g.fillText(String(R.scores[i]), x + th * 0.28, ty - th * 1.05 + cw * 0.42);
    }
  }
  // redoble mientras falta alguna nota
  const next = [0, 1, 2].findIndex((i) => i < n && !(R.jt > 0.6 + i * 0.9));
  const tick = Math.floor(t * 12);
  if (next >= 0 && tick !== R.drum) { R.drum = tick; tone(110 + (tick % 2) * 20, 0.04, 'triangle', 0, 0.025); }
  if (R.phase === 'judges' && R.jt > 0.6 + n * 0.9 + 0.8) {
    R.phase = 'done';
    const total = R.scores.reduce((a, b) => a + b, 0);
    const stars = total >= 27 ? 3 : total >= 24 ? 2 : 1;
    const api = ST.api;
    const coins = 15 + stars * 10;
    api.earn(coins);
    api.pass(40, { fun: 35, social: 10 });
    api.ev('runway');
    api.goal('runway');
    if (stars >= 3) api.goal('runway3');
    results(stars >= 3 ? '👑 ¡Estrella de la moda!' : '👠 ¡Qué desfile!', stars, [`🏆 ${total} de 30 puntos`, `⭐ Poses: ${R.hits} de 3`, `🪙 +${coins}`], () => startRunwayChoice(), '👠 Otra vez', stars >= 3 ? 'estilo' : null);
    const back = el('button', { className: 'big-btn', textContent: '💄 Al salón' });
    back.onclick = () => { setMode('salon'); renderSalon(); };
    ST.ui.querySelector('.kg-r-btns')?.prepend(back);
  }
}

// para las pruebas
if (typeof window !== 'undefined') window.__st = () => ST;

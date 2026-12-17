// Mi Vida: el Reino mágico. Se llega en carroza desde el barrio.
// Dentro: el castillo con el baile real (minijuego de ritmo), el taller de vestidos y trajes,
// y el prado donde se pasea volando en unicornio o en dragón.
import { $, el, tone, sfx, say } from './common.js';
import * as AV from './life-avatar.js';
import * as K from './life-kingdom-art.js';
import { FRIENDS } from './life-town.js';

let KG = null;

// ---------- abrir y cerrar ----------
// api: { S, pass(mins, gains), earn(n), goal(id), ev(name), sticker(group), save(), wear(kind, design, acc), onExit() }
export function openKingdom(api) {
  if (KG) return;
  const box = $('#life-kingdom');
  box.hidden = false;
  const cv = el('canvas', { className: 'kg-cv' });
  const ui = el('div', { className: 'kg-ui' });
  box.replaceChildren(cv, ui);
  KG = { api, S: api.S, box, cv, g: cv.getContext('2d'), ui, mode: 'carriage', dirIn: true, t: 0, mt: 0, parts: [], last: performance.now(), W: 0, H: 0 };
  resize();
  KG.onResize = () => resize();
  addEventListener('resize', KG.onResize);
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  api.goal('kingdom');
  fanfare();
  say('¡Al Reino mágico!');
  setMode('carriage', { dirIn: true });
  KG.raf = requestAnimationFrame(loop);
}

function closeKingdom() {
  if (!KG) return;
  cancelAnimationFrame(KG.raf);
  removeEventListener('resize', KG.onResize);
  KG.box.hidden = true;
  KG.box.replaceChildren();
  const api = KG.api;
  KG = null;
  api.save();
  api.onExit?.();
}

function resize() {
  const r = KG.box.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  KG.W = r.width;
  KG.H = r.height;
  KG.dpr = dpr;
  KG.cv.width = Math.round(r.width * dpr);
  KG.cv.height = Math.round(r.height * dpr);
  if (KG.mode === 'map') layoutMap();
}

function loop(now) {
  if (!KG) return;
  KG.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - KG.last) / 1000);
  KG.last = now;
  if (document.hidden || !$('#rest').hidden) return;
  KG.t += dt;
  KG.mt += dt;
  const g = KG.g;
  g.setTransform(KG.dpr, 0, 0, KG.dpr, 0, 0);
  const fn = { carriage: drawCarriage, map: drawMap, ball: drawBall, atelier: drawAtelier, ride: drawRide }[KG.mode];
  fn?.(g, dt);
  if (!KG) return; // se ha cerrado (vuelta a casa)
  drawParts(g, dt);
}

function setMode(mode, opts = {}) {
  KG.mode = mode;
  KG.mt = 0;
  Object.assign(KG, opts);
  KG.ui.replaceChildren();
  if (mode === 'map') buildMap();
  if (mode === 'carriage') {
    const skip = el('button', { className: 'kg-skip', textContent: 'Saltar ⏩' });
    skip.onclick = () => endCarriage();
    KG.ui.append(skip);
  }
}

// ---------- partículas (brillos, corazones, textos) ----------
function burst(x, y, n = 12, kind = 'sparkle') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 60 + Math.random() * 120;
    KG.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.8 + Math.random() * 0.4, kind: kind === 'mix' ? (i % 3 ? 'sparkle' : 'heart') : kind, col: ['#f48fb1', '#ce93d8', '#ffd54f', '#90caf9'][i % 4] });
  }
}
function floatText(x, y, text, col = '#ffffff') { KG.parts.push({ x, y, vx: 0, vy: -50, t: 0, life: 0.9, kind: 'text', text, col }); }
function drawParts(g, dt) {
  const keep = [];
  for (const p of KG.parts) {
    p.t += dt;
    if (p.t > p.life) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'text' ? 0 : 140) * dt;
    const a = 1 - p.t / p.life;
    if (p.kind === 'sparkle') K.sparkle(g, p.x, p.y, 7 * a + 2, a);
    else if (p.kind === 'heart') { g.globalAlpha = a; K.heart(g, p.x, p.y, 7, p.col); g.globalAlpha = 1; }
    else if (p.kind === 'star') { g.globalAlpha = a; K.star(g, p.x, p.y, 7, p.col); g.globalAlpha = 1; }
    else if (p.kind === 'text') {
      g.globalAlpha = a;
      g.font = '900 24px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = 'rgba(74,20,140,0.8)'; g.strokeText(p.text, p.x, p.y);
      g.fillStyle = p.col; g.fillText(p.text, p.x, p.y);
      g.globalAlpha = 1;
    }
    keep.push(p);
  }
  KG.parts = keep;
}

// ---------- sonidos ----------
function fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.16, 'square', i * 0.14, 0.035)); }
function harp() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'sine', i * 0.07, 0.04)); }
function chime(f) { tone(f, 0.35, 'triangle', 0, 0.08); tone(f * 2, 0.25, 'sine', 0, 0.03); }

// el personaje vestido para el baile (si no lleva ropa de gala, se la ponemos solo aquí)
function ballAv() {
  const av = KG.S.av;
  if (av.top === 'gala' || av.top === 'principe') return av;
  const girl = av.gender === 'chica';
  return { ...av, top: girl ? 'gala' : 'principe', gala: av.gala || KG.S.gowns?.[0] || AV.defaultGala(), prince: av.prince || AV.defaultPrince(), acc: girl ? (av.acc === 'corona' ? 'corona' : 'tiara') : 'corona' };
}

// ---------- 🎠 la carroza ----------
function drawCarriage(g) {
  const { W, H } = KG;
  const t = KG.t;
  const dirIn = KG.dirIn;
  K.sky(g, W, H, t);
  K.rainbow(g, W * 0.7, H * 0.75, Math.min(W, H) * 0.7, 0.35);
  for (let i = 0; i < 4; i++) K.cloud(g, ((i * 300 - t * 30) % (W + 300) + W + 300) % (W + 300) - 150, H * (0.12 + (i % 2) * 0.1), 40 + i * 6);
  // el castillo aparece al final del viaje de ida
  if (dirIn) K.castle(g, W * 0.82 + Math.max(0, 4 - KG.mt) * 80, H * 0.62, Math.min(W, H) * 0.55, t);
  K.hills(g, W, H * 0.68, 18, '#c5e1a5', t, 60);
  K.hills(g, W, H * 0.78, 12, '#aed581', t, 140, 0.009);
  // camino
  g.fillStyle = '#ffe0b2'; g.fillRect(0, H * 0.84, W, H * 0.16);
  for (let i = 0; i < 12; i++) {
    const x = ((i * 160 - t * 260) % (W + 160) + W + 160) % (W + 160) - 80;
    K.flower(g, x, H * 0.84, 12, ['#f06292', '#ffd54f', '#ce93d8', '#4fc3f7'][i % 4]);
    if (i % 3 === 0) K.tree(g, (x * 1.7) % (W + 200), H * 0.8, 70);
  }
  const s = Math.min(W * 0.28, H * 0.42);
  const cx = W * 0.42;
  const gy = H * 0.94;
  const av = ballAv();
  K.carriage(g, cx, gy, s, t, (gg, x, y, r) => AV.drawHead(gg, av, x, y, r, { eyesClosed: false }));
  K.horse(g, cx + s * 0.75, gy, s * 0.55, t, { plume: '#f06292' });
  K.horse(g, cx + s * 1.35, gy, s * 0.55, t + 0.25, { plume: '#ce93d8' });
  g.strokeStyle = '#ffb300'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + s * 0.4, gy - s * 0.25); g.lineTo(cx + s * 1.5, gy - s * 0.42); g.stroke();
  if (Math.random() < 0.4) KG.parts.push({ x: cx - s * 0.4, y: gy - s * 0.3, vx: -80, vy: -20, t: 0, life: 0.8, kind: 'sparkle' });
  // letrero
  g.font = `900 ${Math.min(34, W * 0.06)}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#7b1fa2';
  const txt = dirIn ? '✨ ¡Al Reino mágico! ✨' : '🏠 ¡De vuelta a casa!';
  g.strokeText(txt, W / 2, H * 0.12); g.fillStyle = '#fff'; g.fillText(txt, W / 2, H * 0.12);
  if (KG.mt > 4.2) endCarriage();
}
function endCarriage() {
  if (KG.mode !== 'carriage') return;
  if (KG.dirIn) { setMode('map'); harp(); say('¡Bienvenida al Reino mágico!'.replace('Bienvenida', KG.S.av.gender === 'chico' ? 'Bienvenido' : 'Bienvenida')); }
  else closeKingdom();
}

// ---------- 🏰 el mapa del reino ----------
function buildMap() {
  const ui = KG.ui;
  const top = el('div', { className: 'kg-top' },
    el('span', { className: 'kg-title', textContent: '🏰 Reino mágico' }),
    el('span', { className: 'kg-coins', textContent: `🪙 ${KG.S.money}` }));
  const spots = [
    ['ball', '💃', 'Baile real'],
    ['atelier', '👗', 'Taller de vestidos'],
    ['ride', '🦄', 'Paseo volando'],
    ['home', '🎠', 'Volver a casa'],
  ];
  KG.spots = spots.map(([id, e, label]) => {
    const b = el('button', { className: `kg-spot kg-${id}` }, el('span', { className: 'kg-spot-e', textContent: e }), el('span', { textContent: label }));
    b.onclick = () => { tone(880, 0.07, 'triangle'); openSpot(id); };
    ui.append(b);
    return [id, b];
  });
  ui.append(top);
  layoutMap();
}
function layoutMap() {
  if (!KG.spots) return;
  const { W, H } = KG;
  const land = W > H;
  const pos = land
    ? { ball: [W * 0.5, H * 0.44], atelier: [W * 0.15, H * 0.5], ride: [W * 0.85, H * 0.5], home: [W * 0.14, H * 0.88] }
    : { ball: [W * 0.5, H * 0.45], atelier: [W * 0.27, H * 0.6], ride: [W * 0.73, H * 0.66], home: [W * 0.27, H * 0.92] };
  for (const [id, b] of KG.spots) {
    if (!b.isConnected) continue;
    const [x, y] = pos[id];
    b.style.left = `${x}px`;
    b.style.top = `${y}px`;
  }
}
function openSpot(id) {
  if (id === 'home') { setMode('carriage', { dirIn: false }); fanfare(); KG.spots = null; return; }
  KG.spots = null;
  if (id === 'ball') startBall();
  if (id === 'atelier') startAtelier();
  if (id === 'ride') startRideChoice();
}
function drawMap(g) {
  const { W, H } = KG;
  const t = KG.t;
  const s = Math.min(W, H);
  const land = W > H;
  // en vertical el castillo es más grande y todo baja un poco
  const L = land
    ? { cy: 0.6, cs: Math.min(W * 0.55, H * 0.9), gy: 0.68, shop: [0.15, 0.78, s * 0.32], fence: 0.72, u1: [0.8, 0.86, s * 0.2], u2: [0.93, 0.82, s * 0.15], tr: [[0.3, 0.74, s * 0.18], [0.7, 0.72, s * 0.15]], me: [0.5, 0.95, Math.min(H * 0.34, s * 0.34)] }
    : { cy: 0.5, cs: W * 0.95, gy: 0.56, shop: [0.24, 0.72, W * 0.36], fence: 0.6, u1: [0.72, 0.78, W * 0.26], u2: [0.9, 0.72, W * 0.18], tr: [[0.1, 0.62, W * 0.2], [0.55, 0.6, W * 0.16]], me: [0.55, 0.95, H * 0.2] };
  K.sky(g, W, H, t);
  K.rainbow(g, W * 0.5, H * L.cy, Math.max(s * 0.62, L.cs * 0.75), 0.45);
  for (let i = 0; i < 3; i++) K.cloud(g, ((i * 380 + t * 12) % (W + 300)) - 150, H * (0.1 + i * 0.07), 34 + i * 8);
  K.hills(g, W, H * L.cy, 14, '#d1c4e9', 0, 0, 0.004);
  K.castle(g, W * 0.5, H * L.cy, L.cs, t);
  K.hills(g, W, H * L.gy, 10, '#c5e1a5', 0, 0, 0.007);
  g.fillStyle = '#c5e1a5'; g.fillRect(0, H * L.gy, W, H);
  // camino hasta la puerta
  g.fillStyle = '#ffe0b2';
  const cy = H * L.cy;
  g.beginPath(); g.moveTo(W * 0.47, cy); g.lineTo(W * 0.53, cy); g.quadraticCurveTo(W * 0.6, H * 0.8, W * 0.64, H); g.lineTo(W * 0.36, H); g.quadraticCurveTo(W * 0.4, H * 0.8, W * 0.47, cy); g.fill();
  // taller a la izquierda y prado con unicornios a la derecha
  K.atelierShop(g, W * L.shop[0], H * L.shop[1], L.shop[2], t);
  g.strokeStyle = '#a1887f'; g.lineWidth = 3;
  g.beginPath(); for (let x = W * 0.66; x < W; x += 22) { g.moveTo(x, H * (L.fence + 0.08)); g.lineTo(x, H * L.fence); } g.moveTo(W * 0.66, H * (L.fence + 0.03)); g.lineTo(W, H * (L.fence + 0.03)); g.stroke();
  K.horse(g, W * L.u1[0], H * L.u1[1], L.u1[2], t, { horn: true, mane: K.RAINBOW_MANE, run: 0.15 });
  K.horse(g, W * L.u2[0], H * L.u2[1], L.u2[2], t + 1, { horn: true, mane: ['#90caf9', '#ce93d8'], body: '#fce4ec', run: 0.1 });
  for (let i = 0; i < 9; i++) K.flower(g, W * (0.05 + i * 0.11), H * (0.97 - (i % 2) * 0.03), 12, ['#f06292', '#ffd54f', '#ce93d8', '#4fc3f7'][i % 4]);
  for (const [tx, ty, ts] of L.tr) K.tree(g, W * tx, H * ty, ts, '#81c784');
  // tu personaje
  const av = KG.S.av;
  const h = L.me[2];
  const wave = KG.mt % 6 < 1.4;
  const ph = KG.mt % 12;
  const spin = ph > 7 && ph < 8.2;
  AV.drawAvatar(g, av, W * L.me[0], H * L.me[1] - (spin ? Math.sin((ph - 7) / 1.2 * Math.PI) * h * 0.05 : 0), h, {
    mood: spin ? 'star' : ph > 4 && ph < 4.6 ? 'wink' : 'happy', faceT: t, breath: t, blink: !spin && t % 3.3 < 0.12,
    arms: wave ? 'wave' : spin ? 'open' : undefined, armT: KG.mt, dir: spin ? ['front', 'right', 'back', 'left'][Math.floor((ph - 7) * 7) % 4] : 'front',
    sway: spin ? Math.sin(ph * 14) * 0.12 : undefined,
  });
  if (spin && Math.random() < 0.6) KG.parts.push({ x: W * L.me[0] + (Math.random() - 0.5) * h * 0.4, y: H * L.me[1] - Math.random() * h * 0.9, vx: 0, vy: -26, t: 0, life: 0.8, kind: 'sparkle' });
  // brillos que flotan
  if (Math.random() < 0.08) KG.parts.push({ x: Math.random() * W, y: H * (0.3 + Math.random() * 0.5), vx: 0, vy: -20, t: 0, life: 1.2, kind: 'sparkle' });
  if (KG.mt > 0 && Math.floor(KG.t / 9) !== Math.floor((KG.t - 0.02) / 9)) harp();
  const coins = KG.ui.querySelector('.kg-coins');
  if (coins) coins.textContent = `🪙 ${KG.S.money}`;
}

// ---------- pulsaciones ----------
function pt(e) { const r = KG.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function onDown(e) {
  if (!KG) return;
  const p = pt(e);
  if (KG.mode === 'ball') ballTap(p);
  else if (KG.mode === 'ride') KG.ride && (KG.ride.hold = true);
  else if (KG.mode === 'map') burst(p.x, p.y, 6, 'mix');
  else if (KG.mode === 'carriage') endCarriage();
}
function onUp() { if (KG?.mode === 'ride' && KG.ride) KG.ride.hold = false; }

// ---------- 💃 el baile real (minijuego de ritmo) ----------
// Melodía original de vals (grados de la escala de Do mayor)
const WALTZ = [0, 2, 4, 4, 2, 4, 5, 4, 2, 1, 3, 5, 5, 4, 3, 2, 4, 7, 7, 6, 5, 4, 3, 2, 1, 3, 5, 4, 2, 1, 0, 4, 2, 0];
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047];
function startBall() {
  const age = KG.S.av.age ?? 7;
  const small = age <= 6;
  const beat = small ? 0.66 : 0.52;
  const notes = [];
  let k = 0;
  WALTZ.forEach((d, i) => {
    if (small && i % 3 === 2) return; // los peques tienen menos notas
    notes.push({ t: 2.6 + k * beat * (small ? 1.5 : 1), lane: d <= 2 ? 0 : d <= 4 ? 1 : 2, f: SCALE[d], hit: 0, gone: false });
    k++;
  });
  const partner = FRIENDS.filter((f) => f.g !== KG.S.av.gender)[Math.floor(Math.random() * 3)];
  const pav = { ...partner.av, top: partner.g === 'chica' ? 'gala' : 'principe', gala: { style: 'campana', color: '#ce93d8', color2: '#fff59d', pattern: 'estrellas', sleeves: 'globo' }, prince: { color: '#ffffff', sash: '#4fc3f7', cape: '#3949ab' }, acc: partner.g === 'chica' ? 'tiara' : 'corona' };
  KG.ball = { notes, beat, travel: small ? 2.4 : 1.9, win: small ? 0.34 : 0.27, score: 0, combo: 0, best: 0, spin: 0, partner, pav, end: notes[notes.length - 1].t + 1.6, lastBeat: -1, done: false };
  setMode('ball');
  const tip = el('div', { className: 'kg-tip', textContent: '💃 Toca el círculo cuando le llegue el corazón' });
  KG.ui.append(tip, backBtn());
  say('¡A bailar! Toca el círculo cuando llegue el corazón');
}
function laneX(l) { return KG.W * (0.22 + l * 0.28); }
function ballTap(p) {
  const B = KG.ball;
  if (!B || B.done) return;
  const lane = p.x < KG.W * 0.36 ? 0 : p.x < KG.W * 0.64 ? 1 : 2;
  const now = KG.mt;
  let best = null;
  for (const n of B.notes) if (!n.hit && !n.gone && n.lane === lane && Math.abs(n.t - now) < B.win && (!best || Math.abs(n.t - now) < Math.abs(best.t - now))) best = n;
  const ty = KG.H * 0.84;
  if (!best) { tone(220, 0.06, 'sine', 0, 0.03); return; }
  const d = Math.abs(best.t - now);
  const perfect = d < B.win * 0.45;
  best.hit = perfect ? 2 : 1;
  B.score += best.hit;
  B.combo++;
  B.best = Math.max(B.best, B.combo);
  B.spin = 0.5;
  B.lastPerfect = perfect;
  chime(best.f);
  burst(laneX(lane), ty, perfect ? 14 : 7, 'mix');
  floatText(laneX(lane), ty - 50, perfect ? '¡Perfecto!' : '¡Bien!', perfect ? '#fff59d' : '#ffffff');
  if (B.combo > 0 && B.combo % 8 === 0) { floatText(KG.W / 2, KG.H * 0.3, `¡${B.combo} seguidos! 🔥`, '#ffcc80'); }
}
function drawBall(g, dt) {
  const { W, H } = KG;
  const B = KG.ball;
  const t = KG.t;
  const now = KG.mt;
  K.ballroom(g, W, H, t);
  // vals de fondo: oom-pa-pa
  const bi = Math.floor((now - 2.6) / B.beat);
  if (bi !== B.lastBeat && now > 2.6 && now < B.end - 1) { B.lastBeat = bi; tone(bi % 3 === 0 ? 131 : 196, 0.18, 'sine', 0, bi % 3 === 0 ? 0.06 : 0.03); }
  // la pareja baila en círculo
  B.spin = Math.max(0, B.spin - dt);
  B.missT = Math.max(0, (B.missT || 0) - dt);
  // la pareja va junta y se balancea por la pista; al acertar, dan una vuelta
  const a = now * 0.9;
  const h = Math.min(H * 0.5, W * 0.34);
  const cx = W / 2 + Math.cos(a) * W * 0.07;
  const cy = H * 0.74 + Math.sin(a) * H * 0.025;
  const d = h * 0.17;
  const me = ballAv();
  const spinDir = (k) => ['front', 'right', 'back', 'left'][Math.floor(t * 12 + k) % 4];
  const sway = Math.sin(now * Math.PI / B.beat / 1.5) * 3;
  const dancers = [
    { av: me, x: cx - d, y: cy, k: 0, dir: 'right' },
    { av: B.pav, x: cx + d, y: cy + 1, k: 2, dir: 'left' },
  ];
  for (const p of dancers) {
    g.fillStyle = 'rgba(74,20,140,0.15)'; g.beginPath(); g.ellipse(p.x, p.y, h * 0.14, h * 0.035, 0, 0, Math.PI * 2); g.fill();
    const fm = B.spin > 0 ? (B.lastPerfect ? 'star' : 'love') : B.missT > 0 ? 'surprised' : 'happy';
    AV.drawAvatar(g, p.av, p.x + sway, p.y - Math.abs(Math.sin(now * Math.PI / B.beat)) * 5, h, { pose: 'walk', step: now * 5, dir: B.spin > 0 ? spinDir(p.k) : p.dir, mood: fm, faceT: t, blink: fm === 'happy' && t % 3 < 0.1, arms: B.spin > 0 ? 'open' : undefined, armT: t });
  }
  if (B.spin > 0) K.heart(g, cx + sway, cy - h * 1.05, 12, '#f06292');
  // carriles y círculos
  const ty = H * 0.84;
  const y0 = H * 0.08;
  for (let l = 0; l < 3; l++) {
    const x = laneX(l);
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; g.setLineDash([6, 10]);
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x, ty); g.stroke(); g.setLineDash([]);
    const pulse = 1 + Math.max(0, Math.sin(now * Math.PI / B.beat)) * 0.06;
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x, ty, 34 * pulse, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ['#f06292', '#ffd54f', '#4fc3f7'][l]; g.lineWidth = 5; g.stroke();
  }
  // notas (corazones que bajan)
  for (const n of B.notes) {
    if (n.hit) continue;
    const u = 1 - (n.t - now) / B.travel;
    if (u < 0) continue;
    if (now - n.t > B.win && !n.gone) { n.gone = true; B.combo = 0; B.missT = 0.5; }
    if (n.gone) continue;
    const y = y0 + (ty - y0) * u;
    const col = ['#f06292', '#ffd54f', '#4fc3f7'][n.lane];
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(laneX(n.lane), y, 26, 0, Math.PI * 2); g.fill();
    K.heart(g, laneX(n.lane), y + 2, 20, col);
    K.sparkle(g, laneX(n.lane) + 8, y - 8, 5, 0.9);
  }
  // marcador
  g.font = '900 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.lineWidth = 5; g.strokeStyle = 'rgba(74,20,140,0.8)';
  const sc = `💖 ${B.score}${B.combo > 2 ? `  ·  ${B.combo} seguidos` : ''}`;
  g.strokeText(sc, 70, 16); g.fillStyle = '#fff'; g.fillText(sc, 70, 16);
  if (now < 2.4) {
    const c = now < 0.8 ? '3' : now < 1.6 ? '2' : '1';
    g.font = '900 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText(c, W / 2, H * 0.4); g.fillText(c, W / 2, H * 0.4);
  }
  if (!B.done && now > B.end) finishBall();
}
function finishBall() {
  const B = KG.ball;
  B.done = true;
  const max = B.notes.length * 2;
  const f = B.score / max;
  const stars = f >= 0.7 ? 3 : f >= 0.4 ? 2 : 1;
  const coins = 10 * stars;
  const api = KG.api;
  api.earn(coins);
  api.pass(60, { fun: 40, social: 20 });
  api.ev('ball');
  api.goal('ball');
  if (stars >= 3) { api.goal('ball3'); api.ev('star3'); }
  burst(KG.W / 2, KG.H * 0.4, 30, 'mix');
  results('💃 ¡Qué baile tan bonito!', stars, [`💖 ${B.score} puntos`, `🔥 ${B.best} seguidos`, `🪙 +${coins}`], () => startBall(), stars >= 3 ? 'reino' : null);
}

// ---------- 🏆 resultados ----------
function results(title, stars, lines, again, stickerGroup) {
  const api = KG.api;
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.12, 0.06));
  say(stars >= 3 ? '¡Tres estrellas! ¡Perfecto!' : '¡Muy bien!');
  const card = el('div', { className: 'kg-result' },
    el('div', { className: 'kg-r-title', textContent: title }),
    el('div', { className: 'kg-r-stars', textContent: '⭐'.repeat(stars) + '☆'.repeat(3 - stars) }),
    ...lines.map((l) => el('div', { className: 'kg-r-line', textContent: l })));
  const b1 = el('button', { className: 'big-btn', textContent: '🔁 Otra vez' });
  const b2 = el('button', { className: 'big-btn primary', textContent: '🏰 Volver al reino' });
  b1.onclick = () => again();
  b2.onclick = () => setMode('map');
  card.append(el('div', { className: 'kg-r-btns' }, b1, b2));
  KG.ui.replaceChildren(card);
  api.save();
  if (stickerGroup) setTimeout(() => api.sticker(stickerGroup), 900);
}
function backBtn() {
  const b = el('button', { className: 'kg-back', textContent: '🏰', ariaLabel: 'Volver al reino' });
  b.onclick = () => { tone(600, 0.06, 'triangle'); setMode('map'); };
  return b;
}

// ---------- 👗 el taller de vestidos y trajes ----------
const JEWELS = [['tiara', 'Tiara', '👑'], ['corona', 'Corona', '👑'], ['flor', 'Flor', '🌸'], ['nada', 'Nada', '✖️']];
function startAtelier() {
  const S = KG.S;
  const girl = S.av.gender === 'chica';
  KG.ate = {
    kind: S.av.top === 'principe' ? 'traje' : S.av.top === 'gala' ? 'vestido' : girl ? 'vestido' : 'traje',
    gala: { ...AV.defaultGala(), ...(S.av.gala || S.gowns?.[0] || {}) },
    prince: { ...AV.defaultPrince(), ...(S.av.prince || {}) },
    jewel: girl ? (['tiara', 'corona', 'flor'].includes(S.av.acc) ? S.av.acc : 'tiara') : 'corona',
    twirl: 0,
  };
  setMode('atelier');
  renderAtelier();
  say('¡Diseña tu ropa de gala!');
}
function renderAtelier() {
  const A = KG.ate;
  const panel = el('div', { className: 'kg-panel' });
  const tab = (k, label) => {
    const b = el('button', { className: `kg-tab ${A.kind === k ? 'on' : ''}`, textContent: label });
    b.onclick = () => { A.kind = k; tone(700, 0.05, 'triangle'); twirl(); renderAtelier(); };
    return b;
  };
  panel.append(el('div', { className: 'kg-tabs' }, tab('vestido', '👗 Vestido'), tab('traje', '🤴 Traje')));
  const row = (title, items) => panel.append(el('div', { className: 'kg-row' }, el('div', { className: 'kg-row-t', textContent: title }), el('div', { className: 'kg-opts' }, ...items)));
  const opt = (label, on, fn, cls = '') => { const b = el('button', { className: `kg-opt ${cls} ${on ? 'on' : ''}`, textContent: label }); b.onclick = () => { fn(); tone(880, 0.05, 'triangle'); twirl(); renderAtelier(); }; return b; };
  const sw = (col, on, fn) => { const b = el('button', { className: `kg-sw ${on ? 'on' : ''}` }); b.style.background = col; b.onclick = () => { fn(); tone(990, 0.05, 'sine'); twirl(); renderAtelier(); }; return b; };
  if (A.kind === 'vestido') {
    const d = A.gala;
    row('Forma', AV.GALA_STYLES.map(([id, n, e]) => opt(`${e} ${n}`, d.style === id, () => { d.style = id; })));
    row('Color', AV.GALA_COLORS.map((c) => sw(c, d.color === c, () => { d.color = c; })));
    row('Adornos', AV.GALA_COLORS.map((c) => sw(c, d.color2 === c, () => { d.color2 = c; })));
    row('Estampado', AV.GALA_PATTERNS.map(([id, n, e]) => opt(`${e} ${n}`, d.pattern === id, () => { d.pattern = id; })));
    row('Mangas', AV.GALA_SLEEVES.map(([id, n, e]) => opt(`${e} ${n}`, d.sleeves === id, () => { d.sleeves = id; })));
    row('En el pelo', JEWELS.map(([id, n, e]) => opt(`${e} ${n}`, A.jewel === id, () => { A.jewel = id; })));
  } else {
    const d = A.prince;
    row('Chaqueta', AV.GALA_COLORS.map((c) => sw(c, d.color === c, () => { d.color = c; })));
    row('Banda', AV.GALA_COLORS.map((c) => sw(c, d.sash === c, () => { d.sash = c; })));
    row('Capa', AV.GALA_COLORS.map((c) => sw(c, d.cape === c, () => { d.cape = c; })));
    row('Corona', [opt('👑 Sí', A.jewel === 'corona', () => { A.jewel = 'corona'; }), opt('✖️ No', A.jewel !== 'corona', () => { A.jewel = 'nada'; })]);
  }
  // mis diseños guardados
  const saved = (KG.S.gowns || []).slice(0, 6);
  if (A.kind === 'vestido' && saved.length) row('Mis diseños', saved.map((d) => { const b = sw(d.color, false, () => { Object.assign(A.gala, d); }); b.textContent = AV.GALA_STYLES.find((x) => x[0] === d.style)?.[2] || '👗'; b.classList.add('kg-saved'); return b; }));
  const rnd = el('button', { className: 'big-btn', textContent: '🎲 Sorpréndeme' });
  rnd.onclick = () => {
    const pk = (a) => a[Math.floor(Math.random() * a.length)];
    if (A.kind === 'vestido') Object.assign(A.gala, { style: pk(AV.GALA_STYLES)[0], color: pk(AV.GALA_COLORS), color2: pk(AV.GALA_COLORS), pattern: pk(AV.GALA_PATTERNS)[0], sleeves: pk(AV.GALA_SLEEVES)[0] });
    else Object.assign(A.prince, { color: pk(AV.GALA_COLORS), sash: pk(AV.GALA_COLORS), cape: pk(AV.GALA_COLORS) });
    [660, 880, 1100].forEach((f, i) => tone(f, 0.08, 'triangle', i * 0.06));
    twirl(); renderAtelier();
  };
  const wear = el('button', { className: 'big-btn primary', textContent: '✨ ¡Me lo pongo!' });
  wear.onclick = () => {
    const api = KG.api;
    const design = A.kind === 'vestido' ? { ...A.gala } : { ...A.prince };
    api.wear(A.kind === 'vestido' ? 'gala' : 'principe', design, A.jewel);
    twirl(1.2);
    burst(KG.W * 0.28, KG.H * 0.45, 30, 'mix');
    [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.15, 'triangle', i * 0.08, 0.06));
    say(A.kind === 'vestido' ? '¡Qué vestido tan precioso!' : '¡Qué traje tan elegante!');
    api.ev('design');
    api.goal('design');
    api.pass(30, { fun: 20 });
    api.save();
    wear.textContent = '💖 ¡Puesto!';
  };
  panel.append(el('div', { className: 'kg-row kg-btns' }, rnd, wear));
  KG.ui.replaceChildren(panel, backBtn());
}
function twirl(s = 0.6) { if (KG.ate) KG.ate.twirl = s; }
function atelierAv() {
  const A = KG.ate;
  const av = KG.S.av;
  if (A.kind === 'vestido') return { ...av, top: 'gala', gala: A.gala, acc: A.jewel };
  return { ...av, top: 'principe', prince: A.prince, acc: A.jewel === 'corona' ? 'corona' : 'nada' };
}
function drawAtelier(g, dt) {
  const { W, H } = KG;
  const t = KG.t;
  const A = KG.ate;
  const land = W > H;
  const pw = land ? W * 0.5 : W;
  const ph = land ? H : H * 0.45;
  // pared de rayas, suelo y espejo dorado
  g.fillStyle = '#fce4ec'; g.fillRect(0, 0, W, H);
  for (let x = 0; x < pw; x += 36) { g.fillStyle = 'rgba(244,143,177,0.25)'; g.fillRect(x, 0, 18, ph * 0.78); }
  g.fillStyle = '#d7ccc8'; g.fillRect(0, ph * 0.78, pw, ph * 0.22);
  const mx = pw / 2; const mw = Math.min(pw * 0.5, ph * 0.55); const my = ph * 0.06; const mh = ph * 0.8;
  g.fillStyle = '#e1f5fe'; g.beginPath(); g.ellipse(mx, my + mh / 2, mw / 2, mh / 2, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffb300'; g.lineWidth = 8; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(mx - mw * 0.18, my + mh * 0.3, mw * 0.06, mh * 0.2, 0.3, 0, Math.PI * 2); g.fill();
  K.heart(g, mx, my - 4, 12, '#f06292');
  // alfombra redonda
  g.fillStyle = '#f8bbd0'; g.beginPath(); g.ellipse(mx, ph * 0.93, mw * 0.55, ph * 0.05, 0, 0, Math.PI * 2); g.fill();
  // el personaje con el diseño, girando al cambiar algo
  A.twirl = Math.max(0, A.twirl - dt);
  const dirs = ['front', 'right', 'back', 'left'];
  const dir = A.twirl > 0 ? dirs[Math.floor(t * 10) % 4] : 'front';
  const h = Math.min(ph * 0.8, pw * 0.75);
  AV.drawAvatar(g, atelierAv(), mx, ph * 0.93, h, { dir, mood: A.twirl > 0 ? 'star' : t % 7 > 6.4 ? 'wink' : 'happy', faceT: t, breath: t, blink: A.twirl <= 0 && t % 3.2 < 0.12, arms: A.twirl > 0 ? 'open' : undefined, armT: t, sway: A.twirl > 0 ? Math.sin(t * 14) * 0.12 : undefined });
  if (A.twirl > 0 && Math.random() < 0.5) KG.parts.push({ x: mx + (Math.random() - 0.5) * h * 0.5, y: ph * 0.93 - Math.random() * h, vx: 0, vy: -30, t: 0, life: 0.7, kind: 'sparkle' });
}

// ---------- 🦄 paseo volando ----------
function startRideChoice() {
  setMode('ride');
  KG.ride = null;
  const card = el('div', { className: 'kg-result kg-choose' },
    el('div', { className: 'kg-r-title', textContent: '¿En qué quieres volar?' }));
  const b1 = el('button', { className: 'big-btn primary kg-mount', textContent: '🦄 Unicornio' });
  const b2 = el('button', { className: 'big-btn primary kg-mount', textContent: '🐉 Dragón' });
  b1.onclick = () => startRide('unicorn');
  b2.onclick = () => startRide('dragon');
  card.append(el('div', { className: 'kg-r-btns' }, b1, b2), el('div', { className: 'kg-r-line', textContent: 'Mantén el dedo para subir y suéltalo para bajar. ¡Coge todas las estrellas!' }));
  KG.ui.replaceChildren(card, backBtn());
}
function startRide(mount) {
  KG.ride = { mount, x: 0, y: KG.H * 0.8, vy: 0, hold: false, items: [], score: 0, total: 0, next: 0.6, time: 40, done: false, got: 0 };
  KG.mt = 0;
  KG.ui.replaceChildren(backBtn());
  say(mount === 'unicorn' ? '¡Arriba, unicornio!' : '¡A volar, dragón!');
  harp();
}
function spawnRide() {
  const R = KG.ride;
  const { W, H } = KG;
  const kind = Math.random();
  const baseY = H * (0.25 + Math.random() * 0.5);
  if (kind < 0.12) { R.items.push({ x: W + 60, y: baseY, k: 'ring', r: 34, pts: 10 }); R.total += 10; return; }
  const n = 4 + Math.floor(Math.random() * 3);
  const arc = Math.random() < 0.5;
  for (let i = 0; i < n; i++) {
    const it = Math.random() < 0.1 ? ['gem', 5] : Math.random() < 0.2 ? ['heart', 2] : ['star', 1];
    R.items.push({ x: W + 60 + i * 46, y: baseY + (arc ? -Math.sin((i / (n - 1)) * Math.PI) * H * 0.12 : 0), k: it[0], r: 20, pts: it[1] });
    R.total += it[1];
  }
}
function drawRide(g, dt) {
  const { W, H } = KG;
  const t = KG.t;
  const R = KG.ride;
  const speed = 240;
  const off = R ? R.x : t * 40;
  K.sky(g, W, H, t);
  K.rainbow(g, W * 0.6 - (off * 0.05) % (W * 2), H * 0.8, Math.min(W, H) * 0.7, 0.35);
  for (let i = 0; i < 5; i++) K.cloud(g, ((i * 260 - off * 0.3) % (W + 300) + W + 300) % (W + 300) - 150, H * (0.1 + (i % 3) * 0.08), 30 + i * 5, 0.85);
  if (R && R.time - R.x / speed < 6) K.castle(g, W * 0.85, H * 0.82, Math.min(W, H) * 0.5, t);
  K.hills(g, W, H * 0.78, 16, '#d1c4e9', off, 0.4, 0.005);
  K.hills(g, W, H * 0.86, 12, '#aed581', off, 1, 0.008);
  g.fillStyle = '#9ccc65'; g.fillRect(0, H * 0.9, W, H * 0.1);
  for (let i = 0; i < 10; i++) K.flower(g, ((i * 130 - off) % (W + 130) + W + 130) % (W + 130) - 60, H * 0.95, 10, ['#f06292', '#ffd54f', '#ce93d8', '#4fc3f7'][i % 4]);
  if (!R) return;
  const ground = H * 0.88;
  const s = Math.min(W, H) * 0.26;
  if (!R.done) {
    R.x += speed * dt;
    // volar: con el dedo puesto se sube
    R.vy += (R.hold ? -900 : 650) * dt;
    R.vy = Math.max(-420, Math.min(420, R.vy));
    R.y += R.vy * dt;
    if (R.y > ground) { R.y = ground; R.vy = 0; }
    const topY = s * 1.15 + 50; // que no se salga por arriba (con el jinete)
    if (R.y < topY) { R.y = topY; R.vy = Math.max(0, R.vy); }
    R.next -= dt;
    if (R.next <= 0 && R.x / speed < R.time - 3) { spawnRide(); R.next = 1.1 + Math.random() * 0.6; }
  }
  const mx = W * 0.27;
  const flying = R.y < ground - 4;
  // objetos
  for (const it of R.items) {
    if (it.got) continue;
    if (!R.done) it.x -= speed * dt;
    const bob = Math.sin(t * 4 + it.x * 0.02) * 4;
    if (it.k === 'ring') {
      g.lineWidth = 7;
      ['#ef5350', '#ffd54f', '#66bb6a', '#42a5f5'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.ellipse(it.x, it.y + bob, it.r - i * 5, (it.r - i * 5) * 1.3, 0, 0, Math.PI * 2); g.stroke(); });
    } else if (it.k === 'star') K.star(g, it.x, it.y + bob, it.r * 0.8, '#ffd54f', t);
    else if (it.k === 'heart') K.heart(g, it.x, it.y + bob, it.r * 0.8, '#f06292');
    else K.em(g, '💎', it.x, it.y + bob, it.r * 1.6);
    const ry = R.y - s * 0.55;
    if (Math.hypot(it.x - (mx + s * 0.2), (it.y + bob) - ry) < it.r + s * 0.28) {
      it.got = true;
      R.score += it.pts;
      R.got++;
      tone(it.k === 'ring' ? 1319 : 988 + (R.got % 5) * 90, 0.09, 'triangle', 0, 0.06);
      burst(it.x, it.y, it.k === 'ring' ? 18 : 6, it.k === 'heart' ? 'heart' : 'sparkle');
      if (it.k === 'ring') floatText(it.x, it.y - 40, '+10 🌈', '#fff59d');
    }
  }
  R.items = R.items.filter((it) => it.x > -80 && !it.got);
  // montura y jinete
  const av = KG.S.av;
  const info = R.mount === 'unicorn'
    ? K.horse(g, mx, R.y, s, t, { horn: true, mane: K.RAINBOW_MANE, wings: flying, run: flying ? 0.3 : 1, noShadow: flying })
    : K.dragon(g, mx, R.y, s, t, { noShadow: flying, puff: R.hold && Math.sin(t * 6) > 0.6 });
  AV.drawAvatar(g, av, info.saddleX, info.saddleY + s * 0.46 * 0.95, s * 0.95, { pose: 'sit', mood: 'happy', blink: t % 3 < 0.1 });
  if (flying && Math.random() < 0.5) KG.parts.push({ x: mx - s * 0.4, y: R.y - s * 0.5, vx: -120, vy: 0, t: 0, life: 0.6, kind: R.mount === 'unicorn' ? 'star' : 'sparkle', col: K.RAINBOW_MANE[Math.floor(Math.random() * 5)] });
  // tiempo y puntos
  const left = Math.max(0, R.time - R.x / speed);
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(70, 18, W - 140, 12);
  g.fillStyle = '#ab47bc'; g.fillRect(70, 18, (W - 140) * (1 - left / R.time), 12);
  g.font = '900 22px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.lineWidth = 5; g.strokeStyle = 'rgba(74,20,140,0.8)';
  g.strokeText(`⭐ ${R.score}`, 70, 38); g.fillStyle = '#fff'; g.fillText(`⭐ ${R.score}`, 70, 38);
  if (KG.mt < 3) {
    g.textAlign = 'center'; g.font = '900 20px system-ui, sans-serif';
    g.strokeText('👆 Mantén el dedo para volar', W / 2, H * 0.32); g.fillText('👆 Mantén el dedo para volar', W / 2, H * 0.32);
  }
  if (!R.done && left <= 0) finishRide();
}
function finishRide() {
  const R = KG.ride;
  R.done = true;
  R.hold = false;
  const f = R.total ? R.score / R.total : 0;
  const stars = f >= 0.55 ? 3 : f >= 0.3 ? 2 : 1;
  const coins = Math.max(5, Math.round(R.score / 3));
  const api = KG.api;
  api.earn(coins);
  api.pass(45, { fun: 45, energy: -5 });
  api.ev('ride');
  api.goal('ride');
  if (stars >= 3) api.ev('star3');
  results(R.mount === 'unicorn' ? '🦄 ¡Qué paseo tan mágico!' : '🐉 ¡Qué vuelo tan chulo!', stars, [`⭐ ${R.score} puntos`, `🪙 +${coins}`], () => startRide(R.mount), stars >= 3 ? 'magia' : null);
}

// para las pruebas
if (typeof window !== 'undefined') window.__kg = () => KG;

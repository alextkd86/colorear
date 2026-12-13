// Unir los puntos: de 5 puntos (3 años) a 50 (10 años). Al terminar aparece el dibujo.
import { $, el, sfx, say, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';

const NS = 'http://www.w3.org/2000/svg';
const LEVELS = [
  { age: 3, n: 5 }, { age: 4, n: 8 }, { age: 5, n: 10 }, { age: 6, n: 15 },
  { age: 7, n: 20 }, { age: 8, n: 30 }, { age: 9, n: 40 }, { age: 10, n: 50 },
  { age: 11, n: 25, step: 2, label: '⭐ De 2 en 2' }, { age: 12, n: 25, step: 5, label: '⭐ De 5 en 5' },
  { age: 13, n: 30, step: 10, label: '⭐⭐ De 10 en 10' }, { age: 14, n: 60, label: '👑 60 puntos' }, { age: 15, n: 40, reverse: true, label: '👑 Cuenta atrás' },
];

function starPts(cx, cy, R, r, n) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
}
function flowerPath() {
  let d = '';
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * Math.PI * 2 - Math.PI / 2;
    const r = 150 + 90 * Math.cos(5 * (t + Math.PI / 2));
    d += `${i ? 'L' : 'M'}${(300 + Math.cos(t) * r).toFixed(1)} ${(290 + Math.sin(t) * r).toFixed(1)} `;
  }
  return `${d}Z`;
}
const FACE = (x, y, s = 1) => `<circle cx="${x - 30 * s}" cy="${y}" r="${9 * s}" fill="#2b2340"/><circle cx="${x + 30 * s}" cy="${y}" r="${9 * s}" fill="#2b2340"/><path d="M${x - 28 * s} ${y + 34 * s} Q${x} ${y + 60 * s} ${x + 28 * s} ${y + 34 * s}" fill="none" stroke="#2b2340" stroke-width="7" stroke-linecap="round"/>`;

const SHAPES = [
  { name: 'una estrella', color: '#fdd835', poly: starPts(300, 320, 235, 100, 5), deco: FACE(300, 310, 0.9) },
  { name: 'una casa', color: '#ff8a65', poly: [[130, 530], [130, 290], [300, 130], [470, 290], [470, 530]],
    deco: '<rect x="255" y="420" width="90" height="110" fill="#8d6e63"/><rect x="170" y="330" width="70" height="60" fill="#bbdefb" stroke="#2b2340" stroke-width="5"/><rect x="360" y="330" width="70" height="60" fill="#bbdefb" stroke="#2b2340" stroke-width="5"/>' },
  { name: 'un diamante', color: '#80deea', poly: [[170, 210], [250, 120], [350, 120], [430, 210], [300, 500]],
    deco: '<path d="M170 210 H430 M250 120 L300 210 L350 120 M300 210 L300 500 M170 210 L300 500 M430 210 L300 500" fill="none" stroke="#fff" stroke-width="5"/>' },
  { name: 'una corona', color: '#ffd54f', poly: [[130, 460], [110, 200], [210, 310], [300, 150], [390, 310], [490, 200], [470, 460]],
    deco: '<circle cx="200" cy="400" r="22" fill="#e53935"/><circle cx="300" cy="400" r="26" fill="#1e88e5"/><circle cx="400" cy="400" r="22" fill="#43a047"/>' },
  { name: 'un gato', color: '#ffb74d', poly: [[170, 520], [150, 300], [165, 130], [255, 235], [345, 235], [435, 130], [450, 300], [430, 520]],
    deco: '<circle cx="240" cy="340" r="16" fill="#2b2340"/><circle cx="360" cy="340" r="16" fill="#2b2340"/><path d="M285 395 H315 L300 412 Z" fill="#f06292"/><path d="M180 400 L260 410 M180 440 L260 425 M420 400 L340 410 M420 440 L340 425" stroke="#2b2340" stroke-width="5" stroke-linecap="round"/>' },
  { name: 'un barco', color: '#4fc3f7', poly: [[80, 400], [295, 400], [295, 100], [470, 370], [310, 370], [310, 400], [520, 400], [440, 500], [160, 500]],
    deco: '<path d="M60 540 q30 -20 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="#1e88e5" stroke-width="7"/><circle cx="230" cy="450" r="16" fill="#fff"/><circle cx="300" cy="450" r="16" fill="#fff"/><circle cx="370" cy="450" r="16" fill="#fff"/>' },
  { name: 'un cohete', color: '#ef5350', poly: [[300, 70], [370, 180], [370, 400], [440, 490], [370, 470], [350, 520], [250, 520], [230, 470], [160, 490], [230, 400], [230, 180]],
    deco: '<circle cx="300" cy="260" r="40" fill="#bbdefb" stroke="#2b2340" stroke-width="6"/><path d="M265 525 Q300 600 335 525 Z" fill="#ffb300"/>' },
  { name: 'un árbol', color: '#66bb6a', poly: [[300, 80], [400, 220], [350, 220], [440, 350], [370, 350], [470, 480], [330, 480], [330, 550], [270, 550], [270, 480], [130, 480], [230, 350], [160, 350], [250, 220], [200, 220]],
    deco: '<polygon points="300,40 312,72 346,72 318,92 328,124 300,104 272,124 282,92 254,72 288,72" fill="#fdd835"/><circle cx="280" cy="270" r="13" fill="#e53935"/><circle cx="340" cy="380" r="13" fill="#1e88e5"/><circle cx="240" cy="420" r="13" fill="#fdd835"/><circle cx="380" cy="440" r="13" fill="#e53935"/><rect x="270" y="480" width="60" height="70" fill="#8d6e63"/>' },
  { name: 'un corazón', color: '#f06292', path: 'M300 520 C100 380 80 220 190 170 C250 145 290 180 300 220 C310 180 350 145 410 170 C520 220 500 380 300 520 Z', deco: FACE(300, 290, 0.9) },
  { name: 'un pez', color: '#ffa726', path: 'M110 300 C180 170 370 170 430 290 L520 200 L500 300 L520 400 L430 310 C370 430 180 430 110 300 Z',
    deco: '<circle cx="190" cy="285" r="16" fill="#2b2340"/><path d="M300 230 Q330 300 300 370" fill="none" stroke="#2b2340" stroke-width="6"/>' },
  { name: 'la luna', color: '#fff176', path: 'M380 100 A210 210 0 1 0 480 470 A165 165 0 1 1 380 100 Z',
    deco: '<path d="M200 300 Q225 320 250 300" fill="none" stroke="#2b2340" stroke-width="7" stroke-linecap="round"/><path d="M215 360 Q240 375 265 360" fill="none" stroke="#2b2340" stroke-width="6" stroke-linecap="round"/>' },
  { name: 'un globo', color: '#e57373', path: 'M300 80 C420 80 470 180 470 265 C470 375 370 445 318 465 L335 515 L265 515 L282 465 C230 445 130 375 130 265 C130 180 180 80 300 80 Z',
    deco: '<ellipse cx="230" cy="200" rx="25" ry="45" fill="#fff" opacity="0.6" transform="rotate(25 230 200)"/><path d="M300 515 Q320 550 290 590" fill="none" stroke="#2b2340" stroke-width="4"/>' },
  { name: 'una manzana', color: '#e53935', path: 'M300 190 C340 150 460 140 470 280 C480 420 380 520 300 480 C220 520 120 420 130 280 C140 140 260 150 300 190 Z',
    deco: '<path d="M300 190 Q295 140 315 110" fill="none" stroke="#6d4c41" stroke-width="9" stroke-linecap="round"/><path d="M312 130 Q360 90 400 120 Q360 150 312 130 Z" fill="#66bb6a"/><ellipse cx="210" cy="280" rx="20" ry="40" fill="#fff" opacity="0.5"/>' },
  { name: 'una flor', color: '#ba68c8', path: flowerPath(), deco: '<circle cx="300" cy="290" r="70" fill="#fdd835" stroke="#2b2340" stroke-width="6"/>' + FACE(300, 280, 0.7) },
  { name: 'una mariposa', color: '#4fc3f7', path: 'M300 200 C250 80 90 90 110 220 C120 290 220 300 290 300 C210 320 140 380 180 460 C220 520 290 430 300 360 C310 430 380 520 420 460 C460 380 390 320 310 300 C380 300 480 290 490 220 C510 90 350 80 300 200 Z',
    deco: '<ellipse cx="300" cy="300" rx="16" ry="90" fill="#6d4c41"/><path d="M295 215 Q270 150 240 140 M305 215 Q330 150 360 140" fill="none" stroke="#2b2340" stroke-width="5"/><circle cx="190" cy="200" r="28" fill="#fdd835"/><circle cx="410" cy="200" r="28" fill="#fdd835"/><circle cx="220" cy="410" r="20" fill="#f06292"/><circle cx="380" cy="410" r="20" fill="#f06292"/>' },
  { name: 'un helado', color: '#f8bbd0', path: 'M200 280 C180 180 260 110 300 110 C340 110 420 180 400 280 L300 540 Z',
    deco: '<path d="M200 280 L400 280 L300 540 Z" fill="#ffcc80"/><path d="M230 330 L350 330 M250 380 L340 380 M240 300 L330 450 M360 300 L280 470" fill="none" stroke="#c98b4a" stroke-width="5"/><circle cx="260" cy="200" r="8" fill="#e53935"/><circle cx="330" cy="170" r="8" fill="#1e88e5"/><circle cx="350" cy="230" r="8" fill="#43a047"/><circle cx="290" cy="245" r="8" fill="#fdd835"/>' },
  { name: 'el sol', color: '#ffca28', poly: starPts(300, 300, 250, 170, 12), deco: FACE(300, 285, 1.1) },
];

const st = { level: null, shape: null, pts: [], next: 0, mistakes: 0, svg: null, lastShape: -1 };

export function initDots() {
  $('#go-dots').onclick = openPicker;
}

function openPicker() {
  showPicker({
    title: '✏️ Unir los puntos',
    sections: [{
      title: '¿Cuántos años tienes?',
      kind: 'levels',
      items: LEVELS.map((l, i) => ({
        label: l.label || `${l.age} años`,
        sub: l.step ? `hasta el ${l.n * l.step}` : l.reverse ? `del ${l.n} al 1` : `${l.n} puntos`,
        stars: getStars('puntos', l.age),
        hue: levelHue(i, LEVELS.length),
        onClick: () => start(l),
      })),
    }],
  });
}

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function polyPoints(poly, N) {
  const v = poly.length;
  if (N <= v) return poly.map((p) => [...p]);
  const lens = poly.map((p, i) => dist(p, poly[(i + 1) % v]));
  const total = lens.reduce((a, b) => a + b, 0);
  const extra = N - v;
  const raw = lens.map((l) => (extra * l) / total);
  const alloc = raw.map(Math.floor);
  let left = extra - alloc.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { alloc[i]++; left--; } });
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % v];
    out.push([...p]);
    for (let k = 1; k <= alloc[i]; k++) {
      const t = k / (alloc[i] + 1);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

function pathPoints(d, N) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  svg.append(p);
  document.body.append(svg);
  const L = p.getTotalLength();
  const out = [];
  for (let i = 0; i < N; i++) {
    const q = p.getPointAtLength((L * i) / N);
    out.push([q.x, q.y]);
  }
  svg.remove();
  return out;
}

function minGap(pts) {
  let m = Infinity;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) m = Math.min(m, dist(pts[i], pts[j]));
  }
  return m;
}

// Elige una figura que quepa con esos puntos sin que los números se amontonen.
function pickShape(N) {
  const ok = SHAPES.map((s, i) => [s, i]).filter(([s, i]) => (s.poly ? s.poly.length <= N : N >= 15) && i !== st.lastShape);
  const need = N <= 10 ? 70 : N <= 20 ? 40 : N <= 30 ? 34 : N <= 50 ? 28 : 22;
  const order = ok.sort(() => Math.random() - 0.5);
  let best = null;
  for (const [s, i] of order) {
    const pts = s.poly ? polyPoints(s.poly, N) : pathPoints(s.path, N);
    const gap = minGap(pts);
    if (!best || gap > best.gap) best = { s, i, pts, gap };
    if (gap >= need) break;
  }
  st.lastShape = best.i;
  return best;
}

function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function start(level) {
  st.level = level;
  const N = level.n;
  const picked = pickShape(N);
  const shape = picked.s;
  st.shape = shape;
  st.pts = picked.pts;
  st.next = 0;
  st.mistakes = 0;
  const body = openPlay({ hud: [level.label || `${level.age} años`, `✏️ 0 / ${st.pts.length}`], onBack: openPicker });
  body.classList.add('dots');

  const n = st.pts.length;
  const r = n <= 8 ? 22 : n <= 10 ? 18 : n <= 20 ? 14 : n <= 30 ? 11 : n <= 50 ? 9 : n <= 60 ? 8 : 7;
  const fs = (n <= 8 ? 38 : n <= 10 ? 32 : n <= 20 ? 26 : n <= 30 ? 22 : n <= 50 ? 18 : n <= 60 ? 16 : 14) * (level.step === 10 ? 0.85 : 1);
  st.r = r;
  const svg = svgEl('svg', { viewBox: '-20 -20 640 640', class: 'dots-svg' });
  const shapeD = shape.path || `M${shape.poly.map((p) => p.join(' ')).join(' L')} Z`;
  st.fill = svgEl('path', { d: shapeD, fill: shape.color, class: 'dots-fill' });
  st.deco = svgEl('g', { class: 'dots-deco' });
  st.deco.innerHTML = shape.deco || '';
  st.line = svgEl('polyline', { points: '', fill: 'none', stroke: '#2b2340', 'stroke-width': n > 30 ? 4 : 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const dotsG = svgEl('g');
  const cx = st.pts.reduce((a, p) => a + p[0], 0) / n;
  const cy = st.pts.reduce((a, p) => a + p[1], 0) / n;
  st.dotEls = st.pts.map((p, i) => {
    const gEl = svgEl('g', { class: 'dot' });
    const c = svgEl('circle', { cx: p[0], cy: p[1], r });
    let dx = p[0] - cx;
    let dy = p[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const off = r * 1.5 + fs * 0.7;
    const t = svgEl('text', { x: p[0] + dx * off, y: p[1] + dy * off, 'font-size': fs });
    t.textContent = level.reverse ? n - i : (i + 1) * (level.step || 1);
    gEl.append(c, t);
    dotsG.append(gEl);
    return gEl;
  });
  st.title = svgEl('text', { x: 300, y: 590, class: 'dots-title' });
  svg.append(st.fill, st.deco, st.line, dotsG, st.title);
  body.append(svg);
  st.svg = svg;
  highlight();

  let pressing = false;
  svg.addEventListener('pointerdown', (e) => { e.preventDefault(); pressing = true; handle(e, true); });
  svg.addEventListener('pointermove', (e) => { if (pressing) handle(e, false); });
  const up = () => { pressing = false; };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('pointerleave', up);
}

function toSvg(e) {
  const pt = st.svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(st.svg.getScreenCTM().inverse());
  return [p.x, p.y];
}

function handle(e, isTap) {
  if (st.next >= st.pts.length) return;
  const p = toSvg(e);
  const scale = st.svg.getBoundingClientRect().width / 640;
  const hit = Math.max(st.r * 2, 24 / scale);
  if (dist(p, st.pts[st.next]) < hit) {
    connect();
    return;
  }
  if (isTap) {
    const wrong = st.pts.findIndex((q, i) => i > st.next && dist(p, q) < hit * 0.8);
    if (wrong >= 0) {
      st.mistakes++;
      sfx.wrong();
      const n = st.dotEls[st.next];
      n.classList.remove('nudge');
      void n.getBoundingClientRect();
      n.classList.add('nudge');
    }
  }
}

function connect() {
  const i = st.next;
  st.dotEls[i].classList.add('done');
  st.next++;
  sfx.note(i);
  st.line.setAttribute('points', st.pts.slice(0, st.next).map((p) => p.join(',')).join(' '));
  setHud(1, `✏️ ${st.next} / ${st.pts.length}`);
  highlight();
  if (st.next === st.pts.length) finish();
}

function highlight() {
  st.dotEls.forEach((d, i) => d.classList.toggle('next', i === st.next));
}

function finish() {
  st.line.setAttribute('points', [...st.pts, st.pts[0]].map((p) => p.join(',')).join(' '));
  st.svg.classList.add('complete');
  const name = st.shape.name;
  st.title.textContent = `¡Es ${name}!`;
  say(`¡Es ${name}!`);
  const lv = st.level;
  const stars = st.mistakes <= 1 ? 3 : st.mistakes <= 4 ? 2 : 1;
  setStars('puntos', lv.age, stars);
  const i = LEVELS.indexOf(lv);
  setTimeout(() => {
    if (!st.svg.isConnected) return;
    showWin({
      title: `¡Es ${name}!`,
      stars,
      text: `${st.pts.length} puntos unidos`,
      nextLabel: i < LEVELS.length - 1 ? '⬆️ Más puntos' : '🔁 Otro dibujo',
      onAgain: () => start(lv),
      onNext: () => start(LEVELS[Math.min(i + 1, LEVELS.length - 1)]),
      onMenu: openPicker,
    });
  }, 1800);
}

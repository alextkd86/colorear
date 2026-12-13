// Puzzle: arrastrar piezas a su sitio. De 4 piezas (2 años) a 36 (10 años).
import { $, el, sfx, profile, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';
import { pictureList } from './autocolor.js';
import { canvasToBlob } from './lineart.js';

const LEVELS = [
  { age: 2, c: 2, r: 2, ghost: 0.45, tol: 0.55 },
  { age: 3, c: 3, r: 2, ghost: 0.4, tol: 0.5 },
  { age: 4, c: 3, r: 3, ghost: 0.35, tol: 0.45 },
  { age: 5, c: 4, r: 3, ghost: 0.25, tol: 0.38 },
  { age: 6, c: 4, r: 4, ghost: 0.2, tol: 0.35 },
  { age: 7, c: 5, r: 4, ghost: 0.12, tol: 0.32 },
  { age: 8, c: 5, r: 5, ghost: 0.08, tol: 0.3 },
  { age: 9, c: 6, r: 5, ghost: 0, tol: 0.28 },
  { age: 10, c: 6, r: 6, ghost: 0, tol: 0.26 },
  { age: 11, c: 6, r: 6, ghost: 0, tol: 0.26, rotate: true, label: '⭐ Experto' },
  { age: 12, c: 7, r: 7, ghost: 0, tol: 0.24, label: '⭐⭐ Experto' },
  { age: 13, c: 8, r: 8, ghost: 0, tol: 0.22, rotate: true, label: '👑 Maestro' },
];

const st = { pics: [], pic: 0, level: null, url: null, pieces: [], placed: 0, t0: 0, z: 10, ro: null, geo: null, body: null };

export function initPuzzle() {
  $('#go-puzzle').onclick = openPicker;
}

async function openPicker() {
  cleanup();
  st.pics = await pictureList(profile());
  if (st.pic >= st.pics.length) st.pic = 0;
  const picItems = st.pics.map((p, i) => ({ active: i === st.pic, onClick: () => { st.pic = i; } }));
  showPicker({
    title: '🧩 Puzzle',
    sections: [
      { title: 'Elige un dibujo', kind: 'pics', items: picItems },
      {
        title: '¿Cuántos años tienes?',
        kind: 'levels',
        items: LEVELS.map((l, i) => ({
          label: l.label || `${l.age} años`,
          sub: `${l.c * l.r} piezas${l.rotate ? ' giradas' : ''}`,
          stars: getStars('puzzle', l.age),
          hue: levelHue(i, LEVELS.length),
          onClick: () => start(l),
        })),
      },
    ],
  });
  // Las miniaturas se van cargando poco a poco.
  for (let i = 0; i < st.pics.length; i++) {
    if (!$('#screen-pick').classList.contains('active')) break;
    try { picItems[i].img.src = await st.pics[i].thumb(); } catch (_) { /* seguimos */ }
  }
}

function cleanup() {
  if (st.ro) st.ro.disconnect();
  st.ro = null;
}

async function start(level) {
  cleanup();
  st.level = level;
  const canvas = await st.pics[st.pic].full();
  if (st.url) URL.revokeObjectURL(st.url);
  st.url = URL.createObjectURL(await canvasToBlob(canvas, 'image/jpeg', 0.9));
  const n = level.c * level.r;
  const body = openPlay({ hud: [level.label || `${level.age} años`, `🧩 0 / ${n}`], onBack: openPicker });
  if (level.rotate) setTimeout(() => { if (st.body?.isConnected) { const tip = el('div', { className: 'pz-tip', textContent: 'Toca una pieza para girarla 🔄' }); st.body.append(tip); setTimeout(() => tip.remove(), 3500); } }, 300);
  body.classList.add('pz');
  st.body = body;
  st.ghost = el('div', { className: 'pz-ghost' });
  st.board = el('div', { className: 'pz-board' }, st.ghost);
  body.append(st.board);
  st.pieces = [];
  for (let row = 0; row < level.r; row++) {
    for (let col = 0; col < level.c; col++) {
      const p = { col, row, placed: false, x: 0, y: 0, drag: null, rot: level.rotate ? Math.floor(Math.random() * 4) : 0, el: el('div', { className: 'pz-piece' }) };
      p.el.style.backgroundImage = `url(${st.url})`;
      bindPiece(p);
      st.pieces.push(p);
      body.append(p.el);
    }
  }
  st.placed = 0;
  st.z = 10;
  st.geo = null;
  st.t0 = performance.now();
  layout();
  st.ro = new ResizeObserver(() => layout());
  st.ro.observe(body);
}

function layout() {
  const body = st.body;
  if (!st.board?.isConnected) { cleanup(); return; }
  const R = body.getBoundingClientRect();
  if (!R.width || !R.height) return;
  const { c, r, ghost } = st.level;
  const pad = 10;
  let bs, bx, by, tray;
  if (R.width > R.height * 1.1) {
    bs = Math.min(R.height - 2 * pad, R.width * 0.52);
    bx = pad;
    by = (R.height - bs) / 2;
    tray = { x: bx + bs + pad, y: pad, w: R.width - bs - 3 * pad, h: R.height - 2 * pad };
  } else {
    bs = Math.min(R.width - 2 * pad, R.height * 0.52);
    bx = (R.width - bs) / 2;
    by = pad;
    tray = { x: pad, y: by + bs + pad, w: R.width - 2 * pad, h: R.height - bs - 3 * pad };
  }
  const pw = bs / c;
  const ph = bs / r;
  const old = st.geo;
  st.geo = { bs, bx, by, pw, ph, tray };
  Object.assign(st.board.style, {
    left: `${bx}px`, top: `${by}px`, width: `${bs}px`, height: `${bs}px`,
    backgroundSize: `${pw}px ${ph}px`,
  });
  Object.assign(st.ghost.style, { backgroundImage: `url(${st.url})`, opacity: ghost });
  for (const p of st.pieces) {
    Object.assign(p.el.style, {
      width: `${pw}px`, height: `${ph}px`,
      backgroundSize: `${bs}px ${bs}px`,
      backgroundPosition: `${-p.col * pw}px ${-p.row * ph}px`,
    });
    if (p.placed) {
      p.x = bx + p.col * pw;
      p.y = by + p.row * ph;
    } else if (!old || old.bs !== bs) {
      p.x = tray.x + Math.random() * Math.max(0, tray.w - pw);
      p.y = tray.y + Math.random() * Math.max(0, tray.h - ph);
    }
    move(p);
  }
}

function move(p) {
  p.el.style.left = `${p.x}px`;
  p.el.style.top = `${p.y}px`;
  p.el.style.transform = `rotate(${p.rot * 90}deg) scale(${p.drag !== null && p.drag !== undefined ? 1.08 : 1})`;
}

function bindPiece(p) {
  const e0 = p.el;
  e0.addEventListener('pointerdown', (e) => {
    if (p.placed || p.drag !== null) return;
    e.preventDefault();
    try { e0.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    p.drag = e.pointerId;
    p.dx = e.clientX - p.x;
    p.dy = e.clientY - p.y;
    p.downX = e.clientX;
    p.downY = e.clientY;
    p.downT = performance.now();
    move(p);
    st.z++;
    e0.style.zIndex = st.z;
    e0.classList.add('dragging');
    sfx.click();
  });
  e0.addEventListener('pointermove', (e) => {
    if (p.drag !== e.pointerId) return;
    e.preventDefault();
    const R = st.body.getBoundingClientRect();
    p.x = Math.max(-p.el.offsetWidth / 2, Math.min(R.width - p.el.offsetWidth / 2, e.clientX - p.dx));
    p.y = Math.max(-p.el.offsetHeight / 2, Math.min(R.height - p.el.offsetHeight / 2, e.clientY - p.dy));
    move(p);
  });
  const up = (e) => {
    if (p.drag !== e.pointerId) return;
    p.drag = null;
    e0.classList.remove('dragging');
    // Toque corto sin arrastrar: girar la pieza.
    if (st.level.rotate && Math.hypot(e.clientX - p.downX, e.clientY - p.downY) < 8 && performance.now() - p.downT < 350) {
      p.rot = (p.rot + 1) % 4;
      move(p);
      sfx.click();
      return;
    }
    move(p);
    const { bx, by, pw, ph } = st.geo;
    const tx = bx + p.col * pw;
    const ty = by + p.row * ph;
    if (p.rot === 0 && Math.hypot(p.x - tx, p.y - ty) < st.level.tol * Math.min(pw, ph)) {
      p.placed = true;
      p.x = tx;
      p.y = ty;
      e0.classList.add('placed');
      e0.style.zIndex = 1;
      move(p);
      sfx.snap();
      st.placed++;
      setHud(1, `🧩 ${st.placed} / ${st.pieces.length}`);
      if (st.placed === st.pieces.length) finish();
    }
  };
  e0.addEventListener('pointerup', up);
  e0.addEventListener('pointercancel', up);
}

function finish() {
  const n = st.pieces.length;
  const secs = (performance.now() - st.t0) / 1000;
  const lv = st.level;
  const stars = lv.age <= 3 ? 3 : secs <= n * 6 ? 3 : secs <= n * 12 ? 2 : 1;
  setStars('puzzle', lv.age, stars);
  st.board.classList.add('done');
  const mins = Math.floor(secs / 60);
  const sec = Math.max(1, Math.round(secs));
  const time = mins ? `${mins} min ${Math.round(secs % 60)} s` : `${sec} ${sec === 1 ? 'segundo' : 'segundos'}`;
  const i = LEVELS.indexOf(lv);
  setTimeout(() => showWin({
    stars,
    text: `${n} piezas en ${time}`,
    nextLabel: i < LEVELS.length - 1 ? '⬆️ Más piezas' : '🖼️ Otro dibujo',
    onAgain: () => start(lv),
    onNext: () => {
      if (i < LEVELS.length - 1) start(LEVELS[i + 1]);
      else { st.pic = (st.pic + 1) % st.pics.length; start(lv); }
    },
    onMenu: openPicker,
  }), 600);
}

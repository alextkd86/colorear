// Sombras: arrastrar cada dibujo a su sombra. De 2 (2 años) a 6 (6 años), 3 rondas por partida.
import { $, el, sfx, say, shuffle, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';

const ITEMS = [
  ['🐶', 'perro'], ['🐱', 'gato'], ['🐮', 'vaca'], ['🐷', 'cerdito'], ['🐸', 'rana'], ['🦁', 'león'], ['🐘', 'elefante'],
  ['🦒', 'jirafa'], ['🐢', 'tortuga'], ['🐟', 'pez'], ['🦋', 'mariposa'], ['🐔', 'gallina'], ['🐰', 'conejo'], ['🦆', 'pato'],
  ['🚗', 'coche'], ['✈️', 'avión'], ['🚀', 'cohete'], ['⚽', 'pelota'], ['🎈', 'globo'], ['🍎', 'manzana'], ['🍌', 'plátano'],
  ['⭐', 'estrella'], ['🌙', 'luna'], ['🏠', 'casa'], ['☂️', 'paraguas'], ['🎸', 'guitarra'], ['🚲', 'bici'], ['👑', 'corona'],
  ['🦄', 'unicornio'], ['🐉', 'dragón'], ['🍦', 'helado'], ['🌳', 'árbol'], ['🔑', 'llave'], ['👟', 'zapatilla'],
];
const LEVELS = [
  { age: 2, n: 2 }, { age: 3, n: 3 }, { age: 4, n: 4 }, { age: 5, n: 5 }, { age: 6, n: 6 },
  { age: 7, n: 8 }, { age: 8, n: 10, similar: true, label: '⭐ Parecidas' },
  { age: 9, n: 10, similar: true, rotate: true, label: '⭐⭐ Giradas' }, { age: 10, n: 12, similar: true, rotate: true, label: '👑 Maestro' },
];
const ROUNDS = 3;
const st = { level: null, round: 0, items: [], done: 0, errors: 0, body: null, ro: null };

export function initShadows() {
  $('#go-shadows').onclick = openPicker;
}

function openPicker() {
  showPicker({
    title: '👤 Sombras',
    sections: [{
      title: '¿Cuántos años tienes?',
      kind: 'levels',
      items: LEVELS.map((l, i) => ({
        label: l.label || `${l.age} años`,
        sub: `${l.n} sombras${l.rotate ? ' giradas' : ''}`,
        stars: getStars('sombras', l.age),
        hue: levelHue(i, LEVELS.length),
        onClick: () => start(l),
      })),
    }],
  });
}

function start(level) {
  st.level = level;
  st.round = 0;
  st.errors = 0;
  st.body = openPlay({ hud: [level.label || `${level.age} años`, `Ronda 1 / ${ROUNDS}`], onBack: openPicker });
  st.body.classList.add('sh');
  newRound();
  if (st.ro) st.ro.disconnect();
  st.ro = new ResizeObserver(() => layout());
  st.ro.observe(st.body);
}

function newRound() {
  const n = st.level.n;
  st.done = 0;
  setHud(1, `Ronda ${st.round + 1} / ${ROUNDS}`);
  // En los niveles difíciles todas las cosas son del mismo tipo (todo animales o todo objetos).
  const pool = st.level.similar ? (Math.random() < 0.5 ? ITEMS.slice(0, 14) : ITEMS.slice(14)) : ITEMS;
  const chosen = shuffle([...pool]).slice(0, n);
  st.body.replaceChildren();
  st.items = chosen.map(([emoji, name], i) => {
    const shadow = el('span', { className: 'sh-shadow', textContent: emoji });
    if (st.level.rotate) shadow.style.transform = `rotate(${[90, 180, 270][Math.floor(Math.random() * 3)]}deg)`;
    const slot = el('div', { className: 'sh-slot' }, shadow);
    const item = el('div', { className: 'sh-item', textContent: emoji });
    st.body.append(slot, item);
    const it = { emoji, name, slot, item, placed: false, x: 0, y: 0, hx: 0, hy: 0, si: 0, ii: i };
    bindItem(it);
    return it;
  });
  // Orden distinto arriba (sombras) y abajo (dibujos).
  shuffle([...st.items.keys()]).forEach((k, pos) => { st.items[k].si = pos; });
  shuffle([...st.items.keys()]).forEach((k, pos) => { st.items[k].ii = pos; });
  layout(true);
}

function layout(reset = false) {
  if (!st.body?.isConnected) { st.ro?.disconnect(); return; }
  const R = st.body.getBoundingClientRect();
  const n = st.items.length;
  const cols = n <= 3 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / cols);
  const areaH = R.height / 2;
  const size = Math.floor(Math.min((R.width - 20) / cols - 12, areaH / rows - 16, 170));
  const fs = Math.floor(size * 0.72);
  const pos = (idx, top) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const inRow = Math.min(cols, n - r * cols);
    const totalW = inRow * size + (inRow - 1) * 12;
    const x = (R.width - totalW) / 2 + c * (size + 12);
    const blockH = rows * size + (rows - 1) * 12;
    const y = top + (areaH - blockH) / 2 + r * (size + 12);
    return [x, y];
  };
  for (const it of st.items) {
    const [sx, sy] = pos(it.si, 0);
    Object.assign(it.slot.style, { left: `${sx}px`, top: `${sy}px`, width: `${size}px`, height: `${size}px`, fontSize: `${fs}px` });
    const [hx, hy] = pos(it.ii, areaH);
    it.hx = hx;
    it.hy = hy;
    it.size = size;
    Object.assign(it.item.style, { width: `${size}px`, height: `${size}px`, fontSize: `${fs}px` });
    if (it.placed) { it.x = sx; it.y = sy; } else if (reset || !it.drag) { it.x = hx; it.y = hy; }
    move(it);
  }
}

function move(it) {
  it.item.style.left = `${it.x}px`;
  it.item.style.top = `${it.y}px`;
}

function bindItem(it) {
  const e0 = it.item;
  e0.addEventListener('pointerdown', (e) => {
    if (it.placed) return;
    e.preventDefault();
    try { e0.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    it.drag = e.pointerId;
    it.dx = e.clientX - it.x;
    it.dy = e.clientY - it.y;
    e0.classList.add('dragging');
    e0.classList.remove('back');
    sfx.click();
  });
  e0.addEventListener('pointermove', (e) => {
    if (it.drag !== e.pointerId) return;
    it.x = e.clientX - it.dx;
    it.y = e.clientY - it.dy;
    move(it);
  });
  const up = (e) => {
    if (it.drag !== e.pointerId) return;
    it.drag = null;
    e0.classList.remove('dragging');
    const sx = parseFloat(it.slot.style.left);
    const sy = parseFloat(it.slot.style.top);
    if (Math.hypot(it.x - sx, it.y - sy) < it.size * 0.6) {
      it.placed = true;
      it.x = sx;
      it.y = sy;
      move(it);
      e0.classList.add('placed');
      it.slot.classList.add('filled');
      sfx.good();
      say(it.name);
      st.done++;
      if (st.done === st.items.length) roundDone();
      return;
    }
    // ¿Lo ha soltado sobre otra sombra?
    const wrong = st.items.some((o) => o !== it && !o.placed
      && Math.hypot(it.x - parseFloat(o.slot.style.left), it.y - parseFloat(o.slot.style.top)) < it.size * 0.6);
    if (wrong) { st.errors++; sfx.wrong(); }
    e0.classList.add('back');
    it.x = it.hx;
    it.y = it.hy;
    move(it);
  };
  e0.addEventListener('pointerup', up);
  e0.addEventListener('pointercancel', up);
}

function roundDone() {
  st.round++;
  if (st.round < ROUNDS) {
    setTimeout(() => { if (st.body?.isConnected) newRound(); }, 1100);
    return;
  }
  const lv = st.level;
  const stars = lv.age <= 3 ? 3 : st.errors <= 1 ? 3 : st.errors <= 4 ? 2 : 1;
  setStars('sombras', lv.age, stars);
  const i = LEVELS.indexOf(lv);
  setTimeout(() => showWin({
    stars,
    text: '¡Todas las sombras en su sitio!',
    nextLabel: i < LEVELS.length - 1 ? '⬆️ Más sombras' : '🔁 Otra vez',
    onAgain: () => start(lv),
    onNext: () => start(LEVELS[Math.min(i + 1, LEVELS.length - 1)]),
    onMenu: openPicker,
  }), 900);
}

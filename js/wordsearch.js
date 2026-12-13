// Sopa de letras: arrastrar el dedo de la primera a la última letra. De 6 a 10 años.
import { $, el, sfx, say, profile, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';

const THEMES = [
  { id: 'princesas', name: 'Princesas', emoji: '👑', words: ['HADA', 'REINA', 'CORONA', 'CASTILLO', 'VESTIDO', 'ANILLO', 'BAILE', 'ROSA', 'TIARA', 'PALACIO', 'PRINCESA', 'JOYA', 'ESPEJO', 'CARROZA', 'SIRENA', 'UNICORNIO', 'JARDIN', 'DIADEMA'] },
  { id: 'animales', name: 'Animales', emoji: '🐶', words: ['GATO', 'PERRO', 'LEON', 'OSO', 'PATO', 'VACA', 'CABALLO', 'CONEJO', 'TIGRE', 'MONO', 'JIRAFA', 'RANA', 'ELEFANTE', 'TORTUGA', 'DELFIN', 'BALLENA', 'ARDILLA', 'PINGUINO'] },
  { id: 'luchadores', name: 'Luchadores', emoji: '🥋', words: ['KARATE', 'PUÑO', 'PATADA', 'NINJA', 'DRAGON', 'FUERZA', 'CINTURON', 'ROBOT', 'RAYO', 'CAMPEON', 'GUERRERO', 'SALTO', 'ENERGIA', 'ESCUDO', 'ESPADA', 'ARMADURA', 'TORNEO', 'VICTORIA'] },
  { id: 'frutas', name: 'Frutas', emoji: '🍓', words: ['PERA', 'UVA', 'MANZANA', 'FRESA', 'PIÑA', 'MELON', 'KIWI', 'LIMON', 'CEREZA', 'PLATANO', 'MANGO', 'SANDIA', 'NARANJA', 'MELOCOTON', 'FRAMBUESA', 'COCO', 'HIGO', 'PAPAYA'] },
  { id: 'colores', name: 'Colores', emoji: '🌈', words: ['ROJO', 'AZUL', 'VERDE', 'ROSA', 'NEGRO', 'BLANCO', 'AMARILLO', 'MORADO', 'GRIS', 'NARANJA', 'MARRON', 'LILA', 'CELESTE', 'DORADO', 'PLATEADO', 'TURQUESA', 'VIOLETA', 'BEIGE'] },
];
const R = [1, 0]; const D = [0, 1]; const DR = [1, 1]; const UR = [1, -1];
const ALL = [R, D, DR, UR, [-1, 0], [0, -1], [-1, -1], [-1, 1]];
const LEVELS = [
  { age: 6, size: 6, n: 3, dirs: [R, D] },
  { age: 7, size: 7, n: 4, dirs: [R, D] },
  { age: 8, size: 8, n: 5, dirs: [R, D, DR] },
  { age: 9, size: 10, n: 6, dirs: [R, D, DR, UR] },
  { age: 10, size: 12, n: 8, dirs: ALL },
  { age: 11, size: 13, n: 10, dirs: ALL, label: '⭐ Experto' },
  { age: 12, size: 14, n: 12, dirs: ALL, label: '⭐⭐ Experto' },
  { age: 13, size: 15, n: 14, dirs: ALL, label: '👑 Maestro' },
];
const LETTERS = 'ABCDEFGHIJLMNÑOPRSTUVZ';
const FOUND_COLORS = ['#ffcdd2', '#ffe0b2', '#fff59d', '#c8e6c9', '#b3e5fc', '#d1c4e9', '#f8bbd0', '#b2dfdb'];

const st = { theme: null, level: null, grid: [], words: [], cells: [], sel: null, found: 0, t0: 0 };

export function initWordsearch() {
  $('#go-words').onclick = openPicker;
}

function openPicker() {
  const fav = profile()?.fav;
  if (!st.theme) st.theme = THEMES.find((t) => t.id === (fav === 'princesas' ? 'princesas' : 'luchadores'));
  showPicker({
    title: '🔠 Sopa de letras',
    sections: [
      {
        title: 'Elige el tema',
        kind: 'tiles',
        items: THEMES.map((t) => ({ emoji: t.emoji, label: t.name, color: '#fff', active: t === st.theme, onClick: () => { st.theme = t; } })),
      },
      {
        title: '¿Cuántos años tienes?',
        kind: 'levels',
        items: LEVELS.map((l, i) => ({
          label: l.label || `${l.age} años`,
          sub: `${l.n} palabras`,
          stars: getStars('sopa', l.age),
          hue: levelHue(i, LEVELS.length),
          onClick: () => start(l),
        })),
      },
    ],
  });
}

function build(level) {
  const N = level.size;
  for (let attempt = 0; attempt < 30; attempt++) {
    const grid = Array.from({ length: N * N }, () => '');
    const pool = [...st.theme.words].filter((w) => w.length <= N).sort(() => Math.random() - 0.5);
    const placed = [];
    for (const word of pool) {
      if (placed.length === level.n) break;
      let ok = false;
      for (let t = 0; t < 150 && !ok; t++) {
        const [dx, dy] = level.dirs[Math.floor(Math.random() * level.dirs.length)];
        const x0 = Math.floor(Math.random() * N);
        const y0 = Math.floor(Math.random() * N);
        const x1 = x0 + dx * (word.length - 1);
        const y1 = y0 + dy * (word.length - 1);
        if (x1 < 0 || y1 < 0 || x1 >= N || y1 >= N) continue;
        let fits = true;
        for (let k = 0; k < word.length; k++) {
          const ch = grid[(y0 + dy * k) * N + x0 + dx * k];
          if (ch && ch !== word[k]) { fits = false; break; }
        }
        if (!fits) continue;
        const cells = [];
        for (let k = 0; k < word.length; k++) {
          const i = (y0 + dy * k) * N + x0 + dx * k;
          grid[i] = word[k];
          cells.push(i);
        }
        placed.push({ word, cells, found: false });
        ok = true;
      }
    }
    if (placed.length === level.n) {
      for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = LETTERS[Math.floor(Math.random() * LETTERS.length)];
      return { grid, words: placed };
    }
  }
  return null;
}

function start(level) {
  st.level = level;
  const res = build(level);
  st.grid = res.grid;
  st.words = res.words;
  st.found = 0;
  st.t0 = performance.now();
  const body = openPlay({ hud: [level.label || `${level.age} años`, `🔠 0 / ${st.words.length}`], onBack: openPicker });
  body.classList.add('ws');
  const N = level.size;
  const gridEl = el('div', { className: 'ws-grid' });
  gridEl.style.setProperty('--n', N);
  st.cells = st.grid.map((ch, i) => {
    const c = el('div', { className: 'ws-cell', textContent: ch });
    c.dataset.i = i;
    gridEl.append(c);
    return c;
  });
  st.list = el('div', { className: 'ws-list' }, ...st.words.map((w) => {
    w.chip = el('span', { className: 'ws-word', textContent: w.word });
    return w.chip;
  }));
  body.append(el('div', { className: 'ws-wrap' }, gridEl), st.list);
  st.gridEl = gridEl;
  bind(gridEl);
}

function cellFromPoint(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY);
  return t && t.classList.contains('ws-cell') ? Number(t.dataset.i) : -1;
}

function lineCells(a, b) {
  const N = st.level.size;
  const ax = a % N; const ay = Math.floor(a / N);
  const bx = b % N; const by = Math.floor(b / N);
  const dx = Math.sign(bx - ax);
  const dy = Math.sign(by - ay);
  const len = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  if (!(ax === bx || ay === by || Math.abs(bx - ax) === Math.abs(by - ay))) return null;
  return Array.from({ length: len + 1 }, (_, k) => (ay + dy * k) * N + ax + dx * k);
}

function bind(gridEl) {
  let start = -1;
  let active = null;
  const paint = (cells) => {
    st.cells.forEach((c) => c.classList.remove('sel'));
    (cells || []).forEach((i) => st.cells[i].classList.add('sel'));
  };
  gridEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const i = cellFromPoint(e);
    if (i < 0) return;
    active = e.pointerId;
    try { gridEl.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    start = i;
    st.sel = [i];
    paint(st.sel);
  });
  gridEl.addEventListener('pointermove', (e) => {
    if (active !== e.pointerId) return;
    const i = cellFromPoint(e);
    if (i < 0) return;
    const cells = lineCells(start, i);
    if (cells) { st.sel = cells; paint(cells); }
  });
  const up = (e) => {
    if (active !== e.pointerId) return;
    active = null;
    const sel = st.sel || [];
    paint(null);
    const text = sel.map((i) => st.grid[i]).join('');
    const rev = [...text].reverse().join('');
    const w = st.words.find((x) => !x.found && (x.word === text || x.word === rev)
      && x.cells.length === sel.length);
    if (w) {
      w.found = true;
      st.found++;
      const color = FOUND_COLORS[(st.found - 1) % FOUND_COLORS.length];
      w.cells.forEach((i) => { st.cells[i].style.background = color; st.cells[i].classList.add('found'); });
      w.chip.classList.add('found');
      w.chip.style.background = color;
      sfx.good();
      say(w.word.toLowerCase());
      setHud(1, `🔠 ${st.found} / ${st.words.length}`);
      if (st.found === st.words.length) finish();
    } else if (sel.length > 1) {
      sfx.wrong();
    }
    st.sel = null;
  };
  gridEl.addEventListener('pointerup', up);
  gridEl.addEventListener('pointercancel', up);
}

function finish() {
  const secs = (performance.now() - st.t0) / 1000;
  const n = st.words.length;
  const stars = secs <= n * 30 ? 3 : secs <= n * 60 ? 2 : 1;
  setStars('sopa', st.level.age, stars);
  const lv = st.level;
  const i = LEVELS.indexOf(lv);
  setTimeout(() => showWin({
    stars,
    text: `¡Has encontrado las ${n} palabras!`,
    nextLabel: i < LEVELS.length - 1 ? '⬆️ Más difícil' : '🔁 Otra sopa',
    onAgain: () => start(lv),
    onNext: () => start(LEVELS[Math.min(i + 1, LEVELS.length - 1)]),
    onMenu: openPicker,
  }), 700);
}

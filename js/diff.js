// Encuentra las diferencias: de 2 (3 años) a 7 (10 años). Las imágenes se generan solas
// a partir de los dibujos (cambian colores y aparecen, desaparecen o cambian pegatinas).
import { $, el, sfx, profile, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';
import { BUILTIN } from './drawings.js';
import { coloredBuiltin, paint, findSpot, PALETTE, SIZE } from './autocolor.js';

const NS = 'http://www.w3.org/2000/svg';
const LEVELS = [
  { age: 3, n: 2, sticker: 95, minA: 5000, base: 2 },
  { age: 4, n: 3, sticker: 82, minA: 4000, base: 3 },
  { age: 5, n: 3, sticker: 72, minA: 3000, base: 3 },
  { age: 6, n: 4, sticker: 62, minA: 2200, base: 4 },
  { age: 7, n: 5, sticker: 54, minA: 1600, base: 4 },
  { age: 8, n: 5, sticker: 48, minA: 1100, base: 5 },
  { age: 9, n: 6, sticker: 42, minA: 800, base: 5 },
  { age: 10, n: 7, sticker: 38, minA: 600, base: 6 },
  { age: 11, n: 8, sticker: 34, minA: 500, base: 7, label: '⭐ Experto' },
  { age: 12, n: 9, sticker: 31, minA: 400, base: 8, label: '⭐⭐ Experto' },
  { age: 13, n: 10, sticker: 28, minA: 300, base: 9, label: '👑 Maestro' },
];
const STICKERS = ['⭐', '🐞', '🌸', '🍄', '🦋', '🍎', '⚽', '🎈', '🐱', '🐶', '🌈', '💎', '🍓', '🐥', '🎀', '🚗', '🐟', '🌙', '🍩', '🐸'];

const st = { level: null, diffs: [], found: 0, misses: 0, hints: 0, panels: [], last: null, ro: null };

export function initDiff() {
  $('#go-diff').onclick = openPicker;
}

function openPicker() {
  if (st.ro) st.ro.disconnect();
  showPicker({
    title: '🔍 Diferencias',
    sections: [{
      title: '¿Cuántos años tienes?',
      kind: 'levels',
      items: LEVELS.map((l, i) => ({
        label: l.label || `${l.age} años`,
        sub: `${l.n} diferencias`,
        stars: getStars('diferencias', l.age),
        hue: levelHue(i, LEVELS.length),
        onClick: () => start(l),
      })),
    }],
  });
}

function rgbOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function contrastColor(hex) {
  const a = rgbOf(hex);
  let best = PALETTE[0];
  let bestD = -1;
  for (const c of PALETTE) {
    const b = rgbOf(c);
    const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    if (d > bestD && Math.random() < 0.7) { bestD = d; best = c; }
  }
  return best;
}
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function generate(level) {
  const p = profile();
  let pool = BUILTIN.filter((b) => b.cat === p.fav && b.id !== st.last);
  if (Math.random() < 0.4 || !pool.length) pool = BUILTIN.filter((b) => b.id !== st.last);
  const item = pickOne(pool);
  st.last = item.id;
  const { line, info, colors } = await coloredBuiltin(item);
  const colorsB = colors.slice();
  const s = level.sticker;
  const sep = Math.max(level.n > 7 ? 64 : 80, s * 1.3);
  const centers = [];
  const far = (x, y) => centers.every((c) => Math.hypot(c[0] - x, c[1] - y) >= sep);
  const bigRegions = info.regions.filter((r) => r.area > (s * 1.5) ** 2);

  const spot = () => {
    for (let t = 0; t < 40; t++) {
      const r = pickOne(bigRegions);
      if (!r) return null;
      const q = findSpot(info, r.id, s * 0.6, Math.random);
      if (q && far(q.x, q.y)) return q;
    }
    return null;
  };

  // Pegatinas que salen en las dos imágenes.
  const base = [];
  for (let k = 0; k < level.base; k++) {
    const q = spot();
    if (!q) break;
    base.push({ e: pickOne(STICKERS), x: q.x, y: q.y, s });
    centers.push([q.x, q.y]);
  }
  const stickersA = base.map((b) => ({ ...b }));
  const stickersB = base.map((b) => ({ ...b }));

  const cand = info.regions.filter((r) => !r.border && r.area >= level.minA && r.area <= 45000
    && r.maxX - r.minX <= 240 && r.maxY - r.minY <= 240);
  const diffs = [];
  const usedBase = new Set();
  const usedRegion = new Set();
  const types = ['color', 'added', 'missing', 'color', 'changed', 'added', 'color', 'missing'];
  let attempts = 0;
  while (diffs.length < level.n && attempts++ < 160) {
    const type = types[(diffs.length + attempts) % types.length];
    if (type === 'color') {
      const opts = cand.filter((r) => !usedRegion.has(r.id) && far((r.minX + r.maxX) / 2, (r.minY + r.maxY) / 2));
      if (!opts.length) continue;
      const r = pickOne(opts);
      usedRegion.add(r.id);
      colorsB[r.id] = contrastColor(colors[r.id]);
      const x = (r.minX + r.maxX) / 2;
      const y = (r.minY + r.maxY) / 2;
      centers.push([x, y]);
      diffs.push({ x, y, r: Math.max(40, Math.max(r.maxX - r.minX, r.maxY - r.minY) / 2 + 12) });
    } else if (type === 'missing' || type === 'changed') {
      const i = base.findIndex((b, k) => !usedBase.has(k));
      if (i < 0) continue;
      usedBase.add(i);
      if (type === 'missing') stickersB[i].e = null;
      else stickersB[i].e = pickOne(STICKERS.filter((e) => e !== base[i].e));
      diffs.push({ x: base[i].x, y: base[i].y, r: Math.max(40, s * 0.75 + 12) });
    } else {
      const q = spot();
      if (!q) continue;
      centers.push([q.x, q.y]);
      stickersB.push({ e: pickOne(STICKERS), x: q.x, y: q.y, s });
      diffs.push({ x: q.x, y: q.y, r: Math.max(40, s * 0.75 + 12) });
    }
  }
  const draw = (cols, stickers) => {
    const c = paint(info, cols, line);
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const k of stickers) {
      if (!k.e) continue;
      g.font = `${k.s}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif`;
      g.fillText(k.e, k.x, k.y);
    }
    return c;
  };
  // A veces la imagen "cambiada" sale arriba y a veces abajo.
  const imgs = [draw(colors, stickersA), draw(colorsB, stickersB)];
  if (Math.random() < 0.5) imgs.reverse();
  return { imgs, diffs };
}

function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

async function start(level) {
  if (st.ro) st.ro.disconnect();
  st.level = level;
  const { imgs, diffs } = await generate(level);
  st.diffs = diffs.map((d) => ({ ...d, found: false }));
  st.found = 0;
  st.misses = 0;
  st.hints = 0;
  const body = openPlay({
    hud: [level.label || `${level.age} años`, `🔍 0 / ${st.diffs.length}`],
    extra: { label: '💡', onClick: hint },
    onBack: openPicker,
  });
  body.classList.add('diff');
  st.body = body;
  st.panels = imgs.map((c) => {
    c.className = 'diff-img';
    const marks = svgEl('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, class: 'diff-marks' });
    const panel = el('div', { className: 'diff-panel' }, c, marks);
    panel.addEventListener('pointerdown', (e) => tap(e, panel));
    body.append(panel);
    return { panel, marks };
  });
  layout();
  st.ro = new ResizeObserver(layout);
  st.ro.observe(body);
}

function layout() {
  if (!st.body?.isConnected) { st.ro?.disconnect(); return; }
  const R = st.body.getBoundingClientRect();
  const gap = 10;
  const portrait = R.height >= R.width;
  const size = Math.floor(portrait
    ? Math.min(R.width - 2 * gap, (R.height - 3 * gap) / 2)
    : Math.min((R.width - 3 * gap) / 2, R.height - 2 * gap));
  st.body.style.flexDirection = portrait ? 'column' : 'row';
  for (const p of st.panels) {
    p.panel.style.width = `${size}px`;
    p.panel.style.height = `${size}px`;
  }
}

function mark(d, cls) {
  for (const p of st.panels) {
    const c = svgEl('circle', { cx: d.x, cy: d.y, r: d.r, class: cls });
    p.marks.append(c);
    if (cls === 'hint') setTimeout(() => c.remove(), 1600);
  }
}

function tap(e, panel) {
  e.preventDefault();
  if (st.found === st.diffs.length) return;
  const r = panel.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * SIZE;
  const y = ((e.clientY - r.top) / r.height) * SIZE;
  const d = st.diffs.find((q) => Math.hypot(q.x - x, q.y - y) <= q.r);
  if (d && !d.found) {
    d.found = true;
    st.found++;
    mark(d, 'found');
    sfx.good();
    setHud(1, `🔍 ${st.found} / ${st.diffs.length}`);
    if (st.found === st.diffs.length) finish();
    return;
  }
  if (d) return; // ya encontrada
  st.misses++;
  sfx.wrong();
  const p = st.panels.find((q) => q.panel === panel);
  const t = svgEl('text', { x, y, class: 'miss' });
  t.textContent = '✗';
  p.marks.append(t);
  setTimeout(() => t.remove(), 700);
}

function hint() {
  const d = st.diffs.find((q) => !q.found);
  if (!d) return;
  st.hints++;
  sfx.click();
  mark(d, 'hint');
}

function finish() {
  const lv = st.level;
  const penalty = st.misses + st.hints * 2;
  const stars = lv.age <= 4 ? 3 : penalty <= 1 ? 3 : penalty <= 4 ? 2 : 1;
  setStars('diferencias', lv.age, stars);
  const i = LEVELS.indexOf(lv);
  setTimeout(() => {
    if (!st.body?.isConnected) return;
    showWin({
      stars,
      text: `Has encontrado las ${st.diffs.length} diferencias`,
      nextLabel: i < LEVELS.length - 1 ? '⬆️ Más difícil' : '🔁 Otra imagen',
      onAgain: () => start(lv),
      onNext: () => start(LEVELS[Math.min(i + 1, LEVELS.length - 1)]),
      onMenu: openPicker,
    });
  }, 900);
}

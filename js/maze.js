// Laberintos: llevar al personaje hasta la meta arrastrando el dedo. De 3 a 10 años.
import { $, el, sfx, profile, showPicker, openPlay, setHud, showWin, getStars, setStars, levelHue } from './common.js';

const LEVELS = [
  { age: 3, c: 3, r: 4 }, { age: 4, c: 4, r: 5 }, { age: 5, c: 5, r: 6 }, { age: 6, c: 6, r: 8 },
  { age: 7, c: 7, r: 9 }, { age: 8, c: 8, r: 11 }, { age: 9, c: 10, r: 13 }, { age: 10, c: 12, r: 16 },
  { age: 11, c: 12, r: 16, key: true, label: '⭐ Con llave' }, { age: 12, c: 14, r: 19, key: true, label: '⭐⭐ Con llave' },
  { age: 13, c: 17, r: 23, key: true, label: '👑 Maestro' },
];
const st = { level: null, walls: null, path: [], cols: 0, rows: 0, canvas: null, ro: null, steps: 0, best: 0, done: false };

export function initMaze() {
  $('#go-maze').onclick = openPicker;
}

function openPicker() {
  showPicker({
    title: '🌀 Laberintos',
    sections: [{
      title: '¿Cuántos años tienes?',
      kind: 'levels',
      items: LEVELS.map((l, i) => ({
        label: l.label || `${l.age} años`,
        sub: `${l.c} × ${l.r}${l.key ? ' 🔑' : ''}`,
        stars: getStars('laberinto', l.age),
        hue: levelHue(i, LEVELS.length),
        onClick: () => start(l),
      })),
    }],
  });
}

// Laberinto perfecto: muros de cada celda [arriba, derecha, abajo, izquierda].
function generate(cols, rows) {
  const walls = Array.from({ length: cols * rows }, () => [1, 1, 1, 1]);
  const seen = new Uint8Array(cols * rows);
  const stack = [0];
  seen[0] = 1;
  const D = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const x = cur % cols;
    const y = Math.floor(cur / cols);
    const opts = D.filter(([dx, dy]) => {
      const nx = x + dx;
      const ny = y + dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
    });
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dy, w, ow] = opts[Math.floor(Math.random() * opts.length)];
    const nxt = (y + dy) * cols + (x + dx);
    walls[cur][w] = 0;
    walls[nxt][ow] = 0;
    seen[nxt] = 1;
    stack.push(nxt);
  }
  return walls;
}

function distances(cols, rows, walls, from) {
  const dist = new Int32Array(cols * rows).fill(-1);
  dist[from] = 0;
  const q = [from];
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  while (q.length) {
    const c = q.shift();
    const x = c % cols;
    const y = Math.floor(c / cols);
    D.forEach(([dx, dy], w) => {
      if (walls[c][w]) return;
      const n = (y + dy) * cols + (x + dx);
      if (dist[n] < 0) { dist[n] = dist[c] + 1; q.push(n); }
    });
  }
  return dist;
}

function start(level) {
  st.level = level;
  const body = openPlay({ hud: [level.label || `${level.age} años`, '🚶 0'], onBack: openPicker });
  body.classList.add('mz');
  st.canvas = el('canvas', { className: 'mz-canvas' });
  body.append(st.canvas);
  // En horizontal giramos el laberinto para aprovechar la pantalla.
  const R = body.getBoundingClientRect();
  const landscape = R.width > R.height;
  st.cols = landscape ? level.r : level.c;
  st.rows = landscape ? level.c : level.r;
  st.walls = generate(st.cols, st.rows);
  const fromStart = distances(st.cols, st.rows, st.walls, 0);
  st.best = fromStart[st.cols * st.rows - 1];
  st.key = -1;
  st.hasKey = !level.key;
  if (level.key) {
    // La llave va en el sitio más lejos de la salida y de la meta a la vez.
    const fromGoal = distances(st.cols, st.rows, st.walls, st.cols * st.rows - 1);
    let best = -1;
    for (let i = 1; i < st.cols * st.rows - 1; i++) {
      const score = Math.min(fromStart[i], fromGoal[i]);
      if (score > best) { best = score; st.key = i; }
    }
    st.best = fromStart[st.key] + fromGoal[st.key];
  }
  st.path = [0];
  st.steps = 0;
  st.done = false;
  const fav = profile()?.fav;
  st.hero = fav === 'princesas' ? '👸' : '🥷';
  st.goal = fav === 'princesas' ? '🏰' : '🏆';
  bind();
  resize();
  if (st.ro) st.ro.disconnect();
  st.ro = new ResizeObserver(() => { if (st.canvas.isConnected) resize(); else st.ro.disconnect(); });
  st.ro.observe(body);
}

function resize() {
  const R = st.canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pad = 14;
  const cell = Math.floor(Math.min((R.width - 2 * pad) / st.cols, (R.height - 2 * pad) / st.rows));
  st.cell = cell;
  st.ox = Math.floor((R.width - cell * st.cols) / 2);
  st.oy = Math.floor((R.height - cell * st.rows) / 2);
  st.dpr = dpr;
  st.canvas.width = R.width * dpr;
  st.canvas.height = R.height * dpr;
  draw();
}

function center(i) {
  const x = i % st.cols;
  const y = Math.floor(i / st.cols);
  return [st.ox + (x + 0.5) * st.cell, st.oy + (y + 0.5) * st.cell];
}

function draw() {
  const g = st.canvas.getContext('2d');
  const { cell, ox, oy, cols, rows } = st;
  g.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  g.clearRect(0, 0, st.canvas.width, st.canvas.height);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.roundRect ? g.roundRect(ox - 8, oy - 8, cell * cols + 16, cell * rows + 16, 16) : g.rect(ox - 8, oy - 8, cell * cols + 16, cell * rows + 16);
  g.fill();
  // meta
  const [gx, gy] = center(cols * rows - 1);
  g.fillStyle = '#fff3c4';
  g.fillRect(gx - cell / 2, gy - cell / 2, cell, cell);
  // camino recorrido
  g.strokeStyle = 'rgba(255,122,89,0.55)';
  g.lineWidth = Math.max(6, cell * 0.32);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  st.path.forEach((c, i) => {
    const [x, y] = center(c);
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  });
  g.stroke();
  // muros
  g.strokeStyle = '#5e35b1';
  g.lineWidth = Math.max(3, cell * 0.09);
  g.beginPath();
  for (let i = 0; i < cols * rows; i++) {
    const x = ox + (i % cols) * cell;
    const y = oy + Math.floor(i / cols) * cell;
    const [t, r, b, l] = st.walls[i];
    if (t) { g.moveTo(x, y); g.lineTo(x + cell, y); }
    if (r) { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); }
    if (b) { g.moveTo(x, y + cell); g.lineTo(x + cell, y + cell); }
    if (l) { g.moveTo(x, y); g.lineTo(x, y + cell); }
  }
  g.stroke();
  // personajes
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${cell * 0.7}px system-ui, "Apple Color Emoji", sans-serif`;
  g.fillText(st.hasKey ? st.goal : '🔒', gx, gy + cell * 0.04);
  if (st.key >= 0 && !st.hasKey) {
    const [kx, ky] = center(st.key);
    g.fillText('🔑', kx, ky + cell * 0.04);
  }
  const [hx, hy] = center(st.path[st.path.length - 1]);
  g.font = `${cell * 0.78}px system-ui, "Apple Color Emoji", sans-serif`;
  g.fillText(st.hero, hx, hy + cell * 0.04);
}

function cellAt(e) {
  const r = st.canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left - st.ox) / st.cell);
  const y = Math.floor((e.clientY - r.top - st.oy) / st.cell);
  if (x < 0 || y < 0 || x >= st.cols || y >= st.rows) return -1;
  return y * st.cols + x;
}

function canMove(a, b) {
  const ax = a % st.cols;
  const ay = Math.floor(a / st.cols);
  const bx = b % st.cols;
  const by = Math.floor(b / st.cols);
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return false;
  const w = by < ay ? 0 : bx > ax ? 1 : by > ay ? 2 : 3;
  return !st.walls[a][w];
}

function bind() {
  let active = null;
  const c = st.canvas;
  const step = (e) => {
    if (st.done) return;
    const target = cellAt(e);
    const cur = st.path[st.path.length - 1];
    if (target < 0 || target === cur) return;
    if (st.path.length > 1 && target === st.path[st.path.length - 2]) {
      st.path.pop();
    } else if (canMove(cur, target)) {
      st.path.push(target);
      st.steps++;
      sfx.click();
    } else return;
    if (target === st.key && !st.hasKey) { st.hasKey = true; sfx.good(); }
    setHud(1, `🚶 ${st.steps}${st.key >= 0 ? (st.hasKey ? ' · 🔑' : ' · busca la 🔑') : ''}`);
    draw();
    if (target === st.cols * st.rows - 1) {
      if (st.hasKey) finish();
      else if (!st.warned) { st.warned = true; sfx.wrong(); setTimeout(() => { st.warned = false; }, 1500); }
    }
  };
  c.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    active = e.pointerId;
    try { c.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    step(e);
  });
  c.addEventListener('pointermove', (e) => { if (active === e.pointerId) step(e); });
  const up = (e) => { if (active === e.pointerId) active = null; };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
}

function finish() {
  st.done = true;
  const lv = st.level;
  const ratio = st.steps / Math.max(1, st.best);
  const stars = lv.age <= 4 ? 3 : ratio <= 1.4 ? 3 : ratio <= 2.2 ? 2 : 1;
  setStars('laberinto', lv.age, stars);
  const i = LEVELS.indexOf(lv);
  setTimeout(() => showWin({
    stars,
    text: `¡Has llegado a la meta en ${st.steps} pasos!`,
    nextLabel: i < LEVELS.length - 1 ? '⬆️ Más grande' : '🔁 Otro laberinto',
    onAgain: () => start(lv),
    onNext: () => start(LEVELS[Math.min(i + 1, LEVELS.length - 1)]),
    onMenu: openPicker,
  }), 500);
}

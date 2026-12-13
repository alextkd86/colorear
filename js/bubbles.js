// Explota burbujas: 16 fases. Las primeras son libres (nunca se pierde); las de reto piden
// explotar solo un color, números o letras en orden, o el resultado de sumas, restas y tablas.
import { $, el, sfx, say, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';

const COLORS = [
  ['rojo', '#e53935', 'rojas'], ['azul', '#1e88e5', 'azules'], ['verde', '#43a047', 'verdes'], ['amarillo', '#fdd835', 'amarillas'],
  ['naranja', '#fb8c00', 'naranjas'], ['morado', '#8e24aa', 'moradas'], ['rosa', '#f06292', 'rosas'],
];
const LETTERS = 'ABCDEFGHIJKL'.split('');
const PHASES = [
  { name: 'Burbujas', emoji: '🫧', goal: 10, max: 4, speed: 45, size: 1.25, kind: 'bubble', bg: ['#e3f6ff', '#fff6e9'] },
  { name: 'Animales', emoji: '🐶', goal: 12, max: 5, speed: 50, size: 1.2, kind: 'bubble', bg: ['#e8f5e9', '#fffde7'],
    items: ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐷', '🐮', '🦁', '🐵', '🐥', '🐨'] },
  { name: 'Frutas', emoji: '🍓', goal: 12, max: 5, speed: 52, size: 1.15, kind: 'bubble', bg: ['#fff3e0', '#fce4ec'],
    items: ['🍎', '🍌', '🍓', '🍉', '🍇', '🍒', '🍑', '🍍', '🥝', '🍋'] },
  { name: 'Globos', emoji: '🎈', goal: 15, max: 6, speed: 58, size: 1.1, kind: 'balloon', bg: ['#b3e5fc', '#e1f5fe'] },
  { name: 'Bajo el mar', emoji: '🐠', goal: 15, max: 6, speed: 58, size: 1.1, kind: 'bubble', bg: ['#4fc3f7', '#01579b'], tile: '#b3e5fc',
    items: ['🐠', '🐟', '🐡', '🐙', '🦀', '🐳', '🐬', '🦑', '🐢', '🦞'] },
  { name: 'Estrellas', emoji: '⭐', goal: 18, max: 7, speed: 62, size: 1.0, kind: 'star', bg: ['#1a237e', '#4a148c'], tile: '#d1c4e9' },
  { name: 'Números', emoji: '🔢', goal: 15, max: 6, speed: 50, size: 1.15, kind: 'number', bg: ['#f3e5f5', '#e3f2fd'] },
  { name: 'Colores', emoji: '🌈', goal: 16, max: 6, speed: 52, size: 1.15, kind: 'color', bg: ['#fffde7', '#e0f7fa'] },
  // ---- fases de reto ----
  { name: 'Solo un color', emoji: '🎯', goal: 15, max: 7, speed: 55, size: 1.05, kind: 'color', rule: 'target', bg: ['#e8f5e9', '#e3f2fd'], tile: '#fff9c4' },
  { name: 'Números en orden', emoji: '1️⃣', goal: 12, max: 6, speed: 42, size: 1.05, kind: 'text', rule: 'order', seq: Array.from({ length: 12 }, (_, i) => String(i + 1)), bg: ['#f3e5f5', '#fff8e1'], tile: '#fff9c4' },
  { name: 'Letras en orden', emoji: '🔤', goal: 12, max: 6, speed: 42, size: 1.05, kind: 'text', rule: 'order', seq: LETTERS, bg: ['#e0f7fa', '#fce4ec'], tile: '#fff9c4' },
  { name: 'Sumas', emoji: '➕', goal: 10, max: 6, speed: 38, size: 1.1, kind: 'text', rule: 'math', op: '+', bg: ['#fff3e0', '#e8f5e9'], tile: '#fff9c4' },
  { name: 'Restas', emoji: '➖', goal: 10, max: 6, speed: 38, size: 1.1, kind: 'text', rule: 'math', op: '-', bg: ['#e3f2fd', '#fff3e0'], tile: '#fff9c4' },
  { name: 'Tablas', emoji: '✖️', goal: 10, max: 6, speed: 36, size: 1.1, kind: 'text', rule: 'math', op: '×', bg: ['#ede7f6', '#e0f2f1'], tile: '#fff9c4' },
  { name: 'Súper rápido', emoji: '⚡', goal: 30, max: 9, speed: 105, size: 0.85, kind: 'bubble', bg: ['#fff8e1', '#ffe0b2'], tile: '#fff9c4' },
  { name: 'Mini burbujas', emoji: '🔬', goal: 30, max: 10, speed: 70, size: 0.6, kind: 'bubble', bg: ['#e0f2f1', '#e8eaf6'], tile: '#fff9c4' },
];

const g = { raf: 0, phase: 0, popped: 0, bubbles: [], parts: [], floaters: [], last: 0, spawnT: 0, done: false };

export function initBubbles() {
  $('#go-bubbles').onclick = openPicker;
}

function openPicker() {
  stop();
  const tile = (p, i) => ({
    emoji: p.emoji,
    label: `${i + 1}. ${p.name}`,
    stars: getStars('burbujas', i),
    color: p.tile || p.bg[0],
    onClick: () => start(i),
  });
  showPicker({
    title: '🫧 Explota burbujas',
    sections: [
      { title: 'Para jugar', kind: 'tiles', items: PHASES.slice(0, 8).map(tile) },
      { title: 'Retos ⭐', kind: 'tiles', items: PHASES.slice(8).map((p, k) => tile(p, k + 8)) },
    ],
  });
}

function stop() {
  cancelAnimationFrame(g.raf);
  g.raf = 0;
  if (g.ro) g.ro.disconnect();
}

function start(i) {
  stop();
  g.phase = i;
  g.popped = 0;
  g.bubbles = [];
  g.parts = [];
  g.floaters = [];
  g.done = false;
  g.spawnT = 0;
  g.step = 0;
  g.hits = 0;
  const ph = PHASES[i];
  g.target = Math.floor(Math.random() * COLORS.length);
  if (ph.rule === 'math') newProblem();
  const body = openPlay({ hud: [`Fase ${i + 1}`, `${ph.emoji} 0 / ${ph.goal}`], onBack: openPicker });
  g.canvas = el('canvas', { className: 'bb-canvas' });
  body.append(g.canvas);
  g.ctx = g.canvas.getContext('2d');
  resize();
  g.ro = new ResizeObserver(resize);
  g.ro.observe(body);
  g.canvas.addEventListener('pointerdown', onTap);
  for (let k = 0; k < ph.max; k++) {
    spawn();
    const b = g.bubbles[g.bubbles.length - 1];
    b.y = g.H * (0.35 + Math.random() * 0.6);
  }
  sayInstruction();
  g.last = performance.now();
  g.raf = requestAnimationFrame(loop);
}

function sayInstruction() {
  const ph = PHASES[g.phase];
  if (ph.rule === 'target') say(`¡Solo las ${COLORS[g.target][2]}!`);
  if (ph.rule === 'order') say(g.step === 0 ? `¡Busca ${ph.seq === LETTERS ? 'la' : 'el'} ${ph.seq[0]}!` : ph.seq[g.step]);
  if (ph.rule === 'math') say(g.problem.spoken);
}

function newProblem() {
  const op = PHASES[g.phase].op;
  let a; let b; let ans; let word;
  if (op === '+') { a = 1 + rnd(9); b = 1 + rnd(9); ans = a + b; word = 'más'; }
  else if (op === '-') { a = 5 + rnd(14); b = 1 + rnd(a); ans = a - b; word = 'menos'; }
  else { a = [2, 3, 4, 5, 10][rnd(5)]; b = 1 + rnd(10); ans = a * b; word = 'por'; }
  g.problem = { text: `${a} ${op} ${b} = ?`, ans: String(ans), spoken: `${a} ${word} ${b}` };
}

function rnd(n) {
  return Math.floor(Math.random() * n);
}

function needed() {
  const ph = PHASES[g.phase];
  if (ph.rule === 'order') return ph.seq[g.step];
  if (ph.rule === 'math') return g.problem.ans;
  return null;
}

function resize() {
  const r = g.canvas.parentElement.getBoundingClientRect();
  g.dpr = Math.min(2, window.devicePixelRatio || 1);
  g.W = r.width;
  g.H = r.height;
  g.canvas.width = r.width * g.dpr;
  g.canvas.height = r.height * g.dpr;
  g.scale = Math.max(0.7, Math.min(g.W, g.H) / 400);
}

function spawn() {
  const ph = PHASES[g.phase];
  const r = (34 + Math.random() * 22) * g.scale * ph.size;
  const b = {
    r,
    x: r + Math.random() * Math.max(1, g.W - 2 * r),
    y: g.H + r,
    vy: -ph.speed * (0.8 + Math.random() * 0.5) * g.scale,
    w: Math.random() * Math.PI * 2,
    ci: rnd(COLORS.length),
    note: rnd(8),
    shake: 0,
  };
  if (ph.rule === 'target' && Math.random() < 0.45) b.ci = g.target;
  b.color = COLORS[b.ci];
  if (ph.items) b.emoji = ph.items[rnd(ph.items.length)];
  if (ph.kind === 'number') b.text = String(1 + rnd(9));
  if (ph.rule === 'order') {
    const need = needed();
    const onScreen = g.bubbles.some((x) => x.text === need);
    if (!onScreen || Math.random() < 0.25) b.text = need;
    else b.text = ph.seq[Math.min(ph.seq.length - 1, g.step + 1 + rnd(4))];
  }
  if (ph.rule === 'math') {
    const need = needed();
    const onScreen = g.bubbles.some((x) => x.text === need);
    if (!onScreen || Math.random() < 0.2) b.text = need;
    else {
      let v;
      do { v = Math.max(0, Number(need) + rnd(11) - 5); } while (String(v) === need);
      b.text = String(v);
    }
  }
  g.bubbles.push(b);
}

function loop(t) {
  if (!$('#screen-play').classList.contains('active') || !g.canvas.isConnected) { stop(); return; }
  const dt = Math.min(0.05, (t - g.last) / 1000);
  g.last = t;
  const ph = PHASES[g.phase];
  g.spawnT -= dt;
  if (!g.done && g.bubbles.length < ph.max && g.spawnT <= 0) {
    spawn();
    g.spawnT = (0.5 + Math.random() * 0.6) * (ph.speed > 90 ? 0.5 : 1);
  }
  for (const b of g.bubbles) {
    b.y += b.vy * dt;
    b.w += dt * 2;
    b.x += Math.sin(b.w) * 0.5 * g.scale;
    if (b.shake > 0) b.shake -= dt;
  }
  g.bubbles = g.bubbles.filter((b) => b.y > -b.r * 1.5);
  for (const p of g.parts) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
  }
  g.parts = g.parts.filter((p) => p.life > 0);
  for (const f of g.floaters) { f.y -= 90 * dt * g.scale; f.life -= dt; }
  g.floaters = g.floaters.filter((f) => f.life > 0);
  draw();
  g.raf = requestAnimationFrame(loop);
}

function draw() {
  const c = g.ctx;
  const ph = PHASES[g.phase];
  c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
  const grad = c.createLinearGradient(0, 0, 0, g.H);
  grad.addColorStop(0, ph.bg[0]);
  grad.addColorStop(1, ph.bg[1]);
  c.fillStyle = grad;
  c.fillRect(0, 0, g.W, g.H);
  if (ph.kind === 'star') {
    c.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 40; i++) c.fillRect((i * 97.3) % g.W, (i * 53.7 + i * i) % g.H, 2, 2);
  }
  for (const b of g.bubbles) drawBubble(c, b, ph);
  for (const p of g.parts) {
    c.globalAlpha = Math.max(0, p.life / p.max);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(p.x, p.y, p.s, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const f of g.floaters) {
    c.globalAlpha = Math.max(0, Math.min(1, f.life));
    c.font = `900 ${f.size}px ui-rounded, system-ui, "Apple Color Emoji", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = f.color || '#2b2340';
    c.fillText(f.text, f.x, f.y);
  }
  c.globalAlpha = 1;
  drawInstruction(c, ph);
}

function drawInstruction(c, ph) {
  if (!ph.rule || g.done) return;
  let text = '';
  if (ph.rule === 'target') text = `Solo las ${COLORS[g.target][2]}`;
  if (ph.rule === 'order') text = `Busca ${ph.seq === LETTERS ? 'la' : 'el'} ${needed()}`;
  if (ph.rule === 'math') text = g.problem.text;
  c.font = `900 ${Math.round(28 * Math.min(1.3, g.scale))}px ui-rounded, system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + (ph.rule === 'target' ? 60 : 36);
  const x = g.W / 2;
  const y = 36;
  c.fillStyle = 'rgba(255,255,255,0.92)';
  c.beginPath();
  if (c.roundRect) c.roundRect(x - w / 2, y - 24, w, 48, 24); else c.rect(x - w / 2, y - 24, w, 48);
  c.fill();
  c.fillStyle = '#2b2340';
  if (ph.rule === 'target') {
    c.fillText(text, x + 14, y + 1);
    c.fillStyle = COLORS[g.target][1];
    c.beginPath();
    c.arc(x - w / 2 + 26, y, 13, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillText(text, x, y + 1);
  }
}

function drawBubble(c, b, ph) {
  const { y, r } = b;
  const x = b.x + (b.shake > 0 ? Math.sin(b.shake * 60) * 6 : 0);
  const col = b.color[1];
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (ph.kind === 'balloon') {
    c.strokeStyle = 'rgba(60,60,60,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y + r);
    c.quadraticCurveTo(x + 12 * Math.sin(b.w), y + r * 1.6, x, y + r * 2.2);
    c.stroke();
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(x - 7, y + r + 8);
    c.lineTo(x, y + r - 2);
    c.lineTo(x + 7, y + r + 8);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath();
    c.ellipse(x - r * 0.3, y - r * 0.4, r * 0.18, r * 0.3, -0.5, 0, Math.PI * 2);
    c.fill();
    return;
  }
  if (ph.kind === 'star') {
    c.save();
    c.shadowColor = '#fff59d';
    c.shadowBlur = 20;
    c.fillStyle = '#fdd835';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.sin(b.w) * 0.1;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
    c.restore();
    return;
  }
  if (ph.kind === 'color') {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  } else {
    const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.25)');
    gr.addColorStop(0.75, hexA(col, 0.18));
    gr.addColorStop(1, hexA(col, 0.5));
    c.fillStyle = gr;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = hexA(col, 0.8);
    c.lineWidth = 3;
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = Math.max(3, r * 0.1);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.45);
  c.stroke();
  if (b.emoji) {
    c.font = `${r * 0.95}px system-ui, "Apple Color Emoji", sans-serif`;
    c.fillText(b.emoji, x, y + r * 0.05);
  } else if (b.text) {
    const size = b.text.length > 2 ? r * 0.75 : b.text.length > 1 ? r * 0.9 : r * 1.1;
    c.font = `900 ${size}px ui-rounded, system-ui, sans-serif`;
    c.lineWidth = r * 0.12;
    c.strokeStyle = '#fff';
    c.strokeText(b.text, x, y + r * 0.05);
    c.fillStyle = col;
    c.fillText(b.text, x, y + r * 0.05);
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function onTap(e) {
  e.preventDefault();
  const r = g.canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const ph = PHASES[g.phase];
  for (let i = g.bubbles.length - 1; i >= 0; i--) {
    const b = g.bubbles[i];
    if (Math.hypot(x - b.x, y - b.y) < b.r * 1.2) {
      if (ph.rule && !g.done && !valid(b, ph)) {
        b.shake = 0.35;
        sfx.wrong();
        return;
      }
      g.bubbles.splice(i, 1);
      pop(b);
      return;
    }
  }
  for (let k = 0; k < 6; k++) burstPart(x, y, '#ffffff', 120);
}

function valid(b, ph) {
  if (ph.rule === 'target') return b.ci === g.target;
  return b.text === needed();
}

function burstPart(x, y, color, speed) {
  const a = Math.random() * Math.PI * 2;
  const v = speed * (0.5 + Math.random());
  g.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, s: 3 + Math.random() * 4, color, life: 0.7, max: 0.7 });
}

function pop(b) {
  const ph = PHASES[g.phase];
  const color = ph.kind === 'star' ? '#fdd835' : b.color[1];
  for (let k = 0; k < 14; k++) burstPart(b.x, b.y, color, 220 * g.scale);
  sfx.pop(b.note);
  if (b.emoji) g.floaters.push({ text: b.emoji, x: b.x, y: b.y, size: b.r * 1.1, life: 1.2 });
  if (b.text) g.floaters.push({ text: b.text, x: b.x, y: b.y, size: b.r * 1.1, life: 1, color: b.color[1] });
  if (g.done) return;
  if (ph.kind === 'number') say(b.text);
  if (ph.kind === 'color' && !ph.rule) say(b.color[0]);
  if (ph.rule === 'target') {
    g.hits++;
    if (g.hits % 5 === 0) {
      let t;
      do { t = rnd(COLORS.length); } while (t === g.target);
      g.target = t;
      sayInstruction();
    }
  }
  if (ph.rule === 'order') {
    g.step++;
    if (g.step < ph.seq.length) say(ph.seq[g.step]);
  }
  if (ph.rule === 'math') {
    sfx.good();
    newProblem();
    setTimeout(sayInstruction, 350);
  }
  g.popped++;
  setHud(1, `${ph.emoji} ${Math.min(g.popped, ph.goal)} / ${ph.goal}`);
  if (g.popped === ph.goal) {
    g.done = true;
    setStars('burbujas', g.phase, 3);
    setTimeout(() => {
      if (!$('#screen-play').classList.contains('active') || !g.canvas.isConnected) return;
      showWin({
        title: '¡Fase superada!',
        stars: 3,
        text: ph.rule ? '¡Reto conseguido!' : `Has explotado ${ph.goal}`,
        nextLabel: g.phase < PHASES.length - 1 ? '➡️ Siguiente fase' : '🔁 Volver a la fase 1',
        onAgain: () => start(g.phase),
        onNext: () => start((g.phase + 1) % PHASES.length),
        onMenu: openPicker,
      });
    }, 900);
  }
}

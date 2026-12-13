// Explota burbujas: 8 fases, cada burbuja suena y nunca se pierde.
import { $, el, sfx, say, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';

const COLORS = [
  ['rojo', '#e53935'], ['azul', '#1e88e5'], ['verde', '#43a047'], ['amarillo', '#fdd835'],
  ['naranja', '#fb8c00'], ['morado', '#8e24aa'], ['rosa', '#f06292'],
];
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
];

const g = { raf: 0, phase: 0, popped: 0, bubbles: [], parts: [], floaters: [], last: 0, spawnT: 0, done: false };

export function initBubbles() {
  $('#go-bubbles').onclick = openPicker;
}

function openPicker() {
  stop();
  showPicker({
    title: '🫧 Explota burbujas',
    sections: [{
      title: 'Elige una fase',
      kind: 'tiles',
      items: PHASES.map((p, i) => ({
        emoji: p.emoji,
        label: `${i + 1}. ${p.name}`,
        stars: getStars('burbujas', i),
        color: p.tile || p.bg[0],
        onClick: () => start(i),
      })),
    }],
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
  const ph = PHASES[i];
  const body = openPlay({ hud: [`Fase ${i + 1}`, `${ph.emoji} 0 / ${ph.goal}`], onBack: openPicker });
  g.canvas = el('canvas', { className: 'bb-canvas' });
  body.append(g.canvas);
  g.ctx = g.canvas.getContext('2d');
  resize();
  g.ro = new ResizeObserver(resize);
  g.ro.observe(body);
  g.canvas.addEventListener('pointerdown', onTap);
  // Empezamos con burbujas ya en pantalla.
  for (let k = 0; k < ph.max; k++) {
    spawn();
    const b = g.bubbles[g.bubbles.length - 1];
    b.y = g.H * (0.35 + Math.random() * 0.6);
  }
  g.last = performance.now();
  g.raf = requestAnimationFrame(loop);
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
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    note: Math.floor(Math.random() * 8),
  };
  if (ph.items) b.emoji = ph.items[Math.floor(Math.random() * ph.items.length)];
  if (ph.kind === 'number') b.num = 1 + Math.floor(Math.random() * 9);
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
    g.spawnT = 0.5 + Math.random() * 0.6;
  }
  for (const b of g.bubbles) {
    b.y += b.vy * dt;
    b.w += dt * 2;
    b.x += Math.sin(b.w) * 0.5 * g.scale;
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
    for (let i = 0; i < 40; i++) {
      const x = (i * 97.3) % g.W;
      const y = (i * 53.7 + i * i) % g.H;
      c.fillRect(x, y, 2, 2);
    }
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
    c.font = `${f.size}px system-ui, "Apple Color Emoji", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = f.color || '#2b2340';
    c.fillText(f.text, f.x, f.y);
  }
  c.globalAlpha = 1;
}

function drawBubble(c, b, ph) {
  const { x, y, r } = b;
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
  // brillo
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = Math.max(3, r * 0.1);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.45);
  c.stroke();
  if (b.emoji) {
    c.font = `${r * 0.95}px system-ui, "Apple Color Emoji", sans-serif`;
    c.fillText(b.emoji, x, y + r * 0.05);
  } else if (b.num) {
    c.font = `900 ${r * 1.1}px ui-rounded, system-ui, sans-serif`;
    c.lineWidth = r * 0.12;
    c.strokeStyle = '#fff';
    c.strokeText(String(b.num), x, y + r * 0.05);
    c.fillStyle = col;
    c.fillText(String(b.num), x, y + r * 0.05);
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
  for (let i = g.bubbles.length - 1; i >= 0; i--) {
    const b = g.bubbles[i];
    if (Math.hypot(x - b.x, y - b.y) < b.r * 1.2) {
      g.bubbles.splice(i, 1);
      pop(b);
      return;
    }
  }
  // Tocar el fondo también hace chispitas (sin castigo).
  for (let k = 0; k < 6; k++) burstPart(x, y, '#ffffff', 120);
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
  if (ph.kind === 'number') {
    g.floaters.push({ text: String(b.num), x: b.x, y: b.y, size: b.r * 1.2, life: 1, color: b.color[1] });
    say(String(b.num));
  }
  if (ph.kind === 'color') say(b.color[0]);
  g.popped++;
  setHud(1, `${ph.emoji} ${Math.min(g.popped, ph.goal)} / ${ph.goal}`);
  if (g.popped === ph.goal && !g.done) {
    g.done = true;
    setStars('burbujas', g.phase, 3);
    setTimeout(() => {
      if (!$('#screen-play').classList.contains('active')) return;
      showWin({
        title: '¡Fase superada!',
        stars: 3,
        text: `Has explotado ${ph.goal}`,
        nextLabel: g.phase < PHASES.length - 1 ? '➡️ Siguiente fase' : '🔁 Volver a la fase 1',
        onAgain: () => start(g.phase),
        onNext: () => start((g.phase + 1) % PHASES.length),
        onMenu: openPicker,
      });
    }, 900);
  }
}

// Trazar letras y números con el dedo. Se completa al cubrir la mayor parte de la letra.
import { $, el, sfx, say, profile, showPicker, openPlay, setHud, showWin, getStars, setStars } from './common.js';
import { db } from './db.js';

const SETS = [
  { id: 'numeros', name: 'Números', emoji: '🔢', age: '3+', items: '0123456789'.split(''), need: 0.6, color: '#e3f2fd' },
  { id: 'vocales', name: 'Vocales', emoji: '🅰️', age: '4+', items: 'AEIOU'.split(''), need: 0.6, color: '#fce4ec' },
  { id: 'mayusculas', name: 'Mayúsculas', emoji: '🔤', age: '5+', items: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split(''), need: 0.65, color: '#fff3e0' },
  { id: 'minusculas', name: 'Minúsculas', emoji: '🔡', age: '6+', items: 'abcdefghijklmnñopqrstuvwxyz'.split(''), need: 0.65, color: '#e8f5e9' },
  { id: 'palabras', name: 'Palabras', emoji: '✍️', age: '7+', items: ['SOL', 'LUNA', 'MAMÁ', 'PAPÁ', 'CASA', 'GATO', 'FLOR', 'OSO', 'HADA', 'RAYO'], need: 0.6, color: '#ede7f6' },
  { id: 'numeros2', name: 'Números del 10 al 20', emoji: '🔟', age: '6+', items: Array.from({ length: 11 }, (_, i) => String(10 + i)), need: 0.6, color: '#e1f5fe' },
  { id: 'nombres', name: 'Nuestros nombres', emoji: '👧', age: '5+', items: [], need: 0.6, color: '#fff9c4' },
  { id: 'largas', name: 'Palabras largas', emoji: '📜', age: '8+', items: ['PRINCESA', 'DRAGÓN', 'MARIPOSA', 'CASTILLO', 'ESTRELLA', 'GUERRERO', 'UNICORNIO', 'CHOCOLATE'], need: 0.6, color: '#fce4ec' },
];
const NUM_WORDS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
const INKS = ['#e53935', '#fb8c00', '#43a047', '#1e88e5', '#8e24aa', '#f06292'];

const st = { set: null, idx: 0, canvas: null, guide: null, mask: null, maskCount: 0, drawing: false, done: false, ro: null };

export function initTracing() {
  $('#go-tracing').onclick = openPicker;
}

async function openPicker() {
  const profiles = (await db.get('kv', 'profiles')) || [{ name: 'Hijo' }, { name: 'Hija' }];
  if (profile() && !profiles.some((p) => p.name === profile().name)) profiles.push(profile());
  SETS.find((s) => s.id === 'nombres').items = profiles.map((p) => p.name.toUpperCase()).filter(Boolean);
  showPicker({
    title: '✍️ Letras y números',
    sections: [{
      title: '¿Qué quieres escribir?',
      kind: 'tiles',
      items: SETS.filter((s) => s.items.length).map((s) => ({
        emoji: s.emoji,
        label: s.id === 'nombres' ? `${s.name}` : `${s.name} (${s.age})`,
        color: s.color,
        stars: getStars('letras', s.id),
        onClick: () => start(s),
      })),
    }],
  });
}

function start(set, idx = 0) {
  st.set = set;
  st.idx = idx;
  const body = openPlay({
    hud: [set.name, ''],
    extra: { label: '🧽', onClick: () => { clearInk(); sfx.click(); } },
    onBack: openPicker,
  });
  body.classList.add('tr');
  st.guide = el('canvas', { className: 'tr-canvas' });
  st.canvas = el('canvas', { className: 'tr-canvas tr-ink' });
  const nav = el('div', { className: 'tr-nav' },
    el('button', { className: 'icon-btn', textContent: '⬅️', onclick: () => go(-1) }),
    el('button', { className: 'icon-btn', textContent: '➡️', onclick: () => go(1) }));
  body.append(st.guide, st.canvas, nav);
  bind();
  setup();
  if (st.ro) st.ro.disconnect();
  st.ro = new ResizeObserver(() => { if (st.canvas.isConnected) setup(); else st.ro.disconnect(); });
  st.ro.observe(body);
}

function go(d) {
  const n = st.set.items.length;
  st.idx = (st.idx + d + n) % n;
  setup();
}

function setup() {
  const body = st.canvas.parentElement;
  const R = body.getBoundingClientRect();
  if (!R.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const c of [st.guide, st.canvas]) {
    c.width = R.width * dpr;
    c.height = R.height * dpr;
  }
  st.dpr = dpr;
  st.done = false;
  const text = st.set.items[st.idx];
  setHud(1, `${['palabras', 'largas', 'nombres'].includes(st.set.id) ? '' : `${text} · `}${st.idx + 1} / ${st.set.items.length}`);
  const W = st.guide.width;
  const H = st.guide.height;
  const g = st.guide.getContext('2d');
  // Tamaño de letra que quepa.
  let fs = Math.min(H * 0.72, W * 0.85);
  g.font = font(fs);
  const w = g.measureText(text).width;
  if (w > W * 0.88) fs *= (W * 0.88) / w;
  st.fs = fs;
  g.clearRect(0, 0, W, H);
  g.font = font(fs);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#e8e1f2';
  g.fillText(text, W / 2, H * 0.47);
  g.setLineDash([fs * 0.03, fs * 0.04]);
  g.lineWidth = Math.max(2, fs * 0.012);
  g.strokeStyle = '#b9acd0';
  g.strokeText(text, W / 2, H * 0.47);
  // Máscara reducida para medir lo que se ha cubierto.
  const s = 4;
  const mw = Math.ceil(W / s);
  const mh = Math.ceil(H / s);
  const m = document.createElement('canvas');
  m.width = mw;
  m.height = mh;
  const mg = m.getContext('2d');
  mg.font = font(fs / s);
  mg.textAlign = 'center';
  mg.textBaseline = 'middle';
  mg.fillText(text, mw / 2, (H * 0.47) / s);
  const d = mg.getImageData(0, 0, mw, mh).data;
  st.mask = new Uint8Array(mw * mh);
  st.maskCount = 0;
  for (let i = 0; i < mw * mh; i++) if (d[i * 4 + 3] > 128) { st.mask[i] = 1; st.maskCount++; }
  st.mw = mw;
  st.mh = mh;
  st.scale = s;
  st.ink = INKS[st.idx % INKS.length];
  clearInk();
}

function font(px) {
  return `900 ${Math.round(px)}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif`;
}

function clearInk() {
  st.canvas.getContext('2d').clearRect(0, 0, st.canvas.width, st.canvas.height);
  st.done = false;
}

function bind() {
  const c = st.canvas;
  const pt = (e) => {
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * st.dpr, (e.clientY - r.top) * st.dpr];
  };
  c.addEventListener('pointerdown', (e) => {
    if (st.done) return;
    e.preventDefault();
    try { c.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
    st.drawing = e.pointerId;
    st.last = pt(e);
    line(st.last, st.last);
  });
  c.addEventListener('pointermove', (e) => {
    if (st.drawing !== e.pointerId) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events.length ? events : [e]) {
      const p = pt(ev);
      line(st.last, p);
      st.last = p;
    }
  });
  const up = (e) => {
    if (st.drawing !== e.pointerId) return;
    st.drawing = false;
    check();
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
}

function line(a, b) {
  const g = st.canvas.getContext('2d');
  g.strokeStyle = st.ink;
  g.lineWidth = st.fs * 0.14;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0] + 0.01, b[1]);
  g.stroke();
}

function check() {
  const s = st.scale;
  const W = st.canvas.width;
  const d = st.canvas.getContext('2d').getImageData(0, 0, W, st.canvas.height).data;
  let inside = 0;
  let outside = 0;
  for (let y = 0; y < st.mh; y++) {
    for (let x = 0; x < st.mw; x++) {
      const px = Math.min(W - 1, x * s + 1);
      const py = Math.min(st.canvas.height - 1, y * s + 1);
      const inked = d[(py * W + px) * 4 + 3] > 0;
      if (!inked) continue;
      if (st.mask[y * st.mw + x]) inside++;
      else outside++;
    }
  }
  const cover = inside / Math.max(1, st.maskCount);
  if (cover >= st.set.need && outside < inside * 2.5) success();
}

function success() {
  st.done = true;
  const text = st.set.items[st.idx];
  const g = st.guide.getContext('2d');
  const W = st.guide.width;
  const H = st.guide.height;
  const grad = g.createLinearGradient(0, H * 0.2, W, H * 0.8);
  ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'].forEach((c, i) => grad.addColorStop(i / 5, c));
  g.setLineDash([]);
  g.font = font(st.fs);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = grad;
  g.fillText(text, W / 2, H * 0.47);
  st.canvas.getContext('2d').clearRect(0, 0, st.canvas.width, st.canvas.height);
  sfx.good();
  say(st.set.id === 'numeros' ? NUM_WORDS[Number(text)] : st.set.id === 'numeros2' ? text : text.toLowerCase());
  const last = st.idx === st.set.items.length - 1;
  setTimeout(() => {
    if (!st.canvas.isConnected) return;
    if (!last) { st.idx++; setup(); return; }
    setStars('letras', st.set.id, 3);
    showWin({
      stars: 3,
      text: st.set.id.startsWith('numeros') ? '¡Has escrito todos los números!' : st.set.id === 'nombres' ? '¡Has escrito vuestros nombres!' : `¡Has escrito todas las ${st.set.name.toLowerCase()}!`,
      nextLabel: '➡️ Siguiente grupo',
      onAgain: () => start(st.set),
      onNext: () => start(SETS[(SETS.indexOf(st.set) + 1) % SETS.length]),
      onMenu: openPicker,
    });
  }, 1400);
}

// Mi Vida: trabajos (minijuegos de 1 minuto) para ganar monedas.
import { $, el, openPlay, setHud, showWin, hideWin, tone, sfx, say, shuffle } from './common.js';
import { drawAvatar } from './life-avatar.js';

export const JOBS = [
  { id: 'bakery', name: 'Pastelería', emoji: '🧁', color: '#f8bbd0', how: 'Prepara la tarta que pide cada cliente' },
  { id: 'delivery', name: 'Repartidor', emoji: '🚲', color: '#b3e5fc', how: 'Lleva cada paquete a su casa' },
  { id: 'garden', name: 'Huerto', emoji: '🥕', color: '#c8e6c9', how: 'Planta, riega y recoge' },
  { id: 'dogs', name: 'Paseador de perros', emoji: '🐕', color: '#fff9c4', how: 'Toca para saltar y coge los huesos' },
];
export const SHIFT_SECONDS = 60;
export const MAX_LEVEL = 5;
export const levelFromShifts = (n) => Math.min(MAX_LEVEL, 1 + Math.floor(n / 3));
const payMult = (lvl) => 1 + 0.25 * (lvl - 1);

let R = null; // turno en marcha

// opts: { level, av, onEnd({ earned, full, again }) }
export function startJob(id, opts) {
  stopJob();
  const job = JOBS.find((j) => j.id === id);
  const body = openPlay({
    hud: [`⏱ ${SHIFT_SECONDS}`, '🪙 0', `${job.emoji} Nivel ${opts.level}`],
    onBack: () => finish(false),
  });
  body.classList.add('job', `job-${id}`);
  R = { id, job, opts, body, left: SHIFT_SECONDS, earned: 0, last: performance.now(), ended: false };
  const ctx = {
    level: opts.level,
    av: opts.av,
    body,
    pay: (base, x, y) => {
      const n = Math.max(1, Math.round(base * payMult(opts.level)));
      R.earned += n;
      setHud(1, `🪙 ${R.earned}`);
      tone(1320, 0.07, 'square', 0, 0.05);
      tone(1760, 0.15, 'square', 0.07, 0.05);
      floatText(`+${n} 🪙`, x, y);
    },
  };
  R.game = GAMES[id](ctx);
  say(job.how);
  R.raf = requestAnimationFrame(loop);
}

function loop(now) {
  if (!R || R.ended) return;
  R.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - R.last) / 1000);
  R.last = now;
  if (document.hidden || !$('#rest').hidden || !$('#screen-play').classList.contains('active')) return;
  R.left -= dt;
  setHud(0, `⏱ ${Math.max(0, Math.ceil(R.left))}`);
  R.game.tick?.(dt);
  if (R.left <= 0) finish(true);
}

function finish(full) {
  if (!R || R.ended) return;
  R.ended = true;
  cancelAnimationFrame(R.raf);
  R.game.destroy?.();
  const { earned, opts } = R;
  if (!full) { R = null; opts.onEnd({ earned, full: false }); return; }
  const target = 40 * payMult(opts.level);
  const stars = earned >= target ? 3 : earned >= target * 0.55 ? 2 : 1;
  showWin({
    title: '¡Buen trabajo!',
    stars,
    text: `Has ganado ${earned} 🪙`,
    nextLabel: '🏡 A casa',
    againLabel: '🔁 Otro turno',
    menuLabel: '',
    onNext: () => { R = null; opts.onEnd({ earned, full: true }); },
    onAgain: () => { R = null; opts.onEnd({ earned, full: true, again: true }); },
    onMenu: null,
  });
}

export function stopJob() {
  if (!R) return;
  R.ended = true;
  cancelAnimationFrame(R.raf);
  R.game?.destroy?.();
  hideWin();
  R = null;
}

function floatText(text, x, y) {
  const b = R.body.getBoundingClientRect();
  const f = el('div', { className: 'job-float', textContent: text });
  f.style.left = `${(x ?? b.left + b.width / 2) - b.left}px`;
  f.style.top = `${(y ?? b.top + b.height / 2) - b.top}px`;
  R.body.append(f);
  setTimeout(() => f.remove(), 1200);
}

const centerOf = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 3]; };
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const CUSTOMERS = ['🐻', '🐰', '🐱', '🐶', '🦊', '🐼', '🐸', '🐵', '🦁', '🐨', '🐷', '🐯'];

// ---------- 🧁 Pastelería ----------
const BASES = [['#ffe082', 'Vainilla'], ['#795548', 'Chocolate'], ['#f48fb1', 'Fresa'], ['#81d4fa', 'Nube']];
const CREAMS = [['#ffffff', 'Nata'], ['#f8bbd0', 'Rosa'], ['#a1887f', 'Cacao'], ['#b2dfdb', 'Menta']];
const TOPS = ['🍓', '🍒', '🫐', '🍫', '⭐', '🍬', '🍋', '🥝'];

function cakeEl(c, size) {
  const top = el('div', { className: 'cake-top', textContent: c.top || '' });
  const cream = el('div', { className: `cake-cream ${c.cream ? '' : 'empty'}` });
  const base = el('div', { className: `cake-base ${c.base ? '' : 'empty'}` });
  if (c.cream) cream.style.background = c.cream;
  if (c.base) base.style.background = c.base;
  if (!c.top) top.classList.add('empty');
  const w = el('div', { className: 'cake' }, top, cream, base, el('div', { className: 'cake-plate' }));
  w.style.setProperty('--s', `${size}px`);
  return w;
}

function bakery(ctx) {
  const L = ctx.level;
  const parts = L === 1 ? ['top'] : L === 2 ? ['base', 'top'] : ['base', 'cream', 'top'];
  const nb = L >= 3 ? 4 : 3;
  const nc = L >= 4 ? 4 : 3;
  const nt = L === 1 ? 3 : L === 2 ? 4 : L === 3 ? 5 : L === 4 ? 6 : 8;
  const opts = { base: BASES.slice(0, nb).map((b) => b[0]), cream: CREAMS.slice(0, nc).map((c) => c[0]), top: TOPS.slice(0, nt) };
  const fixed = { base: '#ffe082', cream: '#ffffff' };
  const st = { order: null, mine: null, busy: false };
  const customer = el('div', { className: 'bk-customer' });
  const bubble = el('div', { className: 'bk-bubble' });
  const plate = el('div', { className: 'bk-plate' });
  const rows = el('div', { className: 'bk-rows' });
  ctx.body.append(el('div', { className: 'bk-left' }, el('div', { className: 'bk-top' }, customer, bubble), plate), rows);
  for (const part of parts) {
    const row = el('div', { className: 'bk-row' });
    for (const v of opts[part]) {
      const b = el('button', { className: 'bk-opt' });
      if (part === 'top') b.textContent = v;
      else { const d = el('span', { className: part === 'base' ? 'bk-dot' : 'bk-dot cream' }); d.style.background = v; b.append(d); }
      b.onclick = () => choose(part, v);
      row.append(b);
    }
    rows.append(el('div', { className: 'bk-label', textContent: part === 'base' ? 'Bizcocho' : part === 'cream' ? 'Crema' : 'Adorno' }), row);
  }
  function newOrder() {
    st.order = { ...fixed };
    for (const p of parts) st.order[p] = pickOne(opts[p]);
    st.mine = { ...fixed };
    for (const p of parts) st.mine[p] = null;
    customer.textContent = pickOne(CUSTOMERS);
    customer.className = 'bk-customer in';
    st.busy = false;
    draw();
  }
  function draw() {
    bubble.replaceChildren(cakeEl(st.order, 84));
    plate.replaceChildren(cakeEl(st.mine, 150));
  }
  function choose(part, v) {
    if (st.busy) return;
    st.mine[part] = v;
    tone(700 + parts.indexOf(part) * 150, 0.08, 'triangle', 0, 0.08);
    draw();
    if (parts.some((p) => !st.mine[p])) return;
    if (parts.every((p) => st.mine[p] === st.order[p])) {
      st.busy = true;
      customer.className = 'bk-customer happy';
      customer.textContent = '😋';
      ctx.pay(6, ...centerOf(plate));
      sfx.good();
      setTimeout(newOrder, 900);
    } else {
      sfx.wrong();
      customer.className = 'bk-customer no';
      setTimeout(() => { if (!st.busy) customer.className = 'bk-customer'; }, 500);
      plate.querySelectorAll('.cake > div').forEach((d) => d.classList.remove('bad'));
      const map = { top: '.cake-top', cream: '.cake-cream', base: '.cake-base' };
      for (const p of parts) if (st.mine[p] !== st.order[p]) plate.querySelector(map[p]).classList.add('bad');
    }
  }
  newOrder();
  return {};
}

// ---------- 🚲 Repartidor ----------
const HOUSE_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043', '#26c6da', '#ec407a'];
const SYMBOLS = ['⭐', '🌙', '❤️', '🍀', '🌸', '⚽', '🎈', '🐟'];

function delivery(ctx) {
  const L = ctx.level;
  const n = L === 1 ? 4 : L === 2 ? 6 : 8;
  const mode = L <= 2 ? 'color' : L === 3 ? 'symbol' : 'number';
  const pkg = el('div', { className: 'dl-package' });
  const houses = el('div', { className: 'dl-houses' });
  houses.style.setProperty('--c', n === 4 ? 2 : n === 6 ? 3 : 4);
  houses.style.setProperty('--r', 2);
  const bike = el('div', { className: 'dl-bike', textContent: '🚲' });
  ctx.body.append(el('div', { className: 'dl-left' }, el('div', { className: 'dl-hint', textContent: '¿Dónde va?' }), pkg), houses, bike);
  const st = { target: 0, busy: false, count: 0, list: [] };
  function build() {
    const idx = shuffle([...Array(8).keys()]).slice(0, n);
    st.list = idx.map((i, k) => ({ color: mode === 'color' ? HOUSE_COLORS[i] : HOUSE_COLORS[(i + k) % 8], sym: SYMBOLS[i], num: k + 1 }));
    if (mode === 'number') st.list.forEach((h, k) => { h.num = k + 1; });
    houses.replaceChildren(...st.list.map((h, k) => {
      const sign = el('span', { className: 'dl-sign', textContent: mode === 'symbol' ? h.sym : mode === 'number' ? String(h.num) : '' });
      const wall = el('div', { className: 'dl-wall' }, el('span', { className: 'dl-door' }), sign);
      const roof = el('div', { className: 'dl-roof' });
      wall.style.background = h.color;
      const b = el('button', { className: 'dl-house' }, roof, wall);
      b.onclick = () => deliver(k, b);
      h.el = b;
      return b;
    }));
  }
  function newPackage() {
    st.target = Math.floor(Math.random() * st.list.length);
    const h = st.list[st.target];
    const label = el('span', { className: 'dl-label', textContent: mode === 'symbol' ? h.sym : mode === 'number' ? String(h.num) : '' });
    if (mode === 'color') label.style.background = h.color;
    pkg.replaceChildren(el('span', { className: 'dl-box', textContent: '📦' }), label);
    pkg.className = 'dl-package in';
    if (mode === 'number' && L >= 4) say(`Casa número ${h.num}`);
    st.busy = false;
  }
  function deliver(k, b) {
    if (st.busy) return;
    if (k !== st.target) { sfx.wrong(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
    st.busy = true;
    const from = pkg.getBoundingClientRect();
    const to = b.getBoundingClientRect();
    const base = ctx.body.getBoundingClientRect();
    bike.style.transition = 'none';
    bike.style.transform = `translate(${from.left - base.left + from.width / 2}px, ${from.top - base.top + from.height / 2}px)`;
    bike.style.opacity = '1';
    void bike.offsetWidth;
    bike.style.transition = 'transform 0.45s ease-in-out';
    bike.style.transform = `translate(${to.left - base.left + to.width / 2}px, ${to.top - base.top + to.height * 0.7}px)`;
    tone(900, 0.06, 'triangle'); tone(900, 0.06, 'triangle', 0.12);
    pkg.className = 'dl-package';
    setTimeout(() => {
      bike.style.opacity = '0';
      ctx.pay(3, ...centerOf(b));
      sfx.good();
      st.count++;
      if (L >= 3 && st.count % 4 === 0) build();
      newPackage();
    }, 500);
  }
  build();
  newPackage();
  return {};
}

// ---------- 🥕 Huerto ----------
const CROPS = ['🥕', '🍅', '🌽', '🥦', '🍓', '🎃', '🍆', '🥬'];

function garden(ctx) {
  const L = ctx.level;
  const [cols, rows] = L === 1 ? [3, 2] : L === 2 ? [3, 3] : [4, 3];
  const grid = el('div', { className: 'gd-grid' });
  grid.style.setProperty('--c', cols);
  grid.style.setProperty('--r', rows);
  ctx.body.append(grid);
  const crops = CROPS.slice(0, Math.min(CROPS.length, 3 + L));
  const plots = [];
  for (let i = 0; i < cols * rows; i++) {
    const icon = el('span', { className: 'gd-icon' });
    const need = el('span', { className: 'gd-need' });
    const bar = el('span', { className: 'gd-bar' }, el('span', { className: 'gd-fill' }));
    const b = el('button', { className: 'gd-plot' }, icon, need, bar);
    const p = { el: b, icon, need, fill: bar.firstChild, state: 'empty', grow: 0, crop: null, needs: null, asked: false };
    b.onclick = () => tap(p);
    plots.push(p);
    grid.append(b);
    paint(p);
  }
  const GROW = 5.5 - Math.min(2, L * 0.3);
  function paint(p) {
    p.el.className = `gd-plot ${p.state}`;
    p.icon.textContent = p.state === 'empty' ? '➕' : p.state === 'ready' ? p.crop : p.grow < 0.5 ? '🌱' : '🌿';
    p.need.textContent = p.needs === 'water' ? '💧' : p.needs === 'bug' ? '🐛' : '';
    p.need.hidden = !p.needs;
    p.fill.style.width = `${Math.round(p.grow * 100)}%`;
    p.fill.parentElement.hidden = p.state !== 'growing';
  }
  function tap(p) {
    if (p.state === 'empty') {
      p.state = 'growing'; p.grow = 0; p.crop = pickOne(crops); p.asked = false; p.needs = null;
      tone(500, 0.08, 'triangle'); tone(700, 0.1, 'triangle', 0.06);
    } else if (p.state === 'growing' && p.needs) {
      if (p.needs === 'water') { tone(1200, 0.05, 'sine', 0, 0.08, 600); tone(1000, 0.05, 'sine', 0.06, 0.08, 500); }
      else sfx.pop(3);
      p.needs = null;
    } else if (p.state === 'ready') {
      ctx.pay(2, ...centerOf(p.el));
      sfx.pop(5);
      p.state = 'empty'; p.crop = null; p.grow = 0;
    }
    paint(p);
  }
  return {
    tick(dt) {
      for (const p of plots) {
        if (p.state !== 'growing' || p.needs) continue;
        p.grow += dt / GROW;
        if (!p.asked && p.grow > 0.35) {
          p.asked = true;
          const r = Math.random();
          if (L >= 2 && r < 0.55) p.needs = 'water';
          else if (L >= 4 && r < 0.85) p.needs = 'bug';
        }
        if (p.grow >= 1) { p.state = 'ready'; p.grow = 1; tone(1500, 0.06, 'sine', 0, 0.05); }
        paint(p);
      }
    },
  };
}

// ---------- 🐕 Paseador de perros ----------
const DOGS = ['🐕', '🐩', '🦮'];

function dogs(ctx) {
  const L = ctx.level;
  const canvas = el('canvas', { className: 'dg-canvas' });
  ctx.body.append(canvas);
  const g = canvas.getContext('2d');
  const st = { W: 0, H: 0, dpr: 1, x: 0, speed: 3.2 + L * 0.45, jumpV: 0, jumpY: 0, things: [], nextObs: 2.5, nextBone: 1, stumble: 0, t: 0, dog: pickOne(DOGS), scale: 1 };
  function resize() {
    const r = ctx.body.getBoundingClientRect();
    st.dpr = Math.min(3, window.devicePixelRatio || 1);
    st.W = r.width; st.H = r.height;
    canvas.width = Math.round(r.width * st.dpr);
    canvas.height = Math.round(r.height * st.dpr);
    st.U = Math.min(st.H / 6, st.W / 7);
  }
  resize();
  window.addEventListener('resize', resize);
  const jump = (e) => {
    e.preventDefault();
    if (st.jumpY > 0.02) return;
    st.jumpV = 7.2;
    tone(520, 0.15, 'triangle', 0, 0.08, 900);
  };
  canvas.addEventListener('pointerdown', jump);
  const ground = () => st.H * 0.78;
  const dogX = () => st.W * 0.42;
  function emoji(ch, x, y, size, flip) {
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    g.font = `${size}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillText(ch, 0, 0);
    g.restore();
  }
  return {
    tick(dt) {
      const U = st.U;
      st.t += dt;
      const sp = st.stumble > 0 ? st.speed * 0.35 : st.speed;
      st.stumble = Math.max(0, st.stumble - dt);
      st.x += sp * dt;
      // salto (en unidades U)
      if (st.jumpY > 0 || st.jumpV > 0) {
        st.jumpY += st.jumpV * dt;
        st.jumpV -= 18 * dt;
        if (st.jumpY <= 0) { st.jumpY = 0; st.jumpV = 0; }
      }
      // crear cosas
      st.nextObs -= dt; st.nextBone -= dt;
      if (st.nextObs <= 0) {
        st.things.push({ kind: 'obs', x: st.x + 10, ch: pickOne(['💧', '🪨', '🌵', '🍄', '📦']) });
        st.nextObs = 2.6 - L * 0.22 + Math.random() * 1.6;
      }
      if (st.nextBone <= 0) {
        const high = L >= 2 && Math.random() < 0.4;
        st.things.push({ kind: 'bone', x: st.x + 10, y: high ? 2.1 : 0.4 });
        st.nextBone = 1.1 + Math.random() * 1.1;
      }
      // choques (en unidades de mundo: 1 = U px)
      const dx = (t) => (t.x - st.x);
      for (const t of st.things) {
        const d = dx(t);
        if (t.done || Math.abs(d) > 0.55) continue;
        if (t.kind === 'bone' && Math.abs(st.jumpY + 0.5 - t.y) < 0.9) {
          t.done = true;
          ctx.pay(2, canvas.getBoundingClientRect().left + dogX(), canvas.getBoundingClientRect().top + ground() - U * (t.y + 1));
        }
        if (t.kind === 'obs' && st.jumpY < 0.55) {
          t.done = true;
          st.stumble = 0.8;
          tone(200, 0.15, 'square', 0, 0.05);
          say('¡Uy!');
        }
      }
      st.things = st.things.filter((t) => dx(t) > -12 && !(t.kind === 'bone' && t.done));
      // dibujo
      const { W, H, dpr } = st;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#81d4fa'); sky.addColorStop(1, '#e1f5fe');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // fondo que se mueve despacio
      for (let i = -1; i < 8; i++) {
        const bx = ((i * 3.3 - st.x * 0.3) % 26 + 26) % 26 * U - U * 2;
        emoji(i % 3 ? '🌳' : '🏡', bx, ground() - U * 0.15, U * (i % 3 ? 1.9 : 1.6));
      }
      emoji('☁️', ((W - st.t * 12) % (W + 200) + W + 200) % (W + 200) - 100, H * 0.22, U);
      g.fillStyle = '#9ccc65'; g.fillRect(0, ground() - U * 0.15, W, H);
      g.fillStyle = '#d7ccc8'; g.fillRect(0, ground(), W, U * 0.35);
      g.fillStyle = '#bcaaa4';
      for (let k = 0; k < W / U + 2; k++) { const px = ((k - st.x) % (W / U + 2) + W / U + 2) % (W / U + 2) * U; g.fillRect(px, ground() + U * 0.15, U * 0.4, U * 0.06); }
      for (const t of st.things) {
        const px = dogX() + dx(t) * U;
        if (px < -U || px > W + U) continue;
        if (t.kind === 'obs') emoji(t.ch, px, ground() + U * 0.15, U * 0.9);
        else emoji('🦴', px, ground() - t.y * U, U * 0.7);
      }
      // perro y paseador
      const jy = st.jumpY * U;
      const bob = Math.abs(Math.sin(st.t * 10)) * U * 0.06;
      const kidX = dogX() - U * 1.5;
      g.strokeStyle = '#6d4c41'; g.lineWidth = Math.max(1.5, U * 0.04);
      g.beginPath(); g.moveTo(kidX + U * 0.3, ground() - U * 1.05 - jy); g.quadraticCurveTo((kidX + dogX()) / 2, ground() - U * 0.5 - jy, dogX() - U * 0.25, ground() - U * 0.55 - jy - bob); g.stroke();
      drawAvatar(g, ctx.av, kidX, ground() + U * 0.05 - jy, U * 1.9, { pose: 'walk', step: st.t * 10, mood: 'happy' });
      emoji(st.dog, dogX(), ground() + U * 0.1 - jy - bob, U * 1.05, true);
      if (st.stumble > 0) emoji('💫', dogX(), ground() - U * 1.1 - jy, U * 0.5);
      if (st.t < 3) {
        g.fillStyle = 'rgba(43,35,64,0.75)';
        g.font = `900 ${U * 0.4}px system-ui, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('👆 Toca para saltar', W / 2, H * 0.12);
      }
    },
    destroy() {
      window.removeEventListener('resize', resize);
    },
  };
}

const GAMES = { bakery, delivery, garden, dogs };

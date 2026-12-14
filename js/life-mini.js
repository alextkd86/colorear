// Mi Vida: minijuegos cortos dentro de casa (cocinar, ducha, regar, piano y jugar con la mascota).
// Cada uno dura unos segundos y da de 1 a 3 estrellas. Nunca se pierde.
import { $, el, tone, sfx, say, shuffle, NOTES } from './common.js';
import { drawAvatar } from './life-avatar.js';

let M = null;

const TITLES = {
  cook: ['🍳 ¡A cocinar!', 'Toca los ingredientes de la receta y luego remueve'],
  wash: ['🫧 ¡A la ducha!', 'Toca las manchas de barro para limpiarlas'],
  water: ['💧 ¡A regar!', 'Riega las plantas que tienen sed'],
  piano: ['🎹 ¡A tocar!', 'Escucha la melodía y repítela'],
  ball: ['⚾ ¡A jugar!', 'Toca donde quieras que vaya tu mascota y atrapa las pelotas'],
};

// opts: { av, pet: { emoji, name }, onDone(stars) }
export function openMini(kind, opts) {
  closeMini();
  const box = $('#life-mini');
  const [title, how] = TITLES[kind];
  const bar = el('span', { className: 'mini-fill' });
  const skip = el('button', { className: 'mini-skip', textContent: 'Saltar ⏭️' });
  const body = el('div', { className: 'mini-body' });
  box.replaceChildren(
    el('div', { className: 'mini-head' }, el('b', { textContent: title }), skip),
    el('div', { className: 'mini-how', textContent: how }),
    el('div', { className: 'mini-bar' }, bar),
    body,
  );
  box.hidden = false;
  say(how);
  M = { kind, opts, body, bar, t: 0, limit: 20, last: performance.now(), done: false };
  skip.onclick = () => finish(0);
  M.game = GAMES[kind](M);
  M.raf = requestAnimationFrame(loop);
}

export function closeMini() {
  if (!M) return;
  cancelAnimationFrame(M.raf);
  M.game?.destroy?.();
  M = null;
  $('#life-mini').hidden = true;
}

export const miniOpen = () => !!M;

function loop(now) {
  if (!M) return;
  M.raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - M.last) / 1000);
  M.last = now;
  if (M.done || document.hidden || !$('#rest').hidden) return;
  M.t += dt;
  M.bar.style.width = `${Math.max(0, 100 - (M.t / M.limit) * 100)}%`;
  M.game.tick?.(dt);
  if (M.t >= M.limit) M.game.timeUp ? M.game.timeUp() : finish(1);
}

function finish(stars) {
  if (!M || M.done) return;
  M.done = true;
  const { onDone } = M.opts;
  if (stars > 0) {
    const card = el('div', { className: 'mini-result' },
      el('div', { className: 'mini-stars', textContent: '⭐'.repeat(stars) + '☆'.repeat(3 - stars) }),
      el('div', { textContent: stars === 3 ? '¡Perfecto!' : stars === 2 ? '¡Muy bien!' : '¡Bien hecho!' }));
    M.body.append(card);
    if (stars === 3) sfx.win(); else sfx.good();
    say(stars === 3 ? '¡Perfecto!' : '¡Muy bien!');
    setTimeout(() => { closeMini(); onDone(stars); }, 1600);
  } else {
    closeMini();
    onDone(0);
  }
}

const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
function pop(e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
function shake(e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }

// ---------- 🍳 cocinar ----------
const RECIPES = [
  ['🍝', ['🍅', '🧀', '🧅']], ['🍲', ['🥕', '🥔', '🧅']], ['🍕', ['🍅', '🧀', '🍄']], ['🥗', ['🥬', '🍅', '🥕']],
  ['🍛', ['🍚', '🥕', '🍗']], ['🥘', ['🍚', '🐟', '🫑']], ['🍳', ['🥚', '🧀', '🍞']], ['🥞', ['🥚', '🥛', '🍓']],
];
const PANTRY = ['🍅', '🧀', '🧅', '🥕', '🥔', '🍄', '🥬', '🍚', '🍗', '🐟', '🫑', '🥚', '🍞', '🥛', '🍓', '🌽', '🥦', '🍋'];

function cook(m) {
  const [dish, need] = pickOne(RECIPES);
  const others = shuffle(PANTRY.filter((x) => !need.includes(x))).slice(0, 5);
  const st = { got: [], mistakes: 0, stirs: 0, phase: 'pick' };
  const recipe = el('div', { className: 'mc-recipe' }, el('span', { className: 'mc-dish', textContent: dish }), el('span', { textContent: '=' }),
    ...need.map((n) => el('span', { className: 'mc-need', textContent: n })));
  const pot = el('button', { className: 'mc-pot', textContent: '🍲' });
  const potIn = el('div', { className: 'mc-in' });
  const grid = el('div', { className: 'mc-grid' });
  m.body.append(recipe, el('div', { className: 'mc-potwrap' }, pot, potIn), grid);
  for (const ing of shuffle([...need, ...others])) {
    const b = el('button', { className: 'mc-ing', textContent: ing });
    b.onclick = () => {
      if (st.phase !== 'pick' || b.disabled) return;
      if (need.includes(ing) && !st.got.includes(ing)) {
        st.got.push(ing);
        b.disabled = true;
        b.classList.add('used');
        potIn.append(el('span', { textContent: ing }));
        recipe.querySelectorAll('.mc-need').forEach((x) => { if (x.textContent === ing) x.classList.add('ok'); });
        tone(600 + st.got.length * 150, 0.12, 'triangle');
        pop(pot);
        if (st.got.length === need.length) {
          st.phase = 'stir';
          m.body.querySelector('.mc-grid').classList.add('fade');
          say('¡Ahora remueve! Toca la olla');
          pot.classList.add('stir');
        }
      } else {
        st.mistakes++;
        shake(b);
        sfx.wrong();
      }
    };
    grid.append(b);
  }
  pot.onclick = () => {
    if (st.phase !== 'stir') return;
    st.stirs++;
    pop(pot);
    tone(300 + st.stirs * 60, 0.08, 'sine');
    potIn.style.transform = `rotate(${st.stirs * 40}deg)`;
    if (st.stirs >= 6) {
      st.phase = 'done';
      pot.textContent = dish;
      const stars = st.mistakes <= 1 && m.t < 15 ? 3 : st.mistakes <= 3 ? 2 : 1;
      finish(stars);
    }
  };
  return { timeUp: () => finish(1) };
}

// ---------- 🫧 ducha ----------
function wash(m) {
  const c = el('canvas', { className: 'mini-canvas' });
  m.body.append(c);
  const g = c.getContext('2d');
  const st = { spots: [], bubbles: [], left: 8, W: 0, H: 0 };
  const resize = () => {
    const r = c.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    st.W = r.width; st.H = r.height; st.dpr = dpr;
    c.width = r.width * dpr; c.height = r.height * dpr;
  };
  resize();
  const h = Math.min(st.H * 0.95, st.W * 1.6);
  const cx = st.W / 2;
  const foot = st.H * 0.97;
  // manchas por la cara, brazos, cuerpo y piernas (en unidades del personaje)
  const zones = [[-4.8, -84.8, 0.55], [4.8, -84.8, 0.55], [0, -59, 1], [-4, -66, 0.9], [4.5, -51, 0.9], [-10.4, -56, 0.6], [10.4, -53, 0.6], [-4, -30, 0.8], [4, -36, 0.8], [-4, -15, 0.7], [4.2, -20, 0.7], [0, -97.4, 0.6]];
  for (const [ux, uy, k] of shuffle(zones).slice(0, st.left)) {
    st.spots.push({ x: cx + (ux / 100) * h, y: foot + (uy / 100) * h, r: h * (0.03 + Math.random() * 0.015) * k, alive: true });
  }
  const tap = (e) => {
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    for (const s of st.spots) {
      if (s.alive && Math.hypot(x - s.x, y - s.y) < s.r + 22) {
        s.alive = false;
        st.left--;
        for (let i = 0; i < 6; i++) st.bubbles.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 50, r: 4 + Math.random() * 8, t: 0 });
        tone(900 + Math.random() * 400, 0.06, 'sine', 0, 0.08, 1400);
        if (st.left === 0) finish(m.t < 8 ? 3 : m.t < 14 ? 2 : 1);
        return;
      }
    }
  };
  c.addEventListener('pointerdown', tap);
  return {
    tick(dt) {
      const { W, H, dpr } = st;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#e0f7fa';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#b2ebf2';
      for (let i = 0; i < W / 30; i++) g.fillRect(i * 30, 0, 1, H);
      drawAvatar(g, m.opts.av, cx, foot, h, { dir: 'front', mood: st.left ? 'meh' : 'happy', mouth: st.left ? undefined : 'open' });
      for (const s of st.spots) {
        if (!s.alive) continue;
        g.fillStyle = 'rgba(121,85,72,0.85)';
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(93,64,55,0.9)';
        g.beginPath(); g.arc(s.x + s.r * 0.4, s.y - s.r * 0.2, s.r * 0.45, 0, Math.PI * 2); g.fill();
      }
      for (const b of st.bubbles) {
        b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
        g.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - b.t)})`;
        g.lineWidth = 2;
        g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke();
      }
      st.bubbles = st.bubbles.filter((b) => b.t < 1);
      // gotas de la ducha
      g.strokeStyle = 'rgba(79,195,247,0.6)';
      g.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const x = W * 0.2 + ((i * 37) % (W * 0.6));
        const y = ((m.t * 300 + i * 53) % (H * 0.5));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 12); g.stroke();
      }
    },
    destroy() { c.removeEventListener('pointerdown', tap); },
  };
}

// ---------- 💧 regar ----------
function water(m) {
  m.limit = 16;
  const grid = el('div', { className: 'mw-grid' });
  m.body.append(grid);
  const flowers = ['🌷', '🌻', '🌹', '🌼', '🌸', '🪻'];
  const pots = [];
  for (let i = 0; i < 6; i++) {
    const plant = el('span', { className: 'mw-plant', textContent: '🌱' });
    const drop = el('span', { className: 'mw-drop', textContent: '💧' });
    const b = el('button', { className: 'mw-pot' }, drop, plant, el('span', { className: 'mw-base' }));
    const p = { b, plant, drop, thirsty: false, t: 0, flower: flowers[i] };
    b.onclick = () => {
      if (!p.thirsty) { shake(b); return; }
      p.thirsty = false;
      st.count++;
      plant.textContent = p.flower;
      b.classList.remove('thirsty');
      pop(b);
      tone(1200, 0.05, 'sine', 0, 0.08, 600); tone(1000, 0.08, 'sine', 0.06, 0.08, 500);
      count.textContent = `💧 ${st.count}`;
    };
    pots.push(p);
    grid.append(b);
  }
  const count = el('div', { className: 'mw-count', textContent: '💧 0' });
  m.body.append(count);
  const st = { count: 0, next: 0.4 };
  return {
    tick(dt) {
      st.next -= dt;
      if (st.next <= 0) {
        st.next = 0.7 + Math.random() * 0.6;
        const free = pots.filter((p) => !p.thirsty);
        if (free.length) {
          const p = pickOne(free);
          p.thirsty = true;
          p.t = 0;
          p.plant.textContent = '🥀';
          p.b.classList.add('thirsty');
        }
      }
      for (const p of pots) if (p.thirsty) p.t += dt;
    },
    timeUp: () => finish(st.count >= 10 ? 3 : st.count >= 6 ? 2 : 1),
  };
}

// ---------- 🎹 piano ----------
function piano(m) {
  m.limit = 40;
  const colors = ['#ef5350', '#ffb74d', '#ffee58', '#66bb6a', '#42a5f5'];
  const notes = [NOTES[0], NOTES[2], NOTES[4], NOTES[5], NOTES[7]];
  const info = el('div', { className: 'mp-info', textContent: '👂 Escucha…' });
  const keys = el('div', { className: 'mp-keys' });
  m.body.append(info, keys);
  const st = { round: 0, seq: [], pos: 0, mistakes: 0, listening: true };
  const btns = colors.map((c, i) => {
    const b = el('button', { className: 'mp-key' });
    b.style.background = c;
    b.onclick = () => press(i);
    keys.append(b);
    return b;
  });
  const light = (i, ms = 350) => { btns[i].classList.add('lit'); tone(notes[i], ms / 1000, 'triangle', 0, 0.12); setTimeout(() => btns[i].classList.remove('lit'), ms); };
  const play = () => {
    st.listening = true;
    info.textContent = '👂 Escucha…';
    st.seq.forEach((k, j) => setTimeout(() => { if (M) light(k); }, 600 + j * 550));
    setTimeout(() => { if (!M) return; st.listening = false; st.pos = 0; info.textContent = '👆 ¡Ahora tú!'; }, 600 + st.seq.length * 550);
  };
  const newRound = () => {
    st.seq = Array.from({ length: 3 + st.round }, () => Math.floor(Math.random() * 5));
    play();
  };
  function press(i) {
    if (st.listening || !M) return;
    light(i, 250);
    if (st.seq[st.pos] === i) {
      st.pos++;
      if (st.pos === st.seq.length) {
        st.round++;
        if (st.round >= 2) { finish(st.mistakes === 0 ? 3 : st.mistakes <= 2 ? 2 : 1); return; }
        info.textContent = '🎉 ¡Muy bien! Otra más larga…';
        st.listening = true;
        setTimeout(() => M && newRound(), 900);
      }
    } else {
      st.mistakes++;
      shake(keys);
      sfx.wrong();
      if (st.mistakes >= 4) { finish(1); return; }
      st.listening = true;
      info.textContent = '🔁 Otra vez, escucha…';
      setTimeout(() => M && play(), 700);
    }
  }
  newRound();
  return { timeUp: () => finish(1) };
}

// ---------- ⚾ jugar con la mascota ----------
function ball(m) {
  m.limit = 16;
  const c = el('canvas', { className: 'mini-canvas' });
  m.body.append(c);
  const g = c.getContext('2d');
  const st = { W: 0, H: 0, dpr: 1, px: 0.5, tx: 0.5, balls: [], next: 0.5, caught: 0, hop: 0 };
  const resize = () => {
    const r = c.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    st.W = r.width; st.H = r.height; st.dpr = dpr;
    c.width = r.width * dpr; c.height = r.height * dpr;
  };
  resize();
  const tap = (e) => { const r = c.getBoundingClientRect(); st.tx = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / r.width)); };
  c.addEventListener('pointerdown', tap);
  c.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') tap(e); });
  const pet = m.opts.pet || { emoji: '🐕' };
  return {
    tick(dt) {
      const { W, H, dpr } = st;
      st.px += (st.tx - st.px) * Math.min(1, dt * 6);
      st.next -= dt;
      if (st.next <= 0) { st.next = 1 + Math.random() * 0.6; st.balls.push({ x: 0.1 + Math.random() * 0.8, y: -0.05, vy: 0.22 + Math.random() * 0.1 }); }
      for (const b of st.balls) b.y += b.vy * dt;
      for (const b of st.balls) {
        if (!b.gone && b.y > 0.78 && b.y < 0.9 && Math.abs(b.x - st.px) < 0.11) {
          b.gone = true; st.caught++; st.hop = 0.4;
          tone(900, 0.08, 'square', 0, 0.05); tone(1300, 0.1, 'square', 0.08, 0.05);
        }
        if (b.y > 1.05) b.gone = true;
      }
      st.balls = st.balls.filter((b) => !b.gone);
      st.hop = Math.max(0, st.hop - dt);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#b3e5fc'); sky.addColorStop(1, '#e1f5fe');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#9ccc65'; g.fillRect(0, H * 0.9, W, H * 0.1);
      const S = Math.min(W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${S * 0.1}px system-ui, "Apple Color Emoji", sans-serif`;
      for (const b of st.balls) g.fillText('⚾', b.x * W, b.y * H);
      g.save();
      g.translate(st.px * W, H * 0.84 - Math.sin((st.hop / 0.4) * Math.PI) * H * 0.08);
      if (st.tx > st.px) g.scale(-1, 1);
      g.font = `${S * 0.16}px system-ui, "Apple Color Emoji", sans-serif`;
      g.fillText(pet.emoji, 0, 0);
      g.restore();
      g.fillStyle = '#2b2340';
      g.font = `900 ${S * 0.07}px system-ui, sans-serif`;
      g.fillText(`⚾ ${st.caught}`, W / 2, H * 0.08);
    },
    timeUp: () => finish(st.caught >= 8 ? 3 : st.caught >= 5 ? 2 : 1),
    destroy() { c.removeEventListener('pointerdown', tap); },
  };
}

const GAMES = { cook, wash, water, piano, ball };

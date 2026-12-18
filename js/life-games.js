// Mi Vida: juegos nuevos con la mascota.
// 🎪 Enseñar trucos: la mascota hace una serie de trucos y hay que repetirla en el mismo orden
// (como «Simón dice»). Cada ronda es un truco más larga. Si se equivoca, se vuelve a enseñar: nunca se pierde.
import { $, el, tone, say } from './common.js';

export const TRICKS = [
  { id: 'sit', emoji: '🪑', name: 'Sentado', note: 523.25 },
  { id: 'paw', emoji: '🐾', name: 'La pata', note: 659.25 },
  { id: 'spin', emoji: '🔄', name: 'Vuelta', note: 783.99 },
  { id: 'jump', emoji: '🦘', name: '¡Salta!', note: 1046.5 },
];

// api: { name, emoji, sound(), small (peques), onDone(stars, mistakes), close() }
export function openTricks(api) {
  const box = $('#life-advent');
  const rounds = api.small ? 3 : 4;
  let round = 0;
  let seq = [];
  let pos = 0;
  let mistakes = 0;
  let busy = true;
  let closed = false;
  const pet = el('div', { className: 'lg-pet', textContent: api.emoji });
  const msg = el('div', { className: 'lg-msg', textContent: '' });
  const dots = el('div', { className: 'lg-dots' });
  const btns = TRICKS.map((t, i) => el('button', { className: 'lg-btn', onclick: () => press(i) }, el('span', { className: 'lg-btn-e', textContent: t.emoji }), el('span', { textContent: t.name })));
  const card = el('div', { className: 'adv-card tricks' },
    el('div', { className: 'adv-head' },
      el('div', { className: 'adv-title', textContent: `🎪 Trucos con ${api.name}` }),
      el('button', { className: 'adv-close', textContent: '✖', onclick: () => finish(true) })),
    el('div', { className: 'lg-stage' }, pet, el('div', { className: 'lg-floor' })),
    msg, dots,
    el('div', { className: 'lg-grid' }, ...btns));
  box.replaceChildren(card);
  box.hidden = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function act(i) {
    const t = TRICKS[i];
    pet.className = 'lg-pet';
    void pet.offsetWidth;
    pet.classList.add(`lg-${t.id}`);
    tone(t.note, 0.18, 'triangle');
    btns[i].classList.add('lit');
    setTimeout(() => btns[i].classList.remove('lit'), 420);
  }
  function drawDots() {
    dots.replaceChildren(...seq.map((_, i) => el('span', { className: `lg-dot ${i < pos ? 'ok' : ''}` })));
  }
  async function show() {
    busy = true;
    pos = 0;
    drawDots();
    msg.textContent = `👀 Mira lo que hace ${api.name}...`;
    await wait(700);
    for (const i of seq) {
      if (closed) return;
      act(i);
      await wait(api.small ? 1100 : 900);
    }
    if (closed) return;
    msg.textContent = '👆 ¡Ahora tú! Toca los trucos en el mismo orden';
    say('¡Ahora tú!');
    busy = false;
  }
  function next() {
    seq.push(Math.floor(Math.random() * TRICKS.length));
    if (seq.length < 1 + round) seq.push(Math.floor(Math.random() * TRICKS.length));
    show();
  }
  async function press(i) {
    if (busy || closed) return;
    act(i);
    if (i !== seq[pos]) {
      mistakes++;
      busy = true;
      pet.className = 'lg-pet lg-no';
      msg.textContent = `🤔 ¡Casi! ${api.name} lo hace otra vez`;
      say('¡Casi! Mira otra vez');
      tone(260, 0.2, 'square', 0, 0.05);
      await wait(1100);
      show();
      return;
    }
    pos++;
    drawDots();
    if (pos < seq.length) return;
    busy = true;
    round++;
    api.sound?.();
    pet.className = 'lg-pet lg-yes';
    tone(1318, 0.1, 'sine', 0.05); tone(1568, 0.16, 'sine', 0.15);
    if (round >= rounds) { msg.textContent = '🎉 ¡Lo ha aprendido!'; say(`¡Muy bien! ${api.name} ha aprendido un truco`); await wait(1300); finish(false); return; }
    msg.textContent = ['🎉 ¡Muy bien!', '⭐ ¡Genial!', '🌟 ¡Increíble!'][round % 3];
    say(msg.textContent.slice(2));
    await wait(1200);
    next();
  }
  function finish(quit) {
    if (closed) return;
    closed = true;
    box.hidden = true;
    const stars = quit ? 0 : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    api.onDone?.(stars, mistakes);
    api.close?.();
  }
  say(`¡Vamos a enseñarle trucos a ${api.name}!`);
  seq = [Math.floor(Math.random() * TRICKS.length)];
  if (!api.small) seq.push(Math.floor(Math.random() * TRICKS.length));
  show();
}

// ---------------------------------------------------------------- 🎄 decorar el árbol
export const TREE_PAL = {
  fiesta: ['#ff1744', '#ffd600', '#2979ff', '#00e676', '#ff4081'],
  oro: ['#ffd54f', '#ffb300', '#fff8e1', '#ffca28', '#ffe082'],
  rosa: ['#f48fb1', '#ce93d8', '#ffffff', '#f06292', '#e1bee7'],
  hielo: ['#81d4fa', '#e1f5fe', '#4fc3f7', '#ffffff', '#b3e5fc'],
  rojo: ['#e53935', '#ffffff', '#c62828', '#ffcdd2', '#ff5252'],
};
export const TREE_TOP = { star: '⭐', angel: '👼', heart: '💖', snow: '❄️', crown: '👑' };
export const TREE_TINSEL = { gold: '#ffd54f', silver: '#e0e0e0', pink: '#f48fb1', blue: '#4fc3f7' };

// api: { deco, onSave(deco), close() }
export function openTreeDeco(api) {
  const box = $('#life-advent');
  const d = { balls: 'fiesta', top: 'star', tinsel: 'gold', ...(api.deco || {}) };
  const cv = el('canvas', { className: 'td-cv' });
  cv.width = 240; cv.height = 260;
  let t0 = performance.now();
  let raf = 0;
  const g = cv.getContext('2d');
  function drawTree() {
    const t = (performance.now() - t0) / 1000;
    g.clearRect(0, 0, 240, 260);
    const gr = g.createRadialGradient(120, 120, 10, 120, 120, 140);
    gr.addColorStop(0, '#3949ab'); gr.addColorStop(1, '#1a237e');
    g.fillStyle = gr; g.fillRect(0, 0, 240, 260);
    g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + i); g.fillRect((i * 53) % 240, (i * 37 + t * 12) % 260, 2, 2); }
    g.globalAlpha = 1;
    g.fillStyle = '#c62828'; g.fillRect(100, 205, 40, 32);
    g.fillStyle = '#5d4037'; g.fillRect(112, 190, 16, 18);
    const tiers = [[190, 95, 70], [150, 78, 64], [112, 58, 58]];
    const pts = [];
    tiers.forEach(([by, hw, h], k) => {
      g.fillStyle = k % 2 ? '#2e7d32' : '#388e3c';
      g.beginPath(); g.moveTo(120 - hw, by); g.quadraticCurveTo(120, by + 12, 120 + hw, by); g.lineTo(120, by - h); g.closePath(); g.fill();
      for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5; pts.push([120 - hw * 0.85 + hw * 1.7 * q, by - 4 - Math.sin(q * Math.PI) * 6]); }
      for (let i = 0; i < 2; i++) pts.push([120 - hw * 0.4 + hw * 0.8 * i, by - h * 0.5]);
    });
    g.strokeStyle = TREE_TINSEL[d.tinsel]; g.lineWidth = 4;
    for (const [y0, y1, w] of [[175, 140, 70], [135, 100, 52]]) { g.beginPath(); g.moveTo(120 - w, y0); g.quadraticCurveTo(120, y0 + 14, 120 + w * 0.9, y1); g.stroke(); }
    const pal = TREE_PAL[d.balls];
    pts.forEach(([x, y], i) => {
      const lit = (Math.floor(t * 2.5) + i) % 3 !== 0;
      g.fillStyle = pal[i % pal.length];
      if (lit) { g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill();
    });
    g.font = `${36 + Math.sin(t * 4) * 3}px system-ui, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(TREE_TOP[d.top], 120, 44);
    raf = requestAnimationFrame(drawTree);
  }
  const row = (label, opts, key) => el('div', { className: 'td-row' },
    el('div', { className: 'td-lab', textContent: label }),
    el('div', { className: 'td-opts' }, ...opts.map(([id, view]) => {
      const b = el('button', { className: `td-opt ${d[key] === id ? 'on' : ''}`, onclick: () => {
        d[key] = id;
        tone(880 + Math.random() * 400, 0.08, 'triangle');
        b.parentNode.querySelectorAll('.td-opt').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
      } });
      if (typeof view === 'string' && view[0] === '#') b.style.background = view;
      else if (Array.isArray(view)) b.style.background = `conic-gradient(${view.map((c, i) => `${c} ${i * 72}deg ${(i + 1) * 72}deg`).join(',')})`;
      else b.textContent = view;
      return b;
    })));
  box.replaceChildren(el('div', { className: 'adv-card tdeco' },
    el('div', { className: 'adv-head' },
      el('div', { className: 'adv-title', textContent: '🎄 Decora tu árbol' }),
      el('button', { className: 'adv-close', textContent: '✖', onclick: () => done(false) })),
    el('div', { className: 'td-body' }, cv,
      el('div', { className: 'td-side' },
        row('🔴 Bolas', Object.entries(TREE_PAL), 'balls'),
        row('⭐ Punta', Object.entries(TREE_TOP), 'top'),
        row('✨ Espumillón', Object.entries(TREE_TINSEL), 'tinsel'),
        el('button', { className: 'big-btn td-ok', textContent: '✅ ¡Así me gusta!', onclick: () => done(true) })))));
  box.hidden = false;
  drawTree();
  say('¡Decora tu árbol de Navidad!');
  function done(ok) {
    cancelAnimationFrame(raf);
    box.hidden = true;
    if (ok) api.onSave?.({ ...d });
    api.close?.();
  }
}

// ---------------------------------------------------------------- 📖 cuentos para dormir
export const STORIES = [
  { id: 'osito', title: 'El osito que no tenía sueño', pages: [
    ['🐻🌙', 'Había una vez un osito que no tenía nada de sueño. —¡Quiero jugar más! —decía.'],
    ['🦉🌳', 'Fue a ver al búho, que le dijo: —Mira las estrellas. Cada una te desea buenas noches.'],
    ['⭐✨⭐', 'El osito contó las estrellas: una, dos, tres... cuatro... cinco...'],
    ['🐻💤', 'Y antes de llegar a diez, se quedó dormido con una sonrisa. Fin.'],
  ] },
  { id: 'nube', title: 'La nube que quería ser almohada', pages: [
    ['☁️🌈', 'Una nube pequeñita y blandita flotaba muy alto en el cielo.'],
    ['☁️👀🏠', 'Desde arriba veía a los niños que se iban a dormir, abrazados a sus almohadas.'],
    ['☁️🛏️', '—¡Yo también quiero ser una almohada! —dijo. Y bajó despacito hasta una ventana.'],
    ['😴☁️', 'Esa noche, un niño durmió sobre la almohada más suave del mundo. Fin.'],
  ] },
  { id: 'dragon', title: 'El dragón que tenía miedo a la oscuridad', pages: [
    ['🐉🏰', 'En un castillo vivía un dragón grande, verde y muy simpático.'],
    ['🐉🌑😟', 'Pero cuando se apagaban las luces... ¡le daba un poquito de miedo!'],
    ['🐉🔥🕯️', 'Entonces sopló flojito y encendió una vela con su fuego. ¡Qué luz tan bonita!'],
    ['🐉💤🕯️', 'Desde entonces, el dragón duerme feliz con su lucecita. Fin.'],
  ] },
  { id: 'luna', title: 'La luna y el conejito', pages: [
    ['🐰🌕', 'Un conejito miraba la luna redonda y brillante.'],
    ['🐰🥕🌕', '—Luna, ¿quieres una zanahoria? —le preguntó. La luna le guiñó un ojo.'],
    ['🌙🐰', 'Cada noche, la luna se hacía más pequeñita... ¡como si se comiera la zanahoria!'],
    ['🐰💤🌙', 'Y el conejito se dormía pensando: «mañana le llevo otra». Fin.'],
  ] },
  { id: 'pez', title: 'El pececito que buscaba un tesoro', pages: [
    ['🐠🌊', 'Un pececito de colores quería encontrar un tesoro en el fondo del mar.'],
    ['🐠🐙', 'El pulpo le dijo: —El mejor tesoro está más cerca de lo que crees.'],
    ['🐠🐟🐟🐟', 'El pececito volvió a casa... y allí estaban sus amigos esperándole.'],
    ['🐠💖💤', '—¡Mis amigos son mi tesoro! —dijo. Y se durmió entre corales. Fin.'],
  ] },
  { id: 'estrella', title: 'La estrella que se cayó del cielo', pages: [
    ['⭐💫', 'Una noche, una estrellita resbaló y se cayó del cielo.'],
    ['⭐🌲🦔', 'Cayó en el bosque, donde un erizo la encontró brillando entre las hojas.'],
    ['🦔⭐🎈', 'El erizo la ató a un globo y la estrellita subió, subió... ¡hasta su sitio!'],
    ['⭐😊🌌', 'Desde allí, cada noche brilla un poquito más para dar las gracias. Fin.'],
  ] },
];

// api: { read: [ids], onEnd(id), close() }
export function openStory(api) {
  const box = $('#life-advent');
  const unread = STORIES.filter((s) => !api.read?.includes(s.id));
  const st = (unread.length ? unread : STORIES)[Math.floor(Math.random() * (unread.length || STORIES.length))];
  let p = 0;
  let closed = false;
  const scene = el('div', { className: 'stq-scene' });
  const text = el('div', { className: 'stq-text' });
  const num = el('div', { className: 'stq-num' });
  const prev = el('button', { className: 'stq-nav', textContent: '◀', onclick: () => go(p - 1) });
  const next = el('button', { className: 'stq-nav', textContent: '▶', onclick: () => go(p + 1) });
  function go(i) {
    if (closed) return;
    if (i >= st.pages.length) { end(); return; }
    p = Math.max(0, i);
    const [e, t] = st.pages[p];
    scene.textContent = e;
    scene.className = 'stq-scene';
    void scene.offsetWidth;
    scene.classList.add('in');
    text.textContent = t;
    num.textContent = `${p + 1} / ${st.pages.length}`;
    prev.disabled = p === 0;
    next.textContent = p === st.pages.length - 1 ? '😴' : '▶';
    say(t.replace(/—/g, ''));
    tone(523 + p * 110, 0.12, 'sine', 0, 0.04);
  }
  function end() {
    closed = true;
    box.hidden = true;
    api.onEnd?.(st.id);
    api.close?.();
  }
  box.replaceChildren(el('div', { className: 'adv-card story' },
    el('div', { className: 'adv-head' },
      el('div', { className: 'adv-title', textContent: `📖 ${st.title}` }),
      el('button', { className: 'adv-close', textContent: '✖', onclick: () => { closed = true; box.hidden = true; api.close?.(); } })),
    scene, text,
    el('div', { className: 'stq-bar' }, prev, num, next)));
  box.hidden = false;
  go(0);
}

// ---------------------------------------------------------------- ⛄ guerra de bolas de nieve (o globos de agua)
// Asoman amigos detrás de los muñecos de nieve (o arbustos); se toca para lanzarles una bola. Nadie se hace daño:
// al darles se ríen. A veces te tiran una a ti y la pantalla se llena de nieve.
// api: { winter, small, friend (nombre o null), onEnd(score, stars), close() }
export function openSnowFight(api) {
  const box = $('#life-advent');
  const W = 360; const H = 240;
  const cv = el('canvas', { className: 'sf-cv' });
  cv.width = W * 2; cv.height = H * 2;
  const g = cv.getContext('2d');
  g.scale(2, 2);
  const hud = el('div', { className: 'sf-hud' });
  const winter = api.winter;
  const TIME = api.small ? 25 : 30;
  const holes = [[70, 150], [180, 140], [290, 150], [120, 205], [240, 205]];
  const KIDS = ['🧒', '👧', '👦', '🧑', '👩‍🦰', '🧔'];
  const pops = holes.map(() => ({ on: false, t: 0, up: 0, who: '🧒', hit: 0, bonus: false }));
  const balls = [];
  let score = 0;
  let left = TIME;
  let last = performance.now();
  let nextPop = 0.6;
  let splat = 0;
  let nextThrow = 5 + Math.random() * 3;
  let raf = 0;
  let over = false;
  const FS = '"Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif';
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!over) {
      left -= dt;
      nextPop -= dt;
      if (nextPop <= 0) {
        const free = pops.filter((q) => !q.on);
        if (free.length) {
          const q = free[Math.floor(Math.random() * free.length)];
          Object.assign(q, { on: true, t: 0, up: (api.small ? 1.9 : 1.4) - Math.min(0.6, (TIME - left) * 0.015), who: Math.random() < 0.12 ? (winter ? '🐧' : '🐸') : KIDS[Math.floor(Math.random() * KIDS.length)], hit: 0 });
          q.bonus = q.who === '🐧' || q.who === '🐸';
        }
        nextPop = (api.small ? 0.9 : 0.65) * (0.7 + Math.random() * 0.6);
      }
      nextThrow -= dt;
      if (nextThrow <= 0) { splat = 1.3; nextThrow = 6 + Math.random() * 4; tone(200, 0.15, 'sine', 0, 0.06); say(winter ? '¡Plaf!' : '¡Splash!'); }
      if (left <= 0) end();
    }
    for (const q of pops) if (q.on) { q.t += dt; if (q.hit) q.hit += dt; if ((q.hit && q.hit > 0.6) || (!q.hit && q.t > q.up)) q.on = false; }
    for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.k += dt / 0.22; if (b.k >= 1) { balls.splice(i, 1); b.done?.(); } }
    splat = Math.max(0, splat - dt);
    draw();
    hud.textContent = `${winter ? '⛄' : '💦'} ${score}   ⏱️ ${Math.max(0, Math.ceil(left))}`;
    if (!over || balls.length) raf = requestAnimationFrame(frame);
  }
  function draw() {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, winter ? '#b3e5fc' : '#81d4fa'); sky.addColorStop(1, winter ? '#e3f2fd' : '#e1f5fe');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = winter ? '#ffffff' : '#9ccc65';
    g.beginPath(); g.moveTo(0, 110); g.quadraticCurveTo(90, 90, 180, 108); g.quadraticCurveTo(270, 124, 360, 100); g.lineTo(360, 240); g.lineTo(0, 240); g.fill();
    g.fillStyle = winter ? '#eceff1' : '#8bc34a'; g.fillRect(0, 175, W, 65);
    if (winter) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 97 + last / 30) % W, (i * 53 + last / 12) % H, 2, 2); }
    holes.forEach(([x, y], i) => {
      const q = pops[i];
      if (q.on) {
        const k = q.hit ? 1 : Math.min(1, q.t / 0.18, (q.up - q.t) / 0.18);
        g.font = `40px ${FS}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.fillText(q.hit ? (q.bonus ? '🤩' : '😆') : q.who, x, y - 14 - k * 26 + 30);
        if (q.hit) { g.font = `bold 16px system-ui`; g.fillStyle = '#e91e63'; g.fillText(q.bonus ? '+3' : '+1', x + 24, y - 56 - q.hit * 20); }
      }
      // muñeco de nieve o arbusto delante (tapa al que se esconde)
      if (winter) {
        g.fillStyle = '#ffffff'; g.strokeStyle = '#b0bec5'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(x, y + 4, 40, 22, 0, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(x, y - 14, 30, 14, 0, Math.PI, 0); g.fill();
      } else {
        g.fillStyle = '#43a047'; for (const [dx, r] of [[-22, 20], [0, 25], [22, 20]]) { g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill(); }
        g.fillStyle = '#e91e63'; for (const dx of [-18, 6, 20]) { g.beginPath(); g.arc(x + dx, y - 10, 3, 0, 7); g.fill(); }
      }
    });
    for (const b of balls) {
      const x = W / 2 + (b.x - W / 2) * b.k; const y = H + 10 + (b.y - H - 10) * b.k - Math.sin(b.k * Math.PI) * 50;
      g.fillStyle = winter ? '#ffffff' : '#4fc3f7'; g.strokeStyle = winter ? '#90a4ae' : '#0288d1'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(x, y, 9 - b.k * 3, 0, 7); g.fill(); g.stroke();
    }
    if (splat > 0) {
      g.globalAlpha = Math.min(1, splat);
      g.fillStyle = winter ? '#ffffff' : 'rgba(79,195,247,0.8)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(150 + Math.cos(i * 0.7) * 50, 110 + Math.sin(i * 1.3) * 40, 26 + (i % 3) * 8, 0, 7); g.fill(); }
      g.font = 'bold 26px system-ui'; g.fillStyle = winter ? '#90a4ae' : '#01579b'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(winter ? '¡PLAF!' : '¡SPLASH!', 160, 110);
      g.globalAlpha = 1;
    }
  }
  cv.addEventListener('pointerdown', (e) => {
    if (over) return;
    const r = cv.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W; const py = ((e.clientY - r.top) / r.height) * H;
    if (splat > 0) { splat = Math.max(0, splat - 0.6); tone(900, 0.04, 'triangle'); return; }
    let best = -1; let bd = 1e9;
    holes.forEach(([x, y], i) => { const q = pops[i]; if (!q.on || q.hit) return; const d = Math.hypot(px - x, py - (y - 40)); if (d < bd) { bd = d; best = i; } });
    const tx = best >= 0 && bd < 60 ? holes[best][0] : px; const ty = best >= 0 && bd < 60 ? holes[best][1] - 40 : py;
    tone(500, 0.05, 'triangle');
    const q = best >= 0 && bd < 60 ? pops[best] : null;
    balls.push({ x: tx, y: ty, k: 0, done: () => {
      if (q && q.on && !q.hit) { q.hit = 0.001; score += q.bonus ? 3 : 1; tone(q.bonus ? 1318 : 1046, 0.08, 'triangle'); tone(1568, 0.1, 'triangle', 0.06); }
    } });
  });
  function end() {
    over = true;
    const goals = api.small ? [5, 9, 13] : [8, 14, 20];
    const stars = score >= goals[2] ? 3 : score >= goals[1] ? 2 : score >= goals[0] ? 1 : 1;
    setTimeout(() => {
      cancelAnimationFrame(raf);
      box.hidden = true;
      api.onEnd?.(score, stars);
      api.close?.();
    }, 900);
    say(`¡Se acabó! Has dado ${score} veces`);
  }
  box.replaceChildren(el('div', { className: 'adv-card snow' },
    el('div', { className: 'adv-head' },
      el('div', { className: 'adv-title', textContent: winter ? `⛄ Guerra de bolas de nieve${api.friend ? ` con ${api.friend}` : ''}` : `💦 Globos de agua${api.friend ? ` con ${api.friend}` : ''}` }),
      el('button', { className: 'adv-close', textContent: '✖', onclick: () => { over = true; cancelAnimationFrame(raf); box.hidden = true; api.close?.(); } })),
    hud, cv,
    el('div', { className: 'adv-sub', textContent: '👆 Toca a los que asoman para darles. ¡El pingüino vale 3!'.replace('pingüino', winter ? 'pingüino' : 'sapito') })));
  box.hidden = false;
  say(winter ? '¡Guerra de bolas de nieve!' : '¡Guerra de globos de agua!');
  raf = requestAnimationFrame(frame);
}

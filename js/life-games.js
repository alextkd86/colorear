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

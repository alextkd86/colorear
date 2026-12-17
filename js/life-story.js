// Mi Vida: «Mi historia». Un camino de capítulos; cada uno tiene 3 metas y un gran premio.
import { $, el, tone, say } from './common.js';
import { skillLevel } from './life-town.js';
import { stickerCount } from './life-stickers.js';
import * as AV from './life-avatar.js';

// Meta: { ev, n } cuenta cosas hechas durante el capítulo; { check } mira cómo está la partida.
// reward: monedas y un regalo (mueble, ropa, pegatina o comida de mascota).
export const CHAPTERS = [
  {
    emoji: '🏠', name: 'Mi casa nueva',
    story: '¡Bienvenido a tu nueva casa! Lo primero es cuidarse: comer, estar limpio y descansar.',
    goals: [
      { id: 'cook', emoji: '🍝', text: 'Cocina un plato', ev: 'cook', n: 1 },
      { id: 'wash', emoji: '🚿', text: 'Dúchate o báñate', ev: 'wash', n: 1 },
      { id: 'sleepbed', emoji: '😴', text: 'Duerme en tu cama', check: (S) => !!S.goals.sleepbed },
    ],
    reward: { money: 50, item: 'floorlamp', text: '50 🪙 y una lámpara' },
  },
  {
    emoji: '👫', name: 'Nuevos amigos',
    story: 'En el barrio vive gente muy simpática. ¡Vamos a hacer amigos!',
    goals: [
      { id: 'park', emoji: '🌳', text: 'Ve al parque', ev: 'park', n: 1 },
      { id: 'call', emoji: '📱', text: 'Llama a un amigo', ev: 'call', n: 1 },
      { id: 'visit', emoji: '🏠', text: 'Invita a un amigo a casa', ev: 'visit', n: 1 },
    ],
    reward: { money: 80, cloth: { girl: 'acc:tiara', boy: 'acc:sombrero' }, text: '80 🪙 y ropa especial' },
  },
  {
    emoji: '💼', name: 'Mi primer trabajo',
    story: 'Para comprar cosas bonitas hay que trabajar. ¡Elige el trabajo que más te guste!',
    goals: [
      { id: 'work', emoji: '💼', text: 'Trabaja 2 veces', ev: 'work', n: 2 },
      { id: 'money300', emoji: '🪙', text: 'Junta 300 monedas', check: (S) => S.money >= 300 },
      { id: 'buy', emoji: '🛍️', text: 'Compra algo en la tienda', ev: 'buy', n: 1 },
    ],
    reward: { money: 100, item: 'easel', text: '100 🪙 y un caballete para pintar' },
  },
  {
    emoji: '🐾', name: 'Un amigo peludo',
    story: 'Una casa es más alegre con una mascota. ¿Cuál te gusta más?',
    goals: [
      { id: 'havepet', emoji: '🐶', text: 'Adopta una mascota', check: (S) => (S.pets?.length || 0) > 0 },
      { id: 'pet', emoji: '⚾', text: 'Juega con tu mascota 3 veces', ev: 'pet', n: 3 },
      { id: 'star3', emoji: '⭐', text: 'Saca 3 estrellas en un minijuego', ev: 'star3', n: 1 },
    ],
    reward: { money: 120, petfood: 10, sticker: 'animales', text: '120 🪙, comida de mascota y una pegatina' },
  },
  {
    emoji: '🏫', name: '¡Al cole!',
    story: 'En el colegio se aprenden un montón de cosas. ¡A estudiar y a jugar en el recreo!',
    goals: [
      { id: 'class', emoji: '📐', text: 'Ve a 2 clases del colegio', ev: 'class', n: 2 },
      { id: 'read', emoji: '📖', text: 'Lee un libro en casa', ev: 'read', n: 1 },
      { id: 'skill2', emoji: '🌟', text: 'Sube una habilidad a nivel 2', check: (S) => Object.values(S.skills || {}).some((xp) => skillLevel(xp) >= 2) },
    ],
    reward: { money: 150, item: 'telescope', text: '150 🪙 y un telescopio' },
  },
  {
    emoji: '🌱', name: 'El huerto',
    story: 'Las verduras más ricas son las que cultivas tú. ¡Planta, riega y cocina!',
    goals: [
      { id: 'harvest', emoji: '🧺', text: 'Recoge 2 cosechas en Mi huerto', ev: 'harvest', n: 2 },
      { id: 'recipe', emoji: '📖', text: 'Cocina una receta del huerto', ev: 'recipe', n: 1 },
      { id: 'water', emoji: '💧', text: 'Riega las plantas de casa', ev: 'water', n: 1 },
    ],
    reward: { money: 150, item: 'flowerbed', sticker: 'ricos', text: '150 🪙, un jardín de flores y una pegatina' },
  },
  {
    emoji: '👶', name: 'La familia crece',
    story: 'La cigüeña está buscando una casa con mucho cariño. ¿Será la tuya?',
    goals: [
      { id: 'baby', emoji: '🐦', text: 'Recibe a tu hermanito (📱 cigüeña)', check: (S) => !!S.baby },
      { id: 'babycare', emoji: '🍼', text: 'Cuida al peque 5 veces', ev: 'baby', n: 5 },
      { id: 'party', emoji: '🎉', text: 'Haz una fiesta en casa', check: (S) => !!S.goals.party },
    ],
    reward: { money: 200, item: 'teddy', text: '200 🪙 y un osito gigante' },
  },
  {
    emoji: '🏖️', name: '¡De excursión!',
    story: 'Hoy toca salir: el mar, los animales y una peli con palomitas.',
    goals: [
      { id: 'beach', emoji: '🏖️', text: 'Ve a la playa', ev: 'beach', n: 1 },
      { id: 'zoo', emoji: '🦁', text: 'Visita el zoo', ev: 'zoo', n: 1 },
      { id: 'cinema', emoji: '🎬', text: 'Ve al cine', ev: 'cinema', n: 1 },
    ],
    reward: { money: 250, cloth: { girl: 'acc:corona', boy: 'acc:corona' }, sticker: 'aventura', text: '250 🪙, una corona y una pegatina' },
  },
  {
    emoji: '🏡', name: 'Una casa más grande',
    story: 'La familia crece y hace falta más sitio. ¡A por una casa más grande!',
    goals: [
      { id: 'newhouse', emoji: '🏡', text: 'Múdate a una casa más grande', check: (S) => !!S.goals.newhouse },
      { id: 'bestfriend', emoji: '💖', text: 'Ten un mejor amigo', check: (S) => !!S.goals.bestfriend },
      { id: 'decor', emoji: '🛠️', text: 'Cambia 3 muebles de sitio', ev: 'decor', n: 3 },
    ],
    reward: { money: 400, item: 'piano', text: '400 🪙 y un piano' },
  },
  {
    emoji: '👑', name: '¡La estrella del barrio!',
    story: 'Todo el barrio habla de ti. ¡Último capítulo: demuestra que eres una estrella!',
    goals: [
      { id: 'lvl10', emoji: '⭐', text: 'Llega al nivel 10', check: (S) => (S.lvl || 1) >= 10 },
      { id: 'stickers20', emoji: '🌟', text: 'Consigue 20 pegatinas', check: (S) => stickerCount(S) >= 20 },
      { id: 'recipes4', emoji: '👩‍🍳', text: 'Cocina 4 recetas distintas', check: (S) => Object.keys(S.veg?.book || {}).length >= 4 },
    ],
    reward: { money: 1000, item: 'throne', sticker: 'magia', text: '1000 🪙, un trono y una pegatina' },
  },
  {
    emoji: '🏰', name: 'El Reino mágico',
    story: 'Una carroza dorada te espera en el barrio. ¡En el Reino mágico hay un baile en el castillo!',
    goals: [
      { id: 'design', emoji: '👗', text: 'Diseña tu ropa de gala en el Taller', ev: 'design', n: 1 },
      { id: 'ball', emoji: '💃', text: 'Baila en el baile real', ev: 'ball', n: 1 },
      { id: 'ride', emoji: '🦄', text: 'Vuela en unicornio o en dragón', ev: 'ride', n: 1 },
    ],
    reward: { money: 300, item: 'bedroyal', sticker: 'reino', text: '300 🪙, una cama de princesa y una pegatina' },
  },
  {
    emoji: '👠', name: '¡Estrella de la moda!',
    story: 'En el barrio han abierto un Salón de belleza y un Taller de tartas. ¡Hoy hay un gran desfile!',
    goals: [
      { id: 'cake', emoji: '🎂', text: 'Decora una tarta en el Taller de tartas', ev: 'cake', n: 1 },
      { id: 'makeover', emoji: '💇', text: 'Cámbiate el look en el Salón de belleza', ev: 'makeover', n: 1 },
      { id: 'runway', emoji: '👠', text: 'Desfila en la pasarela', ev: 'runway', n: 1 },
    ],
    reward: { money: 350, cloth: { girl: 'top:princesa', boy: 'top:superheroe' }, sticker: 'estilo', text: '350 🪙, un disfraz y una pegatina' },
  },
];

export function storyInit(S) {
  if (!S.story) S.story = { ch: 0, prog: {}, notified: false };
  if (!S.story.prog) S.story.prog = {};
  return S.story;
}
export const storyOver = (S) => (S.story?.ch ?? 0) >= CHAPTERS.length;

// Cuenta una cosa hecha (cocinar, ir al parque...) si el capítulo actual la pide.
export function storyEv(S, name, n = 1) {
  const st = storyInit(S);
  const c = CHAPTERS[st.ch];
  if (!c) return false;
  let hit = false;
  for (const g of c.goals) if (g.ev === name) { st.prog[g.id] = Math.min(g.n, (st.prog[g.id] || 0) + n); hit = true; }
  return hit;
}

export function goalState(g, S) {
  const st = storyInit(S);
  if (g.check) {
    if (g.check(S)) st.prog[g.id] = 1; // una vez conseguido, se queda
    return { done: !!st.prog[g.id], have: st.prog[g.id] ? 1 : 0, need: 1 };
  }
  const have = st.prog[g.id] || 0;
  return { done: have >= g.n, have, need: g.n };
}
export function chapterReady(S) {
  const c = CHAPTERS[storyInit(S).ch];
  return !!c && c.goals.every((g) => goalState(g, S).done);
}
export function storyChip(S) {
  const st = storyInit(S);
  if (storyOver(S)) return '📜 ⭐';
  const c = CHAPTERS[st.ch];
  const n = c.goals.filter((g) => goalState(g, S).done).length;
  return chapterReady(S) ? '📜 🎁' : `📜 ${n}/3`;
}

// ---------- pantalla del camino ----------
let O = null;
export function closeStory() {
  if (!O) return;
  $('#life-story').hidden = true;
  O.onClose?.();
  O = null;
}

// api: { S, claim(): Promise, onClose() }
export function openStory(api) {
  O = api;
  const S = api.S;
  const st = storyInit(S);
  const box = $('#life-story');
  box.hidden = false;
  const close = el('button', { className: 'ls-close', textContent: '✖', ariaLabel: 'Cerrar' });
  close.onclick = () => { tone(600, 0.06, 'triangle'); closeStory(); };
  const map = el('div', { className: 'ls-map' });
  const card = el('div', { className: 'ls-card' });
  box.replaceChildren(
    el('div', { className: 'ls-head' }, el('b', { textContent: `📜 La historia de ${S.av.name}` }), el('span', { className: 'ls-count', textContent: `${Math.min(st.ch, CHAPTERS.length)} de ${CHAPTERS.length} capítulos` }), close),
    el('div', { className: 'ls-body' }, map, card),
  );
  // camino en zigzag: primer capítulo arriba
  const STEP = 110;
  const H = CHAPTERS.length * STEP + 80;
  const pos = CHAPTERS.map((_, i) => [50 + Math.sin(i * 1.25) * 30, 60 + i * STEP]);
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'ls-path');
  svg.setAttribute('viewBox', `0 0 100 ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.height = `${H}px`;
  const d = (from, to) => {
    let s = '';
    for (let i = from; i <= to; i++) {
      const [x, y] = pos[i];
      if (i === from) s += `M ${x} ${y}`;
      else { const [px, py] = pos[i - 1]; s += ` C ${px} ${py + STEP / 2} ${x} ${y - STEP / 2} ${x} ${y}`; }
    }
    return s;
  };
  const road = document.createElementNS(svgNS, 'path');
  road.setAttribute('d', d(0, CHAPTERS.length - 1));
  road.setAttribute('class', 'ls-road');
  svg.append(road);
  const doneTo = Math.min(st.ch, CHAPTERS.length - 1);
  if (doneTo > 0) {
    const gold = document.createElementNS(svgNS, 'path');
    gold.setAttribute('d', d(0, doneTo));
    gold.setAttribute('class', 'ls-road done');
    svg.append(gold);
  }
  const inner = el('div', { className: 'ls-inner' });
  inner.style.height = `${H}px`;
  inner.append(svg);
  // adornos a los lados
  const deco = ['🌳', '🌷', '🌻', '🍄', '🌲', '🦋', '🌼', '🐞', '🌳', '🌸', '🦄'];
  for (let i = 0; i < CHAPTERS.length; i++) {
    const e = el('span', { className: 'ls-deco', textContent: deco[i % deco.length] });
    e.style.left = `${pos[i][0] > 50 ? 10 : 82}%`;
    e.style.top = `${pos[i][1] + 20}px`;
    inner.append(e);
  }
  let sel = Math.min(st.ch, CHAPTERS.length - 1);
  const nodes = CHAPTERS.map((c, i) => {
    const state = i < st.ch ? 'done' : i === st.ch ? (chapterReady(S) ? 'ready' : 'now') : 'locked';
    const b = el('button', { className: `ls-node ${state}` },
      el('span', { className: 'ls-emoji', textContent: state === 'locked' ? '🔒' : c.emoji }),
      el('span', { className: 'ls-num', textContent: String(i + 1) }),
      state === 'done' ? el('span', { className: 'ls-badge', textContent: '⭐' }) : state === 'ready' ? el('span', { className: 'ls-badge bounce', textContent: '🎁' }) : '');
    b.style.left = `${pos[i][0]}%`;
    b.style.top = `${pos[i][1]}px`;
    b.onclick = () => { sel = i; tone(700 + i * 40, 0.06, 'triangle'); renderCard(); nodes.forEach((n, k) => n.classList.toggle('sel', k === sel)); };
    inner.append(b);
    return b;
  });
  nodes[sel]?.classList.add('sel');
  // tu personaje junto al capítulo en el que estás
  if (!storyOver(S)) {
    const cv = el('canvas', { className: 'ls-me' });
    cv.width = 120; cv.height = 120;
    AV.drawHead(cv.getContext('2d'), S.av, 60, 66, 40, { eyesClosed: false });
    cv.style.left = pos[st.ch][0] > 50 ? `calc(${pos[st.ch][0]}% - 100px)` : `calc(${pos[st.ch][0]}% + 38px)`;
    cv.style.top = `${pos[st.ch][1] - 34}px`;
    inner.append(cv);
  }
  map.append(inner);

  function renderCard() {
    const c = CHAPTERS[sel];
    const i = sel;
    const locked = i > st.ch;
    const done = i < st.ch;
    const rows = c.goals.map((g) => {
      const gs = done ? { done: true, have: 1, need: 1 } : locked ? { done: false, have: 0, need: g.n || 1 } : goalState(g, S);
      return el('div', { className: `ls-goal ${gs.done ? 'ok' : ''}` },
        el('span', { className: 'ls-check', textContent: gs.done ? '✅' : '⬜' }),
        el('span', { className: 'ls-gemoji', textContent: g.emoji }),
        el('span', { className: 'ls-gtext', textContent: g.text }),
        gs.need > 1 && !gs.done ? el('span', { className: 'ls-gprog', textContent: `${gs.have}/${gs.need}` }) : '');
    });
    const kids = [
      el('div', { className: 'ls-ctitle', textContent: `${locked ? '🔒' : c.emoji} Capítulo ${i + 1}: ${c.name}` }),
      el('p', { className: 'ls-story', textContent: locked ? 'Termina los capítulos de antes para descubrir esta parte de la historia.' : c.story }),
      ...(locked ? [] : rows),
      el('div', { className: 'ls-reward', textContent: `🎁 Premio: ${c.reward.text}` }),
    ];
    if (i === st.ch && chapterReady(S)) {
      const b = el('button', { className: 'big-btn primary ls-claim', textContent: '🎁 ¡Recoger el premio!' });
      b.onclick = async () => {
        b.disabled = true;
        await api.claim();
        if (O) openStory(api); // se vuelve a dibujar con el capítulo nuevo
      };
      kids.push(b);
    } else if (done) kids.push(el('div', { className: 'ls-done', textContent: '⭐ ¡Capítulo terminado!' }));
    if (storyOver(S) && i === CHAPTERS.length - 1) kids.push(el('div', { className: 'ls-done', textContent: '👑 ¡Has terminado toda la historia! ¡Eres la estrella del barrio!' }));
    card.replaceChildren(...kids);
    if (!locked && i === st.ch) say(`Capítulo ${i + 1}. ${c.name}.`);
  }
  renderCard();
  // que se vea el capítulo actual
  requestAnimationFrame(() => { map.scrollTop = Math.max(0, pos[sel][1] - map.clientHeight / 2); });
}

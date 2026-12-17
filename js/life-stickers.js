// Mi Vida: álbum de pegatinas. Se ganan con misiones, minijuegos, sorpresas y en Navidad.
import { $, el, tone, say } from './common.js';

export const STICKER_GROUPS = [['animales', '🐾 Animales'], ['magia', '✨ Magia'], ['reino', '👑 Reino mágico'], ['aventura', '🚀 Aventura'], ['ricos', '🍦 Cosas ricas'], ['estilo', '💄 Moda y dulces'], ['navidad', '🎄 Navidad']];
export const STICKERS = [
  ['perro', '🐶', 'Perrito', 'animales'], ['gato', '🐱', 'Gatito', 'animales'], ['conejo', '🐰', 'Conejo', 'animales'], ['panda', '🐼', 'Panda', 'animales'],
  ['leon', '🦁', 'León', 'animales'], ['koala', '🐨', 'Koala', 'animales'], ['pinguino', '🐧', 'Pingüino', 'animales'], ['zorro', '🦊', 'Zorro', 'animales'],
  ['tortuga', '🐢', 'Tortuga', 'animales'], ['pulpo', '🐙', 'Pulpo', 'animales'], ['delfin', '🐬', 'Delfín', 'animales'], ['mariposa', '🦋', 'Mariposa', 'animales'],
  ['unicornio', '🦄', 'Unicornio', 'magia'], ['dragon', '🐉', 'Dragón', 'magia'], ['hada', '🧚', 'Hada', 'magia'], ['castillo', '🏰', 'Castillo', 'magia'],
  ['corona', '👑', 'Corona', 'magia'], ['varita', '🪄', 'Varita mágica', 'magia'], ['arcoiris', '🌈', 'Arcoíris', 'magia'], ['estrella', '🌟', 'Estrella brillante', 'magia'],
  ['princesa', '👸', 'Princesa', 'reino'], ['principe', '🤴', 'Príncipe', 'reino'], ['vestidogala', '👗', 'Vestido de gala', 'reino'], ['zapatos', '👠', 'Zapatos de baile', 'reino'],
  ['anillo', '💍', 'Anillo brillante', 'reino'], ['cisne', '🦢', 'Cisne', 'reino'], ['espejo', '🪞', 'Espejo mágico', 'reino'], ['violin', '🎻', 'Violín del baile', 'reino'],
  ['cohete', '🚀', 'Cohete', 'aventura'], ['planeta', '🪐', 'Planeta', 'aventura'], ['robot', '🤖', 'Robot', 'aventura'], ['dino', '🦖', 'Dinosaurio', 'aventura'],
  ['coche', '🏎️', 'Coche de carreras', 'aventura'], ['volcan', '🌋', 'Volcán', 'aventura'], ['diamante', '💎', 'Diamante', 'aventura'], ['ancla', '⚓', 'Barco pirata', 'aventura'],
  ['helado', '🍦', 'Helado', 'ricos'], ['donut', '🍩', 'Donut', 'ricos'], ['pizza', '🍕', 'Pizza', 'ricos'], ['fresa', '🍓', 'Fresa', 'ricos'],
  ['tarta', '🎂', 'Tarta', 'ricos'], ['piruleta', '🍭', 'Piruleta', 'ricos'],
  ['cupcake', '🧁', 'Cupcake', 'estilo'], ['pastel', '🍰', 'Trozo de tarta', 'estilo'], ['pintalabios', '💄', 'Pintalabios', 'estilo'], ['unas', '💅', 'Uñas pintadas', 'estilo'],
  ['bolso', '👜', 'Bolso', 'estilo'], ['gafassol', '🕶️', 'Gafas de sol', 'estilo'], ['pamela', '👒', 'Pamela', 'estilo'], ['trofeo', '🏆', 'Trofeo de moda', 'estilo'],
  ['arbol', '🎄', 'Árbol de Navidad', 'navidad'], ['papanoel', '🎅', 'Papá Noel', 'navidad'], ['muneco', '⛄', 'Muñeco de nieve', 'navidad'], ['reno', '🦌', 'Reno', 'navidad'],
  ['regalo', '🎁', 'Regalo', 'navidad'], ['campana', '🔔', 'Campana', 'navidad'], ['copo', '❄️', 'Copo de nieve', 'navidad'], ['calcetin', '🧦', 'Calcetín', 'navidad'],
];

export const stickerCount = (S) => Object.keys(S.stickers || {}).filter((k) => S.stickers[k] > 0).length;

// Elige una pegatina (mejor una que no tengas). group: uno de STICKER_GROUPS o nada (todas menos Navidad).
export function pickSticker(S, group) {
  const all = STICKERS.filter((s) => (group ? s[3] === group : s[3] !== 'navidad'));
  const missing = all.filter((s) => !S.stickers?.[s[0]]);
  let pool = missing;
  if (!pool.length) {
    const anyMissing = STICKERS.filter((s) => s[3] !== 'navidad' && !S.stickers?.[s[0]]);
    pool = anyMissing.length ? anyMissing : all;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function addSticker(S, st) {
  if (!S.stickers) S.stickers = {};
  S.stickers[st[0]] = (S.stickers[st[0]] || 0) + 1;
  return S.stickers[st[0]] === 1;
}

const Q = [];
let busy = false;
export function stickerPopup(st, isNew) {
  Q.push([st, isNew]);
  if (!busy) next();
}
function next() {
  const it = Q.shift();
  const box = $('#life-sticker');
  if (!it || !box) { busy = false; return; }
  busy = true;
  const [st, isNew] = it;
  box.replaceChildren(
    el('div', { className: 'stk-card' },
      el('div', { className: 'stk-rays' }),
      el('div', { className: 'stk-emoji', textContent: st[1] }),
      el('div', { className: 'stk-title', textContent: isNew ? '✨ ¡Pegatina nueva! ✨' : '¡Pegatina repetida!' }),
      el('div', { className: 'stk-name', textContent: st[2] }),
      el('div', { className: 'stk-hint', textContent: '📔 Está en tu álbum del Diario' })));
  box.hidden = false;
  box.classList.remove('pop');
  void box.offsetWidth;
  box.classList.add('pop');
  [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.14, 'sine', i * 0.08, 0.08));
  say(isNew ? `¡Pegatina nueva! ${st[2]}` : `${st[2]}, repetida`);
  let done = false;
  const close = () => { if (done) return; done = true; box.hidden = true; setTimeout(next, 250); };
  box.onclick = close;
  setTimeout(close, 2800);
}

// Álbum para el Diario
export function albumView(S) {
  const wrap = el('div', { className: 'stk-album' });
  for (const [gid, gname] of STICKER_GROUPS) {
    const list = STICKERS.filter((s) => s[3] === gid);
    const have = list.filter((s) => S.stickers?.[s[0]]).length;
    wrap.append(el('div', { className: 'stk-group' }, `${gname} · ${have}/${list.length}`));
    wrap.append(el('div', { className: 'stk-grid' }, ...list.map((s) => {
      const n = S.stickers?.[s[0]] || 0;
      const c = el('button', { className: `stk-cell ${n ? 'have' : 'miss'}` },
        el('span', { className: 'stk-e', textContent: s[1] }),
        el('span', { className: 'stk-n', textContent: n ? s[2] : '???' }),
        n > 1 ? el('span', { className: 'stk-x', textContent: `×${n}` }) : null);
      c.onclick = () => { if (n) { tone(1046, 0.08, 'sine'); say(s[2]); } else { tone(330, 0.08, 'triangle'); say('¡Todavía no la tienes!'); } };
      return c;
    })));
  }
  return wrap;
}

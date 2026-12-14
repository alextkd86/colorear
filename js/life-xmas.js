// Mi Vida: Navidad (del 1 de diciembre al 10 de enero, con la fecha real).
// Calendario de Adviento (un regalo por día del 1 al 24), Papá Noel (25 dic) y Reyes Magos (6 ene).
import { $, el, tone, say } from './common.js';

export function xmasInfo(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 11) return { on: true, year: d.getFullYear(), today: Math.min(day, 24), santa: day >= 25, reyes: false };
  if (m === 0 && day <= 10) return { on: true, year: d.getFullYear() - 1, today: 24, santa: true, reyes: day >= 6 };
  return { on: false };
}

// Regalos del calendario. kind: sticker | money | cloth | item | treat
export const ADVENT = [
  { kind: 'cloth', cat: 'acc', id: 'gorronavidad', emoji: '🎅', name: 'un gorro de Papá Noel' },
  { kind: 'sticker' },
  { kind: 'money', n: 30 },
  { kind: 'sticker' },
  { kind: 'item', type: 'snowman', emoji: '⛄', name: 'un muñeco de nieve' },
  { kind: 'treat', id: 'cookies', n: 3, emoji: '🍪', name: 'galletas de Navidad' },
  { kind: 'sticker' },
  { kind: 'cloth', cat: 'acc', id: 'renos', emoji: '🦌', name: 'unos cuernos de reno' },
  { kind: 'sticker' },
  { kind: 'money', n: 50 },
  { kind: 'sticker' },
  { kind: 'item', type: 'fireplace', emoji: '🔥', name: 'una chimenea' },
  { kind: 'sticker' },
  { kind: 'money', n: 40 },
  { kind: 'cloth', cat: 'top', id: 'jersey', emoji: '🧶', name: 'un jersey de Navidad' },
  { kind: 'sticker' },
  { kind: 'treat', id: 'cake', n: 1, emoji: '🎂', name: 'una tarta' },
  { kind: 'sticker' },
  { kind: 'money', n: 50 },
  { kind: 'item', type: 'teddy', emoji: '🧸', name: 'un osito gigante' },
  { kind: 'sticker' },
  { kind: 'money', n: 60 },
  { kind: 'sticker' },
  { kind: 'money', n: 100 },
];
export const SANTA = { item: 'rockinghorse', emoji: '🐴', name: 'un caballito de balancín', n: 150 };
export const REYES = { item: 'telescope', emoji: '🔭', name: 'un telescopio', n: 150 };

// Orden de las puertas en el calendario (desordenadas, como los de verdad)
const ORDER = [7, 18, 3, 12, 22, 1, 15, 9, 20, 5, 24, 11, 2, 17, 8, 14, 23, 6, 19, 10, 4, 16, 21, 13];
const DOOR_COLORS = ['#e53935', '#43a047', '#fbc02d', '#1e88e5', '#8e24aa', '#fb8c00'];

// api: { S, info, open(day) -> { emoji, text }, close() }
export function openAdvent(api) {
  const box = $('#life-advent');
  const draw = () => {
    const { S, info } = api;
    const opened = S.xmas?.opened || [];
    const doors = ORDER.map((d, i) => {
      const isOpen = opened.includes(d);
      const can = !isOpen && d <= info.today;
      const b = el('button', { className: `adv-door ${isOpen ? 'open' : ''} ${can ? 'ready' : ''} ${d > info.today ? 'locked' : ''}` });
      b.style.setProperty('--dc', DOOR_COLORS[i % DOOR_COLORS.length]);
      const g = ADVENT[d - 1];
      b.append(el('span', { className: 'adv-num', textContent: String(d) }),
        el('span', { className: 'adv-gift', textContent: isOpen ? (g.kind === 'sticker' ? (S.xmas.stk?.[d] || '🌟') : g.kind === 'money' ? '🪙' : g.emoji) : d > info.today ? '🔒' : '🎁' }));
      b.onclick = () => {
        if (isOpen) { tone(660, 0.05, 'triangle'); return; }
        if (!can) { tone(300, 0.1, 'square', 0, 0.05); say(`Todavía no. ¡Faltan ${d - info.today} días!`); return; }
        b.classList.add('opening');
        tone(880, 0.08, 'triangle'); tone(1320, 0.12, 'triangle', 0.08);
        setTimeout(() => { api.open(d); draw(); }, 380);
      };
      return b;
    });
    const left = ORDER.filter((d) => d <= info.today && !opened.includes(d)).length;
    box.replaceChildren(
      el('div', { className: 'adv-card' },
        el('div', { className: 'adv-head' },
          el('div', { className: 'adv-title', textContent: '🎄 Calendario de Adviento' }),
          el('button', { className: 'adv-close', textContent: '✖', onclick: () => { box.hidden = true; api.close?.(); } })),
        el('div', { className: 'adv-sub', textContent: info.santa ? '🎅 ¡Ya es Navidad! Abre las puertas que te falten.' : left ? `Hoy puedes abrir ${left === 1 ? '1 puerta' : `${left} puertas`} 🎁` : '¡Mañana hay otra puerta! 😊' }),
        el('div', { className: 'adv-grid' }, ...doors)));
  };
  draw();
  box.hidden = false;
  say('Calendario de Adviento');
}
export function closeAdvent() { const b = $('#life-advent'); if (b) b.hidden = true; }

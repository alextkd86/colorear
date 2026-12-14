import { el, tone, say } from './common.js';
// Mi Vida: regalo del día. Una ruleta que se gira una vez al día (con la fecha real).
// Si se juega varios días seguidos, la racha sube; el día 7 hay un súper regalo.

export const PRIZES = [
  { id: 'c25', emoji: '🪙', label: '25', col: '#ffd54f', w: 22 },
  { id: 'sticker', emoji: '🏷️', label: 'Pegatina', col: '#f48fb1', w: 14 },
  { id: 'c50', emoji: '🪙', label: '50', col: '#81d4fa', w: 18 },
  { id: 'treat', emoji: '🍦', label: 'Helado', col: '#c5e1a5', w: 12 },
  { id: 'c100', emoji: '💰', label: '100', col: '#ffcc80', w: 8 },
  { id: 'stars', emoji: '⭐', label: '10', col: '#ce93d8', w: 12 },
  { id: 'cloth', emoji: '👗', label: 'Ropa', col: '#80cbc4', w: 7 },
  { id: 'furni', emoji: '🧸', label: 'Mueble', col: '#ef9a9a', w: 7 },
];

const pad = (n) => String(n).padStart(2, '0');
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}
// ¿Hay regalo hoy?
export function giftReady(S) {
  return !S.gift || S.gift.last !== dayKey();
}
// Racha que tendría hoy (1..7)
export function giftStreak(S) {
  const g = S.gift;
  if (!g) return 1;
  if (g.last === dayKey()) return g.streak;
  const s = g.last === yesterdayKey() ? g.streak + 1 : 1;
  return s > 7 ? 1 : s;
}

function pickPrize() {
  const total = PRIZES.reduce((a, p) => a + p.w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < PRIZES.length; i++) {
    r -= PRIZES[i].w;
    if (r < 0) return i;
  }
  return 0;
}

function drawWheel(c, ang) {
  const g = c.getContext('2d');
  const W = c.width;
  const R = W / 2 - 6;
  g.clearRect(0, 0, W, W);
  g.save();
  g.translate(W / 2, W / 2);
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.15)';
  g.beginPath(); g.arc(0, 6, R, 0, Math.PI * 2); g.fill();
  g.rotate(ang);
  const n = PRIZES.length;
  const seg = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const p = PRIZES[i];
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, R, -Math.PI / 2 + i * seg - seg / 2, -Math.PI / 2 + i * seg + seg / 2);
    g.closePath();
    g.fillStyle = p.col;
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = W * 0.012;
    g.stroke();
  }
  // dibujos y textos siempre derechos (que se lean bien aunque la ruleta gire)
  g.rotate(-ang);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const p = PRIZES[i];
    const a = ang + i * seg - Math.PI / 2;
    const cx = Math.cos(a) * R * 0.64;
    const cy = Math.sin(a) * R * 0.64;
    g.font = `${W * 0.095}px system-ui, "Apple Color Emoji", sans-serif`;
    g.fillText(p.emoji, cx, cy - W * 0.03);
    g.font = `900 ${W * (p.label.length > 4 ? 0.042 : 0.055)}px system-ui, sans-serif`;
    g.fillStyle = '#2b2340';
    g.fillText(p.label, cx, cy + W * 0.05);
  }
  g.rotate(ang);
  // borde con bombillas
  g.lineWidth = W * 0.035;
  g.strokeStyle = '#ff7a59';
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.fillStyle = i % 2 ? '#fff59d' : '#ffffff';
    g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, W * 0.012, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // centro
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(W / 2, W / 2, W * 0.09, 0, Math.PI * 2); g.fill();
  g.font = `${W * 0.09}px system-ui, "Apple Color Emoji", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('🎁', W / 2, W / 2 + 2);
}

// Abre la ruleta. give(prize, streak) aplica el premio y devuelve el texto que se enseña.
export function openGift(box, S, give) {
  const streak = giftStreak(S);
  const card = el('div', { className: 'gift-card' });
  const dots = el('div', { className: 'gift-streak' });
  for (let i = 1; i <= 7; i++) dots.append(el('span', { className: `gift-dot ${i <= streak ? 'on' : ''} ${i === 7 ? 'big' : ''}`, textContent: i === 7 ? '🌟' : i <= streak ? '●' : '○' }));
  const c = el('canvas', { className: 'gift-wheel' });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = 300 * dpr;
  c.height = 300 * dpr;
  const spin = el('button', { className: 'big-btn gift-spin', textContent: '🎡 ¡Girar!' });
  const result = el('div', { className: 'gift-result', hidden: true });
  const close = el('button', { className: 'gift-close', textContent: '✖', ariaLabel: 'Cerrar' });
  card.append(
    close,
    el('div', { className: 'gift-title', textContent: '🎁 ¡Regalo del día!' }),
    el('div', { className: 'gift-sub', textContent: streak > 1 ? `🔥 ¡${streak} días seguidos jugando!` : 'Vuelve mañana para otro regalo' }),
    dots,
    el('div', { className: 'gift-wheel-wrap' }, c, el('div', { className: 'gift-pointer', textContent: '▼' })),
    spin,
    result,
  );
  box.replaceChildren(card);
  box.hidden = false;
  let ang = 0;
  drawWheel(c, ang);
  let spinning = false;
  let done = false;
  const hide = () => { if (spinning) return; box.hidden = true; box.replaceChildren(); };
  close.onclick = hide;
  spin.onclick = () => {
    if (spinning) return;
    if (done) { hide(); return; }
    spinning = true;
    spin.disabled = true;
    const k = pickPrize();
    const n = PRIZES.length;
    const seg = (Math.PI * 2) / n;
    // el premio k tiene que acabar arriba (ángulo 0); varias vueltas
    const target = Math.PI * 2 * 5 + (Math.PI * 2 - k * seg) + (Math.random() - 0.5) * seg * 0.6;
    const start = performance.now();
    const dur = 3600;
    let lastSeg = 0;
    tone(523, 0.08, 'triangle');
    const anim = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - (1 - t) ** 3;
      ang = target * e;
      drawWheel(c, ang);
      const sNow = Math.floor((ang + seg / 2) / seg);
      if (sNow !== lastSeg) { lastSeg = sNow; tone(1200 + (1 - t) * 400, 0.025, 'square', 0, 0.03); }
      if (t < 1) { requestAnimationFrame(anim); return; }
      spinning = false;
      done = true;
      S.gift = { last: dayKey(), streak };
      const text = give(PRIZES[k], streak);
      result.textContent = text;
      result.hidden = false;
      spin.disabled = false;
      spin.textContent = '🥳 ¡Genial!';
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.14, 'sine', i * 0.09, 0.08));
      say(text.replace(/[^\p{L}\p{N}\s¡!,.]/gu, ''));
    };
    requestAnimationFrame(anim);
  };
}

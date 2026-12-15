// Mi Vida: familia. El hermanito (o hermanita) que trae la cigüeña y crece, y sus dibujos.
import * as AV from './life-avatar.js';

// Etapas del hermanito: se pasa de una a otra con los cuidados (puntos).
export const BABY_STAGES = [
  { id: 0, name: 'Bebé', age: 0, pts: 0 },
  { id: 1, name: 'Gatea', age: 1, pts: 20, grow: '¡ya gatea!' },
  { id: 2, name: 'Chiquitín', age: 3, pts: 50, grow: '¡ya anda!' },
  { id: 3, name: 'Peque', age: 5, pts: 95, grow: '¡ya es peque y juega contigo!' },
];
export const babyStage = (b) => {
  let k = 0;
  for (const st of BABY_STAGES) if ((b?.pts || 0) >= st.pts) k = st.id;
  return k;
};
export const babyNextPts = (b) => BABY_STAGES[babyStage(b) + 1]?.pts ?? null;

export const BABY_NAMES = {
  chico: ['Leo', 'Teo', 'Bruno', 'Dani', 'Nico', 'Pablito', 'Lucas', 'Izan'],
  chica: ['Alba', 'Vera', 'Lía', 'Mía', 'Noa', 'Carla', 'Lucía', 'Abril'],
};
// Necesidades del hermanito
export const BABY_NEEDS = [
  { id: 'food', emoji: '🍼', name: 'Biberón' },
  { id: 'sleep', emoji: '😴', name: 'Sueño' },
  { id: 'clean', emoji: '🫧', name: 'Limpio' },
  { id: 'love', emoji: '💕', name: 'Mimos' },
];

// El hermanito se parece a ti: misma piel, pelo y ojos.
export function makeBaby(parent, gender, name, seed) {
  const av = AV.seededAvatar(`bebe${seed}`, gender);
  Object.assign(av, {
    name,
    skin: parent.skin,
    hairColor: parent.hairColor,
    eyes: parent.eyes,
    freckles: false,
    lashes: gender === 'chica',
    hair: gender === 'chica' ? 'coletas' : 'corto',
    top: 'camiseta',
    print: gender === 'chica' ? 'corazon' : 'estrella',
    bottom: gender === 'chica' ? 'mallas' : 'corto',
    shoeType: 'zapatillas',
    acc: 'nada',
  });
  return { name, gender, av, pts: 0, needs: { food: 80, sleep: 85, clean: 90, love: 80 }, asleep: false };
}

const ONESIE = { chico: '#90caf9', chica: '#f8bbd0' };
export const onesieOf = (b) => ONESIE[b.gender] || '#c5e1a5';

function shade(col, f) {
  const n = parseInt(col.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
// cabeza de bebé: casi sin pelo (un ricito) y, si es niña, un lacito
function babyHead(g, b, x, y, r, closed, t) {
  const av = { ...b.av, hair: 'rapado', top: 'pijama' };
  AV.drawHead(g, av, x, y, r, { eyesClosed: closed });
  // ricito
  g.strokeStyle = b.av.hairColor;
  g.lineWidth = r * 0.16;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x + r * 0.05, y - r * 0.92, r * 0.18, Math.PI * 0.9, Math.PI * 2.3);
  g.stroke();
  if (b.gender === 'chica') {
    g.fillStyle = '#f06292';
    const bx = x + r * 0.55;
    const by = y - r * 0.72;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * r * 0.32, by - r * 0.18); g.lineTo(bx + s * r * 0.32, by + r * 0.18); g.closePath(); g.fill(); }
    g.beginPath(); g.arc(bx, by, r * 0.1, 0, Math.PI * 2); g.fill();
  }
  if (closed) {
    // chupete
    g.fillStyle = '#ffd54f';
    g.beginPath(); g.ellipse(x, y + r * 0.52, r * 0.26, r * 0.16, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4fc3f7';
    g.beginPath(); g.arc(x, y + r * 0.52, r * 0.09, 0, Math.PI * 2); g.fill();
  }
  if (b.crying) {
    g.fillStyle = 'rgba(79,195,247,0.85)';
    const k = (t * 1.6) % 1;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.45, y + r * (0.1 + k * 0.6), r * 0.07, r * 0.11, 0, 0, Math.PI * 2); g.fill(); }
  }
}

// Bebé tumbado (en la cuna o en el moisés). (x, y) = centro.
export function drawBabyLying(g, b, x, y, T, t = 0) {
  const sleep = !!b.asleep;
  const col = onesieOf(b);
  const r = T * 0.15;
  // manta
  const bw = T * 0.5;
  const bh = T * 0.4;
  g.beginPath();
  if (g.roundRect) g.roundRect(x - bw / 2, y - bh * 0.25, bw, bh, T * 0.1); else g.rect(x - bw / 2, y - bh * 0.25, bw, bh);
  const gr = g.createLinearGradient(0, y - bh * 0.25, 0, y + bh * 0.75);
  gr.addColorStop(0, shade(col, 1.15)); gr.addColorStop(1, shade(col, 0.88));
  g.fillStyle = gr; g.fill();
  g.strokeStyle = shade(col, 0.7); g.lineWidth = Math.max(1, T * 0.02); g.stroke();
  // estrellitas de la manta
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [dx, dy] of [[-0.12, 0.08], [0.1, 0.16], [-0.02, 0.26]]) { g.beginPath(); g.arc(x + dx * T, y + dy * T, T * 0.022, 0, Math.PI * 2); g.fill(); }
  // borde doblado
  g.fillStyle = '#ffffff';
  g.beginPath();
  if (g.roundRect) g.roundRect(x - bw / 2 + T * 0.02, y - bh * 0.25, bw - T * 0.04, T * 0.07, T * 0.03); else g.rect(x - bw / 2, y - bh * 0.25, bw, T * 0.07);
  g.fill();
  babyHead(g, b, x, y - T * 0.16, r, sleep, t);
  // manitas que se mueven si está despierto
  if (!sleep) {
    const skin = b.av.skin;
    for (const s of [-1, 1]) {
      const w = Math.sin(t * (b.crying ? 9 : 4) + (s > 0 ? 1.4 : 0));
      const hx = x + s * T * (0.2 + w * 0.03);
      const hy = y - T * (0.04 + Math.max(0, w) * 0.1);
      g.fillStyle = skin;
      g.beginPath(); g.arc(hx, hy, T * 0.045, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(120,60,40,0.35)'; g.lineWidth = Math.max(1, T * 0.012); g.stroke();
    }
  }
}

// Bebé gateando, visto de lado. (x, y) = punto del suelo.
export function drawBabyCrawl(g, b, x, y, T, t = 0, moving = false, flip = false) {
  const col = onesieOf(b);
  const skin = b.av.skin;
  const ph = moving ? t * 9 : 0;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.beginPath(); g.ellipse(0, 0, T * 0.32, T * 0.08, 0, 0, Math.PI * 2); g.fill();
  const limb = (x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  // brazo y pierna de atrás
  const a1 = Math.sin(ph) * T * 0.05;
  const a2 = Math.sin(ph + Math.PI) * T * 0.05;
  limb(T * 0.12, -T * 0.24, T * 0.16 + a2, -T * 0.03, shade(col, 0.82), T * 0.08);
  limb(-T * 0.14, -T * 0.2, -T * 0.08 + a1, -T * 0.04, shade(col, 0.82), T * 0.1);
  // cuerpo
  const bob = moving ? Math.abs(Math.sin(ph)) * T * 0.015 : 0;
  const gr = g.createLinearGradient(0, -T * 0.38, 0, -T * 0.1);
  gr.addColorStop(0, shade(col, 1.12)); gr.addColorStop(1, shade(col, 0.9));
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(-T * 0.02, -T * 0.25 - bob, T * 0.22, T * 0.12, -0.12, 0, Math.PI * 2); g.fill();
  // culete con pañal
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(-T * 0.2, -T * 0.28 - bob, T * 0.09, T * 0.09, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = Math.max(1, T * 0.012); g.stroke();
  // brazo y pierna de delante
  limb(T * 0.1, -T * 0.24, T * 0.14 + a1, -T * 0.03, col, T * 0.085);
  limb(-T * 0.12, -T * 0.2, -T * 0.05 + a2, -T * 0.04, col, T * 0.105);
  g.fillStyle = skin;
  g.beginPath(); g.arc(T * 0.14 + a1, -T * 0.025, T * 0.035, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(-T * 0.11 + a2 * 0.3, -T * 0.035, T * 0.05, T * 0.03, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  // cabeza (siempre mira hacia nosotros)
  const hx = x + (flip ? -1 : 1) * T * 0.2;
  babyHead(g, b, hx, y - T * 0.4 - (moving ? Math.abs(Math.sin(ph)) * T * 0.015 : 0), T * 0.14, !!b.asleep, t);
}

// Moisés: cestita en el suelo, por si no hay cuna.
export function drawBasket(g, x, y, T, b, t) {
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.ellipse(x, y + T * 0.05, T * 0.42, T * 0.12, 0, 0, Math.PI * 2); g.fill();
  // asas
  g.strokeStyle = '#a1887f'; g.lineWidth = T * 0.04;
  g.beginPath(); g.ellipse(x, y - T * 0.28, T * 0.3, T * 0.22, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  // fondo y forro
  g.fillStyle = '#d7b899';
  g.beginPath(); g.ellipse(x, y - T * 0.18, T * 0.4, T * 0.2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff8e1';
  g.beginPath(); g.ellipse(x, y - T * 0.2, T * 0.34, T * 0.15, 0, 0, Math.PI * 2); g.fill();
  if (b) drawBabyLying(g, b, x, y - T * 0.24, T * 0.85, t);
  // delante de mimbre
  g.fillStyle = '#c69c72';
  g.beginPath(); g.ellipse(x, y - T * 0.08, T * 0.4, T * 0.13, 0, 0, Math.PI); g.lineTo(x - T * 0.4, y - T * 0.12); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(93,64,55,0.35)'; g.lineWidth = Math.max(1, T * 0.015);
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * T * 0.1, y - T * 0.13); g.lineTo(x + i * T * 0.1, y + T * 0.03 - Math.abs(i) * T * 0.012); g.stroke(); }
}

// La cigüeña: vuela batiendo las alas y lleva un hatillo colgando del pico.
export function drawStork(g, x, y, T, t, carrying, left) {
  g.save();
  g.translate(x, y);
  if (left) g.scale(-1, 1);
  const flap = Math.sin(t * 9);
  // patas hacia atrás
  g.strokeStyle = '#ff7043'; g.lineWidth = T * 0.035; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-T * 0.25, T * 0.05); g.lineTo(-T * 0.75, T * 0.12); g.moveTo(-T * 0.25, T * 0.08); g.lineTo(-T * 0.72, T * 0.18); g.stroke();
  // alas: giran en el hombro (arriba y abajo) con plumas negras en la punta
  const wing = (k, dark) => {
    g.save();
    g.translate(T * 0.04, -T * 0.08);
    g.rotate(-(1 - flap) * 1.05 - 0.15);
    g.scale(k, k);
    const wp = () => {
    g.beginPath();
    g.moveTo(T * 0.06, T * 0.02);
    g.quadraticCurveTo(T * 0.12, -T * 0.36, -T * 0.04, -T * 0.64);
    g.lineTo(-T * 0.1, -T * 0.69); g.lineTo(-T * 0.13, -T * 0.59);
    g.lineTo(-T * 0.2, -T * 0.63); g.lineTo(-T * 0.22, -T * 0.52);
    g.lineTo(-T * 0.3, -T * 0.53); g.lineTo(-T * 0.3, -T * 0.42);
    g.quadraticCurveTo(-T * 0.34, -T * 0.16, -T * 0.2, T * 0.03);
    g.closePath();
    };
    wp();
    g.fillStyle = dark ? '#e6e6e6' : '#ffffff';
    g.fill();
    g.save(); g.clip();
    g.fillStyle = '#37474f';
    g.beginPath(); g.moveTo(-T * 0.4, -T * 0.4); g.quadraticCurveTo(-T * 0.1, -T * 0.5, T * 0.15, -T * 0.42); g.lineTo(T * 0.15, -T * 0.8); g.lineTo(-T * 0.4, -T * 0.8); g.closePath(); g.fill();
    g.restore();
    wp();
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(1, T * 0.012); g.stroke();
    g.restore();
  };
  wing(0.8, true);
  // cuerpo
  g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(0, 0, T * 0.32, T * 0.14, -0.08, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = Math.max(1, T * 0.015); g.stroke();
  g.fillStyle = '#37474f';
  g.beginPath(); g.moveTo(-T * 0.3, -T * 0.02); g.lineTo(-T * 0.45, -T * 0.08); g.lineTo(-T * 0.42, T * 0.04); g.closePath(); g.fill();
  // cuello y cabeza
  g.strokeStyle = '#ffffff'; g.lineWidth = T * 0.09;
  g.beginPath(); g.moveTo(T * 0.25, -T * 0.04); g.quadraticCurveTo(T * 0.4, -T * 0.12, T * 0.45, -T * 0.22); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(T * 0.46, -T * 0.24, T * 0.08, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = Math.max(1, T * 0.012); g.stroke();
  g.fillStyle = '#263238';
  g.beginPath(); g.arc(T * 0.48, -T * 0.26, T * 0.018, 0, Math.PI * 2); g.fill();
  // pico
  g.fillStyle = '#ff7043';
  g.beginPath(); g.moveTo(T * 0.52, -T * 0.27); g.lineTo(T * 0.82, -T * 0.2); g.lineTo(T * 0.52, -T * 0.2); g.closePath(); g.fill();
  // hatillo
  if (carrying) {
    const sw = Math.sin(t * 3) * T * 0.03;
    g.strokeStyle = '#ffffff'; g.lineWidth = T * 0.03;
    g.beginPath(); g.moveTo(T * 0.72, -T * 0.2); g.lineTo(T * 0.7 + sw, T * 0.05); g.stroke();
    g.fillStyle = typeof carrying === 'string' ? carrying : '#fff3e0';
    g.beginPath();
    g.moveTo(T * 0.7 + sw, T * 0.02);
    g.quadraticCurveTo(T * 0.98 + sw, T * 0.12, T * 0.9 + sw, T * 0.32);
    g.quadraticCurveTo(T * 0.7 + sw, T * 0.42, T * 0.5 + sw, T * 0.32);
    g.quadraticCurveTo(T * 0.42 + sw, T * 0.12, T * 0.7 + sw, T * 0.02);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = Math.max(1, T * 0.012); g.stroke();
    g.fillStyle = '#ffe0cc';
    g.beginPath(); g.arc(T * 0.7 + sw, T * 0.16, T * 0.07, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5d4037';
    g.beginPath(); g.arc(T * 0.68 + sw, T * 0.15, T * 0.01, 0, Math.PI * 2); g.arc(T * 0.73 + sw, T * 0.15, T * 0.01, 0, Math.PI * 2); g.fill();
  }
  wing(1, false);
  g.restore();
}

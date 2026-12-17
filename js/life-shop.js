// Mi Vida: tienda (muebles, supermercado y casas).
import { $, el, show, tone } from './common.js';
import { TYPES, CATEGORIES, HOUSES, drawHouse, worldSize } from './life-furniture.js';
import { drawAvatar, SPECIAL_TOPS, SPECIAL_BOTTOMS, SPECIAL_ACCS } from './life-avatar.js';
import { xmasInfo } from './life-xmas.js';

const XMAS_CLOTHES = new Set(['jersey', 'gorronavidad', 'renos']);
const inSeason = (season) => !season || (season === 'xmas' && xmasInfo().on);

export const SUPER = [
  { id: 'food', emoji: '🥕', name: 'Comida para cocinar (6 platos)', price: 30 },
  { id: 'fruit', emoji: '🍉', name: 'Fruta', price: 5 },
  { id: 'cookies', emoji: '🍪', name: 'Galletas', price: 6 },
  { id: 'icecream', emoji: '🍦', name: 'Helado', price: 8 },
  { id: 'cake', emoji: '🎂', name: 'Tarta', price: 35 },
  { id: 'petfood', emoji: '🦴', name: 'Comida de mascota (5)', price: 10 },
];

// Ropa y disfraces
const CLOTH_PRICES = { princesa: 120, hada: 100, karate: 80, superheroe: 120, astronauta: 150, pirata: 90, dino: 110, chef: 60, tutu: 50, corona: 80, tiara: 60, orejas: 40, sombrero: 40, panuelo: 30, gorrochef: 30, casco: 70, jersey: 70, gorronavidad: 40, renos: 40 };
export const CLOTHES = [
  ...SPECIAL_TOPS.filter(([id]) => id !== 'gala' && id !== 'principe').map(([id, name]) => ({ kind: 'top', id, name })), // los de gala se diseñan en el Reino mágico
  ...SPECIAL_BOTTOMS.map(([id, name]) => ({ kind: 'bottom', id, name })),
  ...SPECIAL_ACCS.map(([id, name]) => ({ kind: 'acc', id, name })),
].map((c) => ({ ...c, price: CLOTH_PRICES[c.id] || 50, season: XMAS_CLOTHES.has(c.id) ? 'xmas' : undefined }));

export function wearing(av, c) {
  const a = { ...av, [c.kind]: c.id };
  if (c.kind === 'top' && c.id === 'princesa' && a.acc === 'nada') a.acc = 'corona';
  if (c.kind === 'top' && c.id === 'chef' && a.acc === 'nada') a.acc = 'gorrochef';
  if (c.kind === 'top' && c.id === 'pirata' && a.acc === 'nada') a.acc = 'panuelo';
  if (c.kind === 'top' && c.id === 'jersey' && !['#ef5350', '#66bb6a', '#3949ab', '#ffffff'].includes(a.topColor)) a.topColor = '#ef5350';
  return a;
}

function clothThumb(av, c, size = 96) {
  const cv = el('canvas', { className: 'shop-thumb' });
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = size * dpr;
  cv.height = size * dpr;
  cv.style.width = `${size}px`;
  cv.style.height = `${size}px`;
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zoom = c.kind === 'acc';
  // los complementos se ven mejor de cerca (solo la cabeza y los hombros)
  if (zoom) drawAvatar(g, wearing(av, c), size / 2, size * 1.68, size * 1.45, { dir: 'front', mood: 'happy' });
  else drawAvatar(g, wearing(av, c), size / 2, size * 0.98, size * 0.94, { dir: 'front', mood: 'happy' });
  return cv;
}

// Catálogo: cada color es un artículo distinto.
export const CATALOG = Object.values(TYPES).flatMap((t) => (t.colors || [null]).map((color) => ({ type: t.id, color, price: t.price, cat: t.cat })));

const STUB = { time: 1, lights: false, plantWater: 100, plantFlower: true, darkness: 0, clockMin: 600, drawHead() {}, wallH: 0 };

// Dibujo pequeño de un mueble.
export function thumb(type, color, size = 84) {
  const t = TYPES[type];
  const c = el('canvas', { className: 'shop-thumb' });
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  c.width = size * dpr;
  c.height = size * dpr;
  c.style.width = `${size}px`;
  c.style.height = `${size}px`;
  const g = c.getContext('2d');
  const T = Math.min((size * 0.9) / t.w, (size * 0.9) / (t.h + (t.tall || 0.3)));
  const w = t.w * T;
  const h = (t.h + (t.tall || 0.3)) * T;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.translate((size - w) / 2, (size - h) / 2 + (t.tall || 0.3) * T);
  const it = { type, uid: -1, color: color || undefined };
  t.draw(g, 0, 0, T, it, { ...STUB, wallH: T * 1.7 });
  t.front?.(g, 0, 0, T, it, STUB);
  return c;
}

// Dibujo pequeño de una casa entera.
function housePreview(h, maxW, maxH) {
  const { cols, rows } = worldSize(h);
  const T = Math.min(maxW / cols, maxH / (rows + 0.9));
  const c = el('canvas', { className: 'shop-house-img' });
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = Math.round(cols * T);
  const hh = Math.round((rows + 0.9) * T);
  c.width = w * dpr;
  c.height = hh * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${hh}px`;
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#c5e1a5';
  g.fillRect(0, 0, w, hh);
  g.translate(0, T * 0.85);
  drawHouse(g, T, h, h.items, { ...STUB, wallH: T * 1.7 });
  return c;
}

const ST = { tab: 'dormir', api: null };

// api: { S, buyItem(entry), buyFood(item), buyHouse(h), moveTo(h), back() }
export function openShop(api, tab) {
  ST.api = api;
  if (tab) ST.tab = tab;
  $('#shop-back').onclick = () => api.back();
  render();
  show('life-shop');
}

export function refreshShop() {
  if (ST.api) render();
}

function render() {
  const { S } = ST.api;
  $('#shop-money').textContent = `🪙 ${S.money}`;
  const tabs = [...CATEGORIES.map(([id, icon, name]) => ({ id, icon, name })), { id: 'ropa', icon: '👗', name: 'Ropa' }, { id: 'super', icon: '🛒', name: 'Súper' }, { id: 'houses', icon: '🏠', name: 'Casas' }];
  $('#shop-tabs').replaceChildren(...tabs.map((t) => {
    const b = el('button', { className: `cr-tab ${t.id === ST.tab ? 'active' : ''}` },
      el('span', { className: 'cr-tab-icon', textContent: t.icon }),
      el('span', { className: 'cr-tab-name', textContent: t.name }));
    b.onclick = () => { ST.tab = t.id; tone(700, 0.06, 'triangle'); render(); $('#shop-body').scrollTop = 0; };
    return b;
  }));
  const body = $('#shop-body');
  if (ST.tab === 'super') body.replaceChildren(superList(S));
  else if (ST.tab === 'houses') body.replaceChildren(houseList(S));
  else if (ST.tab === 'ropa') body.replaceChildren(clothesList(S));
  else body.replaceChildren(furnitureList(S));
  $('#shop-tabs .active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function priceBtn(price, S, onClick, label) {
  const b = el('button', { className: `shop-buy ${S.money < price ? 'poor' : ''}`, textContent: label || `🪙 ${price}` });
  b.onclick = onClick;
  return b;
}

function furnitureList(S) {
  const grid = el('div', { className: 'shop-grid' });
  for (const e of CATALOG.filter((c) => c.cat === ST.tab && inSeason(TYPES[c.type].season))) {
    const t = TYPES[e.type];
    const owned = Object.values(S.houses).reduce((a, h) => a + h.items.filter((i) => i.type === e.type).length, 0) + S.storage.filter((i) => i.type === e.type).length;
    grid.append(el('div', { className: 'shop-card' },
      thumb(e.type, e.color),
      el('div', { className: 'shop-name', textContent: t.name }),
      owned ? el('div', { className: 'shop-owned', textContent: `Tienes ${owned}` }) : null,
      priceBtn(e.price, S, () => ST.api.buyItem(e))));
  }
  return grid;
}

function clothesList(S) {
  const grid = el('div', { className: 'shop-grid' });
  for (const c of CLOTHES) {
    const have = S.wardrobe.includes(`${c.kind}:${c.id}`);
    if (!have && !inSeason(c.season)) continue;
    grid.append(el('div', { className: 'shop-card' },
      clothThumb(S.av, c),
      el('div', { className: 'shop-name', textContent: c.name }),
      have ? el('div', { className: 'shop-owned', textContent: '✅ Está en tu armario' }) : null,
      have ? priceBtn(0, S, () => ST.api.wear(c), '👗 Ponérmelo') : priceBtn(c.price, S, () => ST.api.buyClothes(c))));
  }
  return grid;
}

function superList(S) {
  const grid = el('div', { className: 'shop-grid' });
  for (const f of SUPER) {
    const have = f.id === 'food' ? S.food : S.pantry[f.id] || 0;
    grid.append(el('div', { className: 'shop-card' },
      el('div', { className: 'shop-emoji', textContent: f.emoji }),
      el('div', { className: 'shop-name', textContent: f.name }),
      el('div', { className: 'shop-owned', textContent: `En la nevera: ${have}` }),
      priceBtn(f.price, S, () => ST.api.buyFood(f))));
  }
  return grid;
}

function houseList(S) {
  const list = el('div', { className: 'shop-houses' });
  for (const h of HOUSES) {
    const owned = !!S.houses[h.id];
    const here = S.home === h.id;
    const { cols, rows } = worldSize(h);
    let btn;
    if (here) btn = el('button', { className: 'shop-buy here', textContent: '🏡 Vives aquí' });
    else if (owned) btn = priceBtn(0, S, () => ST.api.moveTo(h), '🚚 Mudarse aquí');
    else btn = priceBtn(h.price, S, () => ST.api.buyHouse(h), `Comprar · 🪙 ${h.price}`);
    list.append(el('div', { className: `shop-house ${here ? 'here' : ''}` },
      housePreview(h, 300, 200),
      el('div', { className: 'shop-house-info' },
        el('div', { className: 'shop-name', textContent: `${h.emoji} ${h.name}` }),
        el('div', { className: 'shop-owned', textContent: `${cols - 2} × ${rows - 2} casillas${h.map.some((r) => r.includes('g')) ? ' · con jardín' : ''}${h.map.some((r) => r.includes('w')) ? ' y piscina' : ''}` }),
        el('div', { className: 'shop-owned', textContent: owned ? '✅ Es tuya' : 'Viene con muebles' }),
        btn)));
  }
  return list;
}

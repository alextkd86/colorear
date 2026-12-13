// Colorea automáticamente un dibujo de líneas (cada zona cerrada de un color)
// y prepara las imágenes que usan el puzzle y las diferencias.
import { db } from './db.js';
import { BUILTIN } from './drawings.js';
import { lineFromSvgUrl, loadImageFromBlob, canvasToBlob } from './lineart.js';
import { rng } from './common.js';

const LINE_ALPHA = 110;
export const SIZE = 600;
export const PALETTE = [
  '#ef5350', '#ff9800', '#ffd54f', '#9ccc65', '#4db6ac', '#4fc3f7', '#7986cb', '#ba68c8', '#f48fb1',
  '#a1887f', '#ffb74d', '#80deea', '#aed581', '#ce93d8', '#fff176', '#81c784', '#64b5f6', '#ff8a65',
];

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Zonas cerradas por las líneas.
export function analyze(line) {
  const W = line.width;
  const H = line.height;
  const d = line.getContext('2d').getImageData(0, 0, W, H).data;
  const N = W * H;
  const mask = new Uint8Array(N);
  for (let i = 0; i < N; i++) mask[i] = d[i * 4 + 3] >= LINE_ALPHA ? 1 : 0;
  const labels = new Int32Array(N).fill(-1);
  const stack = new Int32Array(N);
  const regions = [];
  for (let s = 0; s < N; s++) {
    if (mask[s] || labels[s] >= 0) continue;
    const id = regions.length;
    let sp = 0;
    stack[sp++] = s;
    labels[s] = id;
    let area = 0, minX = W, maxX = 0, minY = H, maxY = 0, sx = 0, sy = 0, border = false;
    while (sp) {
      const i = stack[--sp];
      const x = i % W;
      const y = (i / W) | 0;
      area++;
      sx += x; sy += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      if (x > 0 && !mask[i - 1] && labels[i - 1] < 0) { labels[i - 1] = id; stack[sp++] = i - 1; }
      if (x < W - 1 && !mask[i + 1] && labels[i + 1] < 0) { labels[i + 1] = id; stack[sp++] = i + 1; }
      if (y > 0 && !mask[i - W] && labels[i - W] < 0) { labels[i - W] = id; stack[sp++] = i - W; }
      if (y < H - 1 && !mask[i + W] && labels[i + W] < 0) { labels[i + W] = id; stack[sp++] = i + W; }
    }
    regions.push({ id, area, minX, maxX, minY, maxY, cx: sx / area, cy: sy / area, border });
  }
  return { W, H, mask, labels, regions };
}

// Colores alegres repetibles para cada zona.
export function autoColors(info, seed) {
  const rand = rng(seed);
  const colors = info.regions.map(() => PALETTE[Math.floor(rand() * PALETTE.length)]);
  const borderRegions = info.regions.filter((r) => r.border).sort((a, b) => b.area - a.area);
  if (borderRegions[0]) colors[borderRegions[0].id] = '#dff3ff'; // cielo / fondo
  if (borderRegions[1] && borderRegions[1].area > info.W * info.H * 0.05) colors[borderRegions[1].id] = '#b9e4a6'; // suelo
  return colors;
}

// Pinta las zonas con sus colores y pone las líneas encima.
export function paint(info, colors, line) {
  const { W, H, labels } = info;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const d = img.data;
  const rgb = colors.map(hex);
  for (let i = 0, p = 0; i < W * H; i++, p += 4) {
    const l = labels[i];
    const col = l >= 0 ? rgb[l] : [30, 30, 30];
    d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.drawImage(line, 0, 0);
  return c;
}

// Busca un punto dentro de una zona con espacio libre alrededor.
export function findSpot(info, regionId, radius, rand) {
  const r = info.regions[regionId];
  const { W, labels } = info;
  for (let t = 0; t < 250; t++) {
    const x = Math.round(r.minX + radius + rand() * Math.max(1, r.maxX - r.minX - 2 * radius));
    const y = Math.round(r.minY + radius + rand() * Math.max(1, r.maxY - r.minY - 2 * radius));
    let ok = labels[y * W + x] === regionId;
    for (let k = 0; ok && k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const px = Math.round(x + Math.cos(a) * radius);
      const py = Math.round(y + Math.sin(a) * radius);
      if (px < 0 || py < 0 || px >= W || py >= info.H || labels[py * W + px] !== regionId) ok = false;
    }
    if (ok) return { x, y };
  }
  return null;
}

// Dibujo incluido, coloreado automáticamente.
const cache = new Map();
export async function coloredBuiltin(item, size = SIZE) {
  const key = `${item.id}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const line = await lineFromSvgUrl(item.src, size);
  const info = analyze(line);
  const colors = autoColors(info, item.id);
  const res = { line, info, colors, canvas: paint(info, colors, line) };
  cache.set(key, res);
  if (cache.size > 4) cache.delete(cache.keys().next().value);
  return res;
}

// Pone cualquier imagen en un cuadrado blanco.
export function squareOf(img, size = SIZE) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, size, size);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const s = Math.min(size / w, size / h);
  g.drawImage(img, (size - w * s) / 2, (size - h * s) / 2, w * s, h * s);
  return c;
}

// Lista de imágenes para el puzzle: primero lo que ha coloreado el niño, luego los dibujos incluidos.
// Cada elemento: { id, name, thumb: () => Promise<url>, full: () => Promise<canvas> }
const thumbCache = new Map();
export async function pictureList(profile) {
  const [progress, sheets] = await Promise.all([db.all('progress'), db.all('sheets')]);
  const mine = progress.filter((x) => x.key.startsWith(`${profile.id}|`) && x.color)
    .sort((a, b) => b.updated - a.updated);
  const sheetById = new Map(sheets.map((s) => [s.id, s]));
  const builtById = new Map(BUILTIN.map((b) => [b.id, b]));
  const list = [];
  for (const p of mine) {
    const sid = p.key.split('|')[1];
    const b = builtById.get(sid);
    const sh = sheetById.get(sid);
    if (!b && !sh) continue;
    list.push({
      id: `mine:${sid}`,
      thumb: async () => URL.createObjectURL(p.thumb),
      full: async () => {
        const line = b ? await lineFromSvgUrl(b.src, SIZE) : squareOf(await loadImageFromBlob(sh.line));
        const colorImg = await loadImageFromBlob(p.color);
        const c = makeCanvas(SIZE, SIZE);
        const g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, SIZE, SIZE);
        if (b) {
          g.drawImage(colorImg, 0, 0, SIZE, SIZE);
          g.drawImage(line, 0, 0, SIZE, SIZE);
        } else {
          const lineImg = await loadImageFromBlob(sh.line);
          const sq = (im) => squareOf(im);
          const colSq = sq(colorImg);
          g.drawImage(colSq, 0, 0);
          g.drawImage(squareOf(lineImg), 0, 0);
        }
        return c;
      },
    });
  }
  const builtins = [...BUILTIN].sort((a, b) => (b.cat === profile.fav) - (a.cat === profile.fav));
  for (const b of builtins) {
    list.push({
      id: b.id,
      thumb: async () => {
        if (thumbCache.has(b.id)) return thumbCache.get(b.id);
        const { canvas } = await coloredBuiltin(b);
        const url = URL.createObjectURL(await canvasToBlob(canvas, 'image/jpeg', 0.8));
        thumbCache.set(b.id, url);
        return url;
      },
      full: async () => (await coloredBuiltin(b)).canvas,
    });
  }
  return list;
}

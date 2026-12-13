// Mi Vida: reglas de la casa (por dónde se anda y dónde cabe un mueble).
import { TYPES, WALKABLE, PLACEABLE } from './life-furniture.js';

export const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function exitOf(house) {
  for (let y = house.map.length - 1; y >= 0; y--) {
    const x = house.map[y].indexOf('E');
    if (x >= 0) return [x, y];
  }
  return [1, 1];
}

// Casillas por las que se puede andar con estos muebles.
export function buildWalk(house, items, skip = null) {
  const map = house.map;
  const walk = map.map((row) => [...row].map((c) => WALKABLE.has(c)));
  for (const it of items) {
    if (it === skip) continue;
    const t = TYPES[it.type];
    if (t.walk) continue;
    for (let y = it.y; y < it.y + t.h; y++) for (let x = it.x; x < it.x + t.w; x++) if (walk[y]) walk[y][x] = false;
  }
  return walk;
}

function flood(walk, start) {
  const seen = walk.map((r) => r.map(() => false));
  const q = [start];
  seen[start[1]][start[0]] = true;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of N4) {
      const nx = x + dx;
      const ny = y + dy;
      if (!walk[ny]?.[nx] || seen[ny][nx]) continue;
      seen[ny][nx] = true;
      q.push([nx, ny]);
    }
  }
  return seen;
}

// Casillas libres pegadas a un mueble (desde donde se usa).
export function sides(it, walk) {
  const t = TYPES[it.type];
  const out = [];
  for (let x = it.x; x < it.x + t.w; x++) { out.push([x, it.y + t.h]); out.push([x, it.y - 1]); }
  for (let y = it.y; y < it.y + t.h; y++) { out.push([it.x - 1, y]); out.push([it.x + t.w, y]); }
  return out.filter(([x, y]) => walk[y]?.[x]);
}

// ¿Cabe el mueble `it` en (x, y)? Devuelve null si cabe o el motivo si no.
export function canPlace(house, items, it, x, y) {
  const t = TYPES[it.type];
  const map = house.map;
  for (let yy = y; yy < y + t.h; yy++) {
    for (let xx = x; xx < x + t.w; xx++) {
      const c = map[yy]?.[xx];
      if (!c || !PLACEABLE.has(c)) return 'wall';
      if (t.walk) continue;
    }
  }
  // choque con otros muebles
  for (const o of items) {
    if (o === it) continue;
    const ot = TYPES[o.type];
    if (t.walk !== ot.walk && (t.walk || ot.walk)) continue; // alfombra y mueble sí pueden juntarse
    if (x < o.x + ot.w && x + t.w > o.x && y < o.y + ot.h && y + t.h > o.y) return 'busy';
  }
  // que se pueda seguir pasando por toda la casa
  const moved = { ...it, x, y };
  const list = items.filter((o) => o !== it).concat(moved);
  const walk = buildWalk(house, list);
  const ex = exitOf(house);
  const seen = flood(walk, ex);
  for (let yy = 0; yy < walk.length; yy++) for (let xx = 0; xx < walk[yy].length; xx++) if (walk[yy][xx] && !seen[yy][xx]) return 'block';
  for (const o of list) {
    if (!TYPES[o.type].acts.length) continue;
    if (!sides(o, walk).some(([sx, sy]) => seen[sy][sx])) return 'block';
  }
  return null;
}

export function layoutErrors(house, items) {
  const errs = [];
  items.forEach((it, i) => {
    const r = canPlace(house, items, it, it.x, it.y);
    if (r) errs.push(`${i} ${it.type} (${it.x},${it.y}): ${r}`);
  });
  return errs;
}

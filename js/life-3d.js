// Mi Vida en 3D: la casa como una maqueta de verdad (como los juegos de vida de ordenador).
// Suelos y paredes con textura, paredes que se cortan para ver por dentro, ventanas con el cielo
// de la hora, reloj que marca la hora del juego, todos los muebles en 3D, luz del sol con sombras,
// lámparas, tele y chimenea que iluminan de noche, lluvia y nieve, y los personajes dibujados
// (los mismos del juego) de pie dentro de la casa, con su sombra. La cámara gira con el dedo.
import { THREE, sharedGL, starField, Quality, envMap } from './race-gl.js';
import { TYPES } from './life-furniture.js';
import { TREE_PAL, TREE_TINSEL } from './life-games.js';

export const WALL_H = 2.45;
const INNER_H = 1.15;
const CUT_H = 0.28;
export const K3 = 0.8; // personajes: 1 casilla del dibujo = 0.8 de alto en 3D
const OUTSIDE = new Set(['g', 'f', 'p', 'w']);
const INSIDE = new Set(['.', ',', 'c', 'D']);

// ---------------------------------------------------------------- colores y texturas
function hex(c) {
  if (typeof c !== 'string') return '#9e9e9e';
  if (c[0] === '#') return c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c.slice(0, 7);
  const m = c.match(/\d+/g);
  return m ? `#${m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('')}` : '#9e9e9e';
}
function mixHex(a, b, t) {
  const A = parseInt(hex(a).slice(1), 16); const B = parseInt(hex(b).slice(1), 16);
  const ch = (s2) => Math.round(((A >> s2) & 255) * (1 - t) + ((B >> s2) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}
function sh(c, f) {
  const n = parseInt(hex(c).slice(1), 16);
  const k = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((k((n >> 16) & 255) << 16) | (k((n >> 8) & 255) << 8) | k(n & 255)).toString(16).padStart(6, '0')}`;
}
let SEED = 1;
const rnd = () => { SEED = (SEED * 16807) % 2147483647; return SEED / 2147483647; };
function tex(w, h, draw, rep = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } };

const FLOOR_TEX = {
  wood: () => tex(256, 256, (g, w, h) => {
    SEED = 3;
    const cols = ['#c9925d', '#bf8752', '#d19a63', '#c48c57'];
    g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      let x = -rnd() * 120;
      while (x < w) {
        const len = 90 + rnd() * 110;
        g.fillStyle = cols[(((r + Math.floor(x / 7)) % 4) + 4) % 4];
        g.fillRect(x, r * 32, len, 32);
        g.strokeStyle = 'rgba(90,50,20,0.18)'; g.lineWidth = 1;
        for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, r * 32 + 5 + k * 7 + rnd() * 3); g.bezierCurveTo(x + len * 0.3, r * 32 + 4 + k * 7, x + len * 0.6, r * 32 + 9 + k * 7, x + len, r * 32 + 6 + k * 7); g.stroke(); }
        g.fillStyle = 'rgba(70,40,20,0.45)'; g.fillRect(x, r * 32, 2, 32);
        x += len;
      }
      g.fillStyle = 'rgba(70,40,20,0.4)'; g.fillRect(0, r * 32, w, 2);
    }
    noise(g, w, h, 2500, 0.05);
  }),
  tiles: () => tex(256, 256, (g, w, h) => {
    SEED = 5;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#e3f2fd' : '#ffffff';
      g.fillRect(x * 64, y * 64, 64, 64);
      const gr = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0.04)');
      g.fillStyle = gr; g.fillRect(x * 64, y * 64, 64, 64);
    }
    g.fillStyle = '#b0bec5';
    for (let k = 0; k <= 4; k++) { g.fillRect(k * 64 - 1.5, 0, 3, h); g.fillRect(0, k * 64 - 1.5, w, 3); }
  }),
  carpet: (c) => tex(128, 128, (g, w, h) => {
    SEED = 7;
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    noise(g, w, h, 4000, 0.06);
  }),
  grass: (c1, c2, snow) => tex(256, 256, (g, w, h) => {
    SEED = 9;
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w; const y = rnd() * h; const r = 20 + rnd() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `${c2}aa`); gr.addColorStop(1, `${c2}00`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (snow) { noise(g, w, h, 3000, 0.08); return; }
    g.strokeStyle = 'rgba(20,80,20,0.25)'; g.lineWidth = 1.2;
    for (let i = 0; i < 1800; i++) { const x = rnd() * w; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5); g.stroke(); }
    const fl = ['#fff176', '#ffffff', '#f48fb1'];
    for (let i = 0; i < 30; i++) { g.fillStyle = fl[i % 3]; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2, 0, 7); g.fill(); }
  }),
  path: () => tex(128, 128, (g, w, h) => {
    SEED = 11;
    g.fillStyle = '#a1887f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w; const y = rnd() * h; const r = 14 + rnd() * 12;
      g.fillStyle = ['#d7ccc8', '#bcaaa4', '#efebe9'][i % 3];
      g.beginPath(); g.ellipse(x, y, r, r * 0.8, rnd() * 3, 0, 7); g.fill();
    }
    noise(g, w, h, 900, 0.06);
  }),
  water: () => tex(128, 128, (g, w, h) => {
    SEED = 13;
    g.fillStyle = '#29b6f6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const x = rnd() * w; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 6, x + 20, y); g.stroke(); }
  }),
};

// papel pintado (por dentro): zócalo de madera abajo y dibujo arriba
function paperTex(house) {
  const wall = hex(house.wall); const wains = hex(house.wains || '#d7b98e');
  return tex(128, 256, (g, w, h) => {
    SEED = 17;
    const zoc = h * 0.68; // la parte de abajo (v pequeña) es el final del lienzo
    g.fillStyle = wall; g.fillRect(0, 0, w, zoc);
    const p = house.paper;
    if (p === 'stripes') { g.fillStyle = sh(wall, 0.93); for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, zoc); }
    else if (p === 'dots') { g.fillStyle = sh(wall, 0.88); for (let y = 10; y < zoc; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < w; x += 24) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
    else if (p === 'flowers') { for (let y = 16; y < zoc; y += 36) for (let x = (y / 36) % 2 ? 22 : 4; x < w; x += 44) { g.fillStyle = sh(wall, 0.85); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, 0, 7); g.fill(); } g.fillStyle = '#ffcc80'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }
    else if (p === 'diamonds') { g.strokeStyle = sh(wall, 0.86); g.lineWidth = 2; for (let k = -8; k < 12; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + zoc, zoc); g.stroke(); g.beginPath(); g.moveTo(k * 32, zoc); g.lineTo(k * 32 + zoc, 0); g.stroke(); } }
    else if (p === 'wood') { for (let x = 0; x < w; x += 32) { g.fillStyle = sh(wall, 0.9 + ((x / 32) % 3) * 0.06); g.fillRect(x, 0, 30, zoc); } }
    else if (p === 'stone') { for (let y = 0; y < zoc; y += 28) for (let x = (y / 28) % 2 ? -24 : 0; x < w; x += 48) { g.fillStyle = sh(wall, 0.86 + rnd() * 0.14); g.fillRect(x + 2, y + 2, 44, 24); } }
    noise(g, w, zoc, 600, 0.03);
    // moldura, zócalo y rodapié
    g.fillStyle = '#ffffff'; g.fillRect(0, zoc - 5, w, 6);
    g.fillStyle = house.theme === 'castle' ? '#9e9e9e' : house.theme === 'tree' ? '#8d6e63' : wains; g.fillRect(0, zoc + 1, w, h - zoc);
    g.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = 0; x < w; x += 32) g.fillRect(x, zoc + 1, 2, h - zoc);
    g.fillStyle = sh(wains, 0.7); g.fillRect(0, h - 12, w, 12);
  });
}
function outerTex(house) {
  return tex(128, 256, (g, w, h) => {
    SEED = 19;
    if (house.theme === 'castle') {
      g.fillStyle = '#b0b0b8'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 ? -22 : 0; x < w; x += 44) { g.fillStyle = sh('#b8b8c2', 0.85 + rnd() * 0.2); g.fillRect(x + 2, y + 2, 40, 22); }
      return;
    }
    if (house.theme === 'tree') {
      for (let y = 0; y < h; y += 22) { g.fillStyle = sh('#8d6e63', 0.85 + rnd() * 0.25); g.fillRect(0, y, w, 21); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 19, w, 3); }
      return;
    }
    const base = sh(hex(house.wall), 0.97);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 20) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, y + 17, w, 3); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y, w, 2); }
    g.fillStyle = '#8d6e63'; g.fillRect(0, h - 26, w, 26);
  });
}

// ---------------------------------------------------------------- piezas de muebles
// Todas las piezas de un mueble se juntan en una sola malla con colores por vértice.
const BASE = {};
function baseGeo(k, make) { return (BASE[k] ||= make().toNonIndexed()); }
const UBOX = () => baseGeo('box', () => new THREE.BoxGeometry(1, 1, 1));
const USPH = () => baseGeo('sph', () => new THREE.SphereGeometry(1, 16, 12));
const UCONE = (seg) => baseGeo(`cone${seg}`, () => new THREE.ConeGeometry(1, 1, seg).translate(0, 0.5, 0));
const UCYL = (ratio, seg) => baseGeo(`cyl${ratio.toFixed(2)}_${seg}`, () => new THREE.CylinderGeometry(ratio, 1, 1, seg).translate(0, 0.5, 0));
const UTOR = () => baseGeo('torus', () => new THREE.TorusGeometry(1, 0.12, 8, 28));
const VMATS = new Map();
// Grano fino según la posición: así la madera, la tela y la pintura no se ven lisas de plástico
const NOISE_GLSL = `varying vec3 vWP;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
export function addGrain(m, scale = 18, amt = 0.08) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vWP * vec3(${scale.toFixed(1)}, ${(scale * 3).toFixed(1)}, ${scale.toFixed(1)});
        float g = n3(q) * 0.55 + n3(q * 3.7) * 0.3 + n3(vWP * 90.0) * 0.15;
        diffuseColor.rgb *= ${(1 - amt).toFixed(3)} + ${(2 * amt).toFixed(3)} * g; }`);
  };
  m.customProgramCacheKey = () => `grain|${scale}|${amt}`;
  return m;
}
function vmat(rough = 0.65, metal = 0) {
  const k = `${rough}|${metal}`;
  if (!VMATS.has(k)) VMATS.set(k, addGrain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal }), metal ? 30 : 16, metal ? 0.03 : 0.09));
  return VMATS.get(k);
}
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m3 = new THREE.Matrix3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();
class Kit {
  constructor() { this.parts = []; this.group = new THREE.Group(); this.dyn = []; }
  add(geo, m4, color, layer = 0) { this.parts.push([geo, m4, color, layer]); }
  m(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), new THREE.Vector3(sx, sy, sz)); }
  box(x0, y0, z0, x1, y1, z1, c, layer) { this.add(UBOX(), this.m((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), c, layer); }
  boxR(cx, cy, cz, sx, sy, sz, rx, ry, rz, c, layer) { this.add(UBOX(), this.m(cx, cy, cz, sx, sy, sz, rx, ry, rz), c, layer); }
  cyl(cx, y0, cz, r, h, c, rTop = r, seg = 18, layer) { this.add(UCYL(rTop / r, seg), this.m(cx, y0, cz, r, h, r), c, layer); }
  cylR(cx, cy, cz, r, h, rx, ry, rz, c, seg = 14, layer) { const g = UCYL(1, seg); const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(r, h, r)).multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0)); this.add(g, m, c, layer); }
  sph(cx, cy, cz, r, c, sx = 1, sy = 1, sz = 1, layer) { this.add(USPH(), this.m(cx, cy, cz, r * sx, r * sy, r * sz), c, layer); }
  cone(cx, y0, cz, r, h, c, seg = 14, layer) { this.add(UCONE(seg), this.m(cx, y0, cz, r, h, r), c, layer); }
  torus(cx, cy, cz, r, c, rx = Math.PI / 2, layer) { this.add(UTOR(), this.m(cx, cy, cz, r, r, r, rx, 0, 0), c, layer); }
  mesh(m, castShadow = true) { m.castShadow = castShadow; m.receiveShadow = true; this.group.add(m); return m; }
  done(rough = 0.65) {
    const layers = new Map();
    for (const p of this.parts) { if (!layers.has(p[3] || 0)) layers.set(p[3] || 0, []); layers.get(p[3] || 0).push(p); }
    for (const [layer, list] of layers) {
      let n = 0;
      for (const [geo] of list) n += geo.attributes.position.count;
      const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3);
      let o = 0;
      for (const [geo, m4, c] of list) {
        const P = geo.attributes.position.array; const N = geo.attributes.normal.array;
        _m3.getNormalMatrix(m4);
        _c.set(hex(c));
        const cnt = geo.attributes.position.count;
        for (let i = 0; i < cnt; i++) {
          _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m4);
          _n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(_m3).normalize();
          pos[o * 3] = _v.x; pos[o * 3 + 1] = _v.y; pos[o * 3 + 2] = _v.z;
          nor[o * 3] = _n.x; nor[o * 3 + 1] = _n.y; nor[o * 3 + 2] = _n.z;
          col[o * 3] = _c.r; col[o * 3 + 1] = _c.g; col[o * 3 + 2] = _c.b;
          o++;
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, layer === 1 ? vmat(0.25, 0) : layer === 2 ? vmat(0.3, 0.7) : vmat(rough));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    return this.group;
  }
}
// material que brilla (pantallas, pantallas de lámpara, fuego, lucecitas)
function glowMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color: opts.base || color, emissive: color, emissiveIntensity: 0, roughness: 0.6, transparent: !!opts.alpha, opacity: opts.alpha || 1, map: opts.map || null, emissiveMap: opts.map || null, side: opts.side ? THREE.DoubleSide : THREE.FrontSide });
}
function plane(w, h, m) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }

const WOOD = '#a1887f'; const DWOOD = '#6d4c41'; const MWOOD = '#8d6e63'; const WHITE = '#f5f5f5'; const GOLD = '#ffca28'; const METAL = '#b0bec5';
function colorOf(it) { const t = TYPES[it.type]; return hex(it.color || t.colors?.[0] || '#90a4ae'); }

// pequeñas texturas que se comparten
const TX = {};
function flakeTex() {
  return (TX.flake ||= tex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }, false));
}
function shaftTex() {
  return (TX.shaft ||= tex(128, 128, (g) => {
    for (const [x, y] of [[8, 8], [68, 8], [8, 68], [68, 68]]) {
      const gr = g.createRadialGradient(x + 26, y + 26, 4, x + 26, y + 26, 40);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, 52, 52);
    }
  }, false));
}
function tvTex() {
  return (TX.tv ||= tex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4fc3f7'); gr.addColorStop(1, '#b3e5fc');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff176'; g.beginPath(); g.arc(200, 34, 18, 0, 7); g.fill();
    g.fillStyle = '#66bb6a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, 92 - Math.sin(x / 30) * 14); g.lineTo(w, h); g.fill();
    g.fillStyle = '#ffffff'; for (const [x, y] of [[40, 30], [120, 22]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.arc(x + 14, y - 4, 14, 0, 7); g.arc(x + 28, y, 11, 0, 7); g.fill(); }
    g.fillStyle = '#ff7043'; g.beginPath(); g.arc(90, 88, 14, 0, 7); g.fill(); g.fillStyle = '#212121'; g.beginPath(); g.arc(85, 84, 2, 0, 7); g.arc(95, 84, 2, 0, 7); g.fill();
  }));
}
function artTex(seed) {
  return (TX[`art${seed}`] ||= tex(128, 96, (g, w, h) => {
    SEED = 100 + seed;
    g.fillStyle = ['#fff8e1', '#e3f2fd', '#fce4ec'][seed % 3]; g.fillRect(0, 0, w, h);
    const cols = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043'];
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 6]; g.globalAlpha = 0.8; g.beginPath(); g.arc(rnd() * w, rnd() * h, 6 + rnd() * 18, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }, false));
}
function keysTex() {
  return (TX.keys ||= tex(256, 32, (g, w, h) => {
    g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h);
    const kw = w / 21;
    g.fillStyle = '#9e9e9e'; for (let k = 0; k <= 21; k++) g.fillRect(k * kw, 0, 1, h);
    g.fillStyle = '#212121';
    for (let k = 0; k < 21; k++) if ([0, 1, 3, 4, 5].includes(k % 7)) g.fillRect(k * kw + kw * 0.65, 0, kw * 0.7, h * 0.6);
  }, false));
}
function rugTex(c) {
  return (TX[`rug${c}`] ||= tex(256, 256, (g, w, h) => {
    SEED = 23;
    g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill();
    g.strokeStyle = sh(c, 1.25); g.lineWidth = 10; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 20, h / 2 - 20, 0, 0, 7); g.stroke();
    g.strokeStyle = sh(c, 0.8); g.lineWidth = 4; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 34, h / 2 - 34, 0, 0, 7); g.stroke();
    g.fillStyle = sh(c, 1.2); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 60, 9, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.clip(); noise(g, w, h, 3000, 0.07); g.restore();
  }, false));
}

// ---------------------------------------------------------------- los muebles
const FURN = {
  bed(k, it, ctx) {
    const c = colorOf(it);
    k.box(0.04, 0.06, 0.04, 1.96, 0.32, 2.96, MWOOD);
    for (const [x, z] of [[0.08, 2.9], [1.92, 2.9]]) k.box(x - 0.05, 0, z - 0.05, x + 0.05, 0.08, z + 0.05, DWOOD);
    k.box(0.1, 0.32, 0.1, 1.9, 0.52, 2.9, '#fafafa');
    k.box(0.07, 0.47, 0.95, 1.93, 0.6, 2.93, c);
    k.box(0.07, 0.59, 0.95, 1.93, 0.63, 1.3, sh(c, 1.22));
    k.box(0.05, 0.3, 1.2, 0.08, 0.58, 2.9, sh(c, 0.85)); k.box(1.92, 0.3, 1.2, 1.95, 0.58, 2.9, sh(c, 0.85));
    k.sph(1, 0.62, 0.5, 0.3, '#ffffff', 2.4, 0.45, 1.05);
    k.box(0, 0, 0, 2, 1.12, 0.14, '#795548');
    k.cylR(1, 1.12, 0.07, 0.07, 2, 0, 0, Math.PI / 2, '#6d4c41');
    k.box(0, 0, 2.86, 2, 0.58, 3, '#795548');
    ctx.head = [1, 0.68, 0.62];
  },
  bedroyal(k, it, ctx) {
    FURN.bed(k, it, ctx);
    const c = colorOf(it);
    for (const [x, z] of [[0.06, 0.06], [1.94, 0.06], [0.06, 2.94], [1.94, 2.94]]) k.cyl(x, 0, z, 0.06, 2.35, GOLD);
    k.box(0, 2.3, 0, 2, 2.42, 3, c);
    k.box(-0.02, 2.24, -0.02, 2.02, 2.3, 3.02, GOLD);
    k.box(0, 1.0, 0, 2, 1.55, 0.14, sh(c, 0.9));
    k.sph(1, 1.55, 0.07, 0.22, GOLD, 1.2, 1, 0.4);
    const drape = new THREE.MeshStandardMaterial({ color: sh(c, 1.25), transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.8 });
    for (const x of [0.03, 1.97]) { const m = plane(2.9, 1.3, drape); m.rotation.y = Math.PI / 2; m.position.set(x, 1.65, 1.5); k.mesh(m, false); }
    ctx.head = [1, 0.68, 0.62];
  },
  nightstand(k, it, ctx) {
    k.box(0.1, 0, 0.15, 0.9, 0.6, 0.9, WOOD);
    k.box(0.16, 0.32, 0.9, 0.84, 0.34, 0.91, DWOOD);
    k.sph(0.5, 0.46, 0.93, 0.04, GOLD);
    k.cyl(0.5, 0.6, 0.45, 0.12, 0.04, '#eceff1');
    k.cyl(0.5, 0.64, 0.45, 0.03, 0.3, '#eceff1');
    lampShade(k, ctx, 0.5, 0.86, 0.45, 0.24, 0.15, 0.28, '#ffe0b2');
  },
  floorlamp(k, it, ctx) {
    k.cyl(0.5, 0, 0.5, 0.24, 0.05, '#455a64');
    k.cyl(0.5, 0.05, 0.5, 0.03, 1.5, '#455a64');
    lampShade(k, ctx, 0.5, 1.45, 0.5, 0.3, 0.2, 0.34, '#fff3e0');
  },
  candelabra(k, it, ctx) {
    k.cyl(0.5, 0, 0.5, 0.22, 0.06, GOLD); k.cyl(0.5, 0.06, 0.5, 0.04, 1.2, GOLD);
    k.box(0.15, 1.2, 0.47, 0.85, 1.25, 0.53, GOLD);
    const fm = glowMat('#ffb300'); fm.emissiveIntensity = 1.5;
    for (const x of [0.18, 0.5, 0.82]) {
      k.cyl(x, 1.25, 0.5, 0.045, 0.25, '#fffde7');
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 8), fm); f.position.set(x, 1.56, 0.5); k.mesh(f, false);
      ctx.flames = ctx.flames || []; ctx.flames.push(f);
    }
    ctx.light = { x: 0.5, y: 1.6, z: 0.5, color: '#ffb74d', kind: 'lamp', power: 1 };
    ctx.glow = [fm];
  },
  bookshelf(k, it) {
    SEED = 30 + (it.uid || 1) * 7;
    k.box(0.05, 0, 0.1, 1.95, 1.9, 0.2, MWOOD);
    k.box(0.05, 0, 0.1, 0.13, 1.9, 0.95, MWOOD); k.box(1.87, 0, 0.1, 1.95, 1.9, 0.95, MWOOD);
    const cols = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00897b', '#6d4c41', '#d81b60'];
    for (let s = 0; s < 4; s++) {
      const y = s * 0.46;
      k.box(0.05, y, 0.1, 1.95, y + 0.05, 0.95, MWOOD);
      let x = 0.16;
      while (x < 1.8) {
        const bw = 0.06 + rnd() * 0.07; const bh = 0.24 + rnd() * 0.14;
        if (rnd() < 0.08) { x += 0.08; continue; }
        k.box(x, y + 0.05, 0.25, Math.min(1.84, x + bw), y + 0.05 + bh, 0.85, cols[Math.floor(rnd() * cols.length)]);
        x += bw + 0.005;
      }
    }
    k.box(0.05, 1.86, 0.1, 1.95, 1.92, 0.98, DWOOD);
  },
  wardrobe(k, it) {
    const c = colorOf(it);
    k.box(0.04, 0.05, 0.1, 0.96, 2.0, 0.95, c);
    k.box(0.495, 0.12, 0.95, 0.505, 1.92, 0.96, sh(c, 0.7));
    k.sph(0.44, 1.0, 0.97, 0.035, GOLD); k.sph(0.56, 1.0, 0.97, 0.035, GOLD);
    k.box(0, 1.98, 0.06, 1, 2.08, 0.99, sh(c, 0.85));
    k.box(0.06, 0, 0.12, 0.94, 0.06, 0.93, sh(c, 0.6));
    k.box(0.1, 0.45, 0.955, 0.45, 1.75, 0.965, '#cfe8f5', 2);
  },
  sofa(k, it) { seat(k, colorOf(it), 3); },
  armchair(k, it) { seat(k, colorOf(it), 1); },
  throne(k, it) {
    const c = colorOf(it);
    k.box(0.1, 0, 0.2, 0.9, 0.42, 0.92, GOLD);
    k.box(0.15, 0.42, 0.25, 0.85, 0.52, 0.92, c);
    k.box(0.1, 0, 0.08, 0.9, 1.75, 0.25, GOLD);
    k.box(0.17, 0.5, 0.24, 0.83, 1.6, 0.27, c);
    k.sph(0.5, 1.75, 0.165, 0.38, GOLD, 1.05, 0.7, 0.3);
    k.sph(0.5, 2.0, 0.165, 0.07, '#e91e63');
    for (const x of [0.04, 0.84]) k.box(x, 0, 0.2, x + 0.12, 0.72, 0.95, GOLD);
  },
  tv(k, it, ctx) {
    k.box(0.15, 0.05, 0.15, 2.85, 0.5, 0.85, MWOOD);
    for (const x of [0.2, 2.8]) k.box(x - 0.05, 0, 0.2, x + 0.05, 0.05, 0.8, DWOOD);
    k.box(0.25, 0.2, 0.14, 1.45, 0.22, 0.15, DWOOD); k.box(1.55, 0.2, 0.14, 2.75, 0.22, 0.15, DWOOD);
    k.box(1.3, 0.5, 0.42, 1.7, 0.56, 0.62, '#37474f');
    k.box(1.45, 0.56, 0.5, 1.55, 0.7, 0.55, '#37474f');
    k.box(0.45, 0.66, 0.4, 2.55, 1.6, 0.56, '#263238', 1);
    const sm = glowMat('#ffffff', { base: '#0d1117', map: tvTex() });
    sm.roughness = 0.2;
    const s = plane(1.98, 0.84, sm); s.rotation.y = Math.PI; s.position.set(1.5, 1.13, 0.395); k.mesh(s, false);
    ctx.screen = sm;
    ctx.light = { x: 1.5, y: 1.1, z: -0.3, color: '#90caf9', kind: 'tv', power: 0 };
  },
  rug(k, it) {
    const c = colorOf(it);
    const m = plane(2.9, 2.9, new THREE.MeshStandardMaterial({ map: rugTex(c), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(1.5, 0.012, 1.5);
    k.mesh(m, false);
  },
  fridge(k) {
    k.box(0.08, 0.02, 0.12, 0.92, 1.88, 0.92, '#eceff1', 1);
    k.box(0.08, 1.26, 0.92, 0.92, 1.28, 0.93, METAL);
    k.box(0.78, 0.55, 0.93, 0.83, 1.15, 0.98, '#90a4ae', 2); k.box(0.78, 1.36, 0.93, 0.83, 1.75, 0.98, '#90a4ae', 2);
    k.sph(0.3, 1.5, 0.93, 0.05, '#ef5350', 1, 1, 0.4); k.sph(0.45, 1.6, 0.93, 0.05, '#66bb6a', 1, 1, 0.4); k.box(0.22, 0.8, 0.925, 0.42, 1.05, 0.93, '#fff59d');
  },
  stove(k, it, ctx) {
    k.box(0.06, 0, 0.12, 0.94, 0.84, 0.94, '#eceff1', 1);
    k.box(0.06, 0.84, 0.12, 0.94, 0.88, 0.94, '#263238', 1);
    k.box(0.16, 0.18, 0.94, 0.84, 0.62, 0.95, '#37474f', 1);
    k.box(0.2, 0.66, 0.94, 0.8, 0.69, 0.98, METAL, 2);
    for (const x of [0.25, 0.5, 0.75]) k.sph(x, 0.76, 0.95, 0.035, '#424242');
    const fm = glowMat('#ff6d00', { base: '#212121' });
    for (const [x, z] of [[0.3, 0.35], [0.7, 0.35], [0.3, 0.72], [0.7, 0.72]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 16), fm); b.position.set(x, 0.887, z); k.mesh(b, false);
    }
    k.cyl(0.3, 0.89, 0.35, 0.15, 0.16, METAL, 0.15, 18, 2); k.box(0.42, 1.0, 0.33, 0.58, 1.02, 0.37, '#212121');
    ctx.fire = fm;
  },
  sink(k, it, ctx) {
    k.box(0.05, 0, 0.12, 0.95, 0.82, 0.95, '#fafafa');
    k.box(0.05, 0.82, 0.1, 0.95, 0.86, 0.97, '#cfd8dc', 1);
    k.box(0.22, 0.8, 0.28, 0.78, 0.865, 0.78, '#78909c', 2);
    k.box(0.12, 0.35, 0.95, 0.88, 0.37, 0.96, '#b0bec5');
    k.cyl(0.5, 0.86, 0.2, 0.03, 0.26, METAL, 0.03, 10, 2); k.box(0.47, 1.08, 0.2, 0.53, 1.12, 0.38, METAL, 2);
    const wm = new THREE.MeshStandardMaterial({ color: '#b3e5fc', transparent: true, opacity: 0.7, emissive: '#4fc3f7', emissiveIntensity: 0.3 });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 8), wm); w.position.set(0.5, 0.98, 0.37); w.visible = false; k.mesh(w, false);
    ctx.water = w;
  },
  dining(k, it, ctx) {
    k.box(0.35, 0.7, 0.3, 1.65, 0.76, 1.7, WOOD);
    k.box(0.38, 0.73, 0.33, 1.62, 0.765, 1.67, '#fff8e1');
    for (const [x, z] of [[0.45, 0.4], [1.55, 0.4], [0.45, 1.6], [1.55, 1.6]]) k.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.7, z + 0.04, MWOOD);
    for (const side of [0, 1]) {
      const x0 = side ? 1.7 : 0.05;
      k.box(x0, 0.42, 0.75, x0 + 0.25, 0.47, 1.25, '#ffcc80');
      for (const [dx, dz] of [[0.03, 0.78], [0.22, 0.78], [0.03, 1.22], [0.22, 1.22]]) k.box(x0 + dx - 0.02, 0, dz - 0.02, x0 + dx + 0.02, 0.42, dz + 0.02, MWOOD);
      const bx = side ? x0 + 0.21 : x0;
      k.box(bx, 0.42, 0.75, bx + 0.04, 1.0, 1.25, MWOOD);
    }
    k.cyl(1.0, 0.765, 1.0, 0.18, 0.06, '#ffffff', 0.2); k.sph(0.95, 0.85, 1.0, 0.06, '#e53935'); k.sph(1.06, 0.85, 0.98, 0.06, '#ffeb3b'); k.sph(1.0, 0.86, 1.07, 0.055, '#8bc34a');
    const plate = new THREE.Group();
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffb74d', roughness: 0.7 }));
    food.scale.y = 0.5; food.position.y = 0.04;
    plate.add(pm, food); plate.position.set(0.65, 0.78, 1.0); plate.visible = false;
    k.group.add(plate);
    ctx.plate = plate;
  },
  desk(k, it, ctx) {
    k.box(0.1, 0.72, 0.1, 1.9, 0.78, 0.95, MWOOD);
    k.box(1.3, 0, 0.12, 1.88, 0.72, 0.92, '#795548');
    k.box(1.35, 0.5, 0.92, 1.83, 0.52, 0.93, DWOOD); k.box(1.35, 0.25, 0.92, 1.83, 0.27, 0.93, DWOOD);
    k.box(0.12, 0, 0.12, 0.2, 0.72, 0.2, '#795548'); k.box(0.12, 0, 0.82, 0.2, 0.72, 0.9, '#795548');
    k.box(0.6, 0.78, 0.25, 1.4, 0.8, 0.45, '#37474f'); k.box(0.95, 0.8, 0.28, 1.05, 0.95, 0.32, '#37474f');
    k.box(0.55, 0.95, 0.25, 1.45, 1.45, 0.3, '#263238', 1);
    k.box(0.65, 0.78, 0.55, 1.35, 0.8, 0.72, '#eceff1');
    const sm = glowMat('#80d8ff', { base: '#102027' }); sm.roughness = 0.25;
    const s = plane(0.82, 0.42, sm); s.position.set(1, 1.2, 0.305); k.mesh(s, false);
    ctx.screen2 = sm;
    // silla
    k.box(0.7, 0.42, 1.2, 1.3, 0.48, 1.7, '#ef5350'); k.box(0.7, 0.48, 1.62, 1.3, 1.0, 1.7, '#ef5350');
    k.cyl(1.0, 0.05, 1.45, 0.03, 0.37, '#424242'); k.cyl(1.0, 0, 1.45, 0.25, 0.05, '#424242');
  },
  shower(k, it, ctx) {
    k.box(0.05, 0, 0.05, 1.95, 0.12, 1.95, '#eceff1', 1);
    k.box(0.05, 0.12, 0.05, 1.95, 2.25, 0.12, '#b3e5fc', 1);
    k.box(0.05, 0.12, 0.05, 0.12, 2.25, 1.95, '#b3e5fc', 1);
    k.cyl(1.0, 1.4, 0.15, 0.025, 0.75, METAL, 0.025, 8, 2); k.box(0.97, 2.1, 0.12, 1.03, 2.14, 0.4, METAL, 2); k.cyl(1.0, 2.04, 0.42, 0.12, 0.06, METAL, 0.08, 16, 2);
    const glass = new THREE.MeshPhysicalMaterial({ color: '#e1f5fe', transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide });
    const p1 = plane(1.85, 2.1, glass); p1.position.set(1.0, 1.17, 1.95); k.mesh(p1, false);
    const p2 = plane(1.85, 2.1, glass); p2.rotation.y = Math.PI / 2; p2.position.set(1.95, 1.17, 1.0); k.mesh(p2, false);
    const wm = new THREE.MeshStandardMaterial({ color: '#b3e5fc', transparent: true, opacity: 0.35, emissive: '#4fc3f7', emissiveIntensity: 0.2, depthWrite: false });
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.9, 16, 1, true), wm); w.position.set(1, 1.05, 0.55); w.visible = false; k.mesh(w, false);
    ctx.water = w;
  },
  bathtub(k, it, ctx) {
    k.box(0.05, 0.1, 0.1, 1.95, 0.58, 0.95, '#fafafa', 1);
    k.box(0.15, 0.4, 0.2, 1.85, 0.585, 0.85, '#e0f2f1');
    for (const [x, z] of [[0.15, 0.2], [1.85, 0.2], [0.15, 0.85], [1.85, 0.85]]) k.sph(x, 0.06, z, 0.07, GOLD);
    k.cyl(1.85, 0.58, 0.52, 0.03, 0.22, GOLD, 0.03, 10, 2); k.box(1.72, 0.78, 0.5, 1.88, 0.81, 0.54, GOLD, 2);
    const wm = new THREE.MeshStandardMaterial({ color: '#81d4fa', transparent: true, opacity: 0.75, roughness: 0.05, emissive: '#29b6f6', emissiveIntensity: 0.15 });
    const w = plane(1.68, 0.63, wm); w.rotation.x = -Math.PI / 2; w.position.set(1, 0.52, 0.525); k.mesh(w, false);
    k.sph(0.55, 0.56, 0.45, 0.07, '#ffeb3b'); k.sph(0.6, 0.62, 0.45, 0.045, '#ffeb3b'); k.cone(0.66, 0.6, 0.45, 0.02, 0.05, '#ff9800', 6);
    ctx.head = [1.05, 0.6, 0.52];
    ctx.headUp = true;
  },
  toybox(k, it) {
    const c = colorOf(it);
    k.box(0.1, 0, 0.2, 0.9, 0.5, 0.85, c);
    k.box(0.1, 0.22, 0.85, 0.9, 0.3, 0.86, sh(c, 1.25));
    k.boxR(0.5, 0.62, 0.2, 0.82, 0.05, 0.6, -1.1, 0, 0, sh(c, 0.9));
    k.sph(0.35, 0.58, 0.5, 0.13, '#ef5350'); k.box(0.55, 0.5, 0.35, 0.75, 0.7, 0.55, '#ffeb3b'); k.sph(0.62, 0.78, 0.62, 0.08, '#8d6e63');
  },
  easel(k, it) {
    k.boxR(0.32, 0.65, 0.5, 0.05, 1.35, 0.05, 0.12, 0, 0.18, MWOOD); k.boxR(0.68, 0.65, 0.5, 0.05, 1.35, 0.05, 0.12, 0, -0.18, MWOOD);
    k.boxR(0.5, 0.6, 0.2, 0.05, 1.2, 0.05, -0.35, 0, 0, MWOOD);
    k.box(0.22, 0.55, 0.55, 0.78, 0.6, 0.68, MWOOD);
    k.boxR(0.5, 0.95, 0.6, 0.6, 0.72, 0.03, -0.12, 0, 0, '#fafafa');
    const m = plane(0.55, 0.66, new THREE.MeshStandardMaterial({ map: artTex(it.uid || 0), roughness: 0.8 }));
    m.rotation.x = -0.12; m.position.set(0.5, 0.95, 0.62); k.mesh(m, false);
  },
  piano(k) {
    k.box(0.05, 0.1, 0.12, 1.95, 1.25, 0.6, '#1b1b1b', 1);
    k.box(0.05, 0.62, 0.6, 1.95, 0.72, 0.95, '#1b1b1b', 1);
    k.box(0.05, 0, 0.15, 0.15, 0.62, 0.9, '#1b1b1b', 1); k.box(1.85, 0, 0.15, 1.95, 0.62, 0.9, '#1b1b1b', 1);
    k.box(0.3, 1.0, 0.6, 1.7, 1.03, 0.66, GOLD, 2);
    k.boxR(1, 1.12, 0.63, 0.7, 0.28, 0.02, -0.25, 0, 0, '#fafafa');
    const m = plane(1.7, 0.24, new THREE.MeshStandardMaterial({ map: keysTex(), roughness: 0.4 }));
    m.rotation.x = -Math.PI / 2; m.position.set(1, 0.725, 0.8); k.mesh(m, false);
    k.box(0.45, 0.4, 1.05, 1.55, 0.48, 1.35, '#1b1b1b', 1);
  },
  aquarium(k, it, ctx) {
    k.box(0.05, 0, 0.15, 1.95, 0.62, 0.9, '#5d4037');
    k.box(0.05, 1.43, 0.15, 1.95, 1.5, 0.9, '#263238');
    k.box(0.1, 0.62, 0.2, 1.9, 0.7, 0.85, '#d7ccc8');
    for (const x of [0.35, 0.6, 1.5]) k.cone(x, 0.7, 0.45, 0.06, 0.4 + (x % 0.3), '#43a047', 7);
    k.sph(1.2, 0.72, 0.6, 0.1, '#9e9e9e', 1.4, 0.7, 1);
    const wm = new THREE.MeshPhysicalMaterial({ color: '#4dd0e1', transparent: true, opacity: 0.38, roughness: 0.05, emissive: '#00acc1', emissiveIntensity: 0.25 });
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.73, 0.65), wm); w.position.set(1, 1.065, 0.525); k.mesh(w, false);
    const fish = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: ['#ff7043', '#ffca28', '#ef5350', '#7e57c2'][i], roughness: 0.4 }));
      f.scale.set(1.6, 1, 0.7);
      k.mesh(f, false); fish.push(f);
    }
    ctx.fish = fish;
  },
  trampoline(k, it) {
    const c = colorOf(it);
    for (const [x, z] of [[0.35, 0.35], [1.65, 0.35], [0.35, 1.65], [1.65, 1.65]]) k.cyl(x, 0, z, 0.04, 0.45, '#455a64');
    k.cyl(1, 0.42, 1, 0.95, 0.07, c, 0.95, 32);
    k.cyl(1, 0.44, 1, 0.8, 0.04, '#212121', 0.8, 32);
  },
  slide(k, it) {
    k.box(0.1, 1.15, 0.1, 0.9, 1.22, 0.9, '#ef5350');
    for (const [x, z] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) k.box(x - 0.04, 0, z - 0.04, x + 0.04, 1.6, z + 0.04, '#1e88e5');
    k.box(0.08, 1.55, 0.08, 0.92, 1.62, 0.92, '#fdd835');
    for (let s = 0; s < 4; s++) k.box(0.15, 0.25 + s * 0.27, 0.0, 0.85, 0.29 + s * 0.27, 0.08, '#fdd835');
    k.boxR(1.35, 0.62, 0.5, 1.3, 0.06, 0.7, 0, 0, -0.78, '#fdd835');
    k.boxR(1.35, 0.68, 0.17, 1.3, 0.14, 0.04, 0, 0, -0.78, '#fbc02d'); k.boxR(1.35, 0.68, 0.83, 1.3, 0.14, 0.04, 0, 0, -0.78, '#fbc02d');
  },
  doghouse(k) {
    k.box(0.1, 0, 0.15, 0.9, 0.6, 0.9, '#ef9a9a');
    k.boxR(0.3, 0.75, 0.52, 0.5, 0.05, 0.9, 0, 0, 0.8, '#c62828'); k.boxR(0.7, 0.75, 0.52, 0.5, 0.05, 0.9, 0, 0, -0.8, '#c62828');
    k.box(0.35, 0, 0.9, 0.65, 0.4, 0.91, '#3e2723');
    k.cyl(0.5, 0.4, 0.905, 0.15, 0.005, '#3e2723');
  },
  plant(k) { pot(k, 0.5, 0.5, 0.2, 0.32, '#d84315'); for (let i = 0; i < 6; i++) k.sph(0.5 + Math.cos(i) * 0.12, 0.5 + (i % 3) * 0.12, 0.5 + Math.sin(i * 2) * 0.1, 0.16, i % 2 ? '#43a047' : '#66bb6a', 1, 0.8, 1); },
  bigplant(k) { pot(k, 0.5, 0.5, 0.25, 0.42, '#6d4c41'); k.cyl(0.5, 0.4, 0.5, 0.03, 0.6, '#5d4037'); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.sph(0.5 + Math.cos(a) * 0.22, 0.95 + (i % 3) * 0.15, 0.5 + Math.sin(a) * 0.22, 0.2, i % 2 ? '#2e7d32' : '#388e3c', 1.2, 0.5, 0.7); } },
  cactus(k) { pot(k, 0.5, 0.5, 0.2, 0.3, '#ff8a65'); k.cyl(0.5, 0.3, 0.5, 0.12, 0.5, '#388e3c'); k.sph(0.5, 0.8, 0.5, 0.12, '#388e3c'); k.cyl(0.36, 0.5, 0.5, 0.06, 0.2, '#43a047'); k.sph(0.36, 0.7, 0.5, 0.06, '#43a047'); k.sph(0.5, 0.93, 0.5, 0.05, '#f48fb1'); },
  flowers(k) { pot(k, 0.5, 0.5, 0.18, 0.3, '#90caf9'); const fc = ['#ef5350', '#fdd835', '#ab47bc', '#ff7043', '#ec407a']; for (let i = 0; i < 5; i++) { const x = 0.5 + Math.cos(i * 1.3) * 0.1; const z = 0.5 + Math.sin(i * 1.3) * 0.1; k.cyl(x, 0.3, z, 0.012, 0.3 + (i % 2) * 0.1, '#388e3c', 0.012, 6); k.sph(x, 0.62 + (i % 2) * 0.1, z, 0.07, fc[i]); k.sph(x, 0.62 + (i % 2) * 0.1, z + 0.02, 0.03, '#fff59d'); } },
  flowerbed(k) {
    k.box(0.05, 0, 0.1, 1.95, 0.3, 0.9, MWOOD); k.box(0.12, 0.3, 0.17, 1.88, 0.32, 0.83, '#5d4037');
    const fc = ['#ef5350', '#fdd835', '#ab47bc', '#ff7043', '#ffffff', '#ec407a'];
    for (let i = 0; i < 12; i++) { const x = 0.25 + (i % 6) * 0.3; const z = 0.32 + Math.floor(i / 6) * 0.35; k.cyl(x, 0.32, z, 0.012, 0.18, '#388e3c', 0.012, 6); k.sph(x, 0.52, z, 0.07, fc[i % 6]); }
  },
  crib(k, it, ctx) {
    k.box(0.08, 0.3, 0.1, 0.92, 0.38, 0.9, '#fafafa');
    k.box(0.1, 0.38, 0.12, 0.9, 0.46, 0.88, '#bbdefb');
    for (const z of [0.1, 0.9]) for (let i = 0; i <= 8; i++) k.box(0.08 + i * 0.105 - 0.015, 0.3, z - 0.015, 0.08 + i * 0.105 + 0.015, 0.95, z + 0.015, '#fafafa');
    for (const x of [0.08, 0.92]) for (let i = 0; i <= 8; i++) k.box(x - 0.015, 0.3, 0.1 + i * 0.1 - 0.015, x + 0.015, 0.95, 0.1 + i * 0.1 + 0.015, '#fafafa');
    for (const [x, z] of [[0.08, 0.1], [0.92, 0.1], [0.08, 0.9], [0.92, 0.9]]) k.box(x - 0.03, 0, z - 0.03, x + 0.03, 1.0, z + 0.03, '#f8bbd0');
    k.box(0.06, 0.95, 0.08, 0.94, 0.99, 0.12, '#f8bbd0'); k.box(0.06, 0.95, 0.88, 0.94, 0.99, 0.92, '#f8bbd0');
    k.cyl(0.88, 0.95, 0.12, 0.012, 0.75, '#fafafa', 0.012, 6);
    const mob = new THREE.Group(); mob.position.set(0.6, 1.62, 0.4);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshStandardMaterial({ color: ['#fff176', '#81d4fa', '#f48fb1', '#a5d6a7'][i], emissive: '#ffffff', emissiveIntensity: 0.15 })); s.position.set(Math.cos(i * 1.57) * 0.18, -0.15, Math.sin(i * 1.57) * 0.18); mob.add(s); }
    k.group.add(mob);
    ctx.mobile = mob;
    ctx.crib = [0.5, 0.5, 0.5];
  },
  tree(k, it, ctx) {
    k.cyl(0.5, 0, 0.5, 0.13, 1.2, '#6d4c41', 0.09, 10);
    const s = ctx.season;
    const leaf = s === 'otono' ? ['#ef6c00', '#ffa000', '#d84315'] : s === 'invierno' ? ['#eceff1', '#cfd8dc', '#b0bec5'] : ['#43a047', '#388e3c', '#66bb6a'];
    k.sph(0.5, 1.6, 0.5, 0.55, leaf[0], 1, 0.85, 1); k.sph(0.28, 1.45, 0.6, 0.36, leaf[1]); k.sph(0.72, 1.5, 0.42, 0.38, leaf[2]); k.sph(0.55, 1.95, 0.45, 0.32, leaf[1]);
    if (s === 'primavera') for (let i = 0; i < 10; i++) k.sph(0.5 + Math.cos(i * 2.1) * 0.45, 1.5 + Math.sin(i * 1.7) * 0.35, 0.5 + Math.sin(i * 2.1) * 0.45, 0.06, '#f8bbd0');
    if (s === 'verano') for (let i = 0; i < 7; i++) k.sph(0.5 + Math.cos(i * 2.1) * 0.48, 1.45 + Math.sin(i * 1.7) * 0.3, 0.5 + Math.sin(i * 2.1) * 0.48, 0.07, '#e53935');
  },
  xmastree(k, it, ctx) {
    k.cyl(0.5, 0, 0.5, 0.2, 0.22, '#c62828', 0.17);
    k.cyl(0.5, 0.2, 0.5, 0.06, 0.25, '#5d4037');
    for (let i = 0; i < 4; i++) k.cone(0.5, 0.35 + i * 0.38, 0.5, 0.5 - i * 0.1, 0.62, i % 2 ? '#2e7d32' : '#388e3c', 16);
    const bulbs = [];
    const D = ctx.deco || {};
    const cols = TREE_PAL[D.balls] || ['#ff1744', '#ffd600', '#2979ff', '#00e676', '#ff4081'];
    const tin = TREE_TINSEL[D.tinsel] || '#ffd54f';
    k.torus(0.5, 0.62, 0.5, 0.36, tin, Math.PI / 2 + 0.25); k.torus(0.5, 1.05, 0.5, 0.25, tin, Math.PI / 2 - 0.25);
    for (let i = 0; i < 18; i++) {
      const lvl = i % 4; const a = i * 2.4; const y = 0.5 + lvl * 0.38 + (i % 3) * 0.08; const r = (0.46 - lvl * 0.1) * (1 - ((i % 3) * 0.08) / 0.62) * 0.85;
      const m = glowMat(cols[i % 5]);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), m); b.position.set(0.5 + Math.cos(a) * r, y, 0.5 + Math.sin(a) * r); k.mesh(b, false);
      bulbs.push(m);
    }
    const top = D.top || 'star';
    const sm = glowMat({ star: '#ffd600', heart: '#ff4081', snow: '#b3e5fc', crown: '#ffca28', angel: '#ffffff' }[top] || '#ffd600'); sm.emissiveIntensity = 1.2;
    const star = new THREE.Group(); star.position.set(0.5, 1.95, 0.5); k.group.add(star);
    if (top === 'heart') { for (const dx of [-0.06, 0.06]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), sm); b.position.set(dx, 0.03, 0); star.add(b); } const c = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.15, 12), sm); c.rotation.z = Math.PI; c.position.y = -0.07; star.add(c); }
    else if (top === 'crown') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.1, 16, 1, true), sm); sm.side = THREE.DoubleSide; star.add(c); for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), sm); q.position.set(Math.cos(i * 1.26) * 0.12, 0.07, Math.sin(i * 1.26) * 0.12); star.add(q); } }
    else if (top === 'angel') { const body = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 12), sm); body.position.y = -0.02; const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffe0b2' })); head.position.y = 0.12; const hm = glowMat('#ffd600'); hm.emissiveIntensity = 1.5; const halo = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16), hm); halo.rotation.x = Math.PI / 2; halo.position.y = 0.2; star.add(body, head, halo); }
    else { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), sm); o.scale.set(1, 1.2, top === 'snow' ? 1 : 0.5); star.add(o); }
    ctx.bulbs = bulbs; ctx.star = star;
    const gifts = new THREE.Group();
    for (const [x, z, c] of [[0.18, 0.85, '#e53935'], [0.82, 0.8, '#1e88e5'], [0.5, 0.95, '#43a047']]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); b.position.set(x, 0.09, z); b.castShadow = true;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.19, 0.04), new THREE.MeshStandardMaterial({ color: '#fff59d' })); r.position.copy(b.position);
      gifts.add(b, r);
    }
    k.group.add(gifts); gifts.visible = false;
    ctx.gifts = gifts;
    ctx.light = { x: 0.5, y: 1.2, z: 0.9, color: '#ffcc80', kind: 'xmas', power: 0.5 };
  },
  snowman(k) {
    k.sph(0.5, 0.28, 0.5, 0.3, '#ffffff'); k.sph(0.5, 0.72, 0.5, 0.22, '#ffffff'); k.sph(0.5, 1.05, 0.5, 0.16, '#ffffff');
    k.cone(0.5, 1.04, 0.64, 0.035, 0.15, '#ff7043', 8); k.add(UCONE(8), k.m(0.5, 1.05, 0.64, 0.035, 0.16, 0.035, Math.PI / 2, 0, 0), '#ff7043');
    k.sph(0.45, 1.1, 0.64, 0.02, '#212121'); k.sph(0.55, 1.1, 0.64, 0.02, '#212121');
    k.cyl(0.5, 1.17, 0.5, 0.14, 0.03, '#212121'); k.cyl(0.5, 1.2, 0.5, 0.1, 0.16, '#212121');
    k.torus(0.5, 0.9, 0.5, 0.17, '#e53935');
    for (const y of [0.6, 0.75]) k.sph(0.5, y, 0.71, 0.025, '#212121');
  },
  fireplace(k, it, ctx) {
    k.box(0.0, 0, 0.1, 2, 1.35, 0.75, '#bcaaa4');
    for (let y = 0; y < 1.35; y += 0.22) for (let x = (y / 0.22) % 2 ? -0.15 : 0; x < 2; x += 0.3) k.box(Math.max(0, x + 0.01), y + 0.01, 0.74, Math.min(2, x + 0.29), y + 0.21, 0.76, sh('#bcaaa4', 0.9 + ((x * 7 + y * 13) % 1) * 0.2));
    k.box(0.45, 0.08, 0.5, 1.55, 0.85, 0.77, '#3e2723');
    k.box(-0.08, 1.3, 0.05, 2.08, 1.42, 0.85, '#8d6e63');
    k.cylR(0.85, 0.15, 0.62, 0.07, 0.6, 0, 0.3, Math.PI / 2, '#5d4037'); k.cylR(1.15, 0.15, 0.6, 0.07, 0.6, 0, -0.3, Math.PI / 2, '#6d4c41');
    const fm = glowMat('#ff6d00', { base: '#ff9100' }); fm.emissiveIntensity = 1.6;
    const fm2 = glowMat('#ffd600', { base: '#ffe082' }); fm2.emissiveIntensity = 1.8;
    const flames = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), i % 2 ? fm2 : fm); f.position.set(0.75 + i * 0.17, 0.36, 0.62); k.mesh(f, false); flames.push(f);
    }
    ctx.flames = flames;
    ctx.light = { x: 1, y: 0.6, z: 1.1, color: '#ff8a3d', kind: 'fire', power: 1 };
    if (ctx.xmas) for (const x of [0.4, 1.0, 1.6]) { k.box(x - 0.08, 1.05, 0.78, x + 0.08, 1.3, 0.8, '#e53935'); k.box(x - 0.08, 1.05, 0.78, x + 0.12, 1.1, 0.8, '#ffffff'); }
  },
  teddy(k) {
    const b = '#a1887f';
    k.sph(0.5, 0.35, 0.5, 0.3, b, 1, 1.05, 0.9); k.sph(0.5, 0.82, 0.52, 0.24, b);
    k.sph(0.33, 1.0, 0.5, 0.08, b); k.sph(0.67, 1.0, 0.5, 0.08, b); k.sph(0.33, 1.0, 0.53, 0.045, '#d7ccc8'); k.sph(0.67, 1.0, 0.53, 0.045, '#d7ccc8');
    k.sph(0.5, 0.77, 0.72, 0.09, '#d7ccc8', 1, 0.8, 0.7); k.sph(0.5, 0.8, 0.79, 0.03, '#3e2723');
    k.sph(0.42, 0.88, 0.73, 0.025, '#212121'); k.sph(0.58, 0.88, 0.73, 0.025, '#212121');
    k.sph(0.26, 0.45, 0.62, 0.1, b, 1, 1.5, 1); k.sph(0.74, 0.45, 0.62, 0.1, b, 1, 1.5, 1);
    k.sph(0.36, 0.1, 0.72, 0.11, b, 1, 0.8, 1.3); k.sph(0.64, 0.1, 0.72, 0.11, b, 1, 0.8, 1.3);
    k.sph(0.5, 0.62, 0.7, 0.07, '#e91e63', 1.6, 0.7, 0.6);
  },
  rockinghorse(k) {
    const c = '#ffffff';
    k.boxR(0.5, 0.06, 0.3, 0.06, 0.06, 0.9, 0, 0, 0, '#8d6e63'); k.boxR(0.5, 0.06, 0.7, 0.06, 0.06, 0.9, 0, 0, 0, '#8d6e63');
    k.box(0.1, 0.0, 0.25, 0.9, 0.06, 0.32, '#8d6e63'); k.box(0.1, 0.0, 0.68, 0.9, 0.06, 0.75, '#8d6e63');
    for (const [x, z] of [[0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]]) k.box(x - 0.035, 0.05, z - 0.035, x + 0.035, 0.42, z + 0.035, c);
    k.sph(0.5, 0.52, 0.5, 0.18, c, 2.0, 0.85, 1.0);
    k.boxR(0.82, 0.78, 0.5, 0.12, 0.38, 0.14, 0, 0, -0.4, c); k.sph(0.92, 0.95, 0.5, 0.11, c, 1.5, 0.9, 0.9);
    k.box(0.68, 0.8, 0.46, 0.85, 1.05, 0.54, '#f06292');
    k.sph(0.12, 0.6, 0.5, 0.08, '#f06292', 1, 1.6, 0.8);
    k.box(0.4, 0.66, 0.38, 0.6, 0.7, 0.62, '#e53935');
  },
  telescope(k) {
    for (const a of [0, 2.1, 4.2]) k.boxR(0.5 + Math.cos(a) * 0.14, 0.4, 0.5 + Math.sin(a) * 0.14, 0.035, 0.85, 0.035, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3, MWOOD);
    k.sph(0.5, 0.82, 0.5, 0.06, '#424242');
    k.add(UCYL(0.7, 16), new THREE.Matrix4().compose(new THREE.Vector3(0.5, 0.85, 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0)), new THREE.Vector3(0.09, 0.75, 0.09)).multiply(new THREE.Matrix4().makeTranslation(0, -0.35, 0)), '#3949ab');
  },
  hammock(k, it) {
    const c = colorOf(it);
    for (const x of [0.06, 1.94]) { k.box(x - 0.05, 0, 0.45, x + 0.05, 1.05, 0.55, MWOOD); }
    for (let i = 0; i < 6; i++) { const x = 0.2 + i * 0.32; const y = 0.62 - Math.sin(((i + 0.5) / 6) * Math.PI) * 0.22; k.box(x - 0.17, y, 0.25, x + 0.17, y + 0.05, 0.75, i % 2 ? c : sh(c, 1.2)); }
    k.boxR(0.12, 0.85, 0.5, 0.05, 0.4, 0.04, 0, 0, 0.9, '#d7ccc8'); k.boxR(1.88, 0.85, 0.5, 0.05, 0.4, 0.04, 0, 0, -0.9, '#d7ccc8');
  },
  chest(k) {
    k.box(0.1, 0, 0.2, 0.9, 0.45, 0.85, '#8d6e63');
    k.add(UCYL(1, 16), new THREE.Matrix4().compose(new THREE.Vector3(0.5, 0.45, 0.525), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Vector3(0.325, 0.8, 0.22)).multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0)), '#795548');
    for (const x of [0.22, 0.78]) k.box(x - 0.04, 0, 0.19, x + 0.04, 0.62, 0.86, GOLD);
    k.box(0.44, 0.3, 0.85, 0.56, 0.46, 0.88, GOLD);
  },
};
function seat(k, c, w) {
  const arm = w === 1 ? 0.18 : 0.3;
  k.box(0.06, 0.1, 0.2, w - 0.06, 0.42, 0.95, c);
  const n = w === 1 ? 1 : 3;
  const cw = (w - 0.12 - arm * 2) / n;
  for (let i = 0; i < n; i++) k.box(0.06 + arm + i * cw + 0.01, 0.42, 0.3, 0.06 + arm + (i + 1) * cw - 0.01, 0.56, 0.95, sh(c, 1.08));
  k.box(0.06, 0.1, 0.06, w - 0.06, 0.98, 0.34, c);
  for (let i = 0; i < n; i++) k.box(0.06 + arm + i * cw + 0.02, 0.52, 0.3, 0.06 + arm + (i + 1) * cw - 0.02, 0.92, 0.42, sh(c, 1.05));
  k.box(0.02, 0.1, 0.1, 0.02 + arm, 0.72, 0.98, sh(c, 0.94)); k.box(w - 0.02 - arm, 0.1, 0.1, w - 0.02, 0.72, 0.98, sh(c, 0.94));
  k.cylR(0.02 + arm / 2, 0.72, 0.54, arm / 2, 0.88, Math.PI / 2, 0, 0, sh(c, 0.94)); k.cylR(w - 0.02 - arm / 2, 0.72, 0.54, arm / 2, 0.88, Math.PI / 2, 0, 0, sh(c, 0.94));
  for (const x of [0.12, w - 0.12]) for (const z of [0.16, 0.92]) k.cyl(x, 0, z, 0.04, 0.1, DWOOD);
}
function pot(k, x, z, r, h, c) { k.cyl(x, 0, z, r * 0.8, h, c, r); k.cyl(x, h - 0.04, z, r * 1.05, 0.06, sh(c, 1.1)); k.cyl(x, h - 0.03, z, r * 0.92, 0.04, '#4e342e'); }
function lampShade(k, ctx, x, y, z, rB, rT, h, color) {
  const m = glowMat('#ffd180', { base: color, side: true });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, 20, 1, true), m); s.position.set(x, y + h / 2, z); k.mesh(s);
  ctx.glow = [m];
  ctx.light = { x, y: y + h * 0.4, z, color: '#ffcc80', kind: 'lamp', power: 1 };
}

// ---------------------------------------------------------------- la escena
export function createLife3D() {
  const gl = sharedGL();
  if (!gl) return null;
  const V = { gl, yaw: 0, pitch: 0.95, zoomK: 0, t: 0, sprites: new Map(), disp: [], items: new Map(), sig: '', cutKey: '', houseId: null, season: null };
  const scene = new THREE.Scene();
  V.scene = scene;
  V.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  // cielo
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#64b5f6') }, bottom: { value: new THREE.Color('#e1f5fe') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.12,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
  });
  V.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), skyM);
  V.sky.renderOrder = -10;
  scene.add(V.sky);
  V.stars = starField(600);
  V.stars.scale.setScalar(0.07);
  V.stars.material.transparent = true;
  V.stars.material.fog = false;
  V.sky.add(V.stars);
  // luces
  V.hemi = new THREE.HemisphereLight('#ffffff', '#8d6e63', 1);
  scene.add(V.hemi);
  V.sun = new THREE.DirectionalLight('#fff4e0', 2.2);
  V.sun.castShadow = true;
  V.sun.shadow.mapSize.set(2048, 2048);
  V.sun.shadow.bias = -0.0008;
  V.sun.shadow.normalBias = 0.02;
  scene.add(V.sun, V.sun.target);
  V.moon = new THREE.DirectionalLight('#7986cb', 0);
  scene.add(V.moon, V.moon.target);
  V.points = [];
  for (let i = 0; i < 5; i++) { const p = new THREE.PointLight('#ffcc80', 0, 9, 1.6); scene.add(p); V.points.push(p); }
  V.houseRoot = new THREE.Group();
  V.furnRoot = new THREE.Group();
  V.spriteRoot = new THREE.Group();
  scene.add(V.houseRoot, V.furnRoot, V.spriteRoot);
  // lluvia y nieve
  V.wx = { pos: new Float32Array(900 * 3), base: [], geo: new THREE.BufferGeometry() };
  V.wx.geo.setAttribute('position', new THREE.BufferAttribute(V.wx.pos, 3));
  V.wx.pts = new THREE.Points(V.wx.geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.9, depthWrite: false, map: flakeTex() }));
  V.wx.pts.frustumCulled = false;
  scene.add(V.wx.pts);
  V.env = envMap(gl.renderer, '#bbdefb', '#fff8e1', '#c8a27a');
  scene.environment = V.env.texture;
  scene.environmentIntensity = 0.45;
  V.q = new Quality(gl.renderer, V.sun);
  V.ray = new THREE.Raycaster();
  scene.fog = new THREE.Fog('#d6efff', 38, 95);
  buildSkyExtras(V);
  setupPost(V);
  return V;
}

export function resizeLife3D(V, w, h) {
  V.w = w; V.h = h;
  V.gl.renderer.setSize(w, h, false);
  V.cam.aspect = w / h;
  V.cam.updateProjectionMatrix();
}

function clearGroup(grp, V) {
  grp.traverse((o) => {
    if (o.isMesh || o.isPoints) {
      if (o.geometry && !Object.values(BASE).includes(o.geometry)) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m && ![...VMATS.values()].includes(m) && !V.keepMats?.has(m)) m.dispose();
    }
  });
  grp.clear();
}

// ---------------------------------------------------------------- la casa (suelo, paredes, ventanas)
function houseMats(V, house, season) {
  const key = `${house.id}|${season}`;
  if (V.hm && V.hm.key === key) return V.hm;
  if (V.hm) { for (const t of V.hm.tex) t.dispose(); for (const m of V.hm.all) m.dispose(); }
  const tex = [];
  const own = (t) => { tex.push(t); return t; };
  const grassC = { primavera: ['#9ccc65', '#7cb342'], verano: ['#8bc34a', '#689f38'], otono: ['#c0ca33', '#a1887f'], invierno: ['#eef3f8', '#cfd8dc'] }[season] || ['#8bc34a', '#689f38'];
  const snow = season === 'invierno';
  const M = {
    '.': new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.wood()), roughness: 0.55 }),
    ',': new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.tiles()), roughness: 0.25 }),
    c: new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.carpet(hex(house.carpet))), roughness: 1 }),
    g: new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.grass(grassC[0], grassC[1], snow)), roughness: 1 }),
    p: new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.path()), roughness: 0.9 }),
    big: new THREE.MeshStandardMaterial({ map: own(FLOOR_TEX.grass(grassC[0], grassC[1], snow)), roughness: 1 }),
    in: new THREE.MeshStandardMaterial({ map: own(paperTex(house)), roughness: 0.85 }),
    out: new THREE.MeshStandardMaterial({ map: own(outerTex(house)), roughness: 0.9 }),
    cap: new THREE.MeshStandardMaterial({ color: house.theme === 'castle' ? '#6f6a78' : house.theme === 'tree' ? '#5d4037' : sh(mixHex(hex(house.wall), '#5d4a52', 0.55), 1), roughness: 0.7 }),
  };
  M.big.map.repeat.set(45, 45);
  const wTex = own(FLOOR_TEX.water());
  M.water = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#0277bd', emissiveIntensity: 0.15 });
  M.pic = new THREE.MeshStandardMaterial({ map: artTex(9), roughness: 0.8 });
  M.hand = new THREE.MeshStandardMaterial({ color: '#3e2723' });
  const all = Object.values(M);
  V.keepMats = new Set(all);
  V.hm = { key, M, tex, all, wTex };
  return V.hm;
}

function buildHouse(V, house, season, yaw) {
  clearGroup(V.houseRoot, V);
  const { M, wTex } = houseMats(V, house, season);
  const map = house.map;
  const rows = map.length; const cols = map[0].length;
  V.size = { cols, rows };
  const mats = { '.': M['.'], ',': M[','], c: M.c, g: M.g, p: M.p };
  mats.D = mats['.']; mats.E = mats['.']; mats.f = mats.g;
  const quads = new Map();
  const addQ = (m, pts, uvs) => { if (!quads.has(m)) quads.set(m, { p: [], u: [] }); const q = quads.get(m); q.p.push(...pts); q.u.push(...uvs); };
  const floorQ = (m, x, z, y = 0) => addQ(m, [x, y, z, x, y, z + 1, x + 1, y, z, x + 1, y, z, x, y, z + 1, x + 1, y, z + 1], [x / 2, -z / 2, x / 2, -(z + 1) / 2, (x + 1) / 2, -z / 2, (x + 1) / 2, -z / 2, x / 2, -(z + 1) / 2, (x + 1) / 2, -(z + 1) / 2]);
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    const c = map[z][x];
    if (c === '#' || c === 'w') continue;
    floorQ(mats[c] || mats['.'], x, z);
  }
  // césped alrededor
  const big = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), M.big);
  big.rotation.x = -Math.PI / 2; big.position.set(cols / 2, -0.03, rows / 2); big.receiveShadow = true;
  V.houseRoot.add(big);
  // paredes: por dentro papel pintado, por fuera fachada; las de delante, cortadas
  const inMat = M.in; const outMat = M.out; const capMat = M.cap;
  const dir = [Math.sin(yaw), Math.cos(yaw)];
  const isWall = (x, z) => map[z]?.[x] === '#';
  const outside = (x, z) => { const c = map[z]?.[x]; return c === undefined || OUTSIDE.has(c); };
  const hOf = (x, z) => {
    let nx = 0; let nz = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (outside(x + dx, z + dz)) { nx += dx; nz += dz; }
    if (!nx && !nz) {
      // pared de dentro: más baja (y si está justo delante de la cámara, más todavía)
      return INNER_H;
    }
    const l = Math.hypot(nx, nz);
    return (nx * dir[0] + nz * dir[1]) / l > 0.3 ? CUT_H : WALL_H;
  };
  const H = map.map((row, z) => [...row].map((c, x) => (c === '#' || c === 'E' ? hOf(x, z) : 0)));
  // las esquinas toman la altura más baja de sus vecinas de la misma línea para que no queden pilares
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (!isWall(x, z)) continue;
    const hz = [H[z]?.[x - 1], H[z]?.[x + 1]].filter((v) => v);
    const vz = [H[z - 1]?.[x], H[z + 1]?.[x]].filter((v) => v);
    if (hz.length && vz.length) H[z][x] = Math.min(H[z][x], Math.max(...hz, CUT_H), Math.max(...vz, CUT_H));
  }
  const wallQ = (m, a, b, h, u0 = 0, u1 = 1) => {
    // cara vertical de a a b (x,z) con altura h; v crece hacia arriba hasta h / WALL_H
    const v = h / WALL_H;
    addQ(m, [a[0], 0, a[1], b[0], 0, b[1], a[0], h, a[1], a[0], h, a[1], b[0], 0, b[1], b[0], h, b[1]], [u0, 0, u1, 0, u0, v, u0, v, u1, 0, u1, v]);
  };
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    const c = map[z][x];
    if (c !== '#') continue;
    const h = H[z][x];
    const faces = [
      [[x + 1, z], [x, z], 0, -1], // norte (mira a -z)
      [[x, z + 1], [x + 1, z + 1], 0, 1], // sur
      [[x, z], [x, z + 1], -1, 0], // oeste
      [[x + 1, z + 1], [x + 1, z], 1, 0], // este
    ];
    for (const [a, b, dx, dz] of faces) {
      const nc = map[z + dz]?.[x + dx];
      if (nc === '#') { const hn = H[z + dz][x + dx]; if (hn >= h) continue; }
      const m = nc !== undefined && INSIDE.has(nc) ? inMat : outMat;
      wallQ(m, a, b, h);
    }
    addQ(capMat, [x, h, z, x, h, z + 1, x + 1, h, z, x + 1, h, z, x, h, z + 1, x + 1, h, z + 1], [0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1]);
  }
  for (const [m, q] of quads) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.castShadow = m === inMat || m === outMat || m === capMat;
    if (m === inMat || m === outMat || m === capMat) mesh.userData.wall = true;
    V.houseRoot.add(mesh);
  }
  // valla del jardín
  const fk = new Kit();
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (map[z][x] !== 'f') continue;
    fk.box(x + 0.45, 0, z + 0.45, x + 0.55, 0.75, z + 0.55, '#fafafa');
    fk.cone(x + 0.5, 0.75, z + 0.5, 0.07, 0.1, '#fafafa', 4);
    if (map[z][x + 1] === 'f' || map[z][x + 1] === 'E') fk.box(x + 0.5, 0.25, z + 0.47, x + 1.5, 0.33, z + 0.53, '#fafafa');
    if (map[z][x + 1] === 'f') fk.box(x + 0.5, 0.55, z + 0.47, x + 1.5, 0.63, z + 0.53, '#fafafa');
    if (map[z + 1]?.[x] === 'f') { fk.box(x + 0.47, 0.25, z + 0.5, x + 0.53, 0.33, z + 1.5, '#fafafa'); fk.box(x + 0.47, 0.55, z + 0.5, x + 0.53, 0.63, z + 1.5, '#fafafa'); }
  }
  // puerta de salida
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (map[z][x] !== 'E') continue;
    const h = H[z][x];
    if (h > 1.8) { fk.box(x, 1.75, z + 0.1, x + 1, h, z + 0.9, sh(hex(house.wall), 0.95)); }
    fk.box(x + 0.05, 0, z + 0.42, x + 0.95, Math.min(1.75, Math.max(h, 0.35)), z + 0.58, '#8d6e63');
    fk.sph(x + 0.8, Math.min(0.9, h * 0.6), z + 0.6, 0.04, GOLD);
    fk.box(x + 0.1, 0.005, z + 0.95, x + 0.9, 0.02, z + 1.35, '#c62828');
  }
  // piscina
  const wMat = M.water;
  V.waterTex = wTex;
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) {
    if (map[z][x] !== 'w') continue;
    floorQ(wMat, x, z, -0.12);
    const n = (dx, dz) => map[z + dz]?.[x + dx] === 'w';
    fk.box(x, -0.5, z, x + 1, -0.45, z + 1, '#4fc3f7');
    if (!n(0, -1)) fk.box(x - 0.05, -0.5, z - 0.12, x + 1.05, 0.05, z, '#eceff1');
    if (!n(0, 1)) fk.box(x - 0.05, -0.5, z + 1, x + 1.05, 0.05, z + 1.12, '#eceff1');
    if (!n(-1, 0)) fk.box(x - 0.12, -0.5, z - 0.05, x, 0.05, z + 1.05, '#eceff1');
    if (!n(1, 0)) fk.box(x + 1, -0.5, z - 0.05, x + 1.12, 0.05, z + 1.05, '#eceff1');
  }
  // las casillas de agua se pintan hundidas
  if (quads.has(wMat)) {
    const q = quads.get(wMat);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
    g.computeVertexNormals();
    V.houseRoot.add(new THREE.Mesh(g, wMat));
  }
  // ventanas, cortinas, reloj y cuadro en la pared del fondo
  V.winMats = [];
  V.shafts = [];
  const backH = H[0]?.[Math.floor(cols / 2)] || WALL_H;
  if (backH > 1.5) {
    for (const wx of house.windows || []) {
      const gm = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#bbdefb', emissiveIntensity: 1, roughness: 0.1 });
      V.winMats.push(gm);
      const gp = plane(1.3, 0.95, gm); gp.position.set(wx + 0.65, 1.55, 1.005); V.houseRoot.add(gp);
      fk.box(wx - 0.06, 1.0, 1.0, wx + 1.36, 1.07, 1.12, '#fafafa');
      fk.box(wx - 0.06, 2.02, 1.0, wx + 1.36, 2.08, 1.06, '#fafafa');
      fk.box(wx - 0.06, 1.07, 1.0, wx, 2.02, 1.05, '#fafafa'); fk.box(wx + 1.3, 1.07, 1.0, wx + 1.36, 2.02, 1.05, '#fafafa');
      fk.box(wx + 0.63, 1.07, 1.0, wx + 0.67, 2.02, 1.04, '#fafafa'); fk.box(wx, 1.53, 1.0, wx + 1.3, 1.57, 1.04, '#fafafa');
      const cc = hex(house.curtain || '#ef9a9a');
      fk.box(wx - 0.32, 0.95, 1.02, wx - 0.02, 2.2, 1.1, cc); fk.box(wx + 1.32, 0.95, 1.02, wx + 1.62, 2.2, 1.1, cc);
      fk.cylR(wx + 0.65, 2.2, 1.08, 0.02, 2.2, 0, 0, Math.PI / 2, '#8d6e63');
      // rayo de luz que entra por la ventana y mancha de luz en el suelo
      const root = new THREE.Group();
      const patch = plane(1.4, 1.5, new THREE.MeshBasicMaterial({ map: shaftTex(), color: '#fff1c9', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      patch.rotation.x = -Math.PI / 2; patch.position.set(wx + 0.65, 0.025, 2.75);
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute([wx, 1.95, 1.04, wx + 1.3, 1.95, 1.04, wx + 0.05, 0.03, 3.5, wx + 1.35, 0.03, 3.5, wx, 1.1, 1.04, wx + 1.3, 1.1, 1.04, wx + 0.05, 0.03, 2.0, wx + 1.35, 0.03, 2.0], 3));
      bg.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.95, 0.8, 0.9, 1, 0.95, 0.8, 0.9, 1, 0.95, 0.8, 0, 1, 0.95, 0.8, 0, 1, 0.95, 0.8, 0.9, 1, 0.95, 0.8, 0.9, 1, 0.95, 0.8, 0, 1, 0.95, 0.8, 0], 4));
      bg.setIndex([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 5, 3, 7]);
      const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
      root.add(patch, beam);
      V.houseRoot.add(root);
      V.shafts.push({ root, patch, beam });
    }
    if (house.pic != null) {
      fk.box(house.pic - 0.06, 1.25, 1.0, house.pic + 0.96, 2.0, 1.04, '#d4a056');
      const pm = plane(0.86, 0.6, M.pic); pm.position.set(house.pic + 0.45, 1.625, 1.045); V.houseRoot.add(pm);
    }
    if (house.clock != null) {
      fk.cylR(house.clock, 1.75, 1.0, 0.36, 0.05, Math.PI / 2, 0, 0, '#8d6e63', 24);
      fk.cylR(house.clock, 1.75, 1.05, 0.3, 0.02, Math.PI / 2, 0, 0, '#fffde7', 24);
      const hm = M.hand;
      V.hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.01).translate(0, 0.07, 0), hm);
      V.minHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.25, 0.01).translate(0, 0.11, 0), hm);
      for (const hnd of [V.hourHand, V.minHand]) { hnd.position.set(house.clock, 1.75, 1.08); V.houseRoot.add(hnd); }
    }
  } else { V.hourHand = null; V.minHand = null; }
  // delante de casa: camino de piedras, buzón y matas de flores
  const ex = map[rows - 1].indexOf('E') >= 0 ? map[rows - 1].indexOf('E') : Math.floor(cols / 2);
  SEED = 71;
  for (let z = rows; z < rows + 7; z++) fk.cyl(ex + 0.5 + (rnd() - 0.5) * 0.25, -0.01, z + 0.5, 0.3 + rnd() * 0.06, 0.04, ['#bdbdbd', '#cfd8dc', '#d7ccc8'][z % 3], 0.3, 10);
  fk.box(ex + 1.75, 0, rows + 0.75, ex + 1.83, 0.85, rows + 0.83, '#6d4c41');
  fk.box(ex + 1.6, 0.85, rows + 0.62, ex + 1.98, 1.1, rows + 0.98, '#1e88e5');
  fk.cylR(ex + 1.79, 1.1, rows + 0.8, 0.19, 0.36, Math.PI / 2, 0, 0, '#1e88e5', 14);
  fk.box(ex + 1.98, 0.95, rows + 0.7, ex + 2.0, 1.2, rows + 0.74, '#e53935');
  const flowerC = season === 'invierno' ? ['#ffffff', '#e3f2fd'] : season === 'otono' ? ['#ff7043', '#ffb300'] : ['#ec407a', '#fdd835', '#ab47bc', '#ff7043'];
  for (let x = 0.8; x < cols - 0.5; x += 2.6) {
    if (Math.abs(x - ex - 0.5) < 1.6) continue;
    const z = rows + 0.7 + rnd() * 0.3;
    fk.sph(x, 0.22, z, 0.38, season === 'invierno' ? '#e8f0f5' : '#43a047', 1.3, 0.65, 0.9);
    fk.sph(x + 0.35, 0.18, z + 0.1, 0.26, season === 'invierno' ? '#dfe8ee' : '#388e3c', 1.2, 0.7, 1);
    for (let i = 0; i < 6; i++) fk.sph(x - 0.3 + rnd() * 0.8, 0.36 + rnd() * 0.12, z - 0.15 + rnd() * 0.35, 0.05, flowerC[i % flowerC.length]);
  }
  // almenas del castillo y árboles alrededor de la casa
  if (house.theme === 'castle') for (let x = 0; x < cols; x += 2) if (H[0][x] >= WALL_H) fk.box(x, WALL_H, 0, x + 1, WALL_H + 0.35, 1, '#9e9e9e');
  SEED = 77;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2; const r = Math.max(cols, rows) * 0.62 + 3 + rnd() * 6;
    const x = cols / 2 + Math.cos(a) * r * 1.1; const z = rows / 2 + Math.sin(a) * r;
    if (z > rows + 1.5 && Math.abs(x - cols / 2) < cols * 0.35) continue; // que no tapen la vista
    const s = 0.8 + rnd() * 0.9;
    const leaf = season === 'otono' ? '#e65100' : season === 'invierno' ? '#cfd8dc' : '#43a047';
    if (i % 3 === 0) { fk.cyl(x, 0, z, 0.12 * s, 0.6 * s, '#5d4037'); for (let k = 0; k < 3; k++) fk.cone(x, (0.5 + k * 0.5) * s, z, (0.8 - k * 0.2) * s, 0.9 * s, season === 'invierno' ? '#2e7d32' : '#2e7d32', 10); }
    else { fk.cyl(x, 0, z, 0.14 * s, 1.2 * s, '#6d4c41', 0.1 * s, 10); fk.sph(x, 1.7 * s, z, 0.75 * s, leaf, 1, 0.85, 1); fk.sph(x + 0.35 * s, 1.45 * s, z, 0.45 * s, sh(leaf, 0.9)); }
  }
  V.houseRoot.add(fk.done(0.8));
  // copos o gotas solo fuera de casa
  V.wx.base = [];
  SEED = 91;
  for (let i = 0; i < 900; i++) {
    let x; let z; let ok = false;
    for (let k = 0; k < 6 && !ok; k++) { x = -6 + rnd() * (cols + 12); z = -4 + rnd() * (rows + 10); const c = map[Math.floor(z)]?.[Math.floor(x)]; ok = c === undefined || OUTSIDE.has(c); }
    V.wx.base.push([x, rnd() * 6, z, rnd()]);
  }
}

// ---------------------------------------------------------------- muebles
function buildItems(V, items, season, xmas) {
  clearGroup(V.furnRoot, V);
  V.items.clear();
  for (const it of items) {
    const f = FURN[it.type];
    if (!f) continue;
    const k = new Kit();
    const ctx = { season, xmas, deco: V.deco };
    f(k, it, ctx);
    const g = k.done();
    g.position.set(it.x, 0, it.y);
    g.userData.it = it;
    g.traverse((o) => { o.userData.it = it; });
    V.furnRoot.add(g);
    V.items.set(it.uid, { it, g, ctx });
  }
}

// ---------------------------------------------------------------- figuras (personajes dibujados)
let _blobGeo = null; let _blobMat = null;
const BLOB_GEO = () => (_blobGeo ||= new THREE.PlaneGeometry(1, 1));
const BLOB_MAT = () => (_blobMat ||= new THREE.MeshBasicMaterial({ map: tex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
export function sprite(V, key, wPx, hPx) {
  let s = V.sprites.get(key);
  if (!s || s.canvas.width !== wPx || s.canvas.height !== hPx) {
    if (s) { s.mesh.geometry.dispose(); s.mat.dispose(); s.depth.dispose(); s.tex.dispose(); V.spriteRoot.remove(s.mesh); V.spriteRoot.remove(s.mesh.userData.blob); }
    const canvas = document.createElement('canvas');
    canvas.width = wPx; canvas.height = hPx;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.18 });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.45 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const blob = new THREE.Mesh(BLOB_GEO(), BLOB_MAT());
    blob.rotation.x = -Math.PI / 2;
    blob.renderOrder = 2;
    V.spriteRoot.add(blob);
    mesh.userData.blob = blob;
    mesh.customDepthMaterial = depth;
    mesh.castShadow = true;
    mesh.userData.key = key;
    V.spriteRoot.add(mesh);
    s = { key, canvas, ctx: canvas.getContext('2d'), tex: t, mat, depth, mesh, used: false };
    V.sprites.set(key, s);
  }
  return s;
}

// ---------------------------------------------------------------- dibujar un fotograma
const SKY = {
  day: ['#4fa3e8', '#d6efff'], dawn: ['#7986cb', '#ffccbc'], dusk: ['#5c6bc0', '#ffab91'], night: ['#0b1033', '#1f2a6b'], rain: ['#78909c', '#cfd8dc'],
};
const tmpA = new THREE.Color(); const tmpB = new THREE.Color();
export function renderLife3D(V, F) {
  const dt = F.dt;
  V.t += dt;
  // casa, muebles y paredes cortadas (se rehacen solo si algo cambia)
  const cutKey = `${F.house.id}|${F.season}|${Math.round(V.yaw / (Math.PI / 10))}`;
  if (cutKey !== V.cutKey) { V.cutKey = cutKey; buildHouse(V, F.house, F.season, Math.round(V.yaw / (Math.PI / 10)) * (Math.PI / 10)); }
  V.deco = F.treeDeco;
  const sig = `${F.house.id}|${F.season}|${F.xmas ? 1 : 0}|${JSON.stringify(F.treeDeco || '')}|${F.items.map((i) => `${i.uid}:${i.type}:${i.x}:${i.y}:${i.color || ''}`).join(',')}`;
  if (sig !== V.sig) { V.sig = sig; buildItems(V, F.items, F.season, F.xmas); }
  const { cols, rows } = V.size;

  // cámara: de lejos se ve la casa entera; de cerca, sigue al personaje
  const center = new THREE.Vector3(cols / 2, 0.6, rows / 2);
  const focus = new THREE.Vector3(F.focus.x, 0.9, F.focus.z);
  const z = F.zoom;
  V.zoomNow = z;
  V.target = (V.target || center.clone()).lerp(center.clone().lerp(focus, z), Math.min(1, dt * 4));
  const fovR = (V.cam.fov * Math.PI) / 180;
  const fitH = rows * 0.62 + 2.2;
  const fitW = (cols + 1.5) / Math.max(0.6, V.cam.aspect);
  const far = Math.max(fitH, fitW * 0.85) / (2 * Math.tan(fovR / 2)) + 2;
  const near = 5.2;
  const dist = far + (near - far) * z;
  const cp = Math.cos(V.pitch);
  V.cam.position.set(V.target.x + Math.sin(V.yaw) * cp * dist, V.target.y + Math.sin(V.pitch) * dist, V.target.z + Math.cos(V.yaw) * cp * dist);
  V.cam.lookAt(V.target);
  V.sky.position.copy(V.cam.position);

  // la hora: sol, cielo, luna y luces de casa
  const hr = F.hour;
  const dk = F.darkness;
  const elev = Math.max(0, Math.sin(((hr - 6.5) / 14) * Math.PI));
  const az = ((hr - 6.5) / 14) * Math.PI;
  const sunDir = new THREE.Vector3(Math.cos(az) * 0.9, 0.25 + elev * 1.2, 0.85).normalize();
  V.sun.position.copy(center).addScaledVector(sunDir, 40);
  V.sun.target.position.copy(center);
  const sc = V.sun.shadow.camera;
  const ext = Math.max(cols, rows) * 0.75 + 2;
  if (sc.right !== ext) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
  const dusk = hr >= 16.5 && hr < 20.5 ? Math.sin(((hr - 16.5) / 4) * Math.PI) : 0;
  const dawn = hr >= 5.5 && hr < 8.5 ? Math.sin(((hr - 5.5) / 3) * Math.PI) : 0;
  const rainy = F.weather === 'rain' || F.weather === 'snow';
  V.sun.color.set('#fff4e0').lerp(tmpA.set('#ff9e5e'), Math.max(dusk, dawn * 0.7));
  V.sun.intensity = (1 - dk) * (rainy ? 1.0 : 2.4) * (0.35 + elev * 0.65);
  V.moon.intensity = dk * 0.35;
  V.moon.position.set(center.x - 10, 20, center.z + 12);
  V.moon.target.position.copy(center);
  V.hemi.color.set('#e3f2fd').lerp(tmpA.set('#3949ab'), dk);
  V.hemi.groundColor.set('#a1887f').lerp(tmpA.set('#1a1a40'), dk);
  V.hemi.intensity = (F.lights ? 0.16 : 0.1) + (1 - dk) * 0.95;
  V.scene.environmentIntensity = 0.45 * (1 - dk * 0.85);
  const sky = rainy ? SKY.rain : SKY.day;
  tmpA.set(sky[0]); tmpB.set(sky[1]);
  if (dusk || dawn) { const k = Math.max(dusk, dawn); const s2 = dusk ? SKY.dusk : SKY.dawn; tmpA.lerp(new THREE.Color(s2[0]), k); tmpB.lerp(new THREE.Color(s2[1]), k); }
  tmpA.lerp(new THREE.Color(SKY.night[0]), dk); tmpB.lerp(new THREE.Color(SKY.night[1]), dk);
  V.sky.material.uniforms.top.value.copy(tmpA);
  V.sky.material.uniforms.bottom.value.copy(tmpB);
  V.stars.material.opacity = Math.max(0, dk - 0.3) * 1.2;
  for (const m of V.winMats || []) { m.emissive.copy(tmpB).lerp(tmpA, 0.3); m.emissiveIntensity = 0.5 + (1 - dk) * 0.7; }
  if (V.hourHand) { const mins = (hr % 12) * 60; V.hourHand.rotation.z = -(mins / 720) * Math.PI * 2; V.minHand.rotation.z = -((hr * 60) % 60 / 60) * Math.PI * 2; }
  if (V.waterTex) { V.waterTex.offset.x = (V.t * 0.03) % 1; V.waterTex.offset.y = (Math.sin(V.t * 0.5) * 0.02); }

  // muebles con vida: tele, lámparas, fuego, peces, luces del árbol...
  const lights = [];
  for (const e of V.items.values()) {
    const { it, g, ctx } = e;
    if (e.poke != null) {
      const k = V.t - e.poke;
      if (k < 0.6) g.scale.set(1 + Math.sin(k * 26) * 0.04 * (1 - k / 0.6), 1 + Math.sin(k * 26 + 1.5) * 0.12 * (1 - k / 0.6), 1);
      else { g.scale.set(1, 1, 1); e.poke = null; }
    }
    const on = F.lights && dk > 0.05;
    if (ctx.glow) for (const m of ctx.glow) m.emissiveIntensity = on ? 1.3 : it.type === 'candelabra' ? 0.9 : 0;
    if (ctx.screen) { const tvOn = F.tvId === it.uid; ctx.screen.emissiveIntensity = tvOn ? 1.1 : 0; ctx.screen.color.set(tvOn ? '#ffffff' : '#0d1117'); if (tvOn) ctx.screen.map.offset.x = (V.t * 0.05) % 1; }
    if (ctx.screen2) ctx.screen2.emissiveIntensity = F.useId === it.uid ? 1.0 : 0.05;
    if (ctx.fire) ctx.fire.emissiveIntensity = F.useId === it.uid ? 1.4 + Math.sin(V.t * 20) * 0.3 : 0;
    if (ctx.water) ctx.water.visible = F.useId === it.uid;
    if (ctx.flames) ctx.flames.forEach((f, i) => { f.scale.y = 0.85 + Math.sin(V.t * 13 + i * 2) * 0.15 + Math.sin(V.t * 23 + i) * 0.08; f.scale.x = 1 + Math.sin(V.t * 17 + i) * 0.1; });
    if (ctx.fish) ctx.fish.forEach((f, i) => { const a = V.t * (0.5 + i * 0.15) + i * 1.7; f.position.set(1 + Math.sin(a) * 0.7, 0.85 + i * 0.13 + Math.sin(a * 2) * 0.04, 0.4 + (i % 2) * 0.25); f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; });
    if (ctx.mobile) ctx.mobile.rotation.y = V.t * 0.6;
    if (ctx.bulbs) ctx.bulbs.forEach((m, i) => { m.emissiveIntensity = 0.4 + (Math.sin(V.t * 3 + i * 1.3) > 0 ? 1.2 : 0.1); });
    if (ctx.star) ctx.star.rotation.y = V.t;
    if (ctx.gifts) ctx.gifts.visible = !!F.xmasGifts;
    if (ctx.plate) ctx.plate.visible = !!(F.plate && F.plate.id === it.uid);
    if (ctx.light) {
      const L = ctx.light;
      let p = 0;
      if (L.kind === 'lamp') p = on || it.type === 'candelabra' ? (0.3 + dk) * 5 : 0;
      else if (L.kind === 'tv') p = F.tvId === it.uid ? 0.8 + dk * 3 + Math.sin(V.t * 8) * 0.3 : 0;
      else if (L.kind === 'fire') p = 1.2 + dk * 4 + Math.sin(V.t * 13) * 0.4;
      else if (L.kind === 'xmas') p = 0.4 + dk * 2.4;
      if (p > 0) lights.push({ x: it.x + L.x, y: L.y, z: it.y + L.z, color: L.kind === 'tv' ? `hsl(${(V.t * 60) % 360},70%,70%)` : L.color, p });
    }
  }
  lights.sort((a, b) => Math.hypot(a.x - V.target.x, a.z - V.target.z) - Math.hypot(b.x - V.target.x, b.z - V.target.z));
  V.points.forEach((pl, i) => {
    const L = lights[i];
    if (!L) { pl.intensity = 0; return; }
    pl.position.set(L.x, L.y, L.z); pl.color.set(L.color); pl.intensity = L.p; pl.distance = 9;
  });

  // figuras: siempre miran a la cámara y se apartan un poco hacia ella para no meterse en los muebles
  const fx = Math.sin(V.yaw); const fz = Math.cos(V.yaw);
  for (const s of V.sprites.values()) {
    const blob = s.mesh.userData.blob;
    blob.visible = !!s.used && !s.flat && s.y < 0.3;
    if (blob.visible) { const bw = Math.min(1.1, s.w * 0.42); blob.scale.set(bw, bw * 0.55, 1); blob.position.set(s.x, 0.015 + Math.max(0, s.y + 0.16), s.z); blob.rotation.z = -V.yaw; }
    if (!s.used) { s.mesh.visible = false; continue; }
    s.used = false;
    s.mesh.visible = true;
    s.tex.needsUpdate = true;
    s.mat.emissiveIntensity = 0.08 + (1 - dk) * 0.12;
    const m = s.mesh;
    m.scale.set(s.w, s.h, 1);
    const push = s.push ?? 0.3;
    if (s.flat) {
      m.rotation.set(0, 0, 0);
      m.rotation.order = 'YXZ';
      m.rotation.y = V.yaw;
      m.rotation.x = -1.05;
      m.position.set(s.x, s.y, s.z);
    } else {
      m.rotation.set(0, V.yaw, 0);
      m.position.set(s.x + fx * push, s.y + s.h / 2, s.z + fz * push);
    }
  }
  // lluvia o nieve
  const W = V.wx;
  const kind = F.weather === 'rain' ? 'rain' : F.weather === 'snow' ? 'snow' : null;
  W.pts.visible = !!kind;
  if (kind) {
    W.pts.material.color.set(kind === 'rain' ? '#90caf9' : '#ffffff').multiplyScalar(1 - dk * 0.55);
    W.pts.material.size = kind === 'rain' ? 0.06 : 0.13;
    const sp = kind === 'rain' ? 7 : 0.8;
    W.base.forEach(([x, y0, z0, r], i) => {
      const y = 6 - ((y0 + V.t * sp * (0.8 + r * 0.4)) % 6);
      W.pos[i * 3] = x + (kind === 'snow' ? Math.sin(V.t + r * 9) * 0.25 : 0); W.pos[i * 3 + 1] = y; W.pos[i * 3 + 2] = z0;
    });
    W.geo.attributes.position.needsUpdate = true;
  }
  // bruma suave a lo lejos (del color del cielo)
  V.scene.fog.color.copy(V.sky.material.uniforms.bottom.value);
  V.scene.fog.near = dist + 14; V.scene.fog.far = dist + 80;
  updateExtras(V, F, sunDir, elev, dk, center);
  V.q.frame(dt);
  draw3D(V, dk);
}

// un mueble «bota» al tocarlo (buscando en el escondite)
export function poke(V, uid) { const e = V.items.get(uid); if (e) e.poke = V.t; }

// ---------------------------------------------------------------- cielo con sol, luna y nubes; luz por las ventanas
function buildSkyExtras(V) {
  const glow = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, false);
  V.sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#fff3c4', fog: false, depthWrite: false, transparent: true }));
  V.sunS.scale.setScalar(55);
  V.moonS = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.3, 'rgba(255,255,240,1)'); gr.addColorStop(0.36, 'rgba(200,210,255,0.35)'); gr.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(180,180,200,0.5)'; for (const [x, y, r] of [[54, 56, 6], [72, 70, 4], [66, 50, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, false), fog: false, depthWrite: false, transparent: true }));
  V.moonS.scale.setScalar(26);
  V.sky.add(V.sunS, V.moonS);
  const cloudT = tex(256, 128, (g) => {
    SEED = 61;
    for (let i = 0; i < 14; i++) { const x = 40 + rnd() * 176; const y = 50 + rnd() * 40; const r = 18 + rnd() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }, false);
  V.clouds = [];
  SEED = 63;
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, fog: false, depthWrite: false, transparent: true, opacity: 0.9 }));
    const a = (i / 9) * Math.PI * 2 + rnd(); const el = 0.18 + rnd() * 0.25;
    c.userData = { a, el, sp: 0.004 + rnd() * 0.006 };
    c.scale.set(60 + rnd() * 40, 26 + rnd() * 14, 1);
    V.sky.add(c);
    V.clouds.push(c);
  }
}
function updateExtras(V, F, sunDir, elev, dk, center) {
  const R = 165;
  V.sunS.visible = elev > 0.02 && dk < 0.9;
  if (V.sunS.visible) { V.sunS.position.copy(sunDir).multiplyScalar(R); V.sunS.material.color.set(elev < 0.35 ? '#ffb070' : '#fff3c4'); V.sunS.material.opacity = 1 - dk; }
  V.moonS.visible = dk > 0.3;
  if (V.moonS.visible) { V.moonS.position.set(-0.5, 0.55, -0.66).normalize().multiplyScalar(R); V.moonS.material.opacity = Math.min(1, (dk - 0.3) * 2); }
  const rainy = F.weather === 'rain' || F.weather === 'snow';
  for (const c of V.clouds) {
    const u = c.userData;
    u.a += u.sp * F.dt;
    c.position.set(Math.cos(u.a) * Math.cos(u.el) * R, Math.sin(u.el) * R, Math.sin(u.a) * Math.cos(u.el) * R);
    c.material.color.set(rainy ? '#b0bec5' : '#ffffff').lerp(tmpA.set('#2b3270'), dk * 0.85);
    c.material.opacity = rainy ? 0.95 : 0.75 - dk * 0.35;
  }
  // rayos de luz que entran por las ventanas (de día)
  const az = ((F.hour - 6.5) / 14) * Math.PI;
  const k = (1 - dk) * Math.min(1, elev * 3) * (rainy ? 0.35 : 1);
  for (const sh of V.shafts || []) {
    sh.root.visible = k > 0.02;
    if (!sh.root.visible) continue;
    sh.root.position.x = -Math.cos(az) * 0.7;
    sh.patch.material.opacity = 0.42 * k;
    sh.beam.material.opacity = 0.1 * k;
  }
}

// para hacer fotos: pinta ahora y devuelve el lienzo
export function snap3D(V) { draw3D(V, V.lastDk || 0); return V.gl.canvas; }

// Efectos de imagen: sombra suave en esquinas y bajo los muebles (oclusión) y brillo de las luces.
// Se cargan aparte; si el aparato no puede o va lento, se dibuja sin ellos.
function draw3D(V, dk) {
  V.lastDk = dk;
  const r = V.gl.renderer;
  const lv = V.q.level;
  const P = V.post;
  if (!P || lv >= 2 || window.__noPost) { r.render(V.scene, V.cam); return; }
  if (P.pr !== r.getPixelRatio() || P.w !== V.w || P.h !== V.h) resizePost(V);
  P.ao.enabled = lv === 0 && !window.__noAO;
  P.bloom.enabled = !window.__noBloom;
  P.bloom.strength = 0.12 + dk * 0.75;
  P.bloom.threshold = 1.5 - dk * 0.85;
  P.bloom.radius = 0.45;
  const u = P.fin.uniforms;
  u.px.value.set(1 / Math.max(1, V.w * P.pr), 1 / Math.max(1, V.h * P.pr));
  u.blur.value = window.__noTilt ? 0 : (1 - (V.zoomNow || 0) * 0.8) * 2.4 * P.pr;
  P.ao.blendIntensity = 1 - dk * 0.45;
  u.night.value = dk;
  try { P.comp.render(); } catch (e) { console.warn('3D sin efectos', e); V.post = null; r.render(V.scene, V.cam); }
}
function resizePost(V) {
  const P = V.post;
  if (!P || !V.w) return;
  const pr = V.gl.renderer.getPixelRatio();
  P.comp.setPixelRatio(pr);
  P.comp.setSize(V.w, V.h);
  P.pr = pr; P.w = V.w; P.h = V.h;
}
const FINISH = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / 512, 1 / 512) }, blur: { value: 2 }, night: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float blur; uniform float night; varying vec2 vUv;
  void main(){
    // efecto maqueta: lo de arriba y abajo de la imagen un poco desenfocado
    float d = abs(vUv.y - 0.52);
    float r = blur * smoothstep(0.24, 0.56, d);
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (r > 0.05) {
      vec3 acc = c; float w = 1.0;
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996; float rr = sqrt((float(i) + 0.5) / 12.0) * r;
        acc += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * rr * px).rgb; w += 1.0;
      }
      c = acc / w;
    }
    // color más vivo y algo de contraste
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 1.14 - night * 0.06);
    c = (c - 0.5) * (1.05 - night * 0.05) + 0.5 + night * 0.025;
    c *= vec3(1.015, 1.0, 0.985);
    // viñeta suave
    vec2 q = vUv - 0.5;
    c *= 1.0 - dot(q, q) * (0.3 + night * 0.1);
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`,
};
async function setupPost(V) {
  try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { GTAOPass }] = await Promise.all([
      import('./vendor/pp/EffectComposer.js'), import('./vendor/pp/RenderPass.js'), import('./vendor/pp/UnrealBloomPass.js'),
      import('./vendor/pp/OutputPass.js'), import('./vendor/pp/GTAOPass.js')]);
    if (V.dead) return;
    const r = V.gl.renderer;
    // sin imágenes de color con decimales, los efectos no funcionan: se dibuja sin ellos
    if (!r.capabilities.isWebGL2 || !(r.extensions.has('EXT_color_buffer_half_float') || r.extensions.has('EXT_color_buffer_float'))) return;
    const sz = r.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(Math.max(1, sz.x), Math.max(1, sz.y), { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(r, rt);
    comp.addPass(new RenderPass(V.scene, V.cam));
    const ao = new GTAOPass(V.scene, V.cam, Math.max(1, sz.x >> 1), Math.max(1, sz.y >> 1));
    ao.blendIntensity = 1;
    ao.updateGtaoMaterial({ radius: 0.85, distanceExponent: 1.4, thickness: 2, scale: 1.7, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    // que la sombra no toque la transparencia del lienzo (si no, se ve el fondo de la página y queda lavado)
    Object.assign(ao.blendMaterial, { blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    const aoSet = ao.setSize.bind(ao);
    ao.setSize = (w, h) => aoSet(Math.max(1, w >> 1), Math.max(1, h >> 1));
    // la oclusión no tiene en cuenta las figuras dibujadas ni lo transparente (cristales, agua, nieve)
    const aoRender = ao.render.bind(ao);
    ao.render = (...a) => {
      const hidden = [];
      V.scene.traverseVisible((o) => {
        if (o === V.spriteRoot || o.isPoints || o === V.sky || (o.isMesh && (o.material?.transparent || o.material?.alphaTest))) hidden.push(o);
      });
      for (const o of hidden) o.visible = false;
      try { aoRender(...a); } finally { for (const o of hidden) o.visible = true; }
    };
    comp.addPass(ao);
    const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(1, sz.x >> 1), Math.max(1, sz.y >> 1)), 0.3, 0.45, 1.2);
    comp.addPass(bloom);
    comp.addPass(new OutputPass());
    const { ShaderPass } = await import('./vendor/pp/ShaderPass.js');
    const fin = new ShaderPass(FINISH);
    comp.addPass(fin);
    V.post = { comp, ao, bloom, rt, fin };
    resizePost(V);
  } catch (e) {
    console.warn('3D sin efectos', e);
    V.post = null;
  }
}

// de 3D a la pantalla (en píxeles del lienzo)
const _p = new THREE.Vector3();
export function project3D(V, x, y, z) {
  _p.set(x, y, z).project(V.cam);
  return { x: ((_p.x + 1) / 2) * V.w, y: ((1 - _p.y) / 2) * V.h, behind: _p.z > 1 };
}

// ¿Qué hay debajo del dedo? Figuras primero, luego muebles y, si no, el suelo.
export function pick3D(V, px, py) {
  const nd = new THREE.Vector2((px / V.w) * 2 - 1, -(py / V.h) * 2 + 1);
  V.ray.setFromCamera(nd, V.cam);
  const spr = [...V.sprites.values()].filter((s) => s.mesh.visible && !s.noPick).map((s) => s.mesh);
  for (const h of V.ray.intersectObjects(spr, false)) {
    const s = V.sprites.get(h.object.userData.key);
    if (!s || !h.uv) continue;
    const ix = Math.floor(h.uv.x * s.canvas.width); const iy = Math.floor((1 - h.uv.y) * s.canvas.height);
    try { if (s.ctx.getImageData(ix, iy, 1, 1).data[3] > 30) return { kind: 'sprite', key: s.key }; } catch (_) { return { kind: 'sprite', key: s.key }; }
  }
  const objs = [...V.furnRoot.children, ...V.houseRoot.children.filter((o) => o.userData.wall)];
  const hits = V.ray.intersectObjects(objs, true);
  let rug = null;
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData.it && !o.userData.wall) o = o.parent;
    if (!o) continue;
    if (o.userData.wall) return { kind: 'floor', wx: h.point.x - h.face.normal.x * 0.01, wy: h.point.z - h.face.normal.z * 0.01 };
    if (o.userData.it.type === 'rug') { rug = rug || o.userData.it; continue; }
    return { kind: 'item', it: o.userData.it };
  }
  const t = V.ray.ray.origin.y / -V.ray.ray.direction.y;
  if (t > 0) { const p = V.ray.ray.at(t, new THREE.Vector3()); return { kind: 'floor', wx: p.x, wy: p.z, rug }; }
  return null;
}

export function disposeLife3D(V) {
  if (!V) return;
  V.dead = true;
  if (V.post) { V.post.comp.dispose?.(); V.post.rt.dispose(); for (const p of V.post.comp.passes) p.dispose?.(); V.post = null; }
  clearGroup(V.houseRoot, V); clearGroup(V.furnRoot, V);
  for (const s of V.sprites.values()) { s.mesh.geometry.dispose(); s.mat.dispose(); s.depth.dispose(); s.tex.dispose(); }
  V.sprites.clear();
  if (V.hm) { for (const t of V.hm.tex) t.dispose(); for (const m of V.hm.all) m.dispose(); V.hm = null; }
  V.sky.geometry.dispose(); V.sky.material.dispose();
  for (const sp of [V.sunS, V.moonS, ...V.clouds]) { sp.material.map?.dispose(); sp.material.dispose(); }
  V.stars.geometry.dispose(); V.stars.material.dispose();
  V.wx.geo.dispose(); V.wx.pts.material.dispose();
  V.sun.dispose(); V.moon.dispose(); V.env.dispose();
  for (const p of V.points) p.dispose();
  V.scene.clear();
  V.gl.canvas.remove();
}

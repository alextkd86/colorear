// Carreras en 3D de verdad (WebGL con three.js): coches, naves y motos con volumen, luces y sombras,
// circuitos con asfalto, pianos, rampas y decorado en 3D, cielo, montañas, niebla y partículas.
// El juego (física, rivales, objetos, vueltas) sigue en racer.js y moto.js; aquí solo se dibuja.
// Todo es original.
import * as THREE from './vendor/three.module.min.js';

export { THREE };

// ¿Se puede usar WebGL en este aparato?
let GL_OK = null;
export function glOK() {
  if (GL_OK !== null) return GL_OK;
  try {
    if (typeof window !== 'undefined' && window.__noGL) return (GL_OK = false);
    const c = document.createElement('canvas');
    GL_OK = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (_) { GL_OK = false; }
  return GL_OK;
}

export function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

// Un solo lienzo 3D para todas las carreras (los navegadores limitan cuántos se pueden crear).
let SHARED = null;
export function sharedGL() {
  if (SHARED && !SHARED.lost) return SHARED;
  if (!glOK()) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'rc-gl';
    const renderer = makeRenderer(canvas);
    const S = { canvas, renderer, level: 0, lost: false };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.lost = true; });
    SHARED = S;
  } catch (_) {
    GL_OK = false;
    return null;
  }
  return SHARED;
}

// Calidad automática: si el aparato va justo, baja resolución y quita sombras (y se acuerda).
export class Quality {
  constructor(renderer, light) {
    this.r = renderer;
    this.light = light;
    this.acc = 0;
    this.n = 0;
    this.cool = 2.5;
    this.apply();
  }
  get level() { return SHARED ? SHARED.level : 0; }
  apply() {
    const lv = this.level;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.r.setPixelRatio(lv >= 3 ? Math.min(dpr, 0.75) : lv >= 1 ? Math.min(dpr, 1) : dpr);
    if (this.light) this.light.castShadow = lv < 2;
  }
  frame(dt) {
    if (window.__glFixed) return;
    this.cool -= dt;
    if (this.cool > 0) return;
    this.acc += dt;
    this.n++;
    if (this.n < 40) return;
    const avg = this.acc / this.n;
    this.acc = 0;
    this.n = 0;
    if (avg > 0.027 && SHARED && SHARED.level < 3) {
      SHARED.level++;
      this.apply();
      this.cool = 1.5;
    }
  }
}

// ---------------------------------------------------------------- utilidades
const col = (c) => new THREE.Color(c);
const MATS = new Map();
export function mat(color, opts = {}) {
  const key = `${color}|${opts.rough ?? 0.6}|${opts.metal ?? 0}|${opts.glow ?? 0}|${opts.glass ? 1 : 0}|${opts.side ?? 0}|${opts.flat ? 1 : 0}`;
  let m = MATS.get(key);
  if (m) return m;
  if (opts.glow) m = new THREE.MeshBasicMaterial({ color: col(color), toneMapped: false, fog: opts.fog !== false });
  else if (opts.glass) m = new THREE.MeshPhysicalMaterial({ color: col(color), roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.62, clearcoat: 1 });
  else m = new THREE.MeshStandardMaterial({ color: col(color), roughness: opts.rough ?? 0.6, metalness: opts.metal ?? 0, flatShading: !!opts.flat });
  if (opts.side) m.side = THREE.DoubleSide;
  MATS.set(key, m);
  return m;
}
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return t;
}
function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
let SEED = 1;
const rnd = () => { SEED = (SEED * 16807) % 2147483647; return SEED / 2147483647; };

// ---------------------------------------------------------------- vehículos
// Convierte un modelo de race3d.js (cajas, prismas y bolas; x derecha, y delante, z arriba)
// en un grupo 3D (Y arriba, Z delante, la derecha del vehículo hacia -X). Las ruedas van aparte
// para que giren; el resto se junta por material para que pinte rápido.
const WHEEL_COLORS = new Set(['#1c1c22', '#151519']);
const HUB_COLORS = new Set(['#cfd8dc', '#9e9e9e']);
function mergeGeos(list) {
  let n = 0;
  const parts = list.map((g) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.computeBoundingSphere();
  return m;
}
export function vehicleMesh(model, scale) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // se inclina en las curvas
  root.add(body);
  const wheels = [];
  const disp = [];
  const toThree = (x, y, z) => new THREE.Vector3(-x * scale, z * scale, y * scale);
  const byMat = new Map();
  const put = (geo, m) => { if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(geo); };
  for (const p of model.parts) {
    const opts = { glow: p.glow, glass: p.glass, rough: 0.5, metal: 0.05 };
    if (p.type === 'prism' && p.axis === 'x' && p.pts.length >= 10 && WHEEL_COLORS.has(p.color)) {
      // rueda: neumático, llanta brillante y radios
      let cu = 0; let cv = 0;
      for (const [u, v] of p.pts) { cu += u; cv += v; }
      cu /= p.pts.length; cv /= p.pts.length;
      const r = Math.hypot(p.pts[0][0] - cu, p.pts[0][1] - cv) * scale;
      const wd = Math.abs(p.to - p.from) * scale;
      const xm = (p.from + p.to) / 2;
      const pivot = new THREE.Group();
      pivot.position.copy(toThree(xm, cu, cv));
      const spin = new THREE.Group();
      pivot.add(spin);
      const tg = new THREE.CylinderGeometry(r, r, wd, 20).rotateZ(Math.PI / 2);
      const parts = [tg];
      for (const side of [-1, 1]) {
        parts.push(new THREE.CylinderGeometry(r * 0.58, r * 0.58, wd * 0.12, 14).rotateZ(Math.PI / 2).translate(side * wd * 0.47, 0, 0));
      }
      const tire = new THREE.Mesh(tg, mat('#1a1a1f', { rough: 0.92 }));
      tire.castShadow = true;
      spin.add(tire);
      const rims = mergeGeos(parts.slice(1));
      spin.add(new THREE.Mesh(rims, mat('#d7dee2', { metal: 0.85, rough: 0.28 })));
      const spokes = [];
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) spokes.push(new THREE.BoxGeometry(wd * 0.14, r * 1.05, r * 0.14).rotateX((k * Math.PI) / 3).translate(side * wd * 0.5, 0, 0));
      const sg = mergeGeos(spokes);
      spokes.forEach((q) => q.dispose());
      parts.slice(1).forEach((q) => q.dispose());
      spin.add(new THREE.Mesh(sg, mat('#78909c', { metal: 0.6, rough: 0.35 })));
      disp.push(tg, rims, sg);
      body.add(pivot);
      wheels.push({ pivot, spin, front: cu > 0, r });
      continue;
    }
    if (p.type === 'prism' && p.axis === 'x' && HUB_COLORS.has(p.color)) continue; // la llanta ya va en la rueda
    const m = mat(p.color, { ...opts, rough: p.type === 'ball' ? 0.35 : 0.5, side: p.type === 'prism' });
    if (p.type === 'box') {
      const v = toThree(p.x, p.y, p.z);
      put(new THREE.BoxGeometry(p.w * scale, p.h * scale, p.l * scale).translate(v.x, v.y, v.z), m);
    } else if (p.type === 'ball') {
      const v = toThree(p.x, p.y, p.z);
      put(new THREE.SphereGeometry(p.r * scale, p.flat ? 8 : 20, p.flat ? 6 : 14).translate(v.x, v.y, v.z), m);
    } else if (p.type === 'prism') {
      const sh = new THREE.Shape();
      const flip = p.axis === 'y' ? -1 : 1; // así ninguna pieza sale "del revés"
      p.pts.forEach(([u, v], i) => (i ? sh.lineTo(u * flip, v) : sh.moveTo(u * flip, v)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: p.to - p.from, bevelEnabled: false });
      const m4 = new THREE.Matrix4();
      const f = p.from;
      if (p.axis === 'z') m4.set(-1, 0, 0, 0, 0, 0, 1, f, 0, 1, 0, 0, 0, 0, 0, 1);
      else if (p.axis === 'x') m4.set(0, 0, -1, -f, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
      else m4.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, f, 0, 0, 0, 1);
      geo.applyMatrix4(m4);
      geo.scale(scale, scale, scale);
      geo.computeVertexNormals();
      put(geo, m);
    }
  }
  for (const [m, list] of byMat) {
    const g = mergeGeos(list);
    list.forEach((q) => q.dispose());
    disp.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = !(m instanceof THREE.MeshBasicMaterial);
    body.add(mesh);
  }
  // fuego del turbo / motores en los puntos de escape
  const flames = [];
  const flameGeo = geo('flame', () => new THREE.ConeGeometry(1, 1, 12, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2));
  for (const a of Object.values(model.anchors || {})) {
    const fm = new THREE.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const fl = new THREE.Mesh(flameGeo, fm);
    fl.position.copy(toThree(a[0], a[1] - 0.05, a[2]));
    fl.scale.set(0.09 * scale, 0.09 * scale, 0.6 * scale);
    fl.visible = false;
    body.add(fl);
    flames.push(fl);
    disp.push(fm);
  }
  return { root, body, wheels, flames, disp };
}

// sombra redonda difuminada bajo cada vehículo (barata y bonita)
let SHADOW_TEX = null;
export function blobShadow(size) {
  if (!SHADOW_TEX) {
    SHADOW_TEX = canvasTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 1.4), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

// ---------------------------------------------------------------- partículas
let DOT_TEX = null;
function dotTex() {
  if (!DOT_TEX) {
    DOT_TEX = canvasTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    DOT_TEX.colorSpace = THREE.NoColorSpace;
  }
  return DOT_TEX;
}
export const PSCALE = { value: 400 }; // mitad del alto del lienzo en píxeles
export class Particles {
  constructor(max, size, additive) {
    this.max = max;
    this.size = size;
    this.pos = new Float32Array(max * 3);
    this.colr = new Float32Array(max * 4);
    this.sz = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('pcolor', new THREE.BufferAttribute(this.colr, 4));
    g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1));
    g.setDrawRange(0, 0);
    this.geo = g;
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
      vertexShader: `attribute float size; attribute vec4 pcolor; varying vec4 vC; uniform float scale;
#include <fog_pars_vertex>
void main(){ vC = pcolor; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC;
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a);
#include <fog_fragment>
}`,
      transparent: true, depthWrite: false, fog: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    m.uniforms.map.value = dotTex();
    m.uniforms.scale = PSCALE;
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.n = 0;
    this.tmp = new THREE.Color();
  }
  begin() { this.n = 0; }
  add(x, y, z, color, a = 1, k = 1) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.tmp.set(color);
    this.colr[i * 4] = this.tmp.r; this.colr[i * 4 + 1] = this.tmp.g; this.colr[i * 4 + 2] = this.tmp.b; this.colr[i * 4 + 3] = a;
    this.sz[i] = this.size * k;
  }
  end() {
    this.geo.setDrawRange(0, this.n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.pcolor.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
  }
}

// estrellas del cielo de noche
export function starField(n) {
  SEED = 77;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2; const y = 0.08 + rnd() * 0.92; const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 2400, y * 2400, Math.sin(a) * r * 2400], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
}

// un emoji flotando (cartel)
export function emojiSprite(emoji, size) {
  const t = canvasTex(128, 128, (g) => { g.font = '100px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 64, 70); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}

// ---------------------------------------------------------------- cielo y montañas
export function skyDome(top, bottom, radius = 2600) {
  const geo = new THREE.SphereGeometry(radius, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: col(top) }, bottom: { value: col(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.05,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)), 1.0); }',
  });
  const s = new THREE.Mesh(geo, m);
  s.renderOrder = -10;
  return s;
}
// Luz ambiente que sale del cielo y del suelo (para que el metal y la pintura brillen de verdad)
export function envMap(renderer, top, bottom, ground) {
  const pm = new THREE.PMREMGenerator(renderer);
  const sc = new THREE.Scene();
  const dome = skyDome(top, bottom, 50);
  sc.add(dome);
  const g = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: ground }));
  g.rotation.x = -Math.PI / 2;
  g.position.y = -2;
  sc.add(g);
  const sunB = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  sunB.position.set(20, 30, 14);
  sc.add(sunB);
  const rt = pm.fromScene(sc, 0.02);
  pm.dispose();
  for (const o of [dome, g, sunB]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

// Anillo de montañas lejanas dibujadas en una textura (dos capas de color)
export function mountainRing(c1, c2, radius, height, kind = 'hills') {
  const tex = canvasTex(2048, 256, (g, w, h) => {
    SEED = 99;
    for (const [color, base, amp, f] of [[c1, 0.45, 0.4, 7], [c2, 0.7, 0.25, 13]]) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const t = (x / w) * Math.PI * 2;
        let y = base - Math.sin(t * f) * amp * 0.35 - Math.sin(t * f * 2.3 + 1) * amp * 0.25;
        if (kind === 'city') y = base - (Math.floor(rnd() * 6) / 6) * amp * (Math.sin(x * 0.07) > 0 ? 1 : 0.4);
        if (kind === 'peaks') y = base - Math.abs(Math.sin(t * f)) * amp * 0.8;
        g.lineTo(x, h * y);
      }
      g.lineTo(w, h);
      g.closePath();
      g.fill();
    }
    if (kind === 'city') {
      for (let i = 0; i < 700; i++) { g.fillStyle = ['#ff4081', '#18ffff', '#ffeb3b'][i % 3]; g.fillRect(rnd() * w, h * (0.5 + rnd() * 0.45), 3, 4); }
    }
    if (kind === 'peaks') {
      // nieve en las cumbres
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(0, 0, w, h * 0.32);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const geo = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.y = height / 2 - 2;
  mesh.renderOrder = -9;
  return mesh;
}

// ---------------------------------------------------------------- decorado en 3D
// Cada tipo es una lista de piezas { geo, mat, pos, rot, scl }. Se dibujan con InstancedMesh.
function piece(geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  return { geo, mat: m, m4: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)) };
}
const G = {};
const geo = (k, make) => (G[k] ||= make());
function trunkGeo() { return geo('trunk', () => new THREE.CylinderGeometry(0.6, 1, 1, 8).translate(0, 0.5, 0)); }
function blobGeo() { return geo('blob', () => new THREE.IcosahedronGeometry(1, 1)); }
function coneGeo() { return geo('cone', () => new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0)); }
function sphereGeo() { return geo('sph', () => new THREE.SphereGeometry(1, 16, 12)); }
function boxGeo() { return geo('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)); }
function cylGeo() { return geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0)); }
function rockGeo() { return geo('rock', () => new THREE.DodecahedronGeometry(1, 0)); }
function octGeo() { return geo('oct', () => new THREE.OctahedronGeometry(1, 0)); }

let BILL_TEX = null;
function billboardMat(text, c1, c2) {
  const key = `bill|${text}|${c1}`;
  if (MATS.has(key)) return MATS.get(key);
  const t = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    g.fillStyle = c2; g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = c1; g.font = '900 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  MATS.set(key, m);
  void BILL_TEX;
  return m;
}

// Edificio: fachada con ventanas, algunas encendidas (brillan de noche)
function buildingMat(color) {
  const key = `bld|${color}`;
  if (MATS.has(key)) return MATS.get(key);
  SEED = 31;
  const draw = (lit) => (g, w, h) => {
    g.fillStyle = lit ? '#000000' : color; g.fillRect(0, 0, w, h);
    if (!lit) { g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); }
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 4; c++) {
        const on = rnd() < 0.55;
        g.fillStyle = on ? (rnd() < 0.5 ? '#ffe082' : '#fff59d') : (lit ? '#000000' : shadeHex(color, 0.55));
        g.fillRect(8 + c * 30, 10 + r * 20, 20, 12);
      }
    }
  };
  const map = canvasTex(128, 256, draw(false));
  SEED = 31;
  const em = canvasTex(128, 256, draw(true));
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.7 });
  MATS.set(key, m);
  return m;
}

export function sceneryKit(kind, opts = {}) {
  const s = opts.s || 1;
  const P = [];
  const green = opts.green || '#43a047';
  switch (kind) {
    case 'tree':
      P.push(piece(trunkGeo(), mat('#6d4c41'), 0, 0, 0, 2.4 * s, 22 * s, 2.4 * s));
      P.push(piece(blobGeo(), mat(green, { flat: true, rough: 0.8 }), 0, 30 * s, 0, 15 * s, 13 * s, 15 * s));
      P.push(piece(blobGeo(), mat(shadeHexHex(green, 1.15), { flat: true, rough: 0.8 }), -6 * s, 38 * s, 3 * s, 10 * s, 9 * s, 10 * s));
      P.push(piece(blobGeo(), mat(shadeHexHex(green, 0.85), { flat: true, rough: 0.8 }), 7 * s, 24 * s, -4 * s, 10 * s, 8 * s, 10 * s));
      break;
    case 'bush':
    case 'flowerbush':
      P.push(piece(blobGeo(), mat(green, { flat: true, rough: 0.85 }), 0, 6 * s, 0, 10 * s, 7 * s, 9 * s));
      P.push(piece(blobGeo(), mat(shadeHexHex(green, 1.12), { flat: true, rough: 0.85 }), 6 * s, 5 * s, 3 * s, 6 * s, 5 * s, 6 * s));
      if (kind === 'flowerbush') for (let i = 0; i < 6; i++) P.push(piece(sphereGeo(), mat(['#f48fb1', '#fff176', '#ffffff'][i % 3]), Math.cos(i) * 8 * s, 10 * s + (i % 2) * 2, Math.sin(i * 2) * 6 * s, 1.4 * s, 1.4 * s, 1.4 * s));
      break;
    case 'palm':
      for (let i = 0; i < 6; i++) P.push(piece(cylGeo(), mat('#8d6e63', { rough: 0.9 }), i * 1.2 * s, i * 7 * s, 0, (2 - i * 0.12) * s, 7.2 * s, (2 - i * 0.12) * s, 0, 0, -0.12));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        P.push(piece(geo('leaf', () => new THREE.ConeGeometry(1, 1, 4).rotateZ(Math.PI / 2).translate(0.5, 0, 0)), mat('#2e7d32', { flat: true, side: true }), 7.2 * s, 42 * s, 0, 22 * s, 1.2 * s, 5 * s, 0, a, -0.45));
      }
      P.push(piece(sphereGeo(), mat('#5d4037'), 7.5 * s, 40 * s, 1.5, 2 * s, 2 * s, 2 * s));
      break;
    case 'umbrella':
      P.push(piece(cylGeo(), mat('#eeeeee', { metal: 0.3 }), 0, 0, 0, 0.6, 26 * s, 0.6));
      P.push(piece(geo('umb', () => new THREE.ConeGeometry(1, 0.35, 12, 1, true).translate(0, 0.17, 0)), mat(opts.color || '#ef5350', { side: true, flat: true }), 0, 22 * s, 0, 16 * s, 16 * s, 16 * s));
      break;
    case 'snowpine':
    case 'pine':
      P.push(piece(trunkGeo(), mat('#5d4037'), 0, 0, 0, 2 * s, 10 * s, 2 * s));
      for (let i = 0; i < 3; i++) {
        P.push(piece(coneGeo(), mat('#2e7d32', { flat: true, rough: 0.85 }), 0, (8 + i * 11) * s, 0, (14 - i * 3.6) * s, 18 * s, (14 - i * 3.6) * s));
        if (kind === 'snowpine') P.push(piece(coneGeo(), mat('#ffffff', { flat: true, rough: 0.9 }), 0, (16 + i * 11) * s, 0, (8 - i * 2) * s, 10 * s, (8 - i * 2) * s));
      }
      break;
    case 'snowman':
      P.push(piece(sphereGeo(), mat('#ffffff', { rough: 0.95 }), 0, 8 * s, 0, 9 * s, 8 * s, 9 * s));
      P.push(piece(sphereGeo(), mat('#ffffff', { rough: 0.95 }), 0, 21 * s, 0, 6.5 * s, 6 * s, 6.5 * s));
      P.push(piece(sphereGeo(), mat('#ffffff', { rough: 0.95 }), 0, 30 * s, 0, 4.6 * s, 4.6 * s, 4.6 * s));
      P.push(piece(coneGeo(), mat('#ff7043'), 0, 30 * s, 4 * s, 0.9 * s, 5 * s, 0.9 * s, Math.PI / 2));
      P.push(piece(cylGeo(), mat('#212121'), 0, 33.5 * s, 0, 4 * s, 5 * s, 4 * s));
      P.push(piece(cylGeo(), mat('#e53935'), 0, 25.5 * s, 0, 5.4 * s, 1.6 * s, 5.4 * s));
      break;
    case 'mushroom':
    case 'mushroom2': {
      const cap = kind === 'mushroom' ? '#e53935' : '#8e24aa';
      P.push(piece(cylGeo(), mat('#fff8e1', { rough: 0.9 }), 0, 0, 0, 4 * s, 18 * s, 4 * s));
      P.push(piece(geo('cap', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), mat(cap, { rough: 0.5 }), 0, 17 * s, 0, 16 * s, 12 * s, 16 * s));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.push(piece(sphereGeo(), mat('#ffffff'), Math.cos(a) * 10 * s, 24 * s, Math.sin(a) * 10 * s, 2.4 * s, 1.4 * s, 2.4 * s)); }
      break;
    }
    case 'cactus':
      P.push(piece(geo('capsule', () => new THREE.CapsuleGeometry(1, 1, 4, 10).translate(0, 1, 0)), mat('#388e3c', { rough: 0.8 }), 0, 0, 0, 4.5 * s, 18 * s, 4.5 * s));
      P.push(piece(geo('capsule', () => new THREE.CapsuleGeometry(1, 1, 4, 10).translate(0, 1, 0)), mat('#43a047', { rough: 0.8 }), 6 * s, 12 * s, 0, 2.8 * s, 7 * s, 2.8 * s));
      P.push(piece(geo('capsule', () => new THREE.CapsuleGeometry(1, 1, 4, 10).translate(0, 1, 0)), mat('#43a047', { rough: 0.8 }), -6 * s, 18 * s, 0, 2.6 * s, 6 * s, 2.6 * s));
      break;
    case 'rock':
      P.push(piece(rockGeo(), mat(opts.rock || '#8d8d8d', { flat: true, rough: 0.95 }), 0, 6 * s, 0, 14 * s, 10 * s, 12 * s, 0.3, 0.5, 0));
      P.push(piece(rockGeo(), mat(shadeHexHex(opts.rock || '#8d8d8d', 0.85), { flat: true, rough: 0.95 }), 10 * s, 3 * s, 5 * s, 7 * s, 6 * s, 7 * s, 0.6, 0.2, 0));
      break;
    case 'lavarock':
      P.push(piece(rockGeo(), mat('#3e2723', { flat: true, rough: 0.95 }), 0, 8 * s, 0, 14 * s, 13 * s, 13 * s, 0.4, 0.2, 0));
      P.push(piece(octGeo(), mat('#ff6d00', { glow: true }), 0, 16 * s, 0, 3 * s, 5 * s, 3 * s));
      break;
    case 'torch':
      P.push(piece(cylGeo(), mat('#4e342e'), 0, 0, 0, 1.4 * s, 30 * s, 1.4 * s));
      P.push(piece(cylGeo(), mat('#757575', { metal: 0.6 }), 0, 28 * s, 0, 3.4 * s, 3 * s, 3.4 * s));
      P.push(piece(coneGeo(), mat('#ff9100', { glow: true }), 0, 30 * s, 0, 3 * s, 8 * s, 3 * s));
      P.push(piece(coneGeo(), mat('#ffea00', { glow: true }), 0, 30.5 * s, 0, 1.6 * s, 5 * s, 1.6 * s));
      break;
    case 'billboard':
      P.push(piece(boxGeo(), mat('#5d4037'), -10 * s, 0, 0, 1.6 * s, 22 * s, 1.6 * s));
      P.push(piece(boxGeo(), mat('#5d4037'), 10 * s, 0, 0, 1.6 * s, 22 * s, 1.6 * s));
      P.push(piece(boxGeo(), billboardMat('¡VAMOS!', '#1565c0', '#ffffff'), 0, 20 * s, 0, 30 * s, 15 * s, 1.4 * s));
      break;
    case 'tower':
      P.push(piece(boxGeo(), mat('#1a1033', { rough: 0.4, metal: 0.3 }), 0, 0, 0, 22 * s, 90 * s, 22 * s));
      for (let i = 0; i < 9; i++) P.push(piece(boxGeo(), mat(['#ff4081', '#18ffff', '#ffeb3b'][i % 3], { glow: true }), 0, (8 + i * 9) * s, 11.2 * s, 18 * s, 1.6 * s, 0.4));
      P.push(piece(boxGeo(), mat('#ff4081', { glow: true }), 0, 90 * s, 0, 2 * s, 16 * s, 2 * s));
      break;
    case 'pylon':
      P.push(piece(cylGeo(), mat('#263238', { metal: 0.7, rough: 0.3 }), 0, 0, 0, 1.6 * s, 34 * s, 1.6 * s));
      P.push(piece(sphereGeo(), mat(opts.glow || '#18ffff', { glow: true }), 0, 35 * s, 0, 3 * s, 3 * s, 3 * s));
      P.push(piece(cylGeo(), mat(opts.glow || '#18ffff', { glow: true }), 0, 12 * s, 0, 1.9 * s, 1.2 * s, 1.9 * s));
      break;
    case 'antenna':
      P.push(piece(cylGeo(), mat('#90a4ae', { metal: 0.8, rough: 0.3 }), 0, 0, 0, 1.2 * s, 40 * s, 1.2 * s));
      P.push(piece(geo('dish', () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3)), mat('#eceff1', { side: true, metal: 0.5 }), 0, 30 * s, 0, 10 * s, 10 * s, 10 * s, -0.9));
      P.push(piece(sphereGeo(), mat('#ff1744', { glow: true }), 0, 41 * s, 0, 1.6 * s, 1.6 * s, 1.6 * s));
      break;
    case 'crystal':
      P.push(piece(octGeo(), mat(opts.glow || '#e040fb', { glow: true }), 0, 18 * s, 0, 6 * s, 18 * s, 6 * s, 0, 0.4, 0.1));
      P.push(piece(octGeo(), mat('#80d8ff', { glow: true }), 8 * s, 10 * s, 2 * s, 3.6 * s, 10 * s, 3.6 * s, 0, 0, -0.3));
      break;
    case 'building':
      P.push(piece(boxGeo(), buildingMat(opts.color || '#2a1a5e'), 0, 0, 0, 30 * s, 70 * s, 30 * s));
      P.push(piece(boxGeo(), mat(shadeHexHex(opts.color || '#2a1a5e', 0.6)), 0, 70 * s, 0, 32 * s, 2 * s, 32 * s));
      break;
    case 'lamp':
      P.push(piece(cylGeo(), mat('#455a64', { metal: 0.6 }), 0, 0, 0, 1 * s, 34 * s, 1 * s));
      P.push(piece(boxGeo(), mat('#455a64', { metal: 0.6 }), 4 * s, 33 * s, 0, 9 * s, 1.4 * s, 2 * s));
      P.push(piece(sphereGeo(), mat('#fff59d', { glow: true }), 8 * s, 32 * s, 0, 2.2 * s, 1.6 * s, 2.2 * s));
      break;
    case 'neon':
      P.push(piece(boxGeo(), mat('#212121'), 0, 0, 0, 1.4 * s, 18 * s, 1.4 * s));
      P.push(piece(boxGeo(), mat('#ff4081', { glow: true }), 0, 18 * s, 0, 20 * s, 8 * s, 1 * s));
      break;
    case 'sign':
      P.push(piece(boxGeo(), mat('#eceff1', { metal: 0.4 }), 0, 0, 0, 1 * s, 16 * s, 1 * s));
      P.push(piece(boxGeo(), billboardMat('A TOPE', '#c62828', '#ffffff'), 0, 15 * s, 0, 18 * s, 9 * s, 0.8 * s));
      break;
    case 'arrowL':
    case 'arrowR':
      P.push(piece(boxGeo(), mat('#212121'), 0, 0, 0, 1 * s, 8 * s, 1 * s));
      P.push(piece(boxGeo(), billboardMat(kind === 'arrowL' ? '◀◀' : '▶▶', '#ffd600', '#212121'), 0, 8 * s, 0, 18 * s, 9 * s, 0.8 * s));
      break;
    case 'crowd':
      for (let i = 0; i < 5; i++) {
        const c = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa'][i];
        P.push(piece(geo('capsule', () => new THREE.CapsuleGeometry(1, 1, 4, 10).translate(0, 1, 0)), mat(c), (i - 2) * 5 * s, 0, (i % 2) * 3 * s, 1.8 * s, 4 * s, 1.8 * s));
        P.push(piece(sphereGeo(), mat('#ffcc80'), (i - 2) * 5 * s, 10.5 * s, (i % 2) * 3 * s, 1.8 * s, 1.8 * s, 1.8 * s));
      }
      P.push(piece(boxGeo(), mat('#eceff1'), 0, 0, -3 * s, 28 * s, 3 * s, 0.6 * s));
      break;
    default:
      P.push(piece(blobGeo(), mat(green), 0, 6 * s, 0, 8 * s, 6 * s, 8 * s));
  }
  return P;
}
function shadeHexHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
}

// Un grupo de objetos iguales (por ejemplo, todos los árboles): una InstancedMesh por pieza.
export class Instances {
  constructor(parts, max, shadows = true) {
    this.parts = parts;
    this.meshes = parts.map((p) => {
      const m = new THREE.InstancedMesh(p.geo, p.mat, max);
      m.count = 0;
      m.castShadow = shadows && !(p.mat instanceof THREE.MeshBasicMaterial);
      m.receiveShadow = false;
      m.frustumCulled = false;
      return m;
    });
    this.n = 0;
    this.max = max;
    this.tmp = new THREE.Matrix4();
  }
  begin() { this.n = 0; }
  add(m4) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.parts.forEach((p, k) => { this.tmp.multiplyMatrices(m4, p.m4); this.meshes[k].setMatrixAt(i, this.tmp); });
  }
  end() {
    for (const m of this.meshes) { m.count = this.n; m.instanceMatrix.needsUpdate = true; }
  }
  addTo(scene) { for (const m of this.meshes) scene.add(m); }
}
export function placeM4(x, y, z, rotY = 0, s = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(s, s, s));
}

// ---------------------------------------------------------------- texturas de suelo
export function groundTex(kind, c0, c1, curb) {
  SEED = 5;
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = c0; g.fillRect(0, 0, w, h);
    if (kind === 'neon' || kind === 'grid') {
      g.fillStyle = c1;
      for (let i = 0; i < 2600; i++) g.fillRect(rnd() * w, rnd() * h, 2, 2);
      g.strokeStyle = curb || '#18ffff'; g.globalAlpha = 0.35; g.lineWidth = 3;
      for (let k = 0; k <= w; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
      g.globalAlpha = 1;
      return;
    }
    // manchas grandes suaves y motas pequeñas
    for (let i = 0; i < 60; i++) {
      const x = rnd() * w; const y = rnd() * h; const r = 20 + rnd() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rnd() < 0.5 ? `${c1}99` : 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
      g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    if (kind === 'flowers') {
      // hierba: briznas
      g.strokeStyle = 'rgba(30,90,30,0.35)'; g.lineWidth = 1.5;
      for (let i = 0; i < 2200; i++) { const x = rnd() * w; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y - 6); g.stroke(); }
      const cols = ['#fff176', '#ffffff', '#f48fb1', '#ce93d8'];
      for (let i = 0; i < 120; i++) { g.fillStyle = cols[i % 4]; const x = rnd() * w; const y = rnd() * h; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.3) * 3, y + Math.sin(k * 1.3) * 3, 2.2, 0, 7); g.fill(); } g.fillStyle = '#ffb300'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
    } else if (kind === 'sand') {
      g.strokeStyle = 'rgba(120,80,30,0.18)'; g.lineWidth = 3;
      for (let i = 0; i < 70; i++) { const x = rnd() * w; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 10, x + 60, y + 10, x + 90, y); g.stroke(); }
    } else if (kind === 'snow') {
      for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(160,190,230,0.35)' : 'rgba(255,255,255,0.9)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    } else if (kind === 'lava') {
      g.strokeStyle = '#ffb300'; g.lineWidth = 3; g.shadowColor = '#ff6d00'; g.shadowBlur = 8;
      for (let i = 0; i < 40; i++) { let x = rnd() * w; let y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 50; y += (rnd() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
      g.shadowBlur = 0;
    }
  }, true);
}

// asfalto: motas, borde blanco y raya del centro discontinua (se repite a lo largo)
export function roadTex(road, kind, lane, edge = '#f5f5f5') {
  SEED = 11;
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = road; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
    // marcas de neumáticos
    g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 6;
    for (const x of [w * 0.3, w * 0.38, w * 0.62, w * 0.7]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, h); g.stroke(); }
    if (kind === 'hover') {
      g.fillStyle = edge; g.globalAlpha = 0.9;
      g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h);
      g.globalAlpha = 0.25; g.fillRect(0, 0, w, 3); g.fillRect(0, h / 2, w, 3);
      g.globalAlpha = 1;
      g.fillStyle = lane; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 2, y, 4, 64);
      return;
    }
    g.fillStyle = edge; g.fillRect(10, 0, 7, h); g.fillRect(w - 17, 0, 7, h);
    g.fillStyle = lane; for (let y = 0; y < h; y += 256) g.fillRect(w / 2 - 3, y, 6, 128);
  }, true);
}

// Pared vertical a lo largo de una línea (barreras de energía, túneles)
export function wallGeo(pts, off, y0, y1, vScale = 64, closed = true) {
  const n = pts.length + (closed ? 1 : 0);
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length];
    if (i > 0) { const q = pts[(i - 1) % pts.length]; dist += Math.hypot(p.x - q.x, p.z - q.z); }
    const x = p.x + p.nx * off; const z = p.z + p.nz * off; const y = p.y || 0;
    pos.set([x, y + y0, z, x, y + y1, z], i * 6);
    uv.set([0, dist / vScale, 1, dist / vScale], i * 4);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// tira de dos colores que se alternan (pianos, barreras)
export function stripeTex(a, b) {
  return canvasTex(8, 64, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h / 2); g.fillStyle = b; g.fillRect(0, h / 2, w, h / 2); }, true);
}
export function checkerTex(n = 8) {
  const t = canvasTex(256, 64, (g, w, h) => {
    const s = w / n;
    for (let y = 0; y < h / s; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#141414'; g.fillRect(x * s, y * s, s, s); }
  });
  t.magFilter = THREE.NearestFilter;
  return t;
}
export function arrowTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#ffab00'); gr.addColorStop(0.5, '#ffea00'); gr.addColorStop(1, '#ffab00');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff3d00';
    for (let k = 0; k < 2; k++) {
      const y = h - k * 128 - 22;
      g.beginPath(); g.moveTo(24, y); g.lineTo(w / 2, y - 70); g.lineTo(w - 24, y); g.lineTo(w - 24, y - 34); g.lineTo(w / 2, y - 104); g.lineTo(24, y - 34); g.closePath(); g.fill();
    }
  }, true);
}

// Rampa de salto: cuña con franjas amarillas y negras (x = avance, y = altura, z = ancho)
export function rampGeo(len, hgt, wid, stripes = 6) {
  const x0 = -len / 2; const x1 = len / 2; const z0 = -wid / 2; const z1 = wid / 2;
  const P = []; const UV = [];
  const tri = (a, b, c, ua, ub, uc) => { P.push(...a, ...b, ...c); UV.push(...ua, ...ub, ...uc); };
  const A = [x0, 0, z0]; const Bq = [x0, 0, z1]; const Cq = [x1, hgt, z1]; const Dq = [x1, hgt, z0];
  const E = [x1, 0, z0]; const F = [x1, 0, z1];
  // cara inclinada
  tri(A, Bq, Cq, [0, 0], [stripes, 0], [stripes, 1]);
  tri(A, Cq, Dq, [0, 0], [stripes, 1], [0, 1]);
  // cara de atrás
  tri(Dq, Cq, F, [0, 1], [stripes, 1], [stripes, 0]);
  tri(Dq, F, E, [0, 1], [stripes, 0], [0, 0]);
  // lados
  tri(A, Dq, E, [0, 0], [1, 1], [1, 0]);
  tri(Bq, F, Cq, [0, 0], [1, 0], [1, 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.computeVertexNormals();
  return g;
}
export function stripesU(a, b) {
  return canvasTex(64, 8, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w / 2, h); g.fillStyle = b; g.fillRect(w / 2, 0, w / 2, h); }, true);
}

// Cinta a lo largo de una línea de puntos (asfalto, pianos, barreras): pts = [{x, y, z, nx, nz}], de a a b de ancho
export function ribbonGeo(pts, a, b, hA = 0, hB = 0, vScale = 64, closed = true) {
  const n = pts.length + (closed ? 1 : 0);
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length];
    if (i > 0) { const q = pts[(i - 1) % pts.length]; dist += Math.hypot(p.x - q.x, p.z - q.z); }
    const y = p.y || 0;
    pos.set([p.x + p.nx * a, y + hA, p.z + p.nz * a, p.x + p.nx * b, y + hB, p.z + p.nz * b], i * 6);
    uv.set([0, dist / vScale, 1, dist / vScale], i * 4);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

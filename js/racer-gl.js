// Karts y Turbo Neón en 3D: circuito con asfalto, pianos o barreras de energía, rampas, turbos,
// decorado de verdad, cielo, montañas, sombras y partículas. Lee el estado de racer.js (R) y lo dibuja.
import {
  THREE, sharedGL, vehicleMesh, blobShadow, Particles, skyDome, mountainRing, sceneryKit, Instances, placeM4,
  groundTex, roadTex, stripeTex, checkerTex, arrowTex, ribbonGeo, wallGeo, mat, starField, emojiSprite, Quality, envMap, rampGeo, stripesU,
} from './race-gl.js';

const NIGHT = new Set(['neon', 'espacio', 'cristal', 'tormenta', 'volcan', 'castillo']);
const HOVER_GROUND = { neon: 'grid', desierto: 'sand', espacio: 'space', volcan: 'lava', cristal: 'grid', tormenta: 'grid' };
const RING = { pradera: 'hills', playa: 'hills', nieve: 'peaks', castillo: 'peaks', setas: 'hills', dunas: 'hills', neon: 'city', desierto: 'hills', espacio: 'city', volcan: 'peaks', cristal: 'peaks', tormenta: 'city' };
export const VEH_SCALE = 12;

let SEED = 3;
const rnd = () => { SEED = (SEED * 16807) % 2147483647; return SEED / 2147483647; };

export function createKartScene(R) {
  const gl = sharedGL();
  if (!gl) return null;
  const { track, T } = R;
  const hover = R.M.kind === 'hover';
  const night = NIGHT.has(track.id);
  const S = { gl, disp: [], hover, night, t: 0 };
  const own = (x) => { S.disp.push(x); return x; };
  const scene = new THREE.Scene();
  S.scene = scene;
  scene.fog = new THREE.Fog(track.fog, hover ? 380 : 300, hover ? 1500 : 1250);
  const cam = new THREE.PerspectiveCamera(60, 1, 1, 4000);
  S.cam = cam;

  // cielo, estrellas y montañas (siguen a la cámara)
  const sky = skyDome(track.sky[0], track.sky[1]);
  own(sky.geometry); own(sky.material);
  scene.add(sky);
  S.sky = sky;
  if (night) { const st = starField(track.id === 'espacio' ? 1600 : 700); own(st.geometry); own(st.material); sky.add(st); }
  if (track.id === 'espacio') {
    const pl = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), new THREE.MeshStandardMaterial({ color: '#7c4dff', emissive: '#311b92', emissiveIntensity: 0.5, roughness: 0.8, fog: false }));
    own(pl.geometry); own(pl.material);
    pl.position.set(-900, 700, -1500);
    const ringM = new THREE.Mesh(new THREE.RingGeometry(330, 470, 64), new THREE.MeshBasicMaterial({ color: '#b388ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false }));
    own(ringM.geometry); own(ringM.material);
    ringM.rotation.x = 1.2;
    pl.add(ringM);
    sky.add(pl);
  }
  const ring = mountainRing(track.hill[0], track.hill[1], 2300, hover ? 520 : 420, RING[track.id] || 'hills');
  own(ring.geometry); own(ring.material); own(ring.material.map);
  scene.add(ring);
  S.ring = ring;

  // luces
  const env = envMap(gl.renderer, track.sky[0], track.sky[1], track.off[0]);
  own(env);
  scene.environment = env.texture;
  scene.environmentIntensity = night ? 0.55 : 0.8;
  const hemi = new THREE.HemisphereLight(track.sky[1], track.off[0], night ? 0.5 : 0.7);
  scene.add(hemi);
  S.hemi = hemi;
  const sun = new THREE.DirectionalLight(night ? '#b3c7ff' : '#fff6e0', night ? 1.1 : 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 10; sc.far = 600;
  sun.shadow.bias = -0.0015;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);
  scene.add(sun.target);
  S.sun = sun;

  // suelo
  const gKind = hover ? HOVER_GROUND[track.id] || 'grid' : track.ground || 'flowers';
  const gTex = own(groundTex(gKind, track.off[0], track.off[1], track.curb[0]));
  gTex.repeat.set(6000 / 160, 6000 / 160);
  const glowGround = gKind === 'grid' || gKind === 'lava' || gKind === 'space';
  const gMat = own(new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95, emissive: glowGround ? '#ffffff' : '#000000', emissiveMap: glowGround ? gTex : null, emissiveIntensity: gKind === 'lava' ? 0.75 : glowGround ? 0.55 : 0 }));
  const ground = new THREE.Mesh(own(new THREE.PlaneGeometry(6000, 6000)), gMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(512, -0.2, 512);
  ground.receiveShadow = true;
  scene.add(ground);

  // carretera
  const W = track.roadW;
  const P = T.C.map((c) => ({ x: c.x, y: 0, z: c.y, nx: c.nx, nz: c.ny }));
  const rTex = own(roadTex(track.road, hover ? 'hover' : 'kart', hover ? track.curb[1] : '#ffffff', hover ? track.curb[1] : '#f5f5f5'));
  const roadMat = own(new THREE.MeshStandardMaterial({ map: rTex, roughness: hover ? 0.35 : 0.82, metalness: hover ? 0.3 : 0 }));
  if (hover) { roadMat.emissive = new THREE.Color('#ffffff'); roadMat.emissiveMap = rTex; roadMat.emissiveIntensity = 0.18; }
  const road = new THREE.Mesh(own(ribbonGeo(P, -W / 2, W / 2, 0.1, 0.1, W * 2.2)), roadMat);
  road.receiveShadow = true;
  scene.add(road);
  if (!hover) {
    // pianos rojos y blancos un poco levantados, y una franja de tierra junto a ellos
    const cTex = own(stripeTex(track.curb[0], track.curb[1]));
    const cMat = own(new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.6 }));
    for (const [a, b] of [[-W / 2 - 9, -W / 2], [W / 2, W / 2 + 9]]) {
      const m = new THREE.Mesh(own(ribbonGeo(P, a, b, a < 0 ? 0.9 : 0.12, a < 0 ? 0.12 : 0.9, 32)), cMat);
      m.receiveShadow = true;
      scene.add(m);
    }
    const dirt = new THREE.MeshStandardMaterial({ color: shadeHex(track.off[0], 0.72), roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
    own(dirt);
    for (const [a, b] of [[-W / 2 - 22, -W / 2 - 9], [W / 2 + 9, W / 2 + 22]]) {
      const m = new THREE.Mesh(own(ribbonGeo(P, a, b, 0.02, 0.02, 64)), dirt);
      m.receiveShadow = true;
      scene.add(m);
    }
  } else {
    // barreras de energía a los lados
    const wTex = own(stripeTex(track.curb[0], shadeHex(track.curb[0], 0.35)));
    wTex.repeat.set(1, 1);
    const wMat = own(new THREE.MeshBasicMaterial({ map: wTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
    const topMat = own(new THREE.MeshBasicMaterial({ color: track.curb[1], toneMapped: false, side: THREE.DoubleSide }));
    for (const side of [-1, 1]) {
      const o = side * (W / 2 + 4);
      scene.add(new THREE.Mesh(own(wallGeo(P, o, 0, 7, 24)), wMat));
      scene.add(new THREE.Mesh(own(wallGeo(P, o, 7, 8.4, 24)), topMat));
      const base = new THREE.Mesh(own(ribbonGeo(P, side < 0 ? o - 3 : o, side < 0 ? o : o + 3, 0.15, 0.15, 64)), own(new THREE.MeshBasicMaterial({ color: track.curb[1], toneMapped: false })));
      scene.add(base);
    }
    S.wTex = wTex;
  }
  // meta a cuadros y parrilla
  {
    const c = T.C[0];
    const ck = own(checkerTex(10));
    const m = new THREE.Mesh(own(new THREE.PlaneGeometry(W, 22)), own(new THREE.MeshStandardMaterial({ map: ck, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })));
    m.rotation.set(-Math.PI / 2, 0, -c.a + Math.PI / 2);
    m.position.set(c.x, 0.18, c.y);
    m.receiveShadow = true;
    scene.add(m);
  }
  // flechas de turbo en el suelo
  S.pads = [];
  const aTex = own(arrowTex());
  const padMat = own(new THREE.MeshBasicMaterial({ map: aTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  for (const fr of track.boosts || []) {
    const c = T.C[Math.floor(fr * T.N) % T.N];
    const m = new THREE.Mesh(own(new THREE.PlaneGeometry(W * 0.56, 56)), padMat);
    m.rotation.set(-Math.PI / 2, 0, -c.a - Math.PI / 2);
    m.position.set(c.x, 0.22, c.y);
    scene.add(m);
  }
  S.aTex = aTex;
  // rampas de salto (cuña con franjas)
  const rampMat = own(new THREE.MeshStandardMaterial({ map: own(stripesU('#ffd600', '#212121')), roughness: 0.55 }));
  for (const i of T.ramps || []) {
    const c = T.C[i];
    const m = new THREE.Mesh(own(rampGeo(30, 7, W * 0.84, 6)), rampMat);
    m.rotation.y = -c.a;
    m.position.set(c.x, 0.05, c.y);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
  // zona de recarga (naves)
  if (track.pit) {
    const i0 = Math.floor(track.pit[0] * T.N); const i1 = Math.floor(track.pit[1] * T.N);
    const pts = [];
    for (let i = i0; i <= i1; i++) pts.push(P[i % T.N]);
    const pTex = own(stripeTex('#00e5ff', '#006064'));
    const pm = own(new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false, transparent: true, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -3 }));
    scene.add(new THREE.Mesh(own(ribbonGeo(pts, W * 0.3 - 9, W * 0.3 + 9, 0.25, 0.25, 24, false)), pm));
    S.pTex = pTex;
  }

  // decorado
  SEED = 11 + track.id.length * 17;
  const placed = R.scenery.map((s) => ({ x: s.x, y: s.y, k: s.k }));
  const kinds = track.scenery;
  for (let i = 3; i < T.N; i += 9) {
    for (const side of [-1, 1]) {
      const c = T.C[i];
      const d = W / 2 + 70 + rnd() * 110;
      const x = c.x + c.nx * side * d; const y = c.y + c.ny * side * d;
      let ok = true;
      for (let j = 0; j < T.N && ok; j += 3) if (Math.hypot(T.C[j].x - x, T.C[j].y - y) < W / 2 + 34) ok = false;
      if (ok) placed.push({ x, y, k: kinds[Math.floor(rnd() * kinds.length)] });
    }
  }
  if (hover) {
    // edificios y torres lejanas
    for (let i = 0; i < 40; i++) {
      const a = rnd() * Math.PI * 2; const r = 700 + rnd() * 500;
      placed.push({ x: 512 + Math.cos(a) * r, y: 512 + Math.sin(a) * r, k: track.id === 'desierto' || track.id === 'volcan' ? 'rock' : 'building', big: 2 + rnd() * 2.5 });
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const a = rnd() * Math.PI * 2; const r = 620 + rnd() * 380;
      placed.push({ x: 512 + Math.cos(a) * r, y: 512 + Math.sin(a) * r, k: kinds[i % kinds.length], big: 1.3 + rnd() });
    }
  }
  const groups = {};
  const optsFor = (k) => ({ green: track.ground === 'snow' ? '#2e7d32' : track.id === 'setas' ? '#558b2f' : '#43a047', rock: track.id === 'dunas' || track.id === 'desierto' ? '#bf8040' : '#8d8d8d', glow: track.curb[0], color: night ? '#3a2f6e' : shadeHex(track.hill[1], 0.6) });
  for (const p of placed) {
    if (!groups[p.k]) groups[p.k] = [];
    groups[p.k].push(p);
  }
  S.scenery = [];
  for (const [k, list] of Object.entries(groups)) {
    const inst = new Instances(sceneryKit(k, optsFor(k)), list.length);
    inst.begin();
    for (const p of list) inst.add(placeM4(p.x, 0, p.y, rnd() * Math.PI * 2, (p.big || 1) * (0.85 + rnd() * 0.35)));
    inst.end();
    inst.addTo(scene);
    S.scenery.push(inst);
  }

  // arco de meta
  {
    const a = R.arch;
    const g = new THREE.Group();
    const postM = mat('#eceff1', { metal: 0.4, rough: 0.35 });
    for (const [x, y] of [a.l, a.r]) {
      const post = new THREE.Mesh(own(new THREE.CylinderGeometry(2.2, 2.6, 50, 12)), postM);
      post.position.set(x, 25, y);
      post.castShadow = true;
      g.add(post);
    }
    const len = Math.hypot(a.r[0] - a.l[0], a.r[1] - a.l[1]);
    const ck = own(checkerTex(16));
    ck.repeat.set(1, 1);
    const ban = new THREE.Mesh(own(new THREE.BoxGeometry(len + 6, 11, 2)), own(new THREE.MeshStandardMaterial({ map: ck, roughness: 0.6 })));
    ban.position.set((a.l[0] + a.r[0]) / 2, 46, (a.l[1] + a.r[1]) / 2);
    ban.rotation.y = -Math.atan2(a.r[1] - a.l[1], a.r[0] - a.l[0]);
    ban.castShadow = true;
    g.add(ban);
    // bombillas de salida
    S.lights = [];
    for (let k = 0; k < 3; k++) {
      const bm = new THREE.MeshBasicMaterial({ color: '#330000', toneMapped: false });
      own(bm);
      const b = new THREE.Mesh(own(new THREE.SphereGeometry(2.6, 14, 10)), bm);
      const f = 0.35 + k * 0.15;
      b.position.set(a.l[0] + (a.r[0] - a.l[0]) * f, 38, a.l[1] + (a.r[1] - a.l[1]) * f);
      g.add(b);
      S.lights.push(bm);
    }
    scene.add(g);
  }

  // vehículos
  S.cars = R.racers.map((r) => {
    const v = vehicleMesh(r.model, VEH_SCALE);
    S.disp.push(...v.disp);
    v.root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    scene.add(v.root);
    const sh = blobShadow(hover ? 34 : 26);
    if (hover) { sh.material.dispose(); sh.material = own(new THREE.MeshBasicMaterial({ map: sh.material.map, color: r.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); }
    own(sh.geometry); if (!hover) own(sh.material);
    scene.add(sh);
    // escudo
    const shield = new THREE.Mesh(sharedGeo('shield', () => new THREE.IcosahedronGeometry(1, 2)), sharedMat('shield', () => new THREE.MeshBasicMaterial({ color: '#80d8ff', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    shield.scale.setScalar(16);
    shield.visible = false;
    scene.add(shield);
    // estela de las naves
    let trail = null;
    if (hover && !r.player) {
      trail = new Trail(12, r.color);
      S.disp.push(trail.geo, trail.mat);
      scene.add(trail.mesh);
    }
    return { v, sh, shield, trail, spinA: 0, flip: 0 };
  });
  S.magnet = emojiSprite('🧲', 14);
  own(S.magnet.material.map); own(S.magnet.material);
  S.magnet.visible = false;
  scene.add(S.magnet);
  S.dance = [];

  // monedas, regalos y miel
  const coinGeo = sharedGeo('coin', () => new THREE.CylinderGeometry(5, 5, 1.4, 24).rotateX(Math.PI / 2));
  const coinMat = mat('#ffc107', { metal: 0.9, rough: 0.25 });
  S.coins = R.items.map(() => { const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; scene.add(m); return m; });
  S.gifts = R.boxes.map((b, i) => {
    const g = new THREE.Group();
    const cols = ['#e040fb', '#40c4ff', '#ffeb3b', '#69f0ae'];
    const box = new THREE.Mesh(sharedGeo('giftbox', () => new THREE.BoxGeometry(11, 11, 11)), mat(cols[i % 4], { rough: 0.35 }));
    const rib1 = new THREE.Mesh(sharedGeo('rib1', () => new THREE.BoxGeometry(11.6, 11.6, 2.4)), mat('#ffffff', { rough: 0.3 }));
    const rib2 = new THREE.Mesh(sharedGeo('rib2', () => new THREE.BoxGeometry(2.4, 11.6, 11.6)), mat('#ffffff', { rough: 0.3 }));
    const bow = new THREE.Mesh(sharedGeo('bow', () => new THREE.TorusKnotGeometry(1.8, 0.7, 40, 6, 2, 3)), mat('#ffffff', { rough: 0.3 }));
    bow.position.y = 6.6;
    box.castShadow = true;
    g.add(box, rib1, rib2, bow);
    scene.add(g);
    return g;
  });
  // aros de energía (naves)
  S.rings = (R.rings || []).map((rg) => {
    const m = new THREE.Mesh(sharedGeo('ring', () => new THREE.TorusGeometry(W * 0.27, 2.2, 12, 48)), own(new THREE.MeshBasicMaterial({ color: '#ffd740', toneMapped: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })));
    m.position.set(rg.x, W * 0.27 + 3, rg.y);
    m.rotation.y = Math.PI / 2 - rg.a;
    scene.add(m);
    return m;
  });
  S.honey = [];
  S.honeyGeo = sharedGeo('honey', () => new THREE.CylinderGeometry(11, 12, 0.8, 24));
  S.honeyMat = mat('#ffa000', { rough: 0.15, metal: 0.1 });

  // partículas
  S.puffs = new Particles(300, 9, false);
  S.sparks = new Particles(400, 3.2, true);
  S.stars = new Particles(120, 7, true);
  S.rainbow = new Particles(240, 6, true);
  for (const p of [S.puffs, S.sparks, S.stars, S.rainbow]) { S.disp.push(p.geo, p.points.material); scene.add(p.points); }
  S.rbTrail = [];
  S.q = new Quality(gl.renderer, sun);
  return S;
}

// geometrías y materiales compartidos entre carreras (no se borran)
const SG = {};
function sharedGeo(k, make) { return (SG[k] ||= make()); }
function sharedMat(k, make) { return (SG[`m_${k}`] ||= make()); }
function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
}

// estela brillante que deja una nave
class Trail {
  constructor(n, color) {
    this.n = n;
    this.pos = new Float32Array(n * 2 * 3);
    this.col = new Float32Array(n * 2 * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setIndex(idx);
    this.geo = g;
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.base = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35);
    this.c = new THREE.Color();
  }
  update(pts, boost) {
    const n = Math.min(this.n, pts.length);
    this.c.copy(boost ? new THREE.Color('#ffd600') : this.base);
    for (let i = 0; i < this.n; i++) {
      const p = pts[Math.max(0, pts.length - this.n + i)] || pts[0];
      const q = pts[Math.max(0, pts.length - this.n + i + 1)] || p;
      if (!p) continue;
      let dx = q[0] - p[0]; let dy = q[1] - p[1];
      const l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l;
      const a = i / (this.n - 1);
      const w = 0.6 + a * 2.2;
      const y = p[2] + 5;
      this.pos.set([p[0] - dy * w, y, p[1] + dx * w, p[0] + dy * w, y, p[1] - dx * w], i * 6);
      const al = n < 2 ? 0 : a * a * 0.6;
      this.col.set([this.c.r, this.c.g, this.c.b, al, this.c.r, this.c.g, this.c.b, al], i * 8);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

export function resizeKartScene(S, w, h, landscape) {
  S.gl.renderer.setSize(w, h, false);
  S.cam.aspect = w / h;
  S.baseFov = landscape ? 58 : 74;
  S.landscape = landscape;
  S.cam.updateProjectionMatrix();
}

const tmpV = new THREE.Vector3();
export function renderKartScene(R, S, dt) {
  const t0 = performance.now();
  const { scene, cam } = S;
  S.t += dt;
  const P = R.player;
  // cámara detrás de nuestro coche
  const ca = Math.cos(R.cam.a); const sa = Math.sin(R.cam.a);
  const back = S.landscape ? 66 : 78;
  const up = (S.landscape ? 25 : 33) + P.zh * 0.35;
  let cx = P.x - ca * back; let cz = P.y - sa * back;
  let cy = up;
  if (R.shake > 0) { cx += (Math.random() - 0.5) * 3; cy += (Math.random() - 0.5) * 2; cz += (Math.random() - 0.5) * 3; }
  cam.position.set(cx, cy, cz);
  tmpV.set(P.x + ca * 44, 5 + P.zh * 0.7, P.y + sa * 44);
  cam.lookAt(tmpV);
  const fov = S.baseFov / R.fovK;
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  S.sky.position.set(cx, 0, cz);
  S.ring.position.x = cx; S.ring.position.z = cz;
  // el sol sigue al jugador para que las sombras se vean cerca
  S.sun.position.set(P.x + 140, 260, P.y + 90);
  S.sun.target.position.set(P.x + ca * 40, 0, P.y + sa * 40);
  // luces de salida
  if (S.lights) {
    const lit = R.state === 'count' ? Math.max(0, Math.min(3, Math.floor(3.4 - R.countT + 0.6))) : 3;
    S.lights.forEach((m, k) => m.color.set(R.state === 'count' ? (k < lit ? '#ff1744' : '#330000') : '#00e676'));
  }
  // tormenta: relámpagos
  if (R.track.id === 'tormenta') {
    if (Math.random() < 0.004) S.flashT = 0.25;
    S.flashT = Math.max(0, (S.flashT || 0) - dt);
    S.hemi.intensity = 0.5 + (S.flashT > 0 ? 2.5 * Math.random() : 0);
  }
  S.aTex.offset.y = (S.aTex.offset.y - dt * 1.6) % 1;
  if (S.pTex) S.pTex.offset.y = (S.pTex.offset.y - dt * 2) % 1;
  if (S.wTex) S.wTex.offset.y = (S.wTex.offset.y + dt * 0.6) % 1;

  // vehículos
  R.racers.forEach((r, i) => {
    const C = S.cars[i];
    const { root, body, wheels, flames } = C.v;
    let yaw = r.a + (r.drift ? r.drift * 0.45 : 0);
    if (r.spinT > 0) yaw += r.spinT * 22;
    if (r.dance > 0) yaw += Math.sin(r.dance * 18) * 0.6;
    root.rotation.y = Math.PI / 2 - yaw;
    const bob = S.hover ? 4 + Math.sin(S.t * 6 + r.x) * 0.8 : 0;
    const bump = !S.hover && r.zh < 1 && r.offroad && r.v > 30 ? Math.random() * 0.6 : 0;
    root.position.set(r.x, r.zh + bob + bump, r.y);
    // inclinación: hacia fuera en las curvas (karts) o hacia dentro (naves)
    const sp = Math.min(1, r.v / R.M.maxSpeed);
    const roll = (S.hover ? 0.32 : -0.07) * (r.steer || 0) * sp + (r.drift ? -r.drift * 0.06 : 0);
    body.rotation.z += (roll - body.rotation.z) * Math.min(1, dt * 8);
    // morro arriba al saltar; voltereta si hace una acrobacia
    const pitch = r.zh > 1 ? Math.max(-0.35, Math.min(0.35, -r.zv / 500)) : 0;
    if (r.trick > 0) C.flip = (1 - r.trick / 0.6) * Math.PI * 2 * (r.trickDir || 1);
    else C.flip = 0;
    body.rotation.x = pitch;
    body.rotation.y = 0;
    if (C.flip) body.rotation.z = C.flip;
    for (const w of wheels) {
      w.spin.rotation.x += (r.v * dt) / w.r;
      if (w.front) w.pivot.rotation.y = -(r.steer || 0) * 0.38;
    }
    const boost = r.boostT > 0;
    for (const f of flames) {
      f.visible = boost || S.hover;
      const k = boost ? 1 + Math.random() * 0.6 : 0.45 + Math.random() * 0.15;
      f.scale.z = 0.6 * VEH_SCALE * k * (S.hover ? 1.1 : 1);
      f.material.color.set(boost ? (Math.random() < 0.5 ? '#ffd600' : '#ff6d00') : '#18ffff');
    }
    // arcoíris: brilla
    C.sh.position.set(r.x, 0.3, r.y);
    C.sh.rotation.z = -yaw + Math.PI / 2;
    const s = Math.max(0.35, 1 - r.zh / 60);
    C.sh.scale.setScalar(s);
    C.shield.visible = r.shieldT > 0 && (r.shieldT > 1.5 || Math.floor(R.t * 10) % 2 === 0);
    if (C.shield.visible) { C.shield.position.set(r.x, r.zh + 8 + bob, r.y); C.shield.rotation.y = S.t; }
    if (C.trail) C.trail.update(r.trail, boost);
  });
  S.magnet.visible = P.magnetT > 0;
  if (S.magnet.visible) S.magnet.position.set(P.x, P.zh + 30, P.y);

  // monedas y regalos
  R.items.forEach((it, i) => {
    const m = S.coins[i];
    m.visible = !(it.taken > 0);
    if (!m.visible) return;
    m.position.set(it.x, 7 + Math.sin(R.t * 3 + i) * 1.2, it.y);
    m.rotation.y = R.t * 4 + i;
  });
  R.boxes.forEach((b, i) => {
    const g = S.gifts[i];
    g.visible = !(b.taken > 0);
    if (!g.visible) return;
    g.position.set(b.x, 9 + Math.sin(R.t * 4 + b.ph) * 2, b.y);
    g.rotation.set(0.3 * Math.sin(R.t + b.ph), R.t * 1.6 + b.ph, 0.2);
  });
  // charcos de miel
  while (S.honey.length < R.hazards.length) { const m = new THREE.Mesh(S.honeyGeo, S.honeyMat); m.receiveShadow = true; scene.add(m); S.honey.push(m); }
  S.honey.forEach((m, i) => {
    const h = R.hazards[i];
    m.visible = !!h;
    if (h) { m.position.set(h.x, 0.5, h.y); m.scale.setScalar(Math.min(1, 0.4 + h.t * 3)); }
  });

  // aros: laten y se encienden al pasar
  (R.rings || []).forEach((rg, i) => {
    const m = S.rings[i];
    rg.t = Math.max(0, rg.t - dt);
    const k = 1 + Math.sin(S.t * 5 + i) * 0.04 + rg.t * 0.6;
    m.scale.setScalar(k);
    m.material.color.set(rg.t > 0 ? '#ffffff' : '#ffd740');
  });
  // partículas
  S.puffs.begin(); S.sparks.begin(); S.stars.begin(); S.rainbow.begin();
  for (const f of R.fx) {
    const a = 1 - f.t / f.life;
    if (f.kind === 'puff') S.puffs.add(f.x, f.h + 2, f.y, f.col, a * 0.8, 1 + f.t * 2);
    else if (f.kind === 'star') S.stars.add(f.x, f.h + 4, f.y, f.col, a);
    else if (f.kind === 'rainbow') S.rainbow.add(f.x, f.h + 3, f.y, f.col, a);
    else S.sparks.add(f.x, f.h + 1.5, f.y, f.col, a);
  }
  S.puffs.end(); S.sparks.end(); S.stars.end(); S.rainbow.end();

  S.q.frame(dt);
  const t1 = performance.now();
  S.gl.renderer.render(scene, cam);
  const t2 = performance.now();
  const pf = (S.prof ||= {});
  pf.js = t1 - t0;
  pf.gl = t2 - t1;
  pf.calls = S.gl.renderer.info.render.calls;
}

export function disposeKartScene(S) {
  if (!S) return;
  for (const d of S.disp) d?.dispose?.();
  for (const inst of S.scenery || []) for (const m of inst.meshes) m.dispose();
  S.sun?.dispose();
  S.head?.dispose();
  S.scene?.clear();
  S.disp = [];
}

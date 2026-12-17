// Motos en 3D: la carretera de moto.js (tramos con curvas, cuestas y túneles) se construye en 3D
// alrededor de nuestra moto en cada momento. Motos de verdad que se inclinan, decorado, túneles con
// luces, arco de salida, cielo, montañas, sombras y partículas. Lee el estado de moto.js (G).
import {
  THREE, sharedGL, vehicleMesh, blobShadow, Particles, skyDome, mountainRing, sceneryKit, Instances,
  stripeTex, checkerTex, arrowTex, mat, starField, Quality, envMap,
} from './race-gl.js';

const U = 0.01; // unidades del juego -> unidades 3D
const B = 12; // tramos que se ven por detrás
const D = 160; // tramos que se ven por delante
const K = B + D + 1; // bordes de tramo en la ventana
export const BIKE_SCALE = 4.4;
const RING = { costa: 'hills', bosque: 'hills', ciudad: 'city', desierto: 'peaks', selva: 'hills', montana: 'peaks' };
// decorado de moto.js -> pieza 3D y anchura deseada (en unidades del juego)
const KIT = {
  palm: ['palm', 1300, 44], tree: ['pine', 1400, 30], bush: ['bush', 900, 26], cactus: ['cactus', 1000, 20], rock: ['rock', 1300, 30],
  building: ['building', 2600, 30], lamp: ['lamp', 1000, 12], neon: ['neon', 1600, 20], billboard: ['billboard', 1700, 31],
  sign: ['sign', 700, 18], crowd: ['crowd', 1500, 46], arrowL: ['arrowL', 1000, 18], arrowR: ['arrowR', 1000, 18],
};
const FACE_ROAD = new Set(['billboard', 'neon', 'sign', 'arrowL', 'arrowR']);

function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${((c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0')}`;
}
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

// Cinta que cambia cada fotograma (carretera, pianos, hierba)
class Strip {
  constructor(n, material) {
    this.n = n;
    this.pos = new Float32Array(n * 2 * 3);
    this.uv = new Float32Array(n * 2 * 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
    this.geo = g;
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
  }
  set(i, x0, y0, z0, x1, y1, z1, v) {
    this.pos.set([x0, y0, z0, x1, y1, z1], i * 6);
    this.uv.set([0, v, 1, v], i * 4);
  }
  done() {
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.uv.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

// Paredes y techo de los túneles: tres caras por tramo (si no hay túnel, se aplastan)
class Tunnel {
  constructor(n, wallMat, roofMat, floorMat) {
    this.n = n;
    const mk = (m) => {
      const pos = new Float32Array(n * 4 * 3);
      const uv = new Float32Array(n * 4 * 2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3));
      const idx = [];
      for (let i = 0; i < n; i++) { const k = i * 4; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return { pos, uv, g, mesh };
    };
    this.L = mk(wallMat);
    this.R = mk(wallMat);
    this.T = mk(roofMat);
    this.FL = mk(floorMat);
    this.FR = mk(floorMat);
    this.all = [this.L, this.R, this.T, this.FL, this.FR];
  }
  quad(q, i, a, b, c, d, v0, v1) {
    q.pos.set([...a, ...b, ...c, ...d], i * 12);
    q.uv.set([0, v0, 1, v0, 0, v1, 1, v1], i * 8);
  }
  flat(i) {
    for (const q of this.all) q.pos.fill(0, i * 12, i * 12 + 12);
  }
  done() {
    for (const q of this.all) {
      q.g.attributes.position.needsUpdate = true;
      q.g.attributes.uv.needsUpdate = true;
      q.g.computeVertexNormals();
    }
  }
}

export function createMotoScene(G) {
  const gl = sharedGL();
  if (!gl) return null;
  const track = G.track;
  const night = !!track.night;
  const S = { gl, disp: [], night, t: 0, yaw: 0, lastZ: null, parts: [], dim: 0, wheelie: 0 };
  const own = (x) => { S.disp.push(x); return x; };
  const scene = new THREE.Scene();
  S.scene = scene;
  scene.fog = new THREE.Fog(track.fog, 120, 330);
  S.fogCol = new THREE.Color(track.fog);
  S.tunCol = new THREE.Color(shadeHex(track.wall || '#555555', 0.25));
  const cam = new THREE.PerspectiveCamera(64, 1, 0.3, 3000);
  S.cam = cam;

  // cielo, sol, estrellas y montañas
  const sky = skyDome(track.sky[0], track.sky[1], 1500);
  own(sky.geometry); own(sky.material);
  scene.add(sky);
  S.sky = sky;
  const sunDir = new THREE.Vector3(0.35, night ? 0.6 : 0.32, -1).normalize();
  S.sunDir = sunDir;
  if (night) { const st = starField(800); st.scale.setScalar(0.6); own(st.geometry); own(st.material); sky.add(st); }
  {
    const glow = tex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }, false);
    own(glow);
    const sunM = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glow, color: track.sun, fog: false, depthWrite: false, transparent: true })));
    sunM.scale.setScalar(night ? 110 : 260);
    sunM.position.copy(sunDir).multiplyScalar(1300);
    sky.add(sunM);
  }
  const ring = mountainRing(track.far, track.near, 1200, 260, RING[track.id] || 'hills');
  own(ring.geometry); own(ring.material); own(ring.material.map);
  scene.add(ring);
  S.ring = ring;

  // luces
  const env = envMap(gl.renderer, track.sky[0], track.sky[1], track.grass[0]);
  own(env);
  scene.environment = env.texture;
  scene.environmentIntensity = night ? 0.9 : 0.8;
  S.envI = scene.environmentIntensity;
  const hemi = new THREE.HemisphereLight(night ? '#9fa8da' : track.sky[1], track.grass[0], night ? 1.6 : 0.7);
  scene.add(hemi);
  S.hemi = hemi;
  S.hemiI = hemi.intensity;
  const sun = new THREE.DirectionalLight(night ? '#b3b9ff' : '#fff3e0', night ? 1.3 : 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 300;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  scene.add(sun.target);
  S.sun = sun;
  S.sunI = sun.intensity;
  // faro de nuestra moto (de noche y en los túneles)
  const head = new THREE.SpotLight('#fff8e1', 0, 140, 0.42, 0.55, 0);
  scene.add(head);
  scene.add(head.target);
  S.head = head;

  // texturas de la carretera
  const road = own(tex(256, 256, (g, w, h) => {
    let sd = 9;
    const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    g.fillStyle = track.road[1]; g.fillRect(0, 0, w, h / 2);
    g.fillStyle = track.road[0]; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 7000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    g.fillStyle = 'rgba(0,0,0,0.07)';
    for (const x of [0.17, 0.5, 0.83]) g.fillRect(w * x - 5, 0, 10, h);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(w * 0.03 - 2.5, 0, 5, h); g.fillRect(w * 0.97 - 2.5, 0, 5, h);
    g.fillStyle = track.lane;
    for (const x of [1 / 3, 2 / 3]) g.fillRect(w * x - 2.5, h / 2, 5, h / 2);
  }));
  const roadMat = own(new THREE.MeshStandardMaterial({ map: road, roughness: 0.85 }));
  const rumble = own(stripeTex(track.rumble[1], track.rumble[0]));
  const rumbleMat = own(new THREE.MeshStandardMaterial({ map: rumble, roughness: 0.6 }));
  const grass = own(tex(64, 64, (g, w, h) => {
    let sd = 5;
    const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    g.fillStyle = track.grass[1]; g.fillRect(0, 0, w, h / 2);
    g.fillStyle = track.grass[0]; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 1, 1); }
  }));
  grass.repeat.set(6, 1);
  const grassMat = own(new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  S.road = new Strip(K, roadMat);
  S.rumL = new Strip(K, rumbleMat);
  S.rumR = new Strip(K, rumbleMat);
  S.grL = new Strip(K, grassMat);
  S.grR = new Strip(K, grassMat);
  S.farL = new Strip(K, grassMat);
  S.farR = new Strip(K, grassMat);
  for (const st of [S.road, S.rumL, S.rumR, S.grL, S.grR, S.farL, S.farR]) { own(st.geo); scene.add(st.mesh); }
  // túneles
  const wall = track.wall || '#555555';
  const wTex = own(tex(64, 64, (g, w, h) => {
    g.fillStyle = shadeHex(wall, 0.62); g.fillRect(0, 0, w, h / 2);
    g.fillStyle = shadeHex(wall, 0.72); g.fillRect(0, h / 2, w, h / 2);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h / 2, w, 3);
    g.fillStyle = '#ffd600'; g.fillRect(0, h * 0.05, w, 3);
  }));
  const roofTex = own(tex(64, 64, (g, w, h) => {
    g.fillStyle = shadeHex(wall, 0.4); g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff59d'; g.fillRect(w * 0.38, h * 0.75, w * 0.24, h * 0.25);
  }));
  const tw = own(new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.8, side: THREE.DoubleSide }));
  const tr = own(new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: own(tex(64, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff59d'; g.fillRect(w * 0.38, h * 0.75, w * 0.24, h * 0.25); })), emissiveIntensity: 1.2 }));
  const tf = own(new THREE.MeshStandardMaterial({ color: shadeHex(wall, 0.45), roughness: 0.9 }));
  S.tun = new Tunnel(K - 1, tw, tr, tf);
  for (const q of S.tun.all) { own(q.g); scene.add(q.mesh); }
  // boca del túnel
  {
    const sh = new THREE.Shape();
    sh.moveTo(-80, -30); sh.lineTo(80, -30); sh.lineTo(80, 64); sh.lineTo(-80, 64); sh.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-29, 0); hole.lineTo(-29, 36); hole.lineTo(29, 36); hole.lineTo(29, 0); hole.closePath();
    sh.holes.push(hole);
    const pg = own(new THREE.ShapeGeometry(sh));
    const portal = new THREE.Group();
    const stone = own(tex(256, 256, (g, w, h) => {
      let sd = 21;
      const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      g.fillStyle = shadeHex(wall, 0.45); g.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
        g.fillStyle = shadeHex(wall, 0.85 + r() * 0.35);
        g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26);
      }
    }));
    stone.repeat.set(1 / 40, 1 / 40);
    const face = new THREE.Mesh(pg, own(new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95, side: THREE.DoubleSide })));
    face.castShadow = true;
    portal.add(face);
    const stripes = own(tex(256, 16, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#212121' : '#ffd600'; g.fillRect((i * w) / 16, 0, w / 16 + 1, h); } }, false));
    const bar = new THREE.Mesh(own(new THREE.BoxGeometry(66, 4, 2)), own(new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 })));
    bar.position.set(0, 38, 0.6);
    portal.add(bar);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(own(new THREE.BoxGeometry(3, 36, 2)), mat(shadeHex(wall, 0.55)));
      post.position.set(sx * 31, 18, 0.6);
      portal.add(post);
    }
    if (night) {
      const neon = new THREE.Mesh(own(new THREE.BoxGeometry(30, 7, 1)), mat('#ff4081', { glow: true }));
      neon.position.set(0, 48, 0.8);
      portal.add(neon);
    }
    portal.visible = false;
    scene.add(portal);
    S.portal = portal;
  }
  // arco de salida y cuadros de la meta
  {
    const arch = new THREE.Group();
    const postM = mat('#eceff1', { metal: 0.4, rough: 0.35 });
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(own(new THREE.CylinderGeometry(0.9, 1.1, 28, 12)), postM);
      p.position.set(sx * 23.6, 14, 0);
      p.castShadow = true;
      arch.add(p);
    }
    const ck = own(checkerTex(14));
    const ban = new THREE.Mesh(own(new THREE.BoxGeometry(50, 4.5, 0.8)), own(new THREE.MeshStandardMaterial({ map: ck, roughness: 0.6 })));
    ban.position.y = 26;
    ban.castShadow = true;
    arch.add(ban);
    S.lights = [];
    for (let k = 0; k < 3; k++) {
      const bm = own(new THREE.MeshBasicMaterial({ color: '#330000', toneMapped: false }));
      const b = new THREE.Mesh(own(new THREE.SphereGeometry(1.3, 14, 10)), bm);
      b.position.set(-6 + k * 6, 21.5, 0.6);
      arch.add(b);
      S.lights.push(bm);
    }
    arch.visible = false;
    scene.add(arch);
    S.arch = arch;
    const startM = new THREE.Mesh(own(new THREE.PlaneGeometry(40, 4)), own(new THREE.MeshStandardMaterial({ map: own(checkerTex(10)), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })));
    startM.receiveShadow = true;
    startM.visible = false;
    scene.add(startM);
    S.startM = startM;
  }
  // flechas de turbo
  const aTex = own(arrowTex());
  S.aTex = aTex;
  const padMat = own(new THREE.MeshBasicMaterial({ map: aTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  S.pads = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(own(new THREE.PlaneGeometry(8.8, 5)), padMat); m.visible = false; scene.add(m); return m; });

  // decorado (por tipo)
  S.kits = {};
  const kinds = new Set();
  for (const s of G.segs) for (const sp of s.sprites) kinds.add(sp.kind);
  const kitOpts = { green: track.id === 'selva' ? '#2e7d32' : '#388e3c', rock: track.id === 'desierto' ? '#bf6a3a' : '#8d8d8d', color: night ? '#4a3f8a' : track.near, glow: '#ff4081' };
  for (const k of kinds) {
    const [kit, w, nom] = KIT[k] || ['bush', 900, 24];
    const s = ((w * U) / nom) * 1.25;
    const inst = new Instances(sceneryKit(kit, { ...kitOpts, s: 1 }), 60);
    inst.scale = s;
    inst.addTo(scene);
    S.kits[k] = inst;
  }
  // monedas
  S.coinMesh = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 20).rotateX(Math.PI / 2)), mat('#ffc107', { metal: 0.9, rough: 0.25 }), 60);
  S.coinMesh.frustumCulled = false;
  S.coinMesh.castShadow = true;
  scene.add(S.coinMesh);

  // motos
  const mk = (model) => {
    const v = vehicleMesh(model, BIKE_SCALE);
    S.disp.push(...v.disp);
    // el cuerpo cuelga de la rueda de atrás para poder hacer caballitos
    const tilt = new THREE.Group();
    const rear = -0.52 * BIKE_SCALE;
    tilt.position.z = rear;
    v.root.remove(v.body);
    v.body.position.z = -rear;
    tilt.add(v.body);
    v.root.add(tilt);
    v.tilt = tilt;
    v.root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    scene.add(v.root);
    const sh = blobShadow(3.2);
    sh.scale.set(1, 1.6, 1);
    own(sh.geometry); own(sh.material);
    scene.add(sh);
    v.sh = sh;
    return v;
  };
  S.me = mk(G.model);
  S.riv = G.rivals.map((r) => mk(r.model));

  // partículas
  S.sparks = new Particles(300, 0.7, true);
  S.puffs = new Particles(200, 2.2, false);
  S.wind = new Particles(120, 0.35, true);
  for (const p of [S.sparks, S.puffs, S.wind]) { S.disp.push(p.geo, p.points.material); scene.add(p.points); }

  // ventana de carretera
  S.px = new Float32Array(K); S.py = new Float32Array(K); S.pz = new Float32Array(K); S.ps = new Float32Array(K);
  S.q = new Quality(gl.renderer, sun);
  return S;
}

export function resizeMotoScene(S, w, h, landscape) {
  S.gl.renderer.setSize(w, h, false);
  S.cam.aspect = w / h;
  S.landscape = landscape;
  S.baseFov = landscape ? 62 : 72;
  S.cam.updateProjectionMatrix();
}

// ---------------------------------------------------------------- un fotograma
const tmp = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const q4 = new THREE.Quaternion();
const e3 = new THREE.Euler();
const v3 = new THREE.Vector3();
const s3 = new THREE.Vector3();

export function renderMotoScene(G, S, dt, C) {
  const { SEG, ROAD_W, PLAYER_Z, MAX_SPEED, TUNNEL_H } = C;
  const { segs } = G;
  const N = segs.length;
  const L = G.length;
  const P = G.player;
  const t0 = performance.now();
  S.t += dt;
  const Wr = ROAD_W * U;
  const Ls = SEG * U;
  const zp = (P.pos + PLAYER_Z) % L;
  const ip = Math.floor(zp / SEG);
  const fp = zp / SEG - ip;
  const segOf = (k) => segs[(((ip - B + k) % N) + N) % N];
  const ps = segs[ip % N];
  const yP = ps.p1.y + (ps.p2.y - ps.p1.y) * fp;
  // giro acumulado (para mover el cielo y el sol como en las curvas)
  if (S.lastZ !== null) {
    let dz = zp - S.lastZ;
    if (dz < -L / 2) dz += L;
    if (dz > -SEG * 4 && dz < SEG * 20) S.yaw += (ps.curve / SEG) * (dz / SEG);
  }
  S.lastZ = zp;

  // --- recorrido de la carretera alrededor de la moto
  const { px, py, pz, ps: psi } = S;
  {
    const c = ps.curve / SEG;
    psi[B + 1] = c * (1 - fp);
    let m = psi[B + 1] / 2;
    px[B + 1] = Math.sin(m) * (1 - fp) * Ls; pz[B + 1] = -Math.cos(m) * (1 - fp) * Ls;
    psi[B] = -c * fp;
    m = psi[B] / 2;
    px[B] = -Math.sin(m) * fp * Ls; pz[B] = Math.cos(m) * fp * Ls;
    for (let k = B + 1; k < K - 1; k++) {
      const cc = segOf(k).curve / SEG;
      psi[k + 1] = psi[k] + cc;
      const mm = (psi[k] + psi[k + 1]) / 2;
      px[k + 1] = px[k] + Math.sin(mm) * Ls; pz[k + 1] = pz[k] - Math.cos(mm) * Ls;
    }
    for (let k = B - 1; k >= 0; k--) {
      const cc = segOf(k).curve / SEG;
      psi[k] = psi[k + 1] - cc;
      const mm = (psi[k] + psi[k + 1]) / 2;
      px[k] = px[k + 1] - Math.sin(mm) * Ls; pz[k] = pz[k + 1] + Math.cos(mm) * Ls;
    }
    for (let k = 0; k < K; k++) py[k] = (segOf(k).p1.y - yP) * U;
  }
  // punto de la carretera: z del juego, lado (en anchos de carretera), altura
  const at = (z, lat, h, out) => {
    let dz = z - zp;
    if (dz < -L / 2) dz += L;
    if (dz > L / 2) dz -= L;
    const u = B + fp + dz / SEG;
    const k = Math.floor(u);
    if (k < 0 || k >= K - 1) return null;
    const f = u - k;
    const a = psi[k] + (psi[k + 1] - psi[k]) * f;
    out.x = px[k] + (px[k + 1] - px[k]) * f + Math.cos(a) * lat * Wr;
    out.y = py[k] + (py[k + 1] - py[k]) * f + h;
    out.z = pz[k] + (pz[k + 1] - pz[k]) * f + Math.sin(a) * lat * Wr;
    out.a = a;
    return out;
  };

  // --- carretera, pianos, hierba y túneles
  const anchor = Math.floor((ip - B) / 6) * 6;
  const anchor4 = Math.floor((ip - B) / 4) * 4;
  const r1 = Wr * (1 + 1 / 6);
  for (let k = 0; k < K; k++) {
    const x = px[k]; const y = py[k]; const z = pz[k];
    const cx = Math.cos(psi[k]); const cz = Math.sin(psi[k]);
    const v = (ip - B + k - anchor) / 6;
    const sg = segOf(Math.min(k, K - 2));
    // en curvas cerradas, el lado de dentro no puede pasar del centro de la curva
    const curv = Math.abs(sg.curve) / SEG / Ls;
    const rad = curv > 1e-4 ? 0.85 / curv : 1e9;
    const inL = sg.curve < 0 ? rad : 1e9; const inR = sg.curve > 0 ? rad : 1e9;
    const P0 = (o, dy) => [x + cx * o, y + dy, z + cz * o];
    S.road.set(k, ...P0(-Wr, 0), ...P0(Wr, 0), v);
    S.rumL.set(k, ...P0(-r1, 0.12), ...P0(-Wr, 0.12), v);
    S.rumR.set(k, ...P0(Wr, 0.12), ...P0(r1, 0.12), v);
    const gL = Math.min(70, inL); const gR = Math.min(70, inR);
    S.grL.set(k, ...P0(-Math.max(r1, gL), -0.05), ...P0(-r1, -0.05), v);
    S.grR.set(k, ...P0(r1, -0.05), ...P0(Math.max(r1, gR), -0.05), v);
    const fL = Math.min(240, inL); const fR = Math.min(240, inR);
    S.farL.set(k, ...P0(-Math.max(gL, fL), -18), ...P0(-Math.max(r1, gL), -0.05), v);
    S.farR.set(k, ...P0(Math.max(r1, gR), -0.05), ...P0(Math.max(gR, fR), -18), v);
  }
  for (const st of [S.road, S.rumL, S.rumR, S.grL, S.grR, S.farL, S.farR]) st.done();
  let anyTunnel = false;
  const tw = Wr * 1.45; const th = TUNNEL_H * U;
  for (let k = 0; k < K - 1; k++) {
    const sg = segOf(k);
    if (!sg.tunnel) { S.tun.flat(k); continue; }
    anyTunnel = true;
    const a = k; const b = k + 1;
    const pa = (o, h) => [px[a] + Math.cos(psi[a]) * o, py[a] + h, pz[a] + Math.sin(psi[a]) * o];
    const pb = (o, h) => [px[b] + Math.cos(psi[b]) * o, py[b] + h, pz[b] + Math.sin(psi[b]) * o];
    const v0 = (ip - B + k - anchor) / 6; const v1 = v0 + 1 / 6;
    S.tun.quad(S.tun.L, k, pa(-tw, 0), pa(-tw, th), pb(-tw, 0), pb(-tw, th), v0, v1);
    S.tun.quad(S.tun.R, k, pa(tw, th), pa(tw, 0), pb(tw, th), pb(tw, 0), v0, v1);
    const w0 = (ip - B + k - anchor4) / 4; const w1 = w0 + 1 / 4;
    S.tun.quad(S.tun.T, k, pa(-tw, th), pa(tw, th), pb(-tw, th), pb(tw, th), w0, w1);
    S.tun.quad(S.tun.FL, k, pa(-tw, 0.04), pa(-r1, 0.04), pb(-tw, 0.04), pb(-r1, 0.04), v0, v1);
    S.tun.quad(S.tun.FR, k, pa(r1, 0.04), pa(tw, 0.04), pb(r1, 0.04), pb(tw, 0.04), v0, v1);
  }
  if (anyTunnel || S.hadTunnel) S.tun.done();
  S.hadTunnel = anyTunnel;

  // --- boca del túnel, arco, meta y flechas de turbo
  S.portal.visible = false;
  S.arch.visible = false;
  S.startM.visible = false;
  let pad = 0;
  for (const m of S.pads) m.visible = false;
  const obj = {};
  for (let k = 0; k < K - 1; k++) {
    const sg = segOf(k);
    if (sg.portal) {
      S.portal.visible = true;
      S.portal.position.set(px[k], py[k], pz[k]);
      S.portal.rotation.set(0, -psi[k], 0);
    }
    if (sg.arch) {
      S.arch.visible = true;
      S.arch.position.set(px[k], py[k], pz[k]);
      S.arch.rotation.set(0, -psi[k], 0);
    }
    if (sg.start && !segOf(k - 1 < 0 ? 0 : k - 1).start && k + 2 < K) {
      S.startM.visible = true;
      S.startM.position.set(px[k + 1], py[k + 1] + 0.05, pz[k + 1]);
      S.startM.rotation.set(0, -psi[k + 1], 0);
      S.startM.rotateX(-Math.PI / 2);
    }
    if (sg.pad != null && pad < S.pads.length) {
      const m = S.pads[pad++];
      const zz = (sg.index + 0.5) * SEG;
      if (at(zz, sg.pad, 0.08, obj)) {
        m.visible = true;
        m.position.set(obj.x, obj.y, obj.z);
        m.rotation.set(0, -obj.a, 0);
        m.rotateX(-Math.PI / 2);
      }
    }
  }
  S.aTex.offset.y = (S.aTex.offset.y - dt * 2) % 1;
  if (S.lights) {
    const lit = G.state === 'count' ? Math.max(0, Math.min(3, Math.floor(3.4 - G.countT + 0.6))) : 3;
    S.lights.forEach((m, k) => m.color.set(G.state === 'count' ? (k < lit ? '#ff1744' : '#330000') : '#00e676'));
  }

  // --- decorado y monedas
  for (const inst of Object.values(S.kits)) inst.begin();
  let nc = 0;
  for (let k = 0; k < K - 1; k++) {
    const sg = segOf(k);
    if (sg.sprites.length) {
      for (const sp of sg.sprites) {
        const inst = S.kits[sp.kind];
        if (!inst) continue;
        const side = sp.offset < 0 ? -1 : 1;
        const lat = sp.offset * Wr;
        const x = px[k] + Math.cos(psi[k]) * lat; const z = pz[k] + Math.sin(psi[k]) * lat;
        let rot = -psi[k];
        if (sp.kind === 'lamp') rot += side > 0 ? Math.PI : 0;
        else if (sp.kind === 'crowd') rot += side < 0 ? -Math.PI / 2 : Math.PI / 2;
        else if (!FACE_ROAD.has(sp.kind)) rot += (sg.index * 2.3) % 6.28;
        const sc = inst.scale * (FACE_ROAD.has(sp.kind) || sp.kind === 'crowd' || sp.kind === 'lamp' ? 1 : 0.85 + ((sg.index * 7) % 5) * 0.08);
        inst.add(m4.compose(v3.set(x, py[k] - 0.1, z), q4.setFromEuler(e3.set(0, rot, 0)), s3.set(sc, sc, sc)));
      }
    }
    for (const c of sg.coins) {
      if (c.taken || nc >= 60) continue;
      if (!at((sg.index + 0.5) * SEG, c.offset, 2.2 + Math.sin(S.t * 3 + sg.index) * 0.3, obj)) continue;
      S.coinMesh.setMatrixAt(nc++, m4.compose(v3.set(obj.x, obj.y, obj.z), q4.setFromEuler(e3.set(0, S.t * 4 + sg.index, 0)), s3.set(1, 1, 1)));
    }
  }
  for (const inst of Object.values(S.kits)) inst.end();
  S.coinMesh.count = nc;
  S.coinMesh.instanceMatrix.needsUpdate = true;

  // --- motos
  const place = (v, z, lat, h, lean, speed, yawExtra, pitch) => {
    if (!at(z, lat, h, obj)) { v.root.visible = false; v.sh.visible = false; return false; }
    v.root.visible = true;
    v.root.position.set(obj.x, obj.y, obj.z);
    v.root.rotation.set(0, Math.PI - obj.a + yawExtra, 0);
    v.body.rotation.z = lean;
    v.tilt.rotation.x = pitch;
    for (const w of v.wheels) w.spin.rotation.x += ((speed * U) * dt) / w.r;
    v.sh.visible = true;
    v.sh.position.set(obj.x, obj.y - h + 0.06, obj.z);
    v.sh.rotation.z = -obj.a;
    const k = Math.max(0.3, 1 - h / 10);
    v.sh.scale.set(k, 1.6 * k, 1);
    return true;
  };
  G.rivals.forEach((r, i) => {
    const v = S.riv[i];
    place(v, r.z, r.offset, 0, r.lean, r.speed, 0, 0);
    for (const f of v.flames) f.visible = false;
  });
  // nuestra moto: caída, caballito y salto
  let yawX = 0; let lean = P.lean; let pitch = 0;
  if (P.crashT > 0) {
    const t = 1.3 - P.crashT;
    lean = P.crashDir * Math.min(1.35, t * 4);
    yawX = -P.crashDir * Math.min(Math.PI * 1.2, t * 5);
  }
  if (P.boostT > 0 && P.boostStart) S.wheelie = 0.7;
  P.boostStart = false;
  S.wheelie = Math.max(0, S.wheelie - dt);
  pitch = -Math.sin(Math.min(1, S.wheelie / 0.7) * Math.PI) * 0.45;
  if ((P.airH || 0) > 0) pitch = Math.max(-0.25, Math.min(0.25, -(P.airV || 0) * 0.00004));
  const air = (P.airH || 0) * U;
  place(S.me, zp, P.x, air, lean, P.speed, yawX, pitch);
  for (const f of S.me.flames) {
    f.visible = (P.boostT > 0 || P.draft) && P.crashT <= 0;
    const k = P.boostT > 0 ? 1 + Math.random() * 0.7 : 0.5 + Math.random() * 0.2;
    f.scale.z = 0.6 * BIKE_SCALE * k;
    f.material.color.set(P.boostT > 0 ? (Math.random() < 0.5 ? '#ffd600' : '#ff6d00') : '#b3e5fc');
  }

  // --- partículas (guardadas en coordenadas de la carretera)
  const sp = P.speed / MAX_SPEED;
  const emit = (n, o) => { for (let i = 0; i < n; i++) if (S.parts.length < 400) S.parts.push({ t: 0, ...o(i) }); };
  const mySeg = segs[ip % N];
  if (P.crashT > 0 && Math.random() < 0.8) emit(3, () => ({ z: zp, lat: P.x, h: 0.3, vz: P.speed * 0.6, vl: (Math.random() - 0.5) * 1.2, vh: 3 + Math.random() * 5, life: 0.6, col: Math.random() < 0.5 ? '#ffd600' : '#ff6d00', kind: 's' }));
  if (mySeg.tunnel && Math.abs(P.x) >= 1.14 && P.crashT <= 0) emit(3, () => ({ z: zp + 150, lat: Math.sign(P.x) * 1.3, h: 1 + Math.random(), vz: P.speed * 0.4, vl: -Math.sign(P.x) * 0.8, vh: 2 + Math.random() * 3, life: 0.4, col: '#ffea00', kind: 's' }));
  if (Math.abs(P.x) > 1 && P.speed > 1000 && !mySeg.tunnel && !air) emit(1, () => ({ z: zp - 100, lat: P.x + (Math.random() - 0.5) * 0.06, h: 0.3, vz: P.speed * 0.5, vl: (Math.random() - 0.5) * 0.4, vh: 2 + Math.random() * 2, life: 0.7, col: shadeHex(G.track.grass[1], 0.85), kind: 'p' }));
  if (P.boostT > 0 && P.crashT <= 0) emit(2, () => ({ z: zp - 160, lat: P.x + 0.02 * (Math.random() - 0.5), h: 1.3 + air, vz: P.speed * 0.3, vl: 0, vh: 0.5, life: 0.25, col: Math.random() < 0.5 ? '#ffd600' : '#ff6d00', kind: 's' }));
  if ((P.draft || P.boostT > 0 || sp > 0.95) && Math.random() < 0.9) emit(2, () => ({ z: zp + 800 + Math.random() * 1500, lat: P.x + (Math.random() - 0.5) * 0.9, h: 0.5 + Math.random() * 4, vz: 0, vl: 0, vh: 0, life: 0.35, col: P.boostT > 0 ? '#ffe082' : '#ffffff', kind: 'w' }));
  if (G.missT > 0 && G.missFx) { G.missFx = false; emit(14, () => ({ z: zp + 300, lat: P.x, h: 2.5, vz: P.speed * 0.9, vl: (Math.random() - 0.5) * 2, vh: (Math.random() - 0.3) * 8, life: 0.6, col: ['#ffd600', '#ffffff', '#40c4ff'][(Math.random() * 3) | 0], kind: 's' })); }
  S.sparks.begin(); S.puffs.begin(); S.wind.begin();
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const p = S.parts[i];
    p.t += dt;
    if (p.t >= p.life) { S.parts.splice(i, 1); continue; }
    p.z += p.vz * dt; p.lat += p.vl * dt; p.h = Math.max(0, p.h + p.vh * dt); p.vh -= (p.kind === 'p' ? 3 : 14) * dt;
    if (!at(p.z, p.lat, p.h, obj)) continue;
    const a = 1 - p.t / p.life;
    if (p.kind === 'p') S.puffs.add(obj.x, obj.y, obj.z, p.col, a * 0.7, 1 + p.t * 2);
    else if (p.kind === 'w') S.wind.add(obj.x, obj.y, obj.z, p.col, a * 0.8, 1);
    else S.sparks.add(obj.x, obj.y, obj.z, p.col, a);
  }
  S.sparks.end(); S.puffs.end(); S.wind.end();

  // --- cámara detrás de la moto
  const back = S.landscape ? 1150 : 1700;
  const camAt = at(zp - back, P.x * 0.8, 0, {}) || { x: 0, y: 0, z: 11, a: 0 };
  const look = at(zp + 1500, P.x * 0.65, 0, {}) || { x: 0, y: 0, z: -15, a: 0 };
  const hgt = (S.landscape ? 4.4 : 7.2) + air * 0.6;
  let cx = camAt.x; let cy = Math.max(camAt.y, air * 0.5) + hgt; let cz = camAt.z;
  if (G.shake > 0) { cx += (Math.random() - 0.5) * 0.8; cy += (Math.random() - 0.5) * 0.5; }
  S.cam.position.set(cx, cy, cz);
  S.cam.up.set(0, 1, 0);
  S.cam.lookAt(tmp.set(look.x, look.y + 1.2 + air * 0.5, look.z));
  S.cam.rotateZ(-(P.crashT > 0 ? 0 : P.lean) * 0.12);
  const fov = S.baseFov + (P.boostT > 0 ? 10 : P.draft ? 4 : 0) + sp * 4;
  S.cam.fov += (fov - S.cam.fov) * Math.min(1, dt * 4);
  S.cam.updateProjectionMatrix();
  S.sky.position.set(cx, cy, cz);
  S.sky.rotation.y = S.yaw;
  S.ring.position.set(cx, cy - 40, cz);
  S.ring.rotation.y = S.yaw;

  // --- luces: el sol gira con el camino; en los túneles todo se oscurece
  const inT = mySeg.tunnel || segs[(ip + 2) % N].tunnel;
  S.dim += ((inT ? 1 : 0) - S.dim) * Math.min(1, dt * 5);
  const sd = S.sunDir.clone().applyAxisAngle(tmp.set(0, 1, 0), S.yaw);
  const me = S.me.root.position;
  S.sun.position.set(me.x + sd.x * 120, me.y + Math.max(40, sd.y * 160), me.z + sd.z * 120);
  S.sun.target.position.set(me.x, me.y, me.z - 10);
  S.sun.intensity = S.sunI * (1 - S.dim * 0.92);
  S.hemi.intensity = S.hemiI * (1 - S.dim * 0.55);
  S.gl && (S.scene.environmentIntensity = S.envI * (1 - S.dim * 0.5));
  S.scene.fog.color.copy(S.fogCol).lerp(S.tunCol, S.dim);
  S.head.intensity = (S.night ? 4 : 0) + S.dim * 4;
  S.head.position.set(me.x, me.y + 2.2, me.z);
  const ahead = at(zp + 2400, P.x, 0, {});
  if (ahead) S.head.target.position.set(ahead.x, ahead.y, ahead.z);

  S.q.frame(dt);
  const t1 = performance.now();
  S.gl.renderer.render(S.scene, S.cam);
  const t2 = performance.now();
  const pf = (S.prof ||= {});
  pf.js = t1 - t0;
  pf.gl = t2 - t1;
  pf.calls = S.gl.renderer.info.render.calls;
}

export function disposeMotoScene(S) {
  if (!S) return;
  for (const d of S.disp) d?.dispose?.();
  for (const inst of Object.values(S.kits || {})) for (const m of inst.meshes) m.dispose();
  S.coinMesh?.dispose();
  S.sun?.dispose();
  S.head?.dispose();
  S.scene?.clear();
  S.disp = [];
}

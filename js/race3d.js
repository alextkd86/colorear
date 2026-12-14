// Carreras: pequeño dibujante 3D para los vehículos (karts, naves y motos).
// Cada vehículo es un modelo hecho con cajas, prismas y bolas. Se dibuja una vez en muchas vistas
// (16 giros, o varias inclinaciones en la moto) y luego el juego usa esas imágenes.
// Todos los diseños son originales.

function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
const mix = (hex, to, k) => {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
};

// ---------------------------------------------------------------- geometría
function boxFaces(p) {
  const { x, y, z, w, l, h } = p;
  const X = [x - w / 2, x + w / 2];
  const Y = [y - l / 2, y + l / 2];
  const Z = [z - h / 2, z + h / 2];
  const v = (i, j, k) => [X[i], Y[j], Z[k]];
  return [
    { pts: [v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)], n: [0, 0, 1] },
    { pts: [v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), v(1, 0, 0)], n: [0, 0, -1] },
    { pts: [v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)], n: [0, -1, 0] },
    { pts: [v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0)], n: [0, 1, 0] },
    { pts: [v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)], n: [-1, 0, 0] },
    { pts: [v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1)], n: [1, 0, 0] },
  ];
}

// Prisma: polígono convexo (en el plano perpendicular a `axis`) estirado de `from` a `to`.
function prismFaces(p) {
  const { axis = 'z', pts, from, to } = p;
  const mk = (u, v, t) => (axis === 'z' ? [u, v, t] : axis === 'x' ? [t, u, v] : [u, t, v]);
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i]; const b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1;
  const faces = [
    { pts: pts.map(([u, v]) => mk(u, v, to)), n: mk(0, 0, 1) },
    { pts: pts.map(([u, v]) => mk(u, v, from)), n: mk(0, 0, -1) },
  ];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const nu = (b[1] - a[1]) * sgn;
    const nv = -(b[0] - a[0]) * sgn;
    const len = Math.hypot(nu, nv) || 1;
    faces.push({ pts: [mk(a[0], a[1], from), mk(b[0], b[1], from), mk(b[0], b[1], to), mk(a[0], a[1], to)], n: mk(nu / len, nv / len, 0) });
  }
  return faces;
}

const ring = (cu, cv, r, k = 8, sx = 1, sy = 1) => Array.from({ length: k }, (_, i) => {
  const a = (i / k) * Math.PI * 2 + Math.PI / k;
  return [cu + Math.cos(a) * r * sx, cv + Math.sin(a) * r * sy];
});

// ---------------------------------------------------------------- dibujo de una vista
// view: { yaw, roll, pitch } en radianes. yaw = 0: lo vemos por detrás.
function renderView(model, size, view) {
  const [W, H] = size;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const s = model.scale;
  const cx = W / 2;
  const cy = H * model.anchorY;
  const cyw = Math.cos(view.yaw); const syw = Math.sin(view.yaw);
  const cr = Math.cos(view.roll || 0); const sr = Math.sin(view.roll || 0);
  const cp = Math.cos(view.pitch); const sp = Math.sin(view.pitch);
  const pz = view.pivot || 0;
  const tf = ([x, y, z]) => {
    // inclinación (alrededor del eje de avance, a la altura pz)
    const x1 = x * cr + (z - pz) * sr;
    const z1 = -x * sr + (z - pz) * cr + pz;
    // giro
    const x2 = x1 * cyw - y * syw;
    const y2 = x1 * syw + y * cyw;
    // cámara
    return [x2, y2 * cp - z1 * sp, z1 * cp + y2 * sp]; // [pantalla x, profundidad, pantalla arriba]
  };
  const rotN = ([x, y, z]) => {
    const x1 = x * cr + z * sr;
    const z1 = -x * sr + z * cr;
    const x2 = x1 * cyw - y * syw;
    const y2 = x1 * syw + y * cyw;
    return [x2, y2 * cp - z1 * sp, z1 * cp + y2 * sp];
  };
  const L = [-0.45, -0.55, 0.7];
  const LL = Math.hypot(...L);
  const items = [];
  for (const p of model.parts) {
    if (p.type === 'ball') {
      const q = tf([p.x, p.y, p.z]);
      items.push({ ball: true, d: q[1] - (p.r || 0) * 0.3 + (p.bias || 0), x: cx + q[0] * s, y: cy - q[2] * s, r: p.r * s, color: p.color, glass: p.glass, flat: p.flat });
      continue;
    }
    const faces = p.type === 'box' ? boxFaces(p) : prismFaces(p);
    for (const f of faces) {
      const n = rotN(f.n);
      if (n[1] >= -0.02 && !p.both) continue; // de espaldas a nosotros
      const pts = f.pts.map(tf);
      const d = pts.reduce((a, q) => a + q[1], 0) / pts.length + (p.bias || 0);
      const lum = p.glow ? 1 : 0.58 + 0.5 * Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / LL);
      items.push({ d, pts: pts.map((q) => [cx + q[0] * s, cy - q[2] * s]), color: p.glow ? p.color : shadeHex(p.color, lum), line: p.line });
    }
  }
  items.sort((a, b) => b.d - a.d);
  g.lineJoin = 'round';
  for (const it of items) {
    if (it.ball) {
      if (it.flat) {
        g.fillStyle = it.color;
        g.beginPath(); g.arc(it.x, it.y, Math.max(0.6, it.r), 0, Math.PI * 2); g.fill();
        continue;
      }
      const gr = g.createRadialGradient(it.x - it.r * 0.35, it.y - it.r * 0.4, it.r * 0.1, it.x, it.y, it.r);
      gr.addColorStop(0, mix(it.color, '#ffffff', it.glass ? 0.7 : 0.45));
      gr.addColorStop(0.55, it.color);
      gr.addColorStop(1, shadeHex(it.color, 0.62));
      g.fillStyle = gr;
      g.beginPath(); g.arc(it.x, it.y, it.r, 0, Math.PI * 2); g.fill();
      continue;
    }
    g.beginPath();
    it.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = it.color;
    g.fill();
    // un borde finito del mismo color tapa las rendijas entre caras
    g.strokeStyle = it.color;
    g.lineWidth = 0.6;
    g.stroke();
  }
  // contorno oscuro para que se vea bien sobre cualquier suelo
  if (model.outline) {
    const o = document.createElement('canvas');
    o.width = W; o.height = H;
    const og = o.getContext('2d');
    og.drawImage(c, 0, 0);
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = 'rgba(20,16,30,0.85)';
    og.fillRect(0, 0, W, H);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g2 = out.getContext('2d');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g2.drawImage(o, dx, dy);
    g2.drawImage(c, 0, 0);
    return { img: out, pt: (q) => { const r = tf(q); return [cx + r[0] * s, cy - r[2] * s]; } };
  }
  return { img: c, pt: (q) => { const r = tf(q); return [cx + r[0] * s, cy - r[2] * s]; } };
}

// ---------------------------------------------------------------- pilotos (animales originales)
export const DRIVERS = [
  { id: 'gata', name: 'Mishi', emoji: '🐱', fur: '#ffb74d', ears: 'cat', nose: '#f48fb1' },
  { id: 'perro', name: 'Toby', emoji: '🐶', fur: '#a1887f', ears: 'dog', nose: '#3e2723' },
  { id: 'conejo', name: 'Coco', emoji: '🐰', fur: '#f5f5f5', ears: 'rabbit', nose: '#f48fb1' },
  { id: 'oso', name: 'Bruno', emoji: '🐻', fur: '#8d6e63', ears: 'bear', nose: '#3e2723' },
  { id: 'rana', name: 'Rita', emoji: '🐸', fur: '#7cb342', ears: 'frog', nose: '#33691e' },
  { id: 'panda', name: 'Pandi', emoji: '🐼', fur: '#fafafa', ears: 'panda', nose: '#212121' },
  { id: 'zorro', name: 'Fito', emoji: '🦊', fur: '#ff7043', ears: 'fox', nose: '#212121' },
  { id: 'pinguino', name: 'Pingu', emoji: '🐧', fur: '#37474f', ears: 'none', nose: '#ffa000' },
];

function headParts(d, hx, hy, hz, r) {
  const p = [{ type: 'ball', x: hx, y: hy, z: hz, r, color: d.fur }];
  const ear = (x, color, rr = r * 0.38) => p.push({ type: 'ball', x: hx + x, y: hy - r * 0.1, z: hz + r * 0.85, r: rr, color });
  if (d.ears === 'cat' || d.ears === 'fox') {
    for (const sx of [-1, 1]) p.push({ type: 'prism', axis: 'y', pts: [[hx + sx * r * 0.3, hz + r * 0.6], [hx + sx * r * 0.85, hz + r * 0.5], [hx + sx * r * 0.62, hz + r * 1.25]], from: hy - r * 0.15, to: hy + r * 0.05, color: d.fur });
  } else if (d.ears === 'bear') { ear(-r * 0.62, d.fur); ear(r * 0.62, d.fur); }
  else if (d.ears === 'panda') { ear(-r * 0.62, '#212121'); ear(r * 0.62, '#212121'); }
  else if (d.ears === 'dog') {
    for (const sx of [-1, 1]) p.push({ type: 'box', x: hx + sx * r * 0.9, y: hy - r * 0.05, z: hz + r * 0.1, w: r * 0.28, l: r * 0.5, h: r * 0.95, color: shadeHex(d.fur, 0.75) });
  } else if (d.ears === 'rabbit') {
    for (const sx of [-1, 1]) p.push({ type: 'box', x: hx + sx * r * 0.35, y: hy - r * 0.1, z: hz + r * 1.35, w: r * 0.3, l: r * 0.2, h: r * 1.2, color: d.fur });
  } else if (d.ears === 'frog') {
    for (const sx of [-1, 1]) {
      p.push({ type: 'ball', x: hx + sx * r * 0.45, y: hy + r * 0.3, z: hz + r * 0.75, r: r * 0.36, color: '#f5f5f5', bias: -0.01 });
      p.push({ type: 'ball', x: hx + sx * r * 0.45, y: hy + r * 0.62, z: hz + r * 0.78, r: r * 0.16, color: '#212121', flat: true, bias: -0.02 });
    }
  }
  // cara (solo se ve cuando mira hacia nosotros)
  if (d.ears !== 'frog') {
    for (const sx of [-1, 1]) p.push({ type: 'ball', x: hx + sx * r * 0.36, y: hy + r * 0.86, z: hz + r * 0.18, r: r * 0.13, color: '#1b1b1b', flat: true, bias: -0.02 });
  }
  if (d.ears === 'panda') for (const sx of [-1, 1]) p.push({ type: 'ball', x: hx + sx * r * 0.36, y: hy + r * 0.8, z: hz + r * 0.18, r: r * 0.24, color: '#212121', flat: true, bias: -0.015 });
  p.push({ type: 'ball', x: hx, y: hy + r * 0.98, z: hz - r * 0.12, r: r * (d.ears === 'none' ? 0.26 : 0.14), color: d.nose, flat: d.ears !== 'none', bias: -0.03 });
  if (d.ears === 'none') p.push({ type: 'ball', x: hx, y: hy + r * 0.5, z: hz - r * 0.2, r: r * 0.62, color: '#fafafa', bias: -0.005 });
  // gafas de carreras
  p.push({ type: 'box', x: hx, y: hy + r * 0.2, z: hz + r * 0.5, w: r * 2.05, l: r * 0.9, h: r * 0.16, color: '#263238' });
  return p;
}

// ---------------------------------------------------------------- modelos
export function kartModel(color, driver) {
  const dark = '#2b2b33';
  const wheel = (x, y, r, wd) => ({ type: 'prism', axis: 'x', pts: ring(y, r, r, 10), from: x - wd / 2, to: x + wd / 2, color: '#1c1c22' });
  const hub = (x, y, r) => ({ type: 'prism', axis: 'x', pts: ring(y, r, r * 0.45, 8), from: x - 0.012, to: x + 0.012, color: '#cfd8dc' });
  const light = mix(color, '#ffffff', 0.3);
  const parts = [
    wheel(-0.52, -0.5, 0.19, 0.2), wheel(0.52, -0.5, 0.19, 0.2),
    wheel(-0.5, 0.52, 0.16, 0.17), wheel(0.5, 0.52, 0.16, 0.17),
    hub(-0.63, -0.5, 0.19), hub(0.63, -0.5, 0.19), hub(-0.6, 0.52, 0.16), hub(0.6, 0.52, 0.16),
    { type: 'box', x: 0, y: 0, z: 0.12, w: 0.72, l: 1.5, h: 0.08, color: dark },
    { type: 'box', x: 0, y: -0.04, z: 0.25, w: 0.86, l: 0.95, h: 0.2, color },
    { type: 'prism', axis: 'x', pts: [[0.42, 0.17], [0.88, 0.17], [0.86, 0.26], [0.42, 0.36]], from: -0.3, to: 0.3, color: light },
    { type: 'box', x: 0, y: 0.92, z: 0.15, w: 0.95, l: 0.08, h: 0.08, color: dark },
    { type: 'box', x: 0, y: -0.78, z: 0.17, w: 1.08, l: 0.08, h: 0.1, color: dark },
    { type: 'box', x: 0, y: -0.55, z: 0.37, w: 0.42, l: 0.3, h: 0.24, color: '#9e9e9e' },
    { type: 'box', x: -0.12, y: -0.74, z: 0.42, w: 0.07, l: 0.14, h: 0.07, color: '#616161' },
    { type: 'box', x: 0.12, y: -0.74, z: 0.42, w: 0.07, l: 0.14, h: 0.07, color: '#616161' },
    { type: 'box', x: 0, y: -0.3, z: 0.46, w: 0.46, l: 0.08, h: 0.32, color: '#263238' },
    // alerón
    { type: 'box', x: -0.3, y: -0.82, z: 0.42, w: 0.05, l: 0.06, h: 0.22, color: dark },
    { type: 'box', x: 0.3, y: -0.82, z: 0.42, w: 0.05, l: 0.06, h: 0.22, color: dark },
    { type: 'box', x: 0, y: -0.84, z: 0.55, w: 0.95, l: 0.16, h: 0.05, color },
    // piloto
    { type: 'box', x: 0, y: -0.12, z: 0.56, w: 0.44, l: 0.3, h: 0.36, color: driver.shirt || '#ffffff' },
    { type: 'box', x: -0.21, y: 0.12, z: 0.56, w: 0.1, l: 0.42, h: 0.1, color: driver.shirt || '#ffffff' },
    { type: 'box', x: 0.21, y: 0.12, z: 0.56, w: 0.1, l: 0.42, h: 0.1, color: driver.shirt || '#ffffff' },
    { type: 'box', x: 0, y: 0.34, z: 0.55, w: 0.3, l: 0.05, h: 0.12, color: '#212121' },
    ...headParts(driver, 0, -0.06, 0.98, 0.29),
  ];
  return { parts, scale: 23, anchorY: 0.8, outline: true, anchors: { exL: [-0.12, -0.82, 0.42], exR: [0.12, -0.82, 0.42] } };
}

export function shipModel(color, accent = '#ffffff') {
  const dark = shadeHex(color, 0.6);
  const parts = [
    { type: 'prism', axis: 'z', pts: [[0, 1.05], [0.28, 0.4], [0.32, -0.72], [-0.32, -0.72], [-0.28, 0.4]], from: 0.12, to: 0.36, color },
    { type: 'prism', axis: 'z', pts: [[-0.27, 0.35], [-0.95, -0.78], [-0.3, -0.62]], from: 0.16, to: 0.24, color: dark },
    { type: 'prism', axis: 'z', pts: [[0.27, 0.35], [0.3, -0.62], [0.95, -0.78]], from: 0.16, to: 0.24, color: dark },
    { type: 'box', x: 0, y: 0.25, z: 0.365, w: 0.1, l: 1.2, h: 0.02, color: accent },
    { type: 'box', x: -0.78, y: -0.62, z: 0.33, w: 0.05, l: 0.28, h: 0.22, color: accent },
    { type: 'box', x: 0.78, y: -0.62, z: 0.33, w: 0.05, l: 0.28, h: 0.22, color: accent },
    { type: 'box', x: -0.2, y: -0.76, z: 0.26, w: 0.2, l: 0.22, h: 0.18, color: '#78909c' },
    { type: 'box', x: 0.2, y: -0.76, z: 0.26, w: 0.2, l: 0.22, h: 0.18, color: '#78909c' },
    { type: 'box', x: -0.2, y: -0.88, z: 0.26, w: 0.14, l: 0.02, h: 0.12, color: '#80ffff', glow: true },
    { type: 'box', x: 0.2, y: -0.88, z: 0.26, w: 0.14, l: 0.02, h: 0.12, color: '#80ffff', glow: true },
    { type: 'ball', x: 0, y: 0.1, z: 0.42, r: 0.21, color: '#4dd0e1', glass: true },
    { type: 'box', x: 0, y: 0.95, z: 0.2, w: 0.14, l: 0.1, h: 0.06, color: accent },
  ];
  return { parts, scale: 24, anchorY: 0.72, outline: true, anchors: { exL: [-0.2, -0.9, 0.26], exR: [0.2, -0.9, 0.26] } };
}

export function bikeModel(color, helmet, suit) {
  const wheel = (y, r) => ({ type: 'prism', axis: 'x', pts: ring(y, r, r, 12), from: -0.075, to: 0.075, color: '#151519' });
  const light = mix(color, '#ffffff', 0.35);
  const parts = [
    wheel(-0.52, 0.32), wheel(0.56, 0.3),
    { type: 'prism', axis: 'x', pts: ring(-0.52, 0.32, 0.12, 8), from: -0.08, to: 0.08, color: '#9e9e9e' },
    { type: 'box', x: 0, y: 0.04, z: 0.52, w: 0.36, l: 0.86, h: 0.34, color },
    { type: 'box', x: 0, y: 0.2, z: 0.76, w: 0.32, l: 0.4, h: 0.16, color: light },
    { type: 'prism', axis: 'x', pts: [[0.42, 0.5], [0.72, 0.62], [0.6, 0.98], [0.42, 0.86]], from: -0.18, to: 0.18, color },
    { type: 'box', x: 0, y: 0.62, z: 0.98, w: 0.26, l: 0.04, h: 0.16, color: '#90caf9' },
    { type: 'box', x: 0, y: -0.46, z: 0.7, w: 0.28, l: 0.4, h: 0.14, color },
    { type: 'box', x: 0, y: -0.67, z: 0.7, w: 0.18, l: 0.02, h: 0.06, color: '#ff1744', glow: true },
    { type: 'box', x: 0.2, y: -0.45, z: 0.36, w: 0.09, l: 0.42, h: 0.1, color: '#bdbdbd' },
    { type: 'box', x: 0, y: 0.46, z: 0.94, w: 0.72, l: 0.05, h: 0.05, color: '#212121' },
    // piloto agachado
    { type: 'box', x: 0, y: -0.24, z: 0.92, w: 0.42, l: 0.3, h: 0.24, color: suit },
    { type: 'box', x: 0, y: 0.02, z: 1.06, w: 0.44, l: 0.5, h: 0.26, color: suit },
    { type: 'box', x: 0, y: 0.0, z: 1.2, w: 0.1, l: 0.46, h: 0.03, color: '#ffffff' },
    { type: 'box', x: -0.25, y: 0.26, z: 1.0, w: 0.1, l: 0.42, h: 0.1, color: suit },
    { type: 'box', x: 0.25, y: 0.26, z: 1.0, w: 0.1, l: 0.42, h: 0.1, color: suit },
    { type: 'box', x: -0.23, y: -0.08, z: 0.66, w: 0.12, l: 0.5, h: 0.14, color: '#263238' },
    { type: 'box', x: 0.23, y: -0.08, z: 0.66, w: 0.12, l: 0.5, h: 0.14, color: '#263238' },
    { type: 'box', x: -0.24, y: -0.36, z: 0.5, w: 0.12, l: 0.16, h: 0.12, color: '#111' },
    { type: 'box', x: 0.24, y: -0.36, z: 0.5, w: 0.12, l: 0.16, h: 0.12, color: '#111' },
    { type: 'ball', x: 0, y: 0.3, z: 1.28, r: 0.2, color: helmet },
    { type: 'box', x: 0, y: 0.46, z: 1.3, w: 0.28, l: 0.06, h: 0.1, color: '#263238' },
    { type: 'box', x: 0, y: 0.12, z: 1.38, w: 0.05, l: 0.2, h: 0.04, color: mix(helmet, '#000000', 0.25) },
  ];
  return { parts, scale: 28, anchorY: 0.9, outline: true, anchors: { ex: [0.2, -0.68, 0.36] } };
}

// ---------------------------------------------------------------- juegos de vistas
// 16 giros (para karts y naves). Devuelve { frames: [{img, ex:[[x,y]...]}], w, h, ax, ay }
export function spinSet(model, size, pitch = 0.42, n = 16) {
  const frames = [];
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2;
    const r = renderView(model, size, { yaw, pitch });
    const ex = Object.values(model.anchors || {}).map((q) => r.pt(q));
    frames.push({ img: r.img, ex });
  }
  return { frames, w: size[0], h: size[1], ay: model.anchorY, n };
}

// Inclinaciones de la moto: lean de -max a +max (radianes) y un poco de giro.
export function leanSet(model, size, steps = 9, max = 0.55, pitch = 0.2) {
  const frames = [];
  for (let i = 0; i < steps; i++) {
    const roll = -max + (2 * max * i) / (steps - 1);
    const r = renderView(model, size, { yaw: -roll * 0.25, roll, pitch, pivot: 0.45 });
    frames.push({ img: r.img, ex: Object.values(model.anchors || {}).map((q) => r.pt(q)) });
  }
  return { frames, w: size[0], h: size[1], ay: model.anchorY, steps, max };
}

// Elige la vista según el ángulo relativo (0 = de espaldas).
export function spinFrame(set, rel) {
  const n = set.n;
  let k = Math.round((-rel / (Math.PI * 2)) * n) % n;
  if (k < 0) k += n;
  return set.frames[k];
}

// 🦷 Dentista: el paciente abre la boca y hay que dejarle los dientes perfectos.
// Problemas: restos de comida, bichitos, placa (cepillo + agua + aspirador), sarro, caries (torno, empaste y luz),
// muela picada (gel, tenazas y diente nuevo), manchas, mal aliento, caries escondidas (rayos X) y dientes torcidos (aparato).
import { $, el, sfx, say, shuffle, setStars, setHud, showWin, openPlay, show } from './common.js';
import {
  PATIENTS, Stage, Tray, Particles, openWaiting, drawEyes, drawTool, drawGem, drawSpark, bubble, csfx, loopStart, loopStop,
  ell, rrect, shade, mix, rgba, TIP, sayOnce, unlocked, addCured, rewardText, drawHead, drawStar,
  Guide, narr, patientSay, voiceTick,
} from './clinic.js';

// cómo se nombra cada herramienta al hablar
const SAY = {
  xray: 'los rayos X', spray: 'el spray de los bichos', tweezers: 'las pinzas', floss: 'el hilo dental', brush: 'el cepillo', water: 'el agua',
  suction: 'el aspirador', scraper: 'el limpialenguas', scaler: 'el rascador', drill: 'el torno', fill: 'el empaste', uv: 'la luz azul', gel: 'el gel',
  pliers: 'las tenazas', newtooth: 'el diente nuevo', whiten: 'el blanqueador', mint: 'el spray de menta', brackets: 'el aparato', gem: 'los adornos',
};

const GAME = 'dentista';
const CX = 500; const CY = 500; const RX = 400; const RY = 265;

const TOOLS = {
  xray: { name: 'Rayos X' },
  spray: { name: 'Spray antibichos' },
  tweezers: { name: 'Pinzas' },
  floss: { name: 'Hilo dental' },
  brush: { name: 'Cepillo' },
  water: { name: 'Agua' },
  suction: { name: 'Aspirador' },
  scaler: { name: 'Rascador de sarro' },
  drill: { name: 'Torno' },
  fill: { name: 'Empaste' },
  uv: { name: 'Luz' },
  gel: { name: 'Gel para que no duela' },
  pliers: { name: 'Tenazas' },
  newtooth: { name: 'Diente nuevo' },
  whiten: { name: 'Blanqueador' },
  mint: { name: 'Spray de menta' },
  brackets: { name: 'Aparato' },
  gem: { name: 'Adornos' },
  scraper: { name: 'Limpialenguas' },
};
const ORDER = ['xray', 'spray', 'tweezers', 'floss', 'brush', 'water', 'suction', 'scraper', 'scaler', 'drill', 'fill', 'uv', 'gel', 'pliers', 'newtooth', 'whiten', 'mint', 'brackets', 'gem'];
const FILL_OPTS = [
  { id: '#fffdf4', name: 'Blanco' }, { id: '#cfd8dc', name: 'Plata' }, { id: '#ffd54f', name: 'Oro' },
  { id: '#f8bbd0', name: 'Rosa' }, { id: '#81d4fa', name: 'Azul' }, { id: 'rainbow', name: 'Arcoíris' },
];
const NEW_OPTS = [{ id: 'blanco', name: 'Blanco' }, { id: 'oro', name: 'De oro' }, { id: 'diamante', name: 'De diamante' }, { id: 'arcoiris', name: 'Arcoíris' },
  { id: 'galaxia', name: 'Galaxia', lock: 'tooth:galaxia' }, { id: 'estrella', name: 'Estrella', lock: 'tooth:estrella' }];
const GEM_OPTS = [{ id: 'diamante' }, { id: 'estrella' }, { id: 'corazon' }, { id: 'flor' },
  { id: 'corona', lock: 'gem:corona' }, { id: 'luna', lock: 'gem:luna' }, { id: 'arcoiris', lock: 'gem:arcoiris' }];
// pasta de dientes de sabores: la espuma sale de su color
const PASTES = [{ id: 'menta', name: 'Menta', c: '#a5d6a7' }, { id: 'fresa', name: 'Fresa', c: '#f8bbd0' }, { id: 'chicle', name: 'Chicle', c: '#81d4fa' },
  { id: 'platano', name: 'Plátano', c: '#fff59d', lock: 'paste:platano' }, { id: 'arcoiris', name: 'Arcoíris', c: 'rainbow', lock: 'paste:arcoiris' }];
const RAINBOW = ['#ef9a9a', '#ffe082', '#a5d6a7', '#90caf9', '#ce93d8'];
const TOOTH_C = { blanco: '#ffffff', oro: '#ffd54f', diamante: '#b2ebf2', arcoiris: '#f8bbd0', galaxia: '#7e57c2', estrella: '#ffe082' };
const BRACE_OPTS = ['#ec407a', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043'];
const PROBLEMS = {
  food: { emoji: '🍖', tools: ['tweezers'] },
  germs: { emoji: '🦠', tools: ['spray'] },
  plaque: { emoji: '🪥', tools: ['brush', 'water', 'suction'] },
  tartar: { emoji: '🟫', tools: ['scaler'] },
  cavity: { emoji: '🕳️', tools: ['drill', 'fill', 'uv'] },
  rotten: { emoji: '😖', tools: ['gel', 'pliers', 'newtooth'] },
  stain: { emoji: '🟡', tools: ['whiten'] },
  breath: { emoji: '💨', tools: ['mint'] },
  floss: { emoji: '🧵', tools: ['floss'] },
  braces: { emoji: '😬', tools: ['brackets'] },
  tongue: { emoji: '👅', tools: ['scraper'] },
};
const PICK = {
  peque: { n: 3, pool: ['food', 'germs', 'cavity', 'rotten', 'breath', 'tongue'] },
  mayor: { n: 5, pool: ['food', 'germs', 'tartar', 'cavity', 'rotten', 'stain', 'breath', 'floss', 'tongue'] },
  experto: { n: 7, pool: ['food', 'germs', 'tartar', 'cavity', 'rotten', 'stain', 'breath', 'floss', 'braces', 'tongue'] },
};

let S = null;

export function initDentist() {
  $('#go-dentist').onclick = () => openRoom();
}

let plans = {};
function openRoom() {
  if (S) { S.stage.stop(); S = null; }
  // el problema principal de cada paciente se ve en la sala de espera
  plans = {};
  for (const P of PATIENTS) plans[P.id] = ['cavity', 'rotten', 'germs', 'food', 'breath'][Math.floor(Math.random() * 5)];
  openWaiting({
    game: GAME, title: '🦷 Dentista', emoji: '🦷',
    badges: (P) => ({ cavity: '🦷', rotten: '😖', germs: '🦠', food: '🍭', breath: '💨' })[plans[P.id]],
    onPick: (P, diff) => start(P, diff, plans[P.id]),
    onBack: () => { S?.stage.stop(); S = null; show('menu'); },
  });
}

// ---------------------------------------------------------------- dientes
function buildTeeth(P) {
  const teeth = [];
  const arc = (a0, a1, weights, row) => {
    const rxA = RX - 30; const ryA = RY - 30; const pts = [];
    for (let i = 0; i <= 240; i++) {
      const a = a0 + ((a1 - a0) * i) / 240;
      pts.push({ a, x: CX + rxA * Math.sin(a), y: CY - ryA * Math.cos(a) });
    }
    let L = 0; pts[0].l = 0;
    for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].l = L; }
    const wsum = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    weights.forEach((wt, i) => {
      const w = (L * wt) / wsum;
      const mid = acc + w / 2; acc += w;
      const p = pts.find((q) => q.l >= mid) || pts[pts.length - 1];
      // normal hacia dentro de la elipse
      let nx = -Math.sin(p.a) / rxA; let ny = Math.cos(p.a) / ryA;
      const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const front = 1 - Math.abs(i - (weights.length - 1) / 2) / ((weights.length - 1) / 2);
      teeth.push({
        i: teeth.length, row, x: p.x, y: p.y, ang: Math.atan2(ny, nx) - Math.PI / 2,
        w: w * 0.95, h: w * (row === 'up' ? 1.12 + front * 0.22 : 1.05 + front * 0.12),
        pointy: !!P.pointy, canine: !P.pointy && (i === 1 || i === weights.length - 2),
        plaque: [], tartar: [], stain: 0, cavity: null, rotten: null, missing: false, newType: null, gem: null, bracket: null, crook: 0, crookT: 0, off: { x: 0, y: 0 },
      });
    });
  };
  arc(-1.24, 1.24, [0.8, 0.9, 1.0, 1.2, 1.2, 1.0, 0.9, 0.8], 'up');
  arc(Math.PI + 1.16, Math.PI - 1.16, [0.82, 0.9, 0.96, 1.02, 1.02, 0.96, 0.9, 0.82], 'down');
  return teeth;
}
function toLocal(t, p) {
  const a = -(t.ang + t.crook); const dx = p.x - t.x - t.off.x; const dy = p.y - t.y - t.off.y;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}
function toWorld(t, lx, ly) {
  const a = t.ang + t.crook;
  return { x: t.x + t.off.x + lx * Math.cos(a) - ly * Math.sin(a), y: t.y + t.off.y + lx * Math.sin(a) + ly * Math.cos(a) };
}
const toothCenter = (t) => toWorld(t, 0, t.h * 0.5);
function toothAt(p, pad = 0, filter = () => true) {
  let best = null; let bd = 1e9;
  for (const t of S.teeth) {
    if (!filter(t)) continue;
    const l = toLocal(t, p);
    if (Math.abs(l.x) < t.w / 2 + pad && l.y > -20 - pad && l.y < t.h + pad) {
      const d = Math.hypot(l.x, l.y - t.h / 2);
      if (d < bd) { bd = d; best = t; }
    }
  }
  return best;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const pickN = (arr, n) => shuffle([...arr]).slice(0, n);

// ---------------------------------------------------------------- partida
function start(P, diff, main = null) {
  if (S) S.stage.stop();
  const cfg = PICK[diff];
  let probs = ['plaque'];
  if (diff === 'experto') probs.push('xray');
  const rest = shuffle(cfg.pool.filter((p) => !probs.includes(p)));
  if (!rest.slice(0, cfg.n - probs.length).some((p) => p === 'cavity' || p === 'rotten')) rest.unshift(Math.random() < 0.5 ? 'cavity' : 'rotten');
  probs = [...probs, ...rest].slice(0, cfg.n);
  if (main && !probs.includes(main)) probs[probs.length - 1] = main;
  if (window.__dentProbs) probs = [...window.__dentProbs]; // solo para las pruebas
  const wrapBody = openPlayBody(P);
  S = {
    P, diff, probs, teeth: buildTeeth(P), food: [], bits: [], germs: [], foam: [], water: 0, breath: 0,
    fx: new Particles(), tool: null, opt: { fill: '#fffdf4', newtooth: 'blanco', gem: 'diamante', brackets: BRACE_OPTS[0], paste: 'fresa' }, tongue: [], pulled: 0, wave: null, mouse: null,
    open: 0, expr: 'worried', exprT: 0, say: null, sayT: 0, ptr: null, solved: new Set(), allDone: false, flying: [], grab: null, t: 0,
    lastSnd: 0, needNumb: diff !== 'peque', idle: 0, xrayT: 0,
  };
  setup();
  S.stage = new Stage(wrapBody.stageEl, {
    W: 1000, H: 800, game: { down, move, up, update, draw },
    // en vertical se acerca a la boca (y se ve el babero); en horizontal se ve la cara
    fit: (w, h) => (h > w * 1.1 ? { x0: 60, y0: 40, x1: 940, y1: 900 } : { x0: 0, y0: 20, x1: 1000, y1: 800 }),
  });
  S.tray = new Tray(wrapBody.wrap, S.stage, { onPick: pickTool });
  S.tray.set(trayTools());
  S.guide = new Guide(wrapBody.main, wrapBody.wrap, S.tray);
  S.finish = wrapBody.finish;
  S.finish.onclick = finish;
  updateHud();
  // para las pruebas automáticas
  window.__dent = {
    S, nextTool, remaining,
    w2c: (x, y) => { const r = S.stage.canvas.getBoundingClientRect(); return { x: r.left + S.stage.ox + x * S.stage.s, y: r.top + S.stage.oy + y * S.stage.s }; },
    center: (i) => toothCenter(S.teeth[i]), world: (i, lx, ly) => toWorld(S.teeth[i], lx, ly), germ: (gm) => germPos(gm),
  };
  const first = probs.includes('rotten') ? '¡Me duele una muela!' : probs.includes('cavity') ? '¡Me duele un diente!' : '¡Tengo los dientes sucios!';
  talk(first, 3);
  patientSay(P, `Hola, soy ${P.name}. ${first}`);
}

function openPlayBody(P) {
  const b = openPlay({ hud: [`🦷 ${P.name}`, '✔️ 0'], extra: { label: '❓', onClick: () => S?.guide.help() }, onBack: () => { loopStop(); S?.stage.stop(); S = null; openRoom(); } });
  b.className = 'play-body cl';
  const main = el('div', { className: 'cl-main' });
  const stageEl = el('div', { className: 'cl-stage' });
  const finish = el('button', { className: 'cl-finish', hidden: true, textContent: '✅ ¡Terminado!' });
  stageEl.append(finish);
  main.append(stageEl);
  b.append(main);
  return { wrap: b, main, stageEl, finish };
}

// lo que hay que hacer ahora: herramienta, frase y gesto en su sitio
function step() {
  if (!S.open) return { emoji: '👄', text: 'Toca la boca para que la abra', gesture: { kind: 'tap', x: 500, y: 500 } };
  if (S.mouse) return null;
  if (S.allDone) return { emoji: '✨', text: S.finish.hidden ? '¡Muy bien!' : 'Pon adornos o toca «Terminado»' };
  const nt = nextTool(); if (!nt) return null;
  const T = S.teeth; let at = { x: 500, y: 480 }; let kind = 'rub'; let to = null; let text = '';
  const tc = (f) => { const t = T.find(f); return t ? toothCenter(t) : null; };
  switch (nt) {
    case 'xray': { const t = T.find((q) => q.cavity?.stage === 'hidden'); at = toWorld(t, t.cavity.x, t.cavity.y); text = 'Pasa los rayos X por los dientes'; break; }
    case 'spray': { const gm = S.germs.find((q) => q.hp > 0); at = germPos(gm); kind = 'hold'; text = 'Echa spray a los bichitos'; break; }
    case 'tweezers': { const f = S.food.find((q) => !q.out); at = { x: f.x, y: f.y }; kind = 'drag'; to = { x: f.x, y: f.y < CY ? CY - RY - 120 : CY + RY + 120 }; text = 'Arrastra la comida fuera de la boca'; break; }
    case 'floss': { const b = S.bits.find((q) => q.hp > 0); at = { x: b.x, y: b.y }; text = 'Frota entre los dientes'; break; }
    case 'brush': { at = tc((q) => q.plaque.some((pp) => pp.a > 0.08)) || at; text = 'Frota los dientes sucios'; break; }
    case 'water': { const f = S.foam[0]; at = f ? { x: f.x, y: f.y } : at; kind = 'hold'; text = 'Mantén el dedo para quitar la espuma'; break; }
    case 'suction': { at = { x: 500, y: 700 }; kind = 'hold'; text = 'Mantén el dedo para aspirar el agua'; break; }
    case 'scraper': { const sp = S.tongue.find((q) => q.a > 0.08); at = { x: sp.x, y: sp.y }; text = 'Frota la lengua blanca'; break; }
    case 'scaler': { const t = T.find((q) => q.tartar.some((pp) => pp.hp > 0.08)); const sp = t.tartar.find((pp) => pp.hp > 0.08); at = toWorld(t, sp.x, sp.y); text = 'Rasca el sarro marrón'; break; }
    case 'drill': case 'fill': case 'uv': {
      const st = { drill: 'dirty', fill: 'clean', uv: 'filled' }[nt];
      const t = T.find((q) => q.cavity?.stage === st); at = toWorld(t, t.cavity.x, t.cavity.y); kind = 'hold';
      text = { drill: 'Mantén el torno en el agujero negro', fill: 'Mantén el empaste en el agujero', uv: 'Mantén la luz en el empaste' }[nt]; break;
    }
    case 'gel': { const t = T.find((q) => q.rotten); at = toWorld(t, 0, -4); text = 'Frota el gel en la encía de la muela'; break; }
    case 'pliers': { const t = T.find((q) => q.rotten); at = toothCenter(t); kind = 'drag'; to = { x: at.x, y: at.y + (t.row === 'up' ? 230 : -230) }; text = 'Arrastra la muela hacia fuera'; break; }
    case 'newtooth': { at = tc((q) => q.missing); kind = 'tap'; text = 'Toca el hueco para poner el diente'; break; }
    case 'whiten': { at = tc((q) => q.stain > 0.06); text = 'Frota los dientes amarillos'; break; }
    case 'mint': { kind = 'hold'; text = 'Mantén el dedo para echar menta'; break; }
    case 'brackets': { at = tc((q) => q.needBrace && !q.bracket); kind = 'tap'; text = 'Toca los dientes torcidos'; break; }
    default: break;
  }
  // que la flecha de arrastrar no se salga de la pantalla
  if (to) { const v = S.stage.view; to.y = Math.max(v.y0 + 90, Math.min(v.y1 - 90, to.y)); if (Math.abs(to.y - at.y) < 120) to.x = at.x + (at.x < CX ? -200 : 200); }
  return { tool: nt, toolSay: SAY[nt], toolOpt: toolOpt(nt), text, gesture: { kind, x: at.x, y: at.y, x2: to?.x, y2: to?.y } };
}

function setup() {
  const { teeth, probs } = S;
  const up = teeth.filter((t) => t.row === 'up'); const dn = teeth.filter((t) => t.row === 'down');
  const many = S.diff === 'peque' ? 0.6 : 1;
  // placa en muchos dientes
  for (const t of pickN(teeth, Math.round(10 * many))) {
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) t.plaque.push({ x: rnd(-0.32, 0.32) * t.w, y: rnd(0.3, 0.85) * t.h, r: rnd(0.16, 0.26) * t.w, a: 1, seed: Math.random() * 6 });
  }
  let free = shuffle(teeth.filter((t) => true));
  const take = (n, f = () => true) => { const out = []; for (const t of free) { if (out.length >= n) break; if (f(t)) out.push(t); } free = free.filter((t) => !out.includes(t)); return out; };
  if (probs.includes('rotten')) {
    const [t] = take(1, (t) => { const k = t.row === 'up' ? up.indexOf(t) : dn.indexOf(t); return k === 1 || k === 2 || k === 5 || k === 6; });
    t.rotten = { numb: 0, pull: 0 }; t.plaque = [];
  }
  if (probs.includes('cavity') || probs.includes('xray')) {
    const n = probs.includes('cavity') ? (S.diff === 'peque' ? 1 : 2) : 0;
    const hidden = probs.includes('xray') ? 1 + Math.floor(Math.random() * 2) : 0;
    take(n + hidden, (t) => !t.rotten).forEach((t, i) => {
      t.cavity = { x: rnd(-0.12, 0.12) * t.w, y: rnd(0.5, 0.66) * t.h, r: t.w * 0.2, stage: i >= n ? 'hidden' : 'dirty', dirt: 1, fill: 0, hard: 0, color: null };
    });
    if (!S.probs.includes('cavity')) S.probs.push('cavity');
  }
  if (probs.includes('tartar')) {
    for (const t of take(5, (t) => !t.rotten)) {
      for (let i = 0; i < 3; i++) t.tartar.push({ x: rnd(-0.38, 0.38) * t.w, y: rnd(0.02, 0.22) * t.h, r: rnd(0.16, 0.24) * t.w, hp: 1, seed: Math.random() * 6 });
    }
  }
  if (probs.includes('stain')) for (const t of [...up.slice(1, 7), ...dn.slice(2, 6)]) if (!t.rotten) t.stain = 1;
  if (probs.includes('tongue')) {
    const n = S.diff === 'peque' ? 5 : 8;
    for (let i = 0; i < n; i++) S.tongue.push({ x: CX + rnd(-110, 110), y: CY + rnd(76, 116), r: rnd(20, 32), a: 1, seed: Math.random() * 6 });
  }
  if (probs.includes('braces')) {
    for (const t of pickN(up.slice(2, 6), 3)) { t.crook = rnd(0.12, 0.2) * (Math.random() < 0.5 ? -1 : 1); t.crookT = t.crook; t.off = { x: rnd(-8, 8), y: rnd(4, 12) }; t.needBrace = true; }
  }
  if (probs.includes('food')) {
    const kinds = ['carne', 'lechuga', 'caramelo', 'maiz', 'fresa'];
    const n = S.diff === 'peque' ? 3 : 5;
    pickN(teeth.filter((t) => !t.rotten), n).forEach((t, i) => {
      const side = Math.random() < 0.5 ? -1 : 1;
      const p = toWorld(t, side * t.w * 0.5, t.h * rnd(0.45, 0.8));
      S.food.push({ x: p.x, y: p.y, x0: p.x, y0: p.y, kind: kinds[i % kinds.length], rot: rnd(-1, 1), s: rnd(26, 34), out: false });
    });
  }
  if (probs.includes('floss')) {
    for (const row of [up, dn]) {
      for (const k of pickN([1, 2, 3, 4, 5, 6], 3)) {
        const a = row[k - 1]; const b = row[k];
        const pa = toWorld(a, a.w * 0.5, a.h * 0.25); const pb = toWorld(b, -b.w * 0.5, b.h * 0.25);
        S.bits.push({ x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, hp: 1, c: ['#8bc34a', '#a1887f', '#ff8a65'][Math.floor(Math.random() * 3)], seed: Math.random() * 6 });
      }
    }
  }
  if (probs.includes('germs')) {
    const n = S.diff === 'peque' ? 4 : 6;
    pickN(teeth.filter((t) => !t.rotten), n).forEach((t, i) => {
      S.germs.push({ t, lx: rnd(-0.3, 0.3) * t.w, ly: rnd(0.3, 0.8) * t.h, vx: rnd(-30, 30), vy: rnd(-30, 30), hp: 1, c: ['#8bc34a', '#ab47bc', '#ff9800', '#26c6da'][i % 4], ph: Math.random() * 6, dead: 0 });
    });
  }
  if (probs.includes('breath')) S.breath = 1;
}

function trayTools() {
  const need = new Set(['brush', 'water', 'suction', 'gem']);
  for (const p of S.probs) for (const id of PROBLEMS[p]?.tools || []) need.add(id);
  if (S.teeth.some((t) => t.cavity?.stage === 'hidden')) need.add('xray');
  if (S.probs.includes('rotten') && !S.needNumb) need.delete('gel');
  return ORDER.filter((id) => need.has(id)).map((id) => ({ id, name: TOOLS[id].name, opt: toolOpt(id) }));
}
function toolOpt(id) {
  if (id === 'fill') return { color: S.opt.fill === 'rainbow' ? '#ce93d8' : S.opt.fill };
  if (id === 'newtooth') return { color: TOOTH_C[S.opt.newtooth] };
  if (id === 'brush') { const pa = PASTES.find((x) => x.id === S.opt.paste); return { color: pa.c }; }
  if (id === 'gem') return { variant: S.opt.gem };
  if (id === 'brackets') return { color: S.opt.brackets };
  return {};
}

function pickTool(id) {
  S.tool = id;
  S.tray.select(id);
  const opts = id === 'fill' ? FILL_OPTS.map((o) => ({ id: o.id, name: o.name, color: o.id === 'rainbow' ? 'linear-gradient(135deg,#ef5350,#ffca28,#66bb6a,#42a5f5,#ab47bc)' : o.id }))
    : id === 'newtooth' ? NEW_OPTS.filter((o) => unlocked(o.lock)).map((o) => ({ id: o.id, name: o.name, icon: miniTooth(o.id) }))
      : id === 'gem' ? GEM_OPTS.filter((o) => unlocked(o.lock)).map((o) => ({ id: o.id, icon: miniGem(o.id) }))
        : id === 'brackets' ? BRACE_OPTS.map((c) => ({ id: c, color: c }))
          : id === 'brush' ? PASTES.filter((o) => unlocked(o.lock)).map((o) => ({ id: o.id, name: o.name, color: o.c === 'rainbow' ? 'linear-gradient(135deg,#ef5350,#ffca28,#66bb6a,#42a5f5,#ab47bc)' : o.c })) : null;
  const key = { fill: 'fill', newtooth: 'newtooth', gem: 'gem', brackets: 'brackets', brush: 'paste' }[id];
  S.tray.options(opts, key ? S.opt[key] : null, (v) => { S.opt[key] = v; S.tray.redraw(id, toolOpt(id)); });
  if (!S.open) openMouth();
}
function miniTooth(type) {
  const c = el('canvas', { width: 80, height: 80 }); const g = c.getContext('2d');
  g.translate(40, 22);
  drawToothShape(g, { w: 40, h: 50, pointy: false, canine: false, newType: type, plaque: [], tartar: [], stain: 0 }, 0);
  return c;
}
function miniGem(v) { const c = el('canvas', { width: 80, height: 80 }); drawGem(c.getContext('2d'), 40, 40, 26, v); return c; }

function openMouth() {
  if (S.open) return;
  S.open = 0.001;
  tone2();
  talk('¡Aaaah!', 1.2);
}
function tone2() { sfx.note(2); }

function talk(text, dur = 2.2) { S.say = text; S.sayT = dur; patientSay(S.P, text); }
function react(expr, dur = 1.4) { S.expr = expr; S.exprT = dur; }

// ---------------------------------------------------------------- estado de los problemas
function remaining() {
  const T = S.teeth; const r = {};
  r.xray = T.some((t) => t.cavity?.stage === 'hidden');
  r.germs = S.germs.some((g) => g.hp > 0);
  r.food = S.food.some((f) => !f.out);
  r.floss = S.bits.some((b) => b.hp > 0);
  r.plaque = T.some((t) => t.plaque.some((p) => p.a > 0.08)) || S.foam.length > 0 || S.water > 0.06;
  r.tartar = T.some((t) => t.tartar.some((p) => p.hp > 0.08));
  r.cavity = T.some((t) => t.cavity && t.cavity.stage !== 'hard');
  r.rotten = T.some((t) => t.rotten || t.missing);
  r.stain = T.some((t) => t.stain > 0.06);
  r.tongue = S.tongue.some((x) => x.a > 0.08);
  r.breath = S.breath > 0.03;
  r.braces = T.some((t) => t.needBrace && !t.bracket);
  return r;
}
function nextTool() {
  const T = S.teeth; const r = remaining();
  if (r.xray) return 'xray';
  if (r.germs) return 'spray';
  if (r.food) return 'tweezers';
  if (r.floss) return 'floss';
  if (T.some((t) => t.plaque.some((p) => p.a > 0.08))) return 'brush';
  if (S.foam.length) return 'water';
  if (S.water > 0.06) return 'suction';
  if (r.tongue) return 'scraper';
  if (r.tartar) return 'scaler';
  const cav = T.find((t) => t.cavity && t.cavity.stage !== 'hard' && t.cavity.stage !== 'hidden');
  if (cav) return { dirty: 'drill', clean: 'fill', filled: 'uv' }[cav.cavity.stage];
  const rot = T.find((t) => t.rotten);
  if (rot) return S.needNumb && rot.rotten.numb < 1 ? 'gel' : 'pliers';
  if (T.some((t) => t.missing)) return 'newtooth';
  if (r.stain) return 'whiten';
  if (r.breath) return 'mint';
  if (r.braces) return 'brackets';
  return null;
}
function checkProgress() {
  const r = remaining();
  const list = S.probs.filter((p) => p !== 'xray');
  for (const p of list) {
    if (!r[p] && !S.solved.has(p)) {
      S.solved.add(p);
      csfx.done();
      react('happy', 1.8);
      const lines = {
        food: '¡Ya no tengo comida!', germs: '¡Adiós bichitos!', plaque: '¡Qué limpios!', tartar: '¡Fuera sarro!', cavity: '¡Ya no me duele!',
        rotten: '¡Diente nuevo!', stain: '¡Qué blancos!', breath: '¡Huele a menta!', floss: '¡Qué bien!', braces: '¡Dientes rectos!', tongue: '¡Lengua limpita!',
      };
      talk(lines[p] || '¡Bien!', 2);
      for (const t of S.teeth) if (Math.random() < 0.4) S.fx.burst(toothCenter(t).x, toothCenter(t).y, 'spark', 2, { speed: 80, size: 16, life: 0.8 });
    }
  }
  updateHud();
  if (!S.allDone && list.every((p) => S.solved.has(p))) {
    S.allDone = true;
    setTimeout(() => {
      if (!S) return;
      csfx.sparkle(); sfx.win();
      react('happy', 999);
      talk('¡Qué sonrisa tan bonita!', 3);
      narr('¡Qué sonrisa tan bonita! Puedes ponerle adornos, o tocar Terminado.', { force: true });
      for (const t of S.teeth) S.fx.burst(toothCenter(t).x, toothCenter(t).y, 'spark', 3, { speed: 120, size: 18, life: 1.1, colors: ['#fff59d', '#ffffff', '#b2ebf2'] });
      S.wave = CX - RX - 60; // brillo que recorre los dientes
      S.finish.hidden = false;
    }, 700);
  }
}
function updateHud() {
  const list = S.probs.filter((p) => p !== 'xray');
  setHud(1, `✔️ ${list.filter((p) => S.solved.has(p)).length} / ${list.length}`);
}

function finish() {
  loopStop();
  if (S.pulled && !S.mouse) {
    // de noche viene el Ratoncito Pérez a por el diente
    S.mouse = { t: 0 }; S.finish.hidden = true; S.tray.options(null); S.tool = null; S.tray.select(null);
    S.guide.hide();
    narr(`Esta noche, mientras ${S.P.name} duerme, viene el Ratoncito Pérez a por el diente.`, { force: true });
    return;
  }
  endGame();
}
function endGame() {
  setStars(GAME, S.P.id, 3);
  const P = S.P; const diff = S.diff;
  const rw = rewardText(addCured(GAME));
  showWin({
    title: '¡Dientes perfectos!',
    stars: 3,
    text: `${P.name} se va con una sonrisa preciosa 😁${S.pulled ? ' El Ratoncito Pérez le ha dejado una moneda 🪙.' : ''}${rw ? `\n${rw}` : ''}`,
    nextLabel: '➡️ Otro paciente',
    onNext: () => { const others = PATIENTS.filter((q) => q.id !== P.id); start(others[Math.floor(Math.random() * others.length)], diff); },
    againLabel: '🔁 Otra vez',
    onAgain: () => start(P, diff),
    menuLabel: '🪑 Sala de espera',
    onMenu: () => openRoom(),
  });
}

// ---------------------------------------------------------------- tocar
function inMouth(p, pad = 0) { return ((p.x - CX) / (RX + pad)) ** 2 + ((p.y - CY) / (RY + pad)) ** 2 < 1; }

function down(p) {
  S.ptr = p; S.idle = 0;
  if (S.mouse) { if (S.mouse.t > 1.5 && !S.mouse.end) { S.mouse.end = true; endGame(); } return; }
  if (!S.open) { openMouth(); return; }
  if (S.open < 1) return;
  const id = S.tool;
  if (!id) {
    // sin herramienta: tocar un bichito también lo aplasta; si no, se sugiere la herramienta
    const nt = nextTool();
    if (nt) { S.tray.hint(nt); S.guide.help(); }
    return;
  }
  if (id === 'pliers') {
    const t = S.teeth.find((q) => q.rotten && Math.hypot(toothCenter(q).x - p.x, toothCenter(q).y - p.y) < 90);
    if (t) {
      if (S.needNumb && t.rotten.numb < 1) {
        react('pain', 1.4); csfx.ouch(); talk('¡Ay! Primero el gel', 2.2); S.tray.hint('gel'); sayOnce('¡Ay! Primero ponle el gel para que no duela');
        t.rotten.shake = 0.5;
      } else { S.grab = { kind: 'tooth', t, x0: p.x, y0: p.y }; react('surprised', 99); }
    }
  }
  if (id === 'tweezers') {
    const f = S.food.find((q) => !q.out && Math.hypot(q.x - p.x, q.y - p.y) < 75);
    if (f) { S.grab = { kind: 'food', f, dx: f.x - p.x, dy: f.y - p.y }; csfx.click(); }
  }
  if (id === 'newtooth') {
    const t = S.teeth.find((q) => q.missing && Math.hypot(toothCenter(q).x - p.x, toothCenter(q).y - p.y) < 110);
    if (t) {
      t.missing = false; t.newType = S.opt.newtooth; t.plaque = []; t.tartar = []; t.stain = 0; t.pop = 1;
      csfx.pop(); csfx.sparkle();
      const c = toothCenter(t); S.fx.burst(c.x, c.y, 'spark', 14, { speed: 220, size: 20, colors: ['#fff59d', '#ffffff', '#ffd54f'] });
      checkProgress();
    } else if (S.teeth.some((q) => q.missing)) sayOnce('Ponlo en el hueco');
    else sayOnce('No hay ningún hueco');
  }
  if (id === 'brackets') {
    const t = toothAt(p, 10, (q) => !q.missing);
    if (t) {
      t.bracket = S.opt.brackets; csfx.click(); csfx.pop();
      if (t.needBrace) { const c = toothCenter(t); S.fx.burst(c.x, c.y, 'star', 4, { speed: 120, size: 14 }); }
      checkProgress();
    }
  }
  if (id === 'gem') {
    const t = toothAt(p, 6, (q) => !q.missing);
    if (t) {
      const l = toLocal(t, p);
      t.gem = { v: S.opt.gem, x: Math.max(-t.w * 0.25, Math.min(t.w * 0.25, l.x)), y: Math.max(t.h * 0.3, Math.min(t.h * 0.75, l.y)) };
      csfx.sparkle(); S.fx.burst(p.x, p.y, 'spark', 6, { speed: 120, size: 14 });
      if (S.allDone) react('happy', 999); else react('happy', 1);
    }
  }
  if (id === 'spray') {
    for (const gm of S.germs) if (gm.hp > 0) { const w = germPos(gm); if (Math.hypot(w.x - p.x, w.y - p.y) < 80) gm.hp -= 0.6; }
  }
  move(p, 0);
}

function move(p, d) {
  S.ptr = p;
  if (!S.open || S.open < 1) return;
  const id = S.tool; if (!id) return;
  const now = performance.now();
  const snd = (fn, gap) => { if (now - S.lastSnd > gap) { S.lastSnd = now; fn(); } };
  const T = S.teeth;
  if (id === 'brush') {
    let any = false;
    for (const t of T) {
      for (const s of t.plaque) {
        if (s.a <= 0) continue;
        const w = toWorld(t, s.x, s.y);
        if (Math.hypot(w.x - p.x, w.y - p.y) < 70 + s.r) { s.a = Math.max(0, s.a - d * 0.0075); any = true; }
      }
      if (Math.hypot(toothCenter(t).x - p.x, toothCenter(t).y - p.y) < 90) { t.stain = Math.max(0, t.stain - d * 0.0006); any = true; }
    }
    S.brushAcc = (S.brushAcc || 0) + d;
    if (S.brushAcc > 30 && inMouth(p) && (any || S.foam.length < 25)) {
      S.brushAcc = 0;
      const pc = PASTES.find((x) => x.id === S.opt.paste).c;
      if (S.foam.length < 70) S.foam.push({ x: p.x + rnd(-30, 30), y: p.y + rnd(-30, 30), r: rnd(18, 30), a: 1, seed: Math.random() * 6, c: pc === 'rainbow' ? RAINBOW[Math.floor(Math.random() * 5)] : pc });
      S.fx.add({ x: p.x, y: p.y, vx: rnd(-60, 60), vy: rnd(-90, -30), kind: 'bubble', size: rnd(6, 12), life: 0.9 });
    }
    if (d > 2) snd(csfx.brush, 110);
    if (any && Math.random() < 0.02) talk('¡Cosquillas!', 1.2);
  }
  if (id === 'scaler') {
    for (const t of T) for (const s of t.tartar) {
      if (s.hp <= 0) continue;
      const w = toWorld(t, s.x, s.y);
      if (Math.hypot(w.x - p.x, w.y - p.y) < 45 + s.r) {
        s.hp = Math.max(0, s.hp - d * 0.0085);
        if (Math.random() < 0.25) S.fx.add({ x: w.x, y: w.y, vx: rnd(-120, 120), vy: rnd(-160, -40), g: 700, kind: 'chip', size: rnd(6, 11), color: '#b8925a', life: 0.8, vr: 10 });
        if (d > 2) snd(csfx.scrape, 70);
      }
    }
  }
  if (id === 'gel') {
    for (const t of T) {
      if (!t.rotten || t.rotten.numb >= 1) continue;
      const g0 = toWorld(t, 0, -4);
      if (Math.hypot(g0.x - p.x, g0.y - p.y) < 95 || Math.hypot(toothCenter(t).x - p.x, toothCenter(t).y - p.y) < 80) {
        t.rotten.numb = Math.min(1, t.rotten.numb + d * 0.006 + 0.004);
        if (Math.random() < 0.3) S.fx.add({ x: p.x, y: p.y, vx: rnd(-30, 30), vy: rnd(-30, 30), kind: 'mist', size: 14, color: 'rgba(100,181,246,0.35)', life: 0.6 });
        if (t.rotten.numb >= 1) { csfx.sparkle(); react('happy', 1.6); talk('¡Ya no me duele!', 2); S.tray.hint('pliers'); }
        else snd(csfx.squish, 160);
      }
    }
  }
  if (id === 'whiten') {
    for (const t of T) {
      if (t.stain <= 0) continue;
      if (Math.hypot(toothCenter(t).x - p.x, toothCenter(t).y - p.y) < 75) {
        t.stain = Math.max(0, t.stain - d * 0.008 - 0.004);
        if (Math.random() < 0.25) S.fx.add({ x: p.x + rnd(-20, 20), y: p.y + rnd(-20, 20), kind: 'spark', size: rnd(8, 16), life: 0.6, color: '#ffffff' });
        if (t.stain === 0) csfx.sparkle();
      }
    }
  }
  if (id === 'scraper') {
    for (const sp of S.tongue) {
      if (sp.a <= 0) continue;
      if (Math.hypot(sp.x - p.x, sp.y - p.y) < 55 + sp.r) {
        sp.a = Math.max(0, sp.a - d * 0.009 - 0.004);
        if (Math.random() < 0.25) S.fx.add({ x: sp.x, y: sp.y, vx: rnd(-60, 60), vy: rnd(-120, -40), g: 600, kind: 'chip', size: rnd(5, 9), color: '#fff8e1', life: 0.6, vr: 8 });
        if (d > 2) snd(csfx.brush, 120);
        if (sp.a === 0 && Math.random() < 0.3) talk('¡Je, je, cosquillas!', 1.2);
      }
    }
  }
  if (id === 'floss') {
    for (const b of S.bits) {
      if (b.hp <= 0) continue;
      if (Math.hypot(b.x - p.x, b.y - p.y) < 55) {
        b.hp -= d * 0.02 + 0.03;
        if (b.hp <= 0) { csfx.pop(); S.fx.add({ x: b.x, y: b.y, vx: rnd(-80, 80), vy: -200, g: 900, kind: 'chip', size: 10, color: b.c, life: 1, vr: 8 }); }
      }
    }
  }
  if (S.grab?.kind === 'food') {
    const f = S.grab.f; f.x = p.x + S.grab.dx; f.y = p.y + S.grab.dy;
    if (!f.pulled && Math.hypot(f.x - f.x0, f.y - f.y0) > 80) { f.pulled = true; csfx.pop(); }
  }
  if (S.grab?.kind === 'tooth') {
    const t = S.grab.t; const c0 = toothCenter({ ...t, off: { x: 0, y: 0 } });
    const dx = p.x - c0.x; const dy = p.y - c0.y; const L = Math.hypot(dx, dy);
    if (!t.out) {
      const k = Math.min(1, L / 170) * 0.22;
      t.off = { x: dx * k, y: dy * k };
      t.rotten.pull = Math.min(1, L / 170);
      if (d > 2) snd(() => sfx.wrong(), 260);
      if (L > 170) {
        t.out = true; csfx.pull(); react('surprised', 1.4);
        S.flying.push({ kind: 'tooth', t: { ...t, off: { x: 0, y: 0 }, crook: 0 }, x: p.x, y: p.y, vx: 0, vy: 0, rot: 0, held: true });
        S.pulled += 1;
        t.missing = true; t.rotten = null; t.off = { x: 0, y: 0 }; t.out = false; t.plaque = []; t.tartar = []; t.gem = null; t.bracket = null; t.stain = 0;
        S.grab = { kind: 'fly', f: S.flying[S.flying.length - 1] };
        talk('¡Fuera muela!', 1.6);
        S.fx.burst(c0.x, c0.y, 'star', 6, { speed: 180, size: 16 });
      }
    }
  }
  if (S.grab?.kind === 'fly') { S.grab.f.x = p.x; S.grab.f.y = p.y; }
}

function up() {
  const gr = S.grab; S.grab = null;
  if (gr?.kind === 'food') {
    const f = gr.f;
    if (f.pulled) { f.out = true; S.flying.push({ kind: 'food', f, x: f.x, y: f.y, vx: rnd(-80, 80), vy: -120, rot: f.rot }); csfx.done(); checkProgress(); }
    else { f.x = f.x0; f.y = f.y0; }
  }
  if (gr?.kind === 'tooth') { gr.t.off = { x: 0, y: 0 }; gr.t.rotten && (gr.t.rotten.pull = 0); react(S.allDone ? 'happy' : 'normal', 0.3); }
  if (gr?.kind === 'fly') { gr.f.held = false; gr.f.vy = -150; gr.f.vx = rnd(-60, 60); checkProgress(); }
  loopStop();
}

// ---------------------------------------------------------------- tiempo
function germPos(gm) { return toWorld(gm.t, gm.lx, gm.ly); }
function update(dt, t) {
  S.t = t;
  S.curStep = step();
  S.guide.setChips(S.probs.filter((p) => p !== 'xray').map((p) => ({ emoji: PROBLEMS[p].emoji, done: S.solved.has(p) })));
  S.guide.update(dt, S.curStep, S.tool, S.stage?.down);
  if (S.diff === 'peque' && S.open >= 1 && !S.allDone && !S.mouse && !S.stage?.down) {
    const nt = nextTool();
    if (nt && nt !== S.tool && (performance.now() - (S.stage.touchT || 0)) / 1000 > 0.9) pickTool(nt);
  }
  if (S.wave != null) {
    const w0 = S.wave; S.wave += dt * 1100;
    for (const tt of S.teeth) { const c = toothCenter(tt); if (c.x >= w0 && c.x < S.wave && !tt.missing) { S.fx.add({ x: c.x, y: c.y, kind: 'spark', size: 34, life: 0.45, color: '#ffffff' }); if (tt.row === 'up') sfx.pop(Math.floor((c.x - 100) / 100)); } }
    if (S.wave > CX + RX + 80) S.wave = null;
  }
  if (S.mouse) {
    const m = S.mouse; m.t += dt;
    if (m.t > 2.6 && !m.coin) { m.coin = true; csfx.sparkle(); sfx.good(); }
    if (m.t > 6.2 && !m.end) { m.end = true; endGame(); }
  }
  if (S.open > 0 && S.open < 1) S.open = Math.min(1, S.open + dt * 1.8);
  if (S.exprT > 0) { S.exprT -= dt; if (S.exprT <= 0) S.expr = S.allDone ? 'happy' : (S.solved.size ? 'normal' : 'worried'); }
  if (S.sayT > 0) S.sayT -= dt;
  S.fx.update(dt);
  const stage = S.stage; const p = S.ptr; const held = stage?.down && p && S.open >= 1;
  const id = S.tool;
  // herramientas que funcionan mientras se mantienen
  let loop = null;
  if (held && id === 'water' && inMouth(p, 40)) {
    loop = 'hiss';
    for (let i = 0; i < 3; i++) S.fx.add({ x: p.x, y: p.y, vx: rnd(-140, 140), vy: rnd(60, 260), kind: 'drop', size: rnd(5, 9), life: 0.5, g: 400 });
    S.water = Math.min(1, S.water + dt * 0.14);
    for (const f of S.foam) if (Math.hypot(f.x - p.x, f.y - p.y) < 130) f.a -= dt * 2.4;
  }
  if (held && id === 'suction' && inMouth(p, 40)) {
    loop = 'suck';
    S.water = Math.max(0, S.water - dt * (p.y > CY + 60 ? 0.6 : 0.35));
    for (const f of S.foam) if (Math.hypot(f.x - p.x, f.y - p.y) < 90) f.a -= dt * 2.5;
    if (Math.random() < 0.5) { const a = Math.random() * 6; S.fx.add({ x: p.x + Math.cos(a) * 80, y: p.y + Math.sin(a) * 80, vx: -Math.cos(a) * 200, vy: -Math.sin(a) * 200, kind: 'drop', size: 6, life: 0.38 }); }
  }
  if (held && id === 'drill') {
    const tt = toothAt(p, 20, (q) => !q.missing);
    if (tt) {
      loop = 'drill';
      const c = tt.cavity;
      if (c && c.stage === 'dirty') {
        const w = toWorld(tt, c.x, c.y);
        if (Math.hypot(w.x - p.x, w.y - p.y) < 70) {
          c.dirt -= dt * 0.6;
          if (Math.random() < 0.6) S.fx.add({ x: w.x, y: w.y, vx: rnd(-160, 160), vy: rnd(-160, 60), kind: 'chip', size: rnd(4, 8), color: Math.random() < 0.5 ? '#5d4037' : '#9e9e9e', life: 0.5, g: 500 });
          if (Math.random() < 0.01) react('pain', 0.6);
          if (c.dirt <= 0) { c.stage = 'clean'; csfx.pop(); talk('¡Agujero limpio!', 1.6); S.tray.hint('fill'); }
        }
      } else if (Math.random() < 0.3) S.fx.add({ x: p.x, y: p.y, vx: rnd(-100, 100), vy: rnd(-100, 100), kind: 'spark', size: 6, life: 0.2, color: '#ffffff' });
    }
  }
  if (held && id === 'fill') {
    for (const tt of S.teeth) {
      const c = tt.cavity;
      if (!c || c.stage !== 'clean') continue;
      const w = toWorld(tt, c.x, c.y);
      if (Math.hypot(w.x - p.x, w.y - p.y) < 75) {
        c.fill += dt * 0.75; c.color = S.opt.fill;
        if (Math.random() < 0.08) csfx.squish();
        if (c.fill >= 1) { c.fill = 1; c.stage = 'filled'; csfx.pop(); talk('¡Ahora la luz!', 1.6); S.tray.hint('uv'); }
      }
    }
  }
  if (held && id === 'uv') {
    loop = 'uv';
    for (const tt of S.teeth) {
      const c = tt.cavity;
      if (!c || c.stage !== 'filled') continue;
      const w = toWorld(tt, c.x, c.y);
      if (Math.hypot(w.x - p.x, w.y - p.y) < 95) {
        c.hard += dt * 0.9;
        if (Math.random() < 0.2) S.fx.add({ x: w.x + rnd(-20, 20), y: w.y + rnd(-20, 20), kind: 'spark', size: 10, life: 0.5, color: '#b3e5fc' });
        if (c.hard >= 1) { c.stage = 'hard'; csfx.sparkle(); S.fx.burst(w.x, w.y, 'spark', 10, { speed: 160, size: 16, colors: ['#ffffff', '#b3e5fc'] }); checkProgress(); }
      }
    }
  }
  if (held && id === 'mint' && inMouth(p, 80)) {
    loop = 'hiss';
    S.breath = Math.max(0, S.breath - dt * 0.5);
    for (let i = 0; i < 2; i++) S.fx.add({ x: p.x, y: p.y, vx: rnd(-200, 200), vy: rnd(-200, 100), kind: 'mist', size: rnd(14, 24), color: 'rgba(165,214,167,0.45)', life: 0.8 });
    if (S.breath === 0 && !S.solved.has('breath')) talk('¡Qué fresquito!', 1.6);
  }
  if (held && id === 'spray') {
    loop = 'hiss';
    for (let i = 0; i < 2; i++) S.fx.add({ x: p.x, y: p.y, vx: rnd(-160, 160), vy: rnd(-160, 160), kind: 'mist', size: rnd(10, 18), color: 'rgba(178,235,242,0.5)', life: 0.5 });
    for (const gm of S.germs) if (gm.hp > 0) { const w = germPos(gm); if (Math.hypot(w.x - p.x, w.y - p.y) < 85) gm.hp -= dt * 3; }
  }
  if (held && id === 'xray') {
    for (const tt of S.teeth) {
      const c = tt.cavity;
      if (!c || c.stage !== 'hidden') continue;
      const w = toWorld(tt, c.x, c.y);
      if (Math.hypot(w.x - p.x, w.y - p.y) < 120) {
        c.found = (c.found || 0) + dt;
        if (c.found > 0.5) { c.stage = 'dirty'; csfx.beep(); talk('¡Una caries escondida!', 2); S.fx.burst(w.x, w.y, 'star', 6, { speed: 140, size: 14, color: '#ff5252' }); }
      }
    }
  }
  if (loop) loopStart(loop); else if (!stage?.down || !['water', 'suction', 'drill', 'uv', 'mint', 'spray'].includes(id)) loopStop(); else loopStop();
  // espuma y agua
  S.foam = S.foam.filter((f) => f.a > 0);
  // bichitos
  for (const gm of S.germs) {
    if (gm.hp <= 0) {
      if (!gm.dead) { gm.dead = 1; const w = germPos(gm); csfx.poof(); S.fx.burst(w.x, w.y, 'spark', 8, { speed: 160, size: 14, colors: [gm.c, '#ffffff'] }); checkProgress(); }
      continue;
    }
    gm.lx += gm.vx * dt; gm.ly += gm.vy * dt;
    if (Math.abs(gm.lx) > gm.t.w * 0.32) gm.vx *= -1;
    if (gm.ly < gm.t.h * 0.25 || gm.ly > gm.t.h * 0.85) gm.vy *= -1;
    if (Math.random() < 0.01) { gm.vx = rnd(-40, 40); gm.vy = rnd(-40, 40); }
  }
  // cosas que caen
  for (const f of S.flying) {
    if (f.held) continue;
    f.vy += 1400 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 4;
  }
  S.flying = S.flying.filter((f) => f.held || f.y < 1400);
  // dientes que se enderezan con el aparato
  for (const tt of S.teeth) {
    if (tt.needBrace && tt.bracket && tt.crook) {
      tt.crook *= Math.pow(0.15, dt); tt.off.x *= Math.pow(0.15, dt); tt.off.y *= Math.pow(0.15, dt);
      if (Math.abs(tt.crook) < 0.003) { tt.crook = 0; tt.off = { x: 0, y: 0 }; }
    }
    if (tt.pop) tt.pop = Math.max(0, tt.pop - dt * 2);
    if (tt.rotten?.shake) tt.rotten.shake = Math.max(0, tt.rotten.shake - dt);
  }
  // comprobar lo que se hace manteniendo (agua, aspirador, menta, plaquita)
  S.checkT = (S.checkT || 0) + dt;
  if (S.checkT > 0.25) { S.checkT = 0; checkProgress(); S.tray.hint(stage?.down ? null : nextTool()); }
  // pista con la mano si no se toca nada en un rato
  S.idle += dt;
}

// ---------------------------------------------------------------- dibujo
function draw(g, t) {
  const P = S.P; const v = S.stage.view;
  // cara
  const fur = g.createRadialGradient(500, 300, 100, 500, 420, 900);
  fur.addColorStop(0, shade(P.fur, 1.06)); fur.addColorStop(1, shade(P.fur, 0.86));
  g.fillStyle = fur; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  if (P.kind === 'lion') {
    g.fillStyle = P.mane;
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const y = -100 + i * 120; ell(g, 500 + sx * 720, y, 220, 90, sx * 0.4); g.fill(); }
  }
  if (P.kind === 'unicorn') P.mane.forEach((c, i) => { g.fillStyle = c; ell(g, -120 + i * 30, 80 + i * 110, 200, 70, 0.6); g.fill(); });
  if (P.kind === 'monster') { g.fillStyle = P.spots; for (const [x, y, r] of [[120, 160, 40], [880, 120, 30], [930, 380, 45], [60, 420, 28]]) { ell(g, x, y, r, r); g.fill(); } }
  if (P.kind === 'cat') { g.strokeStyle = P.stripes; g.lineWidth = 26; g.lineCap = 'round'; for (const x of [420, 500, 580]) { g.beginPath(); g.moveTo(x, v.y0 - 10); g.lineTo(x, -20); g.stroke(); } }
  // frente: orejas, cuerno... (se ve en vertical)
  drawTop(g, P, t);
  // babero
  drawBib(g, P, v);
  // hocico
  g.fillStyle = P.fur2;
  ell(g, 500, 520, P.kind === 'hippo' ? 560 : 520, 330); g.fill();
  // ojos y nariz
  const look = S.ptr ? { x: (S.ptr.x - 500) / 500, y: (S.ptr.y - 300) / 400 } : { x: Math.sin(t * 0.6) * 0.4, y: 0.3 };
  drawEyes(g, P, 500, 60, 470, S.expr, t, look);
  g.fillStyle = S.expr === 'pain' ? 'rgba(244,67,54,0.4)' : 'rgba(255,120,150,0.3)';
  for (const s of [-1, 1]) { ell(g, 500 + s * 380, 250, 90, 50); g.fill(); }
  g.fillStyle = P.nose;
  if (['hippo', 'croc', 'dino'].includes(P.kind)) { for (const s of [-1, 1]) { ell(g, 500 + s * 70, 190, 26, 18); g.fill(); } }
  else { g.beginPath(); g.moveTo(440, 160); g.quadraticCurveTo(500, 145, 560, 160); g.quadraticCurveTo(500, 225, 440, 160); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; ell(g, 480, 165, 16, 8); g.fill(); }
  if (['cat', 'bunny', 'lion'].includes(P.kind)) {
    g.strokeStyle = 'rgba(80,60,60,0.35)'; g.lineWidth = 6; g.lineCap = 'round';
    for (const s of [-1, 1]) for (const d of [-26, 14]) { g.beginPath(); g.moveTo(500 + s * 420, 360 + d); g.lineTo(500 + s * 640, 330 + d * 1.8); g.stroke(); }
  }
  drawMouth(g, t);
  // bocadillo
  if (S.sayT > 0 && S.say) bubble(g, 790, 238, S.say, 1.1, S.stage.view);
  S.fx.draw(g);
  // cosas que vuelan
  for (const f of S.flying) {
    g.save(); g.translate(f.x, f.y); g.rotate(f.rot || 0);
    if (f.kind === 'tooth') { g.translate(0, -f.t.h / 2); drawToothShape(g, { ...f.t, rotten: { numb: 0 } }, t); }
    else drawFood(g, { ...f.f, x: 0, y: 0, rot: 0 });
    g.restore();
  }
  S.guide.draw(g, t, S.curStep);
  drawCursor(g, t);
  if (S.mouse) { drawMouseScene(g, t); voiceTick(); }
}

// ---------------------------------------------------------------- Ratoncito Pérez
function drawMouseScene(g, t) {
  const v = S.stage.view; const m = S.mouse; const P = S.P;
  const fade = Math.min(1, m.t / 0.6) * (m.t > 5.6 ? Math.max(0, 1 - (m.t - 5.6) / 0.6) : 1);
  g.save();
  g.globalAlpha = fade;
  const sky = g.createLinearGradient(0, v.y0, 0, v.y1);
  sky.addColorStop(0, '#0d1b4c'); sky.addColorStop(1, '#2a3f8f');
  g.fillStyle = sky; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  // la escena se ajusta a la pantalla
  const cx = (v.x0 + v.x1) / 2; const cy = (v.y0 + v.y1) / 2;
  const k = Math.min((v.x1 - v.x0) / 760, (v.y1 - v.y0) / 700);
  g.translate(cx, cy); g.scale(k, k); g.translate(-500, -460);
  const edge = 500 + (v.x1 - cx) / k;
  // ventana con luna y estrellas
  g.fillStyle = '#16245e'; rrect(g, 150, 60, 230, 200, 20); g.fill(); g.strokeStyle = '#8d6e63'; g.lineWidth = 14; g.stroke();
  g.fillStyle = '#fff59d'; ell(g, 300, 130, 40, 40); g.fill(); g.fillStyle = '#16245e'; ell(g, 318, 118, 36, 36); g.fill();
  for (let i = 0; i < 18; i++) { const x = 120 + ((i * 137) % 760); const y = 40 + ((i * 89) % 260); drawStar(g, x, y, 4 + (i % 3) * 2 + Math.sin(t * 3 + i) * 1.5, '#fff9c4'); }
  // cama
  g.fillStyle = '#8d6e63'; rrect(g, 210, 330, 580, 220, 40); g.fill();
  g.fillStyle = '#a1887f'; rrect(g, 240, 360, 520, 160, 30); g.fill();
  g.fillStyle = '#ffffff'; ell(g, 500, 500, 230, 70); g.fill();
  drawHead(g, P, 500, 440, 105, { expr: 'sleepy', mouth: 'sleepy', t });
  g.fillStyle = P.shirt; rrect(g, 170, 520, 660, 330, 50); g.fill();
  g.fillStyle = shade(P.shirt, 1.15); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { drawStar(g, 240 + i * 130, 600 + j * 90, 14, shade(P.shirt, 1.25)); }
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '900 54px ui-rounded, system-ui, sans-serif';
  for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; g.globalAlpha = fade * (1 - k); g.fillText('z', 600 + k * 120 + i * 10, 360 - k * 160); }
  g.globalAlpha = fade;
  // diente bajo la almohada / moneda
  const TX = 660; const TY = 520;
  if (!m.coin) { g.save(); g.translate(TX, TY); g.scale(0.5, 0.5); drawToothShape(g, { w: 60, h: 70, pointy: false, canine: false, newType: null, plaque: [], tartar: [], stain: 0 }, 0); g.restore(); }
  else {
    const gl = g.createRadialGradient(TX - 6, TY + 14, 2, TX, TY + 20, 26); gl.addColorStop(0, '#fff8e1'); gl.addColorStop(1, '#ffb300');
    g.fillStyle = gl; ell(g, TX, TY + 20, 26, 26); g.fill(); g.strokeStyle = '#ff8f00'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#ff8f00'; g.font = '900 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', TX, TY + 21);
    if (Math.sin(t * 6) > 0.3) drawSpark(g, TX + 18, TY + 4, 12, '#ffffff');
  }
  // el ratón: entra, coge el diente, deja la moneda y se va
  let x; const walkIn = Math.min(1, Math.max(0, (m.t - 0.8) / 1.6)); const walkOut = Math.max(0, (m.t - 3.4) / 1.8);
  x = edge + 160 - (edge + 160 - (TX + 90)) * (1 - (1 - walkIn) ** 2) + walkOut * walkOut * (edge + 260 - TX);
  const moving = (walkIn > 0 && walkIn < 1) || walkOut > 0;
  g.save(); g.translate(x, TY - 10 - (moving ? Math.abs(Math.sin(t * 12)) * 14 : 0)); g.scale(1.7, 1.7);
  drawRatoncito(g, 0, 0, t, m.coin, walkOut > 0);
  g.restore();
  if (m.t > 2.4 && m.t < 5.4) bubble(g, Math.min(x, 700), TY - 140, '¡Gracias por el diente!', 1.1, { x0: 120, x1: 880 });
  g.restore();
}
function drawRatoncito(g, x, y, t, hasTooth, back) {
  g.save(); g.translate(x, y); if (back) g.scale(-1, 1);
  // cola
  g.strokeStyle = '#f8bbd0'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(40, 10); g.quadraticCurveTo(90, 20 + Math.sin(t * 6) * 10, 100, -30); g.stroke();
  // cuerpo
  g.fillStyle = '#9e9e9e'; ell(g, 10, 6, 48, 36); g.fill();
  g.fillStyle = '#bdbdbd'; ell(g, 0, 14, 28, 22); g.fill();
  // patitas
  g.fillStyle = '#f8bbd0'; ell(g, -14, 40, 10, 6); g.fill(); ell(g, 26, 40, 10, 6); g.fill();
  // cabeza
  g.fillStyle = '#9e9e9e'; ell(g, -40, -24, 32, 28); g.fill();
  for (const [ex, ey] of [[-30, -56], [-62, -50]]) { g.fillStyle = '#9e9e9e'; ell(g, ex, ey, 20, 20); g.fill(); g.fillStyle = '#f8bbd0'; ell(g, ex, ey, 12, 12); g.fill(); }
  g.fillStyle = '#ec407a'; ell(g, -72, -18, 7, 6); g.fill();
  g.fillStyle = '#212121'; ell(g, -50, -30, 5, 6); g.fill(); g.fillStyle = '#fff'; ell(g, -51, -32, 2, 2); g.fill();
  // gafitas doradas
  g.strokeStyle = '#ffb300'; g.lineWidth = 3; ell(g, -50, -29, 11, 11); g.stroke();
  g.strokeStyle = 'rgba(80,60,60,0.5)'; g.lineWidth = 2; for (const d of [-4, 4]) { g.beginPath(); g.moveTo(-70, -16 + d); g.lineTo(-96, -20 + d * 2); g.stroke(); }
  // lazo rojo
  g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(-22, -2); g.lineTo(-36, -12); g.lineTo(-36, 8); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-22, -2); g.lineTo(-8, -12); g.lineTo(-8, 8); g.closePath(); g.fill();
  // diente en la mano
  if (hasTooth) { g.save(); g.translate(-34, 22); g.scale(0.35, 0.35); drawToothShape(g, { w: 60, h: 70, pointy: false, canine: false, newType: null, plaque: [], tartar: [], stain: 0 }, 0); g.restore(); }
  g.restore();
}

function drawTop(g, P, t) {
  const k = P.kind;
  if (k === 'bear' || k === 'panda' || k === 'lion' || k === 'hippo') {
    for (const sx of [-1, 1]) {
      g.fillStyle = k === 'panda' ? P.ear : shade(P.fur, 0.95); ell(g, 500 + sx * 440, -300, 170, 170); g.fill();
      if (k !== 'panda') { g.fillStyle = P.inner; ell(g, 500 + sx * 440, -290, 100, 100); g.fill(); }
    }
  }
  if (k === 'bunny') for (const sx of [-1, 1]) { g.save(); g.translate(500 + sx * 200, -330); g.rotate(sx * 0.15 + Math.sin(t * 2 + sx) * 0.04); g.fillStyle = P.fur; ell(g, 0, -150, 120, 330); g.fill(); g.fillStyle = P.inner; ell(g, 0, -130, 60, 250); g.fill(); g.restore(); }
  if (k === 'cat' || k === 'unicorn') for (const sx of [-1, 1]) { g.fillStyle = shade(P.fur, 0.97); g.beginPath(); g.moveTo(500 + sx * 160, -200); g.lineTo(500 + sx * 470, -560); g.lineTo(500 + sx * 560, -120); g.closePath(); g.fill(); g.fillStyle = P.inner; g.beginPath(); g.moveTo(500 + sx * 240, -210); g.lineTo(500 + sx * 455, -470); g.lineTo(500 + sx * 500, -170); g.closePath(); g.fill(); }
  if (k === 'unicorn') {
    const gr = g.createLinearGradient(440, -150, 560, -520); gr.addColorStop(0, '#ffd54f'); gr.addColorStop(1, '#fff8e1');
    g.fillStyle = gr; g.beginPath(); g.moveTo(420, -150); g.lineTo(500, -560); g.lineTo(580, -150); g.closePath(); g.fill();
    P.mane.forEach((c, i) => { g.fillStyle = c; ell(g, 300 + i * 90, -160 + (i % 2) * 40, 120, 70, 0.4); g.fill(); });
  }
  if (k === 'dino') { g.fillStyle = P.spikes; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(500 + i * 170 - 70, -150 + Math.abs(i) * 40); g.lineTo(500 + i * 170, -330 + Math.abs(i) * 50); g.lineTo(500 + i * 170 + 70, -150 + Math.abs(i) * 40); g.closePath(); g.fill(); } }
  if (k === 'monster') for (const sx of [-1, 1]) { g.fillStyle = P.horn; g.beginPath(); g.moveTo(500 + sx * 200, -120); g.quadraticCurveTo(500 + sx * 330, -480, 500 + sx * 470, -470); g.quadraticCurveTo(500 + sx * 400, -280, 500 + sx * 360, -100); g.closePath(); g.fill(); }
  if (k === 'croc') for (const sx of [-1, 1]) { g.fillStyle = shade(P.fur, 0.9); ell(g, 500 + sx * 250, -210, 150, 130); g.fill(); }
}

function drawBib(g, P, v) {
  if (v.y1 < 820) return;
  g.fillStyle = P.shirt; rrect(g, 60, 860, 880, 500, 120); g.fill();
  g.fillStyle = '#b3e5fc'; rrect(g, 120, 890, 760, 520, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4;
  for (let y = 930; y < 1400; y += 36) { g.beginPath(); g.moveTo(140, y); g.lineTo(860, y); g.stroke(); }
  g.strokeStyle = '#4fc3f7'; g.lineWidth = 8; rrect(g, 120, 890, 760, 520, 40); g.stroke();
  // cadenita con pinzas
  g.strokeStyle = '#b0bec5'; g.lineWidth = 7; g.setLineDash([12, 8]);
  g.beginPath(); g.moveTo(170, 910); g.quadraticCurveTo(300, 820, 500, 830); g.quadraticCurveTo(700, 820, 830, 910); g.stroke(); g.setLineDash([]);
  for (const x of [170, 830]) { g.fillStyle = '#90a4ae'; rrect(g, x - 22, 896, 44, 34, 8); g.fill(); g.fillStyle = '#cfd8dc'; rrect(g, x - 14, 902, 28, 12, 4); g.fill(); }
  drawSpark(g, 760, 1000, 22, '#ffffff'); drawGem(g, 250, 1010, 26, 'estrella');
}

function drawMouth(g, t) {
  const P = S.P; const k = S.open ? (S.open < 1 ? 1 - (1 - S.open) ** 3 : 1) : 0.03;
  const ry = RY * Math.max(0.03, k);
  // labios
  g.fillStyle = shade(P.lip, 0.95);
  ell(g, CX, CY, RX + 30, ry + 26); g.fill();
  g.save();
  ell(g, CX, CY, RX, ry); g.clip();
  // interior
  const ins = g.createRadialGradient(CX, CY - 20, 30, CX, CY, RX);
  ins.addColorStop(0, '#3a0d16'); ins.addColorStop(0.6, '#6e1f2b'); ins.addColorStop(1, '#a3384a');
  g.fillStyle = ins; g.fillRect(CX - RX, CY - RY, RX * 2, RY * 2);
  // campanilla
  g.fillStyle = '#d65a6f'; g.beginPath(); g.moveTo(CX - 24, CY - 170); g.quadraticCurveTo(CX - 26, CY - 90, CX, CY - 80); g.quadraticCurveTo(CX + 26, CY - 90, CX + 24, CY - 170); g.fill();
  // lengua
  const tg = g.createLinearGradient(0, CY + 90, 0, CY + 270);
  tg.addColorStop(0, '#ff8fa3'); tg.addColorStop(1, '#e05a78');
  g.fillStyle = tg; ell(g, CX, CY + 205, 270, 145); g.fill();
  g.strokeStyle = 'rgba(160,40,70,0.35)'; g.lineWidth = 8; g.beginPath(); g.moveTo(CX, CY + 95); g.quadraticCurveTo(CX + 6, CY + 160, CX, CY + 230); g.stroke();
  // lengua sucia (capa blanca)
  for (const sp of S.tongue) {
    if (sp.a <= 0.02) continue;
    g.fillStyle = `rgba(250,246,230,${0.9 * sp.a})`;
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const r = sp.r * (0.75 + 0.25 * Math.sin(sp.seed + i * 2.1)) * (0.5 + 0.5 * sp.a); g.lineTo(sp.x + Math.cos(a) * r, sp.y + Math.sin(a) * r * 0.7); } g.fill();
    g.fillStyle = `rgba(205,220,57,${0.25 * sp.a})`; ell(g, sp.x + sp.r * 0.2, sp.y, sp.r * 0.4, sp.r * 0.25); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.25)'; ell(g, CX - 90, CY + 120, 70, 22, -0.2); g.fill();
  // mal aliento (sale de la garganta)
  if (S.breath > 0) {
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.35 + i / 6) % 1;
      const x = CX + Math.sin(t * 1.3 + i * 2) * 80 + (i - 2.5) * 40; const y = CY + 20 - ph * 220;
      g.fillStyle = `rgba(139,195,74,${0.42 * S.breath * Math.sin(ph * Math.PI)})`;
      ell(g, x, y, 60 + ph * 60, 40 + ph * 40); g.fill();
    }
  }
  // encías
  g.lineWidth = 64;
  const gum = (row, numb) => {
    g.strokeStyle = '#f07c98';
    g.beginPath();
    if (row === 'up') g.ellipse(CX, CY, RX, RY, 0, Math.PI * 1.02, Math.PI * 1.98); else g.ellipse(CX, CY, RX, RY, 0, Math.PI * 0.02, Math.PI * 0.98);
    g.stroke();
    void numb;
  };
  gum('up'); gum('down');
  g.lineWidth = 6; g.strokeStyle = 'rgba(190,60,90,0.35)';
  g.beginPath(); g.ellipse(CX, CY, RX - 33, RY - 33, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  g.beginPath(); g.ellipse(CX, CY, RX - 33, RY - 33, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
  // encía dormida (gel) azulada
  for (const tt of S.teeth) {
    if (tt.rotten && tt.rotten.numb > 0) { const p = toWorld(tt, 0, -6); g.fillStyle = `rgba(100,181,246,${0.55 * tt.rotten.numb})`; ell(g, p.x, p.y, tt.w * 0.8, 26, tt.ang); g.fill(); }
  }
  // dientes
  for (const tt of S.teeth) {
    if (tt.missing) {
      const p = toWorld(tt, 0, 6); g.fillStyle = '#c94a68'; ell(g, p.x, p.y, tt.w * 0.3, 14, tt.ang); g.fill();
      if (S.tool === 'newtooth') { g.save(); g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 6); g.translate(tt.x, tt.y); g.rotate(tt.ang); g.setLineDash([10, 8]); g.strokeStyle = '#ffffff'; g.lineWidth = 5; rrect(g, -tt.w / 2, -6, tt.w, tt.h, 18); g.stroke(); g.restore(); }
      continue;
    }
    g.save();
    let wob = 0;
    if (tt.rotten) wob = Math.sin(t * 30) * 0.04 * (tt.rotten.pull || 0) + Math.sin(t * 40) * 0.08 * (tt.rotten.shake || 0);
    g.translate(tt.x + tt.off.x, tt.y + tt.off.y); g.rotate(tt.ang + tt.crook + wob);
    if (tt.pop) g.scale(1 + tt.pop * 0.15, 1 + tt.pop * 0.15);
    drawToothShape(g, tt, t);
    g.restore();
  }
  // alambre del aparato
  for (const row of ['up', 'down']) {
    const bs = S.teeth.filter((q) => q.row === row && q.bracket && !q.missing);
    if (bs.length < 2) continue;
    g.strokeStyle = '#b0bec5'; g.lineWidth = 6; g.beginPath();
    bs.forEach((q, i) => { const p = toWorld(q, 0, q.h * 0.5); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.stroke();
  }
  // restos entre los dientes
  for (const b of S.bits) {
    if (b.hp <= 0) continue;
    g.fillStyle = b.c; g.globalAlpha = Math.max(0.3, b.hp);
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const r = 11 + Math.sin(b.seed + i * 2.3) * 4; g.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r * 1.4); } g.fill();
    g.globalAlpha = 1;
  }
  for (const f of S.food) if (!f.out || (S.grab?.f === f)) drawFood(g, f);
  // bichitos
  for (const gm of S.germs) if (gm.hp > 0) drawGerm(g, germPos(gm), gm, t);
  // espuma
  for (const f of S.foam) {
    g.globalAlpha = Math.min(1, f.a);
    for (let i = 0; i < 4; i++) {
      const a = f.seed + i * 1.7; const x = f.x + Math.cos(a) * f.r * 0.6; const y = f.y + Math.sin(a) * f.r * 0.5; const r = f.r * (0.5 + 0.2 * Math.sin(a * 3));
      g.fillStyle = f.c ? mix(f.c, '#ffffff', 0.4) : 'rgba(255,255,255,0.92)'; ell(g, x, y, r, r); g.fill();
      g.strokeStyle = f.c ? shade(f.c, 0.85) : 'rgba(144,202,249,0.8)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.8)'; ell(g, x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.18); g.fill();
    }
    g.globalAlpha = 1;
  }
  // agua
  if (S.water > 0.01) {
    const top = CY + RY - S.water * 230;
    g.fillStyle = 'rgba(100,181,246,0.42)';
    g.beginPath(); g.moveTo(CX - RX, CY + RY + 10);
    for (let x = CX - RX; x <= CX + RX; x += 20) g.lineTo(x, top + Math.sin(x * 0.03 + t * 5) * 8);
    g.lineTo(CX + RX, CY + RY + 10); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 4; g.beginPath();
    for (let x = CX - RX; x <= CX + RX; x += 20) g.lineTo(x, top + Math.sin(x * 0.03 + t * 5) * 8);
    g.stroke();
  }
  // luz azul de la lámpara
  if (S.stage.down && S.tool === 'uv' && S.ptr) {
    const gr = g.createRadialGradient(S.ptr.x, S.ptr.y, 10, S.ptr.x, S.ptr.y, 130);
    gr.addColorStop(0, 'rgba(130,177,255,0.55)'); gr.addColorStop(1, 'rgba(130,177,255,0)');
    g.fillStyle = gr; ell(g, S.ptr.x, S.ptr.y, 130, 130); g.fill();
  }
  // sombra interior
  const sh = g.createRadialGradient(CX, CY, RY * 0.7, CX, CY, RX * 1.05);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,0,15,0.35)');
  g.fillStyle = sh; g.fillRect(CX - RX, CY - RY, RX * 2, RY * 2);
  g.restore();
  // brillo del labio
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 8;
  g.beginPath(); g.ellipse(CX, CY, RX + 14, ry + 12, 0, Math.PI * 1.15, Math.PI * 1.45); g.stroke();
  // rayos X: lupa
  if (S.stage.down && S.tool === 'xray' && S.ptr && S.open >= 1) drawXray(g, S.ptr, t);
}

function toothPath(g, tt) {
  const w = tt.w * 0.5; const h = tt.h;
  g.beginPath();
  g.moveTo(-w, -24);
  if (tt.pointy) {
    g.lineTo(-w * 0.96, h * 0.28);
    g.quadraticCurveTo(-w * 0.55, h * 0.78, 0, h * 1.04);
    g.quadraticCurveTo(w * 0.55, h * 0.78, w * 0.96, h * 0.28);
  } else if (tt.canine) {
    g.lineTo(-w * 0.98, h * 0.55);
    g.quadraticCurveTo(-w * 0.7, h * 0.92, 0, h * 1.02);
    g.quadraticCurveTo(w * 0.7, h * 0.92, w * 0.98, h * 0.55);
  } else {
    g.lineTo(-w * 0.98, h * 0.62);
    g.quadraticCurveTo(-w * 0.96, h, -w * 0.45, h);
    g.lineTo(w * 0.45, h);
    g.quadraticCurveTo(w * 0.96, h, w * 0.98, h * 0.62);
  }
  g.lineTo(w, -24);
  g.closePath();
}

function drawToothShape(g, tt, t) {
  const w = tt.w; const h = tt.h;
  toothPath(g, tt);
  let base = ['#efe7d6', '#fffef8'];
  if (tt.rotten) base = ['#6d5a4a', '#9c8a76'];
  if (tt.newType === 'oro') base = ['#e0a800', '#fff3b0'];
  if (tt.newType === 'diamante') base = ['#80deea', '#ffffff'];
  if (tt.newType === 'galaxia') base = ['#1a1150', '#5e35b1'];
  if (tt.newType === 'estrella') base = ['#ffb300', '#fff59d'];
  const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  gr.addColorStop(0, base[0]); gr.addColorStop(0.35, base[1]); gr.addColorStop(0.7, base[1]); gr.addColorStop(1, base[0]);
  g.fillStyle = gr; g.fill();
  g.save();
  g.clip();
  if (tt.newType === 'galaxia') {
    for (let i = 0; i < 9; i++) { const x = Math.sin(i * 7.3 + tt.i) * w * 0.4; const y = (((i * 0.37 + tt.i * 0.13) % 1)) * h; g.fillStyle = i % 3 ? '#ffffff' : '#f48fb1'; ell(g, x, y, 2 + (i % 2) * 2, 2 + (i % 2) * 2); g.fill(); }
    g.fillStyle = 'rgba(206,147,216,0.35)'; ell(g, w * 0.1, h * 0.5, w * 0.35, h * 0.15, 0.5); g.fill();
  }
  if (tt.newType === 'estrella') drawStar(g, 0, h * 0.5, Math.min(w, h) * 0.32, '#ffffff');
  if (tt.newType === 'arcoiris') {
    const rb = g.createLinearGradient(0, 0, 0, h);
    ['#ef9a9a', '#ffe082', '#a5d6a7', '#90caf9', '#ce93d8'].forEach((c, i) => rb.addColorStop(i / 4, c));
    g.fillStyle = rb; g.globalAlpha = 0.85; g.fillRect(-w, -30, w * 2, h + 40); g.globalAlpha = 1;
  }
  if (tt.newType === 'diamante') {
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-w / 2, h * 0.3); g.lineTo(0, h * 0.1); g.lineTo(w / 2, h * 0.3); g.lineTo(0, h); g.closePath(); g.moveTo(-w / 2, h * 0.3); g.lineTo(w / 2, h * 0.3); g.stroke();
  }
  // sombra junto a la encía
  const sg = g.createLinearGradient(0, -24, 0, h * 0.35);
  sg.addColorStop(0, 'rgba(160,110,90,0.35)'); sg.addColorStop(1, 'rgba(160,110,90,0)');
  g.fillStyle = sg; g.fillRect(-w, -30, w * 2, h * 0.4 + 30);
  // manchas amarillas
  if (tt.stain > 0) { g.fillStyle = `rgba(214,170,60,${0.62 * tt.stain})`; g.fillRect(-w, -30, w * 2, h + 40); }
  // placa
  for (const s of tt.plaque) {
    if (s.a <= 0.02) continue;
    g.fillStyle = `rgba(222,196,90,${0.85 * s.a})`;
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = s.r * (0.75 + 0.25 * Math.sin(s.seed + i * 1.9)) * (0.6 + 0.4 * s.a); g.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); }
    g.fill();
  }
  if (tt.rotten) {
    g.strokeStyle = '#3e2723'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-w * 0.1, h * 0.15); g.lineTo(w * 0.08, h * 0.4); g.lineTo(-w * 0.06, h * 0.6); g.lineTo(w * 0.1, h * 0.85); g.stroke();
    g.fillStyle = '#3e2723'; ell(g, w * 0.15, h * 0.62, w * 0.16, w * 0.13); g.fill();
  }
  // caries
  const c = tt.cavity;
  if (c && c.stage !== 'hidden') {
    if (c.stage === 'dirty') {
      g.fillStyle = '#2b1a12';
      g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const r = c.r * (0.8 + 0.25 * Math.sin(i * 2.7)) * (0.4 + 0.6 * Math.max(0.2, c.dirt)); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 1.1); } g.fill();
      g.fillStyle = 'rgba(80,50,30,0.35)'; ell(g, c.x, c.y, c.r * 1.4, c.r * 1.5); g.fill();
    } else {
      g.fillStyle = '#d9b3a8'; ell(g, c.x, c.y, c.r, c.r * 1.08); g.fill();
      g.fillStyle = 'rgba(120,60,50,0.4)'; ell(g, c.x, c.y + 3, c.r * 0.7, c.r * 0.75); g.fill();
      if (c.fill > 0) {
        if (c.color === 'rainbow') {
          const rb = g.createLinearGradient(c.x - c.r, 0, c.x + c.r, 0);
          ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc'].forEach((cc, i) => rb.addColorStop(i / 4, cc));
          g.fillStyle = rb;
        } else g.fillStyle = c.color || '#fffdf4';
        ell(g, c.x, c.y, c.r * Math.min(1, c.fill * 1.05), c.r * 1.08 * Math.min(1, c.fill * 1.05)); g.fill();
        if (c.stage === 'hard') { g.fillStyle = 'rgba(255,255,255,0.7)'; ell(g, c.x - c.r * 0.35, c.y - c.r * 0.35, c.r * 0.25, c.r * 0.18); g.fill(); }
        else if (c.stage === 'filled') { g.fillStyle = 'rgba(255,255,255,0.35)'; ell(g, c.x, c.y, c.r * 0.6, c.r * 0.6); g.fill(); }
      }
    }
  }
  // brillo
  g.fillStyle = 'rgba(255,255,255,0.55)'; ell(g, -w * 0.22, h * 0.42, w * 0.1, h * 0.25, -0.1); g.fill();
  g.restore();
  g.strokeStyle = tt.newType === 'oro' ? 'rgba(170,120,0,0.6)' : 'rgba(150,120,90,0.35)'; g.lineWidth = 3;
  toothPath(g, tt); g.stroke();
  // sarro (sobresale)
  for (const s of tt.tartar) {
    if (s.hp <= 0.02) continue;
    g.fillStyle = mix('#c4a265', '#8d7a3c', Math.sin(s.seed) * 0.5 + 0.5);
    g.globalAlpha = Math.min(1, s.hp * 1.4);
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const r = s.r * (0.7 + 0.35 * Math.abs(Math.sin(s.seed * 3 + i * 1.3))) * (0.5 + 0.5 * s.hp); g.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.8); }
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; ell(g, s.x - s.r * 0.25, s.y - s.r * 0.2, s.r * 0.25, s.r * 0.15); g.fill();
    g.globalAlpha = 1;
  }
  if (tt.newType && t) { const k = (t * 1.3 + tt.i * 0.37) % 2.5; if (k < 0.6) drawSpark(g, w * 0.2, h * 0.3, 16 * Math.sin((k / 0.6) * Math.PI), '#ffffff'); }
  if (tt.bracket) {
    g.fillStyle = '#cfd8dc'; rrect(g, -w * 0.22, h * 0.5 - w * 0.2, w * 0.44, w * 0.4, 6); g.fill();
    g.strokeStyle = '#90a4ae'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = tt.bracket; g.lineWidth = 6; ell(g, 0, h * 0.5, w * 0.15, w * 0.15); g.stroke();
  }
  if (tt.gem) drawGem(g, tt.gem.x, tt.gem.y, Math.min(22, w * 0.22), tt.gem.v);
}

function drawFood(g, f) {
  g.save(); g.translate(f.x, f.y); g.rotate(f.rot); const s = f.s;
  if (f.kind === 'lechuga') {
    g.fillStyle = '#7cb342'; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.5, -s * 1.1, s * 0.2, -s * 0.6); g.quadraticCurveTo(s, -s * 0.8, s, 0); g.quadraticCurveTo(s * 0.4, s * 0.9, -s * 0.2, s * 0.5); g.quadraticCurveTo(-s, s * 0.6, -s, 0); g.fill();
    g.strokeStyle = '#c5e1a5'; g.lineWidth = 3; g.beginPath(); g.moveTo(-s * 0.7, 0); g.lineTo(s * 0.7, -s * 0.1); g.stroke();
  } else if (f.kind === 'caramelo') {
    g.fillStyle = '#f06292'; ell(g, 0, 0, s * 0.8, s * 0.6); g.fill(); g.fillStyle = '#fce4ec'; ell(g, -s * 0.2, -s * 0.2, s * 0.25, s * 0.15); g.fill();
  } else if (f.kind === 'maiz') {
    g.fillStyle = '#fff3c4'; for (const [x, y, r] of [[-8, -4, 14], [8, -8, 12], [4, 8, 13], [-6, 10, 10]]) { ell(g, x * s / 30, y * s / 30, r * s / 30, r * s / 30); g.fill(); }
    g.fillStyle = '#ffca28'; ell(g, 0, 0, s * 0.25, s * 0.2); g.fill();
  } else if (f.kind === 'fresa') {
    g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(-s * 0.7, -s * 0.4); g.quadraticCurveTo(0, -s * 0.8, s * 0.7, -s * 0.4); g.quadraticCurveTo(s * 0.4, s * 0.8, 0, s * 0.8); g.quadraticCurveTo(-s * 0.4, s * 0.8, -s * 0.7, -s * 0.4); g.fill();
    g.fillStyle = '#fff59d'; for (const [x, y] of [[-8, 0], [6, -4], [0, 12], [10, 8]]) { ell(g, x * s / 30, y * s / 30, 2, 3); g.fill(); }
  } else {
    g.fillStyle = '#8d5a3b'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const r = s * (0.7 + 0.25 * Math.sin(i * 2.1)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.7); } g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-s * 0.4, -s * 0.1); g.lineTo(s * 0.3, -s * 0.25); g.stroke();
  }
  g.restore();
}

function drawGerm(g, p, gm, t) {
  const s = 30; const b = Math.sin(t * 8 + gm.ph) * 0.12;
  g.save(); g.translate(p.x, p.y); g.scale(1 + b, 1 - b);
  g.fillStyle = gm.c;
  g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const r = i % 2 ? s : s * 1.22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  g.fillStyle = shade(gm.c, 1.2); ell(g, -s * 0.3, -s * 0.35, s * 0.3, s * 0.2); g.fill();
  for (const sx of [-1, 1]) { g.fillStyle = '#fff'; ell(g, sx * s * 0.32, -s * 0.05, s * 0.24, s * 0.28); g.fill(); g.fillStyle = '#212121'; ell(g, sx * s * 0.32 + Math.sin(t * 3 + gm.ph) * 3, 0, s * 0.11, s * 0.14); g.fill(); }
  g.strokeStyle = '#212121'; g.lineWidth = 3; g.beginPath(); g.arc(0, s * 0.3, s * 0.25, 0.2, Math.PI - 0.2); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(-s * 0.12, s * 0.38, s * 0.1, s * 0.12); g.fillRect(s * 0.04, s * 0.38, s * 0.1, s * 0.12);
  g.restore();
}

function drawXray(g, p, t) {
  const R = 150;
  g.save();
  ell(g, p.x, p.y, R, R); g.clip();
  g.fillStyle = '#06141f'; g.fillRect(p.x - R, p.y - R, R * 2, R * 2);
  g.strokeStyle = 'rgba(77,208,225,0.12)'; g.lineWidth = 2;
  for (let y = p.y - R; y < p.y + R; y += 8) { g.beginPath(); g.moveTo(p.x - R, y + ((t * 60) % 8)); g.lineTo(p.x + R, y + ((t * 60) % 8)); g.stroke(); }
  for (const tt of S.teeth) {
    if (tt.missing) continue;
    g.save(); g.translate(tt.x, tt.y); g.rotate(tt.ang + tt.crook);
    // raíces
    g.fillStyle = 'rgba(178,235,242,0.35)';
    g.beginPath(); g.moveTo(-tt.w * 0.4, 0); g.quadraticCurveTo(-tt.w * 0.3, -tt.h * 0.9, -tt.w * 0.08, -tt.h * 0.95); g.lineTo(tt.w * 0.08, -tt.h * 0.95); g.quadraticCurveTo(tt.w * 0.3, -tt.h * 0.9, tt.w * 0.4, 0); g.fill();
    toothPath(g, tt); g.fillStyle = 'rgba(224,247,250,0.85)'; g.fill();
    g.fillStyle = 'rgba(0,40,60,0.6)'; ell(g, 0, tt.h * 0.35, tt.w * 0.15, tt.h * 0.35); g.fill();
    const c = tt.cavity;
    if (c && c.stage !== 'hard') {
      g.fillStyle = '#0a0a0a'; ell(g, c.x, c.y, c.r, c.r); g.fill();
      g.strokeStyle = '#ff5252'; g.lineWidth = 5; ell(g, c.x, c.y, c.r * 1.6 + Math.sin(t * 8) * 4, c.r * 1.6 + Math.sin(t * 8) * 4); g.stroke();
    }
    g.restore();
  }
  g.restore();
  g.strokeStyle = '#263238'; g.lineWidth = 16; ell(g, p.x, p.y, R, R); g.stroke();
  g.strokeStyle = '#4dd0e1'; g.lineWidth = 4; ell(g, p.x, p.y, R - 8, R - 8); g.stroke();
}

function drawCursor(g, t) {
  const p = S.ptr; if (!p || !S.tool || !S.stage.down) return;
  if (S.tool === 'xray') return;
  g.save(); g.translate(p.x, p.y);
  if (S.tool === 'drill' && toothAt(p, 20)) g.translate(Math.sin(t * 90) * 2, Math.cos(t * 80) * 2);
  if (S.tool === 'brush') g.rotate(Math.sin(t * 25) * 0.08);
  g.scale(2.1, 2.1); g.translate(-TIP.x, -TIP.y);
  g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 10; g.shadowOffsetY = 6;
  drawTool(g, S.tool, toolOpt(S.tool));
  g.restore();
}

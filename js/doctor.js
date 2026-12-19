// 🩺 Médico: el paciente se sienta en la camilla con una o varias dolencias.
// Fiebre (termómetro, jarabe, paño frío), herida (algodón, pinzas, spray, tirita), picaduras (crema), brazo roto
// (rayos X, escayola y pegatinas), resfriado (pañuelo, fonendo y garganta de cerca), oído (de cerca: bastoncillo,
// pinzas y gotas), ojo (de cerca: gotas) y chichón (hielo). Al final, una piruleta.
import { $, el, sfx, say, shuffle, setStars, setHud, showWin, openPlay, show } from './common.js';
import {
  PATIENTS, Stage, Tray, Particles, openWaiting, drawHead, drawTool, drawSpark, drawStar, drawHeart, bubble, csfx, loopStart, loopStop,
  ell, rrect, shade, rgba, TIP, sayOnce, noise, unlocked, addCured, rewardText,
  Guide, narr, patientSay, voiceTick,
} from './clinic.js';

const SAY = {
  thermo: 'el termómetro', syrup: 'el jarabe', cloth: 'el paño frío', cotton: 'el algodón', tweezers: 'las pinzas', disinf: 'el spray de la herida',
  plaster: 'la tirita', cream: 'la crema', xray: 'los rayos X', cast: 'la escayola', stickers: 'las pegatinas', tissue: 'el pañuelo', stetho: 'el fonendo',
  lamp: 'la linterna', throat: 'el spray de la garganta', otoscope: 'el aparato del oído', swab: 'el bastoncillo', drops: 'las gotas', ice: 'el hielo',
  lolly: 'la piruleta', hammer: 'el martillo', bottle: 'la bolsa caliente',
};

const GAME = 'medico';
const NAMES = {
  thermo: 'Termómetro', syrup: 'Jarabe', cloth: 'Paño frío', cotton: 'Algodón', tweezers: 'Pinzas', disinf: 'Desinfectante',
  plaster: 'Tirita', cream: 'Crema', xray: 'Rayos X', cast: 'Escayola', stickers: 'Pegatinas', tissue: 'Pañuelo', stetho: 'Fonendo',
  lamp: 'Linterna', throat: 'Spray de garganta', otoscope: 'Mirar el oído', swab: 'Bastoncillo', drops: 'Gotas', ice: 'Hielo', lolly: 'Piruleta',
  hammer: 'Martillo de reflejos', bottle: 'Bolsa de agua caliente',
};
const AILS = {
  fever: { emoji: '🤒', say: '¡Tengo fiebre!', tools: ['thermo', 'syrup', 'cloth'] },
  scrape: { emoji: '🩹', say: '¡Me he caído de la bici!', tools: ['cotton', 'tweezers', 'disinf', 'plaster'] },
  bites: { emoji: '🦟', say: '¡Me pican los mosquitos!', tools: ['cream'] },
  arm: { emoji: '🦴', say: '¡Me duele mucho el brazo!', tools: ['xray', 'cast', 'stickers'] },
  cold: { emoji: '🤧', say: '¡Achís! Estoy resfriado', tools: ['tissue', 'stetho', 'lamp'] },
  ear: { emoji: '👂', say: '¡Me duele el oído!', tools: ['otoscope'] },
  eye: { emoji: '👁️', say: '¡Me pica el ojo!', tools: ['lamp'] },
  bump: { emoji: '🤕', say: '¡Me he dado un golpe en la cabeza!', tools: ['ice'] },
  tummy: { emoji: '😣', say: '¡Me duele la tripa!', tools: ['stetho', 'bottle'] },
};
const ORDER = ['thermo', 'syrup', 'cloth', 'cotton', 'tweezers', 'disinf', 'plaster', 'cream', 'xray', 'cast', 'stickers', 'tissue', 'stetho', 'bottle', 'lamp', 'otoscope', 'ice', 'hammer', 'lolly'];
const PICK = { peque: 2, mayor: 3, experto: 4 };
const PLASTERS = [{ id: 'star', color: '#ffcc99' }, { id: 'heart', color: '#f8bbd0' }, { id: 'dino', color: '#c5e1a5' }, { id: 'plain', color: '#90caf9' },
  { id: 'unicornio', color: '#e1bee7', lock: 'plaster:unicornio' }, { id: 'coche', color: '#ffe0b2', lock: 'plaster:coche' }];
const CASTS = ['#ffffff', '#f48fb1', '#81d4fa', '#a5d6a7', '#ffe082', '#ce93d8', 'estrellas', 'arcoiris'];
const CAST_LOCK = { estrellas: 'cast:estrellas', arcoiris: 'cast:arcoiris' };
const CAST_ICON = { estrellas: '#283593', arcoiris: '#ce93d8' };
const STICK = ['star', 'heart', 'smile', 'flower', 'dino', 'corona', 'arcoiris'];
const STICK_LOCK = { dino: 'sticker:dino', corona: 'sticker:corona', arcoiris: 'sticker:arcoiris' };
const BELLY = { x: 500, y: 600 };

// Posiciones en el cuerpo (mundo de 1000 x 1000)
const HEAD = { x: 500, y: 250, r: 150 };
const FOREHEAD = { x: 500, y: 165 };
const MOUTH = { x: 500, y: 320 };
const NOSE = { x: 500, y: 282 };
const EYE = { x: 554, y: 229 };
const EAR = { x: 650, y: 240 };
const CHEST = { x: 500, y: 490 };
const KNEE = { x: 440, y: 745 };
const ARM = { a: { x: 336, y: 560 }, b: { x: 352, y: 668 } };
const BUMP = { x: 440, y: 122 };

let S = null;

export function initDoctor() {
  $('#go-doctor').onclick = () => openRoom();
}

let plans = {};
function openRoom() {
  if (S) { S.stage.stop(); S = null; }
  plans = {};
  for (const P of PATIENTS) plans[P.id] = shuffle(Object.keys(AILS));
  openWaiting({
    game: GAME, title: '🩺 Médico', emoji: '🩺',
    badges: (P) => AILS[plans[P.id][0]].emoji,
    onPick: (P, diff) => start(P, diff, plans[P.id]),
    onBack: () => { S?.stage.stop(); S = null; show('menu'); },
  });
}

const rnd = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function segDist(p, a, b) {
  const dx = b.x - a.x; const dy = b.y - a.y; const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

// ---------------------------------------------------------------- partida
function start(P, diff, plan = null) {
  if (S) S.stage.stop();
  const n = PICK[diff];
  let pool = plan ? [...plan] : shuffle(Object.keys(AILS));
  if (diff === 'peque') pool = [pool[0], ...pool.slice(1).filter((a) => a !== 'ear')];
  const ails = window.__docAils || pool.slice(0, n); // __docAils: solo para las pruebas
  const b = openPlay({ hud: [`🩺 ${P.name}`, '✔️ 0'], extra: { label: '❓', onClick: () => S?.guide.help() }, onBack: () => { loopStop(); S?.stage.stop(); S = null; openRoom(); } });
  b.className = 'play-body cl doc';
  const stageEl = el('div', { className: 'cl-stage' });
  const finish = el('button', { className: 'cl-finish', hidden: true, textContent: '✅ ¡Curado!' });
  const back = el('button', { className: 'cl-back2', hidden: true, textContent: '⬅️ Volver' });
  stageEl.append(finish, back);
  const main = el('div', { className: 'cl-main' });
  main.append(stageEl);
  b.append(main);
  S = {
    P, diff, ails, scene: 'main', zoom: 1, fx: new Particles(), tool: null, opt: { plaster: 'star', cast: CASTS[0], stickers: 'star' },
    expr: 'worried', exprT: 0, say: null, sayT: 0, ptr: null, solved: new Set(), allDone: false, lolly: false, t: 0, lastSnd: 0, flying: [], grab: null,
    st: {}, stickers: [], reading: null, measureT: 0, stethoT: 0, beatT: 0, sneeze: 0,
    enter: 0, leave: 0, kickT: { '-1': 9, 1: 9 }, squirm: 0, rumbleT: 0,
  };
  setup();
  S.stage = new Stage(stageEl, {
    W: 1000, H: 1000, game: { down, move, up, update, draw },
    fit: (w, h) => (S.scene !== 'main' ? (h > w * 1.1 ? { x0: 110, y0: 170, x1: 890, y1: 880 } : { x0: 40, y0: 120, x1: 960, y1: 900 }) : h > w * 1.1 ? { x0: 180, y0: 40, x1: 820, y1: 930 } : { x0: 60, y0: 40, x1: 940, y1: 930 }),
  });
  S.tray = new Tray(b, S.stage, { onPick: pickTool });
  S.guide = new Guide(main, b, S.tray);
  S.finish = finish; finish.onclick = doFinish;
  S.back = back; back.onclick = () => goScene('main');
  refreshTray();
  updateHud();
  const first = AILS[ails[0]].say;
  talk(first, 3.5);
  setTimeout(() => { if (S?.P === P) patientSay(P, `Hola, soy ${P.name}. ${first}`); }, 1300);
  window.__doc = {
    S, nextTool, solvedNow,
    w2c: (x, y) => { const r = S.stage.canvas.getBoundingClientRect(); return { x: r.left + S.stage.ox + x * S.stage.s, y: r.top + S.stage.oy + y * S.stage.s }; },
    P: { HEAD, FOREHEAD, MOUTH, NOSE, EYE, EAR, CHEST, KNEE, ARM, BUMP },
  };
}

function setup() {
  const st = S.st; const hard = S.diff !== 'peque';
  for (const a of S.ails) {
    if (a === 'fever') st.fever = { measured: false, syrup: false, cloth: false, temp: 39.2 };
    if (a === 'scrape') {
      st.scrape = {
        dirt: Array.from({ length: hard ? 6 : 4 }, () => ({ x: KNEE.x + rnd(-34, 34), y: KNEE.y + rnd(-22, 22), a: 1, r: rnd(5, 9) })),
        splinters: hard ? Array.from({ length: 2 }, (_, i) => ({ x: KNEE.x - 18 + i * 34, y: KNEE.y + rnd(-10, 10), ang: rnd(-0.8, 0.8), out: false })) : [],
        disinf: 0, plaster: null, stung: false,
      };
    }
    if (a === 'bites') {
      st.bites = {
        bumps: [{ x: 668, y: 520 }, { x: 676, y: 600 }, { x: 560, y: 790 }, { x: 548, y: 850 }, { x: 430, y: 820 }].slice(0, hard ? 5 : 3).map((p) => ({ ...p, a: 1 })),
        mosq: { x: 760, y: 380, vx: 120, vy: 60, gone: false },
      };
    }
    if (a === 'arm') st.arm = { found: 0, cast: 0, color: CASTS[0] };
    if (a === 'cold') {
      st.cold = {
        snot: 1, wipes: 0, stetho: 0,
        throat: { red: 1, done: false, germs: Array.from({ length: hard ? 4 : 3 }, (_, i) => ({ x: 380 + i * 80 + rnd(-20, 20), y: 520 + rnd(-40, 40), hp: 1, ph: Math.random() * 6, c: ['#8bc34a', '#ab47bc', '#ff9800', '#26c6da'][i] })) },
      };
    }
    if (a === 'ear') {
      st.ear = {
        wax: Array.from({ length: hard ? 4 : 3 }, (_, i) => { const an = (i / 4) * Math.PI * 2 + 0.4; return { x: 520 + Math.cos(an) * 85, y: 520 + Math.sin(an) * 110, a: 1, r: rnd(26, 36) }; }),
        bug: hard ? { x: 520, y: 520, out: false, fly: false } : null, drops: 0, done: false,
      };
    }
    if (a === 'eye') st.eye = { specks: Array.from({ length: hard ? 5 : 3 }, () => ({ x: rnd(330, 670), y: rnd(420, 600), vx: rnd(-20, 20), vy: rnd(-12, 12), gone: false })), red: 1, done: false, drops: [] };
    if (a === 'bump') st.bump = { size: 1 };
    if (a === 'tummy') st.tummy = { listen: 0, bottle: false, bottleT: 0 };
  }
}

// herramientas que hacen falta en la escena actual
function refreshTray() {
  let ids;
  if (S.scene === 'throat') ids = ['throat', 'lamp'];
  else if (S.scene === 'ear') ids = ['swab', 'tweezers', 'drops'];
  else if (S.scene === 'eye') ids = ['drops'];
  else {
    const need = new Set();
    for (const a of S.ails) for (const id of AILS[a].tools) need.add(id);
    if (S.ails.includes('eye')) need.add('lamp');
    need.add('hammer');
    if (S.allDone) need.add('lolly');
    ids = ORDER.filter((id) => need.has(id));
  }
  S.tray.set(ids.map((id) => ({ id, name: NAMES[id], opt: toolOpt(id) })));
  if (!ids.includes(S.tool)) { S.tool = null; S.tray.select(null); S.tray.options(null); }
}
function toolOpt(id) {
  if (id === 'plaster') { const o = PLASTERS.find((x) => x.id === S.opt.plaster); return { color: o.color, deco: o.id }; }
  if (id === 'cast') return { color: CAST_ICON[S.opt.cast] || S.opt.cast };
  if (id === 'thermo') return { label: S.reading || '--,-' };
  return {};
}
function pickTool(id) {
  S.tool = id; S.tray.select(id);
  let opts = null; let key = null;
  if (id === 'plaster') { key = 'plaster'; opts = PLASTERS.filter((o) => unlocked(o.lock)).map((o) => ({ id: o.id, icon: iconCanvas('plaster', { color: o.color, deco: o.id }) })); }
  if (id === 'cast') {
    key = 'cast';
    opts = CASTS.filter((c) => unlocked(CAST_LOCK[c])).map((c) => ({ id: c, color: c === 'estrellas' ? '#283593' : c === 'arcoiris' ? 'linear-gradient(135deg,#ef5350,#ffca28,#66bb6a,#42a5f5,#ab47bc)' : c, emoji: c === 'estrellas' ? '⭐' : '' }));
  }
  if (id === 'stickers') { key = 'stickers'; opts = STICK.filter((k) => unlocked(STICK_LOCK[k])).map((k) => ({ id: k, icon: stickerCanvas(k) })); }
  S.tray.options(opts, key ? S.opt[key] : null, (v) => {
    S.opt[key] = v; S.tray.redraw(id, toolOpt(id));
    if (key === 'cast' && S.st.arm && S.st.arm.cast > 0) S.st.arm.color = v;
  });
}
function iconCanvas(id, opt) { const c = el('canvas', { width: 112, height: 112 }); const g = c.getContext('2d'); g.translate(6, 6); drawTool(g, id, opt); return c; }
function stickerCanvas(k) { const c = el('canvas', { width: 80, height: 80 }); drawSticker(c.getContext('2d'), 40, 40, 26, k); return c; }

function talk(text, dur = 2.2) { S.say = text; S.sayT = dur; patientSay(S.P, text); }
function react(expr, dur = 1.4) { S.expr = expr; S.exprT = dur; }

// ---------------------------------------------------------------- estado
function solvedNow(a) {
  const st = S.st;
  switch (a) {
    case 'fever': return st.fever.syrup && st.fever.cloth;
    case 'scrape': return !!st.scrape.plaster;
    case 'bites': return st.bites.bumps.every((b) => b.a < 0.1);
    case 'arm': return st.arm.cast >= 1;
    case 'cold': return st.cold.wipes >= 3 && st.cold.stetho >= 1 && st.cold.throat.done;
    case 'ear': return st.ear.done;
    case 'eye': return st.eye.done;
    case 'bump': return st.bump.size <= 0.05;
    case 'tummy': return st.tummy.listen >= 1 && st.tummy.bottleT >= 1.2;
    default: return true;
  }
}
function nextTool() {
  const st = S.st;
  if (S.scene === 'throat') return 'throat';
  if (S.scene === 'ear') { const e = st.ear; if (e.wax.some((w) => w.a > 0.08)) return 'swab'; if (e.bug && !e.bug.out) return 'tweezers'; return 'drops'; }
  if (S.scene === 'eye') return 'drops';
  for (const a of S.ails) {
    if (solvedNow(a)) continue;
    if (a === 'fever') return !st.fever.measured ? 'thermo' : !st.fever.syrup ? 'syrup' : 'cloth';
    if (a === 'scrape') { const s = st.scrape; return s.dirt.some((d) => d.a > 0.1) ? 'cotton' : s.splinters.some((x) => !x.out) ? 'tweezers' : s.disinf < 1 ? 'disinf' : 'plaster'; }
    if (a === 'bites') return 'cream';
    if (a === 'arm') return st.arm.found < 1 ? 'xray' : 'cast';
    if (a === 'cold') { const c = st.cold; return c.wipes < 3 ? 'tissue' : c.stetho < 1 ? 'stetho' : 'lamp'; }
    if (a === 'ear') return 'otoscope';
    if (a === 'eye') return 'lamp';
    if (a === 'bump') return 'ice';
    if (a === 'tummy') return st.tummy.listen < 1 ? 'stetho' : 'bottle';
  }
  return S.allDone && !S.lolly ? 'lolly' : null;
}
function where(tool) {
  // dónde hay que usar la herramienta que toca (para la manita de ayuda)
  const st = S.st;
  if (S.scene === 'ear') return tool === 'swab' ? st.ear.wax.find((w) => w.a > 0.08) : { x: 520, y: 520 };
  if (S.scene === 'eye' || S.scene === 'throat') return { x: 500, y: 500 };
  return {
    thermo: FOREHEAD, syrup: MOUTH, cloth: FOREHEAD, cotton: KNEE, tweezers: KNEE, disinf: KNEE, plaster: KNEE, cream: st.bites?.bumps.find((b) => b.a > 0.1),
    xray: ARM.b, cast: ARM.b, tissue: NOSE, stetho: st.cold && st.cold.stetho < 1 ? CHEST : BELLY, bottle: BELLY, hammer: { x: 440, y: 700 }, lamp: S.ails.includes('cold') && !st.cold?.throat.done ? MOUTH : EYE, otoscope: EAR, ice: BUMP, lolly: MOUTH,
  }[tool];
}
function check() {
  for (const a of S.ails) {
    if (!S.solved.has(a) && solvedNow(a)) {
      S.solved.add(a);
      csfx.done(); react('happy', 2);
      const lines = { fever: '¡Ya no tengo fiebre!', scrape: '¡Qué tirita tan chula!', bites: '¡Ya no me pica!', arm: '¡Mi escayola!', cold: '¡Ya respiro bien!', ear: '¡Ya oigo genial!', eye: '¡Ya veo muy bien!', bump: '¡Ya no me duele!', tummy: '¡Ya no me duele la tripa!' };
      talk(lines[a], 2.4);
      S.fx.burst(HEAD.x, HEAD.y, 'heart', 8, { speed: 220, size: 16, life: 1 });
    }
  }
  updateHud();
  if (!S.allDone && S.ails.every((a) => S.solved.has(a))) {
    S.allDone = true;
    refreshTray();
    setTimeout(() => { if (!S) return; talk('¿Me das una piruleta?', 3); }, 900);
  }
}
function updateHud() { setHud(1, `✔️ ${S.solved.size} / ${S.ails.length}`); }

function doFinish() {
  loopStop();
  if (!S.leave) {
    // el paciente se despide y se va andando
    S.leave = 0.0001; S.finish.hidden = true; S.tool = null; S.tray.select(null); S.tray.options(null);
    talk('¡Adiós! ¡Gracias, doctor!', 2.4); S.guide.hide();
    return;
  }
  endGame();
}
function endGame() {
  if (S.ended) return;
  S.ended = true;
  setStars(GAME, S.P.id, 3);
  const P = S.P; const diff = S.diff;
  const rw = rewardText(addCured(GAME));
  showWin({
    title: '¡Paciente curado!', stars: 3, text: `${P.name} se va a casa feliz 💖${rw ? `\n${rw}` : ''}`,
    nextLabel: '➡️ Otro paciente', onNext: () => { const o = PATIENTS.filter((q) => q.id !== P.id); start(o[Math.floor(Math.random() * o.length)], diff); },
    againLabel: '🔁 Otra vez', onAgain: () => start(P, diff),
    menuLabel: '🪑 Sala de espera', onMenu: () => openRoom(),
  });
}

function goScene(sc) {
  loopStop();
  S.scene = sc; S.zoom = 0.55; S.grab = null;
  S.back.hidden = sc === 'main';
  S.stage.resize();
  refreshTray();
  if (sc === 'throat') { talk('¡Aaaah!', 1.5); }
  if (sc === 'ear') { talk('Mira dentro de mi oreja', 2); }
  if (sc === 'eye') { talk('¡Me pica mucho!', 2); }
  csfx.zip();
}
function sceneDone(line) {
  csfx.done(); talk(line, 2);
  setTimeout(() => { if (S && S.scene !== 'main') { goScene('main'); check(); } }, 1300);
}

// ---------------------------------------------------------------- tocar
function down(p) {
  S.ptr = p;
  if (S.enter < 1 || S.leave > 0) return;
  const id = S.tool; const st = S.st;
  // el mosquito se espanta tocándolo
  if (S.scene === 'main' && st.bites && !st.bites.mosq.gone && dist(p, st.bites.mosq) < 70) { st.bites.mosq.gone = true; st.bites.mosq.vy = -500; st.bites.mosq.vx = 300; csfx.zip(); talk('¡Adiós, mosquito!', 1.6); return; }
  if (!id) {
    if (S.scene === 'main' && onBody(p) && dist(p, HEAD) > 120) { tickle(); return; }
    const nt = nextTool(); if (nt) { S.tray.hint(nt); S.guide.help(); }
    return;
  }
  if (S.scene === 'main') downMain(p, id, st);
  else if (S.scene === 'ear') {
    const e = st.ear;
    if (id === 'tweezers' && e.bug && !e.bug.out && dist(p, e.bug) < 90) S.grab = { kind: 'bug', x0: e.bug.x, y0: e.bug.y };
    if (id === 'drops' && dist(p, { x: 520, y: 520 }) < 220) {
      if (e.wax.some((w) => w.a > 0.08) || (e.bug && !e.bug.out)) { sayOnce('Primero hay que limpiarla'); talk('Primero limpia la oreja', 1.6); }
      else {
        e.drops += 1; csfx.squish(); S.fx.burst(520, 470, 'drop', 6, { speed: 120, size: 10, g: 600 });
        if (e.drops >= 2 && !e.done) { e.done = true; sceneDone('¡Ya oigo genial!'); }
      }
    }
  } else if (S.scene === 'eye') {
    if (id === 'drops') { st.eye.drops.push({ x: Math.max(300, Math.min(700, p.x)), y: 120, vy: 0 }); csfx.squish(); }
  }
  move(p, 0);
}

function tickle() {
  S.squirm = 0.7; react('happy', 1.2);
  const l = ['¡Je, je, je!', '¡Cosquillas no!', '¡Ji, ji, ji!', '¡Ja, ja, ja!'][Math.floor(Math.random() * 4)];
  talk(l, 1.3);
  for (let i = 0; i < 4; i++) setTimeout(() => csfx.pop(), i * 90);
}
function downMain(p, id, st) {
  if (id === 'hammer') {
    for (const sx of [-1, 1]) {
      if (dist(p, { x: 500 + sx * 60, y: 700 }) < 85) {
        S.kickT[sx] = 0; csfx.pop(); csfx.zip(); react('surprised', 0.8);
        const l = ['¡Hala, mi pierna!', '¡Je, je!', '¡Boing!', '¡Se mueve sola!'][Math.floor(Math.random() * 4)];
        talk(l, 1.4);
        S.fx.burst(500 + sx * 60, 700, 'star', 5, { speed: 160, size: 12 });
      }
    }
  }
  if (id === 'bottle' && dist(p, BELLY) < 120) {
    const tm = st.tummy;
    if (!tm) { talk('¡Qué calentito!', 1.4); }
    else if (tm.listen < 1) { talk('Primero escucha mi tripa', 1.8); sayOnce('Primero escucha la tripa con el fonendo'); S.tray.hint('stetho'); }
    else if (!tm.bottle) { tm.bottle = true; csfx.squish(); talk('¡Qué calentito!', 1.8); react('happy', 1.4); }
  }
  if (id === 'thermo' && (dist(p, FOREHEAD) < 140 || dist(p, MOUTH) < 80)) { S.measureT = 0.0001; }
  if (id === 'cloth' && dist(p, FOREHEAD) < 150) {
    if (st.fever && !st.fever.cloth) { st.fever.cloth = true; csfx.squish(); talk('¡Qué fresquito!', 1.8); react('happy', 1.2); check(); }
    else if (!st.fever) talk('No tengo fiebre', 1.4);
  }
  if (id === 'tweezers' && st.scrape) {
    const sp = st.scrape.splinters.find((x) => !x.out && dist(p, x) < 60);
    if (sp) S.grab = { kind: 'splinter', sp, x0: sp.x, y0: sp.y };
  }
  if (id === 'plaster' && dist(p, KNEE) < 110) {
    const s = st.scrape;
    if (!s) { talk('¡Aquí no tengo pupa!', 1.5); return; }
    if (s.dirt.some((d) => d.a > 0.1) || s.splinters.some((x) => !x.out)) { talk('Primero límpiala', 1.6); sayOnce('Primero hay que limpiar la herida'); S.tray.hint(nextTool()); return; }
    if (s.disinf < 1) { talk('Primero el spray', 1.6); sayOnce('Primero el spray desinfectante'); S.tray.hint('disinf'); return; }
    s.plaster = { ...PLASTERS.find((o) => o.id === S.opt.plaster), ang: -0.25 + rnd(-0.1, 0.1) };
    csfx.pop(); S.fx.burst(KNEE.x, KNEE.y, 'star', 8, { speed: 160, size: 14 }); check();
  }
  if (id === 'stickers') {
    if (onBody(p)) { S.stickers.push({ x: p.x, y: p.y, k: S.opt.stickers, rot: rnd(-0.4, 0.4) }); csfx.pop(); react('happy', 1); if (S.stickers.length > 30) S.stickers.shift(); }
  }
  if (id === 'tissue' && dist(p, NOSE) < 100) {
    const c = st.cold;
    if (!c) { talk('No tengo mocos', 1.4); return; }
    if (c.wipes < 3) {
      c.wipes += 1; c.snot = Math.max(0, 1 - c.wipes / 3);
      if (c.wipes === 1) { S.sneeze = 0.8; talk('¡Achís!', 1.2); noise({ dur: 0.35, freq: 1800, q: 0.6, vol: 0.14 }); S.fx.burst(NOSE.x, NOSE.y + 20, 'drop', 10, { speed: 300, size: 8, up: 100, g: 600, color: 'rgba(180,230,200,0.8)' }); }
      else { noise({ dur: 0.45, freq: 900, q: 0.8, vol: 0.12, slide: 300 }); talk('¡Fuuuu!', 1); }
      check();
    }
  }
  if (id === 'lamp') {
    if (st.cold && !st.cold.throat.done && dist(p, MOUTH) < 90) { goScene('throat'); return; }
    if (st.eye && !st.eye.done && dist(p, EYE) < 80) { goScene('eye'); return; }
    if (dist(p, MOUTH) < 90 || dist(p, EYE) < 80) talk('¡Todo bien por aquí!', 1.4);
  }
  if (id === 'otoscope' && (dist(p, EAR) < 120 || dist(p, { x: 2 * HEAD.x - EAR.x, y: EAR.y }) < 120)) {
    if (st.ear && !st.ear.done) { goScene('ear'); return; }
    talk('¡Oigo muy bien!', 1.4);
  }
  if (id === 'lolly' && S.allDone && (dist(p, MOUTH) < 120 || dist(p, { x: 660, y: 690 }) < 100)) {
    S.lolly = true; csfx.done(); csfx.sparkle(); react('happy', 999); talk('¡Gracias, doctor!', 3);
    S.fx.burst(HEAD.x, HEAD.y, 'heart', 14, { speed: 260, size: 18, life: 1.2 });
    S.tray.select(null); S.tool = null;
    setTimeout(() => { if (S) S.finish.hidden = false; }, 600);
  }
}
function onBody(p) {
  if (dist(p, HEAD) < 170) return true;
  if (p.x > 320 && p.x < 680 && p.y > 380 && p.y < 900) return true;
  return false;
}

function move(p, d) {
  S.ptr = p;
  const id = S.tool; const st = S.st; if (!id) return;
  const now = performance.now();
  const snd = (fn, gap) => { if (now - S.lastSnd > gap) { S.lastSnd = now; fn(); } };
  if (S.scene === 'main') {
    if (id === 'cotton' && st.scrape) {
      for (const dd of st.scrape.dirt) if (dd.a > 0 && dist(p, dd) < 45) { dd.a = Math.max(0, dd.a - d * 0.02 - 0.02); if (dd.a === 0) csfx.pop(); }
      if (dist(p, KNEE) < 70 && d > 1) { snd(csfx.brush, 120); if (Math.random() < 0.3) S.fx.add({ x: p.x, y: p.y, vx: rnd(-40, 40), vy: rnd(-40, 40), kind: 'drop', size: 6, life: 0.4 }); }
    }
    if (id === 'cream' && st.bites) {
      for (const b of st.bites.bumps) if (b.a > 0 && dist(p, b) < 55) { b.a = Math.max(0, b.a - d * 0.012 - 0.01); if (Math.random() < 0.2) S.fx.add({ x: b.x, y: b.y, vx: rnd(-30, 30), vy: rnd(-30, 30), kind: 'mist', size: 12, color: 'rgba(255,255,255,0.7)', life: 0.5 }); if (b.a === 0) { csfx.sparkle(); check(); } }
      if (d > 1) snd(csfx.squish, 180);
    }
    if (id === 'cast' && st.arm) {
      if (segDist(p, ARM.a, ARM.b) < 60) {
        if (st.arm.found < 1) { talk('Primero los rayos X', 1.6); sayOnce('Primero mira el hueso con los rayos X'); S.tray.hint('xray'); }
        else if (st.arm.cast < 1) {
          st.arm.cast = Math.min(1, st.arm.cast + d * 0.0045 + 0.003); st.arm.color = S.opt.cast;
          if (d > 1) snd(csfx.brush, 140);
          if (st.arm.cast >= 1) { csfx.sparkle(); S.fx.burst(ARM.b.x, ARM.b.y, 'star', 10, { speed: 180, size: 14 }); check(); talk('¡Ponle pegatinas!', 2); }
        }
      }
    }
    if (id === 'ice' && st.bump && dist(p, BUMP) < 90) {
      st.bump.size = Math.max(0, st.bump.size - d * 0.004 - 0.004);
      if (Math.random() < 0.3) S.fx.add({ x: p.x, y: p.y, vx: rnd(-40, 40), vy: rnd(-60, 0), kind: 'spark', size: 8, color: '#b3e5fc', life: 0.5 });
      if (st.bump.size <= 0.05) check();
    }
    if (id === 'syrup' && st.fever && !st.fever.syrup && dist(p, MOUTH) < 70) {
      st.fever.syrup = true; csfx.gulp(); talk('¡Mmm, sabe a fresa!', 2); react('happy', 1.4); check();
    }
    if (S.grab?.kind === 'splinter') {
      const sp = S.grab.sp; sp.x = p.x; sp.y = p.y;
      if (!sp.pulled && Math.hypot(p.x - S.grab.x0, p.y - S.grab.y0) > 60) { sp.pulled = true; csfx.pull(); react('pain', 0.6); }
    }
  } else if (S.scene === 'ear') {
    const e = st.ear;
    if (id === 'swab') {
      for (const w of e.wax) if (w.a > 0 && dist(p, w) < w.r + 40) { w.a = Math.max(0, w.a - d * 0.012 - 0.01); if (Math.random() < 0.2) S.fx.add({ x: w.x, y: w.y, vx: rnd(-60, 60), vy: rnd(-80, 0), g: 500, kind: 'chip', size: 7, color: '#c49a3c', life: 0.6 }); if (w.a === 0) csfx.pop(); }
      if (d > 1) snd(csfx.brush, 140);
    }
    if (S.grab?.kind === 'bug') {
      e.bug.x = p.x; e.bug.y = p.y;
      if (Math.hypot(p.x - S.grab.x0, p.y - S.grab.y0) > 130 && !e.bug.out) { e.bug.out = true; csfx.pop(); talk('¡Una mariquita!', 1.8); }
    }
  }
}

function up() {
  const gr = S.grab; S.grab = null;
  const st = S.st;
  if (gr?.kind === 'splinter') {
    if (gr.sp.pulled) { gr.sp.out = true; S.flying.push({ kind: 'splinter', x: gr.sp.x, y: gr.sp.y, vx: rnd(-80, 80), vy: -100, rot: gr.sp.ang }); csfx.done(); }
    else { gr.sp.x = gr.x0; gr.sp.y = gr.y0; }
  }
  if (gr?.kind === 'bug') {
    if (st.ear.bug.out) { st.ear.bug.fly = true; } else { st.ear.bug.x = gr.x0; st.ear.bug.y = gr.y0; }
  }
  S.measureT = 0;
  loopStop();
}

// ---------------------------------------------------------------- tiempo
// lo que hay que hacer ahora: herramienta, frase y gesto en su sitio
function step() {
  if (S.enter < 1 || S.leave > 0) return null;
  if (S.lolly) return { emoji: '✅', text: '¡Curado! Toca el botón verde' };
  const nt = nextTool(); if (!nt) return null;
  const st = S.st; let at = where(nt) || { x: 500, y: 500 }; let kind = 'tap'; let to = null; let text = '';
  switch (nt) {
    case 'thermo': kind = 'hold'; text = 'Mantén el termómetro en la frente'; break;
    case 'syrup': kind = 'drag'; to = MOUTH; at = { x: 760, y: 760 }; text = 'Lleva el jarabe a la boca'; break;
    case 'cloth': text = 'Toca la frente para ponerle el paño'; break;
    case 'cotton': { const d = st.scrape.dirt.find((q) => q.a > 0.1); at = d || KNEE; kind = 'rub'; text = 'Frota la herida para limpiarla'; break; }
    case 'tweezers':
      if (S.scene === 'ear') { at = st.ear.bug; kind = 'drag'; to = { x: 840, y: 240 }; text = 'Saca la mariquita: arrastra hacia fuera'; }
      else { const sp = st.scrape.splinters.find((q) => !q.out); at = sp; kind = 'drag'; to = { x: sp.x + 150, y: sp.y + 90 }; text = 'Saca las astillas: arrastra hacia fuera'; }
      break;
    case 'disinf': kind = 'hold'; text = 'Mantén el spray en la herida'; break;
    case 'plaster': text = 'Toca la herida para ponerle la tirita'; break;
    case 'cream': kind = 'rub'; text = 'Frota la crema en los granitos rojos'; break;
    case 'xray': kind = 'rub'; text = 'Pasa los rayos X por el brazo'; break;
    case 'cast': kind = 'rub'; at = { x: 345, y: 610 }; text = 'Frota el brazo para ponerle la escayola'; break;
    case 'tissue': text = 'Toca la nariz con el pañuelo'; break;
    case 'stetho': kind = 'hold'; text = at === CHEST ? 'Mantén el fonendo en el pecho' : 'Mantén el fonendo en la tripa'; break;
    case 'bottle': text = 'Toca la tripa para ponerle la bolsa'; break;
    case 'lamp': text = at === MOUTH ? 'Toca la boca para mirar la garganta' : 'Toca el ojo para mirarlo'; break;
    case 'otoscope': text = 'Toca la oreja para mirar dentro'; break;
    case 'ice': kind = 'rub'; text = 'Frota el hielo en el chichón'; break;
    case 'throat': kind = 'hold'; at = { x: 500, y: 480 }; text = 'Mantén el spray dentro de la boca'; break;
    case 'swab': kind = 'rub'; text = 'Frota la cera con el bastoncillo'; break;
    case 'drops': at = S.scene === 'eye' ? { x: 500, y: 330 } : { x: 520, y: 520 }; text = S.scene === 'eye' ? 'Toca encima del ojo para echar gotas' : 'Toca la oreja para echar gotas'; break;
    case 'lolly': text = 'Dale la piruleta: toca su boca'; break;
    default: break;
  }
  return { tool: nt, toolSay: SAY[nt], toolOpt: toolOpt(nt), text, gesture: { kind, x: at.x, y: at.y, x2: to?.x, y2: to?.y } };
}

function update(dt, t) {
  S.t = t;
  S.curStep = step();
  S.guide.setChips(S.ails.map((a) => ({ emoji: AILS[a].emoji, done: S.solved.has(a) })));
  S.guide.update(dt, S.curStep, S.tool, S.stage?.down);
  if (S.diff === 'peque' && S.enter >= 1 && !S.leave && !S.lolly && !S.stage?.down) {
    const nt = nextTool();
    if (nt && nt !== S.tool && (performance.now() - (S.stage.touchT || 0)) / 1000 > 0.9) pickTool(nt);
  }
  if (S.enter < 1) S.enter = Math.min(1, S.enter + dt / 1.4);
  if (S.leave > 0 && S.leave < 1) { S.leave = Math.min(1, S.leave + dt / 1.5); if (S.leave >= 1) endGame(); }
  for (const k of ['-1', '1']) S.kickT[k] += dt;
  if (S.squirm > 0) S.squirm -= dt;
  if (S.st.tummy?.bottle) S.st.tummy.bottleT += dt;
  if (S.zoom < 1) S.zoom = Math.min(1, S.zoom + dt * 3);
  if (S.exprT > 0) { S.exprT -= dt; if (S.exprT <= 0) S.expr = S.allDone ? 'happy' : (S.solved.size ? 'normal' : 'worried'); }
  if (S.sayT > 0) S.sayT -= dt;
  if (S.sneeze > 0) S.sneeze -= dt;
  S.fx.update(dt);
  const st = S.st; const p = S.ptr; const held = S.stage?.down && p; const id = S.tool;
  let loop = null;
  if (S.scene === 'main') {
    if (held && id === 'thermo' && S.measureT > 0) {
      S.measureT += dt;
      if (S.measureT > 1.1) {
        S.measureT = 0;
        const fev = st.fever && !st.fever.syrup;
        const tmp = fev ? '39,2' : st.fever && !solvedNow('fever') ? '38,1' : '36,5';
        S.reading = tmp; S.tray.redraw('thermo', toolOpt('thermo'));
        csfx.beep(); talk(`🌡️ ${tmp} ºC ${fev ? '🔥' : '👍'}`, 2.6);
        if (st.fever) st.fever.measured = true;
        narr(fev ? `¡${tmp} grados! Tiene fiebre. Dale jarabe.` : `${tmp} grados. ¡Temperatura normal!`, { force: true });
        check();
      }
    }
    if (held && id === 'disinf' && dist(p, KNEE) < 120 && st.scrape) {
      loop = 'hiss';
      const s = st.scrape;
      if (s.dirt.some((x) => x.a > 0.1) || s.splinters.some((x) => !x.out)) { if (Math.random() < 0.02) talk('Primero límpiala', 1.4); }
      else {
        s.disinf = Math.min(1, s.disinf + dt * 1.2);
        if (!s.stung && s.disinf > 0.3) { s.stung = true; react('pain', 1); talk('¡Pica un poco!', 1.5); }
        if (s.disinf >= 1 && !s.saidOk) { s.saidOk = true; csfx.sparkle(); talk('¡Ahora la tirita!', 1.8); }
      }
      for (let i = 0; i < 2; i++) S.fx.add({ x: p.x, y: p.y, vx: rnd(-150, 150), vy: rnd(-80, 200), kind: 'mist', size: rnd(10, 16), color: 'rgba(255,255,255,0.6)', life: 0.5 });
    }
    if (held && id === 'stetho' && dist(p, BELLY) < 95 && dist(p, BELLY) < dist(p, CHEST)) {
      S.rumbleT -= dt;
      if (S.rumbleT <= 0) { S.rumbleT = 1; noise({ dur: 0.6, freq: 160, q: 3, vol: 0.3, slide: 90 }); S.fx.add({ x: p.x + rnd(-30, 30), y: p.y - 40, vx: 0, vy: -90, kind: 'note', size: 14, color: '#8d6e63', life: 0.9 }); }
      const tm = st.tummy;
      if (tm && tm.listen < 1) {
        tm.listen = Math.min(1, tm.listen + dt / 2.2);
        if (tm.listen >= 1) { talk('¡Grrr! Ponle la bolsa caliente', 2.2); S.tray.hint('bottle'); }
      } else if (Math.random() < 0.006) talk('¡Grrr! ¡Tengo hambre!', 1.6);
    } else if (held && id === 'stetho' && dist(p, CHEST) < 110) {
      S.beatT -= dt;
      if (S.beatT <= 0) { S.beatT = 0.85; csfx.heart(); S.fx.add({ x: p.x + rnd(-30, 30), y: p.y - 40, vx: 0, vy: -120, kind: 'heart', size: 16, life: 0.9 }); }
      if (st.cold && st.cold.stetho < 1) {
        st.cold.stetho = Math.min(1, st.cold.stetho + dt / 2.4);
        if (st.cold.stetho >= 1) { talk('¡Pum, pum! ¡Muy fuerte!', 1.8); check(); }
      } else if (Math.random() < 0.004) talk('¡Pum, pum!', 1.2);
    }
    if (held && id === 'xray' && st.arm && st.arm.found < 1) {
      if (segDist(p, ARM.a, ARM.b) < 90) { st.arm.found += dt / 0.7; if (st.arm.found >= 1) { csfx.beep(); talk('¡Hueso roto! Pon la escayola', 2.4); S.tray.hint('cast'); } }
    }
    // la fiebre baja poco a poco
    if (st.fever && st.fever.syrup && st.fever.cloth) st.fever.temp = Math.max(36.5, st.fever.temp - dt);
    // el mosquito
    const m = st.bites?.mosq;
    if (m) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (!m.gone) {
        if (m.x < 580 || m.x > 900) m.vx *= -1;
        if (m.y < 320 || m.y > 760) m.vy *= -1;
        if (Math.random() < 0.02) { m.vx = rnd(-180, 180); m.vy = rnd(-140, 140); }
        if (Math.random() < 0.01) noise({ dur: 0.3, freq: 600, q: 8, vol: 0.03 });
      }
    }
  } else if (S.scene === 'throat') {
    const th = st.cold.throat;
    if (held && id === 'throat') {
      loop = 'hiss';
      for (let i = 0; i < 2; i++) S.fx.add({ x: p.x, y: p.y, vx: rnd(-160, 160), vy: rnd(-60, 200), kind: 'mist', size: rnd(12, 20), color: 'rgba(255,224,178,0.6)', life: 0.6 });
      for (const gm of th.germs) if (gm.hp > 0 && dist(p, gm) < 170) { gm.hp -= dt * 1.6; if (gm.hp <= 0) { csfx.poof(); S.fx.burst(gm.x, gm.y, 'spark', 8, { speed: 160, size: 14, colors: [gm.c, '#ffffff'] }); } }
      th.red = Math.max(0, th.red - dt * 0.35);
    }
    if (!th.done && th.germs.every((g) => g.hp <= 0) && th.red <= 0.05) { th.done = true; sceneDone('¡Ya no me duele la garganta!'); }
  } else if (S.scene === 'ear') {
    const e = st.ear;
    if (e.bug?.fly) { e.bug.x += 260 * dt; e.bug.y -= 320 * dt; }
  } else if (S.scene === 'eye') {
    const e = st.eye;
    for (const d of e.drops) {
      d.vy += 1800 * dt; d.y += d.vy * dt;
      if (d.y > 470 && !d.hit) {
        d.hit = true; csfx.squish(); S.fx.burst(d.x, 480, 'drop', 8, { speed: 220, size: 8, g: 600 });
        for (const s of e.specks) if (!s.gone && Math.abs(s.x - d.x) < 170) { s.gone = true; S.flying.push({ kind: 'speck', x: s.x, y: s.y, vx: rnd(-40, 40), vy: 200, rot: 0 }); }
        e.red = Math.max(0, e.red - 0.35);
        S.blink = 0.25;
      }
    }
    e.drops = e.drops.filter((d) => !d.hit);
    for (const s of e.specks) { if (s.gone) continue; s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < 320 || s.x > 680) s.vx *= -1; if (s.y < 420 || s.y > 600) s.vy *= -1; }
    if (S.blink > 0) S.blink -= dt;
    if (!e.done && e.specks.every((s) => s.gone) && e.red <= 0.05) { e.done = true; sceneDone('¡Ya veo muy bien!'); }
  }
  if (loop) loopStart(loop); else loopStop();
  for (const f of S.flying) { f.vy += 1300 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * 5; }
  S.flying = S.flying.filter((f) => f.y < 1500);
  S.chk = (S.chk || 0) + dt;
  if (S.chk > 0.3) { S.chk = 0; check(); S.tray.hint(S.stage?.down ? null : nextTool()); }
}

// ---------------------------------------------------------------- dibujo
function draw(g, t) {
  const v = S.stage.view;
  g.save();
  if (S.zoom < 1) { const k = 0.85 + 0.15 * S.zoom; g.translate(500 * (1 - k), 500 * (1 - k)); g.scale(k, k); g.globalAlpha = 0.4 + 0.6 * S.zoom; }
  if (S.scene === 'main') drawMain(g, t, v);
  else if (S.scene === 'throat') drawThroat(g, t, v);
  else if (S.scene === 'ear') drawEar(g, t, v);
  else drawEye(g, t, v);
  g.restore();
  S.fx.draw(g);
  for (const f of S.flying) {
    g.save(); g.translate(f.x, f.y); g.rotate(f.rot);
    if (f.kind === 'splinter') drawSplinter(g, 0, 0, 0);
    else { g.fillStyle = '#8d6e63'; ell(g, 0, 0, 7, 5); g.fill(); }
    g.restore();
  }
  if (S.sayT > 0 && S.say) {
    const y = S.scene === 'main' ? 92 : 120;
    bubble(g, S.scene === 'main' ? 640 : 500, y, S.say, 1.15, S.stage.view);
  }
  S.guide.draw(g, t, S.curStep);
  drawCursor(g, t);
}

function drawRoom(g, v) {
  const wall = g.createLinearGradient(0, v.y0, 0, 900);
  wall.addColorStop(0, '#e0f7fa'); wall.addColorStop(1, '#c8eef2');
  g.fillStyle = wall; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  g.fillStyle = '#9fd9d3'; g.fillRect(v.x0, 600, v.x1 - v.x0, 300);
  g.fillStyle = '#7cc8c0'; g.fillRect(v.x0, 596, v.x1 - v.x0, 10);
  g.fillStyle = '#cfd8dc'; g.fillRect(v.x0, 900, v.x1 - v.x0, v.y1 - 900);
  g.strokeStyle = 'rgba(0,0,0,0.06)'; g.lineWidth = 3;
  for (let x = Math.floor(v.x0 / 120) * 120; x < v.x1; x += 120) { g.beginPath(); g.moveTo(x, 900); g.lineTo(x, v.y1); g.stroke(); }
  // cartel con corazón y cartel de letras
  g.fillStyle = '#ffffff'; rrect(g, 70, 140, 170, 210, 16); g.fill(); g.strokeStyle = '#80cbc4'; g.lineWidth = 6; g.stroke();
  drawHeart(g, 155, 225, 50, '#ef5350'); g.fillStyle = '#ef5350'; g.fillRect(118, 300, 74, 10); g.fillRect(118, 320, 50, 10);
  g.fillStyle = '#ffffff'; rrect(g, 770, 120, 170, 250, 16); g.fill(); g.stroke();
  g.fillStyle = '#37474f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [['E', 60], ['F P', 44], ['T O Z', 32], ['L P E D', 24], ['P E C F D', 18]].forEach(([s, f], i) => { g.font = `900 ${f}px sans-serif`; g.fillText(s, 855, 165 + i * 45); });
  // camilla
  g.fillStyle = '#b0bec5'; for (const x of [250, 740]) g.fillRect(x, 700, 18, 200);
  g.fillStyle = '#4db6ac'; rrect(g, 190, 630, 620, 80, 26); g.fill();
  g.fillStyle = '#ffffff'; rrect(g, 230, 622, 540, 30, 12); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.08)'; rrect(g, 190, 690, 620, 20, 10); g.fill();
}

function drawMain(g, t, v) {
  const P = S.P; const st = S.st;
  drawRoom(g, v);
  const breathe = Math.sin(t * 2) * 4;
  const shorts = shade(P.shirt, 0.72);
  // entra andando y se sube a la camilla; al final se va andando
  const ein = 1 - (1 - S.enter) ** 2;
  let dx = (1 - ein) * 700; let dy = 0;
  if (S.enter < 1) dy = -Math.abs(Math.sin(t * 11)) * 18 * (1 - S.enter) - (S.enter > 0.7 ? Math.sin(((S.enter - 0.7) / 0.3) * Math.PI) * 70 : 0);
  if (S.leave > 0) { dx = -(S.leave ** 1.6) * 900; dy = -Math.abs(Math.sin(t * 11)) * 18; }
  if (S.squirm > 0) dx += Math.sin(t * 40) * 8 * S.squirm;
  g.save(); g.translate(dx, dy);
  // sombra en la camilla
  g.fillStyle = 'rgba(0,0,0,0.08)'; ell(g, 500, 660, 190, 22); g.fill();
  // piernas (se balancean; con el martillo dan una patadita)
  for (const sx of [-1, 1]) {
    const x = 500 + sx * 60;
    g.fillStyle = shorts; ell(g, x, 665, 62, 44); g.fill();
    const kt = S.kickT[sx]; const kick = kt < 0.55 ? Math.sin((kt / 0.55) * Math.PI) : 0;
    const sw = Math.sin(t * 2.4 + (sx > 0 ? 1.7 : 0));
    g.save(); g.translate(x, 680); g.rotate(sw * 0.05); g.scale(1 + kick * 0.18, 1 - 0.05 * (1 + sw) * 0.5 - kick * 0.5); g.translate(-x, -680);
    g.fillStyle = shade(P.fur, 0.96); rrect(g, x - 34, 670, 68, 190, 30); g.fill();
    g.fillStyle = shade(P.fur, 0.9); ell(g, x, 870, 52 * (1 + kick * 0.3), 30 * (1 + kick * 0.6)); g.fill();
    g.fillStyle = P.fur2; ell(g, x, 878, 28 * (1 + kick * 0.3), 14 * (1 + kick * 0.6)); g.fill();
    if (sx === -1 && st.scrape) drawWound(g, st.scrape);
    if (st.bites) for (const b of st.bites.bumps) if (b.y > 690 && (sx < 0 ? b.x < 500 : b.x >= 500)) drawBite(g, b);
    g.restore();
  }
  // brazos
  const arm = (sx, broken) => {
    const sh = { x: 500 + sx * 132, y: 430 + breathe };
    const el2 = { x: 500 + sx * 162, y: 560 };
    const hand = { x: 500 + sx * 148, y: 668 };
    g.lineCap = 'round';
    g.strokeStyle = P.shirt; g.lineWidth = 74; g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(el2.x, el2.y - 40); g.stroke();
    g.strokeStyle = shade(P.fur, 0.97); g.lineWidth = 56; g.beginPath(); g.moveTo(el2.x, el2.y - 50); g.lineTo(el2.x, el2.y); g.lineTo(hand.x, hand.y); g.stroke();
    g.fillStyle = shade(P.fur, 0.97); ell(g, hand.x, hand.y + 8, 36, 34); g.fill();
    g.fillStyle = P.fur2; ell(g, hand.x, hand.y + 16, 18, 13); g.fill();
    if (broken) {
      const a = st.arm;
      if (a.cast < 1) { g.fillStyle = 'rgba(126,87,194,0.45)'; ell(g, 345, 610, 34, 46); g.fill(); g.fillStyle = 'rgba(126,87,194,0.3)'; ell(g, 345, 610, 46, 60); g.fill(); }
      if (a.cast > 0) {
        const n = a.cast;
        g.save(); g.lineCap = 'round';
        const y0 = 540; const y1 = y0 + (700 - y0) * n;
        if (a.color === 'arcoiris') { const rb = g.createLinearGradient(0, y0, 0, 700); ['#ef9a9a', '#ffe082', '#a5d6a7', '#90caf9', '#ce93d8'].forEach((c, i) => rb.addColorStop(i / 4, c)); g.strokeStyle = rb; }
        else g.strokeStyle = a.color === 'estrellas' ? '#283593' : a.color;
        g.lineWidth = 70;
        g.beginPath(); g.moveTo(el2.x - 4, y0); g.lineTo(el2.x - 4 + (hand.x - el2.x) * ((y1 - y0) / 160), y1); g.stroke();
        if (a.color === 'estrellas') for (let y = y0 + 14; y < y1 - 6; y += 26) drawStar(g, el2.x - 14 + ((y / 26) % 2) * 22 + (hand.x - el2.x) * ((y - y0) / 160), y, 7, '#fff59d');
        g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 3;
        for (let y = y0 + 10; y < y1; y += 18) { g.beginPath(); g.moveTo(el2.x - 36, y); g.lineTo(el2.x + 30, y + 8); g.stroke(); }
        g.restore();
      }
    }
  };
  // cuerpo
  g.fillStyle = P.shirt;
  g.beginPath(); g.moveTo(370, 410 + breathe); g.quadraticCurveTo(500, 380 + breathe, 630, 410 + breathe); g.quadraticCurveTo(660, 560, 620, 670); g.lineTo(380, 670); g.quadraticCurveTo(340, 560, 370, 410 + breathe); g.fill();
  g.fillStyle = shade(P.shirt, 1.15); g.beginPath(); g.moveTo(450, 400 + breathe); g.lineTo(500, 450 + breathe); g.lineTo(550, 400 + breathe); g.closePath(); g.fill();
  g.fillStyle = shade(P.shirt, 0.85); rrect(g, 540, 520, 60, 50, 10); g.fill();
  arm(-1, !!st.arm); arm(1, false);
  // cabestrillo
  if (st.arm && st.arm.cast >= 1) {
    g.strokeStyle = '#ffd54f'; g.lineWidth = 28; g.lineCap = 'round';
    g.beginPath(); g.moveTo(590, 418); g.quadraticCurveTo(470, 470, 392, 640); g.stroke();
    g.fillStyle = '#fff59d'; g.strokeStyle = '#f9a825'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(286, 596); g.quadraticCurveTo(290, 718, 356, 716); g.quadraticCurveTo(424, 706, 414, 600); g.quadraticCurveTo(350, 625, 286, 596); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(249,168,37,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(300, 640); g.quadraticCurveTo(350, 660, 404, 640); g.stroke();
  }
  // picaduras de los brazos
  if (st.bites) for (const b of st.bites.bumps) if (b.y <= 690) drawBite(g, b);
  // dolor de tripa
  if (st.tummy && !solvedNow('tummy')) {
    g.strokeStyle = `rgba(255,112,67,${0.5 + 0.3 * Math.sin(t * 5)})`; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.45 + t * 3; const r = 8 + i * 1.1; g.lineTo(BELLY.x + Math.cos(a) * r, BELLY.y + Math.sin(a) * r * 0.8); } g.stroke();
  }
  if (st.tummy?.bottle) {
    g.save(); g.translate(BELLY.x, BELLY.y + 10); g.rotate(-0.15);
    g.fillStyle = '#e53935'; rrect(g, -62, -42, 124, 84, 28); g.fill();
    g.fillStyle = '#ef9a9a'; rrect(g, -48, -32, 96, 14, 7); g.fill();
    g.fillStyle = '#b71c1c'; rrect(g, 56, -14, 24, 28, 6); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 20, -8); g.lineTo(i * 20, 28); g.stroke(); }
    g.restore();
    if (Math.random() < 0.05) S.fx.add({ x: BELLY.x + rnd(-40, 40), y: BELLY.y - 30, vx: 0, vy: -60, kind: 'mist', size: 10, color: 'rgba(255,171,145,0.5)', life: 0.8 });
  }
  // pegatinas
  for (const k of S.stickers) { g.save(); g.translate(k.x, k.y); g.rotate(k.rot); drawSticker(g, 0, 0, 22, k.k); g.restore(); }
  // cabeza
  const fever = st.fever && !solvedNow('fever');
  const sneezing = S.sneeze > 0;
  drawHead(g, P, HEAD.x, HEAD.y + breathe * 0.5 + (sneezing ? Math.sin(S.sneeze * 30) * 6 : 0), HEAD.r, { expr: sneezing ? 'pain' : S.expr, t, fever, look: S.ptr ? { x: (S.ptr.x - 500) / 400, y: (S.ptr.y - 250) / 400 } : { x: 0, y: 0 }, mouth: S.lolly ? 'happy' : undefined });
  // fiebre: gotas de sudor
  if (fever) {
    for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i * 0.5) % 1; g.fillStyle = `rgba(129,212,250,${1 - k})`; const x = 390 + i * 230; const y = 180 + k * 60; g.beginPath(); g.moveTo(x, y - 14); g.quadraticCurveTo(x + 10, y, x, y + 8); g.quadraticCurveTo(x - 10, y, x, y - 14); g.fill(); }
  }
  if (st.fever?.cloth) {
    g.save(); g.translate(FOREHEAD.x, FOREHEAD.y - 18); g.rotate(-0.06);
    g.fillStyle = '#4fc3f7'; rrect(g, -88, -24, 176, 48, 16); g.fill(); g.fillStyle = '#81d4fa'; rrect(g, -88, -24, 176, 16, 10); g.fill();
    g.restore();
  }
  // resfriado: nariz roja y moquillo
  if (st.cold && st.cold.snot > 0) {
    g.fillStyle = 'rgba(239,83,80,0.35)'; ell(g, NOSE.x, NOSE.y - 4, 30, 20); g.fill();
    const k = (Math.sin(t * 1.5) * 0.5 + 0.5) * st.cold.snot;
    g.fillStyle = 'rgba(178,223,219,0.9)'; g.beginPath(); g.moveTo(NOSE.x + 10, NOSE.y + 8); g.quadraticCurveTo(NOSE.x + 22, NOSE.y + 20 + k * 20, NOSE.x + 14, NOSE.y + 26 + k * 24); g.quadraticCurveTo(NOSE.x + 4, NOSE.y + 20 + k * 14, NOSE.x + 10, NOSE.y + 8); g.fill();
  }
  // ojo rojo
  if (st.eye && !st.eye.done) { g.fillStyle = 'rgba(244,67,54,0.25)'; ell(g, EYE.x, EYE.y, 30, 34); g.fill(); g.fillStyle = 'rgba(129,212,250,0.9)'; ell(g, EYE.x + 14, EYE.y + 36 + Math.sin(t * 3) * 4, 6, 9); g.fill(); }
  // oído: rayitos de dolor
  if (st.ear && !st.ear.done) {
    g.strokeStyle = '#ff7043'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const a = -0.6 + i * 0.6 + Math.sin(t * 6) * 0.08; g.beginPath(); g.moveTo(EAR.x + 30 + Math.cos(a) * 30, EAR.y + Math.sin(a) * 30); g.lineTo(EAR.x + 30 + Math.cos(a) * 58, EAR.y + Math.sin(a) * 58); g.stroke(); }
  }
  // chichón
  if (st.bump && st.bump.size > 0.05) {
    const r = 34 * st.bump.size + 6;
    g.fillStyle = shade(P.fur, 0.92); ell(g, BUMP.x, BUMP.y, r, r * 0.85); g.fill();
    g.fillStyle = `rgba(126,87,194,${0.35 * st.bump.size})`; ell(g, BUMP.x, BUMP.y, r * 0.8, r * 0.7); g.fill();
    for (let i = 0; i < 3; i++) { const a = t * 3 + (i / 3) * Math.PI * 2; drawStar(g, BUMP.x + Math.cos(a) * 70, BUMP.y - 30 + Math.sin(a) * 22, 12 * st.bump.size + 4, '#ffd54f'); }
  }
  g.restore();
  // mosquito
  const m = st.bites?.mosq;
  if (m && m.y > -100) {
    g.save(); g.translate(m.x, m.y);
    g.fillStyle = 'rgba(220,240,255,0.8)'; ell(g, -8, -12, 12, 7, -0.5 + Math.sin(t * 60) * 0.4); g.fill(); ell(g, 8, -12, 12, 7, 0.5 - Math.sin(t * 60) * 0.4); g.fill();
    g.fillStyle = '#455a64'; ell(g, 0, 0, 14, 7); g.fill(); ell(g, -14, -2, 7, 6); g.fill();
    g.strokeStyle = '#455a64'; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, -2); g.lineTo(-32, 4); g.stroke();
    g.restore();
  }
  // termómetro midiendo
  if (S.measureT > 0 && S.ptr) { g.fillStyle = 'rgba(255,255,255,0.9)'; ell(g, S.ptr.x, S.ptr.y - 70, 34, 34); g.fill(); g.strokeStyle = '#ef5350'; g.lineWidth = 7; g.beginPath(); g.arc(S.ptr.x, S.ptr.y - 70, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, S.measureT / 1.1)); g.stroke(); }
  // piruleta en la mano
  if (S.lolly) { g.save(); g.translate(660, 690); g.rotate(-0.4); g.scale(1.5, 1.5); g.translate(-30, -30); drawTool(g, 'lolly'); g.restore(); }
  // rayos X
  if (S.stage.down && S.tool === 'xray' && S.ptr) drawXray(g, S.ptr, t);
  if (st.arm && st.arm.found >= 1 && st.arm.cast < 0.3) {
    g.save(); g.globalAlpha = 0.85;
    g.fillStyle = '#0b1a26'; rrect(g, 360 - 160, 470, 120, 170, 12); g.fill();
    g.strokeStyle = '#e0f7fa'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(250, 490); g.lineTo(258, 560); g.moveTo(262, 572); g.lineTo(270, 620); g.stroke();
    g.strokeStyle = '#ff5252'; g.lineWidth = 4; g.beginPath(); g.moveTo(244, 566); g.lineTo(256, 560); g.lineTo(262, 572); g.lineTo(276, 566); g.stroke();
    g.restore();
  }
}

function drawBite(g, b) {
  if (b.a <= 0.02) return;
  g.fillStyle = `rgba(239,83,80,${0.35 * b.a})`; ell(g, b.x, b.y, 22, 22); g.fill();
  g.fillStyle = `rgba(229,57,53,${0.9 * b.a})`; ell(g, b.x, b.y, 10, 10); g.fill();
  g.fillStyle = `rgba(255,255,255,${0.6 * b.a})`; ell(g, b.x - 3, b.y - 3, 3, 3); g.fill();
}
function drawWound(g, s) {
  if (!s.plaster) {
    g.fillStyle = 'rgba(229,57,53,0.75)'; ell(g, KNEE.x, KNEE.y, 44, 30); g.fill();
    g.strokeStyle = 'rgba(183,28,28,0.7)'; g.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(KNEE.x - 30 + i * 4, KNEE.y - 14 + i * 3); g.lineTo(KNEE.x + 24 + i * 4, KNEE.y - 8 + i * 3); g.stroke(); }
    if (s.disinf > 0) { g.fillStyle = `rgba(255,183,77,${0.35 * s.disinf})`; ell(g, KNEE.x, KNEE.y, 48, 34); g.fill(); }
    for (const dd of s.dirt) if (dd.a > 0.02) { g.fillStyle = `rgba(109,76,65,${dd.a})`; ell(g, dd.x, dd.y, dd.r, dd.r * 0.8); g.fill(); }
    for (const sp of s.splinters) if (!sp.out) drawSplinter(g, sp.x, sp.y, sp.ang);
  } else {
    g.save(); g.translate(KNEE.x, KNEE.y); g.rotate(s.plaster.ang);
    g.fillStyle = s.plaster.color; rrect(g, -62, -22, 124, 44, 22); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; rrect(g, -22, -16, 44, 32, 6); g.fill();
    plasterDeco(g, s.plaster.id, 1);
    g.restore();
  }
}
export function plasterDeco(g, id, k) {
  if (id === 'star') drawStar(g, 0, 0, 12 * k, '#ffb300');
  if (id === 'heart') drawHeart(g, 0, 0, 9 * k, '#ec407a');
  if (id === 'dino') { g.fillStyle = '#43a047'; ell(g, 0, 3 * k, 12 * k, 7 * k); g.fill(); ell(g, 10 * k, -4 * k, 6 * k, 5 * k); g.fill(); }
  if (id === 'unicornio') {
    g.fillStyle = '#ffffff'; ell(g, 0, 2 * k, 10 * k, 8 * k); g.fill();
    g.fillStyle = '#ffd54f'; g.beginPath(); g.moveTo(-3 * k, -5 * k); g.lineTo(2 * k, -16 * k); g.lineTo(4 * k, -4 * k); g.closePath(); g.fill();
    g.fillStyle = '#f48fb1'; ell(g, -8 * k, -2 * k, 4 * k, 6 * k); g.fill(); g.fillStyle = '#ce93d8'; ell(g, -10 * k, 4 * k, 3 * k, 5 * k); g.fill();
  }
  if (id === 'coche') {
    g.fillStyle = '#e53935'; rrect(g, -13 * k, -4 * k, 26 * k, 9 * k, 3 * k); g.fill(); rrect(g, -7 * k, -10 * k, 13 * k, 8 * k, 3 * k); g.fill();
    g.fillStyle = '#263238'; ell(g, -7 * k, 6 * k, 3.5 * k, 3.5 * k); g.fill(); ell(g, 7 * k, 6 * k, 3.5 * k, 3.5 * k); g.fill();
    g.fillStyle = '#b3e5fc'; g.fillRect(-4 * k, -8 * k, 7 * k, 4 * k);
  }
}
function drawSplinter(g, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = '#8d6e63'; g.beginPath(); g.moveTo(-22, -3); g.lineTo(18, -2); g.lineTo(24, 0); g.lineTo(18, 2); g.lineTo(-22, 3); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-18, -2, 30, 1.5);
  g.restore();
}
export function drawSticker(g, x, y, s, k) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#ffffff'; ell(g, 0, 0, s * 1.15, s * 1.15); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = 2; g.stroke();
  if (k === 'star') drawStar(g, 0, 0, s, '#ffca28');
  else if (k === 'heart') drawHeart(g, 0, 0, s * 0.85, '#ff4f8b');
  else if (k === 'dino') { g.fillStyle = '#66bb6a'; ell(g, 0, s * 0.2, s * 0.7, s * 0.42); g.fill(); ell(g, s * 0.55, -s * 0.2, s * 0.32, s * 0.28); g.fill(); g.fillStyle = '#ffb74d'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * s * 0.3 - s * 0.12, -s * 0.15); g.lineTo(i * s * 0.3, -s * 0.42); g.lineTo(i * s * 0.3 + s * 0.12, -s * 0.15); g.fill(); } g.fillStyle = '#212121'; ell(g, s * 0.62, -s * 0.25, s * 0.06, s * 0.06); g.fill(); }
  else if (k === 'corona') { g.fillStyle = '#ffca28'; g.beginPath(); g.moveTo(-s * 0.8, s * 0.45); g.lineTo(-s * 0.8, -s * 0.3); g.lineTo(-s * 0.4, s * 0.05); g.lineTo(0, -s * 0.6); g.lineTo(s * 0.4, s * 0.05); g.lineTo(s * 0.8, -s * 0.3); g.lineTo(s * 0.8, s * 0.45); g.closePath(); g.fill(); g.fillStyle = '#e53935'; ell(g, 0, s * 0.2, s * 0.13, s * 0.13); g.fill(); }
  else if (k === 'arcoiris') { ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = s * 0.14; g.beginPath(); g.arc(0, s * 0.35, s * (0.85 - i * 0.15), Math.PI, 0); g.stroke(); }); }
  else if (k === 'flower') { g.fillStyle = '#ba68c8'; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ell(g, Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.38, s * 0.38); g.fill(); } g.fillStyle = '#ffeb3b'; ell(g, 0, 0, s * 0.3, s * 0.3); g.fill(); }
  else { g.fillStyle = '#ffd54f'; ell(g, 0, 0, s * 0.9, s * 0.9); g.fill(); g.fillStyle = '#5d4037'; ell(g, -s * 0.3, -s * 0.2, s * 0.1, s * 0.14); g.fill(); ell(g, s * 0.3, -s * 0.2, s * 0.1, s * 0.14); g.fill(); g.strokeStyle = '#5d4037'; g.lineWidth = s * 0.1; g.beginPath(); g.arc(0, s * 0.05, s * 0.45, 0.3, Math.PI - 0.3); g.stroke(); }
  g.restore();
}

function drawXray(g, p, t) {
  const R = 140;
  g.save(); ell(g, p.x, p.y, R, R); g.clip();
  g.fillStyle = '#071521'; g.fillRect(p.x - R, p.y - R, R * 2, R * 2);
  g.strokeStyle = 'rgba(77,208,225,0.12)'; g.lineWidth = 2;
  for (let y = p.y - R; y < p.y + R; y += 8) { g.beginPath(); g.moveTo(p.x - R, y + ((t * 60) % 8)); g.lineTo(p.x + R, y + ((t * 60) % 8)); g.stroke(); }
  g.strokeStyle = 'rgba(225,245,254,0.9)'; g.fillStyle = 'rgba(225,245,254,0.85)'; g.lineCap = 'round';
  // cráneo
  ell(g, HEAD.x, HEAD.y - 10, 120, 118); g.lineWidth = 16; g.stroke();
  for (const sx of [-1, 1]) { g.fillStyle = '#071521'; ell(g, HEAD.x + sx * 50, HEAD.y - 10, 30, 34); g.fill(); }
  g.fillStyle = 'rgba(225,245,254,0.85)';
  for (let i = -3; i <= 3; i++) { rrect(g, HEAD.x + i * 16 - 6, HEAD.y + 70, 12, 22, 4); g.fill(); }
  // columna y costillas
  for (let y = 410; y < 660; y += 28) { rrect(g, 488, y, 24, 20, 6); g.fill(); }
  g.lineWidth = 9;
  for (let i = 0; i < 5; i++) { const y = 450 + i * 34; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(500, y); g.quadraticCurveTo(500 + sx * 100, y - 16, 500 + sx * 120, y + 22); g.stroke(); } }
  // brazos y piernas
  g.lineWidth = 16;
  for (const sx of [-1, 1]) {
    g.beginPath(); g.moveTo(500 + sx * 132, 440); g.lineTo(500 + sx * 160, 550); g.stroke();
    const broken = sx === -1 && S.st.arm;
    if (broken) {
      g.beginPath(); g.moveTo(340, 565); g.lineTo(343, 605); g.moveTo(346, 620); g.lineTo(350, 668); g.stroke();
      g.strokeStyle = '#ff5252'; g.lineWidth = 5; ell(g, 344, 612, 34 + Math.sin(t * 8) * 4, 34 + Math.sin(t * 8) * 4); g.stroke();
      g.strokeStyle = 'rgba(225,245,254,0.9)'; g.lineWidth = 16;
    } else { g.beginPath(); g.moveTo(500 + sx * 160, 565); g.lineTo(500 + sx * 148, 668); g.stroke(); }
    g.beginPath(); g.moveTo(500 + sx * 60, 650); g.lineTo(500 + sx * 60, 690); g.moveTo(500 + sx * 60, 700); g.lineTo(500 + sx * 60, 860); g.stroke();
  }
  g.restore();
  g.strokeStyle = '#263238'; g.lineWidth = 16; ell(g, p.x, p.y, R, R); g.stroke();
  g.strokeStyle = '#4dd0e1'; g.lineWidth = 4; ell(g, p.x, p.y, R - 8, R - 8); g.stroke();
}

function closeBg(g, v, c) {
  const gr = g.createRadialGradient(500, 500, 100, 500, 500, 900);
  gr.addColorStop(0, shade(c, 1.05)); gr.addColorStop(1, shade(c, 0.9));
  g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
}

function drawThroat(g, t, v) {
  const P = S.P; const th = S.st.cold.throat;
  closeBg(g, v, P.fur);
  g.fillStyle = P.fur2; ell(g, 500, 560, 470, 360); g.fill();
  g.fillStyle = shade(P.lip, 0.95); ell(g, 500, 520, 380, 330); g.fill();
  g.save(); ell(g, 500, 520, 350, 300); g.clip();
  const ins = g.createRadialGradient(500, 480, 20, 500, 520, 350);
  ins.addColorStop(0, '#2a0a10'); ins.addColorStop(0.55, mixRed('#6e1f2b', th.red)); ins.addColorStop(1, mixRed('#a3384a', th.red));
  g.fillStyle = ins; g.fillRect(150, 220, 700, 600);
  // amígdalas
  for (const sx of [-1, 1]) { g.fillStyle = mixRed('#e57390', th.red); ell(g, 500 + sx * 150, 470, 60 + th.red * 20, 90 + th.red * 20); g.fill(); }
  g.fillStyle = mixRed('#e07a8e', th.red); g.beginPath(); g.moveTo(470, 230); g.quadraticCurveTo(468, 380, 500, 395); g.quadraticCurveTo(532, 380, 530, 230); g.fill();
  // dientes de arriba y lengua
  g.fillStyle = '#f07c98'; g.fillRect(150, 215, 700, 45);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#fffdf6'; rrect(g, 180 + i * 82, 240, 74, 70, [6, 6, 22, 22]); g.fill(); g.strokeStyle = 'rgba(150,120,90,0.3)'; g.lineWidth = 3; g.stroke(); }
  const tg = g.createLinearGradient(0, 620, 0, 820); tg.addColorStop(0, '#ff8fa3'); tg.addColorStop(1, '#e05a78');
  g.fillStyle = tg; ell(g, 500, 760, 300, 160); g.fill();
  // palito para bajar la lengua
  g.fillStyle = '#f3e0b5'; rrect(g, 420, 640, 360, 40, 20); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3; g.stroke();
  for (const gm of th.germs) if (gm.hp > 0) drawGerm(g, gm, t);
  g.restore();
  if (S.stage.down && S.tool === 'lamp' && S.ptr) { const gr = g.createRadialGradient(S.ptr.x, S.ptr.y, 10, S.ptr.x, S.ptr.y, 170); gr.addColorStop(0, 'rgba(255,249,196,0.6)'); gr.addColorStop(1, 'rgba(255,249,196,0)'); g.fillStyle = gr; ell(g, S.ptr.x, S.ptr.y, 170, 170); g.fill(); }
}
function mixRed(c, k) { return k > 0 ? blend(c, '#ff1744', 0.35 * k) : c; }
function blend(a, b, t) {
  const A = parseInt(a.slice(1), 16); const B = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function drawGerm(g, gm, t) {
  const s = 40; const b = Math.sin(t * 7 + gm.ph) * 0.12;
  g.save(); g.translate(gm.x + Math.sin(t * 2 + gm.ph) * 14, gm.y + Math.cos(t * 1.7 + gm.ph) * 10); g.scale(1 + b, 1 - b);
  g.fillStyle = gm.c; g.globalAlpha = Math.max(0.3, gm.hp);
  g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const r = i % 2 ? s : s * 1.22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  for (const sx of [-1, 1]) { g.fillStyle = '#fff'; ell(g, sx * s * 0.32, -s * 0.05, s * 0.24, s * 0.28); g.fill(); g.fillStyle = '#212121'; ell(g, sx * s * 0.32, 0, s * 0.11, s * 0.14); g.fill(); }
  g.strokeStyle = '#212121'; g.lineWidth = 3; g.beginPath(); g.arc(0, s * 0.3, s * 0.25, 0.2, Math.PI - 0.2); g.stroke();
  g.restore();
}

function drawEar(g, t, v) {
  const P = S.P; const e = S.st.ear;
  closeBg(g, v, P.fur);
  // oreja grande
  g.fillStyle = shade(P.fur, 0.95); ell(g, 520, 500, 330, 400); g.fill(); g.strokeStyle = shade(P.fur, 0.8); g.lineWidth = 8; g.stroke();
  g.fillStyle = P.inner || shade(P.fur2, 0.95); ell(g, 520, 500, 250, 320); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 18; g.beginPath(); g.ellipse(520, 500, 200, 270, 0, -1.2, 2.2); g.stroke();
  // conducto
  const gr = g.createRadialGradient(520, 520, 10, 520, 520, 170);
  gr.addColorStop(0, '#2a1410'); gr.addColorStop(0.6, '#6d3a2e'); gr.addColorStop(1, shade(P.inner || '#e9a98f', 0.8));
  g.fillStyle = gr; ell(g, 520, 520, 120, 160); g.fill();
  for (const w of e.wax) {
    if (w.a <= 0.02) continue;
    g.fillStyle = `rgba(196,154,60,${w.a})`;
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const r = w.r * (0.7 + 0.3 * Math.sin(i * 2.3)) * (0.5 + 0.5 * w.a); g.lineTo(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r); } g.fill();
    g.fillStyle = `rgba(255,255,255,${0.35 * w.a})`; ell(g, w.x - w.r * 0.3, w.y - w.r * 0.3, w.r * 0.25, w.r * 0.15); g.fill();
  }
  if (e.bug && e.bug.y > -100) {
    g.save(); g.translate(e.bug.x, e.bug.y); g.rotate(Math.sin(t * 5) * 0.2);
    if (e.bug.fly) { g.fillStyle = 'rgba(220,240,255,0.7)'; ell(g, -22, -18, 22, 12, -0.6 + Math.sin(t * 50) * 0.5); g.fill(); ell(g, 22, -18, 22, 12, 0.6 - Math.sin(t * 50) * 0.5); g.fill(); }
    g.fillStyle = '#e53935'; ell(g, 0, 0, 30, 26); g.fill();
    g.strokeStyle = '#212121'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 26); g.stroke();
    g.fillStyle = '#212121'; ell(g, 0, -26, 16, 12); g.fill();
    for (const [x, y] of [[-14, -6], [14, -6], [-12, 12], [12, 12]]) { ell(g, x, y, 5, 5); g.fill(); }
    g.fillStyle = '#fff'; ell(g, -5, -29, 3, 3); g.fill(); ell(g, 5, -29, 3, 3); g.fill();
    g.restore();
  }
  for (let i = 0; i < e.drops; i++) { g.fillStyle = 'rgba(129,212,250,0.5)'; ell(g, 520, 600 + i * 10, 80 - i * 20, 20); g.fill(); }
}

function drawEye(g, t, v) {
  const P = S.P; const e = S.st.eye;
  closeBg(g, v, P.fur);
  const blink = (S.blink > 0) || (t % 3.7 < 0.12);
  // ojo grande
  g.save();
  ell(g, 500, 510, 300, blink ? 20 : 190); g.clip();
  g.fillStyle = '#ffffff'; g.fillRect(150, 300, 700, 420);
  if (e.red > 0) {
    g.strokeStyle = `rgba(229,57,53,${0.55 * e.red})`; g.lineWidth = 4;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(500 + Math.cos(a) * 290, 510 + Math.sin(a) * 180); g.quadraticCurveTo(500 + Math.cos(a + 0.2) * 220, 510 + Math.sin(a + 0.2) * 150, 500 + Math.cos(a) * 160, 510 + Math.sin(a) * 120); g.stroke(); }
    g.fillStyle = `rgba(239,83,80,${0.18 * e.red})`; g.fillRect(150, 300, 700, 420);
  }
  const lx = S.ptr ? (S.ptr.x - 500) * 0.06 : 0; const ly = S.ptr ? (S.ptr.y - 500) * 0.04 : 0;
  const ir = g.createRadialGradient(500 + lx, 510 + ly, 20, 500 + lx, 510 + ly, 130);
  ir.addColorStop(0, '#8d6e63'); ir.addColorStop(0.7, '#5d4037'); ir.addColorStop(1, '#3e2723');
  g.fillStyle = ir; ell(g, 500 + lx, 510 + ly, 125, 125); g.fill();
  g.fillStyle = '#120a08'; ell(g, 500 + lx, 510 + ly, 55, 55); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; ell(g, 460 + lx, 470 + ly, 26, 20); g.fill(); ell(g, 545 + lx, 560 + ly, 10, 10); g.fill();
  for (const s of e.specks) if (!s.gone) { g.fillStyle = '#6d4c41'; ell(g, s.x, s.y, 9, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; ell(g, s.x + 3, s.y + 3, 9, 7); g.fill(); }
  g.restore();
  // párpados y pestañas
  g.strokeStyle = shade(P.fur, 0.6); g.lineWidth = 22;
  g.beginPath(); g.ellipse(500, 510, 300, blink ? 20 : 190, 0, Math.PI, Math.PI * 2); g.stroke();
  g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = shade(P.fur, 0.45);
  for (let i = 0; i < 7; i++) { const a = Math.PI + 0.45 + i * 0.37; const x = 500 + Math.cos(a) * 300; const y = 510 + Math.sin(a) * (blink ? 20 : 190); const ox = Math.cos(a) * 46; const oy = Math.sin(a) * 46; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + ox * 0.6, y + oy * 0.6 - 4, x + ox + (i - 3) * 6, y + oy - 18); g.stroke(); }
  g.strokeStyle = shade(P.fur, 0.7); g.lineWidth = 12; g.beginPath(); g.ellipse(500, 510, 300, blink ? 20 : 190, 0, 0, Math.PI); g.stroke();
  // gotas cayendo
  for (const d of e.drops) { g.fillStyle = 'rgba(79,195,247,0.95)'; g.beginPath(); g.moveTo(d.x, d.y - 26); g.quadraticCurveTo(d.x + 18, d.y, d.x, d.y + 14); g.quadraticCurveTo(d.x - 18, d.y, d.x, d.y - 26); g.fill(); }
  // bote de gotas arriba
  g.save(); g.translate(S.ptr && S.tool === 'drops' ? Math.max(300, Math.min(700, S.ptr.x)) : 500, 40); g.rotate(Math.PI * 0.75); g.scale(2, 2); g.translate(-16, -16); drawTool(g, 'drops'); g.restore();
}

// mano que señala dónde usar la herramienta si el peque no sabe qué hacer
function drawHand(g, t) {
  if (S.stage.down || !S.tool || S.allDone) return;
  if (S.tool !== nextTool()) return;
  const since = (performance.now() - (S.stage.touchT || 0)) / 1000;
  if (since < 4) return;
  const p = where(S.tool); if (!p) return;
  const k = Math.sin(t * 5) * 12;
  g.save(); g.globalAlpha = 0.85; g.font = '90px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('👆', p.x + 20, p.y + 70 + k);
  g.restore();
}

function drawCursor(g, t) {
  const p = S.ptr; if (!p || !S.tool || !S.stage.down) return;
  if (S.tool === 'xray' || (S.scene === 'eye' && S.tool === 'drops')) return;
  g.save(); g.translate(p.x, p.y);
  if (S.tool === 'cotton' || S.tool === 'cream' || S.tool === 'swab' || S.tool === 'ice') g.rotate(Math.sin(t * 20) * 0.08);
  g.scale(2.1, 2.1); g.translate(-TIP.x, -TIP.y);
  g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 10; g.shadowOffsetY = 6;
  drawTool(g, S.tool, toolOpt(S.tool));
  g.restore();
}
void rgba; void drawSpark;

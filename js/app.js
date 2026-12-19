import { db } from './db.js';
import { BUILTIN, CATEGORIES } from './drawings.js';
import { Editor } from './editor.js';
import { initMemory } from './memory.js';
import { initCommon } from './common.js';
import { initPuzzle } from './puzzle.js';
import { initBubbles } from './bubbles.js';
import { initDots } from './dots.js';
import { initDiff } from './diff.js';
import { initCreator } from './creator.js';
import { initShadows } from './shadows.js';
import { initPiano } from './piano.js';
import { initTracing } from './tracing.js';
import { initMaze } from './maze.js';
import { initWordsearch } from './wordsearch.js';
import { initRacers } from './racer.js';
import { initMoto } from './moto.js';
import { initLife } from './life.js';
import { initDentist } from './dentist.js';
import { initDoctor } from './doctor.js';
import { lineFromSvgUrl, lineFromPhoto, loadImageFromBlob, canvasToBlob, canvasToBlobSync } from './lineart.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

const COLORS = [
  '#e53935', '#fb8c00', '#ffb300', '#fdd835', '#fff3c4', '#7cb342',
  '#2e7d32', '#26a69a', '#4fc3f7', '#1e88e5', '#283593', '#8e24aa',
  '#ce93d8', '#f06292', '#d81b60', '#ffd7b5', '#e0a878', '#a1887f',
  '#8d5524', '#4e342e', '#ffffff', '#bdbdbd', '#757575', '#212121',
];
const EMOJIS = ['🐉', '👑', '⭐', '🌸', '🦄', '🚀', '🦖', '🦋', '⚽', '🐱', '🐶', '🌈', '🤖', '🏰'];
const PROFILE_COLORS = ['#4f8cff', '#ff6fae'];
const DEFAULT_PROFILES = [
  { id: 'p1', name: 'Hijo', emoji: '🐉', fav: 'luchadores', confine: true },
  { id: 'p2', name: 'Hija', emoji: '👑', fav: 'princesas', confine: true },
];

const state = { profiles: [], profile: null, sheet: null };
let urls = [];
const lineCache = new Map();

// ---------- utilidades ----------
function show(name) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${name}`));
}

function objectUrl(blob) {
  const u = URL.createObjectURL(blob);
  urls.push(u);
  return u;
}

function releaseUrls() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}

function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  Object.assign(e, props);
  for (const c of children) if (c != null) e.append(c);
  return e;
}

// Ventana propia (sin alert/confirm del sistema).
function dialog({ text, input = false, buttons }) {
  return new Promise((resolve) => {
    const box = $('#dialog');
    const inp = $('#dlg-input');
    $('#dlg-text').textContent = text;
    inp.hidden = !input;
    inp.value = '';
    const wrap = $('#dlg-buttons');
    wrap.replaceChildren(...buttons.map((b) => {
      const btn = el('button', { className: `big-btn ${b.primary ? 'primary' : ''} ${b.danger ? 'danger' : ''}`, textContent: b.label });
      btn.onclick = () => { box.hidden = true; resolve({ value: b.value, input: inp.value }); };
      return btn;
    }));
    box.hidden = false;
    if (input) setTimeout(() => inp.focus(), 50);
  });
}

// ---------- perfiles ----------
async function loadProfiles() {
  const saved = await db.get('kv', 'profiles');
  state.profiles = saved || DEFAULT_PROFILES.map((p) => ({ ...p }));
  state.profiles.forEach((p, i) => {
    if (!p.fav) p.fav = DEFAULT_PROFILES[i]?.fav || 'luchadores';
    if (p.confine === undefined) p.confine = true;
  });
}

function saveProfiles() {
  return db.put('kv', state.profiles, 'profiles');
}

function renderHome() {
  $('#profiles').replaceChildren(...state.profiles.map((p, i) => {
    const b = el('button', { className: 'profile-card' },
      el('span', { className: 'profile-emoji', textContent: p.emoji }),
      el('span', { className: 'profile-name', textContent: p.name }),
      el('span', { className: 'profile-games', textContent: '🎨 🃏' }));
    b.style.setProperty('--c', PROFILE_COLORS[i % PROFILE_COLORS.length]);
    b.onclick = () => openMenu(p);
    return b;
  }));
}

// ---------- menú ----------
function openMenu(profile) {
  state.profile = profile;
  $('#menu-title').textContent = `${profile.emoji} ${profile.name}`;
  show('menu');
}

// ---------- galería ----------
async function openGallery(profile) {
  state.profile = profile;
  $('#gallery-title').textContent = `${profile.emoji} ${profile.name}`;
  show('gallery');
  await renderGallery();
}

function sheetCard(sheet, imgBlobOrUrl) {
  const src = typeof imgBlobOrUrl === 'string' ? imgBlobOrUrl : objectUrl(imgBlobOrUrl);
  const b = el('button', { className: 'sheet-card' },
    el('span', { className: 'thumb' }, el('img', { src, alt: '', draggable: false })),
    el('span', { className: 'sheet-name', textContent: sheet.name }));
  b.onclick = () => openEditor(sheet);
  return b;
}

async function renderGallery() {
  const p = state.profile;
  const [sheets, progress] = await Promise.all([db.all('sheets'), db.all('progress')]);
  const prog = new Map();
  for (const x of progress) {
    const [pid, sid] = x.key.split('|');
    if (pid === p.id) prog.set(sid, x);
  }
  releaseUrls();
  const mine = sheets.filter((s) => !s.owner || s.owner === p.id).sort((a, b) => b.created - a.created);
  $('#mine-title').hidden = mine.length === 0;
  $('#grid-mine').replaceChildren(...mine.map((s) => sheetCard(s, prog.get(s.id)?.thumb || s.line)));
  const cats = [...CATEGORIES].sort((a, b) => (b.id === p.fav) - (a.id === p.fav));
  $('#builtin-sections').replaceChildren(...cats.flatMap((c) => [
    el('h3', { className: 'section-title', textContent: c.name }),
    el('div', { className: 'grid' }, ...BUILTIN.filter((s) => s.cat === c.id).map((s) => sheetCard(s, prog.get(s.id)?.thumb || s.src))),
  ]));
}

// ---------- editor ----------
const editor = new Editor({
  stage: $('#stage'),
  paper: $('#paper'),
  colorCanvas: $('#cv-color'),
  lineCanvas: $('#cv-line'),
  onChange: scheduleSave,
});

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 1200);
}

async function saveNow() {
  clearTimeout(saveTimer);
  if (!editor.dirty || !state.sheet || !state.profile) return;
  editor.dirty = false;
  const key = `${state.profile.id}|${state.sheet.id}`;
  try {
    const color = await canvasToBlob(editor.colorCanvas);
    const thumb = await canvasToBlob(editor.composite(320), 'image/jpeg', 0.85);
    await db.put('progress', { key, color, thumb, updated: Date.now() });
  } catch (err) {
    editor.dirty = true;
    console.error(err);
  }
}

async function getLine(sheet) {
  if (sheet.builtin) {
    if (!lineCache.has(sheet.id)) lineCache.set(sheet.id, await lineFromSvgUrl(sheet.src));
    return lineCache.get(sheet.id);
  }
  return loadImageFromBlob(sheet.line);
}

async function openEditor(sheet) {
  state.sheet = sheet;
  setTool('brush');
  editor.confine = state.profile.confine !== false;
  const paper = $('#paper');
  paper.style.visibility = 'hidden';
  show('editor');
  const [line, saved] = await Promise.all([getLine(sheet), db.get('progress', `${state.profile.id}|${sheet.id}`)]);
  const colorImg = saved?.color ? await loadImageFromBlob(saved.color) : null;
  editor.load(line, colorImg);
  paper.style.visibility = 'visible';
}

async function closeEditor() {
  await saveNow();
  state.sheet = null;
  show('gallery');
  await renderGallery();
}

function buildPalette() {
  $('#palette').replaceChildren(...COLORS.map((c, i) => {
    const b = el('button', { className: `swatch ${i === 0 ? 'active' : ''}`, ariaLabel: c });
    b.style.setProperty('--c', c);
    b.onclick = () => {
      editor.color = c;
      if (editor.tool === 'eraser') setTool('brush');
      $$('.swatch').forEach((s) => s.classList.toggle('active', s === b));
    };
    return b;
  }));
  editor.color = COLORS[0];
}

function setTool(tool) {
  editor.tool = tool;
  $$('.tool').forEach((t) => t.classList.toggle('active', t.dataset.tool === tool));
}

function shareImage() {
  if (!editor.W) return;
  const blob = canvasToBlobSync(editor.composite(), 'image/png');
  const file = new File([blob], 'mi-dibujo.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).catch(() => {});
  } else {
    const a = el('a', { href: URL.createObjectURL(blob), download: 'mi-dibujo.png' });
    document.body.append(a);
    a.click();
    a.remove();
  }
}

// ---------- zona de padres ----------
async function askAdult() {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 3 + Math.floor(Math.random() * 7);
  const r = await dialog({
    text: `Solo para mayores: ¿cuánto es ${a} × ${b}?`,
    input: true,
    buttons: [{ label: 'Cancelar', value: false }, { label: 'Entrar', value: true, primary: true }],
  });
  return Boolean(r.value && parseInt(r.input, 10) === a * b);
}

async function parentsGate() {
  if (await askAdult()) {
    show('parents');
    renderParents();
  }
}

// ---------- tiempo de juego ----------
const timer = { limit: 0, day: '', used: 0, free: '' };
let lastTick = Date.now();
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

async function initTimer() {
  Object.assign(timer, (await db.get('kv', 'timer')) || {});
  if (timer.day !== today()) { timer.day = today(); timer.used = 0; }
  $('#timer-limit').value = String(timer.limit || 0);
  $('#timer-limit').onchange = () => {
    timer.limit = Number($('#timer-limit').value);
    storeTimer();
    renderTimerInfo();
  };
  $('#rest-parents').onclick = async () => {
    if (!(await askAdult())) return;
    const r = await dialog({
      text: '¿Cuánto tiempo más?',
      buttons: [{ label: '+15 minutos', value: 'mas', primary: true }, { label: 'Sin límite hoy', value: 'hoy' }],
    });
    if (r.value === 'mas') timer.used = Math.max(0, timer.limit * 60000 - 15 * 60000);
    if (r.value === 'hoy') timer.free = today();
    storeTimer();
    checkTimer();
  };
  setInterval(tick, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastTick = Date.now(); });
  checkTimer();
}

function storeTimer() {
  db.put('kv', { ...timer }, 'timer');
}

function tick() {
  const now = Date.now();
  if (!document.hidden) {
    if (timer.day !== today()) { timer.day = today(); timer.used = 0; }
    timer.used += Math.min(now - lastTick, 15000);
    storeTimer();
    checkTimer();
  }
  lastTick = now;
}

function checkTimer() {
  const over = timer.limit > 0 && timer.free !== today() && timer.used >= timer.limit * 60000;
  const rest = $('#rest');
  if (over && rest.hidden) {
    saveNow();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  rest.hidden = !over;
}

function renderTimerInfo() {
  const mins = Math.floor(timer.used / 60000);
  $('#timer-used').textContent = `Hoy llevan ${mins} ${mins === 1 ? 'minuto' : 'minutos'} jugando.`;
}

function renderParents() {
  $('#profile-edit').replaceChildren(...state.profiles.map((p) => {
    const emojiBtn = el('button', { className: 'emoji-btn', textContent: p.emoji });
    emojiBtn.onclick = () => {
      p.emoji = EMOJIS[(EMOJIS.indexOf(p.emoji) + 1) % EMOJIS.length];
      emojiBtn.textContent = p.emoji;
      saveProfiles();
      renderOwnerSelect();
    };
    const name = el('input', { type: 'text', value: p.name, maxLength: 20 });
    name.oninput = () => {
      p.name = name.value.trim() || 'Sin nombre';
      saveProfiles();
      renderOwnerSelect();
    };
    const fav = el('select', { className: 'fav-select', ariaLabel: 'Primero' },
      ...CATEGORIES.map((c) => el('option', { value: c.id, textContent: `Primero: ${c.name}` })));
    fav.value = p.fav;
    fav.onchange = () => { p.fav = fav.value; saveProfiles(); };
    const confine = el('input', { type: 'checkbox', checked: p.confine !== false });
    confine.onchange = () => { p.confine = confine.checked; saveProfiles(); };
    const confineRow = el('label', { className: 'row check' }, confine, ' Pincel que no se sale de la zona');
    return el('div', { className: 'profile-block' }, el('div', { className: 'profile-row' }, emojiBtn, name), fav, confineRow);
  }));
  renderOwnerSelect();
  renderSheetList();
  renderTimerInfo();
}

function renderOwnerSelect() {
  const sel = $('#imp-owner');
  const current = sel.value;
  sel.replaceChildren(
    ...state.profiles.map((p) => el('option', { value: p.id, textContent: `${p.emoji} ${p.name}` })),
    el('option', { value: '', textContent: 'Los dos' }),
  );
  if (current !== undefined) sel.value = current;
}

const imp = { img: null, canvas: null, timer: null };

async function onImportFile(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    imp.img = await loadImageFromBlob(file);
  } catch (_) {
    await dialog({ text: 'No he podido abrir esa imagen. Prueba con otra.', buttons: [{ label: 'Vale', value: true, primary: true }] });
    return;
  }
  const count = (await db.all('sheets')).length;
  $('#imp-name').value = `Lámina ${count + 1}`;
  $('#imp-panel').hidden = false;
  processImport();
}

function processImport() {
  if (!imp.img) return;
  imp.canvas = lineFromPhoto(imp.img, Number($('#imp-detail').value), $('#imp-thick').checked);
  const pv = $('#imp-preview');
  pv.width = imp.canvas.width;
  pv.height = imp.canvas.height;
  const ctx = pv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, pv.width, pv.height);
  ctx.drawImage(imp.canvas, 0, 0);
}

function scheduleImport() {
  clearTimeout(imp.timer);
  imp.timer = setTimeout(processImport, 150);
}

async function saveImport() {
  if (!imp.canvas) return;
  const line = await canvasToBlob(imp.canvas);
  await db.put('sheets', {
    id: `u${Date.now()}`,
    name: $('#imp-name').value.trim() || 'Lámina',
    owner: $('#imp-owner').value || null,
    line,
    created: Date.now(),
  });
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  imp.img = null;
  imp.canvas = null;
  $('#imp-panel').hidden = true;
  await renderSheetList();
  await dialog({ text: '¡Lámina guardada!', buttons: [{ label: 'Vale', value: true, primary: true }] });
}

async function renderSheetList() {
  const sheets = (await db.all('sheets')).sort((a, b) => b.created - a.created);
  releaseUrls();
  const owner = (id) => {
    const p = state.profiles.find((x) => x.id === id);
    return p ? `${p.emoji} ${p.name}` : 'Los dos';
  };
  if (!sheets.length) {
    $('#sheet-list').replaceChildren(el('p', { className: 'hint', textContent: 'Todavía no hay láminas importadas.' }));
    return;
  }
  $('#sheet-list').replaceChildren(...sheets.map((s) => {
    const del = el('button', { className: 'icon-btn danger', textContent: '🗑️', ariaLabel: 'Borrar' });
    del.onclick = async () => {
      const r = await dialog({
        text: `¿Borrar "${s.name}"? También se borra lo que hayan coloreado en ella.`,
        buttons: [{ label: 'Cancelar', value: false }, { label: 'Borrar', value: true, danger: true }],
      });
      if (!r.value) return;
      await db.del('sheets', s.id);
      for (const p of state.profiles) await db.del('progress', `${p.id}|${s.id}`);
      renderSheetList();
    };
    return el('div', { className: 'sheet-row' },
      el('img', { src: objectUrl(s.line), alt: '' }),
      el('div', { className: 'sheet-info' },
        el('strong', { textContent: s.name }),
        el('span', { textContent: owner(s.owner) })),
      del);
  }));
}

// ---------- arranque ----------
function bind() {
  $$('[data-go="home"]').forEach((b) => { b.onclick = () => { renderHome(); show('home'); }; });
  $$('[data-go="menu"]').forEach((b) => { b.onclick = () => show('menu'); });
  $('#go-color').onclick = () => openGallery(state.profile);
  $('#btn-parents').onclick = parentsGate;
  $('#ed-back').onclick = closeEditor;
  $('#ed-undo').onclick = () => editor.undo();
  $('#ed-clear').onclick = async () => {
    const r = await dialog({
      text: '¿Borrar todos los colores de este dibujo?',
      buttons: [{ label: 'No', value: false }, { label: 'Sí, borrar', value: true, danger: true }],
    });
    if (r.value) editor.clear();
  };
  $('#ed-share').onclick = shareImage;
  $$('.tool').forEach((t) => { t.onclick = () => setTool(t.dataset.tool); });
  $$('.size').forEach((s) => {
    s.onclick = () => {
      editor.size = Number(s.dataset.size);
      $$('.size').forEach((x) => x.classList.toggle('active', x === s));
    };
  });
  $('#imp-file').onchange = onImportFile;
  $('#imp-detail').oninput = scheduleImport;
  $('#imp-thick').onchange = processImport;
  $('#imp-save').onclick = saveImport;

  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
}

// Arranca cada juego por separado: si uno falla, los demás siguen funcionando.
async function safe(name, fn) {
  try { await fn(); } catch (e) { console.error(`No se pudo preparar ${name}`, e); }
}

async function start() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  bind();
  buildPalette();
  await loadProfiles();
  renderHome();
  await safe('comun', () => initCommon({ show, getProfile: () => state.profile }));
  await safe('memoria', () => initMemory({ show, getProfile: () => state.profile }));
  for (const [name, fn] of [['puzzle', initPuzzle], ['burbujas', initBubbles], ['puntos', initDots], ['diferencias', initDiff],
    ['personaje', initCreator], ['sombras', initShadows], ['piano', initPiano], ['letras', initTracing], ['laberintos', initMaze],
    ['sopa', initWordsearch], ['carreras', initRacers], ['motos', initMoto], ['mi vida', initLife], ['dentista', initDentist], ['medico', initDoctor]]) await safe(name, fn);
  await safe('tiempo', initTimer);
  window.__appOk = true;
}

start();

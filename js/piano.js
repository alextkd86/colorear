// Piano: notas, animales y canciones guiadas. No se puede perder.
import { $, el, tone, say, showPicker, openPlay, setHud, showWin, setStars, getStars, soundOn } from './common.js';

const FREQ = [262, 294, 330, 349, 392, 440, 494, 523];
const NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'];
const COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#3949ab', '#8e24aa', '#f06292'];
const ANIMALS = [
  ['🐶', '¡Guau guau!'], ['🐱', '¡Miau!'], ['🐮', '¡Muuu!'], ['🦆', '¡Cuac cuac!'],
  ['🐷', '¡Oink oink!'], ['🐑', '¡Beee!'], ['🐸', '¡Croac!'], ['🐦', '¡Pío pío!'],
];
// Melodías tradicionales (índices de tecla: 0=Do ... 7=Do agudo).
const SONGS = [
  { id: 'escala', name: 'Do, re, mi', emoji: '🎼', notes: [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0] },
  { id: 'estrellita', name: 'Estrellita', emoji: '⭐', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { id: 'martinillo', name: 'Martinillo', emoji: '🔔', notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4, 4, 5, 4, 3, 2, 0, 4, 5, 4, 3, 2, 0] },
];

const st = { mode: 'piano', song: null, pos: 0, keys: [], stage: null };

export function initPiano() {
  $('#go-piano').onclick = openPicker;
}

function openPicker() {
  showPicker({
    title: '🎹 Piano',
    sections: [
      {
        title: 'Tocar libre',
        kind: 'tiles',
        items: [
          { emoji: '🎹', label: 'Piano', color: '#e3f2fd', onClick: () => start('piano') },
          { emoji: '🐶', label: 'Animales', color: '#e8f5e9', onClick: () => start('animales') },
        ],
      },
      {
        title: 'Aprende una canción',
        kind: 'tiles',
        items: SONGS.map((s) => ({ emoji: s.emoji, label: s.name, color: '#fff3e0', stars: getStars('piano', s.id), onClick: () => start('cancion', s) })),
      },
    ],
  });
}

function play(i) {
  if (!soundOn()) return;
  tone(FREQ[i], 0.9, 'triangle', 0, 0.18);
  tone(FREQ[i] * 2, 0.5, 'sine', 0, 0.05);
}

function start(mode, song = null) {
  st.mode = mode;
  st.song = song;
  st.pos = 0;
  const hud = mode === 'cancion' ? [song.name, `🎵 0 / ${song.notes.length}`] : [mode === 'piano' ? '🎹 Piano' : '🐶 Animales'];
  const body = openPlay({ hud, onBack: openPicker });
  body.classList.add('pn');
  st.stage = el('div', { className: 'pn-stage' });
  const keys = el('div', { className: 'pn-keys' });
  st.keys = FREQ.map((_, i) => {
    const label = mode === 'animales' ? ANIMALS[i][0] : NAMES[i];
    const k = el('button', { className: `pn-key ${mode === 'animales' ? 'animal' : ''}` }, el('span', { textContent: label }));
    k.style.setProperty('--c', COLORS[i]);
    k.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); });
    keys.append(k);
    return k;
  });
  body.append(st.stage, keys);
  if (mode === 'cancion') hint();
  else st.stage.append(el('div', { className: 'pn-hello', textContent: mode === 'piano' ? '🎶' : '🐾' }));
}

function press(i) {
  const k = st.keys[i];
  k.classList.remove('hit');
  void k.offsetWidth;
  k.classList.add('hit');
  play(i);
  const fx = el('div', { className: 'pn-float' });
  fx.style.left = `${8 + i * 12}%`;
  fx.style.color = COLORS[i];
  if (st.mode === 'animales') {
    fx.textContent = ANIMALS[i][0];
    say(ANIMALS[i][1]);
  } else {
    fx.textContent = ['♪', '♫', '♬'][i % 3];
  }
  st.stage.append(fx);
  setTimeout(() => fx.remove(), 1200);
  if (st.mode === 'cancion' && i === st.song.notes[st.pos]) {
    st.pos++;
    setHud(1, `🎵 ${st.pos} / ${st.song.notes.length}`);
    if (st.pos >= st.song.notes.length) {
      st.keys.forEach((x) => x.classList.remove('next'));
      setStars('piano', st.song.id, 3);
      const s = st.song;
      setTimeout(() => showWin({
        title: '¡Qué bien tocas!',
        stars: 3,
        text: `Has tocado «${s.name}»`,
        nextLabel: '🎵 Otra canción',
        onAgain: () => start('cancion', s),
        onNext: () => start('cancion', SONGS[(SONGS.indexOf(s) + 1) % SONGS.length]),
        onMenu: openPicker,
      }), 700);
      return;
    }
    hint();
  }
}

function hint() {
  const next = st.song.notes[st.pos];
  st.keys.forEach((k, i) => k.classList.toggle('next', i === next));
}

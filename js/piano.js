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
  { id: 'corderito', name: 'Un corderito', emoji: '🐑', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4, 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, 0] },
  { id: 'puente', name: 'El puente de Londres', emoji: '🌉', notes: [4, 5, 4, 3, 2, 3, 4, 1, 2, 3, 2, 3, 4, 4, 5, 4, 3, 2, 3, 4, 1, 4, 2, 0] },
  { id: 'alegria', name: 'Himno de la alegría', emoji: '🎻', notes: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1, 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 1, 0, 0] },
  { id: 'jingle', name: 'Jingle Bells', emoji: '🎄', notes: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2, 1, 4, 2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 4, 4, 3, 1, 0] },
];
const SIMON = [
  { id: 'simon5', label: 'Repite 5 notas', emoji: '🧠', target: 5 },
  { id: 'simon8', label: '⭐ Repite 8 notas', emoji: '🧠', target: 8 },
  { id: 'simon12', label: '👑 Repite 12 notas', emoji: '🧠', target: 12 },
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
      {
        title: 'Repite la melodía',
        kind: 'tiles',
        items: SIMON.map((s) => ({ emoji: s.emoji, label: s.label, color: '#ede7f6', stars: getStars('piano', s.id), onClick: () => start('simon', s) })),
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
  const hud = mode === 'cancion' ? [song.name, `🎵 0 / ${song.notes.length}`]
    : mode === 'simon' ? ['🧠 Repite', `0 / ${song.target}`] : [mode === 'piano' ? '🎹 Piano' : '🐶 Animales'];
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
  else if (mode === 'simon') {
    st.seq = [];
    st.mistakes = 0;
    st.msg = el('div', { className: 'pn-hello pn-msg', textContent: '👂 ¡Escucha!' });
    st.stage.append(st.msg);
    setTimeout(nextRound, 900);
  } else st.stage.append(el('div', { className: 'pn-hello', textContent: mode === 'piano' ? '🎶' : '🐾' }));
}

function light(i) {
  const k = st.keys[i];
  k.classList.remove('hit');
  void k.offsetWidth;
  k.classList.add('hit', 'next');
  play(i);
  setTimeout(() => k.classList.remove('next'), 380);
}

function nextRound() {
  if (!st.stage?.isConnected) return;
  st.seq.push(Math.floor(Math.random() * 8));
  playSeq();
}

function playSeq() {
  st.listening = false;
  st.msg.textContent = '👂 ¡Escucha!';
  const gap = st.seq.length > 8 ? 450 : 560;
  st.seq.forEach((n, i) => setTimeout(() => { if (st.stage?.isConnected) light(n); }, i * gap));
  setTimeout(() => {
    if (!st.stage?.isConnected) return;
    st.listening = true;
    st.pos = 0;
    st.msg.textContent = '🎹 ¡Te toca!';
  }, st.seq.length * gap + 200);
}

function press(i) {
  if (st.mode === 'simon' && !st.listening) return;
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
  if (st.mode === 'simon') {
    if (i === st.seq[st.pos]) {
      st.pos++;
      if (st.pos === st.seq.length) {
        st.listening = false;
        setHud(1, `${st.seq.length} / ${st.song.target}`);
        if (st.seq.length >= st.song.target) {
          const s = st.song;
          const stars = st.mistakes === 0 ? 3 : st.mistakes <= 2 ? 2 : 1;
          setStars('piano', s.id, stars);
          setTimeout(() => showWin({
            title: '¡Qué memoria!', stars, text: `Has repetido ${s.target} notas`,
            nextLabel: '⬆️ Más notas',
            onAgain: () => start('simon', s),
            onNext: () => start('simon', SIMON[Math.min(SIMON.indexOf(s) + 1, SIMON.length - 1)]),
            onMenu: openPicker,
          }), 500);
        } else {
          st.msg.textContent = '⭐ ¡Muy bien!';
          setTimeout(nextRound, 900);
        }
      }
    } else {
      st.listening = false;
      st.mistakes++;
      st.msg.textContent = '🙈 ¡Casi! Otra vez';
      tone(180, 0.25, 'square', 0, 0.06);
      setTimeout(playSeq, 1100);
    }
    return;
  }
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

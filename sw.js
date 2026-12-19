// Guarda la app en el teléfono para que funcione sin internet.
// IMPORTANTE: al cambiar cualquier archivo, sube el número de VERSION.
const VERSION = 'colorear-v41';
const DRAWINGS = [
  'luchador_punetazo',
  'batalla_punos',
  'luchadora_patada',
  'luchador_poder',
  'contra_robot',
  'guerrero_dragon',
  'ninja_salto',
  'entrenamiento',
  'maestro',
  'amigos_luchadores',
  'superheroe',
  'princesa_jardin',
  'princesa_baile',
  'princesa_unicornio',
  'princesa_sirena',
  'princesa_hada',
  'princesa_retrato',
  'princesa_gatito',
  'princesa_tarta',
  'princesa_noche',
  'princesas_amigas',
  'princesa',
  'castillo',
  'unicornio',
  'mariposa',
  'dragon',
  'cohete',
  'robot',
  'dinosaurio',
  'coche',
];
const FILES = [
  './',
  'index.html',
  'css/styles.css',
  'js/app.js',
  'js/db.js',
  'js/editor.js',
  'js/lineart.js',
  'js/drawings.js',
  'js/memory.js',
  'js/common.js',
  'js/autocolor.js',
  'js/puzzle.js',
  'js/bubbles.js',
  'js/dots.js',
  'js/diff.js',
  'js/creator.js',
  'js/shadows.js',
  'js/piano.js',
  'js/tracing.js',
  'js/maze.js',
  'js/wordsearch.js',
  'js/racer.js',
  'js/moto.js',
  'js/race3d.js',
  'js/race-gl.js',
  'js/life-3d.js',
  'js/life-games.js',
  'js/racer-gl.js',
  'js/moto-gl.js',
  'js/vendor/three.module.min.js',
  'js/vendor/pp/CopyShader.js',
  'js/vendor/pp/EffectComposer.js',
  'js/vendor/pp/GTAOPass.js',
  'js/vendor/pp/GTAOShader.js',
  'js/vendor/pp/LuminosityHighPassShader.js',
  'js/vendor/pp/MaskPass.js',
  'js/vendor/pp/OutputPass.js',
  'js/vendor/pp/OutputShader.js',
  'js/vendor/pp/Pass.js',
  'js/vendor/pp/PoissonDenoiseShader.js',
  'js/vendor/pp/RenderPass.js',
  'js/vendor/pp/ShaderPass.js',
  'js/vendor/pp/SimplexNoise.js',
  'js/vendor/pp/UnrealBloomPass.js',
  'js/clinic.js',
  'js/dentist.js',
  'js/doctor.js',
  'js/life.js',
  'js/life-avatar.js',
  'js/life-furniture.js',
  'js/life-jobs.js',
  'js/life-layout.js',
  'js/life-shop.js',
  'js/life-town.js',
  'js/life-music.js',
  'js/life-mini.js',
  'js/life-hair.js',
  'js/life-xmas.js',
  'js/life-stickers.js',
  'js/life-gift.js',
  'js/life-family.js',
  'js/life-places.js',
  'js/life-story.js',
  'js/life-kingdom.js',
  'js/life-kingdom-art.js',
  'js/life-studio.js',
  'js/life-world.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  ...DRAWINGS.map((d) => `drawings/${d}.svg`),
];

self.addEventListener('install', (e) => {
  // Pide cada archivo con una dirección nueva (?v=...) para recibir siempre la versión recién publicada
  // y no una copia vieja guardada por el camino; así nunca se mezclan archivos de versiones distintas.
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => Promise.all(FILES.map((f) => fetch(`${f}?v=${VERSION}`, { cache: 'reload' }).then((r) => {
        if (!r.ok) throw new Error(`No se pudo bajar ${f}`);
        return c.put(f, r);
      }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => {
      if (e.request.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    })),
  );
});

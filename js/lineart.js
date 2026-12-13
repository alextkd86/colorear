// Convierte dibujos (SVG incluidos o fotos importadas) en una capa de líneas:
// píxeles negros opacos donde hay línea y transparentes en el resto.

const INK = [25, 25, 25];
export const MAX_SIDE = 1024;

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la imagen'));
    img.src = url;
  });
}

export async function loadImageFromBlob(blob) {
  const url = URL.createObjectURL(blob);
  try {
    return await loadImage(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function fitSize(w, h, max = MAX_SIDE) {
  const s = Math.min(1, max / Math.max(w, h));
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Dibujos incluidos (SVG limpio): la oscuridad de cada píxel pasa a ser opacidad.
export async function lineFromSvgUrl(url, maxSide = MAX_SIDE) {
  const img = await loadImage(url);
  const w0 = img.naturalWidth || 600;
  const h0 = img.naturalHeight || 600;
  const s = maxSide / Math.max(w0, h0);
  const W = Math.round(w0 * s);
  const H = Math.round(h0 * s);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = INK[0];
    d[i + 1] = INK[1];
    d[i + 2] = INK[2];
    d[i + 3] = 255 - lum;
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

// Fotos o imágenes importadas: umbral adaptativo para quitar sombras y papel,
// limpieza de motas y engrosado opcional para cerrar huecos.
// detail: 1 (menos líneas) a 10 (más líneas).
export function lineFromPhoto(img, detail = 5, thick = true) {
  const [W, H] = fitSize(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;
  const N = W * H;

  const gray = new Uint8Array(N);
  let total = 0;
  for (let i = 0, p = 0; i < N; i++, p += 4) {
    const g = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
    gray[i] = g;
    total += g;
  }
  const globalMean = total / N;

  // Imagen integral para la media local.
  const W1 = W + 1;
  const integral = new Uint32Array(W1 * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += gray[y * W + x];
      integral[(y + 1) * W1 + (x + 1)] = integral[y * W1 + (x + 1)] + row;
    }
  }

  const half = Math.max(7, Math.round(Math.max(W, H) / 40));
  const C = 34 - detail * 3;
  const darkLimit = Math.min(70, globalMean * 0.45);
  let line = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(H, y + half + 1);
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(W, x + half + 1);
      const sum = integral[y1 * W1 + x1] - integral[y0 * W1 + x1] - integral[y1 * W1 + x0] + integral[y0 * W1 + x0];
      const mean = sum / ((x1 - x0) * (y1 - y0));
      const g = gray[y * W + x];
      if (g < darkLimit || g < mean - C) line[y * W + x] = 1;
    }
  }

  removeSpecks(line, W, H, Math.round(30 * (N / 1e6)) + 8);
  if (thick) line = dilate(line, W, H);

  for (let i = 0, p = 0; i < N; i++, p += 4) {
    d[p] = INK[0];
    d[p + 1] = INK[1];
    d[p + 2] = INK[2];
    d[p + 3] = line[i] ? 255 : 0;
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

// Quita manchitas sueltas más pequeñas que minArea píxeles.
function removeSpecks(line, W, H, minArea) {
  const N = W * H;
  const seen = new Uint8Array(N);
  const stack = new Int32Array(N);
  const comp = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (!line[s] || seen[s]) continue;
    let sp = 0;
    let n = 0;
    stack[sp++] = s;
    seen[s] = 1;
    while (sp) {
      const i = stack[--sp];
      comp[n++] = i;
      const x = i % W;
      const y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= W) continue;
          const j = ny * W + nx;
          if (line[j] && !seen[j]) {
            seen[j] = 1;
            stack[sp++] = j;
          }
        }
      }
    }
    if (n < minArea) for (let k = 0; k < n; k++) line[comp[k]] = 0;
  }
}

function dilate(line, W, H) {
  const out = new Uint8Array(line);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (line[i]) continue;
      if ((x > 0 && line[i - 1]) || (x < W - 1 && line[i + 1]) || (y > 0 && line[i - W]) || (y < H - 1 && line[i + W])) out[i] = 1;
    }
  }
  return out;
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob falló'))), type, quality);
  });
}

// Versión síncrona (necesaria para compartir en iPhone sin perder el gesto del usuario).
export function canvasToBlobSync(canvas, type = 'image/png') {
  const url = canvas.toDataURL(type);
  const bin = atob(url.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

// Lienzo de coloreado: capa de color debajo y capa de líneas encima.
const BRUSH_SIZES = [10, 22, 44]; // en píxeles para un lienzo de 1024
const UNDO_LIMIT = 10;
const LINE_ALPHA = 110; // opacidad a partir de la cual un píxel es "borde"

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export class Editor {
  constructor({ stage, paper, colorCanvas, lineCanvas, onChange }) {
    this.stage = stage;
    this.paper = paper;
    this.colorCanvas = colorCanvas;
    this.lineCanvas = lineCanvas;
    this.colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
    this.lineCtx = lineCanvas.getContext('2d', { willReadFrequently: true });
    this.onChange = onChange || (() => {});
    this.tool = 'fill';
    this.color = '#e53935';
    this.size = 1;
    this.undoStack = [];
    this.pointer = null;
    this.dirty = false;
    this.W = 0;
    this.H = 0;
    this.bindEvents();
    new ResizeObserver(() => this.fit()).observe(stage);
  }

  load(lineSource, colorImage) {
    const W = lineSource.width;
    const H = lineSource.height;
    this.W = W;
    this.H = H;
    for (const c of [this.colorCanvas, this.lineCanvas]) {
      c.width = W;
      c.height = H;
    }
    this.lineCtx.clearRect(0, 0, W, H);
    this.lineCtx.drawImage(lineSource, 0, 0);
    const ld = this.lineCtx.getImageData(0, 0, W, H).data;
    this.mask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) this.mask[i] = ld[i * 4 + 3] >= LINE_ALPHA ? 1 : 0;
    this.colorCtx.clearRect(0, 0, W, H);
    if (colorImage) this.colorCtx.drawImage(colorImage, 0, 0, W, H);
    this.undoStack = [];
    this.dirty = false;
    this.pointer = null;
    this.fit();
  }

  fit() {
    if (!this.W) return;
    const r = this.stage.getBoundingClientRect();
    const pad = 12;
    const s = Math.max(0.05, Math.min((r.width - pad) / this.W, (r.height - pad) / this.H));
    this.paper.style.width = `${Math.floor(this.W * s)}px`;
    this.paper.style.height = `${Math.floor(this.H * s)}px`;
  }

  point(e) {
    const r = this.paper.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * this.W) / r.width,
      y: ((e.clientY - r.top) * this.H) / r.height,
    };
  }

  bindEvents() {
    const p = this.paper;
    p.addEventListener('pointerdown', (e) => {
      if (this.pointer !== null || !this.W) return;
      e.preventDefault();
      const pt = this.point(e);
      if (this.tool === 'fill') {
        this.fill(pt);
        return;
      }
      this.pointer = e.pointerId;
      try { p.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
      this.pushUndo();
      this.last = pt;
      this.stroke(pt, pt);
    });
    p.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      e.preventDefault();
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of events.length ? events : [e]) {
        const pt = this.point(ev);
        this.stroke(this.last, pt);
        this.last = pt;
      }
    });
    const end = (e) => {
      if (e.pointerId !== this.pointer) return;
      this.pointer = null;
      this.changed();
    };
    p.addEventListener('pointerup', end);
    p.addEventListener('pointercancel', end);
  }

  stroke(a, b) {
    const ctx = this.colorCtx;
    ctx.save();
    ctx.globalCompositeOperation = this.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = this.color;
    ctx.lineWidth = (BRUSH_SIZES[this.size] * Math.max(this.W, this.H)) / 1024;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x + 0.01, b.y);
    ctx.stroke();
    ctx.restore();
  }

  pushUndo(imageData) {
    const id = imageData || this.colorCtx.getImageData(0, 0, this.W, this.H);
    this.undoStack.push(new ImageData(new Uint8ClampedArray(id.data), this.W, this.H));
    if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
  }

  undo() {
    const prev = this.undoStack.pop();
    if (!prev) return false;
    this.colorCtx.putImageData(prev, 0, 0);
    this.changed();
    return true;
  }

  clear() {
    this.pushUndo();
    this.colorCtx.clearRect(0, 0, this.W, this.H);
    this.changed();
  }

  changed() {
    this.dirty = true;
    this.onChange();
  }

  nearestFree(x, y, radius) {
    for (let r = 1; r <= radius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) continue;
          const j = ny * this.W + nx;
          if (!this.mask[j]) return j;
        }
      }
    }
    return -1;
  }

  // Relleno por zonas: la zona se calcula siempre con las líneas, no con el color,
  // así una zona ya pintada se puede volver a pintar de otro color.
  fill(pt) {
    const { W, H, mask } = this;
    const x = Math.floor(pt.x);
    const y = Math.floor(pt.y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    let start = y * W + x;
    if (mask[start]) {
      start = this.nearestFree(x, y, Math.round(W / 100));
      if (start < 0) return;
    }
    const img = this.colorCtx.getImageData(0, 0, W, H);
    const d = img.data;
    const [r, g, b] = hexToRgb(this.color);

    const seen = new Uint8Array(W * H);
    const stack = new Int32Array(W * H);
    let sp = 0;
    stack[sp++] = start;
    seen[start] = 1;
    let minX = W, maxX = 0, minY = H, maxY = 0;
    while (sp) {
      const i = stack[--sp];
      const cx = i % W;
      const cy = (i / W) | 0;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      if (cx > 0 && !seen[i - 1] && !mask[i - 1]) { seen[i - 1] = 1; stack[sp++] = i - 1; }
      if (cx < W - 1 && !seen[i + 1] && !mask[i + 1]) { seen[i + 1] = 1; stack[sp++] = i + 1; }
      if (cy > 0 && !seen[i - W] && !mask[i - W]) { seen[i - W] = 1; stack[sp++] = i - W; }
      if (cy < H - 1 && !seen[i + W] && !mask[i + W]) { seen[i + W] = 1; stack[sp++] = i + W; }
    }

    // ¿Ya está toda la zona de ese color? Entonces no hacemos nada.
    let same = true;
    for (let yy = minY; yy <= maxY && same; yy++) {
      for (let xx = minX; xx <= maxX; xx++) {
        const i = yy * W + xx;
        if (!seen[i]) continue;
        const p = i * 4;
        if (d[p] !== r || d[p + 1] !== g || d[p + 2] !== b || d[p + 3] !== 255) { same = false; break; }
      }
    }
    if (same) return;
    this.pushUndo(img);

    // Meter el color 2 píxeles por debajo de las líneas para que no queden bordes blancos.
    const grow = Math.max(2, Math.round(W / 400));
    for (let pass = 0; pass < grow; pass++) {
      const mark = 2 + pass;
      minX = Math.max(0, minX - 1); maxX = Math.min(W - 1, maxX + 1);
      minY = Math.max(0, minY - 1); maxY = Math.min(H - 1, maxY + 1);
      for (let yy = minY; yy <= maxY; yy++) {
        for (let xx = minX; xx <= maxX; xx++) {
          const i = yy * W + xx;
          if (seen[i] || !mask[i]) continue;
          const nb = (xx > 0 && seen[i - 1] && seen[i - 1] !== mark) ||
            (xx < W - 1 && seen[i + 1] && seen[i + 1] !== mark) ||
            (yy > 0 && seen[i - W] && seen[i - W] !== mark) ||
            (yy < H - 1 && seen[i + W] && seen[i + W] !== mark);
          if (nb) seen[i] = mark;
        }
      }
    }

    for (let yy = minY; yy <= maxY; yy++) {
      for (let xx = minX; xx <= maxX; xx++) {
        const i = yy * W + xx;
        if (!seen[i]) continue;
        const p = i * 4;
        d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = 255;
      }
    }
    this.colorCtx.putImageData(img, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1);
    this.changed();
  }

  // Dibujo final (fondo blanco + color + líneas), opcionalmente reducido.
  composite(maxSide) {
    const s = maxSide ? Math.min(1, maxSide / Math.max(this.W, this.H)) : 1;
    const c = document.createElement('canvas');
    c.width = Math.round(this.W * s);
    c.height = Math.round(this.H * s);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(this.colorCanvas, 0, 0, c.width, c.height);
    ctx.drawImage(this.lineCanvas, 0, 0, c.width, c.height);
    return c;
  }
}

// Kleine Pixel-Art-Werkzeuge: alles wird ohne Kantenglättung und mit geordnetem Dithering gezeichnet.
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export const saat = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const hex = (h) => h.length === 4 ? [...h.slice(1)].map((c) => parseInt(c + c, 16)) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  px(x, y, c, a = 255) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return;
    const i = (y * this.w + x) * 4, [r, g, b] = typeof c === 'string' ? hex(c) : c;
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a;
  }
  hat(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  /** Farbe aus einer Rampe (dunkel nach hell) mit Dithering. */
  ton(x, y, rampe, v, k = 0.85) {
    const n = rampe.length;
    this.px(x, y, rampe[Math.max(0, Math.min(n - 1, Math.floor(v * n + (bayer(x, y) - 0.5) * k)))]);
  }
  rect(x, y, w, h, rampe, f = 0.5) {
    if (typeof rampe === 'string') rampe = [rampe];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.ton(x + i, y + j, rampe, typeof f === 'function' ? f(i / w, j / h, i, j) : f);
  }
  /** Schattierte Kugel oder Ellipse. */
  ell(cx, cy, rx, ry, rampe, { lx = -0.5, ly = -0.65, wenn } = {}) {
    if (typeof rampe === 'string') rampe = [rampe];
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny;
      if (q > 1 || (wenn && !wenn(x, y))) continue;
      this.ton(x, y, rampe, 0.12 + 0.82 * Math.max(0, nx * lx + ny * ly + Math.sqrt(1 - q) * 0.62));
    }
  }
  poly(p, rampe, f = 0.5) {
    if (typeof rampe === 'string') rampe = [rampe];
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let innen = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [ax, ay] = p[i], [bx, by] = p[j];
        if (ay > y + 0.5 !== by > y + 0.5 && x + 0.5 < ((bx - ax) * (y + 0.5 - ay)) / (by - ay) + ax) innen = !innen;
      }
      if (innen) this.ton(x, y, rampe, typeof f === 'function' ? f((x - x0) / (x1 - x0 || 1), (y - y0) / (y1 - y0 || 1), x, y) : f);
    }
  }
  linie(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  }
  muster(zeilen, x, y, rampe, dreh = false) {
    const h = zeilen.length, w = zeilen[0].length;
    zeilen.forEach((z, j) => [...z].forEach((c, i) => {
      if (c === '.') return;
      const px = dreh ? w - 1 - i : i, py = dreh ? h - 1 - j : j;
      this.ton(x + px, y + py, rampe, 0.95 - (j / h) * 0.8 - (i / w) * 0.15, 0.5);
    }));
  }
  kontur(c) {
    const neu = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.hat(x, y) && (this.hat(x - 1, y) || this.hat(x + 1, y) || this.hat(x, y - 1) || this.hat(x, y + 1))) neu.push([x, y]);
    neu.forEach(([x, y]) => this.px(x, y, c));
    return this;
  }
  auf(ziel, x = 0, y = 0, dreh = false) {
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const k = (j * this.w + i) * 4;
      if (this.d[k + 3]) ziel.px(x + (dreh ? this.w - 1 - i : i), y + (dreh ? this.h - 1 - j : j), [this.d[k], this.d[k + 1], this.d[k + 2]], this.d[k + 3]);
    }
    return this;
  }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
    return c;
  }
}

/**
 * Text als harte Pixel, mit Verlauf, Kontur und unterer Kante (wirkt erhaben).
 * hoehe: 10 oder 15 Pixel (eigene Raster der beiden Schriften) oder 30 (15er doppelt).
 */
export function textPix(text, hoehe, rampe, { rand = '#1a0f24', kante = 1 } = {}) {
  const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true });
  // Schrift 4-fach größer als ihr Raster zeichnen und je Zelle nur die Mitte abtasten
  const Z = 4, fein = hoehe === 10, gr = (fein ? 1400 / 75 : 27) * Z, mal = hoehe === 30 ? 2 : 1;
  const schrift = `${gr}px "Jersey ${fein ? 10 : 15}"`;
  k.font = schrift; const zw = Math.ceil(k.measureText(text).width / Z) + 4, zh = 28;
  c.width = zw * Z; c.height = zh * Z; k.font = schrift; k.fillStyle = '#fff'; k.fillText(text, Z, 21 * Z);
  const roh = k.getImageData(0, 0, c.width, c.height).data;
  const bw = zw * mal, bh = zh * mal; let y0 = bh, y1 = 0, x0 = bw, x1 = 0;
  const an = (x, y) => roh[((Math.floor(y / mal) * Z + 2) * c.width + Math.floor(x / mal) * Z + 2) * 4 + 3] > 120;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (an(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  if (x1 < x0) return new Pix(1, 1);
  const p = new Pix(x1 - x0 + 3, y1 - y0 + 3 + kante); p.oben = y0; // Lage über der Grundlinie, für mehrzeiligen Text
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (an(x, y)) p.ton(x - x0 + 1, y - y0 + 1, rampe, 0.98 - (y - y0) / (y1 - y0 + 1), 0.4);
  if (rand) { p.kontur(rand); for (let i = 0; i < kante; i++) for (let y = p.h - 1; y > 0; y--) for (let x = 0; x < p.w; x++) if (!p.hat(x, y) && p.hat(x, y - 1)) p.px(x, y, rand); }
  return p;
}

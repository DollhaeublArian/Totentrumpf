import { Pix, bayer, saat, textPix } from './pixel.js';

export const T = '#0d0814';
export const HOLZ = ['#150e1a', '#2a1b2a', '#443039', '#634b4c', '#8a7164'];
export const GOLD = ['#33201f', '#694226', '#a37636', '#d6ae58', '#f6e8a8'];
export const KNOCHEN = ['#3a2c38', '#75615f', '#b09c86', '#ddcfac', '#f7f0d6'];
export const EISEN = ['#100d18', '#262333', '#454257', '#77758c', '#b4b6c6'];
export const GIFT = ['#12301e', '#1f6b32', '#4fb53c', '#b4f060', '#f0ffc0'];
const SEELE = ['#1c4a44', '#3f9a84', '#8ae8c0', '#e8fff0'];
export const BLUT = ['#2b0712', '#680f20', '#b01e2e', '#ec4a3c', '#ffb08a'];

export const FARBEN = {
  schaedel: { name: 'Schädel', r: ['#1d1533', '#3c2c66', '#64509a'], b: ['...#####...', '..#######..', '.#########.', '.#########.', '.#..###..#.', '.#..###..#.', '.####.####.', '..###.###..', '...#####...', '...#.#.#...', '...#.#.#...'] },
  dolch:    { name: 'Dolch', r: ['#4f0b1a', '#a01828', '#d83a38'], b: ['.....#.....', '....###....', '....###....', '....###....', '....###....', '....###....', '....###....', '.#########.', '.#..###..#.', '.....#.....', '....###....'] },
  auge:     { name: 'Auge', r: ['#0a333c', '#0f6d72', '#26a398'], b: ['.#...#...#.', '..#..#..#..', '...#####...', '.###...###.', '###..#..###', '##..###..##', '###..#..###', '.###...###.', '...#####...', '.....#.....', '....###....'] },
  spinne:   { name: 'Spinne', r: ['#1b3312', '#3f7a1e', '#6cab2c'], b: ['#..#...#..#', '.#.#...#.#.', '.#..###..#.', '..#######..', '....###....', '.#########.', '#..#####..#', '..#######..', '.#.#####.#.', '.#..###..#.', '#....#....#'] },
};
const L2 = (...z) => z.flatMap((y) => [[0, y], [2, y]]);
const PIPS = {
  2: [[1, 0], [1, 3]], 3: [[1, 0], [1, 1.5], [1, 3]], 4: L2(0, 3), 5: [...L2(0, 3), [1, 1.5]], 6: L2(0, 1.5, 3), 7: [...L2(0, 1.5, 3), [1, 0.75]],
  8: [...L2(0, 1.5, 3), [1, 0.75], [1, 2.25]], 9: [...L2(0, 1, 2, 3), [1, 1.5]], 10: [...L2(0, 1, 2, 3), [1, 0.5], [1, 2.5]],
};
export const RANG = { 11: 'B', 12: 'D', 13: 'K', 14: 'A' };
const loch = (p, x, y) => (p.d[(y * p.w + x) * 4 + 3] = 0);

/* Spielkarte 46×64: vergilbt, angesengt, mit eingerissenen Ecken */
const ZAUBERFARBE = { beseelt: SEELE, besessen: BLUT, vergoldet: GOLD, brennend: ['#5a0a10', '#e0301a', '#ff8a20', '#ffe880'], lauernd: ['#170d26', '#3c1c5a', '#7a3aa8', '#c080f0'] };
export function karte(rang, farbe, zauber) {
  const p = new Pix(46, 64), f = FARBEN[farbe], r = saat(rang * 97 + farbe.length * 13 + 5);
  p.rect(1, 1, 44, 62, ['#54404a', '#94806f', '#cbbb98', '#e9ddb9'], (u, v) => { const rand = Math.min(u, 1 - u, v * 1.4, (1 - v) * 1.4); return 0.99 - Math.max(0, 0.13 - rand) * 5.500 - v * 0.08; });
  for (let i = 0; i < 4; i++) p.ell(r() * 46, r() * 64, 1 + r() * 2.500, 1 + r() * 2, ['#cbbb98']);
  for (const [x, y] of [[1, 1], [2, 1], [1, 2], [44, 1], [44, 2], [43, 1], [1, 62], [1, 61], [2, 62], [44, 62], [43, 62], [44, 61], [44, 60], [42, 62]]) loch(p, x, y);
  const k = 6 + Math.floor(r() * 45); loch(p, 44, k); loch(p, 44, k + 1); loch(p, 43, k); // Riss
  if (rang === 14) p.muster(gross(f.b), 12, 21, f.r);
  else if (rang > 10) {
    p.rect(17, 5, 23, 54, [T, f.r[0], f.r[1]], (u, v, x, y) => ((x + y) % 7 < 2 ? 0.75 : 0.35 - Math.abs(v - 0.5) * 0.4));
    figur(rang, f).auf(p, 18, 6).auf(p, 18, 32, true);
    for (const x of [17, 39]) p.linie(x, 5, x, 58, f.r[0]); for (const y of [5, 58]) p.linie(17, y, 39, y, f.r[0]);
  } else for (const [s, z] of PIPS[rang]) p.muster(f.b, 12 + s * 10, Math.round(5 + z * 14), f.r, z > 1.6);
  textPix(RANG[rang] ?? String(rang), rang === 10 ? 10 : 15, [f.r[0], f.r[1]], { rand: null }).auf(p, 2, 3);
  if (zauber) { const z = ZAUBERFARBE[zauber]; for (let y = 1; y < 63; y++) for (let x = 1; x < 45; x++) if ((x < 3 || x > 42 || y < 3 || y > 60) && p.hat(x, y)) p.ton(x, y, z, 0.5 + 0.45 * Math.sin((x + y) * 0.35)); p.muster(['..#..', '.###.', '#####', '.###.', '..#..'], 38, 56, z);
    if (zauber === 'brennend') for (let x = 1; x < 45; x++) { const h = 5 + 5 * Math.abs(Math.sin(x * 0.5)) + 4 * Math.abs(Math.sin(x * 1.7 + 1)); for (let y = 0; y < h; y++) if (p.hat(x, 62 - y)) p.ton(x, 62 - y, z, 1 - y / h); }
    if (zauber === 'lauernd') for (const x of [18, 25]) { p.ell(x + 1, 59, 3, 2, ['#170d26']); p.rect(x, 58, 3, 2, '#e8b0ff'); p.px(x + 1, 58, T); p.px(x + 1, 59, T); }
  }
  return p.kontur(T);
}
export function netz(p) { const cx = 23, cy = 32; for (let a = 0; a < 6.28; a += 0.785) p.linie(cx, cy, Math.round(cx + Math.cos(a) * 40), Math.round(cy + Math.sin(a) * 40), '#f4f4ff'); for (let r = 8; r < 40; r += 7) for (let i = 0; i < 8; i++) p.linie(Math.round(cx + Math.cos(i * 0.785) * r), Math.round(cy + Math.sin(i * 0.785) * r), Math.round(cx + Math.cos((i + 1) * 0.785) * r), Math.round(cy + Math.sin((i + 1) * 0.785) * r), '#d8d8f0'); return p; }
const gross = (b) => b.flatMap((z) => { const q = [...z].map((c) => c + c).join(''); return [q, q]; });
// Halbfiguren: Bote mit Schnabelmaske, Dame mit Schleier und genähtem Mund, König als gekrönter Schädel
function figur(rang, f) {
  const p = new Pix(21, 26);
  p.poly([[0, 26], [3, 17], [17, 17], [21, 26]], f.r, (u, v) => 0.85 - u * 0.6);
  for (let i = 0; i < 4; i++) p.linie(6 + i * 3, 20, 5 + i * 3, 25, f.r[0]);
  if (rang === 12) p.ell(10, 12, 9.500, 12, [T, f.r[0], f.r[1]]);
  p.ell(10, 11, 5.500, 6, KNOCHEN); if (rang === 13) p.rect(7, 15, 7, 4, KNOCHEN, 0.6);
  for (const x of [6, 11]) { p.rect(x, 10, 4, 3, T); p.px(x + (x === 6 ? 2 : 1), 11, '#ff5a3a'); }
  if (rang === 13) { p.px(10, 14, T); for (const x of [8, 10, 12]) p.linie(x, 16, x, 18, T); p.poly([[3, 7], [2, 0], [6, 4], [8, 1], [11, 5], [15, 0], [15, 4], [18, 2], [17, 7]], GOLD, (u, v) => 1 - v * 0.8); }
  else if (rang === 12) { for (let x = 7; x < 14; x += 2) p.linie(x, 14, x, 16, T); p.linie(6, 15, 14, 15, '#a01828'); p.linie(4, 6, 10, 3, f.r[2]); p.linie(10, 3, 16, 6, f.r[2]); p.linie(6, 13, 6, 16, '#a01828'); }
  else { p.poly([[2, 11], [5, 2], [10, 0], [16, 3], [19, 12], [15, 7], [6, 7]], f.r, (u) => 1 - u * 0.8); p.poly([[8, 12], [13, 12], [11, 22]], KNOCHEN, (u) => 0.9 - u * 0.6); p.linie(10, 13, 11, 20, T); }
  return p;
}
export function rueckseite() {
  const p = new Pix(46, 64);
  p.rect(1, 1, 44, 62, [T, '#24122e', '#4a1f3e'], (u, v, x, y) => (Math.abs(((x + y) % 12) - 6) < 1 || Math.abs(((x - y + 120) % 12) - 6) < 1 ? 0.9 : 0.35));
  p.muster(gross(FARBEN.auge.b), 12, 21, GOLD); return p.kontur(T);
}

/* Gästekarten 40×54 */
export function rahmen(hinten, metall) {
  const p = new Pix(40, 54);
  p.rect(1, 1, 38, 52, metall, (u, v, x, y) => 0.9 - u * 0.4 - v * 0.4 - ((x * 7 + y * 3) % 11 === 0 ? 0.3 : 0));
  p.rect(4, 4, 32, 46, hinten, (u, v) => 1 - Math.hypot(u - 0.5, v - 0.45) * 1.500);
  for (const [x, y] of [[2, 2], [36, 2], [2, 50], [36, 50]]) p.rect(x, y, 2, 2, metall[4]);
  for (const [x, y] of [[1, 1], [38, 1], [1, 52], [38, 52]]) loch(p, x, y);
  return p;
}
// Schräger, glühender Augenschlitz; s = -1 links, 1 rechts
export function schlitz(q, x, y, s, c, breit = 5) { for (let i = 0; i < breit; i++) { const h = Math.round(i * 0.55); q.rect(x + s * i, y - h, 1, 2 + (i < breit - 1 ? 1 : 0), i === 1 ? '#fff' : c); } }
export function reisszaehne(q, x, y, b, h, c = KNOCHEN[4]) { for (let i = 0; i < b; i += 3) { q.rect(x + i, y, 2, 1, c); q.rect(x + i, y + 1, 1, h - 1, c); } }
export const GASTBILD = {
  giftmischerin() {
    const p = rahmen([T, '#141f22', '#1f4030', '#3d7038'], GOLD), q = new Pix(40, 54), haut = ['#1c2a22', '#3f5a38', '#75904c', '#b4c470'];
    q.poly([[6, 50], [10, 37], [30, 37], [34, 50]], [T, '#24183a', '#48306a'], (u) => 0.95 - u);
    q.poly([[6, 40], [9, 18], [31, 18], [34, 42], [28, 38], [12, 38]], [T, '#2a2430', '#57506a'], (u, v, x) => (x % 3 ? 0.35 : 0.8));
    q.poly([[12, 20], [28, 20], [27, 33], [21, 40], [18, 39], [13, 32]], haut, (u, v) => 0.98 - u * 0.75 - v * 0.15);
    q.rect(13, 23, 6, 4, T); q.rect(21, 23, 6, 4, T); schlitz(q, 18, 25, -1, '#ffe03a', 4); schlitz(q, 22, 25, 1, '#ffe03a', 4);
    q.poly([[19, 24], [22, 24], [25, 32], [21, 31]], haut, (u) => 0.85 - u * 0.6); q.px(24, 30, T);
    q.linie(14, 32, 18, 35, T); q.rect(16, 34, 9, 3, T); reisszaehne(q, 16, 34, 9, 2);
    q.poly([[2, 21], [12, 16], [17, 3], [27, 1], [23, 7], [27, 15], [38, 18], [36, 22], [20, 19]], [T, '#24183a', '#48306a', '#76569a'], (u, v) => 0.95 - u * 0.7); q.poly([[13, 14], [26, 13], [27, 16], [13, 17]], BLUT, 0.6);
    q.rect(30, 34, 5, 10, GIFT, (u, v) => 0.4 + v * 0.6); q.rect(31, 31, 3, 3, KNOCHEN[2]); for (const y of [36, 39, 42]) q.linie(27, y + 1, 32, y, haut[3]);
    q.kontur(T).auf(p); for (const [x, y] of [[32, 27], [34, 23], [31, 20]]) p.px(x, y, GIFT[3]); return p.kontur(T);
  },
  totengraeber() {
    const p = rahmen([T, '#1a1830', '#33305a', '#5a5a8a'], EISEN), q = new Pix(40, 54), stoff = [T, '#1f1b2c', '#3a3450', '#625c80'];
    q.linie(33, 8, 31, 50, HOLZ[3]); q.linie(34, 8, 32, 50, HOLZ[1]); q.poly([[29, 5], [38, 6], [37, 17], [33, 20], [29, 16]], EISEN, (u) => 1 - u * 0.8);
    q.poly([[4, 50], [7, 30], [13, 12], [20, 5], [27, 13], [31, 30], [34, 50]], stoff, (u, v, x, y) => 0.95 - u * 0.75 - ((x * 3 + y) % 9 === 0 ? 0.3 : 0));
    q.ell(20, 24, 8.500, 11, [T]); q.ell(20, 22, 7, 7.500, KNOCHEN); q.rect(15, 27, 10, 6, KNOCHEN, (u) => 0.9 - u * 0.6);
    q.ell(16.500, 22, 2.600, 3, [T]); q.ell(23.500, 22, 2.600, 3, [T]); q.rect(16, 22, 2, 2, '#ff3a2a'); q.rect(23, 22, 2, 2, '#ff3a2a'); q.poly([[20, 25], [22, 28], [18, 28]], T);
    q.linie(13, 19, 18, 21, T); q.linie(27, 19, 22, 21, T); q.rect(14, 30, 12, 1, T); for (let x = 15; x < 26; x += 2) q.linie(x, 28, x, 32, T);
    q.linie(24, 14, 26, 19, KNOCHEN[0]); for (const y of [37, 40, 43]) q.rect(29, y, 5, 2, KNOCHEN, 0.7);
    q.kontur(T).auf(p); return p.kontur(T);
  },
  hexenkessel() {
    const p = rahmen([T, '#261426', '#4f1f35', '#8a3038'], ['#1a0c14', '#4a1f28', '#7e3a34', '#b8684a', '#e8b080']), q = new Pix(40, 54);
    for (const [x, h] of [[8, 12], [13, 18], [19, 13], [25, 20], [30, 11]]) p.poly([[x - 4, 50], [x, 50 - h], [x + 4, 50]], BLUT, (u, v) => v);
    q.ell(20, 34, 15, 14, EISEN); q.rect(5, 20, 31, 5, EISEN, (u, v) => 0.95 - u * 0.6 - v * 0.2); q.ell(20, 20, 14, 3.500, GIFT);
    for (const [x, h] of [[9, 9], [16, 5], [29, 12]]) { q.rect(x, 21, 3, h, GIFT, (u, v) => 0.85 - v * 0.4); q.ell(x + 1, 21 + h, 2, 2, GIFT); }
    q.linie(23, 19, 24, 9, KNOCHEN[3]); q.linie(24, 19, 25, 10, KNOCHEN[1]); for (const [x, y] of [[20, 5], [23, 3], [26, 3], [29, 6]]) { q.linie(24, 10, x, y, KNOCHEN[4]); q.px(x, y - 1, KNOCHEN[2]); }
    schlitz(q, 17, 31, -1, '#ff6a2a', 6); schlitz(q, 23, 31, 1, '#ff6a2a', 6);
    q.poly([[9, 35], [31, 35], [27, 44], [20, 46], [13, 44]], ['#3a0a10', '#b01e2e', '#ff8a3a'], (u, v) => 0.3 + v * 0.7); reisszaehne(q, 10, 35, 21, 4); for (let x = 13; x < 28; x += 4) q.poly([[x, 45], [x + 1.500, 40], [x + 3, 45]], KNOCHEN, 0.9);
    q.kontur(T).auf(p); return p.kontur(T);
  },
  spiegelgeist() {
    const p = rahmen([T, '#1d1230', '#3d2258', '#6a3a80'], ['#160e22', '#3a2850', '#665080', '#9a86b0', '#d8cce8']), q = new Pix(40, 54);
    q.ell(20, 27, 15, 21, GOLD); for (let a = 0; a < 6.28; a += 0.52) q.ell(20 + Math.cos(a) * 14.500, 27 + Math.sin(a) * 20.500, 2, 2, GOLD); q.ell(20, 27, 12, 18, ['#0a1420', '#16303c', '#2f5a62', '#6a9a98'], { lx: -0.7, ly: -0.5 });
    q.poly([[9, 40], [13, 30], [12, 23], [10, 13], [15, 19], [25, 19], [30, 13], [28, 23], [27, 30], [31, 40], [20, 45]], [T, '#120c1e'], 0.4);
    schlitz(q, 18, 27, -1, '#d8fff8', 5); schlitz(q, 22, 27, 1, '#d8fff8', 5);
    for (let i = -6; i <= 6; i++) { const y = 36 - Math.round(i * i * 0.1); q.rect(20 + i, y - 1, 1, 3, i % 2 ? '#d8fff8' : T); }
    for (const [a, b, c, d] of [[26, 12, 21, 21], [21, 21, 29, 30], [21, 21, 12, 24], [12, 24, 9, 32], [29, 30, 27, 39]]) q.linie(a, b, c, d, '#eaffff');
    q.kontur(T).auf(p); return p.kontur(T);
  },
  leer() { const p = new Pix(40, 54); for (let y = 1; y < 53; y++) for (let x = 1; x < 39; x++) if ((x < 3 || x > 36 || y < 3 || y > 50) && (x + y) % 6 < 3) p.px(x, y, '#6a5a78'); return p; },
};

/* Verwitterte Holzschilder; zeilen: [Text, Höhe, Rampe, y] */
export function schild(w, h, zeilen) {
  const p = new Pix(w, h), r = saat(w * h);
  for (let b = 0; b < h - 2; b += 11) {
    const t = r() * 0.14, bh = Math.min(10, h - 2 - b);
    p.rect(1, 1 + b, w - 2, bh, HOLZ, (u, v, x, y) => (y === 0 ? 0.75 : y === bh - 1 ? 0.05 : 0.36 + t + 0.12 * Math.sin(x * 0.18 + b + Math.sin(x * 0.07) * 3 + y * 1.300)));
    for (let i = 0; i < 2; i++) { const x = r() < 0.5 ? 1 + Math.floor(r() * 3) : w - 4 + Math.floor(r() * 3); loch(p, Math.min(w - 2, x), 1 + b); }
  }
  for (let i = 0; i < 3; i++) p.linie(w - 14 + i * 4, 3, w - 20 + i * 4, 17, HOLZ[0]);
  for (const x of [3, w - 5]) for (const y of [4, h - 6]) { p.rect(x, y, 2, 2, EISEN, 0.8); p.linie(x + 1, y + 2, x + 1, y + 5, '#4a1f1c'); }
  p.kontur(T);
  for (const [t, g, ramp, y] of zeilen) { const q = textPix(t, g, ramp); q.auf(p, Math.round((w - q.w) / 2), y); }
  return p;
}
export function lebensschild(name, wert, geist, max, zahl) {
  const p = new Pix(150, 32);
  p.rect(1, 1, 148, 30, EISEN.slice(0, 3), (u, v) => 0.8 - v * 0.8); for (const x of [2, 145]) for (const y of [2, 27]) p.rect(x, y, 2, 2, EISEN[4]);
  p.rect(6, 15, 138, 13, T); const b = (v) => Math.round((136 * Math.max(0, v)) / max);
  p.rect(7, 16, b(geist), 11, ['#ffd98a']); p.rect(7, 16, b(wert), 11, BLUT.slice(1, 4), (u, v) => 0.95 - v * 0.9);
  p.kontur(T); const n = textPix(name, 10, KNOCHEN.slice(2)); n.auf(p, Math.round((150 - n.w) / 2), 1); const z = textPix(`${zahl(Math.max(0, wert))} von ${zahl(max)}`, 10, ['#fff', '#fff']); z.auf(p, Math.round((150 - z.w) / 2), 15);
  return p;
}

/* ---------- Hintergrund: das verwunschene Haus ---------- */
export function himmel(w, h, s) {
  const p = new Pix(w, h), r = saat(77);
  p.rect(0, 0, w, h, s.himmel, (u, v) => v * 1.02);
  for (let i = 0; i < 70; i++) p.px(r() * w, r() * h * 0.6, s.himmel[s.himmel.length - 1]);
  const mx = 442, my = 50;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - mx, y - my); if (d < 74 && bayer(x, y) > (d - 26) / 48) p.px(x, y, s.schein[d < 50 ? 1 : 0]); }
  p.ell(mx, my, 34, 34, s.mond, { lx: -0.4, ly: -0.4 });
  for (const [x, y, q] of [[-11, -7, 8], [10, 9, 10], [9, -15, 5], [-15, 13, 5], [0, 22, 5]]) p.ell(mx + x, my + y, q, q * 0.8, [s.mond[1], s.mond[2]], { lx: 0.5, ly: 0.6 });
  for (let k = 0; k < 12; k++) { const cx = r() * w, cy = 12 + r() * 90; for (let i = 0; i < 13; i++) p.ell(cx + i * 9 - 56, cy + Math.sin(i * 1.400 + k) * 2.500, 11 - Math.abs(i - 6), 3.500 - Math.abs(i - 6) * 0.3, [s.himmel[0], s.himmel[1], s.himmel[2]]); }
  return p;
}
function ast(p, x, y, w, l, d, r, c) {
  const x2 = x + Math.cos(w) * l, y2 = y + Math.sin(w) * l;
  for (let i = 0; i < d; i++) p.linie(Math.round(x + i - d / 2), Math.round(y), Math.round(x2 + (i - d / 2) * 0.7), Math.round(y2), c[i === d - 1 && d > 1 ? 1 : 0]);
  if (l < 4.500) return; const n = d > 2 ? 3 : 2;
  for (let i = 0; i < n; i++) ast(p, x2, y2, w + (r() - 0.5) * 1.900, l * (0.58 + r() * 0.22), Math.max(1, d - 1 - (r() > 0.6)), r, c);
}
export function wald(w, h, s) {
  const p = new Pix(w, h), r = saat(41);
  for (let i = 0; i < 26; i++) ast(p, r() * w, h, -1.57 + (r() - 0.5) * 0.3, 18 + r() * 16, 4, r, [s.himmel[1], s.himmel[1]]);
  for (let x = 0; x < w; x++) p.rect(x, h - 14 - Math.round(6 * Math.sin(x * 0.03) + 3 * Math.sin(x * 0.11)), 1, 30, s.himmel[1]);
  return p;
}
function fenster(p, x, y, w, h, art, s) {
  p.rect(x - 1, y - 1, w + 2, h + 2, s.balken); p.rect(x - 2, y + h + 1, w + 4, 1, s.dach[2]);
  p.rect(x, y, w, h, art === 'an' || art === 'gestalt' ? s.fenster : [T, s.wand[0]], (u, v) => 1 - Math.hypot(u - 0.5, v - 0.6) * 1.200);
  loch; p.px(x, y, s.balken); p.px(x + w - 1, y, s.balken);
  if (art === 'gestalt') { p.ell(x + w / 2, y + h * 0.45, 1.800, 2, [T]); p.rect(x + w / 2 - 2, y + h * 0.6, 5, h * 0.4, T); }
  if (art === 'augen') { p.px(x + 1, y + h / 2, '#ff4a3a'); p.px(x + w - 2, y + h / 2, '#ff4a3a'); }
  else { p.linie(x + (w >> 1), y, x + (w >> 1), y + h - 1, s.balken); p.linie(x, y + (h >> 1), x + w - 1, y + (h >> 1), s.balken); }
  if (art === 'zu') for (const [a, b] of [[2, 4], [h - 4, h - 6]]) { p.linie(x - 2, y + a, x + w + 1, y + b, s.wand[3]); p.linie(x - 2, y + a + 1, x + w + 1, y + b + 1, s.wand[1]); }
}
export function spukhaus(s) {
  const p = new Pix(210, 150), B = 150, r = saat(19);
  const wand = (x, y, w, h) => { p.rect(x, y, w, h, s.wand, (u, v, a, b) => 0.98 - u * 0.5 - (b % 4 === 0 ? 0.28 : 0) - (r() > 0.95 ? 0.35 : 0)); p.linie(x, y, x, y + h, s.balken); p.linie(x + w, y, x + w, y + h, s.balken); };
  const ziegel = (u, v, x, y) => (y % 4 === 0 ? 0.08 : 0.85 - u * 0.6 - ((x + (y >> 2) * 3) % 6 === 0 ? 0.25 : 0) - (r() > 0.97 ? 0.5 : 0));
  const traufe = (x, y, w) => { p.rect(x - 5, y - 1, w + 10, 2, s.balken); for (let i = -4; i < w + 4; i += 4) p.px(x + i, y + 1, s.balken); };
  const giebel = (x, y, w, h) => { p.poly([[x - 5, y], [x + w * 0.3, y - h * 0.45], [x + w / 2, y - h], [x + w * 0.7, y - h * 0.45], [x + w + 5, y]], s.dach, ziegel); traufe(x, y, w); p.linie(x + w / 2, y - h, x + w / 2, y - h - 7, s.balken); p.px(x + w / 2, y - h - 4, s.dach[3]); };
  p.rect(88, 22, 9, 26, s.wand, (u, v, x, y) => (y % 4 === 0 || (x + (y >> 2) * 3) % 5 === 0 ? 0.1 : 0.7 - u * 0.5)); p.rect(86, 20, 5, 4, s.wand[1]);
  wand(12, 86, 52, 70); giebel(12, 86, 52, 40); // linker Flügel
  wand(60, 66, 84, 90); p.poly([[54, 66], [68, 36], [136, 36], [150, 66]], s.dach, ziegel); traufe(60, 66, 84); // Haupthaus
  for (let x = 68; x < 137; x += 4) p.linie(x, 36, x, 30 + (x % 8 ? 2 : 0), s.balken); p.linie(68, 34, 136, 34, s.balken);
  for (const x of [72, 112]) { wand(x, 48, 16, 17); giebel(x, 49, 16, 15); fenster(p, x + 5, 53, 6, 9, x === 72 ? 'augen' : 'an', s); }
  wand(140, 44, 34, 110); giebel(140, 44, 34, 42); // Turm
  wand(174, 104, 28, 50); p.poly([[172, 104], [180, 88], [208, 100], [208, 106]], s.dach, ziegel); // Anbau, eingesackt
  fenster(p, 152, 52, 9, 14, 'gestalt', s); fenster(p, 152, 80, 9, 13, 'zu', s); fenster(p, 152, 107, 9, 13, 'an', s);
  fenster(p, 33, 62, 8, 11, 'an', s); fenster(p, 20, 94, 9, 13, 'zu', s); fenster(p, 44, 94, 9, 13, 'an', s); fenster(p, 20, 120, 9, 13, 'dunkel', s); fenster(p, 44, 120, 9, 13, 'augen', s);
  fenster(p, 68, 76, 9, 14, 'an', s); fenster(p, 97, 76, 9, 14, 'dunkel', s); fenster(p, 125, 76, 9, 14, 'an', s); fenster(p, 184, 114, 9, 11, 'augen', s);
  p.poly([[70, 104], [80, 96], [124, 96], [134, 104]], s.dach, ziegel); p.rect(68, 104, 68, 3, s.balken); // Veranda
  p.rect(70, 107, 64, 43, [T, s.wand[0]], (u, v) => v * 0.4); for (const x of [71, 86, 115, 130]) p.rect(x, 107, 3, 43, s.wand, (u) => 0.95 - u * 0.5);
  p.rect(94, 113, 16, 32, s.balken); p.rect(96, 115, 12, 30, HOLZ, (u, v, x) => (x === 5 ? 0 : 0.4)); p.px(106, 131, GOLD[4]); p.rect(98, 118, 3, 5, s.fenster[2]); p.rect(103, 118, 3, 5, s.fenster[2]);
  for (let i = 0; i < 3; i++) p.rect(88 - i * 3, 144 + i * 2, 28 + i * 6, 2, s.wand[2 - (i >> 1)]);
  p.kontur(s.balken);
  // leicht verzogen: Zeilen seitlich versetzen
  const q = new Pix(224, 150); for (let y = 0; y < B; y++) { const d = 7 + Math.round(Math.sin((y / B) * 4.4 + 0.6) * 3.200 - (B - y) * 0.015); for (let x = 0; x < 210; x++) { const k = (y * 210 + x) * 4; if (p.d[k + 3]) q.px(x + d, y, [p.d[k], p.d[k + 1], p.d[k + 2]]); } }
  return q;
}
export function hausebene(w, h, s) {
  const p = new Pix(w, h), r = saat(8);
  const hoehe = (x) => 10 + 9 * Math.exp(-(((x - 440) / 130) ** 2)) + 2 * Math.sin(x * 0.07);
  spukhaus(s).auf(p, 340, h - 150 - 9);
  for (let x = 0; x < w; x++) p.rect(x, Math.round(h - hoehe(x)), 1, 30, s.boden, (u, v) => 0.95 - v * 1.400);
  for (const [x, l] of [[105, 34], [322, 30], [592, 30], [30, 26]]) ast(p, x, h - 8, -1.5 + (r() - 0.5) * 0.3, l, 6, r, [s.balken, s.wand[1]]);
  return p;
}
export function friedhof(w, h, s) {
  const p = new Pix(w, h), r = saat(63), stein = [s.wand[0], s.wand[1], s.wand[2], s.wand[3]];
  for (let x = 2; x < w; x += 7) { const y = h - 25 + Math.round(2 * Math.sin(x * 0.05)); p.linie(x, y, x, h, s.balken); p.px(x - 1, y + 2, s.balken); p.px(x + 1, y + 2, s.balken); p.px(x, y - 1, s.wand[2]); }
  p.rect(0, h - 19, w, 1, s.balken); p.rect(0, h - 10, w, 1, s.balken);
  for (let i = 0, x = 8; x < w - 16; i++, x += 19 + r() * 22) {
    const b = 9 + Math.floor(r() * 5), hh = 14 + Math.floor(r() * 9), y = h - hh, q = new Pix(22, 32);
    if (i % 3 === 1) { q.rect(8, 32 - hh - 5, 4, hh + 5, stein, (u) => 0.95 - u * 0.6); q.rect(4, 32 - hh, 12, 3, stein, (u) => 0.95 - u * 0.6); }
    else { q.rect(3, 32 - hh + 4, b, hh, stein, (u, v) => 0.95 - u * 0.7 - v * 0.2); q.ell(3 + b / 2 - 0.5, 32 - hh + 4, b / 2, 5, stein); q.linie(5, 32 - hh + 5, b, 32 - hh + 5, stein[0]); q.linie(6, 32 - hh + 8, b - 1, 32 - hh + 8, stein[0]); q.linie(b + 1, 32 - hh, b - 2, 32 - hh + 6, s.balken); }
    q.kontur(s.balken); const neig = (r() - 0.5) * 0.35;
    for (let a = 0; a < 32; a++) for (let c = 0; c < 22; c++) { const k = (a * 22 + c) * 4; if (q.d[k + 3]) p.px(x + c + (32 - a) * neig, h - 32 + a, [q.d[k], q.d[k + 1], q.d[k + 2]]); }
  }
  for (let x = 0; x < w; x++) { const g = 3 + r() * 5; p.linie(x, h - g, x + (r() - 0.5) * 2, h, s.boden[r() > 0.5 ? 1 : 0]); }
  return p;
}
// Äste, Raben und Spinnweben rahmen das Bild (statt Lampions)
export function geaest(w, h, s) {
  const p = new Pix(w, h), r = saat(23), c = [T, s.wand[0]];
  for (const [x, y, a, l] of [[36, 0, 0.45, 40], [30, 22, 0.1, 34], [w - 40, 0, 2.6, 34], [w - 34, 26, 3.05, 26]]) ast(p, x, y, a, l, 5, r, c);
  for (const [x, y, d] of [[104, 24, false], [w - 92, 20, true]]) { const v = new Pix(18, 14); v.ell(8, 8, 6, 4, [T, '#191426', '#38304e']); v.ell(13, 4, 3, 3, [T, '#191426', '#38304e']); v.poly([[15, 3], [18, 5], [15, 6]], EISEN, 0.6); v.poly([[0, 11], [5, 7], [6, 11]], T); v.linie(8, 11, 8, 13, T); v.px(14, 4, '#ff3a2a'); v.auf(p, x, y - 12); }
  const web = (ox, f) => { const e = [0.1, 0.45, 0.8, 1.15, 1.47]; for (const a of e) p.linie(ox, 0, ox + f * Math.cos(a) * 34, Math.sin(a) * 34, s.wand[2]); for (let q = 8; q < 34; q += 7) for (let i = 0; i < 4; i++) p.linie(ox + f * Math.cos(e[i]) * q, Math.sin(e[i]) * q, ox + f * Math.cos(e[i + 1]) * q, Math.sin(e[i + 1]) * q, s.wand[2]); };
  web(Math.round(w / 2 - 178), 1); return p;
}
export function nebel(s) { const p = new Pix(256, 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 256; x++) { const k = (Math.PI * 2 * x) / 256, v = 0.5 + 0.22 * Math.sin(k * 2 + y * 0.09) + 0.16 * Math.sin(k * 5 - y * 0.16 + 1) + 0.12 * Math.sin(k * 9 + y * 0.3), a = v * Math.sin((Math.PI * y) / 47); if (a > 0.25 + bayer(x, y) * 0.55) p.px(x, y, s.nebel, 105); } return p; }
export function blitz() { const p = new Pix(90, 110), r = saat(6); const zug = (x, y, n, d) => { for (let i = 0; i < n; i++) { const a = x + (r() - 0.45) * 13, b = y + 6 + r() * 5; for (let k = 0; k < d; k++) p.linie(x + k, y, a + k, b, k ? '#fff' : '#a8e8ff'); if (d > 1 && r() > 0.72) zug(a, b, 5, 1); x = a; y = b; } }; zug(40, 0, 13, 2); return p; }
export function fledermaus(auf) { const p = new Pix(15, 9), y = auf ? 0 : 6; p.poly([[7, 3], [3, y], [0, y + 2], [3, 5], [7, 6]], T); p.poly([[7, 3], [11, y], [15, y + 2], [11, 5], [7, 6]], T); p.rect(6, 2, 3, 5, T); p.px(6, 3, '#ff4a3a'); p.px(8, 3, '#ff4a3a'); return p; }

export function tisch(w, h) {
  const p = new Pix(w, h), r = saat(5), b = h / 7;
  for (let k = 0; k < 7; k++) {
    const t = r() * 0.16, ph = r() * 9;
    p.rect(0, Math.floor(k * b), w, Math.ceil(b), HOLZ, (u, v, x, y) => (y < 1 ? 0.8 : y >= b - 1.500 ? 0.02 : 0.42 + t + 0.15 * Math.sin(x * 0.05 + ph + Math.sin(x * 0.021 + ph) * 4 + y * 0.6) - (bayer(x * 3, y * 5) > 0.93 ? 0.25 : 0)));
    for (let i = 0; i < 2; i++) { const x = r() * w, y = k * b + b / 2; p.ell(x, y, 5, 2.500, [HOLZ[0], HOLZ[1]]); }
  }
  for (const x of [58, w - 74]) for (let i = 0; i < 4; i++) { p.linie(x + i * 5, 96, x + 8 + i * 5, 126, HOLZ[0]); p.linie(x + 1 + i * 5, 96, x + 9 + i * 5, 126, HOLZ[4]); } // Kratzspuren
  const samt = ['#12081a', '#23102c', '#3d1a3c', '#5e2a4c'], cx = w / 2, cy = h * 0.52;
  p.rect(w * 0.29, 0, w * 0.42, h, samt, (u, v, x, y) => 0.42 + ((x * 5 + y * 3) % 13 === 0 ? 0.2 : 0));
  // Bannkreis auf dem Tuch
  for (let a = 0; a < 6.28; a += 0.008) for (const [q, c] of [[64, 2], [58, 1], [30, 2]]) p.px(cx + Math.cos(a) * q, cy + Math.sin(a) * q, GOLD[c]);
  for (let i = 0; i < 7; i++) { const a = (i * 6.283) / 7, e = ((i + 3) * 6.283) / 7; p.linie(Math.round(cx + Math.cos(a) * 58), Math.round(cy + Math.sin(a) * 58), Math.round(cx + Math.cos(e) * 58), Math.round(cy + Math.sin(e) * 58), GOLD[1]); }
  p.muster(FARBEN.auge.b, Math.round(cx - 5), Math.round(cy - 5), [GOLD[2]]);
  for (const x of [0.29, 0.695]) p.rect(w * x, 0, 5, h, GOLD, (u, v, a, y) => (y % 9 < 5 - Math.abs(a - 2) ? 0.7 : 0.2));
  return p;
}
export function kerzenschaedel() { const p = new Pix(28, 40); p.rect(11, 6, 6, 11, KNOCHEN, (u) => 0.98 - u * 0.5); p.linie(11, 14, 10, 20, KNOCHEN[3]); p.linie(17, 13, 18, 22, KNOCHEN[2]); p.ell(14, 25, 11, 10, KNOCHEN); p.rect(7, 31, 14, 7, KNOCHEN, (u, v) => 0.85 - u * 0.6); p.ell(9.500, 26, 3, 3.500, [T]); p.ell(18.500, 26, 3, 3.500, [T]); p.poly([[14, 29], [16, 32], [12, 32]], T); for (let x = 8; x < 21; x += 2) p.linie(x, 34, x, 37, T); p.linie(19, 16, 17, 21, KNOCHEN[0]); return p.kontur(T); }
export function schein(n = 64) { const p = new Pix(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - d) ** 2; p.px(x, y, [255, 255, 255], Math.floor(a * 7 + bayer(x, y) * 0.99) * 36); } return p; }
export function regen() { const p = new Pix(128, 128), r = saat(3); for (let i = 0; i < 52; i++) { const x = r() * 128, y = r() * 116; for (let j = 0; j < 6 + r() * 5; j++) p.px(x - j * 0.25, y + j, [170, 210, 240], 120); } return p; }

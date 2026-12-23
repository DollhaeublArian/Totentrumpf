import { Pix, saat } from './pixel.js';
import { T, KNOCHEN, GOLD, HOLZ, BLUT, rueckseite } from './bilder.js';

/* Jeder Gegner ist eine Gliederpuppe aus Pixel-Teilen. Maße in groben Pixeln.
   teile(stufe) liefert die Bilder je Verletzungsstufe (0 heil, 1 angeschlagen, 2 fast besiegt). */
const NACHT = ['#0b0713', '#1b1229', '#32233f', '#544062', '#806a88'];
const WACHS = ['#3d2230', '#7c4c48', '#b98a68', '#e2c896', '#fff3cf'];
const TIEFE = ['#07161d', '#0f333b', '#1c5a58', '#4a937c', '#a5d6a4'];
const riss = (p, x, y, r, n, c = T) => { for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * 9, b = y + 3 + r() * 5; p.linie(Math.round(x), Math.round(y), Math.round(a), Math.round(b), c); x = a; y = b; } };

function kraehe(stufe) {
  const r = saat(12), leib = new Pix(134, 94), kopf = new Pix(66, 74), hand = new Pix(36, 26), auge = new Pix(8, 8), maul = new Pix(12, 10);
  leib.poly([[6, 94], [12, 50], [34, 28], [54, 20], [80, 20], [100, 28], [122, 50], [128, 94]], NACHT.slice(0, 3), (u, v) => 0.75 - Math.abs(u - 0.4) * 0.9);
  for (let z = 0; z < 6; z++) for (let i = 0; i < 17; i++) { // Federkragen
    if (stufe && r() < stufe * 0.2) continue;
    const x = 67 + (i - 8) * (4 + z * 1.35), y = 22 + z * 9 + Math.abs(i - 8) * (1.5 + z * 0.3), s = (i - 8) * 0.5;
    leib.poly([[x - 3.500, y - 3], [x + 3.500, y - 3], [x + 2 + s, y + 10], [x + s, y + 15]], NACHT, (u, v) => 0.85 - u * 0.5 - v * 0.35); leib.linie(x, y - 2, x + s, y + 11, NACHT[0]);
  }
  leib.ell(67, 52, 5, 6, ['#3a0812', '#a01828', '#ff5a4a', '#ffd0b0']); leib.kontur(T);
  kopf.ell(33, 38, 25, 34, NACHT.slice(0, 4)); // Schleier
  for (let x = 10; x < 58; x += 4) kopf.linie(x, 24 + Math.abs(x - 33) * 0.5, x + (x - 33) * 0.12, 70, NACHT[1]);
  for (let i = -4; i <= 4; i++) kopf.poly([[33 + i * 5 - 2, 14 + Math.abs(i) * 2], [33 + i * 7.500, -2 + i * i * 0.9 + (i & 1) * 4], [33 + i * 5 + 2, 14 + Math.abs(i) * 2]], NACHT, (u) => 0.95 - u * 0.5); // Dornenkrone
  kopf.ell(33, 32, 17, 16, KNOCHEN); kopf.poly([[21, 38], [45, 38], [40, 54], [35, 72], [32, 72], [26, 54]], KNOCHEN, (u, v) => 0.98 - u * 0.85 + v * 0.05); // Schnabelschädel
  kopf.linie(34, 40, 33, 70, KNOCHEN[1]); kopf.linie(29, 45, 31, 50, T); kopf.linie(38, 45, 36, 50, T); kopf.ell(24, 33, 6.500, 7, [T]); kopf.ell(42, 33, 6.500, 7, [T]);
  kopf.linie(17, 25, 29, 30, KNOCHEN[0]); kopf.linie(49, 25, 37, 30, KNOCHEN[0]);
  if (stufe > 0) riss(kopf, 39, 17, r, 3); if (stufe > 1) { riss(kopf, 26, 40, r, 4); riss(kopf, 30, 17, r, 3); kopf.poly([[44, 20], [51, 27], [47, 33], [42, 24]], T); }
  kopf.kontur(T);
  for (let i = 0; i < 4; i++) { const x = 6 + i * 7, l = 15 + (i === 1 || i === 2 ? 5 : 0); hand.poly([[x, 5], [x + 5, 5], [x + 4, l - 3], [x + 1, l + 4]], ['#2a2230', '#5d4f5c', '#9a8a88'], (u) => 0.95 - u * 0.7); hand.linie(x + 2, l - 1, x + 1, l + 5, T); hand.rect(x + 1, 10, 3, 1, '#2a2230'); }
  hand.ell(17, 5, 15, 5, NACHT.slice(1, 4)); hand.kontur(T);
  auge.ell(4, 4, 3, 3, ['#8a0f1c', '#ff3a2a', '#ffc08a']); auge.rect(4, 2, 1, 4, T); maul.poly([[1, 0], [11, 0], [6, 10]], ['#5a0f1c', T], (u, v) => 1 - v);
  return { leib, kopf, hand, auge, maul, kp: [33, 62], augen: [[24, 33], [42, 33]], maulPos: [33, 66], kopfY: 50, handAb: 38, maulHinten: true };
}
function wachs(stufe) {
  const r = saat(30), leib = new Pix(134, 90), kopf = new Pix(62, 66), hand = new Pix(36, 26), auge = new Pix(9, 8), maul = new Pix(28, 16), kerzen = [];
  leib.poly([[4, 90], [10, 52], [30, 32], [104, 32], [124, 52], [130, 90]], ['#120c16', '#2a1a26', '#4a2c34', '#6c4440'], (u, v, x) => (x % 11 === 0 ? 0.1 : 0.85 - u * 0.6));
  leib.poly([[52, 30], [82, 30], [70, 90], [64, 90]], ['#7c6a5c', '#b0a088'], 0.4); leib.poly([[62, 40], [72, 40], [70, 70], [67, 78], [64, 70]], ['#3a0812', '#8a1626'], 0.7);
  for (let i = 0; i < 26; i++) { const x = 8 + i * 4.700, y = 34 + Math.abs(i - 12.500) * 1.500, l = 6 + r() * 20 * (1 + stufe * 0.3); leib.rect(x - 2, y, 5, l, WACHS, (u, v) => 0.95 - u * 0.5 - v * 0.3); leib.ell(x, y + l, 3, 3.500, WACHS); }
  leib.ell(67, 32, 34, 9, WACHS); leib.kontur(T);
  kopf.ell(31, 32, 22, 27, WACHS); kopf.poly([[14, 40], [48, 40], [42, 60], [20, 60]], WACHS, (u, v) => 0.8 - u * 0.6);
  for (let i = 0; i < 11 + stufe * 3; i++) { const x = 11 + r() * 40, y = 10 + r() * 34, l = 5 + r() * (13 + stufe * 7); kopf.rect(x, y, 3, l, WACHS, (u, v) => 0.98 - u * 0.45); kopf.ell(x + 1, y + l, 2, 2.500, WACHS); }
  kopf.ell(20, 29, 6, 7, [T]); kopf.ell(43, 32 + stufe * 3, 6.500, 7 + stufe, [T]); // ein Auge rutscht mit jeder Stufe tiefer
  kopf.poly([[11, 21], [27, 24], [27, 27], [12, 25]], WACHS, 0.5); kopf.poly([[51, 22 + stufe * 3], [36, 26 + stufe * 2], [36, 29 + stufe * 2], [51, 26 + stufe * 3]], WACHS, 0.35);
  kopf.ell(31, 38, 2, 3, [WACHS[0]]); kopf.kontur(T);
  for (const h of [9, 14, 18, 12, 8]) { const k = new Pix(8, 22); k.rect(1, 21 - h, 5, h, WACHS, (u) => 1 - u * 0.6); k.linie(6, 22 - h, 6, 26 - h, WACHS[3]); k.linie(3, 19 - h, 3, 21 - h, T); k.kontur(T); kerzen.push([k, h]); }
  for (let i = 0; i < 4; i++) { const x = 7 + i * 7; hand.rect(x, 6, 5, 9 + (i % 3 ? 4 : 0), WACHS, (u) => 0.95 - u * 0.5); hand.ell(x + 2, 16 + (i % 3 ? 4 : 0), 3, 3.500, WACHS); }
  hand.ell(18, 7, 15, 6, WACHS); hand.kontur(T);
  auge.ell(4, 4, 3, 3, ['#a8380f', '#ffb03a', '#fff3b0']);
  maul.ell(14, 6, 13, 9, [T, '#2a0a10']); for (let x = 3; x < 25; x += 4) { maul.rect(x, 2, 3, 3 + (x % 3), WACHS, 0.8); maul.rect(x + 1, 11, 2, 3, WACHS, 0.6); }
  return { leib, kopf, hand, auge, maul, kerzen, kp: [31, 58], augen: [[20, 30], [43, 33 + stufe * 3]], maulPos: [31, 45], kopfY: 44, handAb: 38 };
}
function brunnen(stufe) {
  const r = saat(51), leib = new Pix(140, 92), kopf = new Pix(76, 66), hand = new Pix(40, 26), auge = new Pix(10, 10), maul = new Pix(40, 18), krone = new Pix(54, 26);
  leib.poly([[2, 92], [8, 50], [26, 34], [50, 26], [90, 26], [114, 34], [132, 50], [138, 92]], ['#0c0d1c', '#1b2036', '#30395a', '#4d5c7c'], (u, v, x) => (x % 13 < 2 ? 0.2 : 0.85 - u * 0.6));
  for (let i = 0; i < 30; i++) { const x = 6 + r() * 128, y = 44 + r() * 46; leib.ell(x, y, 2 + r() * 2.500, 2 + r() * 2, [TIEFE[1], KNOCHEN[1], KNOCHEN[2]]); leib.px(x, y, T); }
  for (let i = 0; i <= 26; i++) { const x = 32 + i * 2.900, y = 40 + 22 * Math.sin((i / 26) * Math.PI); leib.ell(x, y, 2.500, i % 2 ? 2 : 3, GOLD.slice(0, 4)); } leib.ell(70, 66, 7, 8, GOLD); leib.ell(70, 66, 3, 4, ['#0f6d72', '#7df0d8']);
  leib.kontur(T);
  for (let i = 0; i < 13; i++) { let x = 14 + i * 4; for (let y = 40; y < 65; y++) { x += Math.sin(y * 0.4 + i) * 0.5; kopf.rect(x, y, 3, 1, TIEFE, 0.7 - (i % 3) * 0.2); } } // Bart aus Tang
  kopf.ell(38, 30, 32, 24, TIEFE); kopf.ell(38, 45, 26, 12, TIEFE); for (let i = 0; i < 16; i++) kopf.ell(12 + r() * 52, 12 + r() * 14, 1.500, 1.500, [TIEFE[1], TIEFE[4]]);
  kopf.ell(21, 27, 8, 8, [T]); kopf.ell(55, 27, 8, 8, [T]); kopf.poly([[10, 15], [32, 22], [31, 26], [10, 20]], TIEFE, 0.45); kopf.poly([[66, 15], [44, 22], [45, 26], [66, 20]], TIEFE, 0.3); kopf.rect(35, 32, 2, 3, T); kopf.rect(40, 32, 2, 3, T);
  if (stufe) { for (let i = 0; i < stufe * 3; i++) { const x = 14 + r() * 48, y = 12 + r() * 26; kopf.linie(x, y, x + 6, y + 5, '#7c1a30'); kopf.linie(x + 1, y, x + 7, y + 5, '#d8506a'); } }
  kopf.kontur(T);
  krone.poly([[4, 25], [1, 7], [10, 14], [14, 1], [22, 13], [27, 0], [32, 13], [40, 1], [44, 14], [53, 7], [50, 25]], GOLD, (u, v, x, y) => 0.95 - v * 0.5 - u * 0.3 - ((x * 5 + y * 7) % 17 < 2 ? 0.4 : 0)); for (const x of [13, 27, 41]) krone.ell(x, 19, 2.500, 2.500, ['#0f6d72', '#3fd0b8', '#d8fff0']); krone.linie(8, 22, 10, 26, TIEFE[3]); krone.kontur(T);
  for (let i = 0; i < 4; i++) { const x = 8 + i * 8; hand.poly([[18, 4], [x - 2, 18], [x + 2, 22], [x + 5, 17], [24, 4]], TIEFE, (u, v) => 0.9 - u * 0.5); hand.poly([[x, 19], [x + 3, 19], [x + 1, 25]], KNOCHEN, 0.7); } hand.poly([[8, 8], [32, 8], [36, 16], [5, 16]], TIEFE.slice(0, 3), 0.6); hand.kontur(T);
  auge.ell(5, 5, 4, 4, ['#5f8a86', '#c8efe0', '#ffffff']); auge.rect(5, 4, 2, 3, T);
  maul.ell(20, 7, 19, 10, [T, '#1c0a1a']); for (let x = 3; x < 37; x += 4) { maul.poly([[x, 1], [x + 3, 1], [x + 1.500, 8]], KNOCHEN, 0.9); maul.poly([[x + 1, 16], [x + 4, 16], [x + 2.500, 10]], KNOCHEN, 0.6); }
  return { leib, kopf, hand, auge, maul, krone, kp: [38, 56], augen: [[21, 27], [55, 27]], maulPos: [38, 43], kopfY: 46, handAb: 38 };
}


const PORZ = ['#4a3a58', '#8a7a98', '#c4b8cc', '#ece6ea', '#ffffff'];
function porzellan(stufe) {
  const r = saat(77), leib = new Pix(134, 92), kopf = new Pix(64, 70), hand = new Pix(36, 26), auge = new Pix(8, 9), maul = new Pix(16, 13), stoff = ['#14101f', '#2a1f3c', '#463459', '#6a527c'];
  leib.poly([[8, 92], [20, 50], [44, 28], [90, 28], [114, 50], [126, 92]], stoff, (u, v, x) => (x % 9 < 2 ? 0.2 : 0.9 - u * 0.6));
  for (let z = 0; z < 3; z++) for (let i = 0; i < 13; i++) { const x = 67 + (i - 6) * (6 + z * 2), y = 30 + z * 7 + Math.abs(i - 6) * (0.8 + z * 0.5); leib.ell(x, y, 5, 5, PORZ.slice(0, 4)); } // Rüschen
  for (const y of [58, 70, 82]) leib.ell(67, y, 3, 3, BLUT); leib.kontur(T);
  kopf.ell(32, 26, 29, 25, ['#0d0912', '#221828', '#3c2c40', '#5c4658']); for (const s of [-1, 1]) kopf.ell(32 + s * 24, 44, 8, 18, ['#0d0912', '#221828', '#3c2c40']);
  kopf.ell(32, 36, 20, 25, PORZ, { lx: -0.3, ly: -0.25 }); kopf.poly([[14, 22], [32, 11], [50, 22], [44, 24], [32, 19], [20, 24]], ['#0d0912', '#221828'], 0.6);
  kopf.ell(23, 36, 5.5, 7, [T]); kopf.ell(41, 36, 5.5, 7, [T]); kopf.ell(17, 46, 3, 2, ['#d08a98']); kopf.ell(47, 46, 3, 2, ['#d08a98']);
  for (const x of [21, 24, 39, 42]) kopf.linie(x, 43, x + (x < 30 ? -1 : 1), 54, '#5a1828'); kopf.linie(25, 50, 25, 61, PORZ[0]); kopf.linie(39, 50, 39, 61, PORZ[0]);
  riss(kopf, 40, 15, r, 3); if (stufe) { riss(kopf, 20, 20, r, 5); riss(kopf, 46, 30, r, 4); kopf.poly([[44, 18], [51, 26], [49, 33], [43, 28]], T); } if (stufe > 1) { kopf.poly([[14, 42], [23, 47], [21, 56], [16, 50]], T); riss(kopf, 32, 22, r, 6); }
  kopf.kontur(T);
  for (let i = 0; i < 4; i++) { hand.rect(7 + i * 6, 8, 4, 13 - (i % 3 ? 0 : 3), PORZ, (u) => 0.95 - u * 0.6); hand.linie(7 + i * 6, 14, 10 + i * 6, 14, PORZ[0]); } hand.ell(18, 7, 14, 5, stoff); hand.kontur(T);
  auge.ell(4, 4.5, 3, 3.5, ['#7a5aa0', '#d8c0ff', '#ffffff']); auge.rect(3, 3, 2, 4, T); maul.rect(1, 0, 14, 12, [T, '#3a0812'], (u, v) => v); maul.rect(3, 0, 10, 2, PORZ, 0.9); maul.rect(4, 9, 8, 3, PORZ, 0.7);
  return { leib, kopf, hand, auge, maul, kp: [32, 60], augen: [[23, 36], [41, 36]], maulPos: [32, 51], kopfY: 52, handAb: 38 };
}
function uhr(stufe) {
  const r = saat(88), leib = new Pix(134, 92), kopf = new Pix(66, 70), hand = new Pix(36, 26), auge = new Pix(8, 8), maul = new Pix(24, 9), rock = ['#0e0c16', '#211c2e', '#3a3148', '#5a4c68'];
  leib.poly([[12, 92], [16, 46], [40, 28], [94, 28], [118, 46], [122, 92]], rock, (u) => 0.9 - u * 0.65); leib.poly([[52, 28], [82, 28], [74, 92], [60, 92]], HOLZ, (u, v, x, y) => 0.75 - u * 0.4 - (y % 8 === 0 ? 0.2 : 0));
  leib.poly([[40, 28], [54, 26], [62, 60], [50, 50]], rock, 0.9); leib.poly([[94, 28], [80, 26], [72, 60], [84, 50]], rock, 0.7); for (let i = 0; i < 9; i++) leib.ell(58 + i * 4, 64 + Math.sin((i / 8) * 3.14) * 9, 2, 2, GOLD); leib.ell(67, 80, 6, 7, GOLD); leib.kontur(T);
  kopf.poly([[14, 16], [33, -2], [52, 16]], HOLZ, (u, v, x, y) => (y % 4 ? 0.8 - u * 0.5 : 0.1)); kopf.rect(6, 14, 54, 52, HOLZ, (u, v, x) => (x < 4 || x > 49 ? 0.85 : 0.5) - u * 0.3); for (const y of [14, 62]) kopf.rect(3, y, 60, 4, HOLZ, 0.9);
  kopf.ell(33, 38, 24, 24, GOLD); kopf.ell(33, 38, 20.5, 20.5, KNOCHEN, { lx: -0.3, ly: -0.3 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; kopf.linie(Math.round(33 + Math.sin(a) * 18.5), Math.round(38 - Math.cos(a) * 18.5), Math.round(33 + Math.sin(a) * (i % 3 ? 16.5 : 14)), Math.round(38 - Math.cos(a) * (i % 3 ? 16.5 : 14)), T); }
  kopf.ell(25, 32, 5, 5, [T]); kopf.ell(41, 32, 5, 5, [T]); if (stufe) riss(kopf, 44, 22, r, 5); if (stufe > 1) { riss(kopf, 22, 24, r, 6); for (const [x, y] of [[58, 18], [8, 30]]) for (let a = 0; a < 18; a += 0.3) kopf.px(x + Math.cos(a) * 3 + (x > 30 ? a * 0.3 : -a * 0.3), y - a * 0.6 + Math.sin(a) * 2, GOLD[3]); } kopf.kontur(T);
  for (let i = 0; i < 4; i++) { hand.rect(7 + i * 6, 8, 4, 14 - (i % 3 ? 0 : 3), ['#8a8494', '#d8d4e0'], (u) => 1 - u); } hand.ell(18, 7, 14, 5, rock); hand.rect(5, 8, 26, 3, GOLD, 0.7); hand.kontur(T);
  auge.ell(4, 4, 3, 3, ['#8a2010', '#ff8a2a', '#fff0b0']); maul.poly([[0, 1], [24, 1], [20, 8], [4, 8]], ['#2a0a10', T], (u, v) => v); for (let x = 2; x < 22; x += 3) maul.rect(x, 1, 2, 3, KNOCHEN, 0.8);
  const z = (h, b) => { const q = new Pix(b + 2, h); q.poly([[(b + 2) / 2, 0], [b + 1, h * 0.7], [b, h], [2, h], [1, h * 0.7]], ['#0d0814', '#2a1a2a'], (u) => 1 - u); return q; };
  return { leib, kopf, hand, auge, maul, zeiger: [z(19, 3), z(13, 4)], mitte: 38, kp: [33, 62], augen: [[25, 32], [41, 32]], maulPos: [33, 45], kopfY: 48, handAb: 38 };
}
function spinne(stufe) {
  const r = saat(99), leib = new Pix(134, 92), kopf = new Pix(60, 72), hand = new Pix(36, 28), auge = new Pix(8, 8), maul = new Pix(20, 13), beine = new Pix(66, 74), chitin = ['#0b0810', '#1c1524', '#35273e', '#5a4260', '#8a6a88'], haut = ['#3a3448', '#726a80', '#aaa2b0', '#dcd6dc'];
  for (const [x1, y1, x2, y2] of [[30, 6, 60, 50], [38, 16, 64, 70], [24, 0, 48, 34]]) { for (let d = 0; d < 3; d++) { beine.linie(0, 34 + d, x1, y1 + d, chitin[3 - d]); beine.linie(x1, y1 + d, x2, y2 + d, chitin[3 - d]); } beine.ell(x1, y1 + 1, 2.5, 2.5, chitin); } beine.kontur(T);
  leib.poly([[14, 92], [22, 48], [48, 26], [86, 26], [112, 48], [120, 92]], chitin.slice(0, 4), (u, v, x, y) => 0.8 - u * 0.6 - ((x * 3 + y * 5) % 11 === 0 ? 0.3 : 0)); leib.ell(67, 66, 13, 18, chitin); leib.poly([[60, 56], [74, 56], [67, 66]], BLUT, 0.7); leib.poly([[67, 64], [74, 76], [60, 76]], BLUT, 0.6); leib.kontur(T);
  kopf.ell(30, 26, 25, 25, chitin); for (let i = 0; i < 9; i++) kopf.linie(8 + i * 5, 26, 4 + i * 6, 70, chitin[i % 3 ? 1 : 3]); kopf.poly([[13, 24], [30, 12], [47, 24], [44, 48], [34, 62], [26, 62], [16, 48]], haut, (u, v) => 0.98 - u * 0.6 - v * 0.2);
  const augen = [[23, 38, 1.1], [37, 38, 1.1], [18, 29, 0.8], [42, 29, 0.8], [25, 27, 0.7], [35, 27, 0.7], [28, 19, 0.55], [32, 19, 0.55]]; for (const [x, y, g] of augen) kopf.ell(x, y, 4.2 * g + 0.6, 4.2 * g + 0.6, [T]);
  if (stufe) riss(kopf, 40, 44, r, 4); if (stufe > 1) { riss(kopf, 18, 40, r, 5); riss(kopf, 30, 24, r, 3); } kopf.kontur(T);
  for (let i = 0; i < 3; i++) hand.poly([[6 + i * 9, 6], [12 + i * 9, 6], [9 + i * 9, 26]], chitin, (u) => 0.95 - u * 0.7); hand.ell(18, 7, 14, 5, chitin); hand.kontur(T);
  auge.ell(4, 4, 3.5, 3.5, ['#7a0f28', '#ff3a5a', '#ffd0d8']); auge.rect(3, 3, 2, 2, T); maul.poly([[2, 0], [8, 0], [9, 12], [4, 6]], chitin, 0.9); maul.poly([[18, 0], [12, 0], [11, 12], [16, 6]], chitin, 0.7); maul.rect(8, 0, 4, 5, ['#5a0a18']);
  return { leib, kopf, hand, auge, maul, beine, kp: [30, 58], augen, maulPos: [30, 51], kopfY: 52, handAb: 38 };
}
function haendler() {
  const leib = new Pix(140, 92), kopf = new Pix(84, 64), hand = new Pix(36, 26), auge = new Pix(7, 7), maul = new Pix(26, 10), rock = ['#14100c', '#2a2218', '#4a3c28', '#6e5a3a'];
  leib.poly([[4, 92], [12, 44], [44, 26], [96, 26], [128, 44], [136, 92]], rock, (u, v, x, y) => 0.85 - u * 0.5 - ((x + y) % 7 === 0 ? 0.2 : 0)); leib.poly([[56, 26], [84, 26], [78, 92], [62, 92]], [T, '#241424'], 0.4);
  [[24, 58, GOLD], [34, 72, BLUT], [46, 56, KNOCHEN], [96, 56, GOLD], [108, 72, KNOCHEN], [118, 58, BLUT]].forEach(([x, y, c]) => { leib.linie(x, y - 14, x, y - 4, HOLZ[4]); leib.ell(x, y, 4, 5, c); }); leib.kontur(T);
  kopf.ell(42, 36, 18, 22, [T, '#1c1420']); kopf.ell(42, 26, 40, 7, rock); kopf.poly([[22, 26], [27, 3], [44, 0], [58, 5], [62, 26]], rock, (u, v) => 0.95 - u * 0.6); kopf.rect(23, 20, 39, 4, BLUT, 0.5); kopf.poly([[52, 20], [66, 2], [60, 21]], ['#5a7a70', '#a8d0b8'], 0.6); kopf.kontur(T);
  for (let i = 0; i < 4; i++) hand.rect(7 + i * 6, 8, 4, 14 - (i % 3 ? 0 : 3), KNOCHEN, (u) => 0.9 - u * 0.5); hand.ell(18, 7, 14, 5, rock); hand.kontur(T);
  auge.ell(3.5, 3.5, 2.5, 2.5, ['#d8a020', '#ffe878', '#ffffff']); maul.poly([[0, 0], [13, 4], [26, 0], [21, 8], [5, 8]], ['#e8d8a0', '#fff8d8'], 0.7); for (let x = 3; x < 24; x += 3) maul.linie(x, 0, x, 8, T);
  return { leib, kopf, hand, auge, maul, kp: [42, 56], augen: [[34, 36], [50, 36]], maulPos: [42, 45], kopfY: 48, handAb: 40 };
}
export const BAUPLAN = { kraehe, wachs, brunnen, porzellan, uhr, spinne, haendler };
export const FUNKEN = {
  kraehe: ['#1b1229', '#544062', '#0b0713', '#806a88', '#b01e2e'], wachs: ['#fff3cf', '#e2c896', '#b98a68', '#ffb03a'], brunnen: ['#7df0d8', '#26a398', '#d8fff0', '#1c5a58'],
  porzellan: ['#ffffff', '#ece6ea', '#c4b8cc', '#d08a98'], uhr: ['#d6ae58', '#f6e8a8', '#8a7164', '#ff8a2a'], spinne: ['#ff3a5a', '#5a4260', '#d8d8f0', '#1c1524'], haendler: ['#f6e8a8'],
};
/** Dreht die Farben einer Figur (ton in Grad) und passt die Helligkeit an; Augen bleiben unverändert. */
export function faerbe(b, { ton = 0, hell = 1 }) {
  if (!ton && hell === 1) return b;
  const a = (ton * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), w = 1 / 3, q = Math.sqrt(w), m = [c + (1 - c) * w, w * (1 - c) - q * s, w * (1 - c) + q * s];
  const um = (p) => { for (let i = 0; i < p.d.length; i += 4) { const [r, g, l] = [p.d[i], p.d[i + 1], p.d[i + 2]]; p.d[i] = (r * m[0] + g * m[1] + l * m[2]) * hell; p.d[i + 1] = (r * m[2] + g * m[0] + l * m[1]) * hell; p.d[i + 2] = (r * m[1] + g * m[2] + l * m[0]) * hell; } };
  for (const k of ['leib', 'kopf', 'hand', 'krone', 'beine']) if (b[k]) um(b[k]); return b;
}
/** Brustbild für die Gegnerauswahl */
export function brustbild(def) {
  const b = faerbe(BAUPLAN[def.art](0), def), p = new Pix(150, 118), mx = 75, y0 = 124, hx = mx - b.kp[0], hy = y0 - b.kopfY - b.kp[1];
  if (b.beine) { b.beine.auf(p, mx + 22, y0 - 96); b.beine.auf(p, mx - 22 - b.beine.w, y0 - 96); const l = new Pix(66, 74); for (let y = 0; y < 74; y++) for (let x = 0; x < 66; x++) { const k = (y * 66 + (65 - x)) * 4; if (b.beine.d[k + 3]) l.px(x, y, [b.beine.d[k], b.beine.d[k + 1], b.beine.d[k + 2]]); } for (let y = 0; y < 74; y++) for (let x = 0; x < 66; x++) { const i = ((y + y0 - 96) * 150 + x + mx - 88) * 4; if (i >= 0 && i < p.d.length) p.d[i + 3] = 0; } l.auf(p, mx - 88, y0 - 96); }
  b.leib.auf(p, Math.round(mx - b.leib.w / 2), y0 - b.leib.h); (b.kerzen ?? []).forEach(([k, h], i) => { k.auf(p, hx + 9 + i * 9, hy - 11 + Math.abs(i - 2) * 3); p.rect(hx + 11 + i * 9, hy + 8 + Math.abs(i - 2) * 3 - h, 3, 4, ['#ffc94f']); });
  b.kopf.auf(p, hx, hy); if (b.krone) b.krone.auf(p, hx + 11, hy - 10); b.maul.auf(p, Math.round(hx + b.maulPos[0] - b.maul.w / 2), hy + b.maulPos[1]); b.augen.forEach(([x, y]) => b.auge.auf(p, Math.round(hx + x - b.auge.w / 2), Math.round(hy + y - b.auge.h / 2)));
  if (b.zeiger) { b.zeiger[0].auf(p, hx + 31, hy + 21); } return p;
}
/** Rückseite eines Startdecks */
export const deckbild = (def) => faerbe({ leib: rueckseite() }, def).leib;

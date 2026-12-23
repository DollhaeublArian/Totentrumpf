// Zeichnungen für die Menüs: Kartenrahmen, Schilder, Gegnerkarten, Grabstein, Buch
import { Pix, saat, textPix } from './pixel.js';
import { BLUT, EISEN, GOLD, KNOCHEN, T, karte, rueckseite, schild } from './bilder.js';
import { brustbild } from './gegner.js';
import { muenze, paeckchen } from './gaeste.js';

export const NACHT = ['#0d0814', '#1a1026', '#2c1a3c', '#452a58'], ROTNACHT = ['#12060c', '#2c0c18', '#4c1424', '#7a2030'];
export const HELL = ['#a89880', '#e0d4b4', '#fffbe8'], ORANGE = ['#d08a50', '#ffb08a', '#ffe0c0'], ROT = ['#d83a2a', '#ff7a5a', '#ffd0a8'], GRUEN = ['#4f9a7a', '#8ae8c0', '#e0fff0'], GELB = ['#c08a3a', '#f6d878', '#fffbe0'], GRAU = ['#6a6080', '#9a8fac', '#b8aec8'], TINTE = ['#2a1420', '#3a1c28'];
const LILA = ['#120e1c', '#2a2440', '#443c62', '#6a6290', '#9a92bc'];

/* ---------- Text ---------- */
const mess = document.createElement('canvas').getContext('2d');
const breiteVon = (t) => { mess.font = `${(1400 / 75) * 4}px "Jersey 10"`; return mess.measureText(t).width / 4; };
/** Bricht Text auf eine Breite in Pixeln um (kleine Schrift) */
export function umbruch(text, breite) { const aus = []; let z = ''; for (const w of text.replace(/ %/g, '\u00a0%').split(' ')) { const n = z ? z + ' ' + w : w; if (z && breiteVon(n) > breite) { aus.push(z); z = w; } else z = n; } if (z) aus.push(z); return aus; }
/** Schreibt Zeilen auf gemeinsamer Grundlinie und liefert die nächste freie Höhe */
export function zeilen(p, liste, x, y, breite, ramp, { mitte = false, hoch = 13, rand = T } = {}) {
  for (const z of liste) { const t = textPix(z, 10, ramp, { rand, kante: 0 }); t.auf(p, Math.round(mitte ? x + (breite - t.w) / 2 : x), y + t.oben - 11); y += hoch; } return y;
}
/** Vergrößert ein fertiges Bild auf f Texel je Pixel, damit kleinere Schrift darauf Platz hat */
export function fein(p, f = 3) { const q = new Pix(p.w * f, p.h * f), a = new Uint32Array(p.d.buffer), z = new Uint32Array(q.d.buffer); for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) z[y * q.w + x] = a[((y / f) | 0) * p.w + ((x / f) | 0)]; q.fein = f; return q; }
/** Fließtext auf einem feinen Bild; Maße in groben Pixeln, m: Texel je Schriftpixel. Liefert die nächste freie Höhe */
export function fliess(q, text, x, y, breite, ramp, { mitte = false, m = 2, rand = T, rechts = false } = {}) {
  const f = q.fein; for (const z of umbruch(text, (breite * f) / m)) { const t = textPix(z, 10, ramp, { rand, kante: 0 }), g = fein(t, m); g.auf(q, Math.round(mitte ? x * f + (breite * f - g.w) / 2 : rechts ? (x + breite) * f - g.w : x * f), Math.round(y * f + (t.oben - 11) * m)); y += (13 * m) / f; } return y;
}
const fliesshoehe = (text, breite, m = 2, f = 3) => (umbruch(text, (breite * f) / m).length * 13 * m) / f;
export const knopfbreite = (t) => Math.ceil(breiteVon(t)) + 20;
/** Große Schrift, wenn sie passt, sonst die kleine */
export const passend = (text, breite, ramp) => { const t = textPix(text, 15, ramp); return t.w <= breite ? t : textPix(text, 10, ramp); };

/* ---------- Rahmen und Schilder ---------- */
const ecken = (p) => { for (const [x, y] of [[1, 1], [p.w - 2, 1], [1, p.h - 2], [p.w - 2, p.h - 2]]) p.d[(y * p.w + x) * 4 + 3] = 0; return p; };
export function kartenrahmen(w, h, metall, grund = NACHT) {
  const p = new Pix(w, h); p.rect(1, 1, w - 2, h - 2, metall, (u, v, x, y) => 0.95 - v * 0.5 - ((x * 7 + y * 3) % 13 ? 0 : 0.3)); p.rect(4, 4, w - 8, h - 8, grund, (u, v) => 0.95 - Math.hypot(u - 0.5, v - 0.36) * 1.3); return ecken(p);
}
/** Bemaltes Knopfschild; art: haupt (blutrot) oder neben, aus: gesperrt */
export function knopfbild(text, { art = 'haupt', aus = false, w = 0, preis = false } = {}) {
  const t = textPix(text, 10, aus ? GRAU : HELL), b = Math.max(w, t.w + (preis ? 30 : 18)), p = new Pix(b, 20), r = aus ? ['#120e1a', '#1c1626', '#2a2236', '#3a3048', '#4a4058'] : art === 'haupt' ? BLUT : LILA;
  p.rect(1, 1, b - 2, 18, r, (u, v, x, y) => (y === 0 ? 0.85 : y > 15 ? 0.12 : 0.5 - v * 0.22 + 0.06 * Math.sin(x * 0.2 + Math.sin(y) * 2)));
  for (const x of [3, b - 5]) for (const y of [3, 14]) p.rect(x, y, 2, 2, aus ? EISEN : GOLD, 0.8);
  const x = Math.round((b - t.w - (preis ? 10 : 0)) / 2); t.auf(p, x, Math.round(9.5 - t.h / 2) + (t.oben > 13 ? 1 : 0)); if (preis) muenze(p, x + t.w + 5, 9, 4); return ecken(p).kontur(T);
}
/** Holzbrett mit Überschrift und Absätzen: [Text, Rampe] */
export function brett(w, titel, teile = [], ramp = ROT) {
  const kopf = titel && passend(titel, w - 10, ramp), hoch = teile.reduce((n, [t]) => n + fliesshoehe(t, w - 16) + 2, 0), p = schild(w, Math.ceil((kopf ? kopf.h + 5 : 3) + hoch + 7), []); let y = 4;
  if (kopf) { kopf.auf(p, Math.round((w - kopf.w) / 2), y); y += kopf.h + 2; } if (!teile.length) return p; const q = fein(p); for (const [t, r] of teile) y = fliess(q, t, 8, y, w - 16, r ?? HELL, { mitte: true }) + 2; return q;
}
/** Name, wahlweise Beschreibung und darunter der Knopf; klein: Name in kleinerer Schrift */
export const zuBreit = (name, breite) => umbruch(name, breite).some((z) => breiteVon(z) > breite);
export function warenschild(name, knopf, { breite, ramp = ORANGE, text, aus = false, preis = false, klein = false }) {
  const k = knopfbild(knopf, { aus, preis, w: Math.min(breite, 58) }), m = klein ? 2 : 3, w = Math.max(k.w, breite, ...umbruch(name, (breite * 3) / m).map((z) => (breiteVon(z) * m) / 3 + 3)) + 2 | 0, y0 = fliesshoehe(name, breite, m) + 2, oben = Math.ceil(y0 + (text ? fliesshoehe(text, breite) + 3 : 0)), p = new Pix(w, oben + k.h);
  if (text) p.rect(0, 0, w, oben - 1, NACHT, 0.3); k.auf(p, Math.round((w - k.w) / 2), oben); const q = fein(p); fliess(q, name, 1, 1, w - 2, ramp, { mitte: true, m }); if (text) fliess(q, text, 1, y0, breite, HELL, { mitte: true }); return q;
}
/** Dunkelt ein Bild ab; k: Resthelligkeit */
export function dunkel(p, k = 0.3) { for (let i = 0; i < p.d.length; i += 4) { const g = (p.d[i] + p.d[i + 1] + p.d[i + 2]) / 3; for (let j = 0; j < 3; j++) p.d[i + j] = (g * 0.7 + p.d[i + j] * 0.3) * k + [6, 4, 12][j]; } return p; }
export function ausschnitt(q, x, y, w, h) { const p = new Pix(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!q.hat(x + i, y + j)) continue; const k = ((y + j) * q.w + x + i) * 4; p.px(i, j, [q.d[k], q.d[k + 1], q.d[k + 2]]); } return p; }

/* ---------- Gegnerauswahl ---------- */
/** g: { name, def, leben, beute, texte: [[Name oder Text, Rampe, groß]…] } */
export function gegnerkarte({ name, def, leben, beute, texte }, { herr, jetzt, vorbei }) {
  const p = kartenrahmen(150, 144, jetzt ? GOLD : herr ? BLUT : EISEN, herr ? ROTNACHT : NACHT), t = textPix(name, 10, herr ? ROT : HELL); t.auf(p, Math.round(75 - t.w / 2), 13 - Math.round(t.h / 2));
  p.rect(7, 23, 68, 66, T); p.rect(8, 24, 66, 64, herr ? ROTNACHT : NACHT, (u, v) => 1 - Math.hypot(u - 0.5, v - 0.5)); ausschnitt(brustbild(def), 42, 4, 66, 64).auf(p, 8, 24);
  zeilen(p, ['Leben'], 82, 25, 60, GRAU); passend(leben, 62, ROT).auf(p, 81, 38); zeilen(p, ['Beute'], 82, 59, 60, GRAU); for (let i = 0; i < beute; i++) muenze(p, 85 + (i % 8) * 7, 77 + Math.floor(i / 8) * 8, 3);
  p.linie(8, 92, 141, 92, jetzt ? GOLD[2] : EISEN[2]); const q = fein(p.kontur(T)); let y = 95; for (const [s, r, gross] of texte) y = fliess(q, s, 9, y, 132, r, gross ? { m: 3 } : {});
  if (!vorbei) return q; dunkel(q, 0.42); const r = saat(name.length * 91), z = new Pix(150, 144); for (let i = 0; i < 16; i++) { const s = i % 4, a = r(); z.ell(s < 2 ? a * 150 : s === 2 ? 0 : 150, s < 2 ? (s ? 144 : 0) : a * 144, 3 + r() * 9, 3 + r() * 9, [T, '#1a0c08']); }
  const v = textPix('Vorbei', 30, ROT, { kante: 2 }); v.auf(z, 75 - (v.w >> 1), 42); fein(z).auf(q); return q;
}

/* ---------- Ende eines Runs ---------- */
/** Grabstein bei Niederlage, Goldtafel beim Sieg; paare: [Bezeichnung, Wert] */
export function grabstein(titel, unter, paare, sieg) {
  const w = 190, h = 204, p = new Pix(w, h), r = saat(9), stein = sieg ? GOLD : ['#1c1a26', '#34323f', '#54525f', '#7c7a84', '#a8a6ac'], innen = (x, y) => y > 60 || Math.hypot((x - 95) / 86, (y - 62) / 60) < 1;
  for (let y = 1; y < 190; y++) for (let x = 9; x < 181; x++) if (innen(x, y)) p.ton(x, y, stein, (sieg ? 0.8 : 0.5) - (x / w) * 0.24 - (y / h) * 0.12 + Math.sin(x * 0.4 + y * 0.23) * 0.04 + (innen(x - 4, y - 4) && x > 13 ? 0 : 0.3));
  if (!sieg) { let x = 162, y = 24; for (let i = 0; i < 24; i++) { p.rect(x, y, 2, 2, T); x += r() < 0.55 ? -1 : 2; y += 2; } for (let i = 0; i < 70; i++) p.ell(12 + r() * 166, 184 + r() * 6, 3 + r() * 5, 2 + r() * 4, ['#101a10', '#1c3018', '#34502a']); }
  p.rect(1, 189, w - 2, 14, sieg ? GOLD : ['#0e0a12', '#1c1620', '#2c2430'], (u, v) => 0.7 - v * 0.6); const kopf = sieg ? KNOCHEN : stein; p.ell(95, 22, 11, 10, kopf); p.rect(89, 29, 12, 6, kopf, 0.7); p.ell(91, 22, 3, 3, T); p.ell(99, 22, 3, 3, T);
  let y = 39; for (const z of umbruch(titel, 100)) { const t = textPix(z, 15, ROT, { rand: T }); t.auf(p, 95 - (t.w >> 1), y); y += 17; }
  const q = fein(p.kontur(T)); y = fliess(q, unter, 24, y + 3, 142, HELL, { mitte: true }) + 4; for (const [a, b] of paare) { fliess(q, a, 24, y, 80, sieg ? ['#ffe8a0', '#ffffff'] : ['#c8c4d0', '#e8e4ec']); y = fliess(q, b, 60, y, 106, HELL, { rechts: true }) + 0.6; } return q;
}

/* ---------- Buch, Kerze, Fächer ---------- */
/** Aufgeschlagenes Buch; seiten: zwei Mal { bild, text, nr } */
export function buchbild(seiten) {
  const p = new Pix(290, 206); p.rect(1, 6, 288, 199, BLUT, (u, v) => 0.6 - v * 0.4); for (const x of [2, 274]) for (const y of [7, 190]) p.rect(x, y, 14, 14, GOLD, (u, v) => 0.9 - u * 0.4 - v * 0.3);
  seiten.forEach((s, i) => {
    const x0 = i ? 145 : 9; p.poly(i ? [[145, 6], [160, 2], [281, 2], [281, 197], [160, 197], [145, 202]] : [[9, 2], [130, 2], [145, 6], [145, 202], [130, 197], [9, 197]], KNOCHEN.slice(1), (u, v) => 0.93 - (i ? 1 - u : u) ** 4 * 0.6 - v * 0.12); if (!s) return;
    const b = s.bild; b.auf(p, x0 + 68 - (b.w >> 1), 12); zeilen(p, [String(s.nr)], x0 + 8, 184, 120, ['#8a5a40', '#8a5a40'], { rand: null, mitte: true });
  }); p.linie(145, 6, 145, 202, KNOCHEN[0]); const q = fein(p.kontur(T), 4); seiten.forEach((s, i) => s && fliess(q, s.text, i ? 157 : 21, 84, 112, TINTE, { rand: null, m: 3 })); return q;
}
export function kerze(an) {
  const p = new Pix(30, 52); if (an) { p.ell(15, 11, 6, 10, ['#c02a20', '#ff7a30', '#ffc94f', '#fff6c0']); p.ell(15, 14, 3, 5, ['#ffe890', '#ffffff']); } else for (let i = 0; i < 10; i++) p.px(15 + Math.round(Math.sin(i * 0.8) * 2), 16 - i, '#6a6478');
  p.rect(15, 18, 1, 4, T); p.rect(9, 21, 12, 24, KNOCHEN, (u, v) => (an ? 0.98 : 0.6) - u * 0.45 - v * 0.15); for (const [x, l] of [[8, 9], [12, 14], [20, 11]]) p.rect(x, 22, 2, l, KNOCHEN, an ? 0.9 : 0.5); p.ell(15, 46, 13, 5, GOLD); return p.kontur(T);
}
/** Ein paar Karten als Fächer; ks: [Rang, Farbe] */
export function faecher(ks, schritt = 16) { const p = new Pix(46 + (ks.length - 1) * schritt, 68); ks.forEach(([r, f], i) => (r ? karte(r, f) : rueckseite()).auf(p, i * schritt, Math.abs(i - (ks.length - 1) / 2) | 0)); return p; }
export function muenzhaufen() { const p = new Pix(90, 64), r = saat(4); for (let y = 0; y < 5; y++) for (let x = 0; x < 9 - y * 2; x++) muenze(p, 8 + y * 6 + x * 7 + r() * 2, 56 - y * 6, 5); const k = paeckchen('kiste'); k.auf(p, 48, 6); return p; }
/** Kopf eines Porträts neben einer Zeile, für Meldungen */
export function meldungsbild(text, kopf) { const t = textPix(text, 10, HELL), p = schild(t.w + (kopf ? 58 : 24), 40, []); if (kopf) { p.rect(6, 4, 34, 32, T); ausschnitt(kopf, Math.round(kopf.w / 2 - 16), 8, 32, 30).auf(p, 7, 5); } t.auf(p, kopf ? 48 : 12, 15); return p; }
/** Hängt ein Schloss an ein gesperrtes Bild */
export function schloss(p) { const x = p.w >> 1, y = p.h >> 1; for (let a = 0; a <= 3.15; a += 0.05) for (const r of [7, 8]) p.px(x + Math.cos(a) * r, y - 2 - Math.sin(a) * r, EISEN[4]); p.rect(x - 10, y - 2, 20, 16, GOLD, (u, v) => 0.85 - u * 0.4 - v * 0.3); p.ell(x, y + 4, 3, 3, T); p.rect(x - 1, y + 5, 2, 6, T); return p; }
/** Kleiner Rahmen zum Aufziehen auf HTML-Kästen */
export const rahmenbild = () => { const p = new Pix(16, 16); p.rect(1, 1, 14, 14, EISEN, (u, v) => 0.95 - v * 0.5); p.rect(4, 4, 8, 8, ['#150e1e']); return ecken(p).kontur(T); };
/** Leeres Brett mit Überschrift am oberen Rand */
export function leerbrett(w, h, titel) { const p = schild(w, h, []), t = textPix(titel, 10, GELB); t.auf(p, Math.round((w - t.w) / 2), 3); return p; }

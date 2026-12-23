import { Pix, textPix } from '../bild/pixel.js';
import { FARBEN, BLUT, EISEN, GOLD, HOLZ, KNOCHEN, T, schlitz } from '../bild/bilder.js';
import { FIGUREN } from '../inhalt/gegner.ts';
import { Ding, W, b, brand, einschlag, entferne, funken, fx, setzeGegner } from './buehne.js';
import { klang, rauschen } from './ton.js';
import { $, h } from './dom.js';
import { ruhig } from './einstellungen.js';

const NACHT = ['#0d0814', '#1a1026', '#2c1a3c', '#452a58'], GLUTROT = ['#5a0a14', '#c02a20', '#ff7a30', '#ffe0a0'];
const gross = (b) => b.flatMap((z) => { const q = [...z].map((c) => c + c).join(''); return [q, q]; });
/** Motive der Menükarten, Zeichenfläche 72×70 */
const MOTIV = {
  weiter: (p) => { p.rect(20, 10, 32, 56, HOLZ, (u, v, x) => (x % 6 ? 0.8 : 0.3)); p.rect(25, 15, 22, 51, T); p.poly([[33, 15], [47, 15], [47, 66], [36, 66]], ['#ff9a45', '#ffd880', '#fff6d0'], (u, v) => 0.35 + u * 0.6); p.poly([[25, 15], [35, 19], [35, 62], [25, 66]], HOLZ, 0.55); p.ell(32, 41, 2, 2, GOLD); p.ell(42, 34, 3, 5, [T]); p.rect(39, 39, 7, 27, T); schlitz(p, 41, 34, -1, '#ff4a3a', 2); schlitz(p, 43, 34, 1, '#ff4a3a', 2); },
  neu: (p) => { for (const [i, f] of ['spinne', 'auge', 'dolch', 'schaedel'].entries()) { const x = 5 + i * 13, y = 22 - Math.abs(i - 1.5) * -3; p.rect(x, y, 23, 34, ['#94806f', '#cbbb98', '#e9ddb9'], 0.9); p.linie(x, y, x, y + 33, T); p.linie(x, y, x + 22, y, T); p.muster(FARBEN[f].b, x + 3, y + 5, FARBEN[f].r); } p.muster(gross(FARBEN.schaedel.b), 25, 34, KNOCHEN); p.ell(32, 46, 2, 2, ['#ff4a3a']); p.ell(41, 46, 2, 2, ['#ff4a3a']); },
  sammlung: (p) => { p.rect(9, 20, 54, 42, BLUT, (u) => 0.75 - u * 0.4); p.poly([[12, 24], [35, 28], [35, 60], [12, 56]], KNOCHEN, (u) => 1 - u * 0.4); p.poly([[60, 24], [37, 28], [37, 60], [60, 56]], KNOCHEN, (u) => 0.6 + u * 0.4); for (const [x, y] of [[23, 40], [48, 40]]) { p.ell(x, y, 8, 10, ['#5a3478', '#331c4a']); p.ell(x, y + 1, 5, 6, KNOCHEN); p.ell(x - 2, y, 1.5, 2, [T]); p.ell(x + 2, y, 1.5, 2, [T]); } for (const [x, y] of [[20, 10], [36, 5], [52, 11]]) { p.ell(x, y, 4, 4, ['#26a398', '#8ae8c0', '#ffffff']); p.px(x, y, T); } },
  regeln: (p) => { p.ell(36, 34, 25, 25, NACHT); for (let a = 0; a < 6.28; a += 0.02) p.px(36 + Math.cos(a) * 26, 34 + Math.sin(a) * 26, GOLD[3]); for (const [x, l] of [[26, 24], [31, 30], [36, 32], [41, 28]]) { p.rect(x, 52 - l, 4, l - 10, KNOCHEN, 0.85); p.linie(x, 46 - l / 2, x + 3, 46 - l / 2, KNOCHEN[1]); } p.poly([[45, 44], [54, 32], [57, 35], [47, 52]], KNOCHEN, 0.7); p.ell(36, 48, 11, 10, KNOCHEN); p.ell(36, 48, 6, 4, ['#ffffff']); p.ell(36, 48, 3, 3, BLUT); p.px(36, 48, T); },
  einstellungen: (p) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; p.ell(36 + Math.cos(a) * 21, 35 + Math.sin(a) * 21, 6, 6, EISEN); } p.ell(36, 35, 21, 21, EISEN); p.ell(36, 35, 14, 14, [T, '#241a30']); p.muster(gross(FARBEN.schaedel.b), 25, 25, GOLD); },
};
function menuekarte(id, name, zusatz) {
  const p = new Pix(88, 104), haupt = id === 'neu' || id === 'weiter';
  p.rect(1, 1, 86, 102, haupt ? GOLD : EISEN, (u, v, x, y) => 0.95 - v * 0.5 - ((x * 7 + y * 3) % 13 ? 0 : 0.3)); p.rect(4, 4, 80, 96, NACHT, (u, v) => 0.95 - Math.hypot(u - 0.5, v - 0.36) * 1.3);
  const m = new Pix(72, 70); MOTIV[id](m); m.kontur(T).auf(p, 8, 5); p.rect(4, 76, 80, 24, haupt ? BLUT : NACHT, (u, v) => 0.5 - v * 0.4); p.linie(4, 76, 83, 76, haupt ? GOLD[3] : EISEN[3]);
  const t = textPix(zusatz ? 'Weiter' : name, 10, ['#e8d0a0', '#fffbe8'], { rand: T }); t.auf(p, Math.round(44 - t.w / 2), zusatz ? 76 : 82); if (zusatz) { const z = textPix(zusatz, 10, ['#d08a50', '#ffd0a0'], { rand: T }); z.auf(p, Math.round(44 - z.w / 2), 88); }
  for (const [x, y] of [[1, 1], [86, 1], [1, 102], [86, 102]]) p.d[(y * p.w + x) * 4 + 3] = 0; return p.kontur(T);
}

let da = null, feuer = null;
const nav = () => $('titelmenue'), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
/** Titelszene: Schriftzug fällt in Flammen, Gegner wechseln am Tisch, das Menü liegt als Karten da */
export function titelAn(punkte) {
  titelAus(true); const ich = (da = { dinge: [], karten: [] }); b.dunkelZiel = 0.5; b.hitzeZiel = 2.1;
  feuer ??= [brand(800, 176, 1120, 260, { ab: 1.2, stark: 0.75, spitz: 0.06, z: -60 })]; for (const f of feuer) f.an = true;
  // Schriftzug: jeder Buchstabe ein eigenes Ding
  const bilder = [...'TOTENTRUMPF'].map((c) => textPix(c, 30, GLUTROT, { kante: 4, rand: '#14060e' })), s = 1.22, breite = bilder.reduce((n, p) => n + p.w * 3 * s - 9, 0); let x = W / 2 - breite / 2;
  bilder.forEach((p, i) => {
    const d = new Ding(p, { dicke: 7 }), bw = p.w * 3 * s - 9; d.nach(x + bw / 2, ruhig ? 98 : -260 - i * 30, { s, z: 10, rz: ruhig ? 0 : (Math.random() - 0.5) * 1.2 }).sofort(); const zx = x + bw / 2; x += bw; ich.dinge.push(d);
    if (!ruhig) setTimeout(() => { if (da !== ich) return; d.nach(zx, 98 + (i % 2 ? 5 : -3), { s, z: 10, rz: (i % 2 ? 1 : -1) * 0.025 }); d.v.y = -2600; setTimeout(() => { if (da !== ich) return; d.stoss(3, 6); funken(d.z.x, d.z.y - 60, 16, 320, GLUTROT); klang(70 + i * 4, 0.2, 0.16, 'sine', 0, 40); if (i === 10) { einschlag(0.55); rauschen(0.5, 0.25, 400); b.hitzeZiel = 3.1; setTimeout(() => da === ich && (b.hitzeZiel = 2.1), 900); } }, 150); }, 260 + i * 75);
  });
  // Menükarten mit echten Knöpfen darüber
  const n = punkte.length; nav().replaceChildren(...punkte.map(({ id, name, zusatz, tun }, i) => {
    const m = i - (n - 1) / 2, px = 800 + m * 284, py = 712 + m * m * 3.5, d = new Ding(menuekarte(id, name, zusatz), { dicke: 6 }); d.folie(id === 'weiter' ? 'silber' : id === 'neu' ? 'gold' : null); d.nach(800, 1100, { ry: 3, rz: 0 }).sofort(); const lage = (an) => d.nach(px, py - (an ? 46 : 0), { rz: an ? 0 : -m * 0.035, ry: 0, rx: an ? -0.1 : 0, z: an ? 70 : i * 4, s: an ? 1.1 : 1 });
    setTimeout(() => da === ich && (lage(false), klang(260 + i * 40, 0.06, 0.07, 'square')), ruhig ? 0 : 1050 + i * 90); ich.dinge.push(d); ich.karten.push(d);
    const an = () => { if (da !== ich || ich.weg) return; lage(true); d.v.ry += 3; b.hitzeZiel = 2.7; klang(520 + i * 30, 0.04, 0.05, 'square'); }, ab = () => { if (da !== ich || ich.weg) return; lage(false); b.hitzeZiel = 2.1; };
    return h('button', { style: `left:${(px - 132) / 16}%;top:${(py - 156) / 9}%`, onpointerenter: an, onpointerleave: ab, onfocus: an, onblur: ab, onclick: () => tun(d) }, name, zusatz && h('small', {}, ' ' + zusatz));
  })); nav().hidden = false;
  gegnerreigen(ich);
}
async function gegnerreigen(ich) {
  const wer = Object.values(FIGUREN).filter((f) => f.art !== 'haendler').sort(() => Math.random() - 0.5); await schlaf(500);
  for (let i = 0; da === ich; i++) {
    const g = setzeGegner(wer[i % wer.length]); g.koerper.position.y -= 0.55; // Platz für den Schriftzug
    await schlaf(3600); if (da !== ich) return; g.lachen(); await schlaf(3000); if (da !== ich) return; g.angriff(() => { b.hitzeZiel = 3.2; setTimeout(() => da === ich && (b.hitzeZiel = 2.1), 500); }, 0.35);
    await schlaf(4200); if (da !== ich) return; g.gehen(); await schlaf(900);
  }
}
/** Blendet den Titel aus; sofort: ohne Abgang */
export function titelAus(sofort = false) {
  nav().hidden = true; nav().replaceChildren(); b.dunkelZiel = 0; const alt = da; da = null; if (!alt) return; for (const f of feuer ?? []) f.an = false;
  if (sofort || ruhig) return alt.dinge.forEach(entferne);
  alt.dinge.forEach((d, i) => { const karte = alt.karten.includes(d); if (karte) d.nach(d.p.x + W / 2, 1150, { rz: 0.6 * (i % 2 ? 1 : -1) }); else { funken(d.p.x, d.p.y, 10, 260, GLUTROT, 1); d.nach(d.p.x + W / 2, -260, { rz: (Math.random() - 0.5) * 2 }); } setTimeout(() => entferne(d), 550); });
}
/** Eine Menükarte geht in Flammen auf, danach geht es weiter */
export function verbrenne(d, weiter) { if (!da || da.weg) return; if (ruhig) return weiter(); da.weg = true; b.hitzeZiel = 4.6; d.nach(d.p.x + W / 2, 640, { s: 1.35, z: 160, rz: 0 }); d.v.ry = 16; klang(98, 0.5, 0.2, 'sawtooth', 0, 45); rauschen(0.5, 0.3, 900); funken(d.p.x, d.p.y, 90, 560, GLUTROT, 1); fx.wolke(240, 190, 9, 60, GLUTROT, { v: 3, auf: 3, l: 1, g: -1 }); setTimeout(weiter, 380); }

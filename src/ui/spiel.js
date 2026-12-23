import { Color } from 'three';
import * as S from '../core/lauf.ts';
import { schlaefer } from '../core/wertung.ts';
import { HAENDE, erkenne, grundwert } from '../core/haende.ts';
import { GAESTE, summe as kartensumme } from '../inhalt/gaeste.ts';
import { FIGUREN, FLUECHE } from '../inhalt/gegner.ts';
import { PFAENDER } from '../inhalt/waren.ts';
import { DECKS, GRADE } from '../inhalt/decks.ts';
import { abgleichen, gesperrt, istFrei, neuesProfil } from '../core/profil.ts';
import { deckbild } from '../bild/gegner.js';
import * as B from '../bild/bilder.js';
import { gastbild, istLegende } from './glanz.js';
import { RAMPE } from './effekte.js';
import { titelAn, titelAus, verbrenne } from './titel.js';
import { textPix } from '../bild/pixel.js';
import { STIMMUNG, Ding, W, H, ausschwaermen, b, brand, einschlag, entferne, fx, funken, hintergrund, neuesBild, sanft, setzeGegner, starten, treffer, vorschaubild } from './buehne.js';
import { EINST, sichern } from './einstellungen.js';
import { audio, klang, rauschen, tonstufe } from './ton.js';
import { $, h, zahl, muenzen } from './dom.js';
import * as T from './tafeln.js';

const HEISS = ['#ff5a20', '#ffd050', '#ffffff'], SEELEN = ['#4f8a7a', '#a8e8c8', '#f4fff0'], FLUCH = ['#a01828', '#f0503a', '#ffc070'], HELL = ['#a89880', '#e0d4b4', '#fffbe8'], SUMME = ['#d83a2a', '#ffb050', '#fffbe0'], GOLD = ['#a37636', '#d6ae58', '#f6e8a8'];
const SPEICHER = 'totentrumpf.lauf', HAENDLER = { name: 'Der Hausierer', art: 'haendler' };
let l = null, karten = new Map(), gaeste = [], wahl = [], laeuft = false, dSeelen, dFluch, dMal, dLeben, dName, lebenJetzt = 0, unter = null, sprechzeit = 0, feuer = [];
const SEELENFEUER = ['#06302c', '#0f6d62', '#2ac0a0', '#8af0d0', '#dcfff0', '#ffffff'].map((c) => new Color(c));

const speichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(l)); } catch { /* ohne Speicher läuft das Spiel weiter */ } };
function geladen() { try { const x = JSON.parse(localStorage.getItem(SPEICHER)); return x?.v && x.phase !== 'verloren' ? S.nachziehen(x) : null; } catch { return null; } }
const PROFIL = 'totentrumpf.profil';
let profil = neuesProfil(), neues = []; try { Object.assign(profil, JSON.parse(localStorage.getItem(PROFIL) ?? '{}')); } catch { /* neues Profil */ }
const profilSichern = () => { try { localStorage.setItem(PROFIL, JSON.stringify(profil)); } catch { /* gilt nur bis zum Neuladen */ } };
/** Prüft Freischaltungen und meldet neue */
function fortschritt() {
  const { ids, grad } = abgleichen(profil, l), texte = ids.map(T.freiName); if (grad) texte.push(`Neue Stufe: ${GRADE[profil.grad - 1].name}`);
  profilSichern(); neues.push(...texte); texte.forEach(melden);
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms / EINST.tempo));
const figur = () => FIGUREN[l.gegner[l.tor].figur];

/* ---------- Tischaufbau ---------- */
const schild = (t, n, r) => B.schild(74, 42, [[t, 10, HELL, 3], [n, 15, r, 19]]);
const seelen = (n) => schild('Seelen', n === null ? '?' : zahl(n), SEELEN), fluch = (n) => schild('Fluch', n === null ? '?' : zahl(Math.round(n * 10) / 10), FLUCH);
const lebenBild = (geist) => B.lebensschild(figur().name, lebenJetzt, geist ?? lebenJetzt, l.kampf.max, zahl);
const name = (t) => neuesBild(dName, textPix(t || ' ', t && t.length > 14 ? 10 : 15, HELL, { kante: 2 }));
function tischDecken() {
  dSeelen = new Ding(seelen(0), { dicke: 5 }).nach(150, 316, { ry: 0.14 }).sofort(); dFluch = new Ding(fluch(0), { dicke: 5 }).nach(424, 316, { ry: -0.06 }).sofort();
  dMal = new Ding(textPix('×', 15, HELL, { kante: 2 }), { dicke: 0, schatten: false }).nach(287, 322, { z: 30 }).sofort(); dName = new Ding(textPix('.', 15, HELL), { dicke: 0, schatten: false }).nach(287, 215).sofort();
  feuer = [brand(424, 392, 330, 450, { ab: 1, stark: 0.3, spitz: 0.6 }), brand(150, 384, 300, 330, { ab: 1.5, stark: 0.25, spitz: 0.65, pal: SEELENFEUER })];
  dLeben = new Ding(B.lebensschild(' ', 1, 1, 1, zahl), { dicke: 5 }).nach(808, 58).sofort(); dLeben.starr = true;
}
const sichtbar = (an) => { for (const f of feuer) f.an = an; for (const d of [dSeelen, dFluch, dMal, dName, dLeben]) d.g.visible = an; for (const id of ['spielen', 'abwerfen', 'stand']) $(id).hidden = !an; if (!an) { $('fluch').hidden = true; $('rede').hidden = true; } };
function gaesteSetzen(neu = false) {
  gaeste.forEach(entferne); gaeste = []; if (!neu) return; const n = S.plaetze(l), schritt = Math.min(110, 460 / (n - 1)), gr = n > 5 ? Math.min(0.72, schritt / 128) : 0.86;
  for (let i = 0; i < n; i++) { const g = l.gaeste[i], d = new Ding(gastbild(g?.id), { dicke: g ? 5 : 0, schatten: !!g }); d.b = gr; d.folie(g?.glanz, g && istLegende(g.id)); d.nach(72 + i * schritt, 90, { s: gr }).sofort(); d.platz = i; gaeste.push(d); }
  schlafZeigen();
}
function schlafZeigen() { const s = schlaefer(l); gaeste.forEach((d, i) => { if (l.gaeste[i]) d.mat.color.set(i === s ? '#4a4668' : '#ffffff'); }); }
const kartenbild = (k) => { if (l.kampf.verdeckt.includes(k.id)) return deckbild(DECKS[l.deckart]); const p = B.karte(k.rang, k.farbe, k.zauber); return l.kampf.gebunden.includes(k.id) ? B.netz(p) : p; };
/** Gleicht die Karten auf dem Tisch mit der Hand im Spielstand ab. */
function handZeigen() {
  const da = new Set(l.kampf.hand.map((k) => k.id)); for (const [id, d] of karten) if (!da.has(id)) { entferne(d); karten.delete(id); }
  let neu = 0; for (const k of l.kampf.hand) { let d = karten.get(k.id); if (d) d.bild(kartenbild(k)); else { d = new Ding(kartenbild(k)); d.karte = k.id; d.folie(l.kampf.verdeckt.includes(k.id) ? null : k.glanz); d.nach(1395, 590, { ry: 2.8, s: 0.8 }).sofort(); karten.set(k.id, d); klang(300 + neu * 50, 0.04, 0.05, 'square', neu++ * 0.05); } }
  ordnen();
}
function ordnen() {
  const n = l.kampf.hand.length, schritt = Math.min(122, 980 / n);
  l.kampf.hand.forEach((k, i) => { const m = i - (n - 1) / 2; karten.get(k.id).nach(720 + m * schritt, 772 + m * m * 2.2 - (wahl.includes(k.id) ? 38 : 0), { rz: -m * 0.026, z: i * 13, rx: 0, ry: 0, s: 1 }); });
  if (!wahl.length) { dSeelen.bild(seelen(0)); dFluch.bild(fluch(0)); name('Wähle 1 bis 5 Karten'); }
  else { const blind = wahl.some((id) => l.kampf.verdeckt.includes(id)), { art } = erkenne(S.waehle(l, wahl)), g = grundwert(art, l.stufen[art]); dSeelen.bild(seelen(blind ? null : g.seelen)); dFluch.bild(fluch(blind ? null : g.fluch)); name(S.handname(l, wahl) + (!blind && l.gaeste.some((g) => g.id === 'zahlenmystiker') ? `, Summe ${kartensumme(S.waehle(l, wahl))}` : '')); }
  knoepfe();
}
function knoepfe() {
  const k = l.kampf, kosten = S.abwurfkosten(l); $('spielen').disabled = laeuft || !wahl.length; $('abwerfen').disabled = laeuft || !wahl.length || !k.abwuerfe || l.muenzen < kosten;
  $('hz').textContent = 'noch ' + k.haende; $('az').textContent = `noch ${k.abwuerfe}` + (kosten ? `, kostet ${kosten}` : ''); $('stand').textContent = `Nacht ${l.nacht}\n${muenzen(l.muenzen)}`;
}
function fluchZeigen() {
  const k = l.kampf, f = $('fluch'); f.hidden = !k.flueche.length; if (f.hidden) return; const g = l.gegner[l.tor];
  f.replaceChildren(...k.flueche.flatMap((x) => [h('b', {}, FLUECHE[x].name), h('span', {}, FLUECHE[x].text.replace('{x}', S.fluchZiel(l, { ...g, fluch: x })))]), ...(k.zuege < k.fluchAb ? [h('i', {}, 'Die schwarze Kerze hält den Fluch noch ab.')] : []));
}
function plus(d, text, ramp, dy) {
  const p = new Ding(textPix(text, 15, ramp, { kante: 2 }), { dicke: 0, schatten: false }); p.starr = true;
  p.nach(d.p.x + W / 2, H / 2 - d.p.y + dy, { z: 150, s: 1.15 }).sofort(); p.p.s = 0.2; p.v.rz = (Math.random() - 0.5) * 5; setTimeout(() => { p.z.y += 34; p.z.s = 0; }, 560); setTimeout(() => entferne(p), 900);
}
function sagen(text, ms = 2600) { $('rede').textContent = text; $('rede').hidden = false; clearTimeout(sprechzeit); sprechzeit = setTimeout(() => ($('rede').hidden = true), ms); const t = 110 + (text.length % 5) * 70; [...text].slice(0, 14).forEach((c, i) => klang(t * (0.8 + (c.charCodeAt(0) % 7) * 0.06), 0.045, 0.05, 'sawtooth', i * 0.055)); }

/* ---------- Phasen ---------- */
function zeigen() {
  fortschritt(); speichern(); wahl = []; $('gastmenue').hidden = true; $('tipp').hidden = true; $('buch').hidden = $('oeffnen').hidden = false;
  if (l.phase === 'kampf') { b.hitzeZiel = 0.6; return kampfBeginn(); }
  sichtbar(false); for (const d of karten.values()) entferne(d); karten.clear(); gaesteSetzen(); b.hitzeZiel = 0.6; laeuft = false;
  if (l.phase === 'auswahl') { setzeGegner(null); T.auswahl(l, { kaempfen: () => { S.kaempfen(l); zeigen(); }, ueberspringen: () => { const p = S.ueberspringen(l); klang(294, 0.3, 0.14); klang(440, 0.4, 0.12, 'triangle', 0.1); zeigen(); melden(`${PFAENDER[p].name} erhalten`); } }); }
  else if (l.phase === 'beute') { setzeGegner(null); T.beute(l, () => { S.einstreichen(l); zeigen(); }); }
  else if (l.phase === 'laden') { if (b.gegner?.def !== HAENDLER) setzeGegner(HAENDLER); T.laden(l, (f) => { f(l); speichern(); zeigen(); }, () => { S.ladenVerlassen(l); zeigen(); }); }
  else { if (l.phase === 'gewonnen') setzeGegner(null); T.ende(l, neues, { neu, endlos: () => { S.weiterEndlos(l); zeigen(); }, titelseite }); }
}
const meldungen = [];
function melden(t) { meldungen.push(t); if (meldungen.length === 1) naechsteMeldung(); }
function naechsteMeldung() { const m = $('meldung'); m.hidden = !meldungen.length; if (m.hidden) return; m.textContent = meldungen[0]; klang(523, 0.12, 0.1, 'triangle'); klang(784, 0.25, 0.1, 'triangle', 0.1); setTimeout(() => { meldungen.shift(); naechsteMeldung(); }, 2200); }
async function kampfBeginn() {
  T.zu(); laeuft = true; const mein = l; lebenJetzt = l.kampf.leben; sichtbar(true); neuesBild(dLeben, lebenBild()); dLeben.stoss(4); gaesteSetzen(true); fluchZeigen(); knoepfe(); name('');
  const g = setzeGegner(figur()); const anteil = l.kampf.leben / l.kampf.max; g.stufe = anteil > 0.66 ? 0 : anteil > 0.33 ? 1 : 2; if (g.stufe) g.bauen();
  rauschen(1.2, 0.12, 300); klang(55, 1.4, 0.2, 'sine', 0, 41); await warte(650); if (l !== mein) return; sagen(figur().start); handZeigen(); laeuft = false; knoepfe();
}
async function lebenZiehen(ziel) { const von = lebenJetzt, s = performance.now(); lebenJetzt = ziel; if (ziel < von) { dLeben.bild(lebenBild(von)); await warte(380); } for (let p = 0; p < 1; ) { p = Math.min(1, (performance.now() - s) / 850); dLeben.bild(lebenBild(ziel < von ? ziel + (von - ziel) * (1 - p) : ziel)); await warte(32); } }

async function ausspielen() {
  if (laeuft || !wahl.length) return; audio(); laeuft = true; $('tipp').hidden = $('gastmenue').hidden = true;
  const mein = l, ids = wahl, k = l.kampf, vorher = k.leben, gespielt = ids.map((id) => karten.get(id)), echte = S.waehle(l, ids), start = grundwert(erkenne(echte).art, l.stufen[erkenne(echte).art]), blind = ids.filter((id) => k.verdeckt.includes(id));
  const zug = S.ausspielen(l, ids), w = zug.wertung; speichern(); wahl = []; knoepfe(); const wertend = new Set(w.wertend.map((x) => x.id));
  gespielt.forEach((d, i) => setTimeout(() => { if (blind.includes(ids[i])) { d.bild(B.karte(echte[i].rang, echte[i].farbe, echte[i].zauber)); d.folie(echte[i].glanz); d.p.ry = 3; } d.nach(800 + (i - (ids.length - 1) / 2) * 152, wertend.has(ids[i]) ? 572 : 596, { rz: 0, z: 50, rx: -0.1, ry: 0, s: 1 }); klang(150 + i * 20, 0.07, 0.12, 'square'); }, (i * 70) / EINST.tempo));
  for (const [id, d] of karten) if (!ids.includes(id)) d.z.y -= 20;
  b.hitzeZiel = 1; await warte(420); name(S_name(w.art)); dSeelen.bild(seelen(start.seelen)); dFluch.bild(fluch(start.fluch)); await warte(220);
  let pause = 400, n = 0; const wirkungslos = w.gesperrt || w.heilt;
  for (const e of w.ereignisse) {
    const d = e.karte ? karten.get(e.karte) : gaeste[e.gast], q = (e.standSeelen * e.standFluch) / vorher, vonGast = e.gast !== undefined; if (!wirkungslos) { b.hitzeZiel = Math.min(3.7, 1 + 2 * Math.sqrt(q)); b.gegner.angst = Math.min(1, q); }
    if (e.seelen) { dSeelen.bild(seelen(e.standSeelen)); dSeelen.stoss(5, 7); } if (e.fluch || e.mal) { dFluch.bild(fluch(e.standFluch)); dFluch.stoss(e.mal ? 9 : 5, e.mal ? 14 : 7); }
    d.stoss(e.mal ? 9 : 5.5, 12); if (e.nochmal) plus(d, 'Nochmal', HELL, 92); else [e.seelen && ['+' + e.seelen, SEELEN], e.fluch && ['+' + e.fluch, FLUCH], e.mal && ['×' + String(Math.round(e.mal * 100) / 100).replace('.', ','), HEISS], e.muenzen && [(e.muenzen > 0 ? '+' : '') + e.muenzen, GOLD]].filter(Boolean).forEach(([t, r], i) => plus(d, t, r, (vonGast ? 92 : -122) + i * 42));
    klang(tonstufe(n), 0.26, 0.14); klang(tonstufe(n) * 2.01, 0.12, 0.05, 'square'); n++; funken(d.p.x, d.p.y, e.mal ? 60 : 12, e.mal ? 620 : 330, e.muenzen ? GOLD : e.seelen ? SEELEN : FLUCH);
    if (e.mal) { if (!sanft()) { b.wackel = 14; b.zoom = 1.2; b.riss = 0.7; b.halt = performance.now() + 55; } fx.wolke(127, 104, 8, 26, RAMPE.hoelle, { v: 1.6, auf: 1.6, l: 0.7, g: 0.6 }); klang(58, 0.45, 0.3, 'sine'); }
    await warte(pause); pause = Math.max(100, pause * 0.87);
  }
  await warte(180); if (l !== mein) return;
  if (w.gesperrt) { name(w.gesperrt); klang(98, 0.6, 0.25, 'sawtooth', 0, 60); gespielt.forEach((d) => d.mat.color.set('#5a4a6a')); b.gegner.lachen(); sagen(figur().schwach); await warte(1100); }
  else await summeFliegt(w.punkte, vorher, zug, mein, gespielt.flatMap((d, i) => (wertend.has(ids[i]) ? [{ d, farbe: echte[i].farbe }] : [])));
  if (l !== mein) return; b.gegner.angst = 0;
  gespielt.forEach((d, i) => { d.nach(1750, 480 + i * 30, { rz: -1, ry: 2 }); setTimeout(() => entferne(d), 500); }); ids.forEach((id) => karten.delete(id));
  if (zug.ende === 'sieg') return gewonnen(mein);
  if (zug.heilung && !w.heilt) { plus({ p: { x: 200, y: 250 } }, '+' + zahl(zug.heilung), ['#1f6b32', '#4fb53c', '#f0ffc0'], -60); klang(262, 0.4, 0.12, 'triangle', 0, 392); await lebenZiehen(k.leben); }
  if (zug.ende === 'niederlage') { b.gegner.lachen(); sagen(figur().sieg, 2600); b.gegner.verschlingen(); b.dunkelZiel = 1; rauschen(1.4, 0.35, 420); for (let i = 0; i < 6; i++) klang(180 * (1 - i * 0.07), 0.16, 0.14, 'sawtooth', i * 0.17); name('Verloren'); await warte(1900); b.dunkelZiel = 0; if (l === mein) zeigen(); return; }
  if (zug.gerettet) { name('Die Totenwache opfert sich'); gaesteSetzen(true); klang(196, 0.9, 0.2, 'triangle', 0, 392); fx.form('ring', 90, 40, 9, 200, 200, 0.7, RAMPE.blass); await warte(1100); }
  if (zug.geschmolzen) { const d = karten.get(zug.geschmolzen.id); if (d) { await schlagen(0.35); d.nach(d.p.x + W / 2, 1000, { s: 0.5 }); funken(d.p.x, d.p.y, 25, 260, b.gegner.funken); klang(400, 0.5, 0.1, 'sine', 0, 90); await warte(380); } }
  if (zug.neuerFluch) { fluchZeigen(); $('fluch').animate([{ scale: 1.4 }, { scale: 1 }], 400); await schlagen(0.9); sagen('Jetzt zeige ich dir mein anderes Gesicht.'); klang(70, 1.2, 0.3, 'sawtooth', 0, 45); await warte(900); }
  else if (!w.gesperrt && !w.heilt) { if (zug.schaden < k.max * 0.1) { b.gegner.lachen(); sagen(figur().schwach); } else if (b.gegner.stufe === 2 && Math.random() < 0.6) { sagen(figur().treffer); await schlagen(0.6); } else sagen(figur().treffer); }
  if (l !== mein) return; b.hitzeZiel = 0.6; laeuft = false; fluchZeigen(); schlafZeigen(); handZeigen();
}
/** Der Gegner schlägt auf den Tisch, die Handkarten hüpfen */
const schlagen = async (wucht) => { b.gegner.angriff(() => { klang(65, 0.4, 0.3, 'sine', 0, 32); if (!sanft()) for (const d of karten.values()) { d.v.y += 260 + wucht * 520; d.v.rz += (Math.random() - 0.5) * 6 * wucht; } }, wucht); await warte(620); };
const S_name = (art) => HAENDE[art].name;
async function summeFliegt(summe, vorher, zug, mein, werfer) {
  const q = summe / vorher, dauer = Math.min(1300, 400 + q * 420) / EINST.tempo, start = performance.now(), ramp = zug.wertung.heilt ? ['#1f6b32', '#4fb53c', '#f0ffc0'] : SUMME; if (!zug.wertung.heilt) b.hitzeZiel = q >= 1 ? 5 : 1 + q * 2.7; let tick = 0;
  const d = new Ding(textPix('0', 30, ramp, { kante: 3 }), { dicke: 0, schatten: false }).nach(800, 392, { z: 120 }).sofort(); d.p.s = 0.3;
  for (;;) { const p = Math.min(1, (performance.now() - start) / dauer); if (performance.now() - tick > 48 || p === 1) { tick = performance.now(); neuesBild(d, textPix(zahl(summe * p ** 2.2), 30, ramp, { kante: 3 })); klang(220 + 660 * p, 0.045, 0.05, 'square'); d.z.s = 0.9 + p * 0.45; } if (p === 1) break; await new Promise((r) => setTimeout(r, 16)); }
  d.stoss(8, 8); klang(82, 0.5, 0.25, 'sine'); await warte(300); if (l !== mein) return entferne(d);
  const m = Math.min(1, summe / l.kampf.max), rest = zug.ende === 'sieg' ? 0 : Math.max(0, vorher - summe);
  if (!zug.wertung.heilt) { // Jede wertende Karte schleudert ihr Zeichen, dann folgt der Finisher der häufigsten Farbe
    d.nach(800, 480, { s: 1.45 }); werfer.forEach(({ d: k, farbe }, i) => { setTimeout(() => { k.stoss(5, 8); k.v.y += 500; klang(330 + i * 70, 0.12, 0.1, 'sawtooth', 0, 90); }, (i * 85) / EINST.tempo); fx.geschoss(farbe, (k.p.x + W / 2) / (W / 480), i, (s) => { b.gegner?.zucken(s, m); if (!sanft()) { b.wackel = Math.max(b.wackel, 5 + m * 8); b.riss = Math.max(b.riss, 0.3); } klang(150 + i * 25, 0.1, 0.16, 'square', 0, 60); }); });
    await warte(300 + werfer.length * 85); if (l !== mein) return entferne(d);
    if (q >= 0.35 || zug.ende === 'sieg') { const f = werfer.map((x) => x.farbe), farbe = f.reduce((a, c) => (f.filter((x) => x === c).length >= f.filter((x) => x === a).length ? c : a), f[0] ?? 'dolch'); b.dunkelZiel = 0.8; klang(70, 0.6, 0.2, 'sawtooth', 0, 160); rauschen(0.5, 0.2, 1400); const bis = fx.finisher(farbe, Math.min(1, q), () => {}); await warte(bis * 1000 - 110); }
    else { fx.form('stern', 240, 88, 10.6, 150, 150, 0.3, RAMPE.hoelle, { nach: 0.12 }); await warte(60); }
  }
  d.nach(800, 235, { s: 0.35, z: -40 }); await warte(110); entferne(d); b.dunkelZiel = 0; if (l !== mein) return;
  if (zug.wertung.heilt) { b.gegner.lachen(); sagen(figur().schwach); klang(262, 0.5, 0.14, 'triangle', 0, 523); await lebenZiehen(l.kampf.leben); return; }
  b.gegner.treffer(m, rest / l.kampf.max); einschlag(m); if (q >= 1.5) fx.hoellenfeuer(b.gegner.ramp);
  funken(0, 190, 30 + m * 130, 420 + m * 480, b.gegner.funken); klang(120, 0.5, 0.35, 'sine', 0, 38); rauschen(0.25, 0.4, 900); klang(260, 0.35, 0.12, 'sawtooth', 0.03, 110); dLeben.stoss(7, 6); plus({ p: { x: 200, y: 250 } }, '-' + zahl(summe), FLUCH, -60); await lebenZiehen(rest);
}
async function gewonnen(mein) {
  const g = b.gegner, art = figur().art; g.sterben(); sagen(figur().tod, 2200); klang(220, 1.6, 0.2, 'sawtooth', 0, 40); rauschen(1.5, 0.3, 500); if (art === 'kraehe') ausschwaermen();
  for (const d of karten.values()) d.z.y -= 260;
  for (let i = 0; i < 6; i++) { funken((Math.random() - 0.5) * 200, 120 + Math.random() * 160, 45, 560, [...g.funken, '#ff9040']); if (!sanft()) b.wackel = 10; await warte(230); }
  await warte(450); if (l === mein) zeigen();
}
async function abwerfen() {
  if ($('abwerfen').disabled) return; audio(); laeuft = true; const ids = wahl; for (const i of S.abwerfen(l, ids)) { gaeste[i].stoss(7, 14); klang(660, 0.2, 0.12, 'triangle', 0.05); funken(gaeste[i].p.x, gaeste[i].p.y, 14, 330, GOLD); } speichern(); wahl = [];
  ids.forEach((id, i) => { const d = karten.get(id); karten.delete(id); d.nach(-150, 700 + i * 30, { rz: 1.2, ry: -2 }); setTimeout(() => entferne(d), 450); }); rauschen(0.15, 0.15, 2500); await warte(240); laeuft = false; handZeigen();
}

/* ---------- Eingabe ---------- */
function umschalten(id) {
  if (laeuft || !l?.kampf || l.phase !== 'kampf') return; const d = karten.get(id); if (!d) return;
  if (l.kampf.gebunden.includes(id)) { d.stoss(3, 14); klang(120, 0.1, 0.12, 'square'); name('Klebt im Netz'); return; }
  if (wahl.includes(id)) wahl = wahl.filter((x) => x !== id); else if (wahl.length < 5) wahl = [...wahl, id]; else return; audio(); klang(wahl.includes(id) ? 420 : 310, 0.07, 0.1, 'square'); ordnen(); d.stoss(3, 5);
}
const tipptext = (g) => [h('b', {}, GAESTE[g.id].name), h('span', {}, T.gasttext(l, g)), T.glanzzeile(g.glanz)].filter(Boolean);
function zeiger(e) {
  if (!$('tafel').hidden) { if (unter) loslassen(); return; } const t = treffer(e, (d) => d.karte || d.platz !== undefined), d = t?.object.userData.ding ?? null; if (unter && unter !== d) loslassen();
  if (d && !laeuft) { d.z.ry = (t.uv.x - 0.5) * 0.75; d.z.rx = -(t.uv.y - 0.5) * 0.6; d.z.s = d.b * 1.1; if (d !== unter) klang(700, 0.025, 0.03, 'square'); }
  unter = d; const g = d && l.gaeste[d.platz]; $('welt').style.cursor = d?.karte || g ? 'pointer' : 'default'; const k = d?.karte && !l.kampf?.verdeckt.includes(d.karte) && l.kampf?.hand.find((x) => x.id === d.karte), zeile = k ? T.kartentext(k) : [], an = (!!g || zeile.length > 0) && $('gastmenue').hidden; $('tipp').hidden = !an; $('tipp').classList.toggle('unten', !g); if (an) { $('tipp').replaceChildren(...(g ? tipptext(g) : zeile)); $('tipp').style.left = links(d); }
}
const links = (d) => Math.max(13, ((d.p.x + W / 2) / W) * 100) + '%';
function loslassen() { if (!laeuft) { unter.z.rx = unter.z.ry = 0; unter.z.s = unter.b; } unter = null; }
function gastmenue(d) {
  const i = d.platz, g = l.gaeste[i], m = $('gastmenue'), tun = (f) => () => { f(); speichern(); m.hidden = true; gaesteSetzen(true); knoepfe(); }; if (!g || laeuft) return; $('tipp').hidden = true;
  m.replaceChildren(...tipptext(g), h('div', { class: 'reihe' }, h('button', { disabled: i === 0, onclick: tun(() => S.verschieben(l, i, -1)) }, '‹ Links'), h('button', { onclick: tun(() => S.verkaufen(l, i)) }, `Verkaufen: ${g.wert}`), h('button', { disabled: i === l.gaeste.length - 1, onclick: tun(() => S.verschieben(l, i, 1)) }, 'Rechts ›')), h('button', { onclick: () => (m.hidden = true) }, 'Schließen')); m.style.left = links(d); m.hidden = false; m.querySelector('button:not(:disabled)').focus();
}
function einstellungen() {
  const orte = h('div', { id: 'orte' }, Object.keys(STIMMUNG).map((k) => h('label', {}, h('input', { type: 'radio', name: 'hg', value: k, checked: k === EINST.hintergrund, onchange: () => { EINST.hintergrund = k; sichern(); hintergrund(k); } }), vorschaubild(k), h('span', {}, STIMMUNG[k].name))));
  const schalter = (k, t) => h('label', { class: 'schalter' }, h('input', { type: 'checkbox', checked: EINST[k], onchange: (e) => { EINST[k] = e.target.checked; sichern(); audio(); } }), t);
  T.dialog('Einstellungen', h('fieldset', {}, h('legend', {}, 'Hintergrund'), orte), h('fieldset', {}, h('legend', {}, 'Tempo der Wertung'), h('div', { class: 'reihe' }, [[1, 'Normal'], [1.6, 'Schnell'], [2.5, 'Sehr schnell']].map(([v, t]) => h('label', { class: 'schalter' }, h('input', { type: 'radio', name: 'tempo', checked: EINST.tempo === v, onchange: () => { EINST.tempo = v; sichern(); } }), t)))), schalter('ton', 'Ton'), schalter('effekte', 'Wackeln und Blitze'),
    l && !['titel', 'start'].includes($('tafel').className) && h('button', { type: 'button', onclick: () => { $('dialog').close(); titelseite(); } }, 'Zum Titel (Run bleibt gespeichert)'));
}

/* ---------- Start ---------- */
const wunsch = { deck: istFrei(profil, EINST.deck) ? EINST.deck : 'alt', grad: Math.min(EINST.grad, profil.grad), saat: new URLSearchParams(location.search).get('saat')?.replace(/\D/g, '') ?? '' };
function neu() {
  audio(); if (l) titelseite(); titelAus(); $('oeffnen').hidden = false; b.hitzeZiel = 1.2;
  T.startwahl(profil, wunsch, geladen(), { zurueck: titelseite, beginnen: () => {
    EINST.deck = wunsch.deck; EINST.grad = wunsch.grad; sichern(); profil.runs++; neues = [];
    l = S.neuerLauf(Number(wunsch.saat) || Math.floor(Math.random() * 2147483646) + 1, { deck: wunsch.deck, grad: wunsch.grad, gesperrt: gesperrt(profil) }); wunsch.saat = ''; zeigen();
  } });
}
function titelseite() { T.zu(); l = null; laeuft = true; sichtbar(false); for (const d of karten.values()) entferne(d); karten.clear(); gaesteSetzen(); setzeGegner(null); $('gastmenue').hidden = $('tipp').hidden = $('buch').hidden = $('oeffnen').hidden = true; const alt = geladen(); titelAn([
    alt && { id: 'weiter', name: 'Weiterspielen', zusatz: `Nacht ${alt.nacht}`, tun: (d) => { audio(); verbrenne(d, () => { titelAus(); l = alt; zeigen(); }); } }, { id: 'neu', name: 'Neuer Run', tun: (d) => { audio(); verbrenne(d, neu); } },
    { id: 'sammlung', name: 'Sammlung', tun: () => T.sammlung(profil) }, { id: 'regeln', name: 'So geht’s', tun: T.regeln }, { id: 'einstellungen', name: 'Einstellungen', tun: einstellungen }].filter(Boolean)); }
$('welt').addEventListener('pointermove', (e) => l && zeiger(e));
$('welt').addEventListener('pointerdown', (e) => { if (!l || l.phase !== 'kampf') return; zeiger(e); if (unter?.karte) { $('gastmenue').hidden = true; umschalten(unter.karte); } else if (unter && l.gaeste[unter.platz]) gastmenue(unter); else $('gastmenue').hidden = true; });
$('spielen').onclick = ausspielen; $('abwerfen').onclick = abwerfen; $('oeffnen').onclick = einstellungen; $('buch').onclick = () => T.buch(l);
addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '9' && !$('dialog').open && l?.phase === 'kampf') { const k = l.kampf.hand[e.key - 1]; if (k) umschalten(k.id); } });
Promise.all([10, 15].map((n) => document.fonts.load(`20px "Jersey ${n}"`, 'Aä9×'))).then(() => { tischDecken(); starten(); titelseite(); document.body.dataset.bereit = '1'; });

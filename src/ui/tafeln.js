import { h, zahl, muenzen } from './dom.js';
import * as S from '../core/lauf.ts';
import { ARTEN, HAENDE, grundwert } from '../core/haende.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, FLUECHE } from '../inhalt/gegner.ts';
import { ERBE, FARBNAME, PAECKCHEN, PFAENDER, RITUALE } from '../inhalt/waren.ts';
import { DECKS, GRADE } from '../inhalt/decks.ts';
import { FREISCHALTUNGEN } from '../inhalt/freischaltungen.ts';
import { GLANZ, ZAUBER } from '../inhalt/glanz.ts';
import { istFrei } from '../core/profil.ts';
import { vorbild } from '../core/wertung.ts';
import { Pix, textPix } from '../bild/pixel.js';
import { T, karte } from '../bild/bilder.js';
import { erbstueck, muenze, paeckchen, ritual, seite } from '../bild/gaeste.js';
import { deckbild } from '../bild/gegner.js';
import * as M from '../bild/menue.js';
import { b, einschlag, funken, fx, hoehe, setzeGegner } from './buehne.js';
import { RAMPE } from './effekte.js';
import { reigen, setzeTief } from './titel.js';
import { einflug, schriftzug, tisch } from './szene.js';
import { klang, rauschen } from './ton.js';
import { gastbild, istLegende } from './glanz.js';

const SELTEN = ['gewöhnlich', 'selten', 'sehr selten', 'legendär'], GOLD = ['#a37636', '#d6ae58', '#f6e8a8'];
export const glanzzeile = (glanz, was = 'gast') => glanz && h('p', { class: 'glanz ' + glanz }, `${GLANZ[glanz].name}: ${GLANZ[glanz][was]}`);
/** Zauber und Glanz einer Karte in Worten */
export const kartentext = (k) => [k.zauber && h('p', {}, `${ZAUBER[k.zauber].name}: ${ZAUBER[k.zauber].text}` + (k.zauber === 'brennend' && k.glut ? ` Noch ${k.glut}.` : '')), glanzzeile(k.glanz, 'karte')].filter(Boolean);
export const fluchText = (l, g) => FLUECHE[g.fluch].text.replace('{x}', S.fluchZiel(l, g));
const ritualText = (id, ziel) => RITUALE[id].text.replace(': {x}', ziel ? ': ' + FARBNAME[ziel] : '');
/** Beschreibung eines Gastes am Tisch; die Doppelgängerin verrät, wen sie gerade nachahmt */
export const gasttext = (l, g) => GAESTE[g.id].text(g.bonus) + (g.id === 'doppelgaengerin' && vorbild(l) ? ` Jetzt: ${GAESTE[vorbild(l).id].name}.` : '');
export const freiName = (id) => (id in GAESTE ? `Neuer Gast: ${GAESTE[id].name}` : `Neues Deck: ${DECKS[id].name}`);
export const freiBild = (id) => (id in GAESTE ? gastbild(id) : deckbild(DECKS[id]));
export const zu = () => tisch.leeren();
export const tipp = (name, art, ...rest) => [h('b', {}, name), art && h('small', {}, art), ...rest.flat().map((x) => (typeof x === 'string' ? h('p', {}, x) : x))].filter(Boolean);

/** Schild, auf Wunsch mit Knopf darüber */
export const taste = (key, text, x, y, tun, { art = 'neben', aus = false, w = 100, s = 1, gedrueckt, tipp: t, preis, klasse, ...rest } = {}) => ({ key, sig: text + art + aus, bild: () => M.knopfbild(text, { art, aus, w, preis }), x, y, s, von: einflug(x, y), hub: 6, z: 30, knopf: { name: text, tun, aus, gedrueckt, tipp: t, klasse: [klasse, art].filter(Boolean).join(' ') }, ...rest });
export const tafel = (key, x, y, w, titel, teile, ramp, rest) => ({ key, sig: titel + teile.map(([t]) => t).join(), bild: () => M.brett(w, titel, teile, ramp), x, y, von: einflug(x, y), ...rest });
/** Mehrere Tasten nebeneinander, mittig um x; liste: [Schlüssel, Text, tun, Extras] */
export function tastenreihe(liste, x, y, s, luecke = 10) { const w = liste.map(([, t]) => M.knopfbreite(t)), voll = w.reduce((n, a) => n + a * 3 * s + luecke, -luecke); let links = x - voll / 2; return liste.map(([key, t, tun, extra], i) => { const m = links + w[i] * 1.5 * s; links += w[i] * 3 * s + luecke; return taste(key, t, m, y, tun, { w: w[i], s, ...extra }); }); }
const stimmung = (hitze = 2.1) => { b.hitzeZiel = hitze; b.dunkelZiel = 0.5; };
const zaehler = () => { const n = {}; return (k) => (n[k] = (n[k] ?? 0) + 1) > 1 ? k + n[k] : k; };

/* ---------- Neuer Run ---------- */
/** Deck, Stufe und Seed wählen */
export function startwahl(p, w, laufend, { beginnen, zurueck }) {
  const ids = Object.keys(DECKS), zug = schriftzug('NEUER RUN', 74, 0.8), neu = () => startwahl(p, w, laufend, { beginnen, zurueck }), erst = tisch.name !== 'start'; stimmung(); if (erst) reigen(() => tisch.name === 'start');
  const decks = ids.map((id, i) => { const d = DECKS[id], frei = istFrei(p, id), an = id === w.deck, best = p.deckGrad[id], m = i - (ids.length - 1) / 2; return { key: 'deck-' + id, sig: String(frei), bild: () => (frei ? deckbild(d) : M.schloss(M.dunkel(deckbild(d), 0.35))), x: 800 + m * 186, y: 560 + m * m * 2 - (an ? 26 : 0), s: an ? 1.14 : 1, rz: an ? 0 : -m * 0.02, z: an ? 40 : 0, dicke: 11,
    knopf: { name: d.name, klasse: 'deck', gedrueckt: an, aus: !frei, tipp: () => tipp(d.name, best && `Geschafft bis ${GRADE[best - 1].name}`, frei ? d.text : `Gesperrt. ${FREISCHALTUNGEN[id].text}`), tun: () => { w.deck = id; klang(196, 0.2, 0.14, 'triangle'); neu(); } } }; });
  const stufen = tastenreihe(GRADE.map((g, i) => ['stufe-' + i, g.name, () => { w.grad = i + 1; klang(330 + i * 40, 0.08, 0.1, 'square'); neu(); }, { art: i + 1 === w.grad ? 'haupt' : 'neben', aus: i >= p.grad, gedrueckt: i + 1 === w.grad, klasse: 'stufe', tipp: () => tipp(g.name, null, i < p.grad ? GRADE.slice(0, i + 1).map((x) => x.text) : `Gewinne auf ${GRADE[i - 1].name}, um das freizuschalten.`) }]), 800, 812, 0.78);
  const ix = ids.indexOf(w.deck), feld = h('input', { type: 'text', inputmode: 'numeric', maxlength: 10, placeholder: 'Zufall', value: w.saat, 'aria-label': 'Seed', oninput: (e) => { w.saat = e.target.value = e.target.value.replace(/\D/g, ''); } });
  tisch.zeige('start', [...zug.teile, ...decks, tafel('decktext', 800, 722, 330, null, [[DECKS[w.deck].name + ': ' + DECKS[w.deck].text, M.HELL]]), ...stufen,
    { key: 'seed', bild: () => M.leerbrett(108, 38, 'Seed'), x: 1380, y: 370, starr: true, von: einflug(1380, 370) }, taste('los', 'Los geht’s', 1380, 235, () => { klang(98, 0.5, 0.2, 'sawtooth', 0, 45); beginnen(); }, { art: 'haupt', w: 100, s: 1.2 }), taste('zurueck', 'Zurück', 180, 235, zurueck, { w: 80 }),
    laufend && tafel('warnung', 190, 370, 108, null, [[`Dein laufender Run (Nacht ${laufend.nacht}) wird ersetzt.`, M.ORANGE]])].filter(Boolean), { feuer: [...zug.feuer, { key: 'feuer-' + w.deck, x: 800 + (ix - 3.5) * 186, unten: 690, breite: 380, hoehe: 520, art: { spitz: 0.4, stark: 1.1 } }] });
  tisch.huelle.append(h('label', { class: 'seed' }, feld));
}

/* ---------- Gegner wählen ---------- */
let gezeigt = null, wechsel = 0;
/** Wer angesehen wird, setzt sich an den Tisch */
function vorfuehren(def, gleich) { clearTimeout(wechsel); if (gezeigt === def && b.gegner) return; wechsel = setTimeout(() => { if (tisch.name !== 'auswahl') return; gezeigt = def; setzeTief(def); }, gleich ? 0 : 220); }
export function auswahl(l, { kaempfen, ueberspringen }) {
  stimmung(); gezeigt = null; const zug = schriftzug(l.nacht > S.NAECHTE ? `NACHT ${l.nacht}` : `NACHT ${l.nacht} VON ${S.NAECHTE}`, 74, 0.8), jetzt = l.tor, x = (i) => 800 + (i - 1) * 486;
  const los = () => { tisch.sperre = true; klang(98, 0.5, 0.2, 'sawtooth', 0, 45); rauschen(0.5, 0.3, 900); tisch.schicke('tuer-' + jetzt, (d) => { funken(d.p.x, d.p.y, 110, 620, RAMPE.hoelle, 1); d.nach(800, 520, { s: 1.4, z: 260 }); d.v.ry = 14; }); kaempfen(); };
  const teile = l.gegner.flatMap((g, i) => {
    const f = FIGUREN[g.figur], p = i < 2 && PFAENDER[l.pfaender[i]], flueche = [g.fluch, g.zweit].filter(Boolean), vorbei = i < jetzt, da = i === jetzt, kurz = flueche.length + (p ? 1 : 0) > 1;
    const texte = [...flueche.flatMap((x) => [[FLUECHE[x].name, M.ORANGE, true], !kurz && [fluchText(l, { ...g, fluch: x }), M.HELL]]), p && ['Pfand: ' + p.name, M.GRUEN, true], p && !flueche.length && [p.text, M.HELL]].filter(Boolean), daten = { name: f.name, def: f, leben: zahl(g.leben), beute: S.preisgeld(l, i), texte };
    return [{ key: `tuer-${i}`, sig: `${l.nacht}${vorbei}${da}${texte.join()}`, bild: () => M.gegnerkarte(daten, { herr: i === 2, jetzt: da, vorbei }), x: x(i), y: da ? 600 : 622, z: da ? 30 : 0, rz: (1 - i) * 0.018, s: da ? 1.03 : 0.97, dicke: 7,
      knopf: { name: `${f.name}, ${zahl(g.leben)} Leben, Beute ${muenzen(S.preisgeld(l, i))}` + (vorbei ? ', vorbei' : ''), klasse: 'tuer', erst: true, tun: da ? los : null, zeigt: () => !vorbei && vorfuehren(f), tipp: () => (kurz || vorbei || innerHeight < 500) && tipp(f.name, vorbei ? 'Vorbei' : null, flueche.map((x) => `${FLUECHE[x].name}: ${fluchText(l, { ...g, fluch: x })}`), p ? `Pfand ${p.name}: ${p.text}` : []) } },
      ...(da ? tastenreihe([['sitz', 'Hinsetzen', los, { art: 'haupt' }], p && ['sprung', 'Überspringen', ueberspringen, { tipp: () => tipp(`Pfand: ${p.name}`, null, p.text, 'Dafür keine Beute und kein Laden.') }]].filter(Boolean), x(i), 862, p ? 0.84 : 1) : [])];
  });
  tisch.zeige('auswahl', [...zug.teile, ...teile, tafel('geld', 160, 270, 92, muenzen(l.muenzen), l.aktiv.length ? [['Eingelöst wird noch:', M.GRAU], ...l.aktiv.map((p) => [PFAENDER[p].name, M.GRUEN])] : [], M.GELB)], { feuer: [...zug.feuer, { key: 'feuer-' + jetzt, x: x(jetzt), unten: 830, breite: 740, hoehe: jetzt === 1 ? 560 : 660, art: { spitz: 0.2, stark: 1 } }] });
  tisch.sperre = false; vorfuehren(FIGUREN[l.gegner[jetzt].figur], true);
}

/* ---------- Beute ---------- */
const muenzbild = () => { const p = new Pix(16, 16); muenze(p, 8, 8, 6); return p.kontur(T); };
export function beute(l, weiter) {
  const x = l.beute, z = [['Sieg', x.sieg], [x.haende === 1 ? '1 übrige Hand' : `${x.haende} übrige Hände`, x.haende], ['Zinsen, 1 je 4 Münzen', x.zinsen], ['Gäste', x.gaeste]].filter(([, n]) => n), summe = x.sieg + x.haende + x.zinsen + x.gaeste, zug = schriftzug('BEUTE'); stimmung(); let m = 0;
  const bretter = z.map(([t]) => M.brett(170, t, [], M.HELL)); let unten = 218;
  const reihen = z.flatMap(([t, n], i) => { const t0 = 420 + i * 330, hoch = hoehe(bretter[i]) * 0.86, y = unten + hoch / 2; unten += hoch + 14; // Luft zwischen den Brettern, sonst schneiden sie sich beim Schaukeln
     return [{ key: 'zeile-' + i, bild: () => bretter[i], x: 640, y, s: 0.86, von: einflug(0, y), verzug: t0, da: (d) => { d.stoss(2, 4); klang(330 * 1.19 ** i, 0.16, 0.12); } }, { key: 'plus-' + i, bild: () => textPix('+' + n, 30, GOLD, { kante: 2 }), x: 960, y, dicke: 0, s: 0.62, von: { x: 1760, y: 450 - y, s: 0.05, ry: 0 }, verzug: t0 + 90 },
    ...Array.from({ length: Math.min(n, 14) }, (_, k) => { const j = m++, turm = Math.floor(k / 7); return { key: 'm' + j, bild: muenzbild, x: 800 + (i - (z.length - 1) / 2) * 210 + turm * 56 - 28, y: 756 - (k % 7) * 20, z: (k % 7) * 3, s: 1.4, dicke: 3, starr: true, von: { x: 1600 + (Math.random() - 0.5) * 500, y: 530, ry: 3 }, verzug: t0 + 150 + k * 45, da: (d) => { klang(1180 + k * 60, 0.09, 0.05, 'triangle'); funken(d.p.x, d.p.y, 3, 160, GOLD); }, ab: (d) => d.nach(160, 270, { s: 0.5, ry: 5 }) }; })]; });
  tisch.zeige('beute', [...zug.teile, ...reihen, taste('nimm', `${muenzen(summe)} einstreichen`, 800, 842, () => { for (let i = 0; i < 5; i++) klang(880 + i * 160, 0.1, 0.07, 'triangle', i * 0.05); weiter(); }, { art: 'haupt', w: 130, s: 1.15, verzug: 500 })], { feuer: zug.feuer, vorlesen: z.map(([t, n]) => h('p', {}, `${t}: +${n}`)) });
}

/* ---------- Beim Hausierer ---------- */
/** Die eigenen Gäste oben links; ein Klick öffnet ihr Menü */
function gastreihe(l, menue) {
  const n = S.plaetze(l), schritt = Math.min(112, 540 / (n - 1)), s = Math.min(0.86, schritt / 124), nr = zaehler();
  return [...l.gaeste.map((g, i) => ({ key: nr(`gast-${g.id}`), sig: g.glanz, bild: () => gastbild(g.id), folie: g.glanz, legende: istLegende(g.id), x: 72 + i * schritt, y: 92, s, hub: -8, von: { x: 1600, y: 0, s: 1.5, ry: 0 }, da: (d) => { d.stoss(4, 9); funken(d.p.x, d.p.y, 10, 260, GOLD); },
    knopf: { name: `${GAESTE[g.id].name}, verschieben oder verkaufen`, klasse: 'gast', tipp: () => tipp(GAESTE[g.id].name, `Verkaufswert ${g.wert}`, gasttext(l, g), glanzzeile(g.glanz)), tun: (d) => { d.platz = i; tisch.tippWeg(); menue(d); } } })),
  ...Array.from({ length: Math.max(0, n - l.gaeste.length) }, (_, k) => ({ key: `stuhl-${l.gaeste.length + k}`, bild: () => gastbild(), x: 72 + (l.gaeste.length + k) * schritt, y: 92, s, dicke: 0, schatten: false, von: { y: -160, ry: 0 } }))];
}
/** Bild, Name und Text einer Ware */
function ware(l, w) {
  if (w.art === 'karte') { const k = w.karte, n = `${FARBNAME[k.farbe]} ${{ 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' }[k.rang] ?? k.rang}`; return { bild: () => karte(k.rang, k.farbe, k.zauber), folie: k.glanz, name: n, art: 'Spielkarte', text: k.zauber || k.glanz ? kartentext(k) : ['Ohne Zauber.'], s: 0.86 }; }
  if (w.art === 'gast') { const g = GAESTE[w.id]; return { bild: () => gastbild(w.id), folie: w.glanz, legende: g.selten === 3, name: g.name, art: 'Gast, ' + SELTEN[g.selten], text: [g.text(g.bonus ?? 0), glanzzeile(w.glanz)].filter(Boolean), ramp: g.selten === 3 ? M.GELB : M.ORANGE }; }
  if (w.art === 'seite') { const s = l.stufen[w.id], a = grundwert(w.id, s), n = grundwert(w.id, s + 1); return { bild: () => seite(ARTEN.indexOf(w.id)), name: HAENDE[w.id].name, art: `Buchseite, Stufe ${s} auf ${s + 1}`, text: [`${a.seelen} × ${a.fluch} wird ${n.seelen} × ${n.fluch}.`] }; }
  const r = RITUALE[w.id]; return { bild: () => ritual(r.tat), name: r.name, art: 'Ritual', text: [ritualText(w.id)] };
}
/** Eine Ware auf dem Tisch: Bild zum Ansehen, Schild darunter zum Kaufen */
function auslage(liste, { y = 580, s = 1.42, von, text } = {}) {
  const schritt = Math.min(text ? 440 : 300, 1500 / liste.length), breite = Math.round(schritt / 3) - 12, klein = liste.some((w) => M.zuBreit(w.name, breite));
  return liste.flatMap((w, i) => {
    const x = 800 + (i - (liste.length - 1) / 2) * schritt, m = i - (liste.length - 1) / 2, info = () => tipp(w.name, w.art, w.text, w.grund ? h('p', { class: 'grund' }, w.grund) : []), gross = s * (w.s ?? 1), start = von?.(i) ?? {}, zeile = text && w.text.map((t) => t.textContent ?? t).join(' ');
    const schild = () => M.warenschild(w.name, w.knopf, { breite, klein, ramp: w.ramp, aus: !!w.grund, preis: w.preis, text: zeile });
    const bild = { key: w.key, bild: w.bild, folie: w.folie, legende: w.legende, x, y, s: gross, rz: -m * 0.02, dicke: 6, ...start, knopf: { name: `${w.name}, ${w.art}`, klasse: 'ansehen', tipp: info } }, probe = schild();
    const yS = y + (w.bild().h * 3 * gross) / 2 + 18 + hoehe(probe) / 2;
    return [bild, { key: 'kauf-' + w.key, sig: [w.name, w.knopf, w.grund, schritt, klein].join(), bild: schild, x, y: yS, von: { x, y: yS + 560, ry: 0 }, z: 24, hub: 4, dicke: 3, verzug: start.verzug && start.verzug + 120, knopf: { name: w.knopf + ': ' + w.name, klasse: w.klasse ?? 'kauf', aus: !!w.grund, tipp: () => (w.grund ? info() : null), tun: () => { klang(520, 0.12, 0.12); w.tun(); } } }];
  });
}
const zumStuhl = (l) => (d) => d.nach(72 + l.gaeste.length * 112, 92, { s: 0.86, z: 200 }), verglueht = (d) => { funken(d.p.x, d.p.y, 40, 420, RAMPE.hoelle, 1); d.nach(800, 420, { s: 0.2, ry: 6 }); };

/** tun(fn, pause) führt eine Änderung aus, speichert und zeichnet neu; menue(ding) öffnet das Menü eines Gastes */
export function laden(l, tun, verlassen, menue) {
  const d = l.laden; stimmung(1.3); b.dunkelZiel = 0.35; if (d.ritual) return ritualwahl(l, tun); if (d.offen) return packwahl(l, tun, menue);
  const nr = zaehler(), mp = S.mischpreis(l), e = d.erbstueck, arm = (p) => (l.muenzen < p ? 'Zu wenig Münzen' : null), liste = [
    ...d.waren.map((w, i) => { const x = ware(l, w), key = nr(`w-${w.art}-${w.id}`); return { ...x, key, knopf: w.preis ? String(w.preis) : 'Gratis', preis: !!w.preis, grund: S.kaufbar(l, w), tun: () => { if (w.art !== 'ritual' || w.id === 'weihe') tisch.schicke(key, w.art === 'gast' ? zumStuhl(l) : verglueht); tun((y) => S.kaufen(y, i)); } }; }),
    ...d.paeckchen.map((id, i) => { const p = PAECKCHEN[id], preis = S.packpreis(l, id); return { key: 'pack-' + id, bild: () => paeckchen(id), name: p.name, art: 'Päckchen', text: [p.text], ramp: M.GRUEN, knopf: String(preis), preis: true, klasse: 'pack', grund: arm(preis), tun: () => tun((x) => S.paeckchenOeffnen(x, i)) }; }),
    ...(e ? [{ key: 'erbe-' + e, bild: () => erbstueck(e), name: ERBE[e].name, art: 'Erbstück, gilt den ganzen Run', text: [ERBE[e].text], ramp: M.GELB, knopf: String(S.erbpreis(l)), preis: true, klasse: 'erbe', grund: arm(S.erbpreis(l)), tun: () => { klang(392, 0.3, 0.14); tisch.schicke('erbe-' + e, (d) => { funken(d.p.x, d.p.y, 50, 460, GOLD, 1); d.nach(800, 300, { s: 0.3, ry: 8 }); }); tun(S.erbstueckKaufen); } }] : [])];
  tisch.zeige('laden', [...gastreihe(l, menue), tafel('geld', 160, 270, 92, muenzen(l.muenzen), [], M.GELB, { z: 20 }), tafel('kopf', 808, 58, 110, 'Der Hausierer', [], M.ROT, { von: { y: -160, ry: 0 } }),
    taste('mischen', mp ? `Neu mischen: ${mp}` : 'Neu mischen: gratis', 1390, 215, () => { klang(240, 0.1, 0.12, 'square'); rauschen(0.2, 0.15, 2200); tun(S.neuMischen); }, { w: 110, s: 0.9, aus: l.muenzen < mp, tipp: l.muenzen < mp ? () => tipp('Zu wenig Münzen') : null }), taste('weiter', 'Weiter', 1390, 300, verlassen, { art: 'haupt', w: 100 }), ...auslage(liste)]);
}
function packwahl(l, tun, menue) {
  const o = l.laden.offen, p = PAECKCHEN[o.id], frisch = tisch.name !== 'paeckchen', nr = zaehler();
  const liste = o.waren.map((w, i) => { const x = ware(l, w), key = nr(`p-${w.art}-${w.id}` + (w.karte ? `-${w.karte.rang}${w.karte.farbe}` : '')); return { ...x, key, knopf: 'Nehmen', klasse: 'nehmen', grund: S.kaufbar(l, w), tun: () => { if (w.art !== 'ritual' || w.id === 'weihe') tisch.schicke(key, w.art === 'gast' ? zumStuhl(l) : verglueht); tun((y) => S.paeckchenNehmen(y, i)); } }; });
  tisch.zeige('paeckchen', [...(p.art === 'gast' ? gastreihe(l, menue) : []), { key: 'pack-' + o.id, bild: () => paeckchen(o.id), x: 1400, y: 250, s: 1.25, dicke: 6 }, tafel('wahl', 24 + Math.max(100, M.knopfbreite(p.name)) * 1.5, 270, Math.max(100, M.knopfbreite(p.name)), p.name, [[`Noch ${o.nimmt} wählen`, M.GRUEN]], M.GRUEN), taste('rest', 'Rest liegen lassen', 1390, 400, () => tun(S.paeckchenSchliessen), { s: 0.78 }),
    ...auslage(liste, { y: liste.length <= 3 ? 470 : 560, s: 1.5, text: liste.length <= 3, von: (i) => (frisch ? { von: { x: 2200, y: 200, s: 0.2, ry: 5, rz: 1 }, verzug: 620 + i * 140 } : {}) })]);
  if (frisch) { const d = tisch.teile.get('pack-' + o.id).d; rauschen(0.4, 0.2, 700); klang(90, 0.5, 0.2, 'sawtooth', 0, 180); for (let i = 0; i < 4; i++) setTimeout(() => { d.v.rz += (i % 2 ? -1 : 1) * 16; d.v.s += 2; }, i * 120); setTimeout(() => { if (tisch.name !== 'paeckchen') return; einschlag(0.35); funken(d.p.x, d.p.y, 90, 640, [...GOLD, '#8ae8c0'], 1); }, 560); o.waren.forEach((_, i) => klang(330 * 1.12 ** i, 0.18, 0.13, 'triangle', 0.62 + i * 0.14)); }
}
let auswahlen = new Set(), welches = null;
function ritualwahl(l, tun) {
  const r = l.laden.ritual, def = RITUALE[r.id]; if (welches !== r) { welches = r; auswahlen = new Set(); } const an = auswahlen, neu = () => ritualwahl(l, tun), x = (i) => 800 + (i - (r.karten.length - 1) / 2) * 214, y = (i) => 610 + Math.abs(i - (r.karten.length - 1) / 2) ** 2 * 5; b.hitzeZiel = 1.3 + an.size * 0.7; b.dunkelZiel = 0.6;
  const vollziehen = () => {
    const ids = [...an]; tisch.sperre = true; klang(110, 0.6, 0.2, 'sawtooth', 0, 55); if (ids.length) { b.hitzeZiel = 4.2; einschlag(0.5); fx.form('ring', 240, 170, 9, 460, 200, 0.7, RAMPE.hoelle); }
    tun((s) => { S.ritualVollziehen(s, ids); for (const id of ids) { const { d } = tisch.teile.get('k-' + id), k = s.deck.find((q) => q.id === id); funken(d.p.x, d.p.y, 60, 520, RAMPE.hoelle, 1); if (k) { d.v.ry += 22; d.stoss(5, 6); setTimeout(() => { d.bild(karte(k.rang, k.farbe, k.zauber)); d.folie(k.glanz); klang(523, 0.4, 0.12, 'triangle'); }, 180); } else d.nach(d.p.x + 800, 380, { s: 0.1, rz: 2 }); } }, ids.length ? 1100 : 0);
  };
  tisch.zeige('ritual', [{ key: `w-ritual-${r.id}`, bild: () => ritual(def.tat), x: 1400, y: 250, s: 1.25 }, tafel('spruch', 200, 270, 122, def.name, [[ritualText(r.id, r.ziel), M.HELL]], M.ORANGE),
    ...r.karten.map((k, i) => ({ key: 'k-' + k.id, bild: () => karte(k.rang, k.farbe, k.zauber), folie: k.glanz, x: x(i), y: y(i) - (an.has(k.id) ? 46 : 0), s: an.has(k.id) ? 1.36 : 1.24, rz: -(i - 2.5) * 0.03, z: an.has(k.id) ? 60 : 0, knopf: { name: `${FARBNAME[k.farbe]} ${k.rang}`, klasse: 'wahlkarte', gedrueckt: an.has(k.id), tipp: () => kartentext(k), tun: () => { if (an.has(k.id)) an.delete(k.id); else if (an.size < def.max) an.add(k.id); klang(an.has(k.id) ? 420 : 310, 0.07, 0.1, 'square'); neu(); } } })),
    taste('los', an.size ? `${def.name} vollziehen` : 'Ohne Wirkung schließen', 800, 846, vollziehen, { art: an.size ? 'haupt' : 'neben', w: 150, s: 1.1 })], { feuer: r.karten.flatMap((k, i) => (an.has(k.id) ? [{ key: 'glut-' + k.id, x: x(i), unten: y(i) + 90, breite: 260, hoehe: 360, art: { spitz: 0.4, ab: 1 } }] : [])) });
}

/* ---------- Ende ---------- */
/** neues: [{ id, text }] frisch Freigeschaltetes */
export function ende(l, neues, { neu, endlos, titelseite }) {
  const sieg = l.phase === 'gewonnen', g = l.gegner[l.tor], lieb = S.meistgespielt(l), zug = schriftzug(sieg ? 'GEWONNEN' : 'VERLOREN', 74, 0.8); stimmung(sieg ? 3.2 : 2.1);
  const paare = [['Erreicht', `Nacht ${l.nacht}`], ['Deck', DECKS[l.deckart].name], ['Stufe', GRADE[l.grad - 1].name], ['Bester Treffer', zahl(l.besterTreffer)], ['Lieblingshand', HAENDE[lieb].name], ['Übersprungen', String(l.uebersprungen)], ['Seed', String(l.saat)]], titel = sieg ? 'Das Haus gehört dir' : `${FIGUREN[g.figur].name} hat gewonnen`, unter = sieg ? 'Du hast alle acht Nächte überstanden.' : `Es fehlten ${zahl(l.kampf.leben)} von ${zahl(l.kampf.max)} Leben.`;
  const n = neues.length, spalten = Math.min(3, n), frei = neues.slice(0, 6).map(({ id, text }, i) => ({ key: 'neu-' + i, bild: () => (id ? freiBild(id) : M.kerze(true)), legende: id && istLegende(id), x: 1310 + ((i % 3) - (spalten - 1) / 2) * 170, y: 370 + Math.floor(i / 3) * 215 + (n > 3 ? 0 : 60), s: 1.12, verzug: 900 + i * 260, da: (d) => { d.stoss(5, 10); klang(523 * 1.12 ** i, 0.3, 0.12); funken(d.p.x, d.p.y, 26, 380, GOLD, 1); }, knopf: { name: text, klasse: 'neu', tipp: () => (id in GAESTE ? tipp(GAESTE[id].name, 'Neuer Gast', GAESTE[id].text(GAESTE[id].bonus ?? 0)) : id ? tipp(DECKS[id].name, 'Neues Deck', DECKS[id].text) : tipp(text)) } }));
  if (sieg) setzeGegner(null); else { const s = setzeTief(FIGUREN[g.figur]), lache = () => { if (b.gegner === s && tisch.name.startsWith('ende')) { s.lachen(); setTimeout(lache, 5200); } }; setTimeout(lache, 1500); }
  if (sieg) { const f = () => { if (tisch.name !== 'ende sieg') return; funken((Math.random() - 0.5) * 1100, 120 + Math.random() * 260, 40, 520, GOLD); setTimeout(f, 700); }; setTimeout(f, 700); }
  tisch.zeige(sieg ? 'ende sieg' : 'ende', [...zug.teile, { key: 'stein', bild: () => M.grabstein(titel, unter, paare, sieg), x: 350, y: 500, s: 1.06, dicke: 10, starr: true, da: (d) => { d.stoss(2, 3); einschlag(0.35); klang(55, 0.6, 0.3, 'sine', 0, 30); } }, n > 0 && tafel('neukopf', 1310, 222, 120, n === 1 ? 'Freigeschaltet' : `${n} freigeschaltet`, [], M.GRUEN), ...frei,
    sieg && taste('endlos', 'Endlos weiter', 862, 640, endlos, { art: 'haupt', w: 126, s: 0.95 }), taste('nochmal', 'Neuer Run', 862, sieg ? 720 : 690, neu, { art: sieg ? 'neben' : 'haupt', w: 126, s: 0.95 }), taste('heim', 'Zum Titel', 862, sieg ? 800 : 780, titelseite, { w: 126, s: 0.95 })].filter(Boolean), { feuer: zug.feuer, vorlesen: [h('h2', {}, titel), h('p', {}, unter), ...paare.map(([a, c]) => h('p', {}, `${a}: ${c}`))] });
}

import { h, zahl } from './dom.js';
import { ARTEN, HAENDE, grundwert } from '../core/haende.ts';
import { FARBEN } from '../core/typen.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN } from '../inhalt/gegner.ts';
import { ERBE, FARBNAME } from '../inhalt/waren.ts';
import { FREISCHALTUNGEN } from '../inhalt/freischaltungen.ts';
import { GLANZ, ZAUBER } from '../inhalt/glanz.ts';
import { istFrei } from '../core/profil.ts';
import { Pix, textPix } from '../bild/pixel.js';
import { FARBEN as KARTENFARBE, GOLD, EISEN, T, karte, schild } from '../bild/bilder.js';
import { erbstueck } from '../bild/gaeste.js';
import { brustbild } from '../bild/gegner.js';
import * as M from '../bild/menue.js';
import { STIMMUNG, bilder, hintergrund, LAGEN } from './buehne.js';
import { EINST, sichern } from './einstellungen.js';
import { audio, klang } from './ton.js';
import { foliert, gastbild, istLegende } from './glanz.js';
import { schliesse, schriftzug, ueberlagere } from './szene.js';
import { tafel, taste, tastenreihe, tipp } from './tafeln.js';

const zuTaste = (x, y) => taste('zu', 'Schließen', x, y, schliesse, { art: 'haupt', w: 90, s: 1.1 });

/* ---------- Einstellungen ---------- */
function ortskarte(k, an) {
  const e = bilder(k), q = new Pix(480, 145); for (const [n, , u] of LAGEN.slice(0, 4)) e[n].auf(q, Math.round(240 - e[n].w / 2), u - e[n].h);
  const p = M.kartenrahmen(136, 116, an ? GOLD : EISEN); M.ausschnitt(q, 296, 34, 124, 90).auf(p, 6, 6); const t = textPix(STIMMUNG[k].name, 10, an ? M.GELB : M.HELL); t.auf(p, 68 - (t.w >> 1), 98); return p.kontur(T);
}
export function einstellungen(titelseite) {
  ueberlagere((neu) => {
    const zug = schriftzug('EINSTELLUNGEN', 74, 0.76), orte = Object.keys(STIMMUNG), setze = (k, v) => () => { EINST[k] = v; sichern(); audio(); klang(420, 0.08, 0.1, 'square'); if (k === 'hintergrund') hintergrund(v); neu(); };
    const licht = (k, name, x) => [{ key: 'kerze-' + k, sig: String(EINST[k]), bild: () => M.kerze(EINST[k]), x: x - 40 - M.knopfbreite(`${name}: aus`) * 1.28, y: 700, s: 0.95, z: 40, knopf: { name: `${name} umschalten`, tun: setze(k, !EINST[k]) } }, taste('schalter-' + k, `${name}: ${EINST[k] ? 'an' : 'aus'}`, x + 20, 706, setze(k, !EINST[k]), { w: M.knopfbreite(`${name}: aus`), s: 0.85, art: EINST[k] ? 'haupt' : 'neben', gedrueckt: EINST[k] })];
    return ['einstellungen', [...zug.teile, ...orte.map((k, i) => ({ key: 'ort-' + k, sig: String(EINST.hintergrund === k), bild: () => ortskarte(k, EINST.hintergrund === k), x: 800 + (i - 1) * 450, y: 338, z: 10, rz: (1 - i) * 0.015, dicke: 7, knopf: { name: STIMMUNG[k].name, klasse: 'ort', gedrueckt: EINST.hintergrund === k, tun: setze('hintergrund', k) } })),
      tafel('tempo', 350, 590, 172, 'Tempo der Wertung', [], M.HELL), ...[[1, 'Normal'], [1.6, 'Schnell'], [2.5, 'Sehr schnell']].map(([v, t], i) => taste('tempo-' + v, t, 760 + i * 280, 590, setze('tempo', v), { w: 84, s: 0.85, art: EINST.tempo === v ? 'haupt' : 'neben', gedrueckt: EINST.tempo === v })),
      ...licht('ton', 'Ton', 440), ...licht('effekte', 'Wackeln und Blitze', 1060), titelseite && taste('heim', 'Zum Titel (Run bleibt gespeichert)', 600, 838, () => { schliesse(); titelseite(); }, { s: 0.8 }), zuTaste(titelseite ? 1200 : 800, 838)].filter(Boolean),
    { feuer: [...zug.feuer, { key: 'ort-' + EINST.hintergrund, x: 800 + (orte.indexOf(EINST.hintergrund) - 1) * 450, unten: 500, breite: 560, hoehe: 440, art: { spitz: 0.25, ab: 0.4, stark: 0.5 } }] }];
  });
}

/* ---------- Regelbuch ---------- */
const kreis = (def) => { const p = new Pix(70, 66); M.ausschnitt(brustbild(def), 40, 4, 70, 64).auf(p, 0, 1); return p; };
const reihe = (...ps) => { const p = new Pix(ps.reduce((n, q) => n + q.w + 3, 0), 66); let x = 0; for (const q of ps) { q.auf(p, x, 66 - q.h - 2); x += q.w + 3; } return p; };
const REGELN = [
  [() => kreis(FIGUREN.kraehenwitwe), 'Dir gegenüber sitzt jemand. Bring seine Lebenskraft auf 0, bevor dir die Hände ausgehen.'],
  [() => M.faecher([[14, 'dolch'], [13, 'dolch'], [12, 'dolch'], [11, 'dolch'], [10, 'dolch']], 17), 'Wähle 1 bis 5 Karten und spiel sie aus. Je besser die Pokerhand, desto mehr Seelen und Fluch. Schaden ist Seelen mal Fluch.'],
  [() => M.faecher([[0], [2, 'spinne'], [0]], 24), 'Schlechte Karten kannst du abwerfen und bekommst neue.'],
  [() => reihe(gastbild('hexenkessel'), gastbild('echo')), 'Gäste verstärken jede Hand. Sie wirken von links nach rechts, die Reihenfolge zählt also. Tipp sie an, um sie zu verschieben.'],
  [() => kreis(FIGUREN.brunnenkoenig), 'Jede Nacht hat drei Gegner. Die ersten zwei darfst du gegen ein Pfand überspringen. Der dritte ist ein Hausherr und legt einen Fluch auf dich.'],
  [M.muenzhaufen, 'Mit der Beute kaufst du beim Hausierer ein. In Päckchen suchst du dir etwas aus. Wer Münzen aufhebt, bekommt Zinsen.'],
  [() => reihe(foliert(gastbild('zahnfee'), 'irrlicht'), foliert(karte(9, 'auge'), 'gold')), 'Manche Gäste und Karten tragen einen Glanz, der sie zusätzlich verstärkt. Was jeder bewirkt, steht in der Sammlung.'],
  [() => reihe(M.schloss(M.dunkel(gastbild('echo'), 0.35)), gastbild('trumpfkoenig')), 'Wer Aufgaben erfüllt, schaltet neue Gäste und Decks frei. Ein Sieg öffnet die nächste Schwierigkeit.'],
];
export function regeln() {
  let blatt = 0; const n = REGELN.length / 2;
  ueberlagere((neu) => {
    const zug = schriftzug('SO GEHT’S', 74, 0.8), blaettern = (um) => () => { blatt += um; klang(240, 0.12, 0.08, 'triangle', 0, 420); neu(); };
    return ['regeln', [...zug.teile, { key: 'buch', sig: String(blatt), bild: () => M.buchbild([0, 1].map((i) => ({ bild: REGELN[blatt * 2 + i][0](), text: REGELN[blatt * 2 + i][1], nr: blatt * 2 + i + 1 }))), x: 800, y: 478, s: 1.06, dicke: 9, starr: true, da: (d) => d.stoss(2, 4) },
      taste('vor', '‹ Zurück', 190, 478, blaettern(-1), { w: 76, aus: !blatt }), taste('nach', 'Weiter ›', 1410, 478, blaettern(1), { w: 76, aus: blatt === n - 1, art: blatt === n - 1 ? 'neben' : 'haupt' }), zuTaste(800, 848)], { feuer: zug.feuer, vorlesen: [h('ol', {}, REGELN.map(([, t]) => h('li', {}, t)))] }];
  });
}

/* ---------- Sammlung ---------- */
export function sammlung(p) {
  const ids = Object.keys(GAESTE), nach = (s) => ids.filter((id) => GAESTE[id].selten === s), gast = (id) => {
    const g = GAESTE[id], frei = istFrei(p, id), da = p.gesehen.includes(id);
    return { key: 's-' + id, bild: () => (da ? gastbild(id) : frei ? M.dunkel(gastbild(id), 0.28) : M.schloss(M.dunkel(gastbild(id), 0.28))), legende: da && istLegende(id), name: da ? g.name : frei ? 'Unbekannt' : 'Gesperrt', text: da ? g.text(g.bonus ?? 0) : frei ? 'Noch nicht getroffen.' : FREISCHALTUNGEN[id].text };
  };
  const faecher = [...['Gewöhnlich', 'Selten', 'Sehr selten', 'Legendär'].map((t, s) => [t, () => nach(s).map(gast)]),
    ['Glanz', () => Object.keys(GLANZ).map((g) => ({ key: 's-' + g, bild: () => gastbild('hexenkessel'), folie: g, name: GLANZ[g].name, text: ['Gast: ' + GLANZ[g].gast, GLANZ[g].karte && 'Karte: ' + GLANZ[g].karte].filter(Boolean) }))], ['Kartenzauber', () => Object.keys(ZAUBER).map((z) => ({ key: 's-' + z, bild: () => karte(9, 'auge', z), name: ZAUBER[z].name, text: ZAUBER[z].text }))]];
  let fach = 0, blatt = 0; const offen = ids.filter((id) => p.gesehen.includes(id)).length;
  ueberlagere((neu) => {
    const alle = faecher[fach][1](), je = 16, blaetter = Math.ceil(alle.length / je), da = alle.slice(blatt * je, (blatt + 1) * je), sp = Math.min(8, Math.max(4, Math.ceil(da.length / (da.length > 8 ? 2 : 1)))), zug = schriftzug('SAMMLUNG', 70, 0.72), klein = da.length > 8;
    return ['sammlung', [...zug.teile, tafel('stand', 196, 74, 114, null, [[`${offen} von ${ids.length} Gästen getroffen`, M.GELB]]), tafel('runs', 1404, 74, 114, null, [[`${p.runs} Runs, ${p.siege === 1 ? '1 Sieg' : p.siege + ' Siege'}, bester Treffer ${zahl(p.besterTreffer)}`, M.HELL]]),
      ...tastenreihe(faecher.map(([t], i) => ['fach-' + i, t, () => { fach = i; blatt = 0; neu(); }, { art: i === fach ? 'haupt' : 'neben', gedrueckt: i === fach }]), 800, 186, 0.82),
      ...da.map((x, i) => { const z = Math.floor(i / sp), n = Math.min(sp, da.length - z * sp), m = (i % sp) - (n - 1) / 2; return { key: x.key, bild: x.bild, folie: x.folie, legende: x.legende, x: 800 + m * (klein ? 184 : 214), y: klein ? 354 + z * 250 : 480, s: klein ? 1.32 : 1.6, rz: -m * 0.012, dicke: 6, verzug: 30 + i * 28, knopf: { name: x.name, klasse: 'fund', tipp: () => tipp(x.name, null, x.text) } }; }),
      ...(blaetter > 1 ? [taste('vor', '‹', 420, 828, () => { blatt--; neu(); }, { w: 34, aus: !blatt }), tafel('blatt', 560, 828, 70, null, [[`${blatt + 1} von ${blaetter}`, M.HELL]]), taste('nach', '›', 700, 828, () => { blatt++; neu(); }, { w: 34, aus: blatt === blaetter - 1 })] : []), zuTaste(blaetter > 1 ? 1010 : 800, 828)], { feuer: zug.feuer }];
  });
}

/* ---------- Hände und Deck ---------- */
function handtafel(l, arten) {
  const p = schild(220, 30 + arten.length * 15, []); M.zeilen(p, ['Hand'], 10, 8, 90, M.ROT); M.zeilen(p, ['Stufe'], 116, 8, 40, M.GRAU); M.zeilen(p, ['Wert'], 176, 8, 40, M.GRAU);
  arten.forEach((a, i) => { const g = grundwert(a, l.stufen[a]), y = 25 + i * 15; if (i % 2 === 0) p.rect(6, y - 2, 208, 14, ['#1a101a'], 0.5); M.zeilen(p, [HAENDE[a].name], 10, y, 80, M.HELL); M.zeilen(p, [String(l.stufen[a])], 134, y, 20, l.stufen[a] > 1 ? M.GELB : M.GRAU); const s = textPix(String(g.seelen), 10, M.GRUEN), f = textPix('× ' + g.fluch, 10, M.ROT); s.auf(p, 176 - s.w, y - 1); f.auf(p, 180, y - 1); });
  return p;
}
function deckbrett(l, imStapel) {
  const p = new Pix(290, 246); FARBEN.forEach((f, z) => {
    const y = z * 60, ks = l.deck.filter((k) => k.farbe === f).sort((a, b) => b.rang - a.rang), schritt = Math.min(18, 216 / Math.max(1, ks.length - 1)); p.rect(2, y + 20, 19, 19, M.NACHT, 0.9); p.muster(KARTENFARBE[f].b, 6, y + 24, [KARTENFARBE[f].r[1], KARTENFARBE[f].r[2], '#ffffff']); M.zeilen(p, [String(ks.length)], 2, y + 42, 19, M.HELL, { mitte: true });
    ks.forEach((k, i) => { const q = foliert(karte(k.rang, k.farbe, k.zauber), k.glanz); (imStapel && !imStapel.has(k.id) ? M.dunkel(q, 0.32) : q).auf(p, Math.round(26 + i * schritt), y); });
  }); return p;
}
export function buch(l) {
  const imStapel = l.kampf && l.phase === 'kampf' ? new Set([...l.kampf.stapel, ...l.kampf.hand.filter((k) => l.kampf.verdeckt.includes(k.id))].map((k) => k.id)) : null, arten = [...ARTEN].reverse().filter((a) => a !== 'fuenfling' || l.gespielt[a]), kopf = imStapel ? `Noch im Stapel: ${imStapel.size} von ${l.deck.length}` : `Dein Deck: ${l.deck.length} Karten`;
  ueberlagere(() => ['buch', [{ key: 'haende', bild: () => handtafel(l, arten), x: 330, y: 390, s: 0.9, dicke: 7, starr: true, von: { x: -500, y: 390, ry: -1 } }, tafel('kopf', 1110, 58, 250, kopf, [], M.GELB, { von: { y: -160, ry: 0 } }), { key: 'deck', bild: () => deckbrett(l, imStapel), x: 1130, y: 480, dicke: 4, starr: true, von: { x: 2100, y: 470, ry: 1 } },
    ...l.erbe.map((e, i) => ({ key: 'e-' + e, bild: () => erbstueck(e), x: 84 + i * 92, y: 716, s: 0.62, knopf: { name: ERBE[e].name, tipp: () => tipp(ERBE[e].name, 'Erbstück', ERBE[e].text) } })), zuTaste(330, 846)],
  { vorlesen: [h('table', {}, arten.map((a) => { const g = grundwert(a, l.stufen[a]); return h('tr', {}, h('th', {}, HAENDE[a].name), h('td', {}, `Stufe ${l.stufen[a]}`), h('td', {}, `${g.seelen} × ${g.fluch}`), h('td', {}, `${l.gespielt[a]}-mal gespielt`)); })), h('p', {}, kopf), ...FARBEN.map((f) => h('p', {}, `${FARBNAME[f]}: ${l.deck.filter((k) => k.farbe === f && (!imStapel || imStapel.has(k.id))).map((k) => k.rang).join(', ')}`))] }]);
}

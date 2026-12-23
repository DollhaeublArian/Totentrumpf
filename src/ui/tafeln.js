import { $, h, zahl, muenzen } from './dom.js';
import * as S from '../core/lauf.ts';
import { ARTEN, HAENDE, grundwert } from '../core/haende.ts';
import { FARBEN } from '../core/typen.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, FLUECHE } from '../inhalt/gegner.ts';
import { ERBE, FARBNAME, PAECKCHEN, PFAENDER, RITUALE } from '../inhalt/waren.ts';
import { DECKS, GRADE } from '../inhalt/decks.ts';
import { FREISCHALTUNGEN } from '../inhalt/freischaltungen.ts';
import { istFrei } from '../core/profil.ts';
import { vorbild } from '../core/wertung.ts';
import { erbstueck, paeckchen, ritual, seite } from '../bild/gaeste.js';
import { brustbild, deckbild } from '../bild/gegner.js';
import { karte } from '../bild/bilder.js';
import { klang, rauschen } from './ton.js';
import { folienbild, gastbild, istLegende } from './glanz.js';
import { GLANZ, ZAUBER } from '../inhalt/glanz.ts';

const bild = (p, name, glanz, legende) => { const c = folienbild(p, glanz, legende); c.setAttribute('role', 'img'); c.setAttribute('aria-label', name); return c; };
const SELTEN = ['gewöhnlich', 'selten', 'sehr selten', 'legendär'];
const gastfigur = (id, glanz) => bild(gastbild(id), GAESTE[id].name, glanz, istLegende(id));
export const glanzzeile = (glanz, was = 'gast') => glanz && h('p', { class: 'glanz ' + glanz }, `${GLANZ[glanz].name}: ${GLANZ[glanz][was]}`);
/** Zauber und Glanz einer Karte in Worten */
export const kartentext = (k) => [k.zauber && h('p', {}, `${ZAUBER[k.zauber].name}: ${ZAUBER[k.zauber].text}` + (k.zauber === 'brennend' && k.glut ? ` Noch ${k.glut}.` : '')), glanzzeile(k.glanz, 'karte')].filter(Boolean);
const kartenfigur = (k) => bild(karte(k.rang, k.farbe, k.zauber), `${FARBNAME[k.farbe]} ${k.rang}`, k.glanz);
export const fluchText = (l, g) => FLUECHE[g.fluch].text.replace('{x}', S.fluchZiel(l, g));
const ritualText = (id, ziel) => RITUALE[id].text.replace(': {x}', ziel ? ': ' + FARBNAME[ziel] : '');
function tafel(art, ...inhalt) { const t = $('tafel'); t.className = art; t.replaceChildren(...inhalt.filter(Boolean)); t.hidden = false; t.scrollTop = 0; }
export const zu = () => { $('tafel').hidden = true; $('tafel').className = ''; $('tafel').replaceChildren(); };

/** Beschreibung eines Gastes am Tisch; die Doppelgängerin verrät, wen sie gerade nachahmt */
export const gasttext = (l, g) => GAESTE[g.id].text(g.bonus) + (g.id === 'doppelgaengerin' && vorbild(l) ? ` Jetzt: ${GAESTE[vorbild(l).id].name}.` : '');
export const freiName = (id) => (id in GAESTE ? `Neuer Gast: ${GAESTE[id].name}` : `Neues Deck: ${DECKS[id].name}`);

/** Deck, Stufe und Seed wählen */
export function startwahl(p, w, laufend, { beginnen, zurueck }) {
  const deck = (id) => { const d = DECKS[id], frei = istFrei(p, id), best = p.deckGrad[id];
    return h('button', { class: 'deck', disabled: !frei, 'aria-pressed': String(id === w.deck), onclick: () => { w.deck = id; klang(420, 0.05, 0.08, 'square'); neu(); } }, bild(deckbild(d), ''), h('b', {}, d.name), h('span', {}, frei ? d.text : `Gesperrt. ${FREISCHALTUNGEN[id].text}`), best && h('i', {}, `Geschafft bis ${GRADE[best - 1].name}`)); };
  const stufe = (g, i) => h('button', { class: 'stufe', disabled: i >= p.grad, 'aria-pressed': String(i + 1 === w.grad), onclick: () => { w.grad = i + 1; klang(330 + i * 40, 0.05, 0.08, 'square'); neu(); } }, g.name);
  const seed = h('input', { type: 'text', inputmode: 'numeric', maxlength: 10, placeholder: 'Zufall', value: w.saat, oninput: (e) => { w.saat = e.target.value = e.target.value.replace(/\D/g, ''); } });
  const neu = () => { const o = $('tafel').scrollTop; startwahl(p, w, laufend, { beginnen, zurueck }); $('tafel').scrollTop = o; };
  tafel('start', h('header', {}, h('h2', {}, 'Neuer Run'), h('button', { onclick: zurueck }, 'Zurück'), h('button', { class: 'haupt', onclick: beginnen }, 'Los geht’s')), laufend && h('p', { class: 'hinweis' }, `Dein laufender Run (Nacht ${laufend.nacht}) wird damit ersetzt.`),
    h('div', { class: 'decks' }, Object.keys(DECKS).map(deck)), h('h3', {}, 'Schwierigkeit'), h('div', { class: 'reihe' }, GRADE.map(stufe)), h('ul', {}, GRADE.slice(0, w.grad).map((g) => h('li', {}, g.text))), p.grad < GRADE.length && h('p', { class: 'hinweis' }, `Gewinne auf ${GRADE[p.grad - 1].name}, um ${GRADE[p.grad].name} freizuschalten.`), h('label', { class: 'seed' }, 'Seed', seed));
}

export function auswahl(l, { kaempfen, ueberspringen }) {
  const tuer = (g, i) => {
    const f = FIGUREN[g.figur], jetzt = i === l.tor, vorbei = i < l.tor, p = i < 2 && PFAENDER[l.pfaender[i]];
    return h('article', { class: `tuer ${jetzt ? 'jetzt' : vorbei ? 'vorbei' : ''} ${i === 2 ? 'herr' : ''}` },
      h('h3', {}, f.name), bild(brustbild(f), f.name), h('p', { class: 'leben' }, zahl(g.leben), h('small', {}, ' Leben')),
      h('p', {}, `Beute: ${muenzen(S.preisgeld(l, i))}`), [g.fluch, g.zweit].filter(Boolean).map((f) => h('p', { class: 'fluch' }, h('b', {}, FLUECHE[f].name), fluchText(l, { ...g, fluch: f }))),
      vorbei && h('p', { class: 'marke' }, 'Vorbei'),
      jetzt && h('button', { class: 'haupt', onclick: kaempfen }, 'Hinsetzen'),
      p && !vorbei && h('div', { class: 'pfand' }, h('b', {}, `Pfand: ${p.name}`), p.text, jetzt && h('button', { onclick: ueberspringen }, 'Überspringen')));
  };
  tafel('auswahl', h('h2', {}, l.nacht > S.NAECHTE ? `Nacht ${l.nacht}, endlos` : `Nacht ${l.nacht} von ${S.NAECHTE}`), h('p', {}, 'Wer überspringt, bekommt das Pfand, aber keine Beute und keinen Laden. Der Hausherr lässt sich nicht überspringen.'),
    l.aktiv.length > 0 && h('p', { class: 'aktiv' }, 'Eingelöst wird noch: ', l.aktiv.map((p) => PFAENDER[p].name).join(', ')), h('div', { class: 'tueren' }, l.gegner.map(tuer)));
  const reihe = $('tafel').querySelector('.tueren'); reihe.scrollLeft = (reihe.scrollWidth / 3) * l.tor;
}

export function beute(l, weiter) {
  const b = l.beute, z = [['Sieg', b.sieg], [`Übrige Hände (${b.haende})`, b.haende], ['Zinsen (1 je 4 Münzen)', b.zinsen], ['Gäste', b.gaeste]].filter(([, n]) => n), summe = b.sieg + b.haende + b.zinsen + b.gaeste;
  tafel('beute', h('h2', {}, 'Beute'), h('dl', {}, z.flatMap(([t, n], i) => [h('dt', { style: `--i:${i}` }, t), h('dd', { style: `--i:${i}` }, '+' + n)])), h('button', { class: 'haupt', onclick: weiter }, `${muenzen(summe)} einstreichen`));
  z.forEach((_, i) => klang(330 * 1.19 ** i, 0.16, 0.12, 'triangle', 0.2 + i * 0.22));
}

function gastreihe(l, tun) {
  const frei = S.plaetze(l) - l.gaeste.length;
  return h('section', { class: 'gaeste' }, h('h3', {}, `Deine Gäste (${l.gaeste.length} von ${S.plaetze(l)}), sie wirken von links nach rechts`), h('div', { class: 'waren' },
    l.gaeste.map((g, i) => { const d = GAESTE[g.id]; return h('article', { class: 'ware klein' }, gastfigur(g.id, g.glanz), h('b', {}, d.name), h('div', {}, h('p', {}, gasttext(l, g)), glanzzeile(g.glanz)),
      h('div', { class: 'reihe' }, h('button', { 'aria-label': `${d.name} nach links`, disabled: i === 0, onclick: () => tun((x) => S.verschieben(x, i, -1)) }, '‹'), h('button', { onclick: () => tun((x) => S.verkaufen(x, i)) }, `Verkaufen: ${g.wert}`), h('button', { 'aria-label': `${d.name} nach rechts`, disabled: i === l.gaeste.length - 1, onclick: () => tun((x) => S.verschieben(x, i, 1)) }, '›'))); }),
    frei > 0 && h('p', { class: 'frei' }, frei === 1 ? 'Ein Stuhl ist frei.' : `${frei} Stühle sind frei.`)));
}
/** Baut die Karte einer Ware; nimm(i) führt die Wahl aus */
const warenkarte = (l, nimm, knopf) => (w, i) => {
  const grund = S.kaufbar(l, w), kauf = h('button', { class: 'haupt', disabled: !!grund, onclick: () => { klang(520, 0.12, 0.12); nimm(i); } }, knopf(w)), hin = grund && w.art === 'gast' && h('small', { class: 'grund' }, grund);
  if (w.art === 'karte') { const k = w.karte; return h('article', { class: 'ware spielkarte', style: `--i:${i}` }, kartenfigur(k), h('div', {}, k.zauber || k.glanz ? kartentext(k) : h('p', {}, 'Ohne Zauber')), kauf); }
  if (w.art === 'gast') { const g = GAESTE[w.id]; return h('article', { class: 'ware' + (g.selten === 3 ? ' legende' : ''), style: `--i:${i}` }, gastfigur(w.id, w.glanz), h('b', {}, g.name), h('small', {}, 'Gast, ' + SELTEN[g.selten]), h('div', {}, h('p', {}, g.text(g.bonus ?? 0)), glanzzeile(w.glanz)), hin, kauf); }
  if (w.art === 'seite') { const s = l.stufen[w.id], a = grundwert(w.id, s), n = grundwert(w.id, s + 1); return h('article', { class: 'ware', style: `--i:${i}` }, bild(seite(ARTEN.indexOf(w.id)), 'Buchseite'), h('b', {}, HAENDE[w.id].name), h('small', {}, `Buchseite, Stufe ${s} auf ${s + 1}`), h('p', {}, `${a.seelen} × ${a.fluch} wird ${n.seelen} × ${n.fluch}.`), kauf); }
  const r = RITUALE[w.id]; return h('article', { class: 'ware', style: `--i:${i}` }, bild(ritual(r.tat), r.name), h('b', {}, r.name), h('small', {}, 'Ritual'), h('p', {}, ritualText(w.id)), grund && w.id === 'weihe' && h('small', { class: 'grund' }, grund), kauf);
  };
/** tun(fn) führt eine Änderung aus, speichert und zeichnet neu */
export function laden(l, tun, verlassen) {
  const d = l.laden, oben = $('tafel').className === 'laden' ? $('tafel').scrollTop : 0;
  if (d.ritual) return ritualwahl(l, tun);
  if (d.offen) return packwahl(l, tun);
  const ware = warenkarte(l, (i) => tun((x) => S.kaufen(x, i)), (w) => (w.preis ? muenzen(w.preis) : 'Gratis'));
  const e = d.erbstueck, mp = S.mischpreis(l);
  tafel('laden', h('header', {}, h('h2', {}, 'Der Hausierer'), h('p', { class: 'geld' }, muenzen(l.muenzen)), h('button', { disabled: l.muenzen < mp, onclick: () => { klang(240, 0.1, 0.12, 'square'); tun(S.neuMischen); } }, mp ? `Neu mischen: ${mp}` : 'Neu mischen: gratis'), h('button', { class: 'haupt', onclick: verlassen }, 'Weiter')),
    h('div', { class: 'waren' }, d.waren.map(ware), !d.waren.length && h('p', { class: 'frei' }, 'Ausverkauft. Misch neu oder geh weiter.'), d.paeckchen.map((id, i) => { const p = PAECKCHEN[id], preis = S.packpreis(l, id); return h('article', { class: 'ware pack' }, bild(paeckchen(id), p.name), h('b', {}, p.name), h('small', {}, 'Päckchen'), h('p', {}, p.text), h('button', { class: 'haupt', disabled: l.muenzen < preis, onclick: () => tun((x) => S.paeckchenOeffnen(x, i)) }, muenzen(preis))); }), e && h('article', { class: 'ware erbe' }, bild(erbstueck(e), ERBE[e].name), h('b', {}, ERBE[e].name), h('small', {}, 'Erbstück, gilt den ganzen Run'), h('p', {}, ERBE[e].text), h('button', { class: 'haupt', disabled: l.muenzen < S.erbpreis(l), onclick: () => { klang(392, 0.3, 0.14); tun(S.erbstueckKaufen); } }, muenzen(S.erbpreis(l))))), gastreihe(l, tun));
  $('tafel').scrollTop = oben;
}
function packwahl(l, tun) {
  const o = l.laden.offen, p = PAECKCHEN[o.id], frisch = !$('tafel').className.startsWith('paeckchen');
  tafel('paeckchen' + (frisch ? ' frisch' : ''), h('header', {}, bild(paeckchen(o.id), p.name), h('h2', {}, p.name), h('p', { class: 'geld' }, `Noch ${o.nimmt} wählen`), h('button', { onclick: () => tun(S.paeckchenSchliessen) }, 'Rest liegen lassen')),
    h('div', { class: 'waren' }, o.waren.map(warenkarte(l, (i) => tun((x) => S.paeckchenNehmen(x, i)), () => 'Nehmen'))), p.art === 'gast' && gastreihe(l, tun));
  if (frisch) { rauschen(0.4, 0.2, 700); klang(90, 0.5, 0.2, 'sawtooth', 0, 180); o.waren.forEach((_, i) => klang(330 * 1.12 ** i, 0.18, 0.13, 'triangle', 0.55 + i * 0.14)); }
}
function ritualwahl(l, tun) {
  const r = l.laden.ritual, def = RITUALE[r.id], an = new Set(), los = h('button', { class: 'haupt', onclick: () => { klang(110, 0.6, 0.2, 'sawtooth', 0, 55); tun((x) => S.ritualVollziehen(x, [...an])); } }, 'Ohne Wirkung schließen');
  const karten = r.karten.map((k) => { const b = h('button', { class: 'wahlkarte', 'aria-pressed': 'false', onclick: () => { if (an.has(k.id)) an.delete(k.id); else if (an.size < def.max) an.add(k.id); b.setAttribute('aria-pressed', an.has(k.id)); los.textContent = an.size ? `${def.name} vollziehen` : 'Ohne Wirkung schließen'; klang(420, 0.05, 0.08, 'square'); } }, kartenfigur(k)); return b; });
  tafel('ritual', h('h2', {}, def.name), h('p', {}, ritualText(r.id, r.ziel)), h('div', { class: 'reihe karten' }, karten), los);
}

export function ende(l, neues, { neu, endlos, titelseite }) {
  const sieg = l.phase === 'gewonnen', g = l.gegner[l.tor], lieb = S.meistgespielt(l);
  tafel('ende ' + (sieg ? 'sieg' : ''), h('h2', {}, sieg ? 'Das Haus gehört dir' : `${FIGUREN[g.figur].name} hat gewonnen`), h('p', {}, sieg ? 'Du hast alle acht Nächte überstanden.' : `Es fehlten ${zahl(l.kampf.leben)} von ${zahl(l.kampf.max)} Leben.`),
    h('dl', {}, h('dt', {}, 'Erreicht'), h('dd', {}, `Nacht ${l.nacht}`), h('dt', {}, 'Deck und Stufe'), h('dd', {}, `${DECKS[l.deckart].name}, ${GRADE[l.grad - 1].name}`), h('dt', {}, 'Bester Treffer'), h('dd', {}, zahl(l.besterTreffer)), h('dt', {}, 'Lieblingshand'), h('dd', {}, `${HAENDE[lieb].name}, ${l.gespielt[lieb]}-mal`), h('dt', {}, 'Übersprungen'), h('dd', {}, String(l.uebersprungen)), h('dt', {}, 'Seed'), h('dd', {}, String(l.saat))), neues.length > 0 && h('ul', { class: 'neues' }, neues.map((t) => h('li', {}, t))),
    h('div', { class: 'reihe' }, sieg && h('button', { class: 'haupt', onclick: endlos }, 'Endlos weiterspielen'), h('button', { class: sieg ? '' : 'haupt', onclick: neu }, 'Neuer Run'), h('button', { onclick: titelseite }, 'Zum Titel')));
}

/* Dialoge */
export function dialog(name, ...inhalt) { const d = $('dialog'); d.className = ''; d.replaceChildren(h('form', { method: 'dialog' }, h('h2', { id: 'dtitel' }, name), ...inhalt.filter(Boolean), h('button', { class: 'haupt' }, 'Schließen'))); if (!d.open) d.showModal(); d.scrollTop = 0; }
export function buch(l) {
  const imStapel = l.kampf && l.phase === 'kampf' ? new Set([...l.kampf.stapel, ...l.kampf.hand.filter((k) => l.kampf.verdeckt.includes(k.id))].map((k) => k.id)) : null, R = { 11: 'B', 12: 'D', 13: 'K', 14: 'A' };
  dialog('Hände und Deck', h('table', {}, h('thead', {}, h('tr', {}, ['Hand', 'Stufe', 'Seelen × Fluch', 'Gespielt'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, [...ARTEN].reverse().filter((a) => a !== 'fuenfling' || l.gespielt[a]).map((a) => { const g = grundwert(a, l.stufen[a]); return h('tr', {}, h('td', {}, HAENDE[a].name), h('td', {}, String(l.stufen[a])), h('td', {}, `${g.seelen} × ${g.fluch}`), h('td', {}, String(l.gespielt[a]))); }))),
    h('h3', {}, imStapel ? `Noch im Stapel: ${imStapel.size} von ${l.deck.length}` : `Dein Deck: ${l.deck.length} Karten`), FARBEN.map((f) => h('p', { class: 'deckreihe ' + f }, h('b', {}, FARBNAME[f]), l.deck.filter((k) => k.farbe === f).sort((a, b) => b.rang - a.rang).map((k) => h('span', { class: (imStapel && !imStapel.has(k.id) ? 'weg ' : '') + (k.zauber ?? '') + (k.glanz ? ' glanz ' + k.glanz : '') }, R[k.rang] ?? String(k.rang))))),
    l.erbe.length > 0 && h('div', {}, h('h3', {}, 'Erbstücke'), l.erbe.map((e) => h('p', {}, h('b', {}, ERBE[e].name + ': '), ERBE[e].text))));
}
export function sammlung(p) {
  const ids = Object.keys(GAESTE), offen = ids.filter((id) => p.gesehen.includes(id)).length;
  const gast = (id) => { const g = GAESTE[id], frei = istFrei(p, id), da = p.gesehen.includes(id); return h('article', { class: 'ware klein' + (da ? '' : ' dunkel') + (g.selten === 3 ? ' legende' : '') }, bild(gastbild(id), da ? g.name : 'Unbekannter Gast', null, da && istLegende(id)), h('b', {}, da ? g.name : frei ? 'Unbekannt' : 'Gesperrt'), h('p', {}, da ? g.text(g.bonus ?? 0) : frei ? 'Noch nicht getroffen.' : FREISCHALTUNGEN[id].text)); };
  dialog('Sammlung', h('p', {}, `${p.runs} Runs, ${p.siege === 1 ? '1 Sieg' : p.siege + ' Siege'}. Weiteste Nacht: ${p.besteNacht || 'noch keine'}. Bester Treffer: ${zahl(p.besterTreffer)}.`), h('h3', {}, `Gäste: ${offen} von ${ids.length} getroffen`), SELTEN.flatMap((s, i) => [h('h3', {}, s[0].toUpperCase() + s.slice(1)), h('div', { class: 'waren' }, ids.filter((id) => GAESTE[id].selten === i).map(gast))]), h('h3', {}, 'Glanz'), h('div', { class: 'waren' }, Object.keys(GLANZ).map((g) => h('article', { class: 'ware klein' }, bild(gastbild('hexenkessel'), GLANZ[g].name, g), h('b', {}, GLANZ[g].name), h('div', {}, h('p', {}, 'Gast: ' + GLANZ[g].gast), GLANZ[g].karte && h('p', {}, 'Karte: ' + GLANZ[g].karte)))), ), h('h3', {}, 'Kartenzauber'), h('div', { class: 'waren' }, Object.keys(ZAUBER).map((z) => h('article', { class: 'ware klein' }, bild(karte(9, 'auge', z), ZAUBER[z].name), h('b', {}, ZAUBER[z].name), h('p', {}, ZAUBER[z].text)))));
  $('dialog').className = 'breit';
}
export function regeln() {
  dialog('So geht’s', h('ol', {}, ['Dir gegenüber sitzt jemand. Bring seine Lebenskraft auf 0, bevor dir die Hände ausgehen.', 'Wähle 1 bis 5 Karten und spiel sie aus. Je besser die Pokerhand, desto mehr Seelen und Fluch. Schaden ist Seelen mal Fluch.', 'Schlechte Karten kannst du abwerfen und bekommst neue.', 'Gäste an deiner Seite verstärken jede Hand. Sie wirken von links nach rechts, ihre Reihenfolge macht also einen Unterschied. Tipp sie an, um sie zu verschieben.', 'Jede Nacht hat drei Gegner. Die ersten zwei darfst du gegen ein Pfand überspringen. Der dritte ist ein Hausherr und legt einen Fluch auf dich.', 'Mit der Beute kaufst du beim Hausierer ein. Päckchen zeigen dir mehrere Dinge, von denen du dir etwas aussuchst. Wer Münzen aufhebt, bekommt Zinsen.', 'Manche Gäste und Karten tragen einen Glanz, der sie zusätzlich verstärkt. Was jeder bewirkt, steht in der Sammlung.', 'Wer Aufgaben erfüllt, schaltet neue Gäste und Decks frei. Ein Sieg öffnet die nächste Schwierigkeit.'].map((t) => h('li', {}, t))));
}

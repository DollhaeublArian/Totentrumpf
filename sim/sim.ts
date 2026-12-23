/** Spielt viele Runs mit einem einfachen Bot und zeigt, wo er stirbt. Aufruf: npm run sim -- [Runs] [klug|ohneGaeste|skip] [Deck] [Stufe] [erster Seed] */
import * as S from '../src/core/lauf.ts';
import { werte } from '../src/core/wertung.ts';
import { erkenne } from '../src/core/haende.ts';
import { GAESTE } from '../src/inhalt/gaeste.ts';
import type { Glanz, Karte, Lauf } from '../src/core/typen.ts';

type Ding = { id: string; glanz?: Glanz };
type Art = 'klug' | 'ohneGaeste' | 'skip';
function* teilmengen(a: Karte[]): Generator<Karte[]> { for (let m = 1; m < 1 << a.length; m++) { const t = a.filter((_, i) => m & (1 << i)); if (t.length <= 5) yield t; } }
function besteHand(l: Lauf): { ids: number[]; p: number } {
  const k = l.kampf!; let b = { ids: [] as number[], p: -1 };
  for (const t of teilmengen(k.hand.filter((x) => !k.gebunden.includes(x.id)))) { const w = werte(l, t), p = w.gesperrt || w.heilt ? 0 : w.punkte; if (p > b.p) b = { ids: t.map((x) => x.id), p }; }
  return b;
}
function wegwerfen(l: Lauf): number[] { // hält Paare oder die häufigste Farbe
  const h = l.kampf!.hand.filter((x) => !l.kampf!.gebunden.includes(x.id)), f = new Map<string, number>(), r = new Map<number, number>();
  for (const k of h) { f.set(k.farbe, (f.get(k.farbe) ?? 0) + 1); r.set(k.rang, (r.get(k.rang) ?? 0) + 1); }
  const [farbe, n] = [...f].sort((a, b) => b[1] - a[1])[0], halten = n >= 4 ? (k: Karte) => k.farbe === farbe : (k: Karte) => r.get(k.rang)! > 1;
  return h.filter((k) => !halten(k)).sort((a, b) => a.rang - b.rang).slice(0, 5).map((k) => k.id);
}
/** Mittlere beste Hand aus 3 festen Probehänden mit diesen Gästen */
function staerke(l: Lauf, gaeste: Lauf['gaeste']): number {
  let summe = 0;
  for (let n = 0; n < 3; n++) {
    const hand = Array.from({ length: 7 }, (_, i) => l.deck[(n * 17 + i * (11 + n * 2) + l.nacht) % l.deck.length]);
    const x: Lauf = { ...l, gaeste, kampf: { leben: 60, max: 100, haende: 3, abwuerfe: 2, zuege: 1, gezogen: 8, stapel: [], hand, verdeckt: [], gebunden: [], arten: ['hoch'], flueche: [], fluchAb: 0, abgeworfen: 0 } };
    summe += besteHand(x).p;
  }
  return summe;
}
const neuerGast = ({ id, glanz }: Ding) => ({ id, wert: 2, bonus: GAESTE[id].bonus ?? 0, glanz });
/** Faktor, um den ein Gast den Tisch stärkt; wachsende und zahlende Gäste bekommen früh einen Aufschlag */
function gewinn(l: Lauf, w: Ding): number {
  const v = staerke(l, l.gaeste) || 1, g = GAESTE[w.id], auf = l.nacht < 5 && (g.bonus === 0 || g.sieg || g.plus) ? 1.25 : 1;
  return (staerke(l, [...l.gaeste, neuerGast(w)]) / v) * auf;
}
/** Bester Platz: feste Boni nach links, Multiplikatoren nach rechts */
const mal = (id: string) => Number(/×/.test(GAESTE[id].text(1)));
const ordnen = (l: Lauf) => l.gaeste.sort((a, b) => mal(a.id) - mal(b.id));
/** Verkauft den schwächsten Gast, wenn der neue klar mehr bringt */
function platzMachen(l: Lauf, neu: Ding): boolean {
  if (l.gaeste.length < S.plaetze(l)) return true;
  const jetzt = staerke(l, l.gaeste) || 1, ohne = l.gaeste.map((_, i) => staerke(l, [...l.gaeste.filter((_, j) => j !== i), neuerGast(neu)])), i = ohne.indexOf(Math.max(...ohne));
  if (ohne[i] < jetzt * 1.2) return false;
  S.verkaufen(l, i); return true;
}
function einkaufen(l: Lauf, art: Art) {
  for (let n = 0; n < 14 || l.laden!.ritual || l.laden!.offen; n++) {
    const d = l.laden!;
    if (d.offen && !d.ritual) { // Seite der Lieblingshand, sonst das Seltenste oder Höchste
      const gut = (w: (typeof d.offen.waren)[number]) => (w.art === 'gast' ? gewinn(l, w) : w.art === 'seite' ? Number(w.id === S.meistgespielt(l)) : w.art === 'karte' ? w.karte!.rang + (w.karte!.zauber ? 20 : 0) : Number(w.id === 'besessen'));
      const j = d.offen.waren.map((w, i) => [i, S.kaufbar(l, w) ? -1 : gut(w)]).sort((a, b) => b[1] - a[1])[0]; if (j && j[1] >= 0) S.paeckchenNehmen(l, j[0]); else S.paeckchenSchliessen(l); continue;
    } if (d.ritual) { const r = d.ritual.karten.sort((a, b) => a.rang - b.rang); S.ritualVollziehen(l, (d.ritual.id === 'verbrennen' ? r.slice(0, 2) : r.slice(-1)).map((k) => k.id)); continue; }
    const wichtig = S.meistgespielt(l);
    const i = d.waren.findIndex((w) => !S.kaufbar(l, w) && (w.art === 'gast' ? art !== 'ohneGaeste' && gewinn(l, w) > 1.08 : w.art === 'seite' ? w.id === wichtig || l.muenzen > 14 : l.muenzen > 10));
    if (i >= 0) { S.kaufen(l, i); ordnen(l); continue; }
    const pk = d.paeckchen.findIndex((id) => l.muenzen >= S.packpreis(l, id) + 3 && (/sarg|gruft/.test(id) ? art !== 'ohneGaeste' && l.gaeste.length < S.plaetze(l) : /buch|waelzer/.test(id) || l.muenzen > 14)); if (pk >= 0) { S.paeckchenOeffnen(l, pk); continue; }
    if (d.erbstueck && l.muenzen >= S.erbpreis(l) + 4) { S.erbstueckKaufen(l); continue; }
    if (l.gaeste.length >= S.plaetze(l)) { const w = d.waren.find((x) => x.art === 'gast' && l.muenzen >= x.preis); if (w && platzMachen(l, w)) continue; }
    if (l.muenzen >= 20 + S.mischpreis(l)) { S.neuMischen(l); continue; }
    break;
  }
  S.ladenVerlassen(l);
}
export function spiele(saat: number, art: Art, deck = 'alt', grad = 1): Lauf {
  const l = S.neuerLauf(saat, { deck, grad });
  while (l.phase !== 'verloren' && l.phase !== 'gewonnen') {
    if (l.phase === 'auswahl') { if (art === 'skip' && l.tor < 2 && l.nacht > 1) S.ueberspringen(l); else S.kaempfen(l); }
    else if (l.phase === 'kampf') { const k = l.kampf!, b = besteHand(l), w = wegwerfen(l); if (b.p < k.leben && b.p * k.haende < k.leben * 1.15 && k.abwuerfe && w.length && l.muenzen >= S.abwurfkosten(l) && erkenne(k.hand.filter((x) => b.ids.includes(x.id))).art !== 'fullhouse') S.abwerfen(l, w); else S.ausspielen(l, b.ids); }
    else if (l.phase === 'beute') S.einstreichen(l); else einkaufen(l, art);
  }
  return l;
}
const runs = Number(process.argv[2]) || 150, nur = process.argv[3], deck = process.argv[4] ?? 'alt', grad = Number(process.argv[5]) || 1, ab = Number(process.argv[6]) || 0;
for (const art of (['klug', 'ohneGaeste', 'skip'] as Art[]).filter((a) => !nur || a === nur)) {
  const e = Array.from({ length: runs }, (_, i) => spiele((i + ab) * 7919 + 1, art, deck, grad)), tot = Array(9).fill(0), fluch = new Map<string, number>();
  for (const l of e) { if (l.phase === 'gewonnen') tot[8]++; else { tot[l.nacht - 1]++; if (l.tor === 2) fluch.set(l.gegner[2].fluch!, (fluch.get(l.gegner[2].fluch!) ?? 0) + 1); } }
  console.log(`${art} ${deck} Stufe ${grad}`.padEnd(26), 'Siege', ((tot[8] / runs) * 100).toFixed(0) + ' %', '| gestorben in Nacht 1–8:', tot.slice(0, 8).join(' '), '| Tod durch', [...fluch].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
  if (art === 'klug') { const q = new Map<string, [number, number]>(); for (const l of e) for (const g of l.gaeste) { const v = q.get(g.id) ?? [0, 0]; v[0]++; v[1] += l.nacht; q.set(g.id, v); } console.log('  Gäste (mittlere Endnacht):', [...q].sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([k, [n, s]]) => `${k} ${(s / n).toFixed(1)}`).join(', ')); }
}

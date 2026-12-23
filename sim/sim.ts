/** Spielt viele Runs mit einem einfachen Bot und zeigt, wo er stirbt. Aufruf: npm run sim -- [Runs] [klug|ohneGaeste|skip] */
import * as S from '../src/core/lauf.ts';
import { werte } from '../src/core/wertung.ts';
import { erkenne } from '../src/core/haende.ts';
import { GAESTE } from '../src/inhalt/gaeste.ts';
import type { Karte, Lauf } from '../src/core/typen.ts';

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
function einkaufen(l: Lauf, art: Art) {
  for (let n = 0; n < 12 || l.laden!.ritual; n++) {
    const d = l.laden!; if (d.ritual) { const r = d.ritual.karten.sort((a, b) => a.rang - b.rang); S.ritualVollziehen(l, (d.ritual.id === 'verbrennen' ? r.slice(0, 2) : r.slice(-1)).map((k) => k.id)); continue; }
    const wichtig = S.meistgespielt(l);
    const i = d.waren.findIndex((w) => !S.kaufbar(l, w) && (w.art === 'gast' ? art !== 'ohneGaeste' : w.art === 'seite' ? w.id === wichtig || l.muenzen > 14 : l.muenzen > 10));
    if (i >= 0) { S.kaufen(l, i); l.gaeste.sort((a, b) => Number(!!GAESTE[a.id].hand && GAESTE[a.id].selten > 0) - Number(!!GAESTE[b.id].hand && GAESTE[b.id].selten > 0)); continue; }
    if (d.erbstueck && l.muenzen >= S.erbpreis(l) + 4) { S.erbstueckKaufen(l); continue; }
    if (l.gaeste.length >= S.plaetze(l) && l.muenzen > 16 && d.waren.some((w) => w.art === 'gast' && GAESTE[w.id].selten > 0)) { const j = l.gaeste.findIndex((g) => GAESTE[g.id].selten === 0); if (j >= 0) { S.verkaufen(l, j); continue; } }
    if (l.muenzen >= 20 + S.mischpreis(l)) { S.neuMischen(l); continue; }
    break;
  }
  S.ladenVerlassen(l);
}
export function spiele(saat: number, art: Art): Lauf {
  const l = S.neuerLauf(saat);
  while (l.phase !== 'verloren' && l.phase !== 'gewonnen') {
    if (l.phase === 'auswahl') { if (art === 'skip' && l.tor < 2 && l.nacht > 1) S.ueberspringen(l); else S.kaempfen(l); }
    else if (l.phase === 'kampf') { const k = l.kampf!, b = besteHand(l), w = wegwerfen(l); if (b.p < k.leben && b.p * k.haende < k.leben * 1.15 && k.abwuerfe && w.length && l.muenzen >= S.abwurfkosten(l) && erkenne(k.hand.filter((x) => b.ids.includes(x.id))).art !== 'fullhouse') S.abwerfen(l, w); else S.ausspielen(l, b.ids); }
    else if (l.phase === 'beute') S.einstreichen(l); else einkaufen(l, art);
  }
  return l;
}
const runs = Number(process.argv[2]) || 150, nur = process.argv[3];
for (const art of (['klug', 'ohneGaeste', 'skip'] as Art[]).filter((a) => !nur || a === nur)) {
  const e = Array.from({ length: runs }, (_, i) => spiele(i * 7919 + 1, art)), tot = Array(9).fill(0), fluch = new Map<string, number>();
  for (const l of e) { if (l.phase === 'gewonnen') tot[8]++; else { tot[l.nacht - 1]++; if (l.tor === 2) fluch.set(l.gegner[2].fluch!, (fluch.get(l.gegner[2].fluch!) ?? 0) + 1); } }
  console.log(art.padEnd(11), 'Siege', ((tot[8] / runs) * 100).toFixed(0) + ' %', '| gestorben in Nacht 1–8:', tot.slice(0, 8).join(' '), '| Tod durch', [...fluch].sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
  if (art === 'klug') { const q = new Map<string, [number, number]>(); for (const l of e) for (const g of l.gaeste) { const v = q.get(g.id) ?? [0, 0]; v[0]++; v[1] += l.nacht; q.set(g.id, v); } console.log('  Gäste (mittlere Endnacht):', [...q].sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).map(([k, [n, s]]) => `${k} ${(s / n).toFixed(1)}`).join(', ')); }
}

import type { FluchId, HandArt, Karte, Lauf } from './typen.ts';
import { erkenne, grundwert, kartenwert } from './haende.ts';
import { GAESTE, type Umstand, type Wirkung } from '../inhalt/gaeste.ts';
import { plaetze } from './regeln.ts';

/** Ein Schritt der Wertung. Die Oberfläche spielt diese Liste nur ab. */
export interface Ereignis extends Wirkung { karte?: number; gast?: number; nochmal?: boolean; standSeelen: number; standFluch: number }
export interface Wertung { art: HandArt; wertend: Karte[]; ereignisse: Ereignis[]; seelen: number; fluch: number; punkte: number; gesperrt: string | null; heilt: boolean; danach: (() => void)[] }

export const wirkt = (l: Lauf, f: FluchId) => !!l.kampf && l.kampf.zuege >= l.kampf.fluchAb && l.kampf.flueche.includes(f);
export const schlaefer = (l: Lauf) => (wirkt(l, 'schlaf') && l.gaeste.length ? l.kampf!.zuege % l.gaeste.length : -1);

/** Wen die Doppelgängerin in dieser Hand nachahmt */
export function vorbild(l: Lauf) { const a = l.gaeste.filter((g) => g.id !== 'doppelgaengerin'); return a.length ? a[(l.kampf?.zuege ?? 0) % a.length] : null; }

/** Reine Berechnung: verändert den Lauf nicht, Folgen stehen in `danach`. */
export function werte(l: Lauf, gespielt: Karte[]): Wertung {
  const { art, wertend } = erkenne(gespielt), g = grundwert(art, l.stufen[art]), k = l.kampf!;
  let { seelen, fluch } = g;
  const ereignisse: Ereignis[] = [], danach: (() => void)[] = [], ids = new Set(gespielt.map((x) => x.id));
  const rest = k.hand.filter((x) => !ids.has(x.id)), schlaf = schlaefer(l), stumm = wirkt(l, 'farbe') ? k.ziel : null;
  const aktiv = wertend.filter((x) => x.farbe !== stumm);
  const dazu = (w: Wirkung | undefined, von: { karte?: number; gast?: number }) => {
    if (!w) return;
    seelen += w.seelen ?? 0; fluch = (fluch + (w.fluch ?? 0)) * (w.mal ?? 1);
    if (w.muenzen) danach.push(() => (l.muenzen += w.muenzen!));
    ereignisse.push({ ...w, ...von, standSeelen: seelen, standFluch: fluch });
  };
  const wach = l.gaeste.map((g, i) => { const v = g.id === 'doppelgaengerin' ? vorbild(l) : null, st = v ? { ...v } : g; return { st, i, def: GAESTE[st.id] }; }).filter((x) => x.i !== schlaf);
  const umstand = (st: Umstand['st']): Umstand => ({ l, st, art, gespielt, wertend: aktiv, rest, letzteHand: k.haende === 1, freieStuehle: plaetze(l) - l.gaeste.length, danach: (f) => danach.push(f) });
  aktiv.forEach((x, i) => {
    const wieder = wach.flatMap((w) => Array<number>(w.def.mehrfach?.(umstand(w.st), x, i) ?? 0).fill(w.i));
    for (let n = 0; n <= wieder.length; n++) {
      if (n) ereignisse.push({ gast: wieder[n - 1], nochmal: true, standSeelen: seelen, standFluch: fluch });
      dazu({ seelen: kartenwert(x) + (x.zauber === 'beseelt' ? 30 : 0) }, { karte: x.id });
      if (x.zauber === 'besessen') dazu({ fluch: 5 }, { karte: x.id });
      if (x.zauber === 'vergoldet') dazu({ muenzen: 2 }, { karte: x.id });
      for (const w of wach) dazu(w.def.karte?.(umstand(w.st), x, i), { gast: w.i });
    }
  });
  for (const w of wach) dazu(w.def.hand?.(umstand(w.st)), { gast: w.i });

  let gesperrt: string | null = null;
  if (wirkt(l, 'zwillinge') && (art === 'paar' || art === 'zweipaar')) gesperrt = 'Zwillinge sind verboten';
  if (wirkt(l, 'ertraenkt') && art === k.ziel) gesperrt = 'Diese Hand ist ertränkt';
  const heilt = wirkt(l, 'echo') && k.arten.includes(art);
  return { art, wertend, ereignisse, seelen, fluch, punkte: Math.round(seelen * fluch), gesperrt, heilt, danach };
}

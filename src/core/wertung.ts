import type { FluchId, HandArt, Karte, Lauf } from './typen.ts';
import { erkenne, grundwert, kartenwert } from './haende.ts';
import { GAESTE, type Umstand, type Wirkung } from '../inhalt/gaeste.ts';
import { plaetze, vernichten } from './regeln.ts';

/** Ein Schritt der Wertung. Die Oberfläche spielt diese Liste nur ab. */
export interface Ereignis extends Wirkung { karte?: number; gast?: number; nochmal?: boolean; standSeelen: number; standFluch: number }
export interface Wertung { art: HandArt; wertend: Karte[]; ereignisse: Ereignis[]; seelen: number; fluch: number; punkte: number; gesperrt: string | null; heilt: boolean; danach: (() => void)[] }

export const wirkt = (l: Lauf, f: FluchId) => !!l.kampf && l.kampf.zuege >= l.kampf.fluchAb && l.kampf.flueche.includes(f);
export const schlaefer = (l: Lauf) => (wirkt(l, 'schlaf') && l.gaeste.length ? l.kampf!.zuege % l.gaeste.length : -1);

/** Wen die Doppelgängerin in dieser Hand nachahmt */
export function vorbild(l: Lauf) { const a = l.gaeste.filter((g) => g.id !== 'doppelgaengerin'); return a.length ? a[(l.kampf?.zuege ?? 0) % a.length] : null; }

/** Reine Berechnung: verändert den Lauf nicht, Folgen stehen in `danach`. */
export function werte(l: Lauf, gespielt: Karte[]): Wertung {
  const { art, wertend: gehoert } = erkenne(gespielt), g = grundwert(art, l.stufen[art]), k = l.kampf!;
  let { seelen, fluch } = g;
  const ereignisse: Ereignis[] = [], danach: (() => void)[] = [], ids = new Set(gespielt.map((x) => x.id));
  const rest = k.hand.filter((x) => !ids.has(x.id)), schlaf = schlaefer(l), stumm = wirkt(l, 'farbe') ? k.ziel : null;
  const dazu = (w: Wirkung | undefined, von: { karte?: number; gast?: number }) => {
    if (!w) return;
    seelen += w.seelen ?? 0; fluch = (fluch + (w.fluch ?? 0)) * (w.mal ?? 1);
    if (w.muenzen) danach.push(() => (l.muenzen += w.muenzen!));
    ereignisse.push({ ...w, ...von, standSeelen: seelen, standFluch: fluch });
  };
  const wach = l.gaeste.map((g, i) => { const v = g.id === 'doppelgaengerin' ? vorbild(l) : null, st = v ? { ...v } : g; return { st, i, def: GAESTE[st.id], glanz: g.glanz }; }).filter((x) => x.i !== schlaf);
  const wertend = wach.some((w) => w.def.alleWerten) ? gespielt : gehoert, aktiv = wertend.filter((x) => x.farbe !== stumm);
  const umstand = (st: Umstand['st']): Umstand => ({ l, st, art, gespielt, wertend: aktiv, beiwerk: aktiv.filter((x) => !gehoert.includes(x)), rest, letzteHand: k.haende === 1, freieStuehle: plaetze(l) - l.gaeste.length, danach: (f) => danach.push(f) });
  aktiv.forEach((x, i) => {
    const wieder = wach.flatMap((w) => Array<number>(w.def.mehrfach?.(umstand(w.st), x, i) ?? 0).fill(w.i));
    for (let n = 0; n <= wieder.length; n++) {
      if (n) ereignisse.push({ gast: wieder[n - 1], nochmal: true, standSeelen: seelen, standFluch: fluch });
      dazu({ seelen: kartenwert(x) + (x.zauber === 'beseelt' ? 30 : 0) }, { karte: x.id });
      if (x.zauber === 'besessen') dazu({ fluch: 5 }, { karte: x.id });
      if (x.zauber === 'vergoldet') dazu({ muenzen: 2 }, { karte: x.id });
      if (x.zauber === 'brennend') dazu({ mal: 1.6 }, { karte: x.id });
      if (x.glanz === 'silber') dazu({ seelen: 45 }, { karte: x.id });
      if (x.glanz === 'blutglas') dazu({ fluch: 7 }, { karte: x.id });
      if (x.glanz === 'irrlicht') dazu({ mal: 1.4 }, { karte: x.id });
      for (const w of wach) dazu(w.def.karte?.(umstand(w.st), x, i), { gast: w.i });
    }
    // Nach dem Laden sind Handkarte und Deckkarte verschiedene Objekte, deshalb über die id
    if (x.zauber === 'brennend') danach.push(() => { const d = l.deck.find((y) => y.id === x.id); if (d && !(d.glut = (d.glut ?? 4) - 1)) vernichten(l, [d.id]); });
  });
  for (const x of rest) if (x.zauber === 'lauernd' && x.farbe !== stumm) dazu({ mal: 1.3 }, { karte: x.id });
  for (const w of wach) {
    if (w.glanz === 'silber') dazu({ seelen: 45 }, { gast: w.i });
    if (w.glanz === 'blutglas') dazu({ fluch: 7 }, { gast: w.i });
    dazu(w.def.hand?.(umstand(w.st)), { gast: w.i });
    if (w.glanz === 'irrlicht') dazu({ mal: 1.4 }, { gast: w.i });
  }
  // Zugabe: Gäste am Rand des Tisches wirken noch einmal
  for (const z of wach) if (z.def.zugabe) for (const w of new Set([wach.filter((x) => x !== z)].flatMap((a) => [a[0], a[a.length - 1]]))) {
    const e = w && !w.def.zugabe ? w.def.hand?.(umstand(w.st)) : undefined; if (!e) continue;
    ereignisse.push({ gast: z.i, nochmal: true, standSeelen: seelen, standFluch: fluch }); dazu(e, { gast: w!.i });
  }

  let gesperrt: string | null = null;
  if (wirkt(l, 'zwillinge') && (art === 'paar' || art === 'zweipaar')) gesperrt = 'Zwillinge sind verboten';
  if (wirkt(l, 'ertraenkt') && art === k.ziel) gesperrt = 'Diese Hand ist ertränkt';
  const heilt = wirkt(l, 'echo') && k.arten.includes(art);
  return { art, wertend, ereignisse, seelen, fluch, punkte: Math.round(seelen * fluch), gesperrt, heilt, danach };
}

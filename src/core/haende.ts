import type { HandArt, Karte } from './typen.ts';

/** Grundwerte und Zuwachs je Stufe: [Seelen, Fluch, +Seelen, +Fluch] */
export const HAENDE: Record<HandArt, { name: string; w: [number, number, number, number] }> = {
  hoch: { name: 'Höchste Karte', w: [6, 1, 9, 1] },
  paar: { name: 'Paar', w: [12, 2, 14, 1] },
  zweipaar: { name: 'Zwei Paare', w: [22, 2, 18, 1] },
  drilling: { name: 'Drilling', w: [28, 3, 20, 2] },
  strasse: { name: 'Straße', w: [34, 4, 26, 2] },
  flush: { name: 'Flush', w: [38, 4, 18, 2] },
  fullhouse: { name: 'Full House', w: [45, 4, 24, 2] },
  vierling: { name: 'Vierling', w: [64, 7, 32, 3] },
  strassenflush: { name: 'Straight Flush', w: [95, 9, 40, 4] },
  fuenfling: { name: 'Fünfling', w: [110, 11, 42, 4] },
};
export const ARTEN = Object.keys(HAENDE) as HandArt[];

export function grundwert(art: HandArt, stufe: number): { seelen: number; fluch: number } {
  const [s, f, ds, df] = HAENDE[art].w;
  return { seelen: s + ds * (stufe - 1), fluch: f + df * (stufe - 1) };
}

/** Bestimmt die Pokerhand und welche Karten davon werten (in gespielter Reihenfolge). */
export function erkenne(ks: Karte[]): { art: HandArt; wertend: Karte[] } {
  const z = new Map<number, number>();
  for (const k of ks) z.set(k.rang, (z.get(k.rang) ?? 0) + 1);
  const n = [...z.values()].sort((a, b) => b - a);
  const r = [...z.keys()].sort((a, b) => a - b);
  const flush = ks.length === 5 && ks.every((k) => k.farbe === ks[0].farbe);
  const strasse = r.length === 5 && (r[4] - r[0] === 4 || (r[4] === 14 && r[3] === 5));
  const ab = (m: number) => ks.filter((k) => z.get(k.rang)! >= m);
  if (n[0] === 5) return { art: 'fuenfling', wertend: ks };
  if (flush && strasse) return { art: 'strassenflush', wertend: ks };
  if (n[0] === 4) return { art: 'vierling', wertend: ab(4) };
  if (n[0] === 3 && n[1] === 2) return { art: 'fullhouse', wertend: ks };
  if (flush) return { art: 'flush', wertend: ks };
  if (strasse) return { art: 'strasse', wertend: ks };
  if (n[0] === 3) return { art: 'drilling', wertend: ab(3) };
  if (n[0] === 2) return { art: n[1] === 2 ? 'zweipaar' : 'paar', wertend: ab(2) };
  const hoch = Math.max(...ks.map((k) => k.rang));
  return { art: 'hoch', wertend: ks.filter((k) => k.rang === hoch) };
}
export const mitPaar = (a: HandArt) => ['paar', 'zweipaar', 'drilling', 'fullhouse', 'vierling', 'fuenfling'].includes(a);
export const mitDrilling = (a: HandArt) => ['drilling', 'fullhouse', 'vierling', 'fuenfling'].includes(a);
export const mitStrasse = (a: HandArt) => a === 'strasse' || a === 'strassenflush';
export const kartenwert = (k: Karte) => (k.rang === 14 ? 11 : Math.min(k.rang, 10));

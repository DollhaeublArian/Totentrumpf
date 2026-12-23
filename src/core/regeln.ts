import type { Glanz, Lauf } from './typen.ts';
import { zufall } from './zufall.ts';
import { DECKS, type Plus } from '../inhalt/decks.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { GLANZ } from '../inhalt/glanz.ts';

/** Summe einer Regeländerung aus Deck und Gästen */
export const extra = (l: Lauf, was: keyof Plus): number => (DECKS[l.deckart].plus?.[was] ?? 0) + l.gaeste.reduce((n, g) => n + (GAESTE[g.id].plus?.[was] ?? 0), 0);
/** Gäste mit Schattenriss bringen ihren Platz selbst mit */
export const plaetze = (l: Lauf) => 5 + (l.erbe.includes('stuhl') ? 1 : 0) + extra(l, 'plaetze') + l.gaeste.filter((g) => g.glanz === 'schatten').length;

/** Würfelt einen Glanz. sicher: es kommt immer einer heraus */
export function glanzWuerfeln(l: Lauf, { sicher = false, karte = false, mal = 1 } = {}): Glanz | undefined {
  const topf = (Object.keys(GLANZ) as Glanz[]).filter((g) => !karte || g !== 'schatten'), summe = topf.reduce((n, g) => n + GLANZ[g].gewicht, 0);
  let w = zufall(l) * (sicher ? summe : 100 / (mal * (l.erbe.includes('prisma') ? 2 : 1)));
  return topf.find((g) => (w -= GLANZ[g].gewicht) < 0);
}
/** Karten verlassen das Deck für immer */
export function vernichten(l: Lauf, ids: number[]): void {
  const vorher = l.deck.length; l.deck = l.deck.filter((k) => !ids.includes(k.id));
  const n = vorher - l.deck.length; if (n) for (const g of l.gaeste) GAESTE[g.id].verlust?.(g, n);
}

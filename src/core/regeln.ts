import type { Lauf } from './typen.ts';
import { DECKS, type Plus } from '../inhalt/decks.ts';
import { GAESTE } from '../inhalt/gaeste.ts';

/** Summe einer Regeländerung aus Deck und Gästen */
export const extra = (l: Lauf, was: keyof Plus): number => (DECKS[l.deckart].plus?.[was] ?? 0) + l.gaeste.reduce((n, g) => n + (GAESTE[g.id].plus?.[was] ?? 0), 0);
export const plaetze = (l: Lauf) => 5 + (l.erbe.includes('stuhl') ? 1 : 0) + extra(l, 'plaetze');

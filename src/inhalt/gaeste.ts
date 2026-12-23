import type { GastStand, HandArt, Karte, Lauf } from '../core/typen.ts';
import { mitPaar, mitStrasse } from '../core/haende.ts';

export interface Wirkung { seelen?: number; fluch?: number; mal?: number; muenzen?: number }
export interface Umstand {
  l: Lauf; st: GastStand; art: HandArt; gespielt: Karte[]; wertend: Karte[]; rest: Karte[]; letzteHand: boolean;
  /** Änderungen, die erst nach der Wertung gelten */
  danach: (f: () => void) => void;
}
export interface Gast {
  name: string; text: (bonus: number) => string; preis: number; selten: 0 | 1 | 2; bonus?: number;
  karte?: (u: Umstand, k: Karte, i: number) => Wirkung | undefined;
  hand?: (u: Umstand) => Wirkung | undefined;
  /** Nach gewonnenem Kampf; Rückgabe: Münzen */
  sieg?: (l: Lauf, st: GastStand) => number;
}
const komma = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

export const GAESTE: Record<string, Gast> = {
  giftmischerin: { name: 'Giftmischerin', preis: 5, selten: 0, text: () => 'Jede wertende Karte, die niedriger ist als die vorige: +3 Fluch. Es zählt deine Klickreihenfolge.', karte: (u, k, i) => (i && k.rang < u.wertend[i - 1].rang ? { fluch: 3 } : undefined) },
  totengraeber: { name: 'Totengräber', preis: 4, selten: 0, text: () => 'Jede wertende Schädelkarte: +16 Seelen.', karte: (_, k) => (k.farbe === 'schaedel' ? { seelen: 16 } : undefined) },
  hexenkessel: { name: 'Hexenkessel', preis: 4, selten: 0, text: () => '+5 Fluch.', hand: () => ({ fluch: 5 }) },
  spiegelgeist: { name: 'Spiegelgeist', preis: 7, selten: 1, text: () => 'Liest sich deine Hand (ab 3 Karten) von beiden Seiten gleich, etwa 9 4 9: Fluch ×2,5.', hand: ({ gespielt: g }) => (g.length > 2 && g.every((k, i) => k.rang === g[g.length - 1 - i].rang) ? { mal: 2.5 } : undefined) },
  messerwetzer: { name: 'Messerwetzer', preis: 5, selten: 0, text: () => 'Jede wertende Dolchkarte: +3 Fluch.', karte: (_, k) => (k.farbe === 'dolch' ? { fluch: 3 } : undefined) },
  augensammler: { name: 'Augensammler', preis: 5, selten: 0, text: () => 'Werten mindestens 2 Augenkarten: +2 Münzen.', hand: (u) => (u.wertend.filter((k) => k.farbe === 'auge').length > 1 ? { muenzen: 2 } : undefined) },
  spinnenamme: { name: 'Spinnenamme', preis: 6, selten: 1, bonus: 0, text: (b) => `Wertet eine Spinnenkarte, wächst sie um +1 Fluch. Derzeit +${b} Fluch.`, hand: (u) => { if (u.wertend.some((k) => k.farbe === 'spinne')) u.danach(() => u.st.bonus++); return u.st.bonus ? { fluch: u.st.bonus } : undefined; } },
  blasserjunge: { name: 'Blasser Junge', preis: 6, selten: 1, text: () => 'Spielst du genau 3 Karten: Fluch ×2.', hand: (u) => (u.gespielt.length === 3 ? { mal: 2 } : undefined) },
  kellerhund: { name: 'Kellerhund', preis: 6, selten: 1, text: () => 'In deiner letzten Hand eines Kampfes: Fluch ×3.', hand: (u) => (u.letzteHand ? { mal: 3 } : undefined) },
  uhrmacherin: { name: 'Uhrmacherin', preis: 5, selten: 0, text: () => '+3 Fluch für jeden Abwurf, den du noch hast.', hand: (u) => (u.l.kampf?.abwuerfe ? { fluch: 3 * u.l.kampf.abwuerfe } : undefined) },
  schwestern: { name: 'Die Schwestern', preis: 4, selten: 0, text: () => 'Enthält deine Hand ein Paar: +45 Seelen.', hand: (u) => (mitPaar(u.art) ? { seelen: 45 } : undefined) },
  leichenwirt: { name: 'Leichenwirt', preis: 5, selten: 0, text: () => '+2 Fluch für jeden Gast an deinem Tisch.', hand: (u) => ({ fluch: 2 * u.l.gaeste.length }) },
  kerzenkind: { name: 'Kerzenkind', preis: 6, selten: 1, bonus: 2.6, text: (b) => `Fluch ×${komma(b)}. Brennt nach jedem Kampf um 0,2 herunter.`, hand: (u) => (u.st.bonus > 1 ? { mal: u.st.bonus } : undefined), sieg: (_, st) => ((st.bonus = Math.max(1, Math.round((st.bonus - 0.2) * 10) / 10)), 0) },
  pfandleiher: { name: 'Pfandleiher', preis: 5, selten: 0, text: () => 'Nach jedem gewonnenen Kampf: +4 Münzen.', sieg: () => 4 },
  knochenharfe: { name: 'Knochenharfe', preis: 6, selten: 1, text: () => 'Jede Bildkarte (B, D, K), die du auf der Hand behältst: +4 Fluch.', hand: (u) => { const n = u.rest.filter((k) => k.rang > 10 && k.rang < 14).length; return n ? { fluch: 4 * n } : undefined; } },
  grabraeuber: { name: 'Grabräuber', preis: 7, selten: 1, text: () => '+4 Fluch für jede Karte, die deinem Deck auf 52 fehlt.', hand: (u) => { const n = 52 - u.l.deck.length; return n > 0 ? { fluch: 4 * n } : undefined; } },
  nebelfrau: { name: 'Nebelfrau', preis: 7, selten: 1, text: () => 'Fluch ×1, dazu +0,4 für jeden übersprungenen Gegner.', hand: (u) => (u.l.uebersprungen ? { mal: 1 + 0.4 * u.l.uebersprungen } : undefined) },
  rabenpost: { name: 'Rabenpost', preis: 4, selten: 0, text: () => 'Ihr Verkaufswert steigt nach jedem gewonnenen Kampf um 3.', sieg: (_, st) => ((st.wert += 3), 0) },
  teppich: { name: 'Hungriger Teppich', preis: 8, selten: 2, bonus: 0, text: (b) => `Spielst du genau 1 Karte, frisst er sie für immer und wächst um Fluch ×0,2. Derzeit ×${komma(1 + b)}.`, hand: (u) => { if (u.gespielt.length === 1) { const id = u.gespielt[0].id; u.danach(() => { u.l.deck = u.l.deck.filter((k) => k.id !== id); u.st.bonus = Math.round((u.st.bonus + 0.2) * 10) / 10; }); } return u.st.bonus ? { mal: 1 + u.st.bonus } : undefined; } },
  echo: { name: 'Das Echo', preis: 7, selten: 1, text: () => 'Die erste wertende Karte wertet zweimal.' },
  schlafwandler: { name: 'Schlafwandler', preis: 7, selten: 1, text: () => 'Enthält deine Hand eine Straße: Fluch ×2,5.', hand: (u) => (mitStrasse(u.art) ? { mal: 2.5 } : undefined) },
  blutsbruder: { name: 'Blutsbruder', preis: 8, selten: 2, text: () => 'Haben alle wertenden Karten (ab 3) dieselbe Farbe: Fluch ×2,5.', hand: (u) => (u.wertend.length > 2 && u.wertend.every((k) => k.farbe === u.wertend[0].farbe) ? { mal: 2.5 } : undefined) },
};

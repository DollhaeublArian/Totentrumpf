import type { GastStand, HandArt, Karte, Lauf } from '../core/typen.ts';
import { mitDrilling, mitPaar, mitStrasse } from '../core/haende.ts';
import type { Plus } from './decks.ts';

export interface Wirkung { seelen?: number; fluch?: number; mal?: number; muenzen?: number }
export interface Umstand {
  l: Lauf; st: GastStand; art: HandArt; gespielt: Karte[]; wertend: Karte[]; rest: Karte[]; letzteHand: boolean; freieStuehle: number;
  /** Änderungen, die erst nach der Wertung gelten */
  danach: (f: () => void) => void;
}
export interface Gast {
  name: string; text: (bonus: number) => string; preis: number; selten: 0 | 1 | 2; bonus?: number;
  karte?: (u: Umstand, k: Karte, i: number) => Wirkung | undefined;
  hand?: (u: Umstand) => Wirkung | undefined;
  /** Wie oft eine wertende Karte zusätzlich wertet */
  mehrfach?: (u: Umstand, k: Karte, i: number) => number;
  plus?: Plus;
  /** Rückgabe true: der Gast hat reagiert */
  abwurf?: (l: Lauf, st: GastStand, ks: Karte[]) => boolean;
  /** anteil: Schaden der Hand geteilt durch die volle Lebenskraft */
  treffer?: (l: Lauf, st: GastStand, anteil: number) => void;
  sprung?: (l: Lauf) => void;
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
  echo: { name: 'Das Echo', preis: 7, selten: 1, text: () => 'Die erste wertende Karte wertet zweimal.', mehrfach: (_, __, i) => (i === 0 ? 1 : 0) },
  schlafwandler: { name: 'Schlafwandler', preis: 7, selten: 1, text: () => 'Enthält deine Hand eine Straße: Fluch ×2,5.', hand: (u) => (mitStrasse(u.art) ? { mal: 2.5 } : undefined) },
  blutsbruder: { name: 'Blutsbruder', preis: 8, selten: 2, text: () => 'Haben alle wertenden Karten (ab 3) dieselbe Farbe: Fluch ×2,5.', hand: (u) => (u.wertend.length > 2 && u.wertend.every((k) => k.farbe === u.wertend[0].farbe) ? { mal: 2.5 } : undefined) },

  // Klickreihenfolge
  treppenkind: { name: 'Treppenkind', preis: 4, selten: 0, text: () => 'Jede wertende Karte, die höher ist als die vorige: +14 Seelen.', karte: (u, k, i) => (i && k.rang > u.wertend[i - 1].rang ? { seelen: 14 } : undefined) },
  zwillingsnarbe: { name: 'Zwillingsnarbe', preis: 5, selten: 0, text: () => 'Jede wertende Karte mit demselben Rang wie die vorige: +4 Fluch.', karte: (u, k, i) => (i && k.rang === u.wertend[i - 1].rang ? { fluch: 4 } : undefined) },
  kutscher: { name: 'Kopfloser Kutscher', preis: 4, selten: 0, text: () => 'Haben deine erste und letzte gespielte Karte dieselbe Farbe: +40 Seelen.', hand: ({ gespielt: g }) => (g.length > 1 && g[0].farbe === g[g.length - 1].farbe ? { seelen: 40 } : undefined) },
  henker: { name: 'Der Henker', preis: 7, selten: 1, text: () => 'Ist die zuletzt geklickte wertende Karte die einzige niedrigste: Fluch ×2.', hand: ({ wertend: w }) => (w.length > 1 && w.slice(0, -1).every((k) => k.rang > w[w.length - 1].rang) ? { mal: 2 } : undefined) },
  // Gegner
  aasgeier: { name: 'Aasgeier', preis: 5, selten: 0, text: () => '+1 Fluch je 8 % Lebenskraft, die dem Gegner fehlen.', hand: ({ l }) => { const n = Math.floor((1 - l.kampf!.leben / l.kampf!.max) * 12.5); return n > 0 ? { fluch: n } : undefined; } },
  meuchlerin: { name: 'Meuchlerin', preis: 7, selten: 1, text: () => 'Hat der Gegner noch volle Lebenskraft: Fluch ×2,2.', hand: ({ l }) => (l.kampf!.leben === l.kampf!.max ? { mal: 2.2 } : undefined) },
  exorzistin: { name: 'Exorzistin', preis: 7, selten: 1, text: () => 'Gegen Hausherren: Fluch ×2.', hand: ({ l }) => (l.tor === 2 ? { mal: 2 } : undefined) },
  blutegel: { name: 'Blutegel', preis: 8, selten: 2, bonus: 0, text: (b) => `Nimmt eine Hand dem Gegner mindestens 40 %, wächst er um Fluch ×0,1. Derzeit ×${komma(1 + b)}.`, hand: (u) => (u.st.bonus ? { mal: 1 + u.st.bonus } : undefined), treffer: (_, st, a) => { if (a >= 0.4) st.bonus = Math.round((st.bonus + 0.1) * 10) / 10; } },
  fluchfresser: { name: 'Fluchfresser', preis: 8, selten: 2, bonus: 0, text: (b) => `Wächst nach jedem besiegten Hausherrn um Fluch ×0,5. Derzeit ×${komma(1 + b)}.`, hand: (u) => (u.st.bonus ? { mal: 1 + u.st.bonus } : undefined), sieg: (l, st) => { if (l.tor === 2) st.bonus += 0.5; return 0; } },
  // Sitzordnung
  stuhltaenzer: { name: 'Stuhltänzer', preis: 6, selten: 1, text: () => 'Sitzt er ganz links: +8 Fluch. Sitzt er ganz rechts: Fluch ×1,6.', hand: ({ l, st }) => { const i = l.gaeste.indexOf(st); return i === 0 ? { fluch: 8 } : i > 0 && i === l.gaeste.length - 1 ? { mal: 1.6 } : undefined; } },
  einsiedlerin: { name: 'Einsiedlerin', preis: 6, selten: 1, text: () => 'Sitzt sie ganz rechts und neben ihr ist ein Stuhl frei: Fluch ×1,8.', hand: ({ l, st, freieStuehle }) => (freieStuehle > 0 && l.gaeste.indexOf(st) === l.gaeste.length - 1 ? { mal: 1.8 } : undefined) },
  doppelgaengerin: { name: 'Doppelgängerin', preis: 9, selten: 2, text: () => 'Ahmt mit jeder Hand einen anderen deiner Gäste nach, von links nach rechts.' },
  // Abwerfen und Behalten
  taschendieb: { name: 'Taschendieb', preis: 5, selten: 0, text: () => 'Wirfst du genau 1 Karte ab: +2 Münzen.', abwurf: (l, _, ks) => { if (ks.length !== 1) return false; l.muenzen += 2; return true; } },
  lumpensammler: { name: 'Lumpensammler', preis: 5, selten: 0, bonus: 0, text: (b) => `Wirfst du 5 Karten auf einmal ab, wächst er um +10 Seelen. Derzeit +${b} Seelen.`, hand: (u) => (u.st.bonus ? { seelen: u.st.bonus } : undefined), abwurf: (_, st, ks) => { if (ks.length !== 5) return false; st.bonus += 10; return true; } },
  aschemann: { name: 'Aschemann', preis: 6, selten: 1, bonus: 0, text: (b) => 'Wirfst du ein Paar ab: Fluch ×2 für deine nächste Hand.' + (b ? ' Er glüht gerade.' : ''), hand: (u) => { if (!u.st.bonus) return undefined; u.danach(() => { u.st.bonus = 0; }); return { mal: 2 }; }, abwurf: (_, st, ks) => { if (new Set(ks.map((k) => k.rang)).size === ks.length) return false; st.bonus = 1; return true; } },
  waescherin: { name: 'Leichenwäscherin', preis: 4, selten: 0, text: () => 'Jede 2, 3, 4 oder 5, die du auf der Hand behältst: +12 Seelen.', hand: (u) => { const n = u.rest.filter((k) => k.rang < 6).length; return n ? { seelen: 12 * n } : undefined; } },
  kartenhai: { name: 'Kartenhai', preis: 6, selten: 1, text: () => 'Behältst du ein Ass auf der Hand: Fluch ×1,6.', hand: (u) => (u.rest.some((k) => k.rang === 14) ? { mal: 1.6 } : undefined) },
  zauderer: { name: 'Der Zauderer', preis: 5, selten: 0, text: () => 'Behältst du mindestens 6 Karten auf der Hand: +7 Fluch.', hand: (u) => (u.rest.length > 5 ? { fluch: 7 } : undefined) },
  // Münzen
  goldzahn: { name: 'Goldzahn', preis: 6, selten: 1, text: () => '+1 Fluch je 3 Münzen, die du besitzt, höchstens +12.', hand: ({ l }) => { const n = Math.min(12, Math.floor(l.muenzen / 3)); return n > 0 ? { fluch: n } : undefined; } },
  faehrmann: { name: 'Fährmann', preis: 5, selten: 0, text: () => 'Überspringst du einen Gegner: +5 Münzen.', sprung: (l) => { l.muenzen += 5; } },
  erbschleicher: { name: 'Erbschleicher', preis: 6, selten: 1, text: () => 'Nach jedem gewonnenen Kampf: +2 Münzen je Erbstück, höchstens 8.', sieg: (l) => Math.min(8, 2 * l.erbe.length) },
  falschspieler: { name: 'Falschspieler', preis: 5, selten: 0, text: () => 'Gewinnst du mit deiner ersten Hand: +5 Münzen.', sieg: (l) => (l.kampf!.zuege === 0 ? 5 : 0) },
  kesselflicker: { name: 'Kesselflicker', preis: 5, selten: 1, text: () => 'Alles beim Hausierer kostet 1 Münze weniger.', plus: { rabatt: 1 } },
  geizhals: { name: 'Geizhals', preis: 6, selten: 1, bonus: 0, text: (b) => `Wächst nach jedem gewonnenen Kampf um +1 Fluch je übrigem Abwurf. Derzeit +${b} Fluch.`, hand: (u) => (u.st.bonus ? { fluch: u.st.bonus } : undefined), sieg: (l, st) => ((st.bonus += l.kampf!.abwuerfe), 0) },
  // Regeln
  kellermeister: { name: 'Kellermeister', preis: 7, selten: 1, text: () => '1 Hand mehr pro Kampf.', plus: { haende: 1 } },
  kinderfrau: { name: 'Kinderfrau', preis: 5, selten: 0, text: () => '1 Abwurf mehr pro Kampf und +15 Seelen.', plus: { abwuerfe: 1 }, hand: () => ({ seelen: 15 }) },
  bauchredner: { name: 'Bauchredner', preis: 6, selten: 1, text: () => '2 Handkarten mehr, aber 1 Abwurf weniger.', plus: { handkarten: 2, abwuerfe: -1 } },
  // Pokerhände
  hochzeitspaar: { name: 'Hochzeitspaar', preis: 5, selten: 0, text: () => 'Spielst du Zwei Paare oder ein Full House: +10 Fluch.', hand: (u) => (u.art === 'zweipaar' || u.art === 'fullhouse' ? { fluch: 10 } : undefined) },
  hebamme: { name: 'Totenhebamme', preis: 5, selten: 0, text: () => 'Enthält deine Hand einen Drilling: +10 Fluch.', hand: (u) => (mitDrilling(u.art) ? { fluch: 10 } : undefined) },
  faerberin: { name: 'Blutfärberin', preis: 5, selten: 0, text: () => 'Enthält deine Hand einen Flush: +90 Seelen.', hand: (u) => (u.art === 'flush' || u.art === 'strassenflush' ? { seelen: 90 } : undefined) },
  stammgast: { name: 'Stammgast', preis: 5, selten: 0, text: () => 'Spielst du dieselbe Pokerhand wie zuletzt in diesem Kampf: +8 Fluch.', hand: (u) => (u.l.kampf!.arten[u.l.kampf!.arten.length - 1] === u.art ? { fluch: 8 } : undefined) },
  landstreicherin: { name: 'Landstreicherin', preis: 6, selten: 1, text: () => 'Eine Pokerhand, die in diesem Kampf noch nicht dran war: Fluch ×1,5.', hand: (u) => (u.l.kampf!.arten.includes(u.art) ? undefined : { mal: 1.5 }) },
  buecherwurm: { name: 'Bücherwurm', preis: 6, selten: 1, text: () => '+3 Fluch für jede Stufe der gespielten Pokerhand über Stufe 1.', hand: (u) => { const n = u.l.stufen[u.art] - 1; return n ? { fluch: 3 * n } : undefined; } },
  schulmeister: { name: 'Schulmeister', preis: 7, selten: 1, text: () => 'Nimmst du eine Buchseite, steigt noch eine zufällige andere Pokerhand um 1 Stufe.' },
  // Karten
  medium: { name: 'Das Medium', preis: 8, selten: 2, text: () => 'Wertende Karten mit Zauber werten zweimal.', mehrfach: (_, k) => (k.zauber ? 1 : 0) },
  reliquienhaendler: { name: 'Reliquienhändler', preis: 6, selten: 1, text: () => '+2 Fluch für jede verzauberte Karte in deinem Deck.', hand: ({ l }) => { const n = l.deck.filter((k) => k.zauber).length; return n ? { fluch: 2 * n } : undefined; } },
  grenzgaengerin: { name: 'Grenzgängerin', preis: 5, selten: 0, text: () => 'Haben deine wertenden Karten (ab 3) genau zwei Farben: +8 Fluch.', hand: ({ wertend: w }) => (w.length > 2 && new Set(w.map((k) => k.farbe)).size === 2 ? { fluch: 8 } : undefined) },
  zahnfee: { name: 'Zahnfee', preis: 6, selten: 1, text: () => 'Jede wertende 7: +7 Seelen und +7 Fluch.', karte: (_, k) => (k.rang === 7 ? { seelen: 7, fluch: 7 } : undefined) },
};

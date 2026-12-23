import type { Lauf } from '../core/typen.ts';

const stufe = (l: Lauf) => Math.max(...Object.values(l.stufen));
const verzaubert = (l: Lauf) => l.deck.filter((k) => k.zauber).length;
const sieg = (l: Lauf) => l.phase === 'beute' && !!l.kampf;
/** Schlüssel ist die id des Gastes oder Decks. Was hier fehlt, ist von Anfang an da. */
export const FREISCHALTUNGEN: Record<string, { text: string; wenn: (l: Lauf) => boolean }> = {
  knochen: { text: 'Erreiche Nacht 3.', wenn: (l) => l.nacht >= 3 },
  grab: { text: 'Spiele 5 Flushes in einem Run.', wenn: (l) => l.gespielt.flush >= 5 },
  pfand: { text: 'Überspringe 4 Gegner in einem Run.', wenn: (l) => l.uebersprungen >= 4 },
  fluch: { text: 'Erreiche Nacht 4.', wenn: (l) => l.nacht >= 4 },
  bibliothek: { text: 'Bring eine Pokerhand auf Stufe 6.', wenn: (l) => stufe(l) >= 6 },
  erben: { text: 'Besitze 3 Erbstücke in einem Run.', wenn: (l) => l.erbe.length >= 3 && l.deckart !== 'erben' },
  gastmahl: { text: 'Gewinne einen Run.', wenn: (l) => l.phase === 'gewonnen' || l.endlos },
  doppelgaengerin: { text: 'Habe 5 Gäste am Tisch.', wenn: (l) => l.gaeste.length >= 5 },
  exorzistin: { text: 'Erreiche Nacht 5.', wenn: (l) => l.nacht >= 5 },
  fluchfresser: { text: 'Erreiche Nacht 6.', wenn: (l) => l.nacht >= 6 },
  blutegel: { text: 'Richte mit einer Hand 5.000 Schaden an.', wenn: (l) => l.besterTreffer >= 5000 },
  henker: { text: 'Richte mit einer Hand 25.000 Schaden an.', wenn: (l) => l.besterTreffer >= 25000 },
  zahnfee: { text: 'Spiele einen Vierling.', wenn: (l) => l.gespielt.vierling > 0 },
  bauchredner: { text: 'Spiele einen Straight Flush.', wenn: (l) => l.gespielt.strassenflush > 0 },
  goldzahn: { text: 'Besitze 40 Münzen auf einmal.', wenn: (l) => l.muenzen >= 40 },
  erbschleicher: { text: 'Besitze 2 Erbstücke in einem Run.', wenn: (l) => l.erbe.length >= 2 && l.deckart !== 'erben' },
  faehrmann: { text: 'Überspringe 2 Gegner in einem Run.', wenn: (l) => l.uebersprungen >= 2 },
  medium: { text: 'Habe 5 verzauberte Karten im Deck.', wenn: (l) => verzaubert(l) >= 5 && l.deckart !== 'fluch' },
  reliquienhaendler: { text: 'Habe 3 verzauberte Karten im Deck.', wenn: (l) => verzaubert(l) >= 3 && l.deckart !== 'fluch' },
  schulmeister: { text: 'Bring eine Pokerhand auf Stufe 4.', wenn: (l) => stufe(l) >= 4 },
  meuchlerin: { text: 'Gewinne einen Kampf mit der ersten Hand.', wenn: (l) => sieg(l) && l.kampf!.zuege === 0 },
  kellermeister: { text: 'Gewinne einen Kampf mit deiner letzten Hand.', wenn: (l) => sieg(l) && l.kampf!.haende === 0 },
  geizhals: { text: 'Gewinne gegen einen Hausherrn ohne Abwurf.', wenn: (l) => sieg(l) && l.tor === 2 && !l.kampf!.abgeworfen },
  ascheurne: { text: 'Verkleinere dein Deck auf 46 Karten.', wenn: (l) => l.deck.length <= 46 && l.deckart !== 'knochen' },
  lichterkoenigin: { text: 'Habe 3 Gäste mit Glanz am Tisch.', wenn: (l) => l.gaeste.filter((g) => g.glanz).length >= 3 },
  goldkoenig: { text: 'Besitze 60 Münzen auf einmal.', wenn: (l) => l.muenzen >= 60 },
  trumpfkoenig: { text: 'Gewinne einen Run.', wenn: (l) => l.phase === 'gewonnen' || l.endlos },
  stuhltaenzer: { text: 'Verkaufe 3 Gäste in einem Run.', wenn: (l) => l.verkauft >= 3 },
};

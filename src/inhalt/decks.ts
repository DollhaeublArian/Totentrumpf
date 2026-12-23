import type { Lauf, Zauber } from '../core/typen.ts';

/** Dauerhafte Regeländerungen durch Deck oder Gäste */
export interface Plus { haende?: number; abwuerfe?: number; handkarten?: number; plaetze?: number; rabatt?: number; preisgeld?: number; sprunggeld?: number }
export interface Deck { name: string; text: string; ton: number; hell?: number; plus?: Plus; ohneZinsen?: boolean; start?: (l: Lauf, z: () => number) => void }

/** Jedes Deck ändert eine Regel und hat einen Haken. */
export const DECKS: Record<string, Deck> = {
  alt: { name: 'Altes Deck', text: '52 Karten, keine Besonderheiten.', ton: 0 },
  knochen: { name: 'Knochendeck', text: 'Die Ränge 2 und 3 fehlen. Dafür 1 Abwurf weniger.', ton: 150, hell: 1.3, plus: { abwuerfe: -1 }, start: (l) => { l.deck = l.deck.filter((k) => k.rang > 3); } },
  grab: { name: 'Grabdeck', text: 'Alle Spinnen sind Schädel. Du beginnst ohne Münzen.', ton: 60, start: (l) => { for (const k of l.deck) if (k.farbe === 'spinne') k.farbe = 'schaedel'; l.muenzen = 0; } },
  pfand: { name: 'Pfanddeck', text: 'Überspringen bringt zusätzlich 4 Münzen. Jeder Sieg bringt 1 Münze weniger.', ton: 200, plus: { sprunggeld: 4, preisgeld: -1 } },
  fluch: { name: 'Verfluchtes Deck', text: '10 zufällige Karten sind besessen. Dafür 1 Handkarte weniger.', ton: 90, plus: { handkarten: -1 }, start: (l, z) => { const frei = [...l.deck]; for (let i = 0; i < 10; i++) frei.splice(Math.floor(z() * frei.length), 1)[0].zauber = 'besessen' as Zauber; } },
  bibliothek: { name: 'Bibliothek', text: 'Alle Pokerhände beginnen auf Stufe 2. Dafür ein Stuhl weniger.', ton: 260, plus: { plaetze: -1 }, start: (l) => { for (const a of Object.keys(l.stufen) as (keyof Lauf['stufen'])[]) l.stufen[a] = 2; } },
  erben: { name: 'Erbendeck', text: 'Du beginnst mit 2 zufälligen Erbstücken, bekommst aber nie Zinsen.', ton: 30, hell: 1.2, ohneZinsen: true },
  gastmahl: { name: 'Gastmahl', text: '2 Stühle mehr. Dafür 1 Hand weniger pro Kampf.', ton: 320, plus: { plaetze: 2, haende: -1 } },
};

/** Jede Stufe enthält auch alle Regeln der Stufen davor. */
export const GRADE = [
  { name: 'Dämmerung', text: 'Die normalen Regeln.' },
  { name: 'Zwielicht', text: 'Gegner haben 15 % mehr Lebenskraft.' },
  { name: 'Mitternacht', text: 'Auch der zweite Gegner jeder Nacht trägt einen Fluch.' },
  { name: 'Geisterstunde', text: 'Alles beim Hausierer kostet 1 Münze mehr.' },
  { name: 'Neumond', text: 'Du hast 1 Abwurf weniger.' },
  { name: 'Totensonntag', text: 'Hausherren ab Nacht 4 tragen zwei Flüche.' },
];

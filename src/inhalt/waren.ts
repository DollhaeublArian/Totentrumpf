import type { Farbe, Zauber } from '../core/typen.ts';

/** Pfand: Belohnung fürs Überspringen (dafür keine Beute und kein Laden) */
export const PFAENDER: Record<string, { name: string; text: string }> = {
  blutgeld: { name: 'Blutgeld', text: 'Sofort 7 Münzen.' },
  gastrecht: { name: 'Gastrecht', text: 'Der erste Gast im nächsten Laden ist gratis.' },
  salzkreis: { name: 'Salzkreis', text: 'Der nächste Hausherr beginnt mit 25 % weniger Lebenskraft.' },
  drittehand: { name: 'Dritte Hand', text: 'Im nächsten Kampf 1 Hand und 1 Abwurf mehr.' },
  altesbuch: { name: 'Altes Buch', text: 'Deine meistgespielte Pokerhand steigt um 2 Stufen.' },
  fremder: { name: 'Fremder im Flur', text: 'Ein zufälliger Gast setzt sich sofort zu dir, wenn Platz ist.' },
  wuerfel: { name: 'Knochenwürfel', text: 'Im nächsten Laden mischst du 3-mal gratis neu.' },
  scherbe: { name: 'Spiegelscherbe', text: 'Ein Gast im nächsten Laden trägt sicher einen Glanz.' },
  kerze: { name: 'Schwarze Kerze', text: 'Der Fluch des nächsten Hausherrn wirkt erst ab deiner dritten Hand.' },
};
export interface Ritual { name: string; text: string; preis: number; max: number; tat: 'weg' | 'kopie' | 'farbe' | 'rang' | 'glanz' | 'weihe' | Zauber }
/** Rituale zeigen 6 Karten aus dem Deck, davon wählt man bis zu max. */
export const RITUALE: Record<string, Ritual> = {
  verbrennen: { name: 'Verbrennen', text: 'Entferne bis zu 2 Karten für immer.', preis: 4, max: 2, tat: 'weg' },
  abschrift: { name: 'Abschrift', text: 'Verdopple 1 Karte.', preis: 4, max: 1, tat: 'kopie' },
  umfaerben: { name: 'Blutzeichen', text: 'Bis zu 3 Karten bekommen dieselbe Farbe: {x}.', preis: 4, max: 3, tat: 'farbe' },
  erhoehen: { name: 'Erhöhung', text: 'Bis zu 2 Karten steigen um einen Rang.', preis: 3, max: 2, tat: 'rang' },
  beseelen: { name: 'Beseelung', text: 'Bis zu 2 Karten geben beim Werten +30 Seelen.', preis: 4, max: 2, tat: 'beseelt' },
  besessen: { name: 'Besessenheit', text: 'Bis zu 2 Karten geben beim Werten +5 Fluch.', preis: 4, max: 2, tat: 'besessen' },
  vergolden: { name: 'Leichengold', text: '1 Karte gibt beim Werten 2 Münzen.', preis: 4, max: 1, tat: 'vergoldet' },
  feuertaufe: { name: 'Feuertaufe', text: 'Bis zu 2 Karten geben beim Werten Fluch ×1,6, zerfallen aber nach 4 Händen zu Asche.', preis: 4, max: 2, tat: 'brennend' },
  hinterhalt: { name: 'Hinterhalt', text: 'Bis zu 2 Karten geben Fluch ×1,3, solange du sie auf der Hand behältst.', preis: 4, max: 2, tat: 'lauernd' },
  politur: { name: 'Mondpolitur', text: '1 Karte bekommt einen zufälligen Glanz.', preis: 4, max: 1, tat: 'glanz' },
  weihe: { name: 'Nachtweihe', text: 'Ein zufälliger Gast ohne Glanz bekommt sofort einen.', preis: 6, max: 0, tat: 'weihe' },
};
/** Päckchen: man sieht `zeigt` Dinge und behält `nimmt` davon. */
export const PAECKCHEN: Record<string, { name: string; text: string; art: 'gast' | 'seite' | 'ritual' | 'karte'; preis: number; zeigt: number; nimmt: number; gewicht: number }> = {
  sarg: { name: 'Sarg', text: 'Wähle 1 von 3 Gästen.', art: 'gast', preis: 6, zeigt: 3, nimmt: 1, gewicht: 4 },
  gruft: { name: 'Familiengruft', text: 'Wähle 2 von 5 Gästen.', art: 'gast', preis: 10, zeigt: 5, nimmt: 2, gewicht: 1 },
  thron: { name: 'Königsgrab', text: 'Wähle 1 von 2 Gästen, sehr selten oder legendär.', art: 'gast', preis: 14, zeigt: 2, nimmt: 1, gewicht: 0.6 },
  buch: { name: 'Zerrissenes Buch', text: 'Wähle 1 von 3 Buchseiten.', art: 'seite', preis: 4, zeigt: 3, nimmt: 1, gewicht: 4 },
  waelzer: { name: 'Dicker Wälzer', text: 'Wähle 2 von 5 Buchseiten.', art: 'seite', preis: 7, zeigt: 5, nimmt: 2, gewicht: 1.5 },
  kiste: { name: 'Ritualkiste', text: 'Wähle 1 von 3 Ritualen und vollziehe es sofort.', art: 'ritual', preis: 4, zeigt: 3, nimmt: 1, gewicht: 3 },
  buendel: { name: 'Gezinktes Bündel', text: 'Wähle 1 von 4 Spielkarten für dein Deck.', art: 'karte', preis: 3, zeigt: 4, nimmt: 1, gewicht: 3 },
  stapel: { name: 'Gezinkter Stapel', text: 'Wähle 2 von 6 Spielkarten für dein Deck.', art: 'karte', preis: 5, zeigt: 6, nimmt: 2, gewicht: 1.5 },
};
/** Erbstücke gelten bis zum Ende des Runs. */
export const ERBE: Record<string, { name: string; text: string; preis: number }> = {
  knochenhand: { name: 'Knochenhand', text: 'Eine Hand mehr pro Kampf.', preis: 11 },
  muellgrube: { name: 'Bodenlose Truhe', text: 'Ein Abwurf mehr pro Kampf.', preis: 9 },
  stuhl: { name: 'Sechster Stuhl', text: 'Platz für einen weiteren Gast.', preis: 12 },
  aermel: { name: 'Weiter Ärmel', text: 'Eine Handkarte mehr.', preis: 11 },
  schaukasten: { name: 'Schaukasten', text: 'Der Laden zeigt eine Ware mehr.', preis: 9 },
  gluecksmuenze: { name: 'Abgegriffene Münze', text: 'Neu mischen kostet 2 weniger.', preis: 8 },
  sparschwein: { name: 'Schwarzes Sparschwein', text: 'Bis zu 8 statt 4 Münzen Zinsen.', preis: 9 },
  prisma: { name: 'Zerbrochenes Prisma', text: 'Glanz taucht doppelt so oft auf.', preis: 9 },
  schuldschein: { name: 'Schuldschein', text: 'Alles im Laden kostet 1 Münze weniger.', preis: 10 },
};
export const FARBNAME: Record<Farbe, string> = { schaedel: 'Schädel', dolch: 'Dolch', auge: 'Auge', spinne: 'Spinne' };

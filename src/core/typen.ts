export type Farbe = 'schaedel' | 'dolch' | 'auge' | 'spinne';
export const FARBEN: Farbe[] = ['schaedel', 'dolch', 'auge', 'spinne'];
export type Zauber = 'beseelt' | 'besessen' | 'vergoldet' | 'brennend' | 'lauernd';
export type Glanz = 'silber' | 'blutglas' | 'gold' | 'irrlicht' | 'schatten';
/** glut: Hände, die eine brennende Karte noch übersteht */
export interface Karte { id: number; rang: number; farbe: Farbe; zauber?: Zauber; glanz?: Glanz; glut?: number }

export type HandArt = 'hoch' | 'paar' | 'zweipaar' | 'drilling' | 'strasse' | 'flush' | 'fullhouse' | 'vierling' | 'strassenflush' | 'fuenfling';

/** bonus: gewachsener Wert, wert: Verkaufspreis */
export interface GastStand { id: string; wert: number; bonus: number; glanz?: Glanz }

export type FluchId = 'verdeckt' | 'schmelze' | 'ertraenkt' | 'zwillinge' | 'heilung' | 'netz' | 'farbe' | 'schlaf' | 'zoll' | 'echo' | 'doppel';
export interface GegnerStand { figur: string; leben: number; fluch?: FluchId; zweit?: FluchId; ziel?: string }

export interface Kampf {
  leben: number; max: number; haende: number; abwuerfe: number; zuege: number; gezogen: number;
  stapel: Karte[]; hand: Karte[]; verdeckt: number[]; gebunden: number[]; arten: HandArt[];
  /** Flüche, die gerade wirken; ab welchem Zug sie wirken */
  flueche: FluchId[]; ziel?: string; fluchAb: number; abgeworfen: number;
  /** Überschüssiger Schaden der tödlichen Hand, geteilt durch die volle Lebenskraft */
  ueber?: number;
}
export type Ware = { art: 'gast' | 'seite' | 'ritual' | 'karte'; id: string; preis: number; karte?: Karte; glanz?: Glanz };
export interface Laden { waren: Ware[]; erbstueck: string | null; mischpreis: number; ritual: { id: string; ziel?: Farbe; karten: Karte[] } | null;
  /** Päckchen bleiben beim Neumischen liegen; offen: das gerade geöffnete */
  paeckchen: string[]; offen: { id: string; nimmt: number; waren: Ware[] } | null }
export interface Beute { sieg: number; haende: number; zinsen: number; gaeste: number }

export interface Lauf {
  v: 2; deckart: string; grad: number; gesperrt: string[]; verkauft: number; verbucht: boolean; saat: number; rng: number; phase: 'auswahl' | 'kampf' | 'beute' | 'laden' | 'verloren' | 'gewonnen';
  nacht: number; tor: number; muenzen: number; deck: Karte[]; naechsteId: number; gaeste: GastStand[];
  stufen: Record<HandArt, number>; gespielt: Record<HandArt, number>; erbe: string[]; uebersprungen: number;
  gegner: GegnerStand[]; pfaender: string[]; aktiv: string[]; letzterFluch: FluchId | null;
  kampf: Kampf | null; laden: Laden | null; beute: Beute | null; endlos: boolean; besterTreffer: number;
}

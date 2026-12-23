import { FARBEN, type Farbe, type FluchId, type GegnerStand, type HandArt, type Karte, type Lauf, type Ware } from './typen.ts';
import { ARTEN, erkenne, HAENDE } from './haende.ts';
import { werte, wirkt, type Wertung } from './wertung.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, GEISTER, HERREN } from '../inhalt/gegner.ts';
import { ERBE, FARBNAME, PFAENDER, RITUALE } from '../inhalt/waren.ts';

export const NAECHTE = 8;
/** Lebenskraft des ersten Gegners je Nacht (Werte aus sim/sim.ts) und Faktor je Tor */
export const LEBEN = [220, 500, 1100, 2200, 4000, 6800, 11000, 17500];
export const TORFAKTOR = [1, 1.6, 2.2];
const PREISGELD = [4, 5, 7];

export function zufall(l: { rng: number }): number {
  l.rng = (l.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(l.rng ^ (l.rng >>> 15), 1 | l.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const eins = <T>(l: Lauf, a: T[]): T => a[Math.floor(zufall(l) * a.length)];
function mische<T>(l: Lauf, a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall(l) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const hat = (l: Lauf, e: string) => l.erbe.includes(e);
export const plaetze = (l: Lauf) => 5 + (hat(l, 'stuhl') ? 1 : 0);
export const handgroesse = (l: Lauf) => 8 + (hat(l, 'aermel') ? 1 : 0);
/** Nach Nacht 8 wächst die Lebenskraft immer schneller. */
export const lebenskraft = (nacht: number, tor: number) => {
  const u = nacht - NAECHTE;
  const basis = u <= 0 ? LEBEN[nacht - 1] : LEBEN[NAECHTE - 1] * 2.4 ** u * 1.25 ** ((u * (u - 1)) / 2);
  return Math.round((basis * TORFAKTOR[tor]) / 10) * 10;
};
export function meistgespielt(l: Lauf): HandArt {
  return ARTEN.reduce((a, b) => (l.gespielt[b] > l.gespielt[a] ? b : a), 'paar' as HandArt);
}

export function neuerLauf(saat: number): Lauf {
  const nullen = (n: number) => Object.fromEntries(ARTEN.map((a) => [a, n])) as Record<HandArt, number>;
  const l: Lauf = {
    v: 1, saat, rng: saat | 0, phase: 'auswahl', nacht: 1, tor: 0, muenzen: 5, deck: [], naechsteId: 1, gaeste: [], stufen: nullen(1), gespielt: nullen(0), erbe: [],
    uebersprungen: 0, gegner: [], pfaender: [], aktiv: [], letzterFluch: null, kampf: null, laden: null, beute: null, endlos: false, besterTreffer: 0,
  };
  for (const farbe of FARBEN) for (let rang = 2; rang <= 14; rang++) l.deck.push({ id: l.naechsteId++, rang, farbe });
  nachtBeginnt(l);
  return l;
}

function nachtBeginnt(l: Lauf): void {
  const finale = l.nacht % NAECHTE === 0;
  const herr = finale ? 'hausherr' : eins(l, HERREN.filter((h) => FIGUREN[h].fluch !== l.letzterFluch));
  const fluch = FIGUREN[herr].fluch!;
  l.letzterFluch = fluch;
  // Kein Geist mit demselben Körperbau wie der Hausherr: alle drei sehen verschieden aus
  const [a, b] = mische(l, GEISTER.filter((g) => FIGUREN[g].art !== FIGUREN[herr].art));
  const boss: GegnerStand = { figur: herr, fluch, leben: lebenskraft(l.nacht, 2) };
  if (fluch === 'farbe') boss.ziel = eins(l, FARBEN);
  l.gegner = [{ figur: a, leben: lebenskraft(l.nacht, 0) }, { figur: b, leben: lebenskraft(l.nacht, 1) }, boss];
  l.pfaender = mische(l, Object.keys(PFAENDER)).slice(0, 2);
  l.tor = 0; l.phase = 'auswahl';
}

/** Text des Fluchs mit eingesetztem Ziel */
export function fluchZiel(l: Lauf, g: GegnerStand): string {
  if (g.fluch === 'farbe') return FARBNAME[g.ziel as Farbe];
  if (g.fluch === 'ertraenkt') return HAENDE[(l.kampf?.ziel as HandArt) ?? meistgespielt(l)].name;
  return '';
}

/* ---------- Auswahl ---------- */
export function ueberspringen(l: Lauf): string {
  if (l.phase !== 'auswahl' || l.tor > 1) throw new Error('Dieser Gegner lässt sich nicht überspringen');
  const p = l.pfaender[l.tor];
  l.uebersprungen++; l.tor++;
  if (p === 'blutgeld') l.muenzen += 7;
  else if (p === 'altesbuch') l.stufen[meistgespielt(l)] += 2;
  else if (p === 'fremder') { const id = freierGast(l); if (id && l.gaeste.length < plaetze(l)) einladen(l, id); }
  else l.aktiv.push(p);
  return p;
}
const verbraucht = (l: Lauf, p: string) => { const i = l.aktiv.indexOf(p); if (i < 0) return false; l.aktiv.splice(i, 1); return true; };

export function kaempfen(l: Lauf): void {
  if (l.phase !== 'auswahl') throw new Error('Kein Gegner wählbar');
  const g = l.gegner[l.tor], dritte = verbraucht(l, 'drittehand') ? 1 : 0;
  const salz = g.fluch && verbraucht(l, 'salzkreis') ? 0.75 : 1, kerze = g.fluch && verbraucht(l, 'kerze') ? 2 : 0;
  const max = Math.round(g.leben * salz);
  l.kampf = {
    leben: max, max, haende: 4 + (hat(l, 'knochenhand') ? 1 : 0) + dritte, abwuerfe: 3 + (hat(l, 'muellgrube') ? 1 : 0) + dritte, zuege: 0, gezogen: 0,
    stapel: mische(l, l.deck), hand: [], verdeckt: [], gebunden: [], arten: [], flueche: g.fluch ? [g.fluch] : [], ziel: g.fluch === 'ertraenkt' ? meistgespielt(l) : g.ziel, fluchAb: kerze,
  };
  l.phase = 'kampf';
  ziehen(l); spinnen(l);
}

/* ---------- Kampf ---------- */
function ziehen(l: Lauf): void {
  const k = l.kampf!;
  while (k.hand.length < handgroesse(l) && k.stapel.length) {
    const karte = k.stapel.pop()!;
    k.hand.push(karte); k.gezogen++;
    if (wirkt(l, 'verdeckt') && k.gezogen % 3 === 0) k.verdeckt.push(karte.id);
  }
  // Verdeckte Karten liegen rechts, sonst verriete die Sortierung ihren Rang
  const zu = (x: Karte) => Number(k.verdeckt.includes(x.id));
  k.hand.sort((a, b) => zu(a) - zu(b) || (zu(a) ? a.id * 7919 % 101 - b.id * 7919 % 101 : 0) || b.rang - a.rang || FARBEN.indexOf(a.farbe) - FARBEN.indexOf(b.farbe));
}
function spinnen(l: Lauf): void {
  const k = l.kampf!;
  k.gebunden = wirkt(l, 'netz') && k.hand.length > 3 ? mische(l, k.hand).slice(0, 2).map((x) => x.id) : [];
}
export function waehle(l: Lauf, ids: number[]): Karte[] {
  const k = l.kampf!, ks = ids.map((id) => k.hand.find((x) => x.id === id));
  if (l.phase !== 'kampf' || !ids.length || ids.length > 5 || new Set(ids).size !== ids.length || ks.some((x) => !x || k.gebunden.includes(x.id))) throw new Error('Ungültige Kartenwahl');
  return ks as Karte[];
}

export interface Zug { wertung: Wertung; schaden: number; heilung: number; geschmolzen: Karte | null; neuerFluch: FluchId | null; ende: 'sieg' | 'niederlage' | null }
export function ausspielen(l: Lauf, ids: number[]): Zug {
  const gespielt = waehle(l, ids), k = l.kampf!, wertung = werte(l, gespielt);
  const zug: Zug = { wertung, schaden: 0, heilung: 0, geschmolzen: null, neuerFluch: null, ende: null };
  if (wertung.heilt) zug.heilung = Math.min(k.max - k.leben, wertung.gesperrt ? 0 : wertung.punkte);
  else if (!wertung.gesperrt) zug.schaden = wertung.punkte;
  k.leben = Math.max(0, k.leben - zug.schaden) + zug.heilung;
  l.besterTreffer = Math.max(l.besterTreffer, zug.schaden);
  wertung.danach.forEach((f) => f());
  l.gespielt[wertung.art]++; k.arten.push(wertung.art);
  k.hand = k.hand.filter((x) => !ids.includes(x.id));
  k.haende--;
  if (k.leben <= 0) { zug.ende = 'sieg'; beute(l); return zug; }
  if (!k.haende) { zug.ende = 'niederlage'; l.phase = 'verloren'; return zug; }
  if (wirkt(l, 'heilung')) { const h = Math.min(k.max - k.leben, Math.round(k.max * 0.08)); k.leben += h; zug.heilung += h; }
  if (wirkt(l, 'schmelze') && k.hand.length) { zug.geschmolzen = k.hand.reduce((a, b) => (b.rang > a.rang ? b : a)); k.hand = k.hand.filter((x) => x !== zug.geschmolzen); }
  if (k.flueche.length === 1 && wirkt(l, 'doppel') && k.leben <= k.max / 2) { zug.neuerFluch = eins(l, ['netz', 'schlaf', 'verdeckt', 'schmelze'] as FluchId[]); k.flueche.push(zug.neuerFluch); }
  k.zuege++;
  ziehen(l); spinnen(l);
  if (!k.hand.length) { zug.ende = 'niederlage'; l.phase = 'verloren'; }
  return zug;
}
export const abwurfkosten = (l: Lauf) => (wirkt(l, 'zoll') ? 3 : 0);
export function abwerfen(l: Lauf, ids: number[]): void {
  waehle(l, ids);
  const k = l.kampf!, kosten = abwurfkosten(l);
  if (!k.abwuerfe || l.muenzen < kosten) throw new Error('Kein Abwurf möglich');
  k.abwuerfe--; l.muenzen -= kosten;
  k.hand = k.hand.filter((x) => !ids.includes(x.id));
  ziehen(l);
}

/* ---------- Beute und Laden ---------- */
export const zinsen = (l: Lauf) => Math.min(hat(l, 'sparschwein') ? 8 : 4, Math.floor(l.muenzen / 4));
function beute(l: Lauf): void {
  const vorher = l.muenzen, gaeste = l.gaeste.reduce((n, st) => n + (GAESTE[st.id].sieg?.(l, st) ?? 0), 0);
  l.beute = { sieg: PREISGELD[l.tor], haende: l.kampf!.haende, zinsen: zinsen({ ...l, muenzen: vorher }), gaeste };
  l.phase = 'beute';
}
export function einstreichen(l: Lauf): void {
  if (l.phase !== 'beute') throw new Error('Keine Beute');
  const b = l.beute!;
  l.muenzen += b.sieg + b.haende + b.zinsen + b.gaeste; l.beute = null; l.kampf = null;
  if (l.tor === 2 && l.nacht === NAECHTE && !l.endlos) { l.phase = 'gewonnen'; return; }
  ladenOeffnen(l);
}
export function weiterEndlos(l: Lauf): void { if (l.phase !== 'gewonnen') throw new Error('Noch nicht gewonnen'); l.endlos = true; ladenOeffnen(l); }

function freierGast(l: Lauf, ohne: string[] = []): string | null {
  const da = new Set([...l.gaeste.map((g) => g.id), ...ohne]), w = zufall(l), selten = w < 0.62 ? 0 : w < 0.93 ? 1 : 2;
  const alle = Object.keys(GAESTE).filter((g) => !da.has(g)), topf = alle.filter((g) => GAESTE[g].selten === selten);
  return topf.length ? eins(l, topf) : alle.length ? eins(l, alle) : null;
}
export const verkaufswert = (st: { wert: number }) => st.wert;
const einladen = (l: Lauf, id: string) => l.gaeste.push({ id, wert: Math.floor(GAESTE[id].preis / 2), bonus: GAESTE[id].bonus ?? 0 });
const rabatt = (l: Lauf, p: number) => Math.max(1, p - (hat(l, 'schuldschein') ? 1 : 0));

function auslage(l: Lauf): Ware[] {
  const waren: Ware[] = [], n = 3 + (hat(l, 'schaukasten') ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const w = i === 0 ? 0 : zufall(l); // der erste Platz ist immer ein Gast
    const gast = w < 0.45 ? freierGast(l, waren.map((x) => x.id)) : null;
    if (gast) waren.push({ art: 'gast', id: gast, preis: rabatt(l, GAESTE[gast].preis) });
    else if (w < 0.75) { const gewicht = ARTEN.filter((a) => a !== 'fuenfling' || l.gespielt.fuenfling); waren.push({ art: 'seite', id: eins(l, gewicht), preis: rabatt(l, 3) }); }
    else { const id = eins(l, Object.keys(RITUALE)); waren.push({ art: 'ritual', id, preis: rabatt(l, RITUALE[id].preis) }); }
  }
  return waren;
}
const mischgrund = (l: Lauf) => (hat(l, 'gluecksmuenze') ? 2 : 4);
function ladenOeffnen(l: Lauf): void {
  const offen = Object.keys(ERBE).filter((e) => !hat(l, e));
  l.laden = { waren: auslage(l), erbstueck: offen.length ? eins(l, offen) : null, mischpreis: verbraucht(l, 'wuerfel') ? -2 : mischgrund(l), ritual: null };
  if (verbraucht(l, 'gastrecht')) { const g = l.laden.waren.find((w) => w.art === 'gast'); if (g) g.preis = 0; }
  l.phase = 'laden';
}
/** Negative Zähler stehen für verbleibende Gratis-Würfe (Pfand „Knochenwürfel“). */
export const mischpreis = (l: Lauf) => Math.max(0, l.laden!.mischpreis);
export function neuMischen(l: Lauf): void {
  const p = mischpreis(l), d = l.laden!;
  if (l.muenzen < p || d.ritual) throw new Error('Zu wenig Münzen');
  l.muenzen -= p; d.mischpreis = d.mischpreis < 0 ? d.mischpreis + 1 : d.mischpreis === 0 ? mischgrund(l) : d.mischpreis + 2;
  d.waren = auslage(l);
}
export function kaufbar(l: Lauf, w: Ware): string | null {
  if (l.muenzen < w.preis) return 'Zu wenig Münzen';
  if (w.art === 'gast' && l.gaeste.length >= plaetze(l)) return 'Kein Stuhl frei';
  return null;
}
export function kaufen(l: Lauf, i: number): void {
  const d = l.laden!, w = d.waren[i];
  if (l.phase !== 'laden' || !w || d.ritual || kaufbar(l, w)) throw new Error('Kauf nicht möglich');
  l.muenzen -= w.preis; d.waren.splice(i, 1);
  if (w.art === 'gast') einladen(l, w.id);
  else if (w.art === 'seite') l.stufen[w.id as HandArt]++;
  else d.ritual = { id: w.id, ziel: w.id === 'umfaerben' ? eins(l, FARBEN) : undefined, karten: mische(l, l.deck).slice(0, 6) };
}
export function erbstueckKaufen(l: Lauf): void {
  const d = l.laden!, e = d.erbstueck, p = e ? rabatt(l, ERBE[e].preis) : 0;
  if (!e || d.ritual || l.muenzen < p) throw new Error('Kauf nicht möglich');
  l.muenzen -= p; l.erbe.push(e); d.erbstueck = null;
}
export const erbpreis = (l: Lauf) => rabatt(l, ERBE[l.laden!.erbstueck!].preis);
export function ritualVollziehen(l: Lauf, ids: number[]): void {
  const d = l.laden!, r = d.ritual;
  if (!r || ids.length > RITUALE[r.id].max || ids.some((id) => !r.karten.some((k) => k.id === id))) throw new Error('Ungültige Ritualwahl');
  const { tat } = RITUALE[r.id], ziele = l.deck.filter((k) => ids.includes(k.id));
  if (tat === 'weg') l.deck = l.deck.filter((k) => !ids.includes(k.id));
  else for (const k of ziele) {
    if (tat === 'kopie') l.deck.push({ ...k, id: l.naechsteId++ });
    else if (tat === 'farbe') k.farbe = r.ziel!;
    else if (tat === 'rang') k.rang = k.rang === 14 ? 2 : k.rang + 1;
    else k.zauber = tat;
  }
  d.ritual = null;
}
export function verkaufen(l: Lauf, i: number): void { const [g] = l.gaeste.splice(i, 1); if (g) l.muenzen += g.wert; }
export function verschieben(l: Lauf, i: number, um: -1 | 1): void { const j = i + um; if (j < 0 || j >= l.gaeste.length) return; [l.gaeste[i], l.gaeste[j]] = [l.gaeste[j], l.gaeste[i]]; }
export function ladenVerlassen(l: Lauf): void {
  if (l.phase !== 'laden' || l.laden!.ritual) throw new Error('Laden noch offen');
  l.laden = null;
  if (l.tor === 2) { l.nacht++; nachtBeginnt(l); } else { l.tor++; l.phase = 'auswahl'; }
}
/** Name der Hand für die Anzeige; verdeckte Karten verraten nichts. */
export function handname(l: Lauf, ids: number[]): string {
  if (!ids.length) return ''; if (ids.some((id) => l.kampf!.verdeckt.includes(id))) return 'Ungewiss';
  return HAENDE[erkenne(waehle(l, ids)).art].name;
}

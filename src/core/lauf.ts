import { FARBEN, type Farbe, type FluchId, type Glanz, type GegnerStand, type HandArt, type Karte, type Lauf, type Ware } from './typen.ts';
import { ARTEN, erkenne, HAENDE } from './haende.ts';
import { schlaefer, werte, wirkt, type Wertung } from './wertung.ts';
import { extra, glanzWuerfeln, plaetze, vernichten } from './regeln.ts';
import { eins, zufall } from './zufall.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, GEISTER, HERREN } from '../inhalt/gegner.ts';
import { ERBE, FARBNAME, PAECKCHEN, PFAENDER, RITUALE } from '../inhalt/waren.ts';
import { DECKS } from '../inhalt/decks.ts';
import { GLANZ } from '../inhalt/glanz.ts';

export { plaetze };

export const NAECHTE = 8;
/** Lebenskraft des ersten Gegners je Nacht (Werte aus sim/sim.ts) und Faktor je Tor */
export const LEBEN = [220, 520, 1250, 2700, 5300, 9800, 17500, 30000];
export const TORFAKTOR = [1, 1.6, 2.2];
const PREISGELD = [4, 5, 7];

function mische<T>(l: Lauf, a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(zufall(l) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const hat = (l: Lauf, e: string) => l.erbe.includes(e);
export const handgroesse = (l: Lauf) => 8 + (hat(l, 'aermel') ? 1 : 0) + extra(l, 'handkarten');
/** Nach Nacht 8 wächst die Lebenskraft immer schneller. */
export const lebenskraft = (nacht: number, tor: number) => {
  const u = nacht - NAECHTE;
  const basis = u <= 0 ? LEBEN[nacht - 1] : LEBEN[NAECHTE - 1] * 2.4 ** u * 1.25 ** ((u * (u - 1)) / 2);
  return Math.round((basis * TORFAKTOR[tor]) / 10) * 10;
};
export function meistgespielt(l: Lauf): HandArt {
  return ARTEN.reduce((a, b) => (l.gespielt[b] > l.gespielt[a] ? b : a), 'paar' as HandArt);
}

export function neuerLauf(saat: number, { deck = 'alt', grad = 1, gesperrt = [] as string[] } = {}): Lauf {
  const nullen = (n: number) => Object.fromEntries(ARTEN.map((a) => [a, n])) as Record<HandArt, number>;
  const l: Lauf = {
    v: 2, deckart: deck, grad, gesperrt, verkauft: 0, verbucht: false, saat, rng: saat | 0, phase: 'auswahl', nacht: 1, tor: 0, muenzen: 5, deck: [], naechsteId: 1, gaeste: [], stufen: nullen(1), gespielt: nullen(0), erbe: [],
    uebersprungen: 0, gegner: [], pfaender: [], aktiv: [], letzterFluch: null, kampf: null, laden: null, beute: null, endlos: false, besterTreffer: 0,
  };
  for (const farbe of FARBEN) for (let rang = 2; rang <= 14; rang++) l.deck.push({ id: l.naechsteId++, rang, farbe });
  DECKS[deck].start?.(l, () => zufall(l));
  if (deck === 'erben') l.erbe = mische(l, Object.keys(ERBE).filter((e) => e !== 'sparschwein')).slice(0, 2);
  nachtBeginnt(l);
  return l;
}

/** Hebt einen Spielstand der ersten Version auf den heutigen Aufbau. */
export function nachziehen(alt: Lauf | (Omit<Lauf, 'v'> & { v: 1 })): Lauf {
  if (alt.v === 2) return alt;
  const l = { ...alt, v: 2, deckart: 'alt', grad: 1, gesperrt: [], verkauft: 0, verbucht: alt.endlos } as Lauf;
  if (l.kampf) l.kampf.abgeworfen ??= 0;
  if (l.laden) { l.laden.paeckchen ??= []; l.laden.offen ??= null; }
  return l;
}

/** Flüche ohne eigenes Ziel, die sich mit anderen vertragen */
const ZUSATZ: FluchId[] = ['netz', 'schlaf', 'zoll', 'schmelze'];
function nachtBeginnt(l: Lauf): void {
  const kraft = (tor: number) => Math.round((lebenskraft(l.nacht, tor) * (l.grad > 1 ? 1.15 : 1)) / 10) * 10;
  const finale = l.nacht % NAECHTE === 0;
  const herr = finale ? 'hausherr' : eins(l, HERREN.filter((h) => FIGUREN[h].fluch !== l.letzterFluch));
  const fluch = FIGUREN[herr].fluch!;
  l.letzterFluch = fluch;
  // Kein Geist mit demselben Körperbau wie der Hausherr: alle drei sehen verschieden aus
  const [a, b] = mische(l, GEISTER.filter((g) => FIGUREN[g].art !== FIGUREN[herr].art));
  const boss: GegnerStand = { figur: herr, fluch, leben: kraft(2) };
  if (fluch === 'farbe') boss.ziel = eins(l, FARBEN);
  if (l.grad > 5 && l.nacht > 3 && !finale) boss.zweit = eins(l, ZUSATZ.filter((f) => f !== fluch));
  l.gegner = [{ figur: a, leben: kraft(0) }, { figur: b, leben: kraft(1), fluch: l.grad > 2 ? eins(l, ZUSATZ.filter((f) => f !== fluch)) : undefined }, boss];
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
  l.uebersprungen++; l.tor++; l.muenzen += extra(l, 'sprunggeld');
  for (const g of l.gaeste) GAESTE[g.id].sprung?.(l);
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
  const salz = l.tor === 2 && verbraucht(l, 'salzkreis') ? 0.75 : 1, kerze = l.tor === 2 && verbraucht(l, 'kerze') ? 2 : 0;
  const max = Math.round(g.leben * salz);
  l.kampf = {
    leben: max, max, haende: 4 + (hat(l, 'knochenhand') ? 1 : 0) + extra(l, 'haende') + dritte,
    abwuerfe: Math.max(0, 3 + (hat(l, 'muellgrube') ? 1 : 0) + extra(l, 'abwuerfe') - (l.grad > 4 ? 1 : 0) + dritte), abgeworfen: 0, zuege: 0, gezogen: 0,
    stapel: mische(l, l.deck), hand: [], verdeckt: [], gebunden: [], arten: [], flueche: [g.fluch, g.zweit].filter((f) => f !== undefined), ziel: g.fluch === 'ertraenkt' ? meistgespielt(l) : g.ziel, fluchAb: kerze,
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

export interface Zug { wertung: Wertung; schaden: number; heilung: number; geschmolzen: Karte | null; gerettet: string | null; neuerFluch: FluchId | null; ende: 'sieg' | 'niederlage' | null }
export function ausspielen(l: Lauf, ids: number[]): Zug {
  const gespielt = waehle(l, ids), k = l.kampf!, wertung = werte(l, gespielt);
  const zug: Zug = { wertung, schaden: 0, heilung: 0, geschmolzen: null, gerettet: null, neuerFluch: null, ende: null };
  if (wertung.heilt) zug.heilung = Math.min(k.max - k.leben, wertung.gesperrt ? 0 : wertung.punkte);
  else if (!wertung.gesperrt) zug.schaden = wertung.punkte;
  k.ueber = (zug.schaden - k.leben) / k.max;
  k.leben = Math.max(0, k.leben - zug.schaden) + zug.heilung;
  l.besterTreffer = Math.max(l.besterTreffer, zug.schaden);
  wertung.danach.forEach((f) => f());
  const schlaf = schlaefer(l);
  l.gaeste.forEach((g, i) => { if (i !== schlaf) GAESTE[g.id].treffer?.(l, g, zug.schaden / k.max); });
  l.gespielt[wertung.art]++; k.arten.push(wertung.art);
  k.hand = k.hand.filter((x) => !ids.includes(x.id));
  k.haende--;
  if (k.leben <= 0) { zug.ende = 'sieg'; beute(l); return zug; }
  if (!k.haende) { // Die Totenwache opfert sich
    const i = l.gaeste.findIndex((g, j) => j !== schlaf && GAESTE[g.id].rettet);
    if (i >= 0) { zug.gerettet = l.gaeste[i].id; l.gaeste.splice(i, 1); k.haende = 2; }
  }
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
/** Gibt zurück, welche Gäste auf den Abwurf reagiert haben. */
export function abwerfen(l: Lauf, ids: number[]): number[] {
  const ks = waehle(l, ids);
  const k = l.kampf!, kosten = abwurfkosten(l);
  if (!k.abwuerfe || l.muenzen < kosten) throw new Error('Kein Abwurf möglich');
  k.abwuerfe--; k.abgeworfen++; l.muenzen -= kosten;
  const schlaf = schlaefer(l), reagiert = l.gaeste.flatMap((g, i) => (i !== schlaf && GAESTE[g.id].abwurf?.(l, g, ks) ? [i] : []));
  k.hand = k.hand.filter((x) => !ids.includes(x.id));
  ziehen(l);
  return reagiert;
}

/* ---------- Beute und Laden ---------- */
export const preisgeld = (l: Lauf, tor: number) => PREISGELD[tor] + extra(l, 'preisgeld');
export const zinsen = (l: Lauf) => DECKS[l.deckart].ohneZinsen ? 0 : Math.min(hat(l, 'sparschwein') ? 8 : 4, Math.floor(l.muenzen / 4));
function beute(l: Lauf): void {
  const vorher = l.muenzen, gaeste = l.gaeste.reduce((n, st) => n + (GAESTE[st.id].sieg?.(l, st) ?? 0) + (st.glanz === 'gold' ? 3 : 0), 0) + 3 * l.kampf!.hand.filter((k) => k.glanz === 'gold').length;
  l.beute = { sieg: preisgeld(l, l.tor), haende: l.kampf!.haende, zinsen: zinsen({ ...l, muenzen: vorher }), gaeste };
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

function freierGast(l: Lauf, ohne: string[] = [], edel = false): string | null {
  const da = new Set([...l.gaeste.map((g) => g.id), ...l.gesperrt, ...ohne]), w = zufall(l), selten = edel ? (w < 0.6 ? 2 : 3) : w < 0.6 ? 0 : w < 0.91 ? 1 : w < 0.985 ? 2 : 3;
  const alle = Object.keys(GAESTE).filter((g) => !da.has(g)), topf = alle.filter((g) => GAESTE[g].selten === selten);
  return topf.length ? eins(l, topf) : alle.length ? eins(l, alle) : null;
}
export const verkaufswert = (st: { wert: number }) => st.wert;
const gastpreis = (id: string, glanz?: Glanz) => GAESTE[id].preis + (glanz ? GLANZ[glanz].preis : 0);
const einladen = (l: Lauf, id: string, glanz?: Glanz) => l.gaeste.push({ id, wert: Math.floor(gastpreis(id, glanz) / 2), bonus: GAESTE[id].bonus ?? 0, ...(glanz && { glanz }) });
const gastglanz = (l: Lauf, id: string, mal = 1) => { const g = glanzWuerfeln(l, { mal }); return GAESTE[id].glanz ?? g; };
const rabatt = (l: Lauf, p: number) => Math.max(1, p - (hat(l, 'schuldschein') ? 1 : 0) - extra(l, 'rabatt') + (l.grad > 3 ? 1 : 0));
const seitenarten = (l: Lauf) => ARTEN.filter((a) => a !== 'fuenfling' || l.gespielt.fuenfling);

function neuePaeckchen(l: Lauf): string[] {
  const alle = Object.keys(PAECKCHEN), aus: string[] = l.gaeste.length ? [] : ['sarg'];
  while (aus.length < 2) {
    const topf = alle.filter((p) => !aus.includes(p)); let w = zufall(l) * topf.reduce((n, p) => n + PAECKCHEN[p].gewicht, 0);
    aus.push(topf.find((p) => (w -= PAECKCHEN[p].gewicht) < 0) ?? topf[0]);
  }
  return aus;
}
export const packpreis = (l: Lauf, id: string) => rabatt(l, PAECKCHEN[id].preis);
export function paeckchenOeffnen(l: Lauf, i: number): void {
  const d = l.laden!, id = d.paeckchen[i];
  if (l.phase !== 'laden' || !id || beschaeftigt(l) || l.muenzen < packpreis(l, id)) throw new Error('Kauf nicht möglich');
  l.muenzen -= packpreis(l, id); d.paeckchen.splice(i, 1);
  const { art, zeigt, nimmt } = PAECKCHEN[id], waren: Ware[] = [];
  if (art === 'seite') waren.push(...mische(l, seitenarten(l)).slice(0, zeigt).map((x) => ({ art, id: x, preis: 0 })));
  else if (art === 'ritual') waren.push(...mische(l, Object.keys(RITUALE)).slice(0, zeigt).map((x) => ({ art, id: x, preis: 0 })));
  else for (let n = 0; n < zeigt; n++) {
    if (art === 'karte') waren.push({ art, id: 'karte', preis: 0, karte: { id: 0, rang: 2 + Math.floor(zufall(l) * 13), farbe: eins(l, FARBEN), zauber: zufall(l) < 0.5 ? eins(l, ['beseelt', 'besessen', 'vergoldet', 'brennend', 'lauernd'] as const) : undefined, glanz: glanzWuerfeln(l, { karte: true, mal: 1.5 }) } });
    else { const g = freierGast(l, waren.map((x) => x.id), id === 'thron'); if (g) waren.push({ art, id: g, preis: 0, glanz: gastglanz(l, g, 1.5) }); }
  }
  d.offen = { id, nimmt, waren };
}
export function paeckchenNehmen(l: Lauf, i: number): void {
  const o = l.laden!.offen, w = o?.waren[i];
  if (!o || !w || kaufbar(l, w)) throw new Error('Wahl nicht möglich');
  o.waren.splice(i, 1);
  if (!--o.nimmt || !o.waren.length) l.laden!.offen = null;
  nehmen(l, w);
}
export function paeckchenSchliessen(l: Lauf): void { l.laden!.offen = null; }
const beschaeftigt = (l: Lauf) => !!l.laden!.ritual || !!l.laden!.offen;

function auslage(l: Lauf): Ware[] {
  const waren: Ware[] = [], n = 3 + (hat(l, 'schaukasten') ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const w = i === 0 ? 0 : zufall(l); // der erste Platz ist immer ein Gast
    const gast = w < 0.45 ? freierGast(l, waren.map((x) => x.id)) : null;
    if (gast) { const glanz = gastglanz(l, gast); waren.push({ art: 'gast', id: gast, preis: rabatt(l, gastpreis(gast, glanz)), glanz }); }
    else if (w < 0.75) waren.push({ art: 'seite', id: eins(l, seitenarten(l)), preis: rabatt(l, 3) });
    else { const id = eins(l, Object.keys(RITUALE)); waren.push({ art: 'ritual', id, preis: rabatt(l, RITUALE[id].preis) }); }
  }
  return waren;
}
const mischgrund = (l: Lauf) => (hat(l, 'gluecksmuenze') ? 2 : 4);
function ladenOeffnen(l: Lauf): void {
  const offen = Object.keys(ERBE).filter((e) => !hat(l, e));
  l.laden = { waren: auslage(l), erbstueck: offen.length ? eins(l, offen) : null, mischpreis: verbraucht(l, 'wuerfel') ? -2 : mischgrund(l), ritual: null, paeckchen: neuePaeckchen(l), offen: null };
  if (l.aktiv.includes('scherbe')) { const g = l.laden.waren.find((w) => w.art === 'gast' && !w.glanz); if (g) { verbraucht(l, 'scherbe'); g.glanz = glanzWuerfeln(l, { sicher: true }); } }
  if (verbraucht(l, 'gastrecht')) { const g = l.laden.waren.find((w) => w.art === 'gast'); if (g) g.preis = 0; }
  l.phase = 'laden';
}
/** Negative Zähler stehen für verbleibende Gratis-Würfe (Pfand „Knochenwürfel“). */
export const mischpreis = (l: Lauf) => Math.max(0, l.laden!.mischpreis);
export function neuMischen(l: Lauf): void {
  const p = mischpreis(l), d = l.laden!;
  if (l.muenzen < p || beschaeftigt(l)) throw new Error('Zu wenig Münzen');
  l.muenzen -= p; d.mischpreis = d.mischpreis < 0 ? d.mischpreis + 1 : d.mischpreis === 0 ? mischgrund(l) : d.mischpreis + 2;
  d.waren = auslage(l);
}
export function kaufbar(l: Lauf, w: Ware): string | null {
  if (l.muenzen < w.preis) return 'Zu wenig Münzen';
  if (w.art === 'gast' && w.glanz !== 'schatten' && l.gaeste.length >= plaetze(l)) return 'Kein Stuhl frei';
  if (w.id === 'weihe' && l.gaeste.every((g) => g.glanz)) return 'Kein Gast ohne Glanz';
  return null;
}
export function kaufen(l: Lauf, i: number): void {
  const d = l.laden!, w = d.waren[i];
  if (l.phase !== 'laden' || !w || beschaeftigt(l) || kaufbar(l, w)) throw new Error('Kauf nicht möglich');
  l.muenzen -= w.preis; d.waren.splice(i, 1);
  nehmen(l, w);
}
function nehmen(l: Lauf, w: Ware): void {
  if (w.art === 'gast') einladen(l, w.id, w.glanz);
  else if (w.id === 'weihe') eins(l, l.gaeste.filter((g) => !g.glanz)).glanz = glanzWuerfeln(l, { sicher: true });
  else if (w.art === 'karte') l.deck.push({ ...w.karte!, id: l.naechsteId++ });
  else if (w.art === 'seite') {
    l.stufen[w.id as HandArt]++;
    if (l.gaeste.some((g) => g.id === 'schulmeister')) l.stufen[eins(l, seitenarten(l).filter((a) => a !== w.id))]++;
  } else l.laden!.ritual = { id: w.id, ziel: w.id === 'umfaerben' ? eins(l, FARBEN) : undefined, karten: mische(l, l.deck).slice(0, 6) };
}
export function erbstueckKaufen(l: Lauf): void {
  const d = l.laden!, e = d.erbstueck, p = e ? rabatt(l, ERBE[e].preis) : 0;
  if (!e || beschaeftigt(l) || l.muenzen < p) throw new Error('Kauf nicht möglich');
  l.muenzen -= p; l.erbe.push(e); d.erbstueck = null;
}
export const erbpreis = (l: Lauf) => rabatt(l, ERBE[l.laden!.erbstueck!].preis);
export function ritualVollziehen(l: Lauf, ids: number[]): void {
  const d = l.laden!, r = d.ritual;
  if (!r || ids.length > RITUALE[r.id].max || ids.some((id) => !r.karten.some((k) => k.id === id))) throw new Error('Ungültige Ritualwahl');
  const { tat } = RITUALE[r.id], ziele = l.deck.filter((k) => ids.includes(k.id));
  if (tat === 'weg') vernichten(l, ids);
  else for (const k of ziele) {
    if (tat === 'kopie') l.deck.push({ ...k, id: l.naechsteId++ });
    else if (tat === 'farbe') k.farbe = r.ziel!;
    else if (tat === 'rang') k.rang = k.rang === 14 ? 2 : k.rang + 1;
    else if (tat === 'glanz') k.glanz = glanzWuerfeln(l, { sicher: true, karte: true });
    else if (tat !== 'weihe') { k.zauber = tat; delete k.glut; }
  }
  d.ritual = null;
}
export function verkaufen(l: Lauf, i: number): void { const [g] = l.gaeste.splice(i, 1); if (!g) return; l.muenzen += g.wert; l.verkauft++; for (const x of l.gaeste) GAESTE[x.id].verkauf?.(x); }
export function verschieben(l: Lauf, i: number, um: -1 | 1): void { const j = i + um; if (j < 0 || j >= l.gaeste.length) return; [l.gaeste[i], l.gaeste[j]] = [l.gaeste[j], l.gaeste[i]]; }
export function ladenVerlassen(l: Lauf): void {
  if (l.phase !== 'laden' || beschaeftigt(l)) throw new Error('Laden noch offen');
  l.laden = null;
  if (l.tor === 2) { l.nacht++; nachtBeginnt(l); } else { l.tor++; l.phase = 'auswahl'; }
}
/** Name der Hand für die Anzeige; verdeckte Karten verraten nichts. */
export function handname(l: Lauf, ids: number[]): string {
  if (!ids.length) return ''; if (ids.some((id) => l.kampf!.verdeckt.includes(id))) return 'Ungewiss';
  return HAENDE[erkenne(waehle(l, ids)).art].name;
}

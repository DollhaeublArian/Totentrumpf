import { describe, expect, it } from 'vitest';
import type { Farbe, FluchId, Glanz, Karte, Lauf } from './typen.ts';
import { erkenne } from './haende.ts';
import { werte } from './wertung.ts';
import * as S from './lauf.ts';
import { glanzWuerfeln } from './regeln.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, FLUECHE, HERREN } from '../inhalt/gegner.ts';
import { ERBE, PAECKCHEN, PFAENDER, RITUALE } from '../inhalt/waren.ts';
import { GLANZ } from '../inhalt/glanz.ts';
import { DECKS, GRADE } from '../inhalt/decks.ts';
import { FREISCHALTUNGEN } from '../inhalt/freischaltungen.ts';
import { abgleichen, gesperrt, istFrei, neuesProfil } from './profil.ts';

const F: Record<string, Farbe> = { s: 'schaedel', d: 'dolch', a: 'auge', p: 'spinne' };
let nr = 1000;
/** "9s 4d" → Karten */
const k = (t: string): Karte[] => t.split(' ').map((x) => ({ id: nr++, rang: Number(x.slice(0, -1)), farbe: F[x.slice(-1)] }));
/** Kampf mit fester Hand; gleiche Reihenfolge wie angegeben */
function kampf(hand: string, { gaeste = [] as string[], fluch, ziel, leben = 1e9 }: { gaeste?: string[]; fluch?: FluchId; ziel?: string; leben?: number } = {}): Lauf {
  const l = S.neuerLauf(7); S.kaempfen(l);
  l.gaeste = gaeste.map((id) => ({ id, wert: 2, bonus: GAESTE[id].bonus ?? 0 }));
  Object.assign(l.kampf!, { hand: k(hand), leben, max: leben, flueche: fluch ? [fluch] : [], ziel });
  return l;
}
const erste = (l: Lauf, n: number) => l.kampf!.hand.slice(0, n).map((x) => x.id);
const wert = (l: Lauf, n: number) => werte(l, l.kampf!.hand.slice(0, n));

describe('Pokerhände', () => {
  it.each([
    ['14s 9d', 'hoch', 1], ['9s 9d 4a', 'paar', 2], ['9s 9d 4a 4p 2s', 'zweipaar', 4], ['9s 9d 9a 4p', 'drilling', 3], ['5s 6d 7a 8p 9s', 'strasse', 5],
    ['14s 2d 3a 4p 5s', 'strasse', 5], ['10s 11d 12a 13p 14s', 'strasse', 5], ['2s 4s 6s 8s 10s', 'flush', 5], ['9s 9d 9a 4p 4s', 'fullhouse', 5],
    ['9s 9d 9a 9p 4s', 'vierling', 4], ['5s 6s 7s 8s 9s', 'strassenflush', 5], ['9s 9d 9a 9p 9s', 'fuenfling', 5], ['12s 13d 14a 2p 3s', 'hoch', 1], ['2s 4s 6s 8s', 'hoch', 1],
  ])('%s ist %s', (t, art, n) => { const e = erkenne(k(t)); expect(e.art).toBe(art); expect(e.wertend).toHaveLength(n); });
});

describe('Gäste', () => {
  const faelle: [string, string, number, (l: Lauf) => void, (w: ReturnType<typeof werte>, ohne: ReturnType<typeof werte>) => void][] = [
    ['giftmischerin', '9s 9d 8a 8p', 4, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(3)],
    ['totengraeber', '9s 9d', 2, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(16)],
    ['hexenkessel', '9s', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(5)],
    ['spiegelgeist', '9s 4d 9a', 3, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2.5)],
    ['messerwetzer', '9d 9s', 2, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(3)],
    ['augensammler', '9a 9s 9a', 3, () => {}, (w) => expect(w.ereignisse.some((e) => e.muenzen === 2)).toBe(true)],
    ['spinnenamme', '9p', 1, (l) => (l.gaeste[0].bonus = 4), (w, o) => expect(w.fluch - o.fluch).toBe(4)],
    ['blasserjunge', '9s 4d 2a', 3, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['kellerhund', '9s', 1, (l) => (l.kampf!.haende = 1), (w, o) => expect(w.fluch).toBe(o.fluch * 3)],
    ['uhrmacherin', '9s', 1, (l) => (l.kampf!.abwuerfe = 2), (w, o) => expect(w.fluch - o.fluch).toBe(6)],
    ['schwestern', '9s 9d', 2, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(45)],
    ['leichenwirt', '9s', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(2)],
    ['kerzenkind', '9s', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 2.6)],
    ['pfandleiher', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['knochenharfe', '9s 13d 12a 14p', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(8)],
    ['grabraeuber', '9s', 1, (l) => l.deck.splice(0, 3), (w, o) => expect(w.fluch - o.fluch).toBe(12)],
    ['nebelfrau', '9s', 1, (l) => (l.uebersprungen = 5), (w, o) => expect(w.fluch).toBe(o.fluch * 3)],
    ['rabenpost', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['teppich', '9s 8s', 2, (l) => (l.gaeste[0].bonus = 1), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['echo', '9s 9d', 2, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(9)],
    ['schlafwandler', '5s 6d 7a 8p 9s', 5, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2.5)],
    ['blutsbruder', '2s 4s 6s 8s 10s', 5, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2.5)],
    ['treppenkind', '9s 9d 10a 10p', 4, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(14)],
    ['zwillingsnarbe', '9s 9d 9a', 3, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(8)],
    ['kutscher', '9s 4d 2s', 3, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(40)],
    ['henker', '9s 8d 7a 6p 5s', 5, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['aasgeier', '9s', 1, (l) => (l.kampf!.leben = l.kampf!.max / 2), (w, o) => expect(w.fluch - o.fluch).toBe(6)],
    ['meuchlerin', '9s', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 2.2)],
    ['exorzistin', '9s', 1, (l) => (l.tor = 2), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['blutegel', '9s', 1, (l) => (l.gaeste[0].bonus = 1), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['fluchfresser', '9s', 1, (l) => (l.gaeste[0].bonus = 0.5), (w, o) => expect(w.fluch).toBe(o.fluch * 1.5)],
    ['stuhltaenzer', '9s', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(8)],
    ['einsiedlerin', '9s', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.8)],
    ['doppelgaengerin', '9s', 1, (l) => l.gaeste.push({ id: 'hexenkessel', wert: 2, bonus: 0 }), (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['taschendieb', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['lumpensammler', '9s', 1, (l) => (l.gaeste[0].bonus = 20), (w, o) => expect(w.seelen - o.seelen).toBe(20)],
    ['aschemann', '9s', 1, (l) => (l.gaeste[0].bonus = 1), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['waescherin', '9s 2d 5a 6p', 1, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(24)],
    ['kartenhai', '9s 14d', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.6)],
    ['zauderer', '9s 2d 3d 4a 5p 6s 7s', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(7)],
    ['goldzahn', '9s', 1, (l) => (l.muenzen = 10), (w, o) => expect(w.fluch - o.fluch).toBe(3)],
    ['faehrmann', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['erbschleicher', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['falschspieler', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['kesselflicker', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['geizhals', '9s', 1, (l) => (l.gaeste[0].bonus = 3), (w, o) => expect(w.fluch - o.fluch).toBe(3)],
    ['kellermeister', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['kinderfrau', '9s', 1, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(15)],
    ['bauchredner', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['hochzeitspaar', '9s 9d 4a 4p', 4, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['hebamme', '9s 9d 9a', 3, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['faerberin', '2s 4s 6s 8s 10s', 5, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(90)],
    ['stammgast', '9s', 1, (l) => l.kampf!.arten.push('hoch'), (w, o) => expect(w.fluch - o.fluch).toBe(8)],
    ['landstreicherin', '9s', 1, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 1.5)],
    ['buecherwurm', '9s', 1, (l) => (l.stufen.hoch = 3), (w) => expect(w.fluch).toBe(3 + 6)],
    ['schulmeister', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['medium', '9s 9d', 2, (l) => (l.kampf!.hand[0].zauber = 'besessen'), (w) => expect([w.seelen, w.fluch]).toEqual([12 + 27, 2 + 10])],
    ['reliquienhaendler', '9s', 1, (l) => { l.deck[0].zauber = l.deck[1].zauber = 'beseelt'; }, (w, o) => expect(w.fluch - o.fluch).toBe(4)],
    ['grenzgaengerin', '9s 9d 9s', 3, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(8)],
    ['zahnfee', '7s', 1, () => {}, (w, o) => expect([w.seelen - o.seelen, w.fluch - o.fluch]).toEqual([7, 7])],
    ['hungerkuenstler', '9s 9d', 2, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.9)],
    ['einzelgaenger', '9s', 1, () => {}, (w, o) => expect(w.seelen - o.seelen).toBe(27)],
    ['rattenkoenig', '6s 6d', 2, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 2.2)],
    ['zahlenmystiker', '14s 13d', 2, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 2.2)],
    ['kartenlegerin', '9s 9d 4s 4d', 4, () => {}, (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['himmelsleiter', '9s 9d', 2, (l) => l.kampf!.arten.push('hoch'), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['belagerer', '9s', 1, (l) => (l.kampf!.zuege = 2), (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['kartenhaus', '9s', 1, (l) => (l.gaeste[0].bonus = 4), (w, o) => expect(w.fluch - o.fluch).toBe(4)],
    ['sturmglocke', '9s', 1, (l) => (l.kampf!.abwuerfe = 0), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.9)],
    ['totenschmaus', '9s', 1, (l) => (l.gaeste[0].bonus = 30), (w, o) => expect(w.seelen - o.seelen).toBe(30)],
    ['familienfoto', '9s 4d 4a', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.6)],
    ['tuersteher', '9s 4d 4a 5p', 1, (l) => { l.kampf!.hand[1].zauber = 'beseelt'; l.kampf!.hand[2].glanz = 'silber'; }, (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['kraenzchen', '12s 12d', 1, () => {}, (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['hamsterin', '9s', 1, (l) => l.deck.push(...k('2s 3s')), (w, o) => expect(w.fluch - o.fluch).toBe(6)],
    ['ascheurne', '9s', 1, (l) => (l.gaeste[0].bonus = 0.3), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.3)],
    ['auktionator', '9s', 1, (l) => (l.gaeste[0].bonus = 0.4), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.4)],
    ['bettelgraf', '9s', 1, (l) => (l.muenzen = 3), (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['blutpakt', '9s', 1, (l) => (l.muenzen = 2), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 2.2)],
    ['chirurg', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['kuppler', '9s', 1, (l) => { const g = (id: string) => ({ id, wert: 1, bonus: 0 }); l.gaeste = [g('pfandleiher'), l.gaeste[0], g('rabenpost')]; }, (w, o) => expect(w.fluch).toBe(o.fluch * 2)],
    ['vergolderin', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['totenwache', '9s', 1, () => {}, (w, o) => expect(w.punkte).toBe(o.punkte)],
    ['trumpfkoenig', '2s 4s 6s 8s 10s', 5, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.35 ** 4)],
    ['sensenmann', '9s', 1, () => {}, (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.6)],
    ['kapellmeisterin', '9s', 1, (l) => l.gaeste.push({ id: 'hexenkessel', wert: 1, bonus: 0 }, { id: 'rabenpost', wert: 1, bonus: 0 }), (w, o) => expect(w.fluch - o.fluch).toBe(10)],
    ['goldkoenig', '9s 9d', 2, (l) => (l.kampf!.hand[1].zauber = 'vergoldet'), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.3)],
    ['lichterkoenigin', '9s', 1, (l) => (l.gaeste[0].glanz = 'silber'), (w, o) => expect(w.fluch).toBeCloseTo(o.fluch * 1.4)],
    ['hauskind', '9s 9d 4a 2p', 4, () => {}, (w, o) => { expect(w.seelen - o.seelen).toBe(6); expect(w.fluch).toBeCloseTo(o.fluch * 1.35 ** 2); }],
  ];
  it.each(faelle)('%s', (id, hand, n, vor, pruefe) => {
    const mit = kampf(hand, { gaeste: [id] }), ohne = kampf(hand); vor(mit); ohne.kampf!.haende = mit.kampf!.haende;
    pruefe(wert(mit, n), wert(ohne, n));
  });
  it('jeder Gast hat einen Test', () => expect(faelle.map((f) => f[0]).sort()).toEqual(Object.keys(GAESTE).sort()));
  it('die Reihenfolge der Gäste zählt', () => expect(wert(kampf('9s 4d 2a', { gaeste: ['hexenkessel', 'blasserjunge'] }), 3).fluch).toBeGreaterThan(wert(kampf('9s 4d 2a', { gaeste: ['blasserjunge', 'hexenkessel'] }), 3).fluch));
  it('Wertung verändert nichts, bevor sie ausgespielt wird', () => { const l = kampf('9p 8s', { gaeste: ['spinnenamme', 'teppich'] }), vorher = JSON.stringify(l); wert(l, 1); expect(JSON.stringify(l)).toBe(vorher); });
  it('der Teppich frisst die Karte aus dem Deck', () => { const l = kampf('9s 8s', { gaeste: ['teppich'] }); l.kampf!.hand[0] = l.deck[0]; const n = l.deck.length; S.ausspielen(l, [l.deck[0].id]); expect(l.deck).toHaveLength(n - 1); expect(l.gaeste[0].bonus).toBe(0.2); });
  it('das letzte Ereignis zeigt den Endstand', () => { const w = wert(kampf('9s 9d', { gaeste: ['hexenkessel', 'kerzenkind'] }), 2), e = w.ereignisse.at(-1)!; expect([e.standSeelen, e.standFluch]).toEqual([w.seelen, w.fluch]); });
});

describe('Flüche der Hausherren', () => {
  it('Gestohlene Blicke: jede dritte Karte verdeckt, Handname bleibt ungewiss', () => { const l = S.neuerLauf(3); l.tor = 2; Object.assign(l.gegner[2], { figur: 'kraehenwitwe', fluch: 'verdeckt' }); S.kaempfen(l); expect(l.kampf!.verdeckt).toHaveLength(2); expect(S.handname(l, [l.kampf!.verdeckt[0]])).toBe('Ungewiss'); });
  it('verdeckte Karten liegen rechts und verraten ihren Rang nicht', () => { const l = S.neuerLauf(3); l.tor = 2; Object.assign(l.gegner[2], { figur: 'kraehenwitwe', fluch: 'verdeckt' }); S.kaempfen(l); expect(l.kampf!.hand.slice(-2).map((x) => x.id).sort()).toEqual([...l.kampf!.verdeckt].sort()); });
  it('das Netz klebt schon in der ersten Hand', () => { const l = S.neuerLauf(3); l.tor = 2; Object.assign(l.gegner[2], { figur: 'achtaeugige', fluch: 'netz' }); S.kaempfen(l); expect(l.kampf!.gebunden).toHaveLength(2); });
  it('Schmelze: höchste Restkarte verschwindet', () => { const l = kampf('2s 14d 5a', { fluch: 'schmelze' }), z = S.ausspielen(l, erste(l, 1)); expect(z.geschmolzen?.rang).toBe(14); expect(l.kampf!.hand).not.toContain(z.geschmolzen); });
  it('Ertränkt: meistgespielte Hand macht keinen Schaden', () => { const l = kampf('9s 9d 4a', { fluch: 'ertraenkt', ziel: 'paar' }); expect(S.ausspielen(l, erste(l, 2)).schaden).toBe(0); });
  it('Keine Zwillinge: Paar gesperrt, Drilling erlaubt', () => { expect(wert(kampf('9s 9d', { fluch: 'zwillinge' }), 2).gesperrt).toBeTruthy(); expect(wert(kampf('9s 9d 9a', { fluch: 'zwillinge' }), 3).gesperrt).toBeNull(); });
  it('Zurückgedreht: heilt 8 %', () => { const l = kampf('2s 3d', { fluch: 'heilung', leben: 1000 }); l.kampf!.leben = 500; const z = S.ausspielen(l, erste(l, 1)); expect(z.heilung).toBe(80); expect(l.kampf!.leben).toBe(500 - z.schaden + 80); });
  it('Eingesponnen: zwei Karten nicht spielbar', () => { const l = kampf('2s 3d 4a 5p 6s', { fluch: 'netz' }); S.ausspielen(l, erste(l, 1)); const g = l.kampf!.gebunden; expect(g).toHaveLength(2); expect(() => S.ausspielen(l, [g[0]])).toThrow(); });
  it('Verrußt: Farbe gibt nichts', () => { const l = kampf('9s 9d', { fluch: 'farbe', ziel: 'schaedel', gaeste: ['totengraeber'] }); expect(wert(l, 2).ereignisse).toHaveLength(1); });
  it('Schlummer: schlafender Gast wechselt', () => { const l = kampf('2s 3d 4a', { fluch: 'schlaf', gaeste: ['hexenkessel', 'pfandleiher'] }); expect(wert(l, 1).fluch).toBe(1); S.ausspielen(l, erste(l, 1)); expect(wert(l, 1).fluch).toBe(6); });
  it('Salzzoll: Abwurf kostet 3 Münzen', () => { const l = kampf('2s 3d', { fluch: 'zoll' }); l.muenzen = 4; S.abwerfen(l, erste(l, 1)); expect(l.muenzen).toBe(1); expect(() => S.abwerfen(l, erste(l, 1))).toThrow(); });
  it('Kenn ich schon: Wiederholung heilt', () => { const l = kampf('2s 3d', { fluch: 'echo', leben: 1000 }); S.ausspielen(l, erste(l, 1)); const a = l.kampf!.leben; l.kampf!.hand = k('4s 9d'); const z = S.ausspielen(l, erste(l, 1)); expect(z.schaden).toBe(0); expect(l.kampf!.leben).toBeGreaterThan(a); });
  it('Zwei Gesichter: zweiter Fluch ab halber Lebenskraft', () => { const l = kampf('9s 9d', { fluch: 'doppel', leben: 100 }); l.kampf!.leben = 51; expect(S.ausspielen(l, erste(l, 1)).neuerFluch).toBeTruthy(); expect(l.kampf!.flueche).toHaveLength(2); });
  it('jeder Fluch gehört genau einem Hausherrn', () => { const f = Object.values(FIGUREN).flatMap((x) => (x.fluch ? [x.fluch] : [])); expect(new Set(f).size).toBe(f.length); expect(f.sort()).toEqual(Object.keys(FLUECHE).sort()); expect(HERREN).toHaveLength(10); });
});

describe('Ablauf', () => {
  it('die drei Gegner einer Nacht haben verschiedene Körper', () => { for (let s = 1; s < 200; s++) expect(new Set(S.neuerLauf(s).gegner.map((g) => FIGUREN[g.figur].art)).size).toBe(3); });
  it('gleicher Seed ergibt gleichen Run', () => { const a = S.neuerLauf(42), b = S.neuerLauf(42); S.kaempfen(a); S.kaempfen(b); expect(a).toEqual(b); });
  it('Speichern mitten im Kampf ändert den weiteren Verlauf nicht', () => { const a = S.neuerLauf(9); S.kaempfen(a); const b = JSON.parse(JSON.stringify(a)) as Lauf; for (const l of [a, b]) { S.abwerfen(l, erste(l, 3)); S.ausspielen(l, erste(l, 2)); } expect(b).toEqual(a); });
  it('Lebenskraft steigt streng an, auch endlos', () => { const v = Array.from({ length: 14 }, (_, i) => [0, 1, 2].map((t) => S.lebenskraft(i + 1, t))); for (let i = 1; i < v.length; i++) for (let t = 0; t < 3; t++) expect(v[i][t]).toBeGreaterThan(v[i - 1][t]); });
  it('Hausherr ist nicht überspringbar, Überspringen bringt kein Geld und keinen Laden', () => { const l = S.neuerLauf(5); l.pfaender = ['salzkreis', 'kerze']; S.ueberspringen(l); S.ueberspringen(l); expect(l.muenzen).toBe(5); expect(l.phase).toBe('auswahl'); expect(() => S.ueberspringen(l)).toThrow(); });
  it('Sieg führt über Beute und Laden zum nächsten Gegner', () => { const l = S.neuerLauf(5); S.kaempfen(l); l.kampf!.leben = 1; expect(S.ausspielen(l, erste(l, 1)).ende).toBe('sieg'); S.einstreichen(l); expect(l.muenzen).toBe(5 + 4 + 3 + 1); expect(l.phase).toBe('laden'); S.ladenVerlassen(l); expect([l.phase, l.tor]).toEqual(['auswahl', 1]); });
  it('ohne Hände verloren', () => { const l = kampf('2s 3d 4a 5p'); l.kampf!.haende = 1; expect(S.ausspielen(l, erste(l, 1)).ende).toBe('niederlage'); expect(l.phase).toBe('verloren'); });
  it('Sieg in Nacht 8, danach endlos', () => { const l = S.neuerLauf(5); l.nacht = 8; l.tor = 2; S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); expect(l.phase).toBe('gewonnen'); S.weiterEndlos(l); S.ladenVerlassen(l); expect(l.nacht).toBe(9); });
});

describe('Pfänder', () => {
  const mit = (p: string) => { const l = S.neuerLauf(5); l.pfaender = [p, 'blutgeld']; S.ueberspringen(l); return l; };
  const imLaden = (l: Lauf) => { S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); return l; };
  const boss = (l: Lauf) => { S.ueberspringen(l); Object.assign(l.gegner[2], { fluch: 'zwillinge', leben: 1000 }); S.kaempfen(l); return l; };
  const pruefung: Record<string, () => void> = {
    blutgeld: () => expect(mit('blutgeld').muenzen).toBe(12), gastrecht: () => expect(imLaden(mit('gastrecht')).laden!.waren[0].preis).toBe(0), salzkreis: () => expect(boss(mit('salzkreis')).kampf!.max).toBe(750),
    scherbe: () => expect(imLaden(mit('scherbe')).laden!.waren[0].glanz).toBeTruthy(),
    drittehand: () => { const l = mit('drittehand'); S.kaempfen(l); expect([l.kampf!.haende, l.kampf!.abwuerfe]).toEqual([5, 4]); }, altesbuch: () => expect(mit('altesbuch').stufen.paar).toBe(3), fremder: () => expect(mit('fremder').gaeste).toHaveLength(1),
    wuerfel: () => { const l = imLaden(mit('wuerfel')); const m = l.muenzen; for (let i = 0; i < 3; i++) S.neuMischen(l); expect(l.muenzen).toBe(m); S.neuMischen(l); expect(l.muenzen).toBe(m - 4); }, kerze: () => { const l = boss(mit('kerze')); l.kampf!.hand = k('9s 9d 2a'); expect(wert(l, 2).gesperrt).toBeNull(); l.kampf!.zuege = 2; expect(wert(l, 2).gesperrt).toBeTruthy(); },
  };
  it.each(Object.keys(PFAENDER))('%s', (p) => pruefung[p]());
});

describe('Laden', () => {
  const laden = () => { const l = S.neuerLauf(11); S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); l.muenzen = 100; return l; };
  it.each(Object.keys(RITUALE).filter((r) => r !== 'weihe'))('Ritual %s', (id) => {
    const l = laden(); l.laden!.waren = [{ art: 'ritual', id, preis: 3 }]; S.kaufen(l, 0); const r = l.laden!.ritual!, x = { ...r.karten[0] }, n = l.deck.length; expect(r.karten).toHaveLength(6); expect(() => S.ladenVerlassen(l)).toThrow();
    S.ritualVollziehen(l, [x.id]); const y = l.deck.find((c) => c.id === x.id); const { tat } = RITUALE[id];
    if (tat === 'weg') expect(y).toBeUndefined(); else if (tat === 'kopie') expect(l.deck).toHaveLength(n + 1); else if (tat === 'farbe') expect(y!.farbe).toBe(r.ziel); else if (tat === 'rang') expect(y!.rang).toBe(x.rang === 14 ? 2 : x.rang + 1); else if (tat === 'glanz') expect(y!.glanz).toBeTruthy(); else expect(y!.zauber).toBe(tat);
  });
  it('Nachtweihe gibt sofort Glanz und ist sonst nicht kaufbar', () => { const l = laden(); l.laden!.waren = [{ art: 'ritual', id: 'weihe', preis: 6 }]; expect(() => S.kaufen(l, 0)).toThrow(); l.gaeste = [{ id: 'echo', wert: 2, bonus: 0 }]; S.kaufen(l, 0); expect(l.gaeste[0].glanz).toBeTruthy(); expect(l.laden!.ritual).toBeNull(); });
  it.each(Object.keys(ERBE))('Erbstück %s', (id) => {
    const l = laden(); l.laden!.erbstueck = id; S.erbstueckKaufen(l); expect(l.muenzen).toBe(100 - ERBE[id].preis); l.muenzen = 40;
    if (id === 'stuhl') expect(S.plaetze(l)).toBe(6); if (id === 'sparschwein') expect(S.zinsen(l)).toBe(8); else expect(S.zinsen(l)).toBe(4);
    S.ladenVerlassen(l); S.kaempfen(l); if (id === 'knochenhand') expect(l.kampf!.haende).toBe(5); if (id === 'muellgrube') expect(l.kampf!.abwuerfe).toBe(4); if (id === 'aermel') expect(l.kampf!.hand).toHaveLength(9);
    l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); if (id === 'schaukasten') expect(l.laden!.waren).toHaveLength(4); if (id === 'gluecksmuenze') expect(S.mischpreis(l)).toBe(2); if (id === 'schuldschein') { const w = l.laden!.waren[0]; expect(w.preis).toBe(GAESTE[w.id].preis + (w.glanz ? GLANZ[w.glanz].preis : 0) - 1); };
  });
  it('Seite hebt die Stufe, voller Tisch blockiert Gäste', () => { const l = laden(); l.laden!.waren = [{ art: 'seite', id: 'flush', preis: 3 }, { art: 'gast', id: 'echo', preis: 7 }]; S.kaufen(l, 0); expect(l.stufen.flush).toBe(2); l.gaeste = Array.from({ length: 5 }, () => ({ id: 'hexenkessel', wert: 2, bonus: 0 })); expect(() => S.kaufen(l, 0)).toThrow(); S.verkaufen(l, 0); S.kaufen(l, 0); expect(l.gaeste.at(-1)!.id).toBe('echo'); });
});

describe('Gäste außerhalb der Wertung', () => {
  const mit = (id: string, hand: string) => kampf(hand, { gaeste: [id] });
  const siegen = (l: Lauf) => { l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); };
  it('Taschendieb, Lumpensammler und Aschemann reagieren auf passende Abwürfe', () => {
    let l = mit('taschendieb', '2s 3d 4a'); const m = l.muenzen; expect(S.abwerfen(l, erste(l, 2))).toEqual([]); expect(l.muenzen).toBe(m); expect(S.abwerfen(l, erste(l, 1))).toEqual([0]); expect(l.muenzen).toBe(m + 2);
    l = mit('lumpensammler', '2s 3d 4a 5p 7s'); S.abwerfen(l, erste(l, 5)); expect(l.gaeste[0].bonus).toBe(10);
    l = mit('aschemann', '9s 9d 4a 5p'); S.abwerfen(l, erste(l, 2)); expect(l.gaeste[0].bonus).toBe(1); S.ausspielen(l, erste(l, 1)); expect(l.gaeste[0].bonus).toBe(0);
  });
  it('schlafende Gäste reagieren nicht auf Abwürfe', () => { const l = kampf('2s 3d', { gaeste: ['taschendieb'], fluch: 'schlaf' }); expect(S.abwerfen(l, erste(l, 1))).toEqual([]); });
  it('Blutegel wächst nur bei großen Treffern', () => { const l = mit('blutegel', '9s 8d'); Object.assign(l.kampf!, { leben: 30, max: 30 }); S.ausspielen(l, erste(l, 1)); expect(l.gaeste[0].bonus).toBe(0.1); });
  it('Fluchfresser, Geizhals, Falschspieler, Erbschleicher bei Sieg', () => {
    let l = mit('fluchfresser', '9s'); l.tor = 2; siegen(l); expect(l.gaeste[0].bonus).toBe(0.5); l = mit('geizhals', '9s'); siegen(l); expect(l.gaeste[0].bonus).toBe(3);
    l = mit('falschspieler', '9s'); siegen(l); expect(l.beute!.gaeste).toBe(5); l = mit('erbschleicher', '9s'); l.erbe = ['stuhl', 'aermel']; siegen(l); expect(l.beute!.gaeste).toBe(4);
  });
  it('Fährmann beim Überspringen, Regelgäste im Kampf', () => {
    let l = S.neuerLauf(5); l.gaeste = [{ id: 'faehrmann', wert: 2, bonus: 0 }]; l.pfaender = ['kerze', 'kerze']; S.ueberspringen(l); expect(l.muenzen).toBe(10);
    l = S.neuerLauf(5); l.gaeste = ['kellermeister', 'kinderfrau', 'bauchredner'].map((id) => ({ id, wert: 2, bonus: 0 })); S.kaempfen(l); expect([l.kampf!.haende, l.kampf!.abwuerfe, l.kampf!.hand.length]).toEqual([5, 3, 10]);
  });
  it('Stuhltänzer rechts und Doppelgängerin wechselt', () => {
    expect(wert(kampf('9s', { gaeste: ['pfandleiher', 'stuhltaenzer'] }), 1).fluch).toBeCloseTo(1.6);
    const l = kampf('9s', { gaeste: ['hexenkessel', 'doppelgaengerin', 'pfandleiher'] }); expect(wert(l, 1).fluch).toBe(11); l.kampf!.zuege = 1; expect(wert(l, 1).fluch).toBe(6);
  });
});

describe('Päckchen', () => {
  const laden = () => { const l = S.neuerLauf(11, { gesperrt: ['zahnfee'] }); S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); l.muenzen = 100; return l; };
  it('zwei liegen aus, das erste ist ohne Gäste immer ein Sarg, Mischen lässt sie liegen', () => { const l = laden(); expect(l.laden!.paeckchen).toHaveLength(2); expect(l.laden!.paeckchen[0]).toBe('sarg'); const v = [...l.laden!.paeckchen]; S.neuMischen(l); expect(l.laden!.paeckchen).toEqual(v); });
  it.each(Object.keys(PAECKCHEN))('%s', (id) => {
    const l = laden(), def = PAECKCHEN[id], vorher = { deck: l.deck.length, stufen: Object.values(l.stufen).reduce((a, b) => a + b) }; l.laden!.paeckchen = [id]; S.paeckchenOeffnen(l, 0);
    expect(l.muenzen).toBe(100 - def.preis); expect(l.laden!.offen!.waren).toHaveLength(def.zeigt); expect(() => S.ladenVerlassen(l)).toThrow(); expect(() => S.neuMischen(l)).toThrow();
    if (def.art !== 'karte') expect(new Set(l.laden!.offen!.waren.map((w) => w.id)).size).toBe(def.zeigt);
    for (let i = 0; i < def.nimmt; i++) S.paeckchenNehmen(l, 0);
    expect(l.laden!.offen).toBeNull();
    if (def.art === 'gast') expect(l.gaeste).toHaveLength(def.nimmt); if (def.art === 'karte') { expect(l.deck).toHaveLength(vorher.deck + def.nimmt); expect(new Set(l.deck.map((c) => c.id)).size).toBe(l.deck.length); }
    if (def.art === 'seite') expect(Object.values(l.stufen).reduce((a, b) => a + b)).toBe(vorher.stufen + def.nimmt); if (def.art === 'ritual') expect(l.laden!.ritual).not.toBeNull();
  });
  it('voller Tisch: erst verkaufen, dann nehmen', () => { const l = laden(); l.gaeste = ['echo', 'pfandleiher', 'rabenpost', 'teppich', 'kellerhund'].map((id) => ({ id, wert: 2, bonus: 0 })); l.laden!.paeckchen = ['sarg']; S.paeckchenOeffnen(l, 0); expect(() => S.paeckchenNehmen(l, 0)).toThrow(); S.verkaufen(l, 0); S.paeckchenNehmen(l, 0); expect(l.gaeste).toHaveLength(5); });
  it('gesperrte Gäste tauchen nirgends auf', () => { const zu = gesperrt(neuesProfil()); for (let s = 1; s < 40; s++) { const l = S.neuerLauf(s, { gesperrt: zu }); S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); l.muenzen = 99; l.laden!.paeckchen = ['gruft']; const ids = l.laden!.waren.map((w) => w.id); S.paeckchenOeffnen(l, 0); for (const id of [...ids, ...l.laden!.offen!.waren.map((w) => w.id)]) expect(zu).not.toContain(id); } });
  it('Schulmeister hebt eine zweite Hand', () => { const l = laden(); l.gaeste = [{ id: 'schulmeister', wert: 2, bonus: 0 }]; l.laden!.waren = [{ art: 'seite', id: 'flush', preis: 3 }]; S.kaufen(l, 0); expect(Object.values(l.stufen).reduce((a, b) => a + b)).toBe(12); expect(l.stufen.flush).toBe(2); });
  it('Kesselflicker senkt, Stufe 4 hebt die Preise', () => { const l = laden(); l.gaeste = [{ id: 'kesselflicker', wert: 2, bonus: 0 }]; expect(S.packpreis(l, 'sarg')).toBe(5); l.gaeste = []; l.grad = 4; expect(S.packpreis(l, 'sarg')).toBe(7); });
});

describe('Decks und Stufen', () => {
  const pruefung: Record<string, (l: Lauf) => void> = {
    alt: (l) => expect(l.deck).toHaveLength(52), knochen: (l) => { expect(l.deck).toHaveLength(44); expect(l.kampf!.abwuerfe).toBe(2); }, grab: (l) => { expect(l.deck.filter((c) => c.farbe === 'schaedel')).toHaveLength(26); expect(l.muenzen).toBe(0); },
    pfand: (l) => expect(S.preisgeld(l, 0)).toBe(3), fluch: (l) => { expect(l.deck.filter((c) => c.zauber === 'besessen')).toHaveLength(10); expect(l.kampf!.hand).toHaveLength(7); }, bibliothek: (l) => { expect(l.stufen.paar).toBe(2); expect(S.plaetze(l)).toBe(4); },
    erben: (l) => { expect(l.erbe).toHaveLength(2); l.muenzen = 40; expect(S.zinsen(l)).toBe(0); }, gastmahl: (l) => { expect(S.plaetze(l)).toBe(7); expect(l.kampf!.haende).toBe(3); },
  };
  it.each(Object.keys(DECKS))('Deck %s', (deck) => { const l = S.neuerLauf(3, { deck }); S.kaempfen(l); pruefung[deck](l); });
  it('Stufen bauen aufeinander auf', () => {
    const n = (grad: number, nacht = 1) => { const l = S.neuerLauf(3, { grad }); while (l.nacht < nacht) { l.tor = 2; l.phase = 'laden'; l.laden = { ritual: null, offen: null } as Lauf['laden']; S.ladenVerlassen(l); } return l; };
    expect(n(1).gegner[0].leben).toBe(220); expect(n(2).gegner[0].leben).toBe(250); expect(n(2).gegner[1].fluch).toBeUndefined(); expect(n(3).gegner[1].fluch).toBeTruthy(); const f = n(5); S.kaempfen(f); expect(f.kampf!.abwuerfe).toBe(2);
    expect(n(6, 3).gegner[2].zweit).toBeUndefined(); const h = n(6, 4); expect(h.gegner[2].zweit).toBeTruthy(); h.tor = 2; S.kaempfen(h); expect(new Set(h.kampf!.flueche).size).toBe(2); expect(GRADE).toHaveLength(6);
  });
  it('alte Spielstände laufen weiter', () => { const l = S.neuerLauf(8); S.kaempfen(l); const alt = JSON.parse(JSON.stringify(l)); alt.v = 1; for (const f of ['deckart', 'grad', 'gesperrt', 'verkauft', 'verbucht']) delete alt[f]; delete alt.kampf.abgeworfen; expect(S.nachziehen(alt)).toEqual(l); });
});

describe('Freischaltungen', () => {
  it('gehören zu echten Gästen oder Decks, das Startdeck ist frei', () => { for (const id of Object.keys(FREISCHALTUNGEN)) expect(id in GAESTE || id in DECKS).toBe(true); expect(istFrei(neuesProfil(), 'alt')).toBe(true); });
  const leer = () => { const l = S.neuerLauf(5); S.kaempfen(l); return l; };
  const erfuellt: Record<string, (l: Lauf) => void> = {
    knochen: (l) => (l.nacht = 3), grab: (l) => (l.gespielt.flush = 5), pfand: (l) => (l.uebersprungen = 4), fluch: (l) => (l.nacht = 4), bibliothek: (l) => (l.stufen.paar = 6), erben: (l) => (l.erbe = ['a', 'b', 'c']), gastmahl: (l) => (l.phase = 'gewonnen'),
    doppelgaengerin: (l) => (l.gaeste = ['echo', 'pfandleiher', 'rabenpost', 'teppich', 'kellerhund'].map((id) => ({ id, wert: 1, bonus: 0 }))), exorzistin: (l) => (l.nacht = 5), fluchfresser: (l) => (l.nacht = 6), blutegel: (l) => (l.besterTreffer = 5000), henker: (l) => (l.besterTreffer = 25000),
    zahnfee: (l) => (l.gespielt.vierling = 1), bauchredner: (l) => (l.gespielt.strassenflush = 1), goldzahn: (l) => (l.muenzen = 40), erbschleicher: (l) => (l.erbe = ['a', 'b']), faehrmann: (l) => (l.uebersprungen = 2), medium: (l) => l.deck.slice(0, 5).forEach((c) => (c.zauber = 'beseelt')), reliquienhaendler: (l) => l.deck.slice(0, 3).forEach((c) => (c.zauber = 'beseelt')),
    ascheurne: (l) => l.deck.splice(0, 6), lichterkoenigin: (l) => (l.gaeste = ['echo', 'rabenpost', 'teppich'].map((id) => ({ id, wert: 1, bonus: 0, glanz: 'silber' as const }))), goldkoenig: (l) => (l.muenzen = 60), trumpfkoenig: (l) => (l.phase = 'gewonnen'),
    schulmeister: (l) => (l.stufen.paar = 4), meuchlerin: (l) => (l.phase = 'beute'), kellermeister: (l) => { l.phase = 'beute'; l.kampf!.haende = 0; }, geizhals: (l) => { l.phase = 'beute'; l.tor = 2; }, stuhltaenzer: (l) => (l.verkauft = 3),
  };
  it.each(Object.keys(FREISCHALTUNGEN))('%s', (id) => { const p = neuesProfil(); expect(abgleichen(p, leer()).ids).toEqual([]); const l = leer(); erfuellt[id](l); expect(abgleichen(p, l).ids).toContain(id); expect(abgleichen(p, l).ids).toEqual([]); expect(istFrei(p, id)).toBe(true); });
  it('ein Sieg zählt genau einmal und öffnet die nächste Stufe', () => { const p = neuesProfil(), l = leer(); l.phase = 'gewonnen'; expect(abgleichen(p, l).grad).toBe(true); abgleichen(p, l); expect([p.siege, p.grad, p.deckGrad.alt]).toEqual([1, 2, 1]); });
});

describe('Glanz und neue Kartenzauber', () => {
  const eine = (x: Partial<Karte>) => { const l = kampf('9s 4d'); Object.assign(l.kampf!.hand[0], x); return wert(l, 1); }, ohne = wert(kampf('9s 4d'), 1);
  it('auf Karten', () => { expect(eine({ glanz: 'silber' }).seelen - ohne.seelen).toBe(45); expect(eine({ glanz: 'blutglas' }).fluch - ohne.fluch).toBe(7); expect(eine({ glanz: 'irrlicht' }).fluch).toBeCloseTo(ohne.fluch * 1.4); expect(eine({ zauber: 'brennend' }).fluch).toBeCloseTo(ohne.fluch * 1.6); });
  it('auf Gästen: Silber und Blutglas vor, Irrlicht nach ihrer Wirkung', () => { const g = (glanz: Glanz) => { const l = kampf('9s', { gaeste: ['hexenkessel'] }); l.gaeste[0].glanz = glanz; return wert(l, 1); }; expect(g('silber').seelen - ohne.seelen).toBe(45); expect(g('blutglas').fluch).toBe(1 + 7 + 5); expect(g('irrlicht').fluch).toBeCloseTo((1 + 5) * 1.4); });
  it('schlafende Gäste glänzen nicht', () => { const l = kampf('9s', { gaeste: ['pfandleiher'], fluch: 'schlaf' }); l.gaeste[0].glanz = 'blutglas'; expect(wert(l, 1).fluch).toBe(1); });
  it('Lauernd wirkt nur auf der Hand', () => { const l = kampf('9s 4d'); l.kampf!.hand[1].zauber = 'lauernd'; expect(wert(l, 1).fluch).toBeCloseTo(1.3); expect(werte(l, [l.kampf!.hand[1]]).fluch).toBe(1); });
  it('Grabgold zahlt bei Sieg für Gast und Handkarte', () => { const l = kampf('9s 4d 5a', { gaeste: ['hexenkessel'], leben: 1 }); l.gaeste[0].glanz = 'gold'; l.kampf!.hand[0].glanz = l.kampf!.hand[1].glanz = 'gold'; S.ausspielen(l, erste(l, 1)); expect(l.beute!.gaeste).toBe(6); });
  it('Schattenriss braucht keinen Stuhl', () => { const l = S.neuerLauf(5); l.gaeste = Array.from({ length: 5 }, () => ({ id: 'hexenkessel', wert: 2, bonus: 0 })); expect(S.kaufbar(l, { art: 'gast', id: 'echo', preis: 0 })).toBeTruthy(); expect(S.kaufbar(l, { art: 'gast', id: 'echo', preis: 0, glanz: 'schatten' })).toBeNull(); l.gaeste.push({ id: 'echo', wert: 2, bonus: 0, glanz: 'schatten' }); expect(S.plaetze(l)).toBe(6); });
  it('brennende Karten zerfallen nach 4 Händen, auch nach dem Laden, und nähren die Ascheurne', () => {
    let l = kampf('9s', { gaeste: ['ascheurne'] }); const id = l.deck[0].id; l.deck[0].zauber = 'brennend';
    for (let i = 0; i < 4; i++) { expect(l.deck.some((c) => c.id === id)).toBe(true); l.kampf!.hand = [structuredClone(l.deck.find((c) => c.id === id)!), ...k('2d 3a')]; l.kampf!.haende = 4; S.ausspielen(l, [id]); l = JSON.parse(JSON.stringify(l)); }
    expect(l.deck.some((c) => c.id === id)).toBe(false); expect(l.gaeste[0].bonus).toBe(0.15);
  });
  it('Glanz kommt vor, und das Prisma verdoppelt ihn', () => { const n = (erbe: string[]) => { const l = S.neuerLauf(5); l.erbe = erbe; return Array.from({ length: 4000 }, () => glanzWuerfeln(l)).filter(Boolean).length / 4000; }; expect(n([])).toBeCloseTo(0.16, 1); expect(n(['prisma'])).toBeCloseTo(0.32, 1); });
});

describe('Neue Gäste außerhalb der Wertung', () => {
  it('Kartenhaus wächst und stürzt beim Abwurf ein', () => { const l = kampf('2s 3d 4a 5p', { gaeste: ['kartenhaus'] }); S.ausspielen(l, erste(l, 1)); expect(l.gaeste[0].bonus).toBe(2); S.abwerfen(l, erste(l, 1)); expect(l.gaeste[0].bonus).toBe(0); });
  it('Totenschmaus sammelt Abwürfe für genau eine Hand', () => { const l = kampf('9s 13d 4a 5p', { gaeste: ['totenschmaus'] }); S.abwerfen(l, erste(l, 2)); expect(l.gaeste[0].bonus).toBe(38); S.ausspielen(l, erste(l, 1)); expect(l.gaeste[0].bonus).toBe(0); });
  it('Auktionator wächst nur an anderen Verkäufen', () => { const l = kampf('2s', { gaeste: ['auktionator', 'echo'] }); S.verkaufen(l, 1); expect(l.gaeste[0].bonus).toBe(0.2); });
  it('Blutpakt kostet Münzen und ruht ohne', () => { const l = kampf('2s 3d', { gaeste: ['blutpakt'] }); l.muenzen = 3; S.ausspielen(l, erste(l, 1)); expect(l.muenzen).toBe(1); expect(wert(l, 1).fluch).toBe(1); });
  it('Totenwache gibt 2 Hände und geht', () => { const l = kampf('2s 3d 4a', { gaeste: ['totenwache', 'echo'] }); l.kampf!.haende = 1; const z = S.ausspielen(l, erste(l, 1)); expect([z.gerettet, z.ende, l.kampf!.haende]).toEqual(['totenwache', null, 2]); expect(l.gaeste.map((g) => g.id)).toEqual(['echo']); });
  it('Sensenmann holt fast besiegte Gegner', () => { const l = kampf('2s 3d', { gaeste: ['sensenmann'], leben: 1000 }); l.kampf!.leben = 150; expect(S.ausspielen(l, erste(l, 1)).ende).toBe('sieg'); });
  it('Chirurg zahlt nur für saubere Siege', () => { const l = kampf('9s', { gaeste: ['chirurg'], leben: 14 }); S.ausspielen(l, erste(l, 1)); expect(l.beute!.gaeste).toBe(7); const m = kampf('9s', { gaeste: ['chirurg'], leben: 5 }); S.ausspielen(m, erste(m, 1)); expect(m.beute!.gaeste).toBe(0); });
  it('Vergolderin verleiht nach dem Hausherrn Glanz, Goldkönig vergoldet dauerhaft', () => { const l = kampf('9s', { gaeste: ['vergolderin'], leben: 1 }); l.tor = 2; S.ausspielen(l, erste(l, 1)); expect(l.gaeste[0].glanz).toBeTruthy(); const m = kampf('9s 2d', { gaeste: ['goldkoenig'] }); m.kampf!.hand[0] = m.deck[0]; S.ausspielen(m, [m.deck[0].id]); expect(m.deck[0].zauber).toBe('vergoldet'); });
  it('Kuppler verlangt gleiche Seltenheit', () => expect(wert(kampf('9s', { gaeste: ['pfandleiher', 'kuppler', 'teppich'] }), 1).fluch).toBe(1));
  it('Lichterkönigin trägt immer Irrlicht, Königsgrab zeigt nur sehr seltene und legendäre Gäste', () => {
    const l = S.neuerLauf(5); S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); let licht = 0;
    for (let i = 0; i < 80; i++) { l.muenzen = 99; l.laden!.offen = null; l.laden!.paeckchen = ['thron']; S.paeckchenOeffnen(l, 0); for (const w of l.laden!.offen!.waren) { expect(GAESTE[w.id].selten).toBeGreaterThan(1); if (w.id === 'lichterkoenigin') { licht++; expect(w.glanz).toBe('irrlicht'); } } } expect(licht).toBeGreaterThan(0);
  });
});

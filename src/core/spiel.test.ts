import { describe, expect, it } from 'vitest';
import type { Farbe, FluchId, Karte, Lauf } from './typen.ts';
import { erkenne } from './haende.ts';
import { werte } from './wertung.ts';
import * as S from './lauf.ts';
import { GAESTE } from '../inhalt/gaeste.ts';
import { FIGUREN, FLUECHE, HERREN } from '../inhalt/gegner.ts';
import { ERBE, PFAENDER, RITUALE } from '../inhalt/waren.ts';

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
    drittehand: () => { const l = mit('drittehand'); S.kaempfen(l); expect([l.kampf!.haende, l.kampf!.abwuerfe]).toEqual([5, 4]); }, altesbuch: () => expect(mit('altesbuch').stufen.paar).toBe(3), fremder: () => expect(mit('fremder').gaeste).toHaveLength(1),
    wuerfel: () => { const l = imLaden(mit('wuerfel')); const m = l.muenzen; for (let i = 0; i < 3; i++) S.neuMischen(l); expect(l.muenzen).toBe(m); S.neuMischen(l); expect(l.muenzen).toBe(m - 4); }, kerze: () => { const l = boss(mit('kerze')); l.kampf!.hand = k('9s 9d 2a'); expect(wert(l, 2).gesperrt).toBeNull(); l.kampf!.zuege = 2; expect(wert(l, 2).gesperrt).toBeTruthy(); },
  };
  it.each(Object.keys(PFAENDER))('%s', (p) => pruefung[p]());
});

describe('Laden', () => {
  const laden = () => { const l = S.neuerLauf(11); S.kaempfen(l); l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); l.muenzen = 100; return l; };
  it.each(Object.keys(RITUALE))('Ritual %s', (id) => {
    const l = laden(); l.laden!.waren = [{ art: 'ritual', id, preis: 3 }]; S.kaufen(l, 0); const r = l.laden!.ritual!, x = { ...r.karten[0] }, n = l.deck.length; expect(r.karten).toHaveLength(6); expect(() => S.ladenVerlassen(l)).toThrow();
    S.ritualVollziehen(l, [x.id]); const y = l.deck.find((c) => c.id === x.id); const { tat } = RITUALE[id];
    if (tat === 'weg') expect(y).toBeUndefined(); else if (tat === 'kopie') expect(l.deck).toHaveLength(n + 1); else if (tat === 'farbe') expect(y!.farbe).toBe(r.ziel); else if (tat === 'rang') expect(y!.rang).toBe(x.rang === 14 ? 2 : x.rang + 1); else expect(y!.zauber).toBe(tat);
  });
  it.each(Object.keys(ERBE))('Erbstück %s', (id) => {
    const l = laden(); l.laden!.erbstueck = id; S.erbstueckKaufen(l); expect(l.muenzen).toBe(100 - ERBE[id].preis); l.muenzen = 40;
    if (id === 'stuhl') expect(S.plaetze(l)).toBe(6); if (id === 'sparschwein') expect(S.zinsen(l)).toBe(8); else expect(S.zinsen(l)).toBe(4);
    S.ladenVerlassen(l); S.kaempfen(l); if (id === 'knochenhand') expect(l.kampf!.haende).toBe(5); if (id === 'muellgrube') expect(l.kampf!.abwuerfe).toBe(4); if (id === 'aermel') expect(l.kampf!.hand).toHaveLength(9);
    l.kampf!.leben = 1; S.ausspielen(l, erste(l, 1)); S.einstreichen(l); if (id === 'schaukasten') expect(l.laden!.waren).toHaveLength(4); if (id === 'gluecksmuenze') expect(S.mischpreis(l)).toBe(2); if (id === 'schuldschein') expect(l.laden!.waren[0].preis).toBe(GAESTE[l.laden!.waren[0].id].preis - 1);
  });
  it('Seite hebt die Stufe, voller Tisch blockiert Gäste', () => { const l = laden(); l.laden!.waren = [{ art: 'seite', id: 'flush', preis: 3 }, { art: 'gast', id: 'echo', preis: 7 }]; S.kaufen(l, 0); expect(l.stufen.flush).toBe(2); l.gaeste = Array.from({ length: 5 }, () => ({ id: 'hexenkessel', wert: 2, bonus: 0 })); expect(() => S.kaufen(l, 0)).toThrow(); S.verkaufen(l, 0); S.kaufen(l, 0); expect(l.gaeste.at(-1)!.id).toBe('echo'); });
});

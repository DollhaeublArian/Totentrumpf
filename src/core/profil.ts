import type { Lauf } from './typen.ts';
import { GRADE } from '../inhalt/decks.ts';
import { FREISCHALTUNGEN } from '../inhalt/freischaltungen.ts';

/** Was über einzelne Runs hinaus bleibt */
export interface Profil { v: 1; runs: number; siege: number; grad: number; deckGrad: Record<string, number>; frei: string[]; gesehen: string[]; besterTreffer: number; besteNacht: number }
export const neuesProfil = (): Profil => ({ v: 1, runs: 0, siege: 0, grad: 1, deckGrad: {}, frei: [], gesehen: [], besterTreffer: 0, besteNacht: 0 });
export const istFrei = (p: Profil, id: string) => !(id in FREISCHALTUNGEN) || p.frei.includes(id);
export const gesperrt = (p: Profil) => Object.keys(FREISCHALTUNGEN).filter((id) => !p.frei.includes(id));

/** Gleicht das Profil mit dem Run ab und gibt neu Freigeschaltetes zurück. Mehrfaches Aufrufen ist unschädlich. */
export function abgleichen(p: Profil, l: Lauf): { ids: string[]; grad: boolean } {
  for (const id of [...l.gaeste.map((g) => g.id), ...(l.laden?.waren ?? []).filter((w) => w.art === 'gast').map((w) => w.id), ...(l.laden?.offen?.waren ?? []).filter((w) => w.art === 'gast').map((w) => w.id)]) if (!p.gesehen.includes(id)) p.gesehen.push(id);
  p.besterTreffer = Math.max(p.besterTreffer, l.besterTreffer); p.besteNacht = Math.max(p.besteNacht, l.nacht);
  let grad = false;
  if (l.phase === 'gewonnen' && !l.verbucht) {
    l.verbucht = true; p.siege++; p.deckGrad[l.deckart] = Math.max(p.deckGrad[l.deckart] ?? 0, l.grad);
    if (l.grad === p.grad && p.grad < GRADE.length) { p.grad++; grad = true; }
  }
  const ids = Object.keys(FREISCHALTUNGEN).filter((id) => !p.frei.includes(id) && FREISCHALTUNGEN[id].wenn(l));
  p.frei.push(...ids);
  return { ids, grad };
}

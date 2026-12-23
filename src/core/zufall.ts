/** Zufall mit Zustand im Lauf: gleicher Seed, gleicher Run */
export function zufall(l: { rng: number }): number {
  l.rng = (l.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(l.rng ^ (l.rng >>> 15), 1 | l.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const eins = <T>(l: { rng: number }, a: readonly T[]): T => a[Math.floor(zufall(l) * a.length)];

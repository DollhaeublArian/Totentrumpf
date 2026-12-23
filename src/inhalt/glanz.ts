import type { Glanz, Zauber } from '../core/typen.ts';

/** Glanz: Veredelung, höchstens einer je Gast oder Karte. gewicht: Prozent im Laden */
export const GLANZ: Record<Glanz, { name: string; gast: string; karte: string; preis: number; gewicht: number }> = {
  silber: { name: 'Mondsilber', gast: '+45 Seelen mit jeder Hand.', karte: '+45 Seelen beim Werten.', preis: 2, gewicht: 6 },
  blutglas: { name: 'Blutglas', gast: '+7 Fluch mit jeder Hand.', karte: '+7 Fluch beim Werten.', preis: 3, gewicht: 4 },
  gold: { name: 'Grabgold', gast: '+3 Münzen nach jedem gewonnenen Kampf.', karte: '+3 Münzen, wenn sie beim Sieg noch auf deiner Hand ist.', preis: 3, gewicht: 3 },
  irrlicht: { name: 'Irrlicht', gast: 'Fluch ×1,4 mit jeder Hand.', karte: 'Fluch ×1,4 beim Werten.', preis: 5, gewicht: 2 },
  schatten: { name: 'Schattenriss', gast: 'Braucht keinen Stuhl.', karte: '', preis: 5, gewicht: 1 },
};
export const ZAUBER: Record<Zauber, { name: string; text: string }> = {
  beseelt: { name: 'Beseelt', text: '+30 Seelen beim Werten.' },
  besessen: { name: 'Besessen', text: '+5 Fluch beim Werten.' },
  vergoldet: { name: 'Vergoldet', text: '2 Münzen beim Werten.' },
  brennend: { name: 'Brennend', text: 'Fluch ×1,6 beim Werten. Zerfällt nach 4 Händen zu Asche.' },
  lauernd: { name: 'Lauernd', text: 'Fluch ×1,3, solange du sie auf der Hand behältst.' },
};

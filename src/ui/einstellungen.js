const SCHLUESSEL = 'totentrumpf.einstellungen';
export const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const EINST = { hintergrund: 'vollmond', ton: true, effekte: true, tempo: 1, deck: 'alt', grad: 1 };
try { Object.assign(EINST, JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}')); } catch { /* Standardwerte */ }
export const sichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(EINST)); } catch { /* gilt nur bis zum Neuladen */ } };
/** Kein Wackeln, keine Blitze */
export const sanft = () => ruhig || !EINST.effekte;

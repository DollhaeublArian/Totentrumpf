import { EINST } from './einstellungen.js';

let ac = null;
export function audio() { if (!ac && EINST.ton) try { ac = new AudioContext(); } catch { /* ohne Ton weiter */ } }
export function klang(f, dauer, vol = 0.12, typ = 'triangle', nach = 0, ende = 0) {
  if (!EINST.ton || !ac) return; const t = ac.currentTime + nach, o = ac.createOscillator(), g = ac.createGain();
  o.type = typ; o.frequency.setValueAtTime(f, t); if (ende) o.frequency.exponentialRampToValueAtTime(ende, t + dauer); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dauer + 0.02);
}
export function rauschen(dauer, vol, f, nach = 0) { if (!EINST.ton || !ac) return; const t = ac.currentTime + nach, b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dauer), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(q).connect(g).connect(ac.destination); s.start(t); }
export const tonstufe = (n) => 165 * 2 ** (([0, 3, 6, 9][n % 4] + 12 * Math.floor(n / 4)) / 12); // verminderter Akkord steigt an

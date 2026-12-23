import { Ding, W, b, brand, brandWeg, entferne, funken, neuesBild, oben, vorn, kVorn } from './buehne.js';
import { textPix } from '../bild/pixel.js';
import { klang } from './ton.js';
import { $, h } from './dom.js';
import { ruhig } from './einstellungen.js';

const GLUTROT = ['#5a0a14', '#c02a20', '#ff7a30', '#ffe0a0'];
/**
 * Eine Menüszene: gezeichnete Dinge auf dem Tisch mit echten, unsichtbaren Knöpfen darüber.
 * Jedes Teil hat einen Schlüssel. Bleibt er von einem Bild zum nächsten, wandert das Ding an seinen neuen Platz.
 * Teil: { key, sig, bild(), x, y, s, rz, z, dicke, folie, legende, von, verzug, da(d), ab(d), knopf: { name, tun, tipp(), aus, gedrueckt, klasse } }
 */
class Szene {
  constructor(huelle, welt) { this.huelle = huelle; this.welt = welt; this.teile = new Map(); this.feuer = new Map(); this.name = ''; this.tipp = h('div', { class: 'tipp', role: 'tooltip', id: huelle.id + '-tipp', hidden: true }); }
  zeige(name, liste, { feuer = [], vorlesen = [] } = {}) {
    this.name = name; this.huelle.className = name; this.huelle.hidden = false; this.tippWeg(); const da = new Set(liste.map((t) => t.key)); let n = 0;
    for (const [k, e] of this.teile) if (!da.has(k)) this.abgang(k, e);
    for (const t of liste) {
      let e = this.teile.get(t.key);
      if (!e) {
        const d = new Ding(t.bild(), { dicke: t.dicke ?? 5, schatten: t.schatten ?? true, szene: this.welt }); d.folie(t.folie, t.legende); d.starr = t.starr; e = { d, t }; this.teile.set(t.key, e); const { x, y, ...rest } = { x: t.x + 800, y: -670, ry: 2.4, rz: 0, s: t.s ?? 1, z: 0, ...t.von }; d.nach(x, y, rest).sofort();
        const los = () => { if (this.teile.get(t.key) !== e) return; e.bereit = true; this.lage(e); if (ruhig) d.sofort(); else if (e.t.knopf) klang(250 + (n % 9) * 35, 0.05, 0.05, 'square'); if (e.t.da) setTimeout(() => this.teile.get(t.key) === e && e.t.da(d), ruhig ? 0 : 190); }; ruhig ? los() : setTimeout(los, t.verzug ?? 40 + n++ * 55);
      } else if (e.t.sig !== t.sig) { neuesBild(e.d, t.bild()); e.d.folie(t.folie, t.legende); e.d.stoss(2.5, 4); }
      e.t = t; e.an = false; if (e.bereit) this.lage(e);
    }
    for (const [k, f] of this.feuer) if (!feuer.some((x) => x.key === k)) { brandWeg(f); this.feuer.delete(k); }
    for (const f of feuer) if (!this.feuer.has(f.key)) this.feuer.set(f.key, brand(f.x, f.unten, f.breite, f.hoehe, { ab: 1.2, stark: 0.75, spitz: 0.3, z: -60, ...f.art, szene: this.welt }));
    const alt = document.activeElement?.dataset?.key; this.huelle.replaceChildren(...liste.filter((t) => t.knopf).map((t) => this.knopf(this.teile.get(t.key))), this.tipp, vorlesen.length ? h('div', { class: 'vorlesen' }, vorlesen) : '');
    if (alt) this.huelle.querySelector(`[data-key="${CSS.escape(alt)}"]`)?.focus({ preventScroll: true });
  }
  knopf(e) {
    const { t, d } = e, k = t.knopf, w = (d.w * d.f.scale.x * (t.s ?? 1)) / 16, ho = (d.h * d.f.scale.y * (t.s ?? 1)) / 9;
    const hebe = () => { e.an = true; if (e.bereit) this.lage(e); if (!k.aus) klang(520, 0.03, 0.04, 'square'); k.zeigt?.(); if (k.tipp) this.tippAn(e, k.tipp()); }, senke = () => { if (this.fest === e) return; e.an = false; if (e.bereit) this.lage(e); this.tippWeg(); };
    const klick = (x) => { if (this.sperre) return; if (k.erst && x.pointerType === 'touch' && this.fest !== e) { this.fest = e; hebe(); return; } // Fingertipp zeigt zuerst die Einzelheiten
      if (this.fest) { const f = this.fest; this.fest = null; f.an = false; this.lage(f); } if (k.aus) { d.v.rz += 9; klang(120, 0.1, 0.12, 'square'); if (k.tipp) this.tippAn(e, k.tipp()); return; } if (k.tun) { d.stoss(3, 5); return k.tun(d); } this.fest = e; hebe(); d.stoss(3, 5); };
    return h('button', { type: 'button', class: k.klasse, 'data-key': t.key, 'aria-disabled': k.aus ? 'true' : null, 'aria-pressed': k.gedrueckt === undefined ? null : String(k.gedrueckt), style: `left:${t.x / 16 - w / 2}%;top:calc(${t.y / 9}% - max(${ho / 2}%,19px));width:${w}%;height:max(${ho}%,38px)`,
      onpointerenter: (x) => x.pointerType !== 'touch' && hebe(), onpointerleave: (x) => x.pointerType !== 'touch' && senke(), onfocus: (x) => x.target.matches(':focus-visible') && hebe(), onblur: senke, onclick: klick }, k.name);
  }
  lage(e) { const { t, an } = e, s = t.s ?? 1, z = (t.z ?? 0) + (an ? 60 : 0), k = 1 - z / kVorn.position.z; e.d.b = s; e.d.nach(800 + (t.x - 800) * k, 450 + (t.y - (an ? t.hub ?? 14 : 0) - 450) * k, { // k: Angehobenes bleibt am Bildschirm über seinem Platz
     s: s * (an ? 1.07 : 1), rz: an ? 0 : t.rz ?? 0, ry: 0, rx: an ? -0.08 : 0, z }); }
  tippAn(e, inhalt) {
    if (!inhalt?.length) return this.tippWeg(); const { t, d } = e, halb = (d.h * d.f.scale.y * (t.s ?? 1)) / 2, unten = t.y - halb < 330; this.tipp.replaceChildren(...inhalt); this.tipp.hidden = false;
    Object.assign(this.tipp.style, { left: Math.max(14, Math.min(86, t.x / 16)) + '%', top: unten ? (t.y + halb + 16) / 9 + '%' : 'auto', bottom: unten ? 'auto' : (900 - t.y + halb + 30) / 9 + '%' });
  }
  tippWeg() { this.tipp.hidden = true; this.fest = null; }
  /** Beim nächsten Bild verlässt dieses Teil den Tisch auf eigenem Weg statt nach unten */
  schicke(key, weg) { this.ziel = { key, weg }; }
  abgang(k, e) {
    this.teile.delete(k); const { d } = e; if (ruhig) return entferne(d); if (this.ziel?.key === k) { this.ziel.weg(d); this.ziel = null; } else if (e.t.ab) e.t.ab(d); else if (e.t.von?.y < 0) d.nach(d.p.x + W / 2, -260, { rz: (Math.random() - 0.5) * 1.6 }); else d.nach(d.p.x + W / 2, 1180, { rz: (Math.random() - 0.5) * 1.4, ry: 1 }); setTimeout(() => entferne(d), 480);
  }
  leeren() { for (const [k, e] of this.teile) this.abgang(k, e); for (const f of this.feuer.values()) brandWeg(f); this.feuer.clear(); this.name = this.huelle.className = ''; this.sperre = false; this.tippWeg(); this.huelle.replaceChildren(); }
}
/** Einflug für Schilder: auf eigener Höhe von der nächsten Seite, sonst von unten oder oben. So kreuzen sich übereinanderliegende nicht */
export const einflug = (x, y) => (y > 200 && y < 620 && x < 420 ? { x: -420, y, ry: 0 } : y > 200 && y < 620 && x > 1180 ? { x: 2020, y, ry: 0 } : y > 420 ? { x, y: y + 560, ry: 0 } : { x, y: -160, ry: 0 });
export const tisch = new Szene($('tafel'), vorn), davor = new Szene($('dialog'), oben);

/** Schriftzug aus fallenden Buchstaben; liefert Teile und das Feuer dahinter */
export function schriftzug(text, y = 78, s = 0.86, ramp = GLUTROT) {
  const buchstabe = (c) => textPix(c, 30, ramp, { kante: 4, rand: '#14060e' }), mitte = (p) => p.oben + p.h / 2, null_ = mitte(buchstabe('H')), bilder = [...text].map((c) => (c === ' ' ? null : buchstabe(c))), weite = (p) => (p ? p.w * 3 * s - 6 : 26 * s * 1.4), breite = bilder.reduce((n, p) => n + weite(p), 0); let x = W / 2 - breite / 2; const teile = [];
  bilder.forEach((p, i) => { const bw = weite(p); if (p) teile.push({ key: `z${i}`, sig: text[i], bild: () => p, x: x + bw / 2, y: y + (i % 2 ? 4 : -3) + (mitte(p) - null_) * 3 * s, s, rz: (i % 2 ? 1 : -1) * 0.025, z: 10, dicke: 6, verzug: 60 + i * 40, von: { y: 650, ry: 0, rz: (i % 3) - 1 }, ab: (d) => d.nach(d.p.x + W / 2, -260, { rz: (Math.random() - 0.5) * 1.6 }), da: (d) => { d.stoss(2, 4); funken(d.p.x, d.p.y - 40, 7, 240, GLUTROT); klang(80 + i * 5, 0.12, 0.1, 'sine', 0, 45); } }); x += bw; });
  return { teile, feuer: [{ key: 'zug', x: W / 2, unten: y + 66 * s, breite: breite * 1.35, hoehe: 210 * s, art: { spitz: 0.06 } }] };
}

/* ---------- Überlagerung: eigener Tisch vor dem Spiel ---------- */
/** zeichne() liefert [Name, Teile, Extras] und wird nach jeder Änderung neu aufgerufen */
export function ueberlagere(zeichne) { const d = $('dialog'), neu = () => davor.zeige(...zeichne(neu)); b.schleier = 0.97; neu(); if (!d.open) d.showModal(); }
export const schliesse = () => $('dialog').close();
$('dialog').addEventListener('close', () => { b.schleier = 0; davor.leeren(); });

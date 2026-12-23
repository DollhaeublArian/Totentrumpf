import * as THREE from 'three';
import { BAUPLAN, FUNKEN, faerbe } from './gegner.js';
import { textur, ort, massstab, KQ } from './welt.js';

const feder = (o, k, ziel, dt, st = 160, da = 13) => { const v = k + 'V'; o[v] = (o[v] ?? 0) + ((ziel - o[k]) * st - (o[v] ?? 0) * da) * dt; o[k] += o[v] * dt; };

/** Gegner am Tisch: Teile hängen als Hierarchie aneinander, Einheiten sind grobe Pixel. */
export class Puppe {
  constructor(szene, def, ruhig, fx, stampf) {
    this.fx = fx; this.stampf = stampf; this.gruss = 0; this.eigen = 3 + Math.random() * 3; this.gluehen = 0;
    this.def = def; this.funken = FUNKEN[def.art]; this.ramp = [0, 1, 2, 3].map((i) => this.funken[Math.min(i, this.funken.length - 1)]); this.ruhig = ruhig; this.szene = szene; this.stufe = 0; this.t = Math.random() * 9;
    this.z = { rueck: 0, kopf: 0, quetsch: 0, maul: 0, da: 0, vor: 0, schief: 0, tod: 0, heben: 0, wurf: 0, lehn: 0, hand: 0, dreh: 0, beinhub: 0 }; this.zielDa = 1; this.angst = 0; this.blitz = 0; this.blinzeln = 2; this.tot = false; this.ausKerzen = 0;
    this.koerper = this.gruppe(12.3, 240, 150); this.haende = this.gruppe(9.3, 240, 133);
    this.licht = []; this.bauen();
  }
  gruppe(tiefe, x, y) { const g = new THREE.Group(); g.userData = { tiefe, x, y }; g.quaternion.copy(KQ); g.scale.setScalar(massstab(tiefe)); g.position.copy(ort(x, y, tiefe)); this.szene.add(g); return g; }
  teil(pix, px, py, leuchtet) {
    const g = new THREE.PlaneGeometry(pix.w, pix.h); g.translate(pix.w / 2 - px, py - pix.h / 2, 0);
    const m = leuchtet ? new THREE.MeshBasicMaterial({ map: textur(pix), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: textur(pix), alphaTest: 0.5, emissive: '#ffffff', emissiveIntensity: 0 });
    if (!leuchtet) this.licht.push(m); const t = new THREE.Mesh(g, m); t.userData = { pix, px, py }; return t;
  }
  leeren() { this.beine = null; this.zeiger = null; for (const g of [this.koerper, this.haende]) { g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); g.clear(); } this.licht = []; }
  bauen() {
    this.leeren(); const b = faerbe(BAUPLAN[this.def.art](this.stufe), this.def); this.b = b;
    this.leib = this.teil(b.leib, b.leib.w / 2, b.leib.h); this.koerper.add(this.leib);
    this.kopf = this.teil(b.kopf, ...b.kp); this.kopf.position.set(0, b.kopfY, 5); this.leib.add(this.kopf);
    const amKopf = (m, x, y, z) => { m.position.set(x - b.kp[0], b.kp[1] - y, z); this.kopf.add(m); return m; };
    this.augen = b.augen.map(([x, y, g = 1], i) => { const m = amKopf(this.teil(b.auge, b.auge.w / 2, b.auge.h / 2, true), x, y, 1); m.userData.g = g; return m; });
    this.maul = amKopf(this.teil(b.maul, b.maul.w / 2, 0), ...b.maulPos, b.maulHinten ? -1 : 0.8);
    this.kerzen = (b.kerzen ?? []).map(([k, h], i) => { const m = amKopf(this.teil(k, 4, 22), 13 + i * 9, 11 + Math.abs(i - 2) * 3, -0.5 + (i % 2)); const f = this.teil(flamme(), 2.5, 9, true); f.position.set(0, h + 1, 0.5); m.add(f); return f; });
    if (b.krone) this.krone = amKopf(this.teil(b.krone, 27, 24), 38, 14, 1.5);
    if (b.zeiger) this.zeiger = b.zeiger.map((z, i) => amKopf(this.teil(z, z.w / 2, z.h - 2), ...b.kp.map((v, j) => (j ? b.mitte : v)), 1.6 + i * 0.2));
    if (b.beine) [-1, 1].forEach((s) => { const m = this.teil(b.beine, 0, 30); m.scale.x = s; m.position.set(s * 22, 66, -4); m.userData.s = s; this.leib.add(m); (this.beine ??= []).push(m); });
    this.hand = [-1, 1].map((s) => { const m = this.teil(b.hand, b.hand.w / 2, 5); m.scale.x = s; m.position.x = s * b.handAb; this.haende.add(m); return m; });
  }
  /** Weltpunkt des Gesichts in groben Bildpunkten, für Effekte */
  tropfen(x, y, farbe, o) { const p = ort(240 + x, 150 - y, 12.2); this.fx.korn(p.x, p.y, p.z, (Math.random() - 0.5) * 0.4, o.auf ?? 0, 0, new THREE.Color(farbe), o); }
  /** Kleines Zucken, wenn ein Kartengeschoss einschlägt */
  zucken(s, stark = 0.3) { const w = this.ruhig ? 0.25 : 1; this.blitz = Math.max(this.blitz, 0.4); this.z.kopfV = (this.z.kopfV ?? 0) + s * (2 + stark * 4) * w; this.z.rueckV = (this.z.rueckV ?? 0) + (30 + stark * 60) * w; this.z.lehnV = (this.z.lehnV ?? 0) + s * 1.6 * w; this.schmerz = Math.max(this.schmerz ?? 0, 0.25); }
  /** wucht 0..1; anteil = verbleibende Lebenskraft 0..1 */
  treffer(wucht, anteil) {
    const s = Math.random() < 0.5 ? -1 : 1, w = this.ruhig ? 0.25 : 1; this.blitz = 1.4; this.schmerz = 0.9; this.lacht = 0; this.tat = null;
    const stufe = anteil > 0.66 ? 0 : anteil > 0.33 ? 1 : 2; if (stufe !== this.stufe) { this.stufe = stufe; this.splittern(); this.bauen(); }
    this.z.rueckV = (this.z.rueckV ?? 0) + (90 + wucht * 260) * w; this.z.maulV = 14; this.z.wurfV = (2.5 + wucht * 9) * w; this.z.hebenV = (3 + wucht * 9) * w; this.z.lehnV = s * (1 + wucht * 5) * w;
    this.fx.wolke(240, 80, 11.6, 20 + wucht * 130, this.ramp, { v: 3 + wucht * 6, auf: 2, l: 0.9, g: -10, boden: true, gr: 1.4 });
    if (this.def.art === 'kraehe') { this.z.kopfV = s * (7 + wucht * 13) * w; this.federn(6 + wucht * 26); } // Kopf schnappt zur Seite, Federn fliegen
    if (this.def.art === 'wachs') { this.z.quetschV = -(5 + wucht * 9) * w; this.ausKerzen = Math.min(5, this.ausKerzen + 1 + (wucht > 0.5)); } // wabbelt, Kerzen erlöschen
    if (this.def.art === 'brunnen') { this.z.kopfV = s * 3 * w; this.z.schief += s * (0.12 + wucht * 0.2); this.z.maulV = 26; this.speien = 0.7; } // Krone verrutscht, speit Wasser
    if (this.def.art === 'porzellan') { this.z.kopfV = s * (5 + wucht * 10) * w; this.dreh = (this.dreh ?? 0) + s * wucht * 0.25; } // Kopf rastet schief ein
    if (this.def.art === 'uhr') { this.schwung = 14 + wucht * 40; this.z.quetschV = -4 * w; } // Zeiger rasen
    if (this.def.art === 'spinne') { this.z.rueckV += 90 * w; this.zappeln = 1; this.z.beinhubV = 9 * w; } // Beine zucken, Augen fallen zu
  }
  lachen() { this.lacht = 1.5; this.z.vorV = 30; }
  /** Holt aus und schlägt auf den Tisch; auf() beim Aufprall */
  angriff(auf, wucht = 0.6) { this.tat = { t: 0, auf, wucht }; this.lacht = 0; }
  /** Stürzt sich auf den Spieler (Niederlage) */
  verschlingen() { this.fressen = true; this.gluehen = 3; this.z.maulV = 20; }
  gehen() { this.zielDa = 0; this.geht = true; }
  sterben() { this.tot = true; this.blitz = 1.4; this.z.maulV = 20; this.z.hebenV = 8; this.tat = null; this.lacht = 0; }
  federn(n) { for (let i = 0; i < n; i++) this.tropfen((Math.random() - 0.5) * 90, 40 + Math.random() * 70, ['#1b1229', '#32233f', '#544062'][i % 3], { auf: 1 + Math.random() * 3, g: -2.2, w: (Math.random() - 0.5) * 7, l: 1.8, gr: 2 }); }
  /** Beim Wechsel der Verletzungsstufe brechen Stücke ab */
  splittern() { for (const m of [this.kopf, this.leib]) this.fx.zerfall(m, 3, (v, c) => { if (Math.random() < 0.2) this.fx.korn(v.x, v.y, v.z + 0.2, (Math.random() - 0.5) * 6, 1 + Math.random() * 5, Math.random() * 3, c, { l: 1.3, gr: 2, g: -11, boden: true }); }); }
  /** Zerlegt die ganze Figur in ihre Pixel, je Körperbau anders */
  zerfallen() {
    const { fx } = this, z = () => Math.random() - 0.5, art = this.def.art; this.zerlegt = true;
    const weg = {
      kraehe: (v, c, x) => fx.korn(v.x, v.y, v.z, x * 5 + z() * 2, 1.5 + Math.random() * 5, z() * 3, c, { l: 2.4, gr: 2, g: 0.4, w: x > 0 ? 2.6 : -2.6 }), wachs: (v, c, x) => fx.korn(v.x, v.y, v.z, x * 1.6 + z() * 0.6, -Math.random() * 0.6, z(), c, { l: 2.2, gr: 2.4, g: -3.5, boden: true }),
      brunnen: (v, c, x, y) => fx.korn(v.x, v.y, v.z, x * 7 + z() * 2, 2 + (1 - y) * 4 + z() * 2, Math.random() * 4, c, { l: 1.8, gr: 2, g: -11, boden: true }), porzellan: (v, c, x) => fx.korn(v.x, v.y, v.z, x * 9 + z() * 4, 1 + Math.random() * 6, z() * 7, c, { l: 2.2, gr: 3, g: -12, boden: true }),
      uhr: (v, c, x) => fx.korn(v.x, v.y, v.z, x * 12 + z() * 5, 2 + Math.random() * 7, Math.random() * 7, c, { l: 2, gr: 2, g: -11, boden: true, w: z() * 2 }), spinne: (v, c, x, y) => fx.korn(v.x, v.y, v.z, z() * 1.4, 0.4 + Math.random() * 2.4, z(), Math.random() < 0.4 ? new THREE.Color(['#ff6a2a', '#ffc94f'][x > 0 ? 1 : 0]) : c, { l: 1 + y * 1.6, gr: 2, g: 1.2, w: z() * 3 }),
    }[art] ?? ((v, c, x) => fx.korn(v.x, v.y, v.z, x * 4 + z(), 1 + Math.random() * 3, z(), c, { l: 1.6, gr: 2 }));
    this.koerper.updateMatrixWorld(true); this.haende.updateMatrixWorld(true); for (const m of [this.leib, this.kopf, ...this.hand, ...(this.beine ?? []), ...(this.krone ? [this.krone] : [])]) fx.zerfall(m, m === this.leib || m === this.kopf ? 3 : 2, weg);
    this.koerper.visible = this.haende.visible = false; fx.form('ring', 240, 80, 11, 330, 260, 0.6, this.ramp); fx.form('stern', 240, 80, 10.8, 260, 230, 0.35, this.ramp); this.stampf(0.7);
  }
  /** Eigenheit im Leerlauf */
  eigenheit() {
    const { z } = this, s = Math.random() < 0.5 ? -1 : 1;
    ({
      kraehe: () => { z.kopfV = s * 9; setTimeout(() => (z.kopfV = -s * 11), 260); z.maulV = 16; this.federn(4); }, wachs: () => { z.quetschV = -3.5; this.gluehen = 0.8; }, brunnen: () => { z.lehnV = s * 2.6; z.maulV = 12; this.speien = 0.35; },
      porzellan: () => { this.z.zielDreh = (this.z.zielDreh ?? 0) + s * Math.PI * 2; }, uhr: () => { this.schwung = 16; z.quetschV = -1.6; this.dampf = 0.8; }, spinne: () => { z.beinhubV = 7; z.lehnV = s * 2; this.zappeln = 0.4; },
    })[this.def.art]?.();
  }
  schritt(dt, blick) {
    const { z, def, fx } = this; this.t += dt; const t = this.t, r = this.ruhig ? 0.2 : 1; if (this.zerlegt) return;
    for (const k of ['schmerz', 'lacht', 'gluehen', 'speien', 'dampf']) this[k] = Math.max(0, (this[k] ?? 0) - dt); this.blitz = Math.max(0, this.blitz - dt * 5);
    // Auftritt: erst krallen sich die Hände in den Tisch, dann zieht sich der Körper hoch
    this.gruss += dt; if (this.gruss > 0.22 && !this.gelandet && this.zielDa) { this.gelandet = true; this.stampf(0.22); for (const s of [-1, 1]) fx.wolke(240 + s * 38, 131, 9.4, 14, ['#6a5a70', '#8a7a86', '#3a2c40'], { v: 1.6, auf: 0.6, l: 0.7, g: -3 }); }
    feder(z, 'hand', this.zielDa, dt, 210, 17); feder(z, 'da', this.gruss > 0.42 ? this.zielDa : 0, dt, 62, 10);
    // Angriff: ausholen, zuschlagen, zurück
    let vor = this.lacht ? 9 : 0, heben = this.lacht ? 0.16 + 0.16 * Math.sin(t * 22) : this.tot ? 1 : 0;
    if (this.tat) { const a = this.tat; a.t += dt; if (a.t < 0.42) { vor = -16; heben = 1; z.maul = Math.max(z.maul, 0.2); } else if (a.t < 0.95) { vor = 26 + a.wucht * 26; heben = -0.05; if (!a.da) { a.da = true; z.vorV = 380 * r; z.hebenV = -17; z.maulV = 18; } if (!a.auf_ && a.t > 0.5) { a.auf_ = true; this.stampf(a.wucht); fx.wolke(240, 134, 9.2, 70, ['#8a7a86', '#5a4a5c', '#b8a8b0'], { v: 4, auf: 1.4, streu: 60, l: 0.8, g: -6 }); fx.form('ring', 240, 140, 9, 380, 90, 0.4, this.ramp); a.auf?.(); } } else this.tat = null; }
    if (this.fressen) { vor = 170; heben = 1.25; }
    feder(z, 'rueck', 0, dt, 120, 12); feder(z, 'kopf', 0, dt, 90, 8); feder(z, 'quetsch', 0, dt, 260, 7); feder(z, 'vor', vor, dt, this.fressen ? 34 : 120, this.fressen ? 10 : 14); feder(z, 'heben', heben, dt, 190, 15); feder(z, 'wurf', 0, dt, 70, 8); feder(z, 'lehn', 0, dt, 46, 6); feder(z, 'beinhub', 0, dt, 60, 7); feder(z, 'dreh', z.zielDreh ?? 0, dt, 26, 9);
    feder(z, 'maul', this.tot || this.fressen ? 1.2 : this.tat ? 0.9 : this.lacht ? 0.55 + 0.45 * Math.sin(t * 22) : this.angst * 0.5, dt, 200, 14);
    if (!this.tat && !this.tot && !this.schmerz && (this.eigen -= dt) < 0) { this.eigen = 4 + Math.random() * 5; if (r === 1) this.eigenheit(); }
    if (this.tot) { z.tod = Math.min(1, z.tod + dt / 1.25); if (z.tod > ({ wachs: 0.8, porzellan: 0.4, spinne: 0.75 }[def.art] ?? 0.6)) return this.zerfallen(); }
    const wut = this.stufe === 2 ? 1 : 0, beben = (this.schmerz * 5 + this.angst * 1.6 + wut * 0.5 + (this.tot ? 5 : 0) + (this.tat && this.tat.t < 0.42 ? 2 : 0)) * r, bx = Math.sin(t * 61) * beben, atem = Math.sin(t * (1.6 + wut * 2.2)) * r * (1 + wut * 0.8);
    const weg = (1 - z.da) * 130; let sx = 1 + z.quetsch * -0.25 - z.wurf * 0.06, sy = 1 + z.quetsch * 0.35 + atem * 0.012 + z.heben * 0.05, runter = weg;
    if (def.art === 'wachs') { sy *= 1 - z.tod * 0.9; sx *= 1 + z.tod * 0.45; }
    if (def.art === 'brunnen') runter += z.tod * z.tod * 90;
    if (def.art === 'kraehe') { sx *= 1 - z.tod ** 3; sy *= 1 + z.tod * 0.3; }
    if (def.art === 'spinne') { sx *= 1 - z.tod * 0.6; sy *= 1 - z.tod * 0.4; }
    const wippe = this.lacht ? Math.abs(Math.sin(t * 11)) * 4 * r : 0;
    this.leib.scale.set(Math.max(0.01, sx), Math.max(0.01, sy), 1); this.leib.position.set(bx + z.lehn * 7 + Math.sin(t * 0.55) * 1.6 * r + blick.x * 3, -runter - z.rueck * 0.12 + wippe - Math.max(0, z.vor) * 0.16, -z.rueck * 0.6 - z.wurf * 22 + z.vor); this.leib.rotation.set(-z.wurf * 0.16 + z.vor * 0.002, blick.x * 0.10 + z.lehn * 0.12, z.kopf * 0.05 - z.lehn * 0.07 + (def.art === 'uhr' ? z.tod * 0.5 : 0));
    this.kopf.rotation.set(-z.wurf * 0.22, blick.x * 0.16 + z.kopf * 0.1, z.kopf * 0.55 - z.lehn * 0.09 + Math.sin(t * 0.7) * 0.035 * r + (this.lacht ? Math.sin(t * 11) * 0.05 * r : 0) + (def.art === 'kraehe' ? Math.round(Math.sin(t * 0.53)) * 0.13 * r : 0));
    if (def.art === 'porzellan') this.kopf.rotation.z += (this.dreh ?? 0) + Math.round(z.dreh * 4) / 4 + z.tod * 3.2;
    if (def.art === 'uhr') this.kopf.rotation.z += (Math.floor(t) % 2 ? 1 : -1) * 0.045 * r;
    if (this.zeiger) { this.schwung = Math.max(this.tot ? 0 : 0.5, (this.schwung ?? 0.5) * Math.exp(-dt * 1.6)); this.uhrzeit = (this.uhrzeit ?? 1) + dt * this.schwung * r; this.zeiger[0].rotation.z = -this.uhrzeit; this.zeiger[1].rotation.z = -this.uhrzeit / 5; }
    if (this.beine) { this.zappeln = Math.max(0, (this.zappeln ?? 0) - dt * 1.5); this.beine.forEach((m, i) => { m.rotation.z = m.userData.s * (Math.sin(t * 1.3 + i * 2) * 0.07 * r + Math.sin(t * 45) * 0.18 * this.zappeln * r - z.tod * 1.3 + this.angst * 0.15 + z.beinhub * 0.3 + z.heben * 0.35); }); }
    this.kopf.position.set(blick.x * 3, this.b.kopfY + atem * 1.2 - this.angst * 3 - z.vor * 0.1 - z.wurf * 3, 5 + Math.max(0, z.vor) * 0.5);
    if ((this.blinzeln -= dt) < 0) this.blinzeln = 2 + Math.random() * 4; const zu = this.blinzeln < 0.12 ? 0.1 : 1, weit = 1 + this.angst * 0.35 + (this.schmerz ? 0.4 : 0) + (this.tat || this.fressen ? 0.5 : 0) + wut * 0.12;
    this.augen.forEach((a, i) => { const g = a.userData.g, offen = this.def.art === 'spinne' && i > 1 && i < 2 + this.stufe * 2 ? 0.12 : 1; a.scale.set((i % 2 ? -1 : 1) * weit * g, weit * zu * g * offen, 1); a.position.x = this.b.augen[i][0] - this.b.kp[0] + blick.x * 1.6; a.position.y = this.b.kp[1] - this.b.augen[i][1] + blick.y; });
    this.maul.scale.set(1, 0.25 + Math.max(0, z.maul) * 1.1, 1); if (def.art === 'kraehe') this.maul.position.y = this.b.kp[1] - this.b.maulPos[1] - z.maul * 5;
    if (this.krone) { this.krone.rotation.z = z.schief + z.kopf * 0.1; this.krone.position.y = this.b.kp[1] - 14 + Math.max(0, z.rueck * 0.25 + z.wurf * 6); }
    this.kerzen.forEach((f, i) => { f.visible = i >= this.ausKerzen && !this.tot; f.scale.set(1, 0.8 + Math.sin(t * 13 + i * 2) * 0.25 + (this.gluehen > 0 ? 0.7 : 0), 1); });
    // Hände: Finger trommeln, heben und schlagen, krallen sich fest
    this.hand.forEach((h, i) => { const s = i ? 1 : -1, hoch = z.heben * 46; h.position.set(s * (this.b.handAb + z.heben * 14 - Math.max(0, z.vor) * 0.12) + bx * 0.4 + z.lehn * 3 + (z.maul > 0.3 && !this.lacht ? s * 3 : 0), -(1 - z.hand) * 70 - z.tod * 40 + Math.max(0, Math.sin(t * 5 + i * 1.7) - 0.7) * 5 * r + z.rueck * 0.12 + Math.max(-1, hoch + (this.lacht ? Math.sin(t * 22 + i * 3) * 4 * r : 0)), Math.max(0, z.vor) * 0.4); h.rotation.z = s * (0.05 - z.rueck * 0.008 + z.heben * 0.5); });
    // Stetige Kleinigkeiten: Glut aus den Augen, Tropfen, Dampf
    if (r === 1 && z.da > 0.7 && !this.tot) {
      if ((this.lacht || this.tat || wut || this.gluehen) && Math.random() < dt * 26) { const a = this.augen[Math.random() * this.augen.length | 0], p = a.getWorldPosition(new THREE.Vector3()); fx.korn(p.x, p.y, p.z + 0.1, (Math.random() - 0.5) * 0.5, 0.7 + Math.random(), 0, new THREE.Color(['#ff4a2a', '#ffb040'][Math.random() * 2 | 0]), { l: 0.7, g: 1, w: (Math.random() - 0.5) * 4 }); }
      if (def.art === 'wachs' && Math.random() < dt * 5) this.tropfen((Math.random() - 0.5) * 60, 62 + Math.random() * 30, '#e2c896', { l: 0.9, g: -5, gr: 1.6 });
      if (def.art === 'brunnen' && Math.random() < dt * 12) this.tropfen((Math.random() - 0.5) * 70, 40 + Math.random() * 40, ['#4a937c', '#a5d6a4', '#7df0d8'][Math.random() * 3 | 0], { l: 0.8, g: -7 });
      if (this.speien && Math.random() < dt * 90) for (let i = 0; i < 3; i++) this.tropfen((Math.random() - 0.5) * 14, 62, ['#1c5a58', '#7df0d8', '#d8fff0'][i], { auf: 2 + Math.random() * 2, l: 1, g: -10, gr: 2, boden: true });
      if (def.art === 'uhr' && (this.dampf || this.schwung > 6) && Math.random() < dt * 40) for (const s of [-1, 1]) this.tropfen(s * 48, 62, ['#8a8494', '#c8c0cc'][Math.random() * 2 | 0], { auf: 2.4, l: 0.9, g: 1.4, gr: 2.4, w: s });
      if (def.art === 'kraehe' && Math.random() < dt * 0.7) this.federn(1);
    }
    this.licht.forEach((m) => { m.emissiveIntensity = Math.min(1, this.blitz) * (this.ruhig ? 0.25 : 0.85); });
  }
  weg() { this.leeren(); this.szene.remove(this.koerper, this.haende); }
}
import { Pix } from './pixel.js';
export function flamme() { const p = new Pix(5, 10); p.poly([[2.5, 0], [5, 6], [3.5, 10], [1.5, 10], [0, 6]], ['#ff7a35', '#ffc94f', '#fff6c0'], (u, v) => v); return p; }

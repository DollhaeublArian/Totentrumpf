import * as THREE from 'three';
import { BAUPLAN, FUNKEN, faerbe } from './gegner.js';
import { textur, ort, massstab, KQ } from './welt.js';

const feder = (o, k, ziel, dt, st = 160, da = 13) => { const v = k + 'V'; o[v] = (o[v] ?? 0) + ((ziel - o[k]) * st - (o[v] ?? 0) * da) * dt; o[k] += o[v] * dt; };

/** Gegner am Tisch: Teile hängen als Hierarchie aneinander, Einheiten sind grobe Pixel. */
export class Puppe {
  constructor(szene, def, ruhig) {
    this.def = def; this.funken = FUNKEN[def.art]; this.ruhig = ruhig; this.szene = szene; this.stufe = 0; this.t = Math.random() * 9;
    this.z = { rueck: 0, kopf: 0, quetsch: 0, maul: 0, da: 0, vor: 0, schief: 0, tod: 0 }; this.zielDa = 1; this.angst = 0; this.blitz = 0; this.blinzeln = 2; this.tot = false; this.ausKerzen = 0;
    this.koerper = this.gruppe(12.3, 240, 150); this.haende = this.gruppe(9.3, 240, 133);
    this.licht = []; this.bauen();
  }
  gruppe(tiefe, x, y) { const g = new THREE.Group(); g.userData = { tiefe, x, y }; g.quaternion.copy(KQ); g.scale.setScalar(massstab(tiefe)); g.position.copy(ort(x, y, tiefe)); this.szene.add(g); return g; }
  teil(pix, px, py, leuchtet) {
    const g = new THREE.PlaneGeometry(pix.w, pix.h); g.translate(pix.w / 2 - px, py - pix.h / 2, 0);
    const m = leuchtet ? new THREE.MeshBasicMaterial({ map: textur(pix), alphaTest: 0.5 }) : new THREE.MeshLambertMaterial({ map: textur(pix), alphaTest: 0.5, emissive: '#ffffff', emissiveIntensity: 0 });
    if (!leuchtet) this.licht.push(m); return new THREE.Mesh(g, m);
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
  /** wucht 0..1; anteil = verbleibende Lebenskraft 0..1 */
  treffer(wucht, anteil) {
    const s = Math.random() < 0.5 ? -1 : 1, w = this.ruhig ? 0.25 : 1; this.blitz = 1; this.schmerz = 0.9;
    const stufe = anteil > 0.66 ? 0 : anteil > 0.33 ? 1 : 2; if (stufe !== this.stufe) { this.stufe = stufe; this.bauen(); }
    this.z.rueckV = (this.z.rueckV ?? 0) + (90 + wucht * 260) * w; this.z.maulV = 14;
    if (this.def.art === 'kraehe') this.z.kopfV = s * (7 + wucht * 13) * w; // Kopf schnappt zur Seite
    if (this.def.art === 'wachs') { this.z.quetschV = -(5 + wucht * 9) * w; this.ausKerzen = Math.min(5, this.ausKerzen + 1 + (wucht > 0.5)); } // wabbelt, Kerzen erlöschen
    if (this.def.art === 'brunnen') { this.z.kopfV = s * 3 * w; this.z.schief += s * (0.12 + wucht * 0.2); this.z.maulV = 26; } // Krone verrutscht, speit Wasser
    if (this.def.art === 'porzellan') { this.z.kopfV = s * (5 + wucht * 10) * w; this.dreh = (this.dreh ?? 0) + s * wucht * 0.25; } // Kopf rastet schief ein
    if (this.def.art === 'uhr') { this.schwung = 14 + wucht * 40; this.z.quetschV = -4 * w; } // Zeiger rasen
    if (this.def.art === 'spinne') { this.z.rueckV += 90 * w; this.zucken = 1; } // Beine zucken, Augen fallen zu
  }
  lachen() { this.lacht = 1.5; this.z.vorV = 30; }
  sterben() { this.tot = true; this.blitz = 1; this.z.maulV = 20; }
  schritt(dt, blick, licht) {
    this.t += dt; const { z, t, def } = this, r = this.ruhig ? 0.2 : 1; this.blitz = Math.max(0, this.blitz - dt * 5); this.schmerz = Math.max(0, (this.schmerz ?? 0) - dt); this.lacht = Math.max(0, (this.lacht ?? 0) - dt);
    feder(z, 'da', this.zielDa, dt, 40, 11); feder(z, 'rueck', 0, dt, 120, 12); feder(z, 'kopf', 0, dt, 90, 8); feder(z, 'quetsch', 0, dt, 260, 7); feder(z, 'maul', this.tot ? 1 : this.lacht ? 0.55 + 0.45 * Math.sin(t * 22) : this.angst * 0.5, dt, 200, 14); feder(z, 'vor', this.lacht ? 9 : 0, dt, 80, 12);
    if (this.tot) z.tod = Math.min(1, z.tod + dt / 1.6);
    const beben = (this.schmerz * 5 + this.angst * 1.6 + (this.tot ? 3 : 0)) * r, bx = Math.sin(t * 61) * beben, atem = Math.sin(t * 1.6) * r;
    const weg = (1 - z.da) * 130; let sx = 1 + z.quetsch * -0.25, sy = 1 + z.quetsch * 0.35 + atem * 0.012, runter = weg;
    if (def.art === 'wachs') { sy *= 1 - z.tod * 0.9; sx *= 1 + z.tod * 0.45; }
    if (def.art === 'brunnen') runter += z.tod * z.tod * 150;
    if (def.art === 'kraehe') { sx *= 1 - z.tod ** 3; sy *= 1 + z.tod * 0.15 - z.tod ** 4; }
    if (def.art === 'porzellan') runter += z.tod ** 2 * 60;
    if (def.art === 'uhr') runter += z.tod ** 3 * 160;
    if (def.art === 'spinne') { sx *= 1 - z.tod * 0.75; sy *= 1 - z.tod * 0.55; }
    this.leib.scale.set(Math.max(0.01, sx), Math.max(0.01, sy), 1); this.leib.position.set(bx, -runter - z.rueck * 0.12, -z.rueck * 0.6 + z.vor); this.leib.rotation.z = z.kopf * 0.05 + (def.art === 'uhr' ? z.tod * 0.7 : 0);
    this.kopf.rotation.z = z.kopf * 0.55 + Math.sin(t * 0.7) * 0.035 * r + (def.art === 'kraehe' ? Math.round(Math.sin(t * 0.53)) * 0.13 * r : 0);
    if (def.art === 'porzellan') this.kopf.rotation.z += (this.dreh ?? 0) + z.tod * 2.6;
    if (this.zeiger) { this.schwung = Math.max(this.tot ? 0 : 0.5, (this.schwung ?? 0.5) * Math.exp(-dt * 1.6)); this.uhrzeit = (this.uhrzeit ?? 1) + dt * this.schwung * r; this.zeiger[0].rotation.z = -this.uhrzeit; this.zeiger[1].rotation.z = -this.uhrzeit / 5; }
    if (this.beine) { this.zucken = Math.max(0, (this.zucken ?? 0) - dt * 1.5); this.beine.forEach((m, i) => { m.rotation.z = m.userData.s * (Math.sin(t * 1.3 + i * 2) * 0.05 * r + Math.sin(t * 45) * 0.18 * this.zucken * r - z.tod * 1.3 + this.angst * 0.15); }); }
    this.kopf.position.set(blick.x * 3, this.b.kopfY + atem * 1.2 - this.angst * 3 - z.vor * 0.4, 5 + z.vor);
    if ((this.blinzeln -= dt) < 0) this.blinzeln = 2 + Math.random() * 4; const zu = this.blinzeln < 0.12 ? 0.1 : 1, weit = 1 + this.angst * 0.35 + (this.schmerz ? 0.4 : 0);
    this.augen.forEach((a, i) => { const g = a.userData.g, offen = this.def.art === 'spinne' && i > 1 && i < 2 + this.stufe * 2 ? 0.12 : 1; a.scale.set((i % 2 ? -1 : 1) * weit * g, weit * zu * g * offen, 1); a.position.x = this.b.augen[i][0] - this.b.kp[0] + blick.x * 1.6; a.position.y = this.b.kp[1] - this.b.augen[i][1] + blick.y; });
    this.maul.scale.set(1, 0.25 + Math.max(0, z.maul) * 1.1, 1); if (def.art === 'kraehe') this.maul.position.y = this.b.kp[1] - this.b.maulPos[1] - z.maul * 5;
    if (this.krone) { this.krone.rotation.z = z.schief + z.kopf * 0.1; this.krone.position.y = this.b.kp[1] - 14 + Math.max(0, z.rueck * 0.25); }
    this.kerzen.forEach((f, i) => { f.visible = i >= this.ausKerzen && !this.tot; f.scale.set(1, 0.8 + Math.sin(t * 13 + i * 2) * 0.25, 1); });
    this.hand.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * this.b.handAb + bx * 0.4 + (z.maul > 0.3 && !this.lacht ? s * 3 : 0), -runter - z.tod * 40 + Math.max(0, Math.sin(t * 5 + i * 1.7) - 0.7) * 5 * r + z.rueck * 0.12, 0); h.rotation.z = s * (0.05 - z.rueck * 0.008); });
    this.licht.forEach((m) => { m.emissiveIntensity = this.blitz * (this.ruhig ? 0.25 : 0.85); });
  }
  weg() { this.leeren(); this.szene.remove(this.koerper, this.haende); }
}
import { Pix } from './pixel.js';
export function flamme() { const p = new Pix(5, 10); p.poly([[2.5, 0], [5, 6], [3.5, 10], [1.5, 10], [0, 6]], ['#ff7a35', '#ffc94f', '#fff6c0'], (u, v) => v); return p; }

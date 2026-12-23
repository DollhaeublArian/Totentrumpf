import * as THREE from 'three';
import { Pix } from '../bild/pixel.js';
import { FARBEN, KNOCHEN, T } from '../bild/bilder.js';
import { KQ, massstab, ort, textur } from '../bild/welt.js';

const RAUSCHEN = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rau(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*rau(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const ECKEN = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const farben = (r) => r.map((c) => new THREE.Color(c));

/* ---------- Feuer ---------- */
/** Farbstufen vom kalten Hexenfeuer bis zur Weißglut; dazwischen wird übergeblendet */
const GLUT = [
  ['#0c3a26', '#17803a', '#55d040', '#b4f860', '#f0ffb0', '#ffffff'], ['#1c0f58', '#4a22b0', '#9a44f0', '#e080ff', '#ffd4ff', '#ffffff'],
  ['#4a0614', '#b01424', '#f0402a', '#ff9040', '#ffe080', '#ffffff'], ['#5a0a10', '#e02a1a', '#ff8a20', '#ffe050', '#fffbd0', '#ffffff'],
].map(farben);
const palette = farben(GLUT[0].map(() => '#000'));
/** Mischt die Palette zur aktuellen Hitze (0,6 bis 5); alle Feuer teilen sie sich */
export function glutfarben(hitze) { const x = Math.max(0, Math.min(2.999, hitze < 2.4 ? 0 : hitze < 3 ? (hitze - 2.4) / 0.6 : hitze < 4 ? 1 : hitze < 4.5 ? 1 + (hitze - 4) * 2 : 2 + (hitze - 4.5) * 1.5)), i = Math.floor(x); palette.forEach((c, k) => c.lerpColors(GLUT[i][k], GLUT[i + 1][k], x - i)); return palette; }
/** spitz: 0 brennt auf ganzer Breite, 1 läuft zur Flamme zusammen; gitter: Auflösung in Pixeln */
export function feuer(breite, hoehe, gitter, { spitz = 1, pal = palette, dichte = 1 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: ECKEN,
    uniforms: { t: { value: Math.random() * 50 }, kraft: { value: 0 }, spitz: { value: spitz }, gitter: { value: new THREE.Vector2(...gitter) }, pal: { value: pal }, seite: { value: (gitter[0] / gitter[1]) * dichte } },
    fragmentShader: `varying vec2 v;uniform float t,kraft,spitz,seite;uniform vec2 gitter;uniform vec3 pal[6];${RAUSCHEN}
    void main(){
      vec2 u=(floor(v*gitter)+.5)/gitter;float y=u.y,x=(u.x-.5)*2.;
      vec2 q=vec2(u.x*seite*3.2,y*2.4-t*1.55);
      float w=fbm(q*.9+vec2(t*.21,3.));q.x+=(w-.5)*(1.1+y*1.8);
      float n=fbm(q*1.35)*.72+fbm(q*3.1+vec2(5.,-t*1.1))*.38;
      float eng=mix(1.,mix(.78,.10,pow(y,.8)),spitz)*mix(1.,.62+.38*smoothstep(0.,.2,y),spitz);
      float rand=1.-smoothstep(eng*.35,eng*1.02,abs(x+(w-.5)*.55*y));
      float zunge=.62+.38*rau(vec2(u.x*seite*4.+7.,t*1.7));
      float f=(n*1.75-.42)*rand+rand*.42-y*(2.15-1.05*min(kraft,1.4))/(.35+zunge);
      f*=smoothstep(0.,.12,kraft);f=min(f,.40+n*.62-y*.25);f-=smoothstep(.72,1.,y)*1.1;f-=smoothstep(.13,0.,y+(n-.5)*.16)*mix(1.1,.35,spitz);
      float s=floor(f*7.2);if(s<0.)discard;
      vec3 c=s<1.?pal[0]:s<2.?pal[1]:s<3.?pal[2]:s<4.?pal[3]:s<5.?pal[4]:pal[5];
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  }));
  m.setze = (kraft, dt) => { m.visible = kraft > 0.03; m.material.uniforms.kraft.value = kraft; m.material.uniforms.t.value += dt * (0.75 + kraft * 0.75); };
  return m;
}

/* ---------- Kurze Bildeffekte: ein Shader, mehrere Formen ---------- */
const FORM = { schnitt: 0, ring: 1, saeule: 2, strahl: 3, stern: 4, netz: 5, kralle: 6, strudel: 7 };
const formGeo = new THREE.PlaneGeometry(1, 1);
const formShader = `varying vec2 v;uniform float t,p,art,keim;uniform vec3 pal[4];${RAUSCHEN}
float bogen(vec2 q,float w,float P){float y=q.y+.42*q.x*q.x-.12,d=w*(1.-q.x*q.x);float kopf=-1.25+P*3.6;return (1.-smoothstep(d*.25,d,abs(y)))*smoothstep(kopf-1.9,kopf-.5,q.x)*step(q.x,kopf)*step(abs(q.x),1.);}
void main(){vec2 q=v*2.-1.;float r=length(q),w=atan(q.y,q.x),a=0.,aus=1.-p;
 if(art<.5)a=bogen(q,.26*aus+.03,p)*1.25;
 else if(art<1.5){float R=sqrt(p)*.92;a=(1.-smoothstep(0.,.17*aus+.015,abs(r-R+(rau(vec2(w*5.,keim))-.5)*.06)))*(.35+aus);}
 else if(art<2.5){float n=fbm(vec2(q.x*2.4+keim,q.y*1.6-t*4.5)),b=.62*pow(sin(3.1416*min(1.,p*1.02)),.45);a=(1.25-abs(q.x+(n-.5)*.75)/max(.02,b))*1.05+(n-.45)*.9;a*=step(v.y,p*7.);a-=smoothstep(.7,1.,v.y)*.8;}
 else if(art<3.5){float b=.55*pow(sin(3.1416*p),.4);a=(1.2-abs(q.y+(rau(vec2(q.x*7.-t*26.,keim))-.5)*.35)/max(.02,b))*1.1;a*=step(v.x,p*8.);}
 else if(art<4.5){float z=pow(abs(cos(w*3.5+keim)),7.)*.75+pow(abs(cos(w*5.+keim*2.)),14.)*.45;float R=(.16+z)*(.45+.75*sqrt(p));a=(1.-r/max(.01,R))*2.6*aus+(.25-r)*4.*aus*aus;}
 else if(art<5.5){float k=8.,seg=6.2832/k,m=abs(mod(w+seg*.5,seg)-seg*.5);float rr=r*(1.+.10*cos(m*k));float faden=1.-smoothstep(0.,.022/max(r,.08),m);float ringe=1.-smoothstep(.0,.13,abs(fract(rr*5.5)-.5)*.9);a=max(faden,ringe)*step(r,min(1.,p*3.6))*(p>.75?(1.-p)*4.:1.);}
 else if(art<6.5){for(int i=0;i<4;i++){float o=float(i)-1.5;vec2 z=vec2(q.x*.92+q.y*.38,q.y*.92-q.x*.38);z=vec2(z.y+o*.09,z.x+o*.40);a=max(a,bogen(z,.13*aus+.015,clamp(p*1.35-float(i)*.06,0.,1.))*1.2);}}
 else{float d=r*4.5-t*3.2;vec2 e=vec2(cos(w+d),sin(w+d));float n=fbm(e*1.7+vec2(r*3.+t*.8,keim));a=(1.-smoothstep(.45,1.,r))*(n*1.9-.35)*sin(3.1416*p)*1.5;}
 if(a<.14)discard;vec3 c=a<.36?pal[0]:a<.62?pal[1]:a<.88?pal[2]:pal[3];gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

export const RAMPE = {
  schaedel: ['#3c2c86', '#7a5ae0', '#c0b0ff', '#ffffff'], dolch: ['#8a0a1c', '#e8302a', '#ff9a6a', '#ffffff'], auge: ['#0a5a68', '#20c0b0', '#9affea', '#ffffff'], spinne: ['#235a14', '#5fc82c', '#c8ff70', '#ffffff'],
  hoelle: ['#7a0a14', '#f0402a', '#ffb040', '#fffbd0'], blass: ['#5a5a80', '#a8a8d0', '#e0e0ff', '#ffffff'],
};

/** Großer Geisterschädel, Ober- und Unterkiefer getrennt, damit er zubeißen kann */
function schaedelTeile(r) {
  const o = new Pix(84, 62), u = new Pix(60, 26);
  o.ell(42, 30, 40, 29, r); o.rect(18, 46, 48, 12, r, (a, b) => 0.75 - b * 0.4); o.ell(26, 34, 10, 11, [T]); o.ell(58, 34, 10, 11, [T]); o.ell(26, 36, 4, 5, [r[2], r[3]]); o.ell(58, 36, 4, 5, [r[2], r[3]]); o.poly([[42, 42], [47, 51], [37, 51]], T);
  o.poly([[14, 24], [36, 28], [35, 23], [16, 17]], r, 0.35); o.poly([[70, 24], [48, 28], [49, 23], [68, 17]], r, 0.3); for (let x = 20; x < 64; x += 6) o.poly([[x, 56], [x + 5, 56], [x + 2.5, 62]], KNOCHEN, 0.95); o.kontur(T);
  u.poly([[2, 4], [58, 4], [48, 25], [12, 25]], r, (a, b) => 0.7 - b * 0.4); for (let x = 7; x < 52; x += 6) u.poly([[x, 6], [x + 5, 6], [x + 2.5, 0]], KNOCHEN, 0.9); u.kontur(T); return [o, u];
}
/** Himmelsauge, das sich öffnet und einen Strahl schießt */
function riesenauge() { const p = new Pix(120, 56), r = ['#06242c', '#0f6d72', '#26a398', '#c8fff0']; p.poly([[0, 28], [22, 9], [60, 0], [98, 9], [119, 28], [98, 47], [60, 55], [22, 47]], KNOCHEN, (a, b) => 1 - Math.abs(b - 0.5)); p.ell(60, 28, 25, 25, r); for (let i = 0; i < 24; i++) { const a = i * 0.262; p.linie(60 + Math.cos(a) * 11, 28 + Math.sin(a) * 11, 60 + Math.cos(a) * 23, 28 + Math.sin(a) * 23, r[i % 2 ? 1 : 3]); } p.ell(60, 28, 7, 21, [T]); p.ell(52, 17, 4, 4, ['#ffffff']); for (const [a, b] of [[8, 28], [110, 30]]) for (let i = 0; i < 4; i++) p.linie(a, b, a + (a < 60 ? 1 : -1) * (14 + i * 3), b - 9 + i * 6, '#b01e2e'); return p.kontur(T); }
function symbol(f) { const p = new Pix(13, 13); p.muster(FARBEN[f].b, 1, 1, RAMPE[f]); return p.kontur(T); }

export class Effekte {
  constructor(szene) {
    this.szene = szene; this.an = []; this.t = 0; this.tempo = 1; this.bild = {};
    // Pixelstaub in der groben Welt
    const n = (this.n = 3600); this.pos = new Float32Array(n * 3).fill(999); this.far = new Float32Array(n * 3); this.gr = new Float32Array(n); this.s = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('farbe', new THREE.BufferAttribute(this.far, 3)); g.setAttribute('gr', new THREE.BufferAttribute(this.gr, 1)); this.geo = g;
    this.staub = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { px: { value: 1 } }, vertexShader: 'attribute vec3 farbe;attribute float gr;varying vec3 c;uniform float px;void main(){c=farbe;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,floor(gr*px*12./-m.z+.5));}', fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
    this.staub.frustumCulled = false; szene.add(this.staub);
  }
  /** Ein Korn: Ort und Tempo in Weltmaß; g Schwerkraft, w Wirbel, boden: prallt vom Tisch ab */
  korn(x, y, z, vx, vy, vz, farbe, { l = 1, gr = 1, g = -9, w = 0, boden = false, zug = 0.99 } = {}) { const k = this.i++ % this.n; Object.assign(this.s[k], { x, y, z, vx, vy, vz, l, voll: l, gr, g, w, boden, zug }); this.far.set([farbe.r, farbe.g, farbe.b], k * 3); }
  /** Wolke um einen groben Bildpunkt */
  wolke(x, y, tiefe, n, ramp, { v = 3, auf = 1, streu = 6, zu = 0, ...o } = {}) {
    if (this.wenig) n = Math.ceil(n / 5); const c = farben(ramp), m = massstab(tiefe), p = ort(x, y, tiefe);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = (0.25 + Math.random() * 0.75) * v, h = Math.random() - 0.5; this.korn(p.x + Math.cos(a) * streu * m * Math.random(), p.y + Math.sin(a) * streu * m * Math.random(), p.z + h * 0.6, Math.cos(a) * e, Math.sin(a) * e + auf, h * e + zu * (0.5 + Math.random()), c[i % c.length], { ...o, l: (o.l ?? 1) * (0.6 + Math.random() * 0.7), gr: (o.gr ?? 1) * (Math.random() < 0.3 ? 2 : 1) }); }
  }
  /** Zerlegt ein Bildteil in seine echten Pixel */
  zerfall(mesh, schritt, bewegung) {
    const { pix, px, py } = mesh.userData, v = new THREE.Vector3(), c = new THREE.Color(); mesh.updateWorldMatrix(true, false); if (this.wenig) schritt *= 2;
    for (let y = 0; y < pix.h; y += schritt) for (let x = (y / schritt) % 2; x < pix.w; x += schritt) { const k = (y * pix.w + Math.floor(x)) * 4; if (!pix.d[k + 3]) continue; v.set(x - px, py - y, 0).applyMatrix4(mesh.matrixWorld); c.setRGB(pix.d[k] / 255, pix.d[k + 1] / 255, pix.d[k + 2] / 255, THREE.SRGBColorSpace); bewegung(v, c, x / pix.w - 0.5, y / pix.h); }
  }
  /** Zeigt eine Form an einem groben Bildpunkt; dauer in Sekunden */
  form(art, x, y, tiefe, b, h, dauer, ramp, { winkel = 0, nach = 0, mit, hinten = false } = {}) {
    const m = new THREE.Mesh(formGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: hinten, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, p: { value: 0 }, art: { value: FORM[art] }, keim: { value: Math.random() * 9 }, pal: { value: farben(ramp) } }, vertexShader: ECKEN, fragmentShader: formShader }));
    const e = massstab(tiefe); m.scale.set(b * e, h * e, 1); m.quaternion.copy(KQ); m.rotateZ(winkel); m.position.copy(ort(x, y, tiefe)); m.renderOrder = hinten ? 1 : 8; m.visible = false; this.szene.add(m);
    this.dazu(dauer, nach, (p, dt) => { m.visible = true; m.material.uniforms.p.value = p; m.material.uniforms.t.value += dt; mit?.(m, p); }, () => { m.material.dispose(); this.szene.remove(m); }); return m;
  }
  /** Pixelbild als Ebene, von lauf(mesh, p) bewegt */
  figur(schluessel, malen, tiefe, dauer, lauf, { nach = 0, hinten = false } = {}) {
    const pix = (this.bild[schluessel] ??= malen()), e = massstab(tiefe), m = new THREE.Mesh(new THREE.PlaneGeometry(pix.w * e, pix.h * e), new THREE.MeshBasicMaterial({ map: textur(pix), alphaTest: 0.5, depthTest: hinten, depthWrite: hinten, transparent: !hinten }));
    m.quaternion.copy(KQ); m.renderOrder = 7; m.visible = false; this.szene.add(m);
    this.dazu(dauer, nach, (p, dt) => { m.visible = true; lauf(m, p, dt); }, () => { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); this.szene.remove(m); });
  }
  dazu(dauer, nach, lauf, ende) { this.an.push({ zeit: -nach / this.tempo, dauer: dauer / this.tempo, lauf, ende }); }
  schritt(dt, px) {
    this.t += dt; this.staub.material.uniforms.px.value = px;
    this.an = this.an.filter((e) => { e.zeit += dt; if (e.zeit < 0) return true; if (e.zeit >= e.dauer) { e.ende?.(); return false; } e.lauf(e.zeit / e.dauer, dt); return true; });
    const { s, pos, gr } = this;
    for (let i = 0; i < this.n; i++) {
      const k = s[i]; if (k.l <= 0) { if (gr[i]) { gr[i] = 0; pos[i * 3 + 1] = 999; } continue; }
      k.l -= dt; if (k.w) { const a = k.w * dt, dx = k.vx * Math.cos(a) - k.vy * Math.sin(a); k.vy = k.vx * Math.sin(a) + k.vy * Math.cos(a); k.vx = dx; }
      k.vy += k.g * dt; const z = k.zug ** (dt * 60); k.vx *= z; k.vy *= z; k.vz *= z; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
      if (k.boden && k.y < 0.03 && k.vy < 0) { k.y = 0.03; k.vy *= -0.35; k.vx *= 0.6; k.vz *= 0.6; }
      pos[i * 3] = k.x; pos[i * 3 + 1] = k.y; pos[i * 3 + 2] = k.z; gr[i] = k.gr * (k.l < k.voll * 0.3 ? 0.6 : 1);
    }
    for (const a of ['position', 'farbe', 'gr']) this.geo.attributes[a].needsUpdate = true;
  }

  /* ---------- Angriffe des Spielers, je Kartenfarbe; Ziel ist das Gesicht des Gegners ---------- */
  /** Symbol einer Karte schießt vom Tisch in den Gegner; auf(): Einschlag */
  geschoss(farbe, x, i, auf) {
    const x0 = x, y0 = 172, zx = 240 + (Math.random() - 0.5) * 60, zy = 70 + Math.random() * 45, bogen = (Math.random() - 0.5) * 130, c = farben(RAMPE[farbe]); let schon = false;
    this.figur('symbol' + farbe, () => symbol(farbe), 9, 0.3, (m, p) => {
      const e = p * p, px = x0 + (zx - x0) * e + Math.sin(p * 3.14) * bogen, py = y0 + (zy - y0) * e, t = 8.4 + e * 3; m.position.copy(ort(px, py, t)); m.scale.setScalar(2.6 - e * 0.6); m.rotateZ(0.35);
      for (let k = 0; k < 3; k++) this.korn(m.position.x + (Math.random() - 0.5) * 0.25, m.position.y + (Math.random() - 0.5) * 0.25, m.position.z, (Math.random() - 0.5), (Math.random() - 0.5), 0, c[k], { l: 0.35, gr: 2 - (k % 2), g: 0 });
      if (p > 0.85 && !schon) { schon = true; this.form('stern', zx, zy, 11, 90, 90, 0.22, RAMPE[farbe]); this.wolke(zx, zy, 11, 16, RAMPE[farbe], { v: 4, l: 0.5, g: -6 }); auf?.(zx < 240 ? -1 : 1); }
    }, { nach: i * 0.085 });
  }
  /** Finisher; wucht 0..1. treffer() ruft den eigentlichen Schaden aus. */
  finisher(farbe, wucht, treffer) {
    const r = RAMPE[farbe], g = 0.75 + wucht * 0.5;
    if (farbe === 'schaedel') { // Geisterschädel stülpt sich über den Gegner und beißt zu
      const [auf, zu] = [0.42, 0.56], kiefer = (p) => (p < auf ? 46 * Math.min(1, p / 0.2) : p < zu ? 46 * (1 - ((p - auf) / (zu - auf)) ** 3) : 0);
      const lage = (m, p, unten) => { const s = g * (0.7 + Math.min(1, p / 0.3) * 0.75) * 1.25, bebt = p > zu && p < 0.75 ? (Math.random() - 0.5) * 5 : 0; m.scale.setScalar(p > 0.85 ? s * (1 - (p - 0.85) * 5) : s); m.position.copy(ort(240 + bebt, 84 + (unten ? 1 : -1) * (kiefer(p) + (unten ? 21 : 22) * s), 10.4)); };
      this.bild.so ??= schaedelTeile(r)[0]; this.bild.su ??= schaedelTeile(r)[1];
      this.figur('su', null, 10.4, 0.95, (m, p) => lage(m, p, true)); this.figur('so', null, 10.4, 0.95, (m, p) => lage(m, p, false)); this.dazu(0.01, 0.95 * zu, () => {}, treffer);
      this.form('strudel', 240, 85, 13, 330, 260, 1, r, { hinten: true }); return 0.95 * zu;
    }
    if (farbe === 'dolch') { // Kreuzschnitte, danach Dolche von oben
      const n = 3 + Math.round(wucht * 5); for (let i = 0; i < n; i++) this.form('schnitt', 240 + (Math.random() - 0.5) * 40, 88 + (Math.random() - 0.5) * 34, 10.2, 250 * g, 130 * g, 0.24, r, { winkel: i * 2.2 + Math.random() * 0.6, nach: i * 0.07 });
      const ab = n * 0.07 + 0.05; for (let i = 0; i < 3; i++) this.figur('klinge', () => { const p = new Pix(15, 64); p.poly([[7.5, 64], [12, 52], [11, 18], [4, 18], [3, 52]], ['#77758c', '#d4d6e6', '#ffffff'], (u) => 1 - u * 0.7); p.rect(0, 14, 15, 4, ['#a37636', '#f6e8a8'], 0.7); p.rect(5, 2, 5, 12, ['#680f20', '#b01e2e'], 0.6); return p.kontur(T); }, 10.3, 0.5, (m, p) => { const f = Math.min(1, p / 0.28); m.position.copy(ort(212 + i * 28, -60 + 135 * f * f + (p > 0.8 ? (p - 0.8) * 200 : 0), 10.3)); m.scale.set(1.3, 1.3, 1); }, { nach: ab + i * 0.05 });
      this.dazu(0.01, ab + 0.17, () => {}, treffer); return ab + 0.17;
    }
    if (farbe === 'auge') { // Himmelsauge öffnet sich über dem Haus und feuert
      this.figur('auge', riesenauge, 11.6, 1.05, (m, p) => { const o = p < 0.25 ? p / 0.25 : p > 0.85 ? (1 - p) / 0.15 : 1; m.position.copy(ort(240 + (p > 0.4 && p < 0.8 ? (Math.random() - 0.5) * 3 : 0), 26, 11.6)); m.scale.set(1.5 * g, Math.max(0.03, o) * 1.5 * g, 1); });
      this.form('strahl', 240, 105, 11, 170, 80 * g, 0.5, r, { winkel: -Math.PI / 2, nach: 0.38 }); this.form('ring', 240, 26, 11, 190, 190, 0.35, r, { nach: 0.3 }); for (let i = 0; i < 5; i++) this.dazu(0.01, 0.45 + i * 0.07, () => {}, () => this.wolke(240, 120, 11, 22, r, { v: 6, auf: 2, l: 0.6, g: -10 }));
      this.dazu(0.01, 0.46, () => {}, treffer); return 0.46;
    }
    // Spinne: Netz spannt sich auf, zieht sich zusammen, Gift spritzt
    this.form('netz', 240, 88, 10.3, 290 * g, 290 * g, 0.85, r, { mit: (m, p) => { const e = massstab(10.3) * 290 * g, k = p < 0.45 ? 1 : Math.max(0.38, 1 - (p - 0.45) * 4); m.scale.set(e * k, e * k, 1); m.rotateZ(0.02); } });
    for (let i = 0; i < 7; i++) this.figur('symbolspinne', () => symbol('spinne'), 10.2, 0.6, (m, p) => { const a = i * 0.9 + p * 1.5, d = 130 * (1 - p); m.position.copy(ort(240 + Math.cos(a) * d, 88 + Math.sin(a) * d * 0.8, 10.2)); m.scale.setScalar(1.9); });
    this.dazu(0.01, 0.52, () => {}, () => { this.wolke(240, 88, 10.4, 90, r, { v: 6, auf: 1.5, l: 1, gr: 2, g: -11, boden: true }); treffer(); }); return 0.52;
  }
  /** Höllenfeuer unter dem Gegner für tödliche Hände */
  hoellenfeuer(ramp) { this.form('saeule', 240, 62, 13.1, 300, 200, 1.6, ramp, { hinten: true }); this.form('saeule', 240, 62, 13, 170, 200, 1.5, RAMPE.hoelle, { nach: 0.08, hinten: true }); this.form('ring', 240, 134, 9.4, 480, 130, 0.6, RAMPE.hoelle); this.wolke(240, 128, 11, 160, ramp, { v: 5, auf: 6, streu: 40, l: 1.5, g: -3, gr: 2 }); }
}

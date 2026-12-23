import * as THREE from 'three';
import { Pix } from '../bild/pixel.js';
import * as B from '../bild/bilder.js';
import { W, H, FOV, KP, KQ, basis, textur, ort, massstab, ebene, aufTisch } from '../bild/welt.js';
import { Puppe, flamme } from '../bild/puppe.js';
import { EINST, ruhig, sanft } from './einstellungen.js';
import { rauschen } from './ton.js';
import { Effekte, feuer, glutfarben } from './effekte.js';
import { folienmaterial, uhr } from './glanz.js';

const L = (...p) => p, buehne = document.getElementById('buehne');
/** Stellschrauben, an denen das Spiel dreht */
export const b = { hitzeZiel: 0.6, wackel: 0, halt: 0, gegner: null, zoom: 0, riss: 0, welle: 9, dunkel: 0, dunkelZiel: 0, schleier: 0 };
/** Treffer spürbar machen: wucht 0..1 */
export function einschlag(wucht) { if (sanft()) return; b.wackel = 8 + wucht * 30; b.zoom = 1.5 + wucht * 5; b.riss = 0.4 + wucht * 1.6; b.halt = performance.now() + 50 + wucht * 70; if (wucht > 0.3) b.welle = 0; }
export const maus = new THREE.Vector2(0, 0);

export const STIMMUNG = {
  vollmond: { name: 'Vollmond', himmel: L('#080a1e', '#10122e', '#1a1c46', '#2a2a60', '#40407c', '#686898'), mond: L('#5a6480', '#8e9aae', '#c8d0cc', '#f4f6e4'), schein: L('#2e3068', '#4a4e88'),
    wand: L('#151228', '#262040', '#3a3258', '#5a4e78'), balken: '#090614', dach: L('#0e0c20', '#1c1a3a', '#303056', '#565880'), fenster: L('#4a6a1a', '#98b428', '#e0e860', '#fdffc0'), boden: L('#0a0a1c', '#161832', '#262a4c'), nebel: '#8a8ec0', umgebung: '#6a6cb8', stark: 1.25, funke: '#a8f080', regen: false },
  gewitter: { name: 'Gewitter', himmel: L('#05101a', '#0a1c28', '#122c38', '#1c404a', '#2e5a60', '#4a7c7a'), mond: L('#2c4c54', '#4a7074', '#74989a', '#a8c4be'), schein: L('#16343e', '#234a54'),
    wand: L('#0a1a24', '#152c38', '#24424e', '#40646c'), balken: '#040b12', dach: L('#071420', '#0f2432', '#1c3c4a', '#3a626c'), fenster: L('#7a3a10', '#d07a20', '#ffc050', '#fff4c0'), boden: L('#04101a', '#0c1e28', '#183440'), nebel: '#6a9aa0', umgebung: '#4c8a9c', stark: 1.25, funke: '#a8e8ff', regen: true },
  blutmond: { name: 'Blutmond', himmel: L('#12040e', '#240814', '#40101c', '#661a22', '#94302a', '#c8583a'), mond: L('#6a1018', '#b02420', '#e0503a', '#ffa070'), schein: L('#5a1620', '#8a2826'),
    wand: L('#1a0a18', '#301424', '#4c2030', '#743840'), balken: '#0a040c', dach: L('#140814', '#261020', '#421c30', '#6e3444'), fenster: L('#8a1410', '#e0401c', '#ff9a3a', '#ffe8a0'), boden: L('#10040c', '#240a14', '#3c1420'), nebel: '#a85a5a', umgebung: '#a05068', stark: 1.25, funke: '#ff6a3a', regen: false },
};

/* ---------- Grundgerüst: Welt grob gerastert, Karten in voller Auflösung ---------- */
const leinwand = document.getElementById('welt');
const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false }); renderer.autoClear = false;
const D = H / 2 / Math.tan((FOV * Math.PI) / 360), welt = new THREE.Scene(), kamera = basis.clone();
export const vorn = new THREE.Scene(), kVorn = new THREE.PerspectiveCamera(FOV, W / H, 100, 4000); kVorn.position.z = D;
/** Ebene über dem Tisch für Einstellungen, Sammlung und Co.; der Schleier dunkelt alles darunter ab */
export const oben = new THREE.Scene(); oben.visible = false;
const schleier = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), new THREE.MeshBasicMaterial({ color: '#050309', transparent: true, opacity: 0, depthWrite: false })); schleier.position.z = -400; schleier.renderOrder = -9; oben.add(schleier);
const ziel = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType });
const post = new THREE.ShaderMaterial({
  uniforms: { bild: { value: ziel.texture }, hitze: { value: 0 }, blitz: { value: 0 }, t: { value: 0 }, riss: { value: 0 }, welle: { value: 9 }, dunkel: { value: 0 }, mass: { value: new THREE.Vector2(480, 270) } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D bild;uniform float hitze,t,blitz,riss,welle,dunkel;uniform vec2 mass;
  float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
  void main(){vec2 p=floor(v*mass);float nah=exp(-pow((v.x-.5)*4.,2.))*smoothstep(.45,.7,v.y);
   p.x+=floor(sin(p.y*.35-t*9.)*nah*hitze*.3+.5);
   vec2 m=(v-vec2(.5,.62))*vec2(1.78,1.);float r=length(m),ring=exp(-pow((r-welle*1.5)*9.,2.))*max(0.,1.-welle);
   p-=floor(normalize(m+1e-4)*ring*13.+.5);vec2 o=floor(normalize(m+1e-4)*riss*(1.+r*2.)+.5);
   vec3 c=vec3(texture2D(bild,(p+o+.5)/mass).r,texture2D(bild,(p+.5)/mass).g,texture2D(bild,(p-o+.5)/mass).b)*(1.+ring*.6);
   c=pow(clamp(c,0.,1.),vec3(1./2.2));c*=1.-.38*pow(length((v-.5)*vec2(1.15,1.)),2.2)*1.75;c+=blitz*vec3(.30,.38,.46)*smoothstep(.45,.8,v.y);
   c*=1.-dunkel*smoothstep(.1,.75,length((v-vec2(.5,.6))*vec2(1.2,1.)));c=floor(c*22.+b4(p))/22.;gl_FragColor=vec4(c,1.);}`,
});
const postSzene = new THREE.Scene(); postSzene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const postKamera = new THREE.Camera();

/* ---------- Welt ---------- */
const gScheint = textur(B.schein(220)), hinten = new THREE.Group(); welt.add(hinten);
const umg = new THREE.AmbientLight('#fff', 1); welt.add(umg);
const mondlicht = new THREE.DirectionalLight('#9fb0ff', 0.6); mondlicht.position.set(5, 6, -2); welt.add(mondlicht);
const vorderlicht = new THREE.DirectionalLight('#ffe8d0', 0.9); vorderlicht.position.set(0, 1.5, 9); welt.add(vorderlicht);
const kante = aufTisch(800, 432).z;
{ const m = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 6.4), new THREE.MeshLambertMaterial({ map: textur(B.tisch(420, 168)) })); m.position.set(0, -0.25, kante + 3.2); welt.add(m); }
const flach = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: e });
const leuchten = (c, a, g) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gScheint, color: c, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(g); return s; };
function schatten(x, y, b, t, a = 0.9) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, t), new THREE.MeshBasicMaterial({ color: '#050209', map: gScheint, transparent: true, opacity: a, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(aufTisch(x, y)); m.position.y = 0.012; welt.add(m); }

/* Feuerschalen */
const schalen = [];
for (const [x, s] of [[560, 1], [1040, -1]]) {
  const g = new THREE.Group(); g.position.copy(aufTisch(x, 478)); g.scale.setScalar(0.62); welt.add(g); schatten(x, 484, 1.8, 1);
  const prof = [[0.14, 0], [0.2, 0.3], [0.5, 0.42], [0.68, 0.62], [0.76, 0.64], [0.74, 0.7], [0.6, 0.64], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 12), new THREE.MeshLambertMaterial({ color: '#56506a', flatShading: true, side: THREE.DoubleSide })));
  for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 4), flach('#6a6480')); k.position.set(Math.cos(i * 2.1 + 0.6) * 0.3, 0.18, Math.sin(i * 2.1 + 0.6) * 0.3); k.rotation.z = Math.cos(i * 2.1 + 0.6) * 0.5; g.add(k); }
  for (let i = 0; i < 9; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), flach('#8a84a0')); k.position.set(Math.cos(i * 0.7) * 0.75, 0.76, Math.sin(i * 0.7) * 0.75); g.add(k); }
  const f = feuer(1.75 * s, 2.5, [54, 78]); f.quaternion.copy(KQ); f.position.copy(g.position).add(new THREE.Vector3(0, 1.52, 0.1)); welt.add(f);
  const licht = new THREE.PointLight('#7dff8a', 10, 0, 1.5); licht.position.copy(g.position).add(new THREE.Vector3(0, 1.1, 0.7)); welt.add(licht);
  const gl = leuchten('#7dff8a', 0.4, 3); gl.material.depthTest = false; gl.position.copy(f.position); welt.add(gl); schalen.push({ licht, gl, f });
}
const wand = feuer(520 * massstab(13.4), 120 * massstab(13.4), [520, 120], { spitz: 0 }); wand.quaternion.copy(KQ); wand.position.copy(ort(240, 88, 13.4)); welt.add(wand);
/** Kurze Effekte in der Welt */
export const fx = new Effekte(welt); fx.wenig = ruhig;

// Kartenstapel, Münzen, Kerzen und Schädel auf dem Tisch
{
  const p = aufTisch(1395, 600), seite = new THREE.MeshLambertMaterial({ color: '#b0a088' }), oben = new THREE.MeshLambertMaterial({ map: textur(B.rueckseite()) }); schatten(1400, 612, 1.9, 1.7);
  for (let i = 0; i < 9; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.035, 1.22), [seite, seite, oben, seite, seite, seite]); k.position.set(p.x + Math.sin(i * 7) * 0.015, 0.02 + i * 0.045, p.z); k.rotation.y = 0.12 + Math.sin(i * 3) * 0.03; welt.add(k); }
  [[135, 640, 5], [195, 622, 3], [178, 668, 1]].forEach(([x, y, n]) => { const q = aufTisch(x, y); schatten(x, y + 4, 0.8, 0.6); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.055, 12), flach(i % 2 ? '#8a6430' : '#c09848', 0.08)); m.position.set(q.x + Math.sin(i * 5) * 0.02, 0.03 + i * 0.062, q.z); welt.add(m); } });
  const kerze = (x, y, h) => { const q = aufTisch(x, y), k = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, h, 9), flach('#d8c8a8', 0.1)); k.position.set(q.x, h / 2, q.z); welt.add(k); schatten(x, y + 3, 0.6, 0.4); docht(new THREE.Vector3(q.x, h + 0.12, q.z)); };
  const docht = (v) => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: textur(flamme()), alphaTest: 0.5 })); f.scale.set(0.13, 0.26, 1); f.position.copy(v); const g = leuchten('#ff9a45', 0.45, 1.3); g.position.copy(v); welt.add(f, g); };
  kerze(1235, 500, 0.4); kerze(1290, 516, 0.24); kerze(385, 500, 0.3);
  const q = aufTisch(290, 545), e = massstab(9.9), s = new THREE.Mesh(new THREE.PlaneGeometry(28 * e, 40 * e), new THREE.MeshLambertMaterial({ map: textur(B.kerzenschaedel()), alphaTest: 0.5 })); s.quaternion.copy(KQ); s.position.set(q.x, 20 * e, q.z); welt.add(s); schatten(292, 548, 1.3, 0.8); docht(new THREE.Vector3(q.x, 38 * e, q.z - 0.1));
}

/* Hintergrund: Ebenen je Stimmung, werden einmal gezeichnet und gemerkt */
export const LAGEN = [['himmel', 40, 145], ['wald', 30, 141], ['haus', 24, 141], ['friedhof', 15, 140], ['aeste', 13.6, 62]];
const gemerkt = {};
export const bilder = (k) => (gemerkt[k] ??= (() => { const s = STIMMUNG[k]; return { himmel: B.himmel(620, 170, s), wald: B.wald(600, 90, s), haus: B.hausebene(600, 160, s), friedhof: B.friedhof(560, 40, s), aeste: B.geaest(540, 84, s) }; })());
let bewegt = { regen: [], nebel: [], bolzen: null }, funkenFarbe = '#a8f080', donner = 5, blitzkraft = 0;
export function hintergrund(k) {
  const s = STIMMUNG[k], b = bilder(k);
  hinten.traverse((o) => { o.geometry?.dispose(); if (o.material && o.material.map !== gScheint) o.material.map?.dispose(); o.material?.dispose(); }); hinten.clear();
  for (const [n, t, u] of LAGEN) hinten.add(ebene(b[n], t, u));
  for (const [x, y, g] of [[442, 48, 4], [355, 75, 4], [410, 75, 4], [440, 102, 3.5]]) { const l = leuchten(s.fenster[1], 0.35, g); l.position.copy(ort(x, y, 23)); hinten.add(l); }
  bewegt = { regen: [], nebel: [], bolzen: null };
  for (const [t, u, a] of [[22, 146, 0.8], [14.4, 150, 0.95]]) { const m = ebene(new Pix(620, 48), t, u, { transparent: true, depthWrite: false, opacity: a }); m.material.map.dispose(); m.material.map = textur(B.nebel(s), true); m.material.map.repeat.x = 620 / 256; bewegt.nebel.push(m); hinten.add(m); }
  if (s.regen) {
    for (const t of [14, 7.8]) { const m = ebene(new Pix(480, 270), t, 270, { transparent: true, depthWrite: false, opacity: 0.7 }); m.material.map.dispose(); m.material.map = textur(B.regen(), true); m.material.map.repeat.set(480 / 128, 270 / 128); bewegt.regen.push(m); hinten.add(m); }
    bewegt.bolzen = ebene(B.blitz(), 38, 112); bewegt.bolzen.visible = false; hinten.add(bewegt.bolzen);
  }
  umg.color.set(s.umgebung); umg.intensity = s.stark; funkenFarbe = s.funke;
}
// Fledermäuse
const fm = [textur(B.fledermaus(false)), textur(B.fledermaus(true))], schwarm = Array.from({ length: 22 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fm[0], alphaTest: 0.5 })); m.scale.set(15 * massstab(18), 9 * massstab(18), 1); welt.add(m); return { m, x: Math.random() * 480, y: 20 + Math.random() * 40, vx: 14 + Math.random() * 16, vy: 0, i, wild: i >= 5, l: 0 }; });
export function ausschwaermen() { schwarm.filter((f) => f.wild).forEach((f) => Object.assign(f, { x: 240 + (Math.random() - 0.5) * 60, y: 90 + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 190, vy: -20 - Math.random() * 70, l: 2.6 })); }

/* ---------- Vordergrund: Tafeln mit Dicke, Federung und Schatten ---------- */
export const PX = 3, dinge = [], breite = (p) => (p.w * PX) / (p.fein ?? 1), hoehe = (p) => (p.h * PX) / (p.fein ?? 1); // fein: Bild mit mehreren Texeln je Pixel, für kleine Schrift
export class Ding {
  constructor(p, { dicke = 4, schatten = true, szene = vorn } = {}) {
    this.g = new THREE.Group(); this.i = new THREE.Group(); this.g.add(this.i);
    this.w = breite(p); this.h = hoehe(p);
    const geo = new THREE.PlaneGeometry(this.w, this.h), t = textur(p);
    this.mat = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5 }); const rand = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, color: '#5b4668' });
    for (let k = dicke; k >= 1; k--) { const m = new THREE.Mesh(geo, rand); m.position.set(0, 0, -k * 2.600); this.i.add(m); }
    this.f = new THREE.Mesh(geo, this.mat); this.f.userData.ding = this; this.i.add(this.f);
    if (schatten) { this.s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, color: '#0a0414', transparent: true, opacity: 0.42, depthWrite: false })); this.g.add(this.s); }
    this.p = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }; this.z = { ...this.p }; this.v = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0 };
    this.b = 1; this.phase = Math.random() * 6; szene.add(this.g); dinge.push(this);
  }
  /** Folie auf die Vorderseite legen oder entfernen */
  folie(art, legende = false) { if (this.art === (art ?? '') + legende) return; this.art = (art ?? '') + legende; const neu = art || legende ? folienmaterial(this.mat.map, art, legende, [this.w / PX, this.h / PX]) : new THREE.MeshBasicMaterial({ map: this.mat.map, alphaTest: 0.5 }); neu.color.copy(this.mat.color); this.mat.dispose(); this.mat = this.f.material = neu; }
  bild(p) { const alt = this.mat.map; this.mat.map = textur(p); this.i.children.forEach((m) => (m.material.map = this.mat.map)); if (this.s) this.s.material.map = this.mat.map; alt.dispose(); }
  nach(x, y, m = {}) { Object.assign(this.z, { x: x - W / 2, y: H / 2 - y }, m); return this; }
  sofort() { Object.assign(this.p, this.z); return this; }
  stoss(s = 5, r = 7) { this.v.s += s; if (!ruhig) { this.v.rx += (Math.random() - 0.5) * r; this.v.ry += (Math.random() - 0.5) * r * 2; this.v.rz += (Math.random() - 0.5) * r * 0.5; } }
  schritt(dt, t) {
    for (const k in this.p) { this.v[k] += ((this.z[k] - this.p[k]) * 210 - this.v[k] * 19) * dt; this.p[k] += this.v[k] * dt; }
    const { p, v } = this, a = ruhig || this.starr ? 0 : 1;
    this.g.position.set(p.x, p.y + a * Math.sin(t * 1.500 + this.phase) * 2.200, p.z); this.g.scale.setScalar(p.s);
    this.i.rotation.set(p.rx + a * Math.sin(t * 1.200 + this.phase) * 0.05, p.ry + a * Math.cos(t * 0.95 + this.phase) * 0.08, p.rz - Math.max(-0.35, Math.min(0.35, v.x * 0.00035)));
    this.mat.userData.neigung?.set(this.i.rotation.y, this.i.rotation.x);
    if (this.s) { const hoch = 9 + p.z * 0.16; this.s.position.set(hoch * 0.8, -hoch, -26); this.s.rotation.copy(this.i.rotation); }
  }
}


/* Funken: quadratische Pixel */
const MAX = 600, pPos = new Float32Array(MAX * 3).fill(9999), pFar = new Float32Array(MAX * 3), teile = Array.from({ length: MAX }, () => ({ l: 0 })); let pi = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pFar, 3));
const pMat = new THREE.PointsMaterial({ size: 9, vertexColors: true, sizeAttenuation: false }); const punkte = new THREE.Points(pGeo, pMat); punkte.frustumCulled = false; vorn.add(punkte);
export function funken(x, y, n, wucht, farben, auf = 0) {
  if (ruhig) n = Math.ceil(n / 6); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { const w = Math.random() * 6.28, v = wucht * (0.25 + Math.random() * 0.75), k = pi++ % MAX; Object.assign(teile[k], { x, y, z: 70 + Math.random() * 60, vx: Math.cos(w) * v, vy: Math.sin(w) * v + wucht * 0.35, l: 0.6 + Math.random() * 0.8, auf }); c.set(farben[i % farben.length]); pFar.set([c.r, c.g, c.b], k * 3); }
  pGeo.attributes.color.needsUpdate = true;
}



/** Feuer im Vordergrund, brennt ab der Hitze `ab`. pal: eigene Farben statt der Glut */
const braende = [];
export function brand(x, unten, breite, hoehe, { ab = 1.1, stark = 0.42, spitz = 0.45, z = -40, pal, szene = vorn } = {}) { const f = feuer(breite, hoehe, [Math.round(breite / PX), Math.round(hoehe / PX)], { spitz, pal }), e = { f, ab, stark, an: true }; f.position.set(x - W / 2, H / 2 - unten + hoehe / 2, z); f.renderOrder = -1; szene.add(f); braende.push(e); return e; }
/** Lässt ein Feuer ausgehen und räumt es weg */
export function brandWeg(e) { e.an = false; braende.splice(braende.indexOf(e), 1); e.f.removeFromParent(); e.f.geometry.dispose(); e.f.material.dispose(); }
export function neuesBild(d, p) { d.bild(p); [...d.i.children, ...(d.s ? [d.s] : [])].forEach((m) => m.scale.set(breite(p) / d.w, hoehe(p) / d.h, 1)); }
export function entferne(d) { const i = dinge.indexOf(d); if (i < 0) return; d.g.removeFromParent(); dinge.splice(i, 1); d.mat.map.dispose(); d.f.geometry.dispose(); }
/** Setzt eine Figur an den Tisch (oder räumt den Stuhl). */
export function setzeGegner(def) { b.gegner?.weg(); b.gegner = def ? new Puppe(welt, def, ruhig, fx, (w) => { if (!sanft()) { b.wackel = Math.max(b.wackel, w * 26); b.zoom = Math.max(b.zoom, w * 3); } rauschen(0.3, 0.12 + w * 0.3, 260); }) : null; return b.gegner; }
const strahl = new THREE.Raycaster();
/** Oberstes Ding unter dem Zeiger, das `filter` erfüllt */
export function treffer(e, filter) { const r = leinwand.getBoundingClientRect(); maus.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); strahl.setFromCamera(maus, kVorn); return strahl.intersectObjects(dinge.filter(filter).map((d) => d.f))[0]; }
/** Vorschaubild eines Hintergrunds */
export function vorschaubild(k) { const e = bilder(k), p = new Pix(480, 145); for (const [n, , u] of LAGEN.slice(0, 4)) e[n].auf(p, Math.round(240 - e[n].w / 2), u - e[n].h); const c = document.createElement('canvas'); c.width = 176; c.height = 130; c.getContext('2d').drawImage(p.canvas(), -300, -12); return c; }
export { W, H, sanft };
function groesse() {
  const r = document.getElementById('rahmen').getBoundingClientRect(), m = Math.min(r.width / W, r.height / H), w = Math.round(W * m), h = Math.round(H * m), dpr = Math.min(2, devicePixelRatio);
  buehne.style.width = w + 'px'; buehne.style.height = h + 'px'; buehne.style.fontSize = 16 * m + 'px'; Object.assign(document.getElementById('dialog').style, { width: w + 'px', height: h + 'px', fontSize: 16 * m + 'px' }); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); pMat.size = 9 * m * dpr;
  const k = Math.max(1, Math.round((h * dpr) / 270)); ziel.setSize(Math.ceil((w * dpr) / k), Math.ceil((h * dpr) / k)); post.uniforms.mass.value.set(ziel.width, ziel.height);
}
addEventListener('resize', groesse);
addEventListener('pointermove', (e) => { const r = leinwand.getBoundingClientRect(); maus.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2))); });


/* ---------- Schleife ---------- */
let vorher = performance.now(), t = 0, fTakt = 0, hitze = 0.6; const blick = new THREE.Vector2(); 
function schleife(jetzt) {
  requestAnimationFrame(schleife); const dt = Math.min(0.033, (jetzt - vorher) / 1000); vorher = jetzt; if (jetzt < b.halt) return;
  t += dt; hitze += (b.hitzeZiel - hitze) * Math.min(1, dt * 4.5); for (let i = 0; i < 2; i++) { dinge.forEach((d) => d.schritt(dt / 2, t)); b.gegner?.schritt(dt / 2, blick); }
  if ((fTakt += dt) > (ruhig ? 0.12 : 0.036)) {
    fTakt = 0;
    if (Math.random() < 0.2 + hitze * 0.12) funken((Math.random() < 0.5 ? -240 : 240) + (Math.random() - 0.5) * 60, 20, 1, 60, [funkenFarbe], 1);
  }
  const farbig = glutfarben(hitze), k = Math.min(1.35, 0.42 + hitze * 0.19), ft = ruhig ? dt * 0.25 : dt; uhr.value = t; fx.tempo = EINST.tempo; fx.schritt(dt, ziel.height / 270);
  for (const s of schalen) { s.f.setze(k, ft); if (hitze > 1.4 && !ruhig && Math.random() < hitze * dt * 5) fx.korn(s.f.position.x + (Math.random() - 0.5) * 0.7, 0.9, s.f.position.z, (Math.random() - 0.5) * 0.8, 1.4 + Math.random() * 2, 0, farbig[3 + (Math.random() * 3 | 0)], { l: 1.1, g: 0.6, w: (Math.random() - 0.5) * 3 }); }
  wand.setze(Math.max(0, Math.min(1.1, (hitze - 3.4) * 0.8)), ft); for (const e of braende) e.f.setze(e.an ? Math.max(0, Math.min(1.3, (hitze - e.ab) * e.stark)) : 0, ft);
  b.zoom *= Math.exp(-dt * 7); b.riss *= Math.exp(-dt * 7); b.welle += dt * 1.9; b.dunkel += (b.dunkelZiel - b.dunkel) * Math.min(1, dt * 5);
  const fl = ruhig ? 1 : 0.88 + Math.random() * 0.24; for (const s of schalen) { s.licht.intensity = (7 + hitze * 5) * fl; s.licht.color.set(hitze > 4.3 ? '#ff9070' : hitze > 2.8 ? '#d0b0ff' : '#c4f4b0'); s.gl.scale.setScalar(2.4 + hitze * 0.8); s.gl.material.opacity = 0.18 + hitze * 0.04 * fl; s.gl.material.color.copy(s.licht.color); }
  for (let i = 0; i < MAX; i++) { const p = teile[i]; if (p.l <= 0) { pPos[i * 3] = 99999; continue; } p.l -= dt; p.vy += (p.auf ? 190 : -900) * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; pPos[i * 3] = Math.round(p.x / 3) * 3; pPos[i * 3 + 1] = Math.round(p.y / 3) * 3; pPos[i * 3 + 2] = p.z; }
  pGeo.attributes.position.needsUpdate = true;
  bewegt.regen.forEach((m, i) => { m.material.map.offset.y += dt * (2.4 + i); m.material.map.offset.x += dt * 0.25; }); bewegt.nebel.forEach((m, i) => (m.material.map.offset.x += dt * (i ? 0.028 : -0.014)));
  for (const f of schwarm) { if (f.wild) { f.l -= dt; f.m.visible = f.l > 0; } if (!f.m.visible) continue; f.x += f.vx * dt; f.y += f.vy * dt + Math.sin(t * 3 + f.i) * 0.12; if (!f.wild && f.x > 500) { f.x = -20; f.y = 20 + Math.random() * 45; } f.m.position.copy(ort(f.x, f.y, f.wild ? 9 : 18)); f.m.material.map = fm[Math.floor(t * 9 + f.i) % 2]; }
  if (bewegt.bolzen) { if ((donner -= dt) < 0) { donner = 7 + Math.random() * 8; if (!sanft()) { blitzkraft = 1; bewegt.bolzen.position.copy(ort(100 + Math.random() * 330, 57, 38)); } rauschen(2.2, 0.22, 160, 0.5); } } blitzkraft = Math.max(0, blitzkraft - dt * 2.2); if (bewegt.bolzen) bewegt.bolzen.visible = blitzkraft > 0.45;
  if (!ruhig) blick.lerp(maus, Math.min(1, dt * 4)); b.wackel *= Math.exp(-dt * 9); const wx = (Math.random() - 0.5) * b.wackel, wy = (Math.random() - 0.5) * b.wackel;
  kamera.position.set(KP.x + blick.x * 0.42 + wx * 0.006, KP.y + blick.y * 0.16 + wy * 0.006, KP.z); kVorn.position.set(blick.x * 22 + wx, blick.y * 14 + wy, D); kVorn.lookAt(0, 0, 0);
  post.uniforms.hitze.value = sanft() ? 0 : Math.max(0, hitze - 1); post.uniforms.t.value = t; post.uniforms.blitz.value = blitzkraft; post.uniforms.riss.value = b.riss; post.uniforms.welle.value = b.welle; post.uniforms.dunkel.value = b.dunkel; kamera.fov = FOV - b.zoom; kamera.updateProjectionMatrix();
  renderer.setRenderTarget(ziel); renderer.setClearColor('#050309'); renderer.clear(); renderer.render(welt, kamera);
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(postSzene, postKamera); renderer.clearDepth(); renderer.render(vorn, kVorn);
  schleier.material.opacity += (b.schleier - schleier.material.opacity) * Math.min(1, dt * 12); oben.visible = b.schleier > 0 || schleier.material.opacity > 0.02; if (oben.visible) { renderer.clearDepth(); renderer.render(oben, kVorn); }
}

export function starten() { groesse(); hintergrund(STIMMUNG[EINST.hintergrund] ? EINST.hintergrund : 'vollmond'); requestAnimationFrame(schleife); }

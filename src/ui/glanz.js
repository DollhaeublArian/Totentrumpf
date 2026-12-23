import * as THREE from 'three';
import { GASTBILD, adeln } from '../bild/gaeste-neu.js';
import { GAESTE } from '../inhalt/gaeste.ts';
import { ruhig } from './einstellungen.js';

/* Glanz: Folieneffekt, einmal als Shader für den Tisch (reagiert auf Neigung), einmal je Pixel für Menüs. */
export const ARTNR = { silber: 1, blutglas: 2, gold: 3, irrlicht: 4, schatten: 5 };
export const uhr = { value: 0 };
const TEIL = `uniform float gT,gArt,gLeg;uniform vec2 gN,gG;
float gH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 folie(vec3 c,vec2 uv){vec2 z=floor(uv*gG),u=(z+.5)/gG;float l=dot(c,vec3(.3,.59,.11)),ph=u.x*.9+u.y*.6+gN.x*1.6+gN.y*1.1+gT*.10;
 if(gArt>.5&&gArt<1.5){float b=pow(.5+.5*sin(ph*15.+sin(u.y*9.)*1.2),5.);c=mix(c,vec3(l)*vec3(.72,.95,1.3)+vec3(.03,.06,.12),.62)+b*vec3(.28,.42,.55);}
 else if(gArt<2.5&&gArt>1.5){vec2 f=floor(vec2(u.x+u.y*.7,u.y-u.x*.5)*8.);float k=gH(f),b=pow(.5+.5*sin(gT*1.1+k*6.28+ph*9.),7.);c=c*vec3(1.25,.55,.62)+vec3(.12,.0,.03)+(k-.5)*vec3(.24,.05,.08)+b*vec3(.75,.25,.32);}
 else if(gArt<3.5&&gArt>2.5){float b=pow(.5+.5*sin(ph*11.),9.),s=step(.988,gH(z+floor(gT*3.)));c=mix(c,mix(vec3(.24,.12,.05),vec3(1.,.86,.42),smoothstep(.05,.85,l)),.78)+b*vec3(.5,.4,.18)+s*.7;}
 else if(gArt<4.5&&gArt>3.5){float w=ph*1.7+sin(u.y*8.+gT*.9)*.10+sin(u.x*7.-gT*.6)*.10;vec3 r=.5+.5*cos(6.2832*(w+vec3(0.,.33,.67)));c=mix(c,(l*.95+.12)*(r*1.35+.18),.66)+pow(l,3.)*.25;}
 else if(gArt>4.5){float w=.5+.5*sin(u.y*30.-gT*4.);c=vec3(.05,.02,.11)+pow(1.-l,1.5)*vec3(.32,.42,.85)*(.75+.35*w)+pow(l,4.)*vec3(.5,.1,.6);}
 if(gLeg>.5){float rand=min(min(z.x,gG.x-1.-z.x),min(z.y,gG.y-1.-z.y));if(rand<4.)c+=pow(.5+.5*sin(ph*8.+gT*1.5),8.)*vec3(.55,.42,.2);}
 return clamp(c,0.,1.);}`;
/** Material mit Folie; userData.neigung wird vom Ding je Bild gesetzt */
export function folienmaterial(map, art, legende, gitter) {
  const m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 }), neigung = new THREE.Vector2(); m.userData.neigung = neigung;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { gT: uhr, gArt: { value: ARTNR[art] ?? 0 }, gLeg: { value: legende ? 1 : 0 }, gN: { value: neigung }, gG: { value: new THREE.Vector2(...gitter) } });
    s.fragmentShader = s.fragmentShader.replace('void main() {', TEIL + '\nvoid main() {').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = pow(folie(pow(diffuseColor.rgb, vec3(1./2.2)), vMapUv), vec3(2.2));');
  };
  m.customProgramCacheKey = () => 'folie'; return m;
}

/* Dieselbe Folie für Canvas-Bilder */
const br = (x) => x - Math.floor(x), H = (x, y) => { let a = br(x * 123.34), b = br(y * 456.21); const d = a * (a + 45.32) + b * (b + 45.32); return br((a + d) * (b + d)); }, { sin, cos, floor } = Math;
function folie(pix, art, leg, t) {
  const { w, h, d } = pix, o = new Uint8ClampedArray(d), nr = ARTNR[art] ?? 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!d[i + 3]) continue; const zy = h - 1 - y, ux = (x + 0.5) / w, uy = (zy + 0.5) / h, ph = ux * 0.9 + uy * 0.6 + t * 0.1; let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255; const l = r * 0.3 + g * 0.59 + b * 0.11, mi = (a, c, k) => a + (c - a) * k;
    if (nr === 1) { const s = (0.5 + 0.5 * sin(ph * 15 + sin(uy * 9) * 1.2)) ** 5; r = mi(r, l * 0.72 + 0.03, 0.62) + s * 0.28; g = mi(g, l * 0.95 + 0.06, 0.62) + s * 0.42; b = mi(b, l * 1.3 + 0.12, 0.62) + s * 0.55; }
    else if (nr === 2) { const k = H(floor((ux + uy * 0.7) * 8), floor((uy - ux * 0.5) * 8)), s = (0.5 + 0.5 * sin(t * 1.1 + k * 6.28 + ph * 9)) ** 7; r = r * 1.25 + 0.12 + (k - 0.5) * 0.24 + s * 0.75; g = g * 0.55 + (k - 0.5) * 0.05 + s * 0.25; b = b * 0.62 + 0.03 + (k - 0.5) * 0.08 + s * 0.32; }
    else if (nr === 3) { const q = Math.max(0, Math.min(1, (l - 0.05) / 0.8)), k = q * q * (3 - 2 * q), s = (0.5 + 0.5 * sin(ph * 11)) ** 9, f = H(x + floor(t * 3), zy + floor(t * 3)) > 0.988 ? 0.7 : 0; r = mi(r, 0.24 + 0.76 * k, 0.78) + s * 0.5 + f; g = mi(g, 0.12 + 0.74 * k, 0.78) + s * 0.4 + f; b = mi(b, 0.05 + 0.37 * k, 0.78) + s * 0.18 + f; }
    else if (nr === 4) { const v = ph * 1.7 + sin(uy * 8 + t * 0.9) * 0.1 + sin(ux * 7 - t * 0.6) * 0.1, f = (p) => (l * 0.95 + 0.12) * ((0.5 + 0.5 * cos(6.2832 * (v + p))) * 1.35 + 0.18), s = l ** 3 * 0.25; r = mi(r, f(0), 0.66) + s; g = mi(g, f(0.33), 0.66) + s; b = mi(b, f(0.67), 0.66) + s; }
    else if (nr === 5) { const k = (1 - l) ** 1.5 * (0.75 + 0.35 * (0.5 + 0.5 * sin(uy * 30 - t * 4))), s = l ** 4; r = 0.05 + k * 0.32 + s * 0.5; g = 0.02 + k * 0.42 + s * 0.1; b = 0.11 + k * 0.85 + s * 0.6; }
    if (leg && Math.min(x, w - 1 - x, y, h - 1 - y) < 4) { const s = (0.5 + 0.5 * sin(ph * 8 + t * 1.5)) ** 8; r += s * 0.55; g += s * 0.42; b += s * 0.2; }
    o[i] = r * 255; o[i + 1] = g * 255; o[i + 2] = b * 255;
  }
  return new ImageData(o, w, h);
}
const lebend = new Set(); let takt = 0;
/** Canvas mit laufender Folie; hört auf, sobald er aus der Seite verschwindet */
export function folienbild(pix, art, leg) {
  const c = pix.canvas(); if (!art && !leg) return c; const k = c.getContext('2d'), malen = () => k.putImageData(folie(pix, art, leg, performance.now() / 1000), 0, 0); malen(); if (ruhig) return c;
  lebend.add({ c, malen, neu: true }); takt ||= setInterval(() => { for (const e of lebend) { if (e.c.isConnected) { e.neu = false; if (e.c.checkVisibility()) e.malen(); } else if (!e.neu) lebend.delete(e); } if (!lebend.size) { clearInterval(takt); takt = 0; } }, 90); return c;
}
/** Standbild der Folie als Pix, für Zeichnungen aus vielen Karten */
export function foliert(pix, art) { if (art) pix.d = folie(pix, art, false, 1.3).data; return pix; }
export const istLegende = (id) => GAESTE[id]?.selten === 3;
/** Porträt eines Gastes, Legenden mit Goldrahmen */
export const gastbild = (id) => { const p = (GASTBILD[id] ?? GASTBILD.leer)(); return istLegende(id) ? adeln(p) : p; };

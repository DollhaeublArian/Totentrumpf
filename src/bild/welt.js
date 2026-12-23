import * as THREE from 'three';
export const W = 1600, H = 900, FOV = 36, KP = new THREE.Vector3(0, 5, 9);
export const basis = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 100);
basis.position.copy(KP); basis.lookAt(0, 0.4, 0); basis.updateMatrixWorld(true); basis.updateProjectionMatrix();
export const KQ = basis.quaternion.clone();
export function textur(p, wdh = false) {
  const t = new THREE.CanvasTexture(p.canvas ? p.canvas() : p);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  if (wdh) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Größe eines groben Pixels (480×270) in Weltmaß, abhängig von der Tiefe vor der Kamera. */
export const massstab = (tiefe) => (2 * tiefe * Math.tan((FOV * Math.PI) / 360)) / 270;
/** Weltpunkt zu einer groben Bildkoordinate in gegebener Tiefe. */
export const ort = (x, y, tiefe) => new THREE.Vector3((x - 240) * massstab(tiefe), (135 - y) * massstab(tiefe), -tiefe).applyQuaternion(KQ).add(KP);
/** Bildebene parallel zur Kamera, waagrecht mittig, Unterkante bei y = unten. */
export function ebene(p, tiefe, unten, extra = {}) {
  const e = massstab(tiefe), m = new THREE.Mesh(new THREE.PlaneGeometry(p.w * e, p.h * e), new THREE.MeshBasicMaterial({ map: textur(p), alphaTest: extra.transparent ? 0 : 0.5, ...extra }));
  m.position.copy(ort(240, unten - p.h / 2, tiefe)); m.quaternion.copy(KQ); return m;
}
/** Punkt auf der Tischebene unter einer Bildschirmkoordinate (1600×900). */
export function aufTisch(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), basis); return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); }

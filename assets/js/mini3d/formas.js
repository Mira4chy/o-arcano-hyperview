/* Formas básicas das miniaturas: cada uma devolve uma geometria pronta para pintar. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
export const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lados = f => { f('E', 1); f('D', -1); };
/* ── Formas ── */
export const tinta = (m, cor) => { m.color.set(cor); if (m.vertexColors) m.color.multiplyScalar(1.2); };
export const poe = (pai, geo, mat, p, r, s) => { if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(.82), 3)); const x = new T.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; if (p) x.position.set(...p); if (r) x.rotation.set(...r); if (s) typeof s === 'number' ? x.scale.setScalar(s) : x.scale.set(...s); pai.add(x); return x; };
export const caixa = (w, h, d, r = .015) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const bola = (r, a = 18, b = 14, ...k) => new T.SphereGeometry(r, a, b, ...k);
export const cil = (a, b, h, n = 14, aberto) => new T.CylinderGeometry(a, b, h, n, 1, !!aberto);
export const aro = (r, e, n = 28, arco = PI * 2) => new T.TorusGeometry(r, e, 8, n, arco);
export const tubo = (pts, r, n = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7);
export const placa = (pts, e = .02, b = .006) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, -e / 2); return g; };
export const casca = (r, abre = .55, a = 20, b = 12) => bola(r, a, b, 0, PI * 2, 0, PI * abre);
/* Torno com dobras de pano: perfil de [raio, altura], de cima para baixo. */
export function saia(perfil, { n = 48, dobras = 9, amp = .02, a0 = 0, a1 = PI * 2, achata = 1 } = {}) {
  const p = [], ix = [], L = perfil.length;
  for (let j = 0; j < L; j++) for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, r = perfil[j][0] + amp * (j / (L - 1)) * Math.cos(a * dobras); p.push(Math.sin(a) * r, perfil[j][1], Math.cos(a) * r * achata); }
  for (let j = 0; j < L - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* Tubo que afina: chifres, garras, espinhos e antenas. pts: [[x, y, z], ...] */
export function afina(pts, r0, r1 = .003, n = 12, k = 8) {
  const cv = new T.CatmullRomCurve3(pts.map(p => V(...p))), g = new T.TubeGeometry(cv, n, 1, k), P = g.attributes.position;
  for (let i = 0; i <= n; i++) { const c = cv.getPointAt(i / n), r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * r, c.y + (P.getY(q) - c.y) * r, c.z + (P.getZ(q) - c.z) * r); } }
  g.computeVertexNormals(); return g;
}
/* Barra de pano rasgada em pontas, em volta do corpo. */
export function rasga(g, linha, falta = .1) { const P = g.attributes.position; let m = 9; for (let i = 0; i < P.count; i++) m = Math.min(m, P.getY(i)); for (let i = 0; i < P.count; i++) if (P.getY(i) < m + linha) P.setY(i, P.getY(i) + falta * Math.abs(Math.sin(Math.atan2(P.getX(i), P.getZ(i)) * 6.5 + Math.sin(i) * .3))); g.computeVertexNormals(); return g; }

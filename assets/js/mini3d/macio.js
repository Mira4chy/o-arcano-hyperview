/* Tiras macias: cauda, antena, chicote e ponta de pano. É uma fila de pontos presa em uma junta,
   que tem peso, volta para o lugar e desvia do corpo. */
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), K = 6;
/* rig: quanto volta para a forma de repouso (na base e na ponta). g: peso. segue: quanto acompanha o corpo. */
const TIPO = {
  cauda: { rig: [60, 14], g: 2.2, segue: .72, ar: 5 }, antena: { rig: [260, 90], g: .4, segue: .85, ar: 9 },
  pano: { rig: [24, 0], g: 6.5, segue: .6, ar: 6 }, chicote: { rig: [30, 0], g: 9, segue: .35, ar: 4.5 },
};
export class Tira {
  constructor(pai, mat, { n = 12, comp = .5, r0 = .03, r1 = .01, tipo = 'cauda', base = [0, 0, 0], dir = [0, 0, 1], pts, crista = 0 } = {}) {
    Object.assign(this, { pai, n, tipo, crista, novo: true, t: Math.random() * 9 }); this.c = TIPO[tipo];
    if (pts) { const cv = new T.CatmullRomCurve3(pts.map(p => V(...p))); this.r = [...Array(n + 1)].map((_, i) => cv.getPointAt(i / n)); comp = cv.getLength(); } else { const d = V(...dir).normalize(); this.r = [...Array(n + 1)].map((_, i) => V(...base).addScaledVector(d, comp * i / n)); }
    this.passo = comp / n; this.comp = comp; this.raio = i => { const f = i / n; return r0 + (r1 - r0) * (tipo === 'cauda' ? f ** .8 : f); };
    this.p = this.r.map(v => v.clone()); this.a = this.r.map(v => v.clone());
    const g = this.geo = new T.BufferGeometry(), q = (n + 1) * K, ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(q * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(q * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(q * 3).map((_, i) => .62 + .3 * ((i / 3 | 0) % K < K / 2)), 3));
    for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; ix.push(a, b, a + K, b, b + K, a + K); } for (let j = 1; j < K - 1; j++) ix.push(n * K, n * K + j, n * K + j + 1); g.setIndex(ix);
    const m = this.malha = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.vivo = true; pai.add(m);
  }
  /* corpos: cápsulas no mundo, [ax, ay, az, bx, by, bz, raio]. estica: 0 a 1, na direção `rumo`. */
  anima(dt, corpos = [], estica = 0, rumo = null, chao = .012) {
    const { p, a, r, n, c } = this, M = this.pai.matrixWorld, k = this.k = Math.hypot(M.elements[0], M.elements[1], M.elements[2]), alvo = r.map(v => v.clone().applyMatrix4(M)); this.t += dt;
    if (this.novo || alvo[0].distanceTo(p[0]) > .8) { p.forEach((v, i) => { v.copy(alvo[i]); a[i].copy(v); }); this.novo = false; }
    const mov = alvo[0].clone().sub(p[0]).multiplyScalar(c.segue); for (let i = 1; i <= n; i++) { p[i].add(mov); a[i].add(mov); }
    if (estica > .02 && rumo) alvo.forEach((v, i) => { const f = i / n, onda = Math.sin(f * 7 - this.t * 26) * .1 * f * (1 - estica); v.copy(alvo[0]).addScaledVector(rumo, i * this.passo * k); v.y += onda; });
    const passos = dt > 0 ? Math.min(5, Math.max(1, Math.round(dt * 120))) : 0, h = passos ? dt / passos : 0, L = this.passo * k, fixo = this.tipo === 'pano' ? 0 : 1, q = V(), e = V();
    for (let s = 0; s < passos; s++) {
      p[0].copy(alvo[0]); a[0].copy(p[0]); if (fixo) { p[1].copy(alvo[1]); a[1].copy(p[1]); }
      for (let i = 1 + fixo; i <= n; i++) {
        const f = i / n, v = q.subVectors(p[i], a[i]).multiplyScalar(Math.exp(-c.ar * h)); v.clampLength(0, .12); a[i].copy(p[i]); p[i].add(v); p[i].y -= c.g * (1 - estica) * h * h;
        let rig = c.rig[0] + (c.rig[1] - c.rig[0]) * f; if (this.tipo === 'cauda') p[i].x += Math.sin(this.t * 1.6 - f * 3) * .9 * f * h * h; if (this.tipo === 'pano') { p[i].x += Math.sin(this.t * 2.6 + f * 4) * 1.2 * h * h; } rig += estica * 900;
        p[i].addScaledVector(e.subVectors(alvo[i], p[i]), Math.min(.5, rig * h * h * 6));
      }
      for (let w = 0; w < 6; w++) {
        for (let i = 1 + fixo; i <= n; i++) { e.subVectors(p[i], p[i - 1]); const d = e.length() || 1e-6, m = (d - L) / d; if (i - 1 <= fixo) p[i].addScaledVector(e, -m); else { p[i].addScaledVector(e, -m * .55); p[i - 1].addScaledVector(e, m * .45); } }
        if (w % 2 === 0) for (let i = 1 + fixo; i <= n; i++) { const R = this.raio(i) * k, y = chao + R; if (p[i].y < y) { p[i].y = y; a[i].lerp(p[i], .3); } if (this.tipo !== 'antena') for (const b of corpos) fora(p[i], b, R + .012); }
      }
    }
    this.desenha();
  }
  desenha() {
    const { p, n, geo } = this, P = geo.attributes.position, N = geo.attributes.normal, inv = this.pai.matrixWorld.clone().invert(), d = V(), q = V(), x = V(), y = V(0, 1, 0).transformDirection(this.pai.matrixWorld), chato = this.tipo === 'pano' ? .22 : 1, L = p.map(v => v.clone().applyMatrix4(inv)); y.set(.31, .9, .3).normalize();
    for (let i = 0; i <= n; i++) { d.subVectors(L[Math.min(n, i + 1)], L[Math.max(0, i - 1)]).normalize(); x.crossVectors(d, y); if (x.lengthSq() < 1e-5) x.set(1, 0, 0); x.normalize(); y.crossVectors(x, d).normalize(); if (this.tipo === 'cauda') { q.set(0, 1, 0).addScaledVector(d, -d.y); if (q.lengthSq() > .02) { y.lerp(q.normalize(), .5).normalize(); x.crossVectors(d, y).normalize(); } }
      const R = this.raio(i); for (let j = 0; j < K; j++) { const a = j / K * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sobe = this.crista && i % 2 === 1 && i < n - 1 && s > .8 ? 1 + this.crista : 1; q.set(0, 0, 0).addScaledVector(x, c).addScaledVector(y, s * chato); N.setXYZ(i * K + j, q.x, q.y, q.z); P.setXYZ(i * K + j, L[i].x + q.x * R * sobe, L[i].y + q.y * R * sobe, L[i].z + q.z * R * sobe); } }
    P.needsUpdate = N.needsUpdate = true;
  }
}
const _d = V(), _c = V();
/* Empurra o ponto para fora de uma cápsula. */
export function fora(p, [ax, ay, az, bx, by, bz, r], folga = 0) {
  _d.set(bx - ax, by - ay, bz - az); const f = Math.max(0, Math.min(1, ((p.x - ax) * _d.x + (p.y - ay) * _d.y + (p.z - az) * _d.z) / (_d.lengthSq() || 1e-9))); _c.set(ax, ay, az).addScaledVector(_d, f); const x = p.x - _c.x, y = p.y - _c.y, z = p.z - _c.z, d = Math.hypot(x, y, z) || 1e-6, R = r + folga; if (d < R) { const m = (R - d) / d; p.x += x * m; p.y += y * m; p.z += z * m; return R - d; } return 0;
}

/* Pano de verdade: a capa é uma malha de pontos presa nos ombros, que cai, bate no corpo e arrasta no ar. */
import * as T from 'three';
import { fora } from './macio.js';
const NU = 12, NV = 8, RU = 24, RV = 16, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), id = (i, j) => (j * (NU + 1) + i) * 3;

export class Capa {
  constructor({ comp = .7, larg = 1, rasgo = false } = {}) {
    Object.assign(this, { comp, larg, rasgo }); const n = (NU + 1) * (NV + 1) * 3; this.p = new Float32Array(n); this.a = new Float32Array(n); this.r = new Float32Array(n); this.t = 0; this.novo = true;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const v = j / NV, u = i / NU * 2 - 1, a = u * (1.45 - .25 * v) * larg, r = .19 + .15 * v; this.r.set([Math.sin(a) * r * 1.02, .225 - comp * v, -Math.cos(a) * r * .8 - v * .05], id(i, j)); }
    this.liga = []; const L = (a, b, k) => { const x = this.r[a] - this.r[b], y = this.r[a + 1] - this.r[b + 1], z = this.r[a + 2] - this.r[b + 2]; this.liga.push([a, b, Math.hypot(x, y, z), k]); };
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { if (j) L(id(i, j), id(i, j - 1), 1); if (i && j) L(id(i, j), id(i - 1, j), .8); if (i > 1 && j) L(id(i, j), id(i - 2, j), .12); if (j > 1) L(id(i, j), id(i, j - 2), .15); }
    const g = this.geo = new T.PlaneGeometry(1, 1, RU, RV); g.clearGroups(); g.addGroup(0, RU * (RV - 1) * 6, 0); g.addGroup(RU * (RV - 1) * 6, RU * 6, rasgo ? 0 : 1); const cor = new Float32Array((RU + 1) * (RV + 1) * 3);
    for (let j = 0; j <= RV; j++) for (let i = 0; i <= RU; i++) cor.fill((.6 + .22 * Math.cos((i / RU * 2 - 1) * 13)) * (.72 + .28 * j / RV) + .08, (j * (RU + 1) + i) * 3, (j * (RU + 1) + i) * 3 + 3); g.setAttribute('color', new T.BufferAttribute(cor, 3));
  }
  /* peito: junta dos ombros. eixo: [pés, quadril, peito] no mundo, para o pano não atravessar o corpo. */
  anima(dt, peito, eixo, larguraPe = .15, deitado = false, corpos = []) {
    const { p, a, r } = this, M = peito.matrixWorld, q = V(), esc = Math.hypot(M.elements[4], M.elements[5], M.elements[6]); this.t += dt;
    const topo = i => q.set(r[id(i, 0)], r[id(i, 0) + 1], r[id(i, 0) + 2]).applyMatrix4(M);
    topo(NU / 2); if (this.novo || q.distanceTo(V(p[id(NU / 2, 0)], p[id(NU / 2, 0) + 1], p[id(NU / 2, 0) + 2])) > .7) { for (let k = 0; k < p.length; k += 3) { q.set(r[k], r[k + 1], r[k + 2]).applyMatrix4(M); p[k] = a[k] = q.x; p[k + 1] = a[k + 1] = q.y; p[k + 2] = a[k + 2] = q.z; } this.novo = false; }
    const passos = dt > 0 ? Math.min(4, Math.max(1, Math.round(dt * 120))) : 0, h = passos ? dt / passos : 0, [pes, qua, tor] = eixo, vx = Math.sin(this.t * .7) * .5, vz = Math.cos(this.t * .43) * .5;
    /* Parte do pano acompanha o corpo: sem isso ele voaria por cima da cabeça nas freadas. */
    if (passos) { const c = topo(NU / 2).clone(), k = this.antes ? c.clone().sub(this.antes).multiplyScalar(.62) : V(); this.antes = c; if (k.lengthSq() < .25) for (let i = (NU + 1) * 3; i < p.length; i += 3) { p[i] += k.x; a[i] += k.x; p[i + 1] += k.y; a[i + 1] += k.y; p[i + 2] += k.z; a[i + 2] += k.z; } }
    for (let s = 0; s < passos; s++) {
      for (let k = (NU + 1) * 3; k < p.length; k += 3) { const sopro = Math.sin(this.t * 2.3 + p[k] * 5 + p[k + 1] * 4) * .9, dr = 1 - 5.5 * h; for (let e = 0; e < 3; e++) { const at = p[k + e]; let ve = (at - a[k + e]) * dr; ve = Math.max(-.09, Math.min(.09, ve)); p[k + e] = at + ve + (e === 1 ? -7.5 : (e ? vz : vx) * sopro) * h * h; a[k + e] = at; } }
      for (let i = 0; i <= NU; i++) { topo(i); const k = id(i, 0); p[k] = q.x; p[k + 1] = q.y; p[k + 2] = q.z; }
      for (let n = 0; n < 5; n++) {
        for (const [i, j, L, f] of this.liga) { const x = p[i] - p[j], y = p[i + 1] - p[j + 1], z = p[i + 2] - p[j + 2], d = Math.hypot(x, y, z) || 1e-6, c = (d - L * esc) / d * f, wj = j < (NU + 1) * 3 ? 0 : .5, wi = 1 - wj; p[i] -= x * c * wi; p[i + 1] -= y * c * wi; p[i + 2] -= z * c * wi; p[j] += x * c * wj; p[j + 1] += y * c * wj; p[j + 2] += z * c * wj; }
        if (n % 2 === 0) for (let k = (NU + 1) * 3; k < p.length; k += 3) {
          if (p[k + 1] < .015) { p[k + 1] = .015; a[k] = p[k]; a[k + 2] = p[k + 2]; } if (deitado) continue;
          const y = p[k + 1], cima = y > qua.y, f = cima ? Math.min(1, (y - qua.y) / Math.max(.05, tor.y - qua.y)) : Math.max(0, (y - pes.y) / Math.max(.05, qua.y - pes.y)), A = cima ? qua : pes, B = cima ? tor : qua, cx = A.x + (B.x - A.x) * f, cz = A.z + (B.z - A.z) * f, R = cima ? .165 : larguraPe + (.165 - larguraPe) * f, x = p[k] - cx, z = p[k + 2] - cz, d = Math.hypot(x, z) || 1e-6;
          if (y > tor.y + .12) p[k + 1] = tor.y + .12;
          if (d < R) { p[k] = cx + x / d * R; p[k + 2] = cz + z / d * R; }
          if (n === 4 && corpos.length) { q.set(p[k], p[k + 1], p[k + 2]); for (const b of corpos) fora(q, b, .022); p[k] = q.x; p[k + 1] = Math.max(.015, q.y); p[k + 2] = q.z; }
        }
      }
    }
    this.desenha(peito, eixo);
  }
  /* Amplia a malha com curvas suaves e põe as dobras. */
  desenha(peito, eixo) {
    const P = this.geo.attributes.position, p = this.p, inv = peito.matrixWorld.clone().invert(), q = V(), cr = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f), le = (i, j, e) => p[id(Math.max(0, Math.min(NU, i)), Math.max(0, Math.min(NV, j))) + e], X = [0, 0, 0];
    for (let j = 0; j <= RV; j++) { const y = Math.min(NV - 1e-4, j / RV * NV), b = y | 0, fy = y - b; for (let i = 0; i <= RU; i++) { const x = Math.min(NU - 1e-4, i / RU * NU), a = x | 0, fx = x - a; for (let e = 0; e < 3; e++) { const l = n => cr(le(a - 1, n, e), le(a, n, e), le(a + 1, n, e), le(a + 2, n, e), fx); X[e] = cr(l(b - 1), l(b), l(b + 1), l(b + 2), fy); }
      const v = j / RV, u = i / RU * 2 - 1, dx = X[0] - eixo[1].x, dz = X[2] - eixo[1].z, d = Math.hypot(dx, dz) || 1, o = .022 * v * Math.cos(u * 13) / d; q.set(X[0] + dx * o, X[1] + (this.rasgo && j === RV ? Math.abs(Math.sin(i * 2.7)) * .13 : 0), X[2] + dz * o).applyMatrix4(inv); P.setXYZ(j * (RU + 1) + i, q.x, q.y, q.z); } }
    P.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

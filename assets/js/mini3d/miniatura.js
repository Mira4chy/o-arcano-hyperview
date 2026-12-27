/* Miniaturas do Arcano: um modelo fixo por raça e gênero, mais os genéricos de classe.
   Só a arma troca de mão em mão. Por dentro, corpo e roupa são peças que servem em qualquer medida. */
import * as T from 'three';
import { PI, V, poe, cil, aro, tinta } from './formas.js';
import { Animador } from './animacao.js';
import { Tira } from './macio.js';
import { PECAS, PARTES, DUAS, flecha } from './pecas.js';
import { RACAS, GENERICOS, TRACOS, CABELOS, corpo, medidas, modelo, MODELOS } from './racas.js';
export { Tira, PECAS, PARTES, DUAS, flecha, RACAS, GENERICOS, TRACOS, CABELOS, corpo, medidas, modelo, MODELOS };

/* ── Materiais: um por canal de cor ── */
const rampa = (() => { const t = new T.DataTexture(new Uint8Array([70, 130, 200, 255]), 4, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
/* Pacote com as peças refinadas no Blender (ferramentas/miniaturas). Sem ele, valem as formas simples daqui. */
let PACOTE = null;
export async function carrega(base = 'assets/modelos/miniaturas') {
  const [d, b] = await Promise.all([fetch(base + '.json').then(r => r.json()), fetch(base + '.bin').then(r => r.arrayBuffer())]); PACOTE = {};
  for (const k in d) PACOTE[k] = d[k].map(({ g, m, v, i, e, o, oi }) => {
    const cru = new Int16Array(b, o, v * 6), oito = new Int8Array(b, o, v * 12), tom = new Uint8Array(b, o + v * 12, v), p = new Float32Array(v * 3), n = new Float32Array(v * 3), c = new Float32Array(v * 3);
    for (let q = 0; q < v; q++) for (let a = 0; a < 3; a++) { p[q * 3 + a] = cru[q * 6 + a] / 32766 * e; n[q * 3 + a] = oito[q * 12 + 8 + a] / 126; c[q * 3 + a] = tom[q] / 255; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('normal', new T.BufferAttribute(n, 3)); geo.setAttribute('color', new T.BufferAttribute(c, 3)); geo.setIndex(new T.BufferAttribute(new Uint16Array(b, oi, i), 1)); geo.userData.pacote = true; return { g, m, geo };
  });
}
/* Troca as formas simples de uma peça pelas refinadas, sem mexer nas juntas. */
function refina(J, m, chave) {
  const gs = [], sai = [], novas = []; J.raiz.traverse(x => { if (!x.isMesh || x.userData.visto) return; x.userData.visto = true; novas.push(x); x.userData.canal = x.material.name; if (Array.isArray(x.material)) return; if (!gs.includes(x.parent)) gs.push(x.parent); if (!x.userData.vivo) sai.push(x); });
  const L = PACOTE?.[chave]; if (!L) return novas; sai.forEach(x => { x.removeFromParent(); x.geometry.dispose(); }); return [...novas.filter(x => x.userData.vivo), ...L.map(q => { const x = poe(gs[q.g], q.geo, m[q.m]); x.userData.visto = true; x.userData.canal = q.m; return x; })];
}
const SEM_TINTA = new Set(['brilho', 'olho', 'vista']);
const FIXAS = { escuro: '#17101f', osso: '#efe2c4', madeira: '#7a4a2c', base: '#2c2340', papel: '#f0e4c8' };
export function materiais(cores) {
  const m = {}, toon = (c, d) => new T.MeshToonMaterial({ color: c, gradientMap: rampa, side: d ? T.DoubleSide : T.FrontSide });
  for (const k of ['pele', 'sombra', 'chifre']) m[k] = toon(cores[k]); for (const k of ['pano', 'pano2', 'couro', 'cabelo', 'asa']) m[k] = toon(cores[k], true);
  m.metal = new T.MeshStandardMaterial({ color: cores.metal, metalness: .62, roughness: .4 }); m.detalhe = new T.MeshStandardMaterial({ color: cores.detalhe, metalness: .5, roughness: .42 });
  m.brilho = new T.MeshStandardMaterial({ color: cores.brilho, emissive: cores.brilho, emissiveIntensity: 1.3, roughness: .3 }); m.olho = new T.MeshStandardMaterial({ color: cores.brilho, emissive: cores.brilho, emissiveIntensity: .65, roughness: .15 });
  /* Os olhos brilham sem pintar o rosto: a sombra do rosto tem que continuar escura. */
  m.vista = new T.MeshBasicMaterial({ color: cores.brilho });
  for (const k in FIXAS) m[k] = toon(FIXAS[k], k === 'papel'); for (const k in m) { m[k].name = k; if (!SEM_TINTA.has(k)) { m[k].vertexColors = true; m[k].color.multiplyScalar(1.2); } } return m;
}

/* ── Esqueleto: juntas simples. O personagem olha para +Z; E é a esquerda dele (+X). ── */
export function esqueleto(D = medidas('humanos', 'm')) {
  const J = {}, j = (n, pai, x, y, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.name = n; pai && pai.add(g); J[n] = g; return g; };
  j('raiz', null, 0, 0); j('quadril', J.raiz, 0, .56); j('cintura', J.quadril, 0, .06); j('peito', J.cintura, 0, .13); j('cabeca', J.peito, 0, .27);
  for (const [L, s] of [['E', 1], ['D', -1]]) { j('braco' + L, J.peito, s * D.ombro, D.oy); j('ante' + L, J['braco' + L], 0, -D.braco); j('mao' + L, J['ante' + L], 0, -D.ante); j('coxa' + L, J.quadril, s * D.anca, -.03); j('canela' + L, J['coxa' + L], 0, -D.coxa); j('pe' + L, J['canela' + L], 0, -D.canela); }
  return J;
}
/* Onde a roupa prende: um grupo por junta, com a grossura do corpo. É isso que faz a mesma peça servir em todos. */
export function carne(J, D = null) { const C = { osso: J, raiz: J.raiz }; for (const n in J) { if (n === 'raiz') continue; const g = new T.Group(); g.name = n; J[n].add(g); if (D) g.scale.set(...D.k[n.replace(/[ED]$/, '')]); C[n] = g; } return C; }

/* Quanto a roupa engrossa o corpo, para a arma desviar também dela. */
const VOLUME = { peito: { gibao: .008, couro: .012, couraca: .02, tunica: .008, arnes: .01, xale: .035 }, calca: { simples: .008, faldas: .02, tiras: .014, trapos: .014, robe: .03 } };
const CALMO = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

/* ── A miniatura ── */
export class Miniatura {
  constructor(skin) { this.grupo = new T.Group(); this.t = Math.random() * 9; this.clarao = 0; this.anim = null; this.vestir(skin); }
  /* Monta tudo de novo: corpo da raça primeiro, depois cada peça. */
  vestir(skin) {
    this.skin = structuredClone(skin); const S = this.skin, R = RACAS[S.raca] || RACAS.humanos; this.grupo.traverse(x => x.geometry && !x.geometry.userData.pacote && x.geometry.dispose()); this.grupo.clear(); S.efeito = S.cores.brilho;
    Object.assign(this, { gira: [], flutua: [], asas: [], fora: [], moles: [], tiras: [], capa: null, arma: null, ponta: null, fio: null, longo: null, chicote: null, punhos: false, temEscudo: false, ehArco: false, ehBesta: false, flecha: null, cordas: null, tips: null });
    const D = this.med = medidas(S.raca, S.genero), J = this.J = esqueleto(D), C = this.C = carne(J, D), m = this.m = materiais(S.cores), P = S.pecas;
    if (P.acessorio === 'escudo' || P.acessorio === 'grimorio') if (DUAS.has(P.arma)) P.acessorio = 'nada';
    const some = new Set(); for (const s in PARTES) PECAS[s][P[s]]?.[2]?.cobre?.forEach(x => some.add(x));
    this.volume = { peito: VOLUME.peito[P.peito] || 0, cabeca: .036, focinho: P.elmo.startsWith('carranca'), perna: VOLUME.calca[P.calca] || 0, manga: P.peito === 'tunica' ? .025 : 0 }; this.altoDeitado = (P.acessorio === 'mochila' ? .3 : this.volume.peito > .015 || R.tracos.includes('asas') ? .2 : .175) * D.alt;
    corpo(C, m); refina(J, m, 'corpo.base'); for (const n of ['coxa', 'canela']) if (some.has(n)) for (const L of ['E', 'D']) C[n + L].visible = false;
    for (const t of R.tracos) { const [f, tipo] = TRACOS[t]; if (some.has(tipo)) continue; f(C, m, this); refina(J, m, 'traco.' + t); }
    this.fora.forEach(({ g, s, k }) => { g.position.x = s * k; });
    const cab = S.cabelo; if (cab && !some.has('cabelo')) { CABELOS[cab](C, m); refina(J, m, 'cabelo.' + cab).forEach(x => this.solta(x, 'cabelo')); }
    for (const s in PARTES) { const q = P[s], pc = PECAS[s][q]; if (!pc) continue; pc[1](C, m, this); refina(J, m, s + '.' + q).forEach(x => { const tipo = pc[2]?.mole?.[x.userData.canal]; if (tipo && !x.userData.vivo && (tipo !== 'saia' || x.parent === C.quadril)) this.solta(x, tipo); }); }
    this.corpo = new T.Group(); this.corpo.add(J.raiz); this.grupo.add(this.corpo);
    poe(this.grupo, cil(.37, .4, .07, 40), m.base, [0, .035, 0]); this.anel = poe(this.grupo, aro(.378, .022, 56), new T.MeshBasicMaterial({ color: S.time || '#b79bff' }), [0, .066, 0], [PI / 2, 0, 0]);
    this.anim ? this.anim.troca() : this.anim = new Animador(this); this.anima(0);
  }
  /* Tira macia presa em uma junta: cauda, antena, ponta de pano, chicote. */
  tira(pai, mat, op) { const t = new Tira(pai, mat, op); this.tiras.push(t); return t; }
  solta(x, tipo) { const g = x.geometry, n = new T.BufferGeometry(), p = g.attributes.position; for (const k of ['normal', 'color']) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); n.setAttribute('position', new T.BufferAttribute(p.array.slice(), 3)); x.updateMatrix(); if (!g.userData.pacote) { n.applyMatrix4(x.matrix); x.position.set(0, 0, 0); x.rotation.set(0, 0, 0); x.scale.set(1, 1, 1); } x.geometry = n; x.frustumCulled = false; this.moles.push({ p: n.attributes.position.array.slice(), a: n.attributes.position, tipo }); }
  pintar(canal, cor) { this.skin.cores[canal] = cor; const m = this.m[canal]; tinta(m, cor); if (canal === 'brilho') m.emissive.set(cor); }
  get golpes() { return this.anim.j.golpes; }
  get ocupado() { return !!this.anim.acao && this.anim.acao.clip !== this.anim.j.mania || !!this.anim.rota || this.anim.tomba; }
  golpe(i, op) { return this.anim.toca(this.golpes[i % this.golpes.length], op); }
  reage(nome, cor, op) { if (cor) { this.corClarao = cor; this.clarao = 1; } return this.anim.reage(nome, op); }
  comemora(op) { return this.anim.toca(this.anim.j.vitoria, op); }
  mania(op) { return this.anim.toca(this.anim.j.mania, op); }
  anda(pontos, fim, v) { this.anim.anda(pontos, fim, v); }
  anima(dt) {
    this.t += dt; const J = this.J, A = this.anim, on = A.onde; A.anima(dt); const x = A.x, r = A.r, k = this.med.alt;
    /* Asas meio fechadas; abrem quando o corpo dispara e batem de leve paradas. */
    this.asas.forEach(({ g, s }) => { const v = Math.min(1, Math.hypot(A.vel.x, A.vel.z) / 1.6), ab = A.tomba ? 1.25 : v * .55 + Math.sin(this.t * 1.5) * .05; g.rotation.set(-.12, s * (1.02 - ab * .8), s * (.12 - ab * .25)); });
    this.grupo.updateMatrixWorld(true);
    if (this.cordas) { const pr = x[on.pr] > .5; let nq, treme = 0;
      if (this.ehBesta) { nq = V(-.02, .3 - .2 * Math.min(1, Math.max(0, x[on.px])), 0); } else { treme = pr ? 0 : Math.sin(this.t * 95) * .03 * Math.exp(-(this.solto = (this.solto ?? 9) + dt) * 9); if (pr) this.solto = 0; nq = pr ? V(0, 0, -.17 - .24 * r.puxe) : V(0, 0, this.tips[0].z + treme); }
      this.cordas.forEach((c, i) => { const a = this.tips[i], d = nq.clone().sub(a); c.position.copy(a).addScaledVector(d, .5); c.scale.y = d.length(); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }); this.flecha.visible = pr; this.flecha.position.copy(nq); }
    /* O corpo em cápsulas, no mundo: capa, cauda e pontas de pano desviam dele. */
    const M = J.raiz.matrixWorld, w = v => v.clone().applyMatrix4(M), corpos = r.corpo.map(c => { const a = w(c.a), b = w(c.b); return [a.x, a.y, a.z, b.x, b.y, b.z, c.r * k]; }), bracos = ['E', 'D'].flatMap(L => { const o = w(r['om' + L]), c = w(r['cot' + L]), p = w(r['pul' + L]), R = .058 * this.med.k.braco[0] * k; return [[o.x, o.y, o.z, c.x, c.y, c.z, R], [c.x, c.y, c.z, p.x, p.y, p.z, R]]; });
    if (this.capa) { const o = q => V().setFromMatrixPosition(q.matrixWorld), pe = o(J.peE).add(o(J.peD)).multiplyScalar(.5); this.capa.anima(dt, J.peito, [pe, o(J.quadril), V(0, .12, 0).applyMatrix4(J.peito.matrixWorld)], this.skin.pecas.calca === 'robe' ? .27 : .15, A.tomba, [...corpos, ...bracos]); }
    const rumo = V(Math.sin(A.A), -.06, Math.cos(A.A)); this.tiras.forEach(q => q.anima(dt, q.tipo === 'chicote' ? corpos : [...corpos, ...bracos], q.tipo === 'chicote' ? Math.max(0, Math.min(1, x[on.px])) : 0, rumo));
    this.amolece(); this.gira.forEach(q => { q.rotation.y = this.t * 1.6; }); this.flutua.forEach(q => { q.position.y = .12 + Math.sin(this.t * 1.7) * .03; });
    this.clarao = Math.max(0, this.clarao - dt * 7); for (const n in this.m) if (!SEM_TINTA.has(n)) { this.m[n].emissive.set(this.corClarao || '#ffffff'); this.m[n].emissiveIntensity = this.clarao * .17; }
    this.m.brilho.emissiveIntensity = 1.25 + (CALMO?.matches ? 0 : Math.sin(this.t * 3) * .3);
  }
  /* Dobra saia, cabelo, pluma e ponta do chapéu conforme o corpo anda e as pernas empurram. */
  amolece() {
    const A = this.anim, b = A.balanco, r = A.r; if (!this.moles.length || !r) return; const inv = r.qH.clone().invert(), pe = L => r['tor' + L].clone().sub(r.P).applyQuaternion(inv), E = pe('E'), D = pe('D'), chao = -(r.P.y - A.solo) + .012, no = !A.tomba;
    for (const { p, a, tipo } of this.moles) { const o = a.array; for (let k = 0; k < p.length; k += 3) { let x = p[k], y = p[k + 1], z = p[k + 2];
      if (tipo === 'saia') { const w = Math.max(0, Math.min(1.1, -y / .46)), q = w * Math.sqrt(w), e = Math.max(0, Math.min(1, .5 + x * 4)), ez = E.z * e + D.z * (1 - e), ex = (E.x - .09) * e + (D.x + .09) * (1 - e); x += (b.x + ex * .75) * q; z += (b.z + (z > 0 ? Math.max(ez * .95, ez * .35) : Math.min(ez * .95, ez * .35))) * q; if (no && y < chao) { const f = 1 + (chao - y) * 1.1; x *= f; z *= f; y = chao + (y - chao) * .06; } }
      else { const w = tipo === 'cabelo' ? Math.max(0, (.17 - y) / .37) : tipo === 'pluma' ? Math.max(0, (y - .24) / .16) : Math.max(0, (y - .3) / .4), q = Math.min(1.5, w * w) * (tipo === 'ponta' ? .9 : .55); x += b.x * q; z += b.z * q; }
      o[k] = x; o[k + 1] = y; o[k + 2] = z; } a.needsUpdate = true; }
  }
  ponto(nome = 'arma', p = [0, 0, 0]) { this.grupo.updateMatrixWorld(true); if (nome === 'chicote') return this.chicote.p.at(-1).clone(); return (nome === 'ponta' ? this.ponta || this.arma || this.J.maoD : nome === 'arma' ? this.arma || this.J.maoD : this.J[nome]).localToWorld(V(...p)); }
}

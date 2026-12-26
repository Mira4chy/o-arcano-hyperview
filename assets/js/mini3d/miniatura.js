/* Miniaturas do Arcano: personagem feito de peças trocáveis.
   Uma skin é só um objeto { classe, pecas, cores, efeito }: dá para guardar no banco como JSON. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { Animador } from './animacao.js';
import { Capa } from './tecido.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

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
  const gs = [], sai = []; J.raiz.traverse(x => { if (!x.isMesh || x.userData.visto) return; x.userData.visto = true; if (Array.isArray(x.material)) return; if (!gs.includes(x.parent)) gs.push(x.parent); if (!x.userData.vivo) sai.push(x); });
  const L = PACOTE?.[chave]; if (!L) return; sai.forEach(x => { x.removeFromParent(); x.geometry.dispose(); }); return L.map(q => { const x = poe(gs[q.g], q.geo, m[q.m]); x.userData.visto = true; x.userData.canal = q.m; return x; });
}
export const CANAIS = { pano: 'Tecido', pano2: 'Tecido 2', metal: 'Metal', couro: 'Couro', detalhe: 'Detalhe', cabelo: 'Cabelo', brilho: 'Brilho' };
const FIXAS = { olho: '#f4efe6', escuro: '#17101f', osso: '#efe2c4', madeira: '#7a4a2c', base: '#2c2340', papel: '#f0e4c8' };
export function materiais(cores) {
  const m = {};
  const toon = (c, d) => new T.MeshToonMaterial({ color: c, gradientMap: rampa, side: d ? T.DoubleSide : T.FrontSide });
  for (const k of ['pano', 'pano2', 'couro', 'cabelo']) m[k] = toon(cores[k], true);
  m.metal = new T.MeshStandardMaterial({ color: cores.metal, metalness: .72, roughness: .34 });
  m.detalhe = new T.MeshStandardMaterial({ color: cores.detalhe, metalness: .55, roughness: .38 });
  m.brilho = new T.MeshStandardMaterial({ color: cores.brilho, emissive: cores.brilho, emissiveIntensity: 1.7, roughness: .3 });
  for (const k in FIXAS) m[k] = toon(FIXAS[k], k === 'papel');
  for (const k in m) { m[k].name = k; if (k !== 'brilho') { m[k].vertexColors = true; m[k].color.multiplyScalar(1.2); } }
  return m;
}

/* ── Formas ── */
const tinta = (m, cor) => { m.color.set(cor); if (m.vertexColors) m.color.multiplyScalar(1.2); };
const poe = (pai, geo, mat, p, r, s) => { if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(.82), 3)); const x = new T.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; if (p) x.position.set(...p); if (r) x.rotation.set(...r); if (s) typeof s === 'number' ? x.scale.setScalar(s) : x.scale.set(...s); pai.add(x); return x; };
const caixa = (w, h, d, r = .015) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const bola = (r, a = 18, b = 14, ...k) => new T.SphereGeometry(r, a, b, ...k);
const cil = (a, b, h, n = 14, aberto) => new T.CylinderGeometry(a, b, h, n, 1, !!aberto);
const aro = (r, e, n = 28, arco = PI * 2) => new T.TorusGeometry(r, e, 8, n, arco);
const tubo = (pts, r, n = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7);
const placa = (pts, e = .02, b = .006) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }); g.translate(0, 0, -e / 2); return g; };
const casca = (r, abre = .55, a = 20, b = 12) => bola(r, a, b, 0, PI * 2, 0, PI * abre);
/* Torno com dobras de pano: perfil de [raio, altura], de cima para baixo. */
function saia(perfil, { n = 48, dobras = 9, amp = .02, a0 = 0, a1 = PI * 2, achata = 1 } = {}) {
  const p = [], ix = [], L = perfil.length;
  for (let j = 0; j < L; j++) for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, r = perfil[j][0] + amp * (j / (L - 1)) * Math.cos(a * dobras); p.push(Math.sin(a) * r, perfil[j][1], Math.cos(a) * r * achata); }
  for (let j = 0; j < L - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* ── Esqueleto: juntas simples. O personagem olha para +Z; E é a esquerda dele (+X). ── */
export function esqueleto() {
  const J = {}, j = (n, pai, x, y, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.name = n; pai && pai.add(g); J[n] = g; return g; };
  j('raiz', null, 0, 0); j('quadril', J.raiz, 0, .56); j('cintura', J.quadril, 0, .06); j('peito', J.cintura, 0, .13); j('cabeca', J.peito, 0, .27);
  for (const [L, s] of [['E', 1], ['D', -1]]) {
    j('braco' + L, J.peito, s * .205, .185); j('ante' + L, J['braco' + L], 0, -.19); j('mao' + L, J['ante' + L], 0, -.18);
    j('coxa' + L, J.quadril, s * .09, -.03); j('canela' + L, J['coxa' + L], 0, -.235); j('pe' + L, J['canela' + L], 0, -.225);
  }
  return J;
}

/* ── Corpo que toda miniatura tem ── */
export function corpo(J, m) {
  poe(J.quadril, caixa(.25, .15, .18, .05), m.pano2);
  poe(J.cintura, cil(.115, .12, .16), m.pano2, [0, .05, 0], null, [1, 1, .78]);
  poe(J.peito, caixa(.32, .28, .21, .08), m.pano2, [0, .08, 0]);
  poe(J.peito, cil(.055, .065, .1), m.pano2, [0, .25, 0]);
  /* Regra da casa: ninguém mostra o rosto. A cabeça é uma sombra com dois olhos acesos. */
  poe(J.cabeca, bola(.133, 22, 18), m.escuro, [0, .13, 0], null, [.93, 1.05, .97]); olhos(J.cabeca, m, .131, .126);
  for (const [L, s] of [['E', 1], ['D', -1]]) {
    poe(J['braco' + L], new T.CapsuleGeometry(.056, .13, 5, 12), m.pano2, [0, -.09, 0]);
    poe(J['ante' + L], new T.CapsuleGeometry(.048, .11, 5, 12), m.pano2, [0, -.08, 0]);
    const h = J['mao' + L]; poe(h, caixa(.075, .085, .085, .028), m.couro, [0, -.035, 0]); poe(h, caixa(.03, .05, .035, .012), m.couro, [-s * .035, -.025, .035]);
    poe(J['coxa' + L], new T.CapsuleGeometry(.072, .15, 5, 12), m.pano2, [0, -.11, 0]);
    poe(J['canela' + L], new T.CapsuleGeometry(.056, .13, 5, 12), m.couro, [0, -.1, 0]);
    const p = J['pe' + L]; poe(p, caixa(.105, .075, .2, .03), m.couro, [0, -.03, .035]); poe(p, caixa(.11, .022, .21, .008), m.escuro, [0, -.062, .035]);
  }
}
function olhos(c, m, y, z, k = 1) { for (const s of [1, -1]) poe(c, caixa(.036 * k, .015 * k, .016, .006), m.brilho, [s * .046, y, z], [0, s * .3, s * .22]); }
const lados = f => { f('E', 1); f('D', -1); };
const cinto = (J, m, y = 0) => { poe(J.cintura, cil(.142, .146, .045, 22), m.couro, [0, y - .02, 0], null, [1, 1, .8]); poe(J.cintura, caixa(.06, .055, .025, .01), m.detalhe, [0, y - .02, .118]); poe(J.cintura, caixa(.026, .024, .03, .004), m.escuro, [0, y - .02, .122]); };
const bolsa = (J, m, x, z, r = 0) => { const g = new T.Group(); g.position.set(x, -.075, z); g.rotation.y = r; J.cintura.add(g); poe(g, caixa(.075, .08, .05, .018), m.couro); poe(g, caixa(.08, .035, .056, .012), m.couro, [0, .028, 0]); poe(g, bola(.01, 8, 6), m.detalhe, [0, .01, .03]); };

/* ── Peças ── */
export const PECAS = {
  cabeca: {
    elmo: ['Elmo fechado', (J, m) => { const c = J.cabeca;
      poe(c, casca(.168, .52, 24, 14), m.metal, [0, .15, 0], null, [.95, 1.08, 1.02]); poe(c, cil(.16, .135, .15, 24), m.metal, [0, .075, 0], null, [.95, 1, 1.02]);
      poe(c, caixa(.245, .035, .06, .01), m.escuro, [0, .135, .135]); olhos(c, m, .135, .163, .9); poe(c, aro(.165, .013, 30), m.detalhe, [0, .165, 0], [PI / 2, 0, 0], [.95, 1.02, 1]);
      poe(c, placa([[-.02, .2], [.02, .2], [.026, .02], [0, -.06], [-.026, .02]], .025), m.detalhe, [0, .105, .168], [-.05, 0, 0]);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) poe(c, caixa(.012, .05 - i * .008, .02, .004), m.escuro, [s * (.05 + i * .026), .06, .142 - i * .016], [0, s * .4, 0]);
      poe(c, aro(.138, .014, 28), m.detalhe, [0, .003, 0], [PI / 2, 0, 0], [.96, 1.02, 1]);
      for (let i = 0; i < 9; i++) { const a = -.55 + i * .3, r = .185 + Math.sin(i / 8 * PI) * .035; poe(c, caixa(.045, .1, .06, .02), m.pano, [0, .155 + Math.cos(a) * r, -Math.sin(a) * r], [-a, 0, 0]); } }],
    chifres: ['Elmo com chifres', (J, m) => { const c = J.cabeca;
      poe(c, casca(.17, .5, 24, 14), m.metal, [0, .15, 0], null, [.96, 1.02, 1.02]); poe(c, aro(.168, .02, 30), m.detalhe, [0, .152, 0], [PI / 2, 0, 0], [.96, 1.02, 1]);
      poe(c, caixa(.035, .3, .03, .01), m.detalhe, [0, .24, .1], [-.75, 0, 0]); poe(c, placa([[-.022, .06], [.022, .06], [.014, -.075], [-.014, -.075]], .02), m.metal, [0, .13, .165]);
      poe(c, cil(.163, .128, .165, 24), m.metal, [0, .07, 0], null, [.96, 1, 1.02]); poe(c, caixa(.24, .034, .05, .01), m.escuro, [0, .125, .142]); olhos(c, m, .125, .166, .9);
      poe(c, saia([[.136, .02], [.168, -.03], [.19, -.085]], { dobras: 9, amp: .008 }), m.metal); poe(c, aro(.131, .012, 26), m.detalhe, [0, -.01, 0], [PI / 2, 0, 0]); for (let i = -2; i < 3; i++) poe(c, caixa(.011, .055, .02, .004), m.escuro, [Math.sin(i * .28) * .14, .055, Math.cos(i * .28) * .142], [0, i * .28, 0]);
      for (const s of [1, -1]) {
        const cv = new T.CatmullRomCurve3([V(s * .14, .2, 0), V(s * .25, .22, .01), V(s * .3, .32, .03), V(s * .265, .43, .06)]); for (let i = 0; i < 9; i++) { const a = cv.getPoint(i / 9), b = cv.getPoint((i + 1) / 9), d = b.clone().sub(a), x = poe(c, cil(.042 * (1 - (i + 1) / 9.4), .042 * (1 - i / 9.4), d.length() * 1.15, 10), m.osso, a.add(b).multiplyScalar(.5).toArray()); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
        poe(c, cil(.05, .055, .035, 14), m.detalhe, [s * .155, .2, 0], [0, 0, s * -1.4]); } }],
    capuz: ['Capuz', (J, m) => { const c = J.cabeca;
      poe(c, bola(.178, 26, 18, PI / 2 + .74, PI * 2 - 1.48, 0, PI * .78), m.pano, [0, .135, -.012], null, [1, 1.08, 1.06]);
      const bo = [[-.112, .02, .118], [-.137, .12, .115], [-.1, .235, .115], [0, .285, .125], [.1, .235, .115], [.137, .12, .115], [.112, .02, .118]]; poe(c, tubo(bo, .02, 30), m.pano); poe(c, tubo(bo.map(p => [p[0] * .96, p[1] - .004, p[2] + .016]), .008, 30), m.detalhe);
      poe(c, new T.ConeGeometry(.085, .2, 14), m.pano, [0, .235, -.155], [-2.1, 0, 0]); poe(c, bola(.128, 18, 12), m.escuro, [0, .14, -.02]);
      poe(J.peito, saia([[.075, .285], [.17, .235], [.235, .15], [.25, .1]], { dobras: 7, amp: .016, achata: .78 }), m.pano); poe(J.peito, bola(.026, 12, 10), m.detalhe, [0, .19, .185]); poe(J.peito, bola(.013, 10, 8), m.brilho, [0, .19, .208]);
      poe(c, saia([[.128, .085], [.136, .03], [.1, -.03]], { a0: -1.15, a1: 1.15, n: 20, amp: .006 }), m.pano2, [0, 0, .014]); }],
    chapeu: ['Chapéu de mago', (J, m) => { const c = new T.Group(); c.rotation.x = -.3; c.position.set(0, .012, .012); J.cabeca.add(c);
      poe(c, saia([[.12, .225], [.22, .215], [.3, .19], [.325, .165]], { dobras: 3, amp: .035, n: 60 }), m.pano); poe(c, saia([[.32, .167], [.335, .155]], { dobras: 3, amp: .035, n: 60 }), m.detalhe);
      let y = .21, z = 0, x = 0, r = .15, a = 0; for (let i = 0; i < 9; i++) { const h = .06, r2 = r * .84; const s = poe(c, cil(r2, r, h * 1.25, 20), m.pano, [x, y + h / 2, z], [-a, 0, a * .35]); void s; y += Math.cos(a) * h; z -= Math.sin(a) * h; x -= Math.sin(a * .35) * h; a += .14; r = r2; }
      poe(c, bola(.028, 12, 10), m.detalhe, [x, y, z]); poe(c, cil(.146, .156, .045, 24), m.pano2, [0, .245, 0]); poe(c, caixa(.055, .055, .02, .01), m.detalhe, [0, .247, .152]); poe(c, new T.OctahedronGeometry(.02), m.brilho, [0, .247, .167]);
      cabeloLongo(J.cabeca, m); poe(J.cabeca, saia([[.108, .075], [.142, .03], [.158, -.05]], { dobras: 7, amp: .012 }), m.pano2); }],
    mascara: ['Viseira lisa', (J, m) => { const c = J.cabeca; cabeloLongo(c, m); poe(c, casca(.15, .5), m.cabelo, [0, .15, -.012], [-.22, 0, 0]);
      /* Placa inteira com um só risco de luz: não tem olho, nariz nem boca. */
      const faixa = (r, l, t0, t1, mat) => poe(c, bola(r, 28, 6, PI / 2 - l / 2, l, PI * t0, PI * (t1 - t0)), mat, [0, .128, .004], null, [.92, 1.1, .98]);
      faixa(.147, 2.5, .2, .94, m.metal); faixa(.1505, 2.2, .425, .515, m.escuro); faixa(.1525, 1.9, .457, .483, m.brilho); faixa(.151, 2.45, .405, .425, m.detalhe); faixa(.151, 2.45, .515, .535, m.detalhe);
      poe(c, tubo([[0, .1, .151], [0, .05, .143], [0, .005, .118]], .0075, 12), m.detalhe); }],
    coroa: ['Coroa com véu', (J, m) => { const c = J.cabeca; cabeloLongo(c, m); poe(c, casca(.15, .5), m.cabelo, [0, .15, -.012], [-.22, 0, 0]);
      poe(c, saia([[.144, .205], [.156, .12], [.162, .03], [.172, -.08]], { a0: -1.35, a1: 1.35, n: 30, dobras: 11, amp: .012 }), m.pano2); poe(c, saia([[.171, -.075], [.174, -.095]], { a0: -1.35, a1: 1.35, n: 30, dobras: 11, amp: .012 }), m.detalhe); poe(c, new T.OctahedronGeometry(.026), m.brilho, [0, .12, .168], null, [1, 1.6, .5]);
      poe(c, cil(.158, .154, .035, 26, true), m.detalhe, [0, .2, 0], [-.1, 0, 0]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; poe(c, new T.ConeGeometry(.018, i % 3 ? .06 : .11, 6), m.detalhe, [Math.sin(a) * .15, .24, Math.cos(a) * .15], [Math.cos(a) * .15, 0, -Math.sin(a) * .15]); } for (const a of [0, 2.09, 4.19]) poe(c, new T.OctahedronGeometry(.02), m.brilho, [Math.sin(a) * .16, .205, Math.cos(a) * .16]); }],
    simples: ['Chapéu de ferro', (J, m) => { const c = J.cabeca; poe(c, casca(.158, .5, 24, 14), m.metal, [0, .165, 0], null, [.97, .92, 1.02]); poe(c, saia([[.15, .172], [.2, .155], [.245, .128], [.247, .118], [.2, .14], [.145, .158]], { dobras: 0, amp: 0, n: 40 }), m.metal); poe(c, aro(.157, .009, 28), m.couro, [0, .182, 0], [PI / 2, 0, 0]);
      poe(c, saia([[.118, .095], [.15, .04], [.158, -.03], [.13, -.07]], { dobras: 6, amp: .01 }), m.pano); poe(J.peito, saia([[.09, .27], [.15, .235], [.19, .18]], { dobras: 6, amp: .012, achata: .82 }), m.pano); }],
    galhada: ['Capuz com galhada', (J, m, mini) => { PECAS.cabeca.capuz[1](J, m, mini); const c = J.cabeca; for (const s of [1, -1]) { poe(c, tubo([[s * .08, .27, .02], [s * .15, .37, -.02], [s * .23, .46, -.05], [s * .24, .6, -.02], [s * .19, .7, .04]], .019, 26), m.osso); poe(c, tubo([[s * .15, .37, -.02], [s * .13, .46, .05], [s * .14, .53, .08]], .013, 12), m.osso); poe(c, tubo([[s * .235, .48, -.05], [s * .32, .53, -.03], [s * .345, .61, .01]], .013, 12), m.osso); poe(c, tubo([[s * .24, .59, -.02], [s * .29, .66, 0], [s * .29, .72, .03]], .01, 10), m.osso); poe(c, new T.OctahedronGeometry(.022), m.brilho, [s * .2, .4, -.01], null, [1, 1.6, 1]); } poe(c, tubo([[-.12, .255, .1], [0, .3, .135], [.12, .255, .1]], .012, 16), m.detalhe); poe(c, new T.OctahedronGeometry(.028), m.brilho, [0, .3, .145], null, [1, 1.5, .6]); }],
    halo: ['Véu com auréola', (J, m, mini) => { PECAS.cabeca.coroa[1](J, m, mini); const g = new T.Group(); g.position.set(0, .2, -.17); g.rotation.x = -.12; J.cabeca.add(g); const h = new T.Group(); g.add(h); mini.halo = h; poe(h, aro(.25, .012, 44), m.detalhe); poe(h, aro(.2, .006, 40), m.brilho); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, l = i % 3 ? .07 : .15; poe(h, placa([[-.012, 0], [.012, 0], [0, l]], .01, .003), m.detalhe, [Math.sin(a) * .255, Math.cos(a) * .255, 0], [0, 0, -a]); if (!(i % 3)) poe(h, new T.OctahedronGeometry(.02), m.brilho, [Math.sin(a) * .2, Math.cos(a) * .2, .01]); } }],
  },
  torso: {
    acolchoado: ['Gibão acolchoado', (J, m) => { const p = J.peito; poe(p, caixa(.335, .3, .225, .09), m.pano, [0, .075, 0]); poe(J.cintura, cil(.135, .135, .2, 24), m.pano, [0, .06, 0], null, [1, 1, .84]); [-.1, -.05, 0, .05, .1].forEach(x => poe(p, tubo([[x * .9, .2, .1], [x, .08, .118], [x, -.05, .112]], .02, 10), m.pano)); poe(J.quadril, saia([[.13, .07], [.16, -.04], [.18, -.15]], { dobras: 10, amp: .012, achata: .86 }), m.pano); poe(p, aro(.085, .02, 22), m.pano2, [0, .23, .005], [PI / 2 - .1, 0, 0]); cinto(J, m); lados(L => bracal(J, m, L, m.couro)); }],
    placas: ['Couraça', (J, m) => { const p = J.peito;
      poe(p, bola(.2, 24, 18), m.metal, [0, .09, .012], null, [.95, .92, .68]); poe(p, placa([[-.012, .16], [.012, .16], [.018, -.14], [0, -.17], [-.018, -.14]], .02), m.detalhe, [0, .08, .147]);
      poe(p, aro(.1, .018, 24), m.detalhe, [0, .238, .0], [PI / 2, 0, 0], [1.05, .85, 1]);
      for (const s of [1, -1]) { poe(p, tubo([[s * .03, .15, .15], [s * .1, .17, .135], [s * .155, .1, .1]], .009, 12), m.detalhe); poe(p, bola(.012, 8, 6), m.detalhe, [s * .07, .03, .146]); }
      poe(p, new T.OctahedronGeometry(.03), m.brilho, [0, .135, .162], null, [1, 1.3, .6]);
      [0, 1].forEach(i => poe(J.cintura, cil(.15 - i * .004, .155 - i * .004, .05, 24), m.metal, [0, .075 - i * .045, 0], null, [1, 1, .78])); cinto(J, m); }],
    gibao: ['Gibão de couro', (J, m) => { const p = J.peito;
      poe(p, caixa(.335, .3, .225, .085), m.couro, [0, .075, 0]); poe(p, caixa(.1, .27, .02, .01), m.pano, [0, .08, .112]);
      for (let i = 0; i < 4; i++) { poe(p, caixa(.13, .012, .014, .004), m.detalhe, [0, .165 - i * .055, .125], [0, 0, i % 2 ? .22 : -.22]); }
      poe(p, tubo([[.15, .21, .06], [.05, .1, .125], [-.08, -.02, .12], [-.15, -.08, .05]], .016, 20), m.pano2); poe(p, caixa(.045, .045, .02, .01), m.detalhe, [.035, .085, .135], [0, 0, .75]);
      cinto(J, m); bolsa(J, m, .12, .07, .7); bolsa(J, m, -.14, .02, -1.2); }],
    tunica: ['Túnica', (J, m) => { const p = J.peito;
      poe(p, caixa(.33, .3, .22, .09), m.pano, [0, .075, 0]); poe(J.cintura, cil(.13, .128, .2, 24), m.pano, [0, .06, 0], null, [1, 1, .84]);
      for (const s of [1, -1]) { poe(p, tubo([[s * .055, .23, .06], [s * .06, .12, .118], [s * .05, -.05, .118]], .022, 16), m.pano2, null, null, [1, 1, 1]); poe(p, tubo([[s * .08, .22, .06], [s * .086, .12, .116], [s * .074, -.05, .116]], .007, 16), m.detalhe); }
      poe(p, aro(.085, .02, 22), m.pano2, [0, .232, .005], [PI / 2 - .15, 0, 0]); poe(p, bola(.034, 14, 12), m.detalhe, [0, .13, .13], null, [1, 1, .5]); poe(p, new T.OctahedronGeometry(.024), m.brilho, [0, .13, .15]);
      cinto(J, m); poe(J.cintura, tubo([[.07, -.03, .12], [.09, -.14, .15], [.075, -.24, .17]], .011, 12), m.detalhe); poe(J.cintura, new T.ConeGeometry(.02, .05, 8), m.detalhe, [.075, -.26, .17]); }],
  },
  ombros: {
    nada: ['Sem ombreira', () => { }],
    camadas: ['Ombreiras em camadas', (J, m) => lados((L, s) => { const b = J['braco' + L]; [0, 1, 2].forEach(i => { const g = new T.Group(); g.position.set(s * (.012 + i * .012), .035 - i * .048, 0); g.rotation.z = s * (-.32 + i * .12); b.add(g); poe(g, casca(.105 - i * .008, .5, 20, 10), m.metal, null, null, [1, .72, 1.02]); poe(g, aro(.105 - i * .008, .009, 24), m.detalhe, null, [PI / 2, 0, 0], [1, 1.02, 1]); }); poe(b, new T.ConeGeometry(.022, .09, 8), m.detalhe, [s * .075, .11, 0], [0, 0, s * -.6]); bracal(J, m, L, m.metal); })],
    espinhos: ['Ombreiras com espinhos', (J, m) => lados((L, s) => { const b = J['braco' + L]; poe(b, casca(.12, .56, 20, 12), m.metal, [s * .015, .01, 0], [0, 0, s * -.3], [1, .85, 1.05]); poe(b, aro(.118, .012, 24), m.couro, [s * .008, -.012, 0], [PI / 2, s * .3, 0]); [[.02, .13, 0, -.1], [.1, .1, .02, -.8], [.05, .1, -.08, -.4]].forEach(([x, y, z, r]) => poe(b, new T.ConeGeometry(.026, .11, 8), m.osso, [s * x, y, z], [z * -6, 0, s * r])); bracal(J, m, L, m.metal); })],
    couro: ['Ombreira de couro', (J, m) => { [0, 1].forEach(i => poe(J.bracoE, casca(.1 - i * .006, .5, 18, 10), m.couro, [.012 + i * .012, .03 - i * .05, 0], [0, 0, -.35 + i * .1], [1, .75, 1])); [-.05, 0, .05].forEach(z => poe(J.bracoE, bola(.011, 8, 6), m.detalhe, [.09, .04, z])); lados(L => bracal(J, m, L, m.couro)); }],
    mangas: ['Mangas largas', (J, m) => lados(L => { poe(J['ante' + L], saia([[.055, .03], [.07, -.05], [.1, -.13], [.115, -.17]], { dobras: 5, amp: .014 }), m.pano); poe(J['ante' + L], saia([[.113, -.165], [.117, -.185]], { dobras: 5, amp: .014 }), m.detalhe); poe(J['braco' + L], new T.CapsuleGeometry(.068, .12, 5, 12), m.pano, [0, -.09, 0]); })],
  },
  pernas: {
    calca: ['Calça e botas', (J, m) => { lados(L => { const c = J['canela' + L]; poe(c, cil(.072, .062, .055, 16), m.couro, [0, -.035, 0]); [-.09, -.14].forEach((y, i) => poe(c, caixa(.125 - i * .008, .02, .125 - i * .008, .008), m.pano2, [0, y, 0], [0, 0, i ? .12 : -.12])); }); }],
    faldas: ['Faldas e grevas', (J, m) => { [-2, -1, 0, 1, 2].forEach(i => { const a = i * .62; poe(J.quadril, placa([[-.05, .07], [.05, .07], [.056, -.08], [0, -.115], [-.056, -.08]], .016), m.metal, [Math.sin(a) * .152, -.02, Math.cos(a) * .125], [-.22, a, 0]); poe(J.quadril, caixa(.09, .012, .02, .004), m.detalhe, [Math.sin(a) * .163, -.055, Math.cos(a) * .138], [-.22, a, 0]); });
      poe(J.quadril, saia([[.125, .02], [.16, -.1], [.175, -.2]], { a0: 1.7, a1: PI * 2 - 1.7, dobras: 8, amp: .014, n: 26, achata: .85 }), m.pano);
      lados(L => { const c = J['canela' + L]; poe(c, cil(.066, .056, .19, 16), m.metal, [0, -.12, .006]); poe(c, bola(.062, 14, 10), m.metal, [0, .005, .022], null, [1, .9, .9]); poe(c, aro(.066, .009, 18), m.detalhe, [0, -.03, .006], [PI / 2, 0, 0]); poe(J['pe' + L], caixa(.112, .06, .13, .025), m.metal, [0, -.018, .06]); }); }],
    tiras: ['Saiote de tiras', (J, m) => { for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; poe(J.quadril, placa([[-.034, .05], [.034, .05], [.036, -.13], [0, -.16], [-.036, -.13]], .012, .004), i % 2 ? m.couro : m.pano, [Math.sin(a) * .15, -.02, Math.cos(a) * .122], [-.16, a, 0], 1); poe(J.quadril, bola(.009, 8, 6), m.detalhe, [Math.sin(a) * .168, -.11, Math.cos(a) * .14]); }
      lados(L => { const c = J['canela' + L]; poe(c, cil(.074, .064, .05, 16), m.couro, [0, -.02, 0]); [-.07, -.13].forEach(y => poe(c, aro(.06, .009, 16), m.detalhe, [0, y, 0], [PI / 2, 0, 0])); }); }],
    robe: ['Robe longo', (J, m) => { poe(J.quadril, saia([[.118, .15], [.137, .07], [.165, -.08], [.2, -.24], [.245, -.39], [.262, -.45]], { a0: .16, a1: PI * 2 - .16, dobras: 9, amp: .024, n: 72, achata: .92 }), m.pano); poe(J.quadril, saia([[.259, -.44], [.268, -.475]], { a0: .16, a1: PI * 2 - .16, dobras: 9, amp: .024, n: 72, achata: .92 }), m.detalhe);
      poe(J.quadril, placa([[-.05, .06], [.05, .06], [.062, -.36], [0, -.42], [-.062, -.36]], .012, .004), m.pano2, [0, -.01, .152], [-.16, 0, 0]); poe(J.quadril, new T.OctahedronGeometry(.022), m.brilho, [0, -.3, .21], [-.16, 0, 0], [1, 1.5, .5]); }],
  },
  capa: {
    asas: ['Asas espectrais', (J, m, mini) => { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const g = new T.Group(); g.position.set(s * .07, .15 - i * .022, -.13); g.rotation.set(-.15, s * (.5 + i * .1), s * -(.35 + i * .42)); J.peito.add(g); mini.asas?.push({ g, i, s }); const l = .74 - i * .13; poe(g, placa([[-.02, 0], [.024, .03], [.058, l * .55], [.012, l], [-.03, l * .5]], .014, .004), m.detalhe); poe(g, placa([[-.006, .04], [.008, .05], [.022, l * .55], [.01, l * .86], [-.006, l * .5]], .028, .002), m.brilho); } poe(J.peito, new T.OctahedronGeometry(.05), m.detalhe, [0, .13, -.15], null, [1, 1.6, .6]); poe(J.peito, new T.OctahedronGeometry(.026), m.brilho, [0, .13, -.18], null, [1, 1.6, .7]); }],
    longa: ['Capa longa', (J, m, mini) => { mini.capa = capa(J, m, .72, 1); }],
    rasgada: ['Capa rasgada', (J, m, mini) => { mini.capa = capa(J, m, .7, 1, true); }],
    curta: ['Capa curta', (J, m, mini) => { mini.capa = capa(J, m, .42, .85); }],
    pele: ['Manto de pele', (J, m, mini) => { mini.capa = capa(J, m, .62, 1.05); for (let i = 0; i < 17; i++) { const a = 1.0 + i / 16 * (PI * 2 - 2); poe(J.peito, new T.IcosahedronGeometry(.058, 0), m.cabelo, [Math.sin(a) * .185, .2 + (i % 2) * .02, Math.cos(a) * .13 - .01], [i, i * 2, 0]); } }],
    nada: ['Sem capa', () => { }],
  },
  arma: {
    espada: ['Espada', (J, m, mini) => { const g = empunha(J, 'D', mini); lamina(g, m, .56, .04); guarda(g, m, .2); mini.fio = [.2, .61]; }, 1],
    lamina: ['Lâmina arcana', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, placa([[-.03, .05], [.03, .05], [.046, .4], [.09, .55], [0, .72], [-.03, .5], [-.045, .3]], .018), m.brilho); poe(g, placa([[-.014, .05], [.014, .05], [.018, .45], [0, .56], [-.018, .4]], .034), m.metal); guarda(g, m, .22); mini.fio = [.2, .72]; }, 1],
    machado: ['Machado', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, cil(.017, .02, .66, 10), m.madeira, [0, .2, 0]); const f = [[.01, .36], [.1, .3], [.2, .24], [.235, .4], [.2, .57], [.1, .5], [.01, .46]]; poe(g, placa(f, .026), m.metal); poe(g, placa(f.map(([x, y]) => [-x * .7, y * .8 + .085]), .026), m.metal); poe(g, cil(.034, .034, .15, 10), m.detalhe, [0, .41, 0]); poe(g, new T.OctahedronGeometry(.026), m.brilho, [0, .41, .035]); [0, 1, 2].forEach(i => poe(g, aro(.02, .006, 12), m.couro, [0, -.05 + i * .035, 0], [PI / 2, 0, 0])); mini.fio = [.26, .56]; }, 1],
    espadao: ['Espadão', (J, m, mini) => { const g = empunha(J, 'D', mini); lamina(g, m, .86, .06); guarda(g, m, .3); poe(g, cil(.02, .02, .2, 10), m.couro, [0, -.1, 0]); poe(g, bola(.034, 12, 10), m.detalhe, [0, -.21, 0]); mini.fio = [.3, .92]; }, 1],
    arco: ['Arco recurvo', (J, m, mini) => arco(J, m, mini, 0)],
    arcoRunico: ['Arco rúnico', (J, m, mini) => arco(J, m, mini, 1)],
    cajado: ['Cajado de cristal', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, cil(.017, .021, 1.05, 10), m.madeira, [0, .08, 0]); [-.32, .5].forEach(y => poe(g, cil(.026, .026, .05, 12), m.detalhe, [0, y, 0])); for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + .4, c = Math.cos(a), s = Math.sin(a); poe(g, tubo([[c * .02, .52, s * .02], [c * .1, .6, s * .1], [c * .105, .72, s * .105], [c * .035, .83, s * .035]], .012, 14), m.detalhe); } const k = poe(g, new T.OctahedronGeometry(.062), m.brilho, [0, .69, 0], null, [1, 1.7, 1]); k.userData.vivo = true; mini.gira.push(k); mini.ponta = k; mini.fio = [.4, .78]; }],
    lua: ['Cajado da lua', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, cil(.017, .021, 1.05, 10), m.metal, [0, .08, 0]); poe(g, cil(.026, .03, .06, 12), m.detalhe, [0, .57, 0]); const s = new T.Shape(); s.absarc(0, 0, .15, .9, PI * 2 + .55, false); s.absarc(.04, .025, .115, PI * 2 + .45, 1.05, true); const l = new T.ExtrudeGeometry(s, { depth: .028, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 26 }); poe(g, l, m.detalhe, [0, .74, -.014]); const k = poe(g, new T.IcosahedronGeometry(.055, 1), m.brilho, [.04, .765, 0]); k.userData.vivo = true; mini.gira.push(k); mini.ponta = k; mini.fio = [.5, .92]; }],
    ferro: ['Espada de ferro', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, placa([[-.034, .05], [.034, .05], [.03, .46], [0, .54], [-.03, .46]], .014, .007), m.metal); poe(g, caixa(.17, .028, .036, .01), m.metal, [0, .042, 0]); poe(g, cil(.017, .018, .12, 10), m.couro, [0, -.02, 0]); poe(g, bola(.025, 12, 10), m.metal, [0, -.088, 0]); mini.fio = [.2, .54]; }, 1],
    galho: ['Cajado de galho', (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, tubo([[0, -.42, 0], [.014, -.2, .006], [-.01, .1, 0], [.012, .35, -.008], [-.01, .52, 0], [-.06, .6, 0], [-.045, .7, 0], [.02, .72, 0]], .02, 34), m.madeira); poe(g, tubo([[0, .46, 0], [.05, .54, .01], [.062, .63, 0]], .012, 12), m.madeira); [0, 1, 2].forEach(i => poe(g, aro(.022, .006, 12), m.couro, [-.004, -.04 + i * .035, 0], [PI / 2, 0, 0])); const k = poe(g, new T.OctahedronGeometry(.036), m.brilho, [.005, .62, 0], null, [1, 1.3, 1]); k.userData.vivo = true; mini.gira.push(k); mini.ponta = k; mini.fio = [.4, .7]; }],
  },
  apoio: {
    rodela: ['Escudo de tábua', (J, m, mini) => { const g = presoNoBraco(J, mini); poe(g, cil(.17, .17, .026, 26), m.madeira, null, [PI / 2, 0, 0]); [-.085, 0, .085].forEach(x => poe(g, caixa(.006, .3 - Math.abs(x), .006, .002), m.escuro, [x, 0, .015])); poe(g, aro(.168, .014, 30), m.metal); poe(g, casca(.05, .5, 16, 10), m.metal, [0, 0, .01], [PI / 2, 0, 0]); }],
    escudo: ['Escudo', (J, m, mini) => escudo(J, m, mini, [[-.17, .2], [0, .235], [.17, .2], [.165, -.05], [.1, -.19], [0, -.28], [-.1, -.19], [-.165, -.05]])],
    broquel: ['Broquel', (J, m, mini) => { const g = presoNoBraco(J, mini); poe(g, cil(.185, .185, .03, 28), m.madeira, null, [PI / 2, 0, 0]); poe(g, aro(.182, .018, 32), m.metal); poe(g, casca(.065, .5, 16, 10), m.metal, [0, 0, .012], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; poe(g, bola(.013, 8, 6), m.detalhe, [Math.cos(a) * .14, Math.sin(a) * .14, .02]); } [0, PI / 2].forEach(r => poe(g, caixa(.33, .035, .02, .006), m.pano, [0, 0, .008], [0, 0, r + .4])); }],
    aljava: ['Aljava', (J, m) => { const g = new T.Group(); g.position.set(-.07, .1, -.17); g.rotation.set(-.12, 0, .5); J.peito.add(g); poe(g, cil(.06, .048, .36, 16), m.couro); [-.13, .12, .17].forEach(y => poe(g, aro(.056 + (y > 0 ? .005 : 0), .01, 18), m.detalhe, [0, y, 0], [PI / 2, 0, 0])); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = Math.cos(a) * .03, z = Math.sin(a) * .03; poe(g, cil(.006, .006, .2, 6), m.madeira, [x, .24, z]); [0, PI / 2].forEach(r => poe(g, caixa(.045, .075, .006, .002), i % 2 ? m.pano : m.osso, [x, .32, z], [0, r + a, 0])); } }],
    grimorio: ['Grimório flutuante', (J, m, mini) => { const g = new T.Group(); g.position.set(.31, .12, .26); J.peito.add(g); g.rotation.set(.7, -.45, 0); for (const s of [1, -1]) { const p = new T.Group(); p.rotation.z = s * .22; g.add(p); poe(p, caixa(.15, .016, .2, .006), m.pano2, [s * .078, 0, 0]); poe(p, caixa(.135, .028, .185, .008), m.papel, [s * .072, .02, 0]); [0, 1, 2, 3].forEach(i => poe(p, caixa(.09, .004, .01, .001), i ? m.escuro : m.brilho, [s * .072, .036, -.06 + i * .035])); } mini.flutua.push(g); }],
    nada: ['Nada', () => { }],
  },
};
function cabeloLongo(c, m) { poe(c, saia([[.142, .2], [.158, .1], [.155, -.02], [.13, -.13], [.1, -.2]], { a0: 1.15, a1: PI * 2 - 1.15, dobras: 11, amp: .014, n: 34 }), m.cabelo, [0, 0, -.004]); }
function bracal(J, m, L, mt) { const a = J['ante' + L]; poe(a, cil(.066, .054, .125, 16), mt, [0, -.095, 0]); poe(a, aro(.066, .009, 18), m.detalhe, [0, -.036, 0], [PI / 2, 0, 0]); poe(a, aro(.055, .008, 18), m.detalhe, [0, -.156, 0], [PI / 2, 0, 0]); if (mt === m.metal) poe(J['mao' + L], caixa(.09, .06, .095, .02), m.metal, [0, -.015, .004]); }
function empunha(J, L, mini) { const g = new T.Group(); g.position.set(0, -.04, .005); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0))); J['mao' + L].add(g); mini.arma = g; return g; }
function lamina(g, m, l, w) { const e = .05; poe(g, placa([[-w, e], [w, e], [w * .82, l * .82 + e], [0, l + e], [-w * .82, l * .82 + e]], .012, .008), m.metal); poe(g, caixa(w * .45, l * .62, .034, .006), m.detalhe, [0, l * .36 + e, 0]); poe(g, caixa(w * .2, l * .5, .04, .003), m.brilho, [0, l * .34 + e, 0]); }
function guarda(g, m, w) { poe(g, tubo([[-w / 2, .075, 0], [-w / 3, .045, 0], [0, .038, 0], [w / 3, .045, 0], [w / 2, .075, 0]], .017, 18), m.detalhe); poe(g, new T.OctahedronGeometry(.026), m.brilho, [0, .045, .018], null, [1, 1, .7]); poe(g, cil(.017, .019, .12, 10), m.couro, [0, -.02, 0]); poe(g, bola(.027, 12, 10), m.detalhe, [0, -.09, 0]); }
function presoNoBraco(J, mini) { if (mini) mini.temEscudo = true; const g = new T.Group(); g.position.set(.075, -.1, .015); g.rotation.set(0, PI / 2 - .25, 0); J.anteE.add(g); return g; }
function escudo(J, m, mini, f) { const g = presoNoBraco(J, mini); poe(g, placa(f, .022), m.metal, [0, 0, 0]); poe(g, placa(f.map(([x, y]) => [x * .84, y * .85]), .03), m.pano, [0, 0, .006]); poe(g, caixa(.022, .4, .02, .006), m.detalhe, [0, -.02, .03]); poe(g, caixa(.28, .022, .02, .006), m.detalhe, [0, .06, .03]); poe(g, bola(.042, 16, 12), m.detalhe, [0, .06, .032], null, [1, 1, .7]); poe(g, new T.OctahedronGeometry(.025), m.brilho, [0, .06, .066], null, [1, 1.3, .6]); f.forEach(([x, y]) => poe(g, bola(.011, 8, 6), m.detalhe, [x * .92, y * .92, .02])); }
function arco(J, m, mini, runa) {
  const g = new T.Group(); g.position.set(0, -.04, .01); g.rotation.x = PI / 2; J.maoE.add(g); mini.arma = g; mini.ehArco = true;
  const p = []; for (let i = 0; i <= 24; i++) { const t = (i / 24 - .5) * 2, a = Math.abs(t); p.push([0, t * .47, .02 - .19 * a * a + .16 * Math.pow(a, 7)]); }
  poe(g, tubo(p, .017, 44), runa ? m.metal : m.madeira); poe(g, tubo(p.slice(9, 16), .025, 10), m.couro); [5, 19].forEach(i => poe(g, bola(.026, 12, 10), m.detalhe, p[i])); [0, 24].forEach(i => poe(g, bola(.022, 10, 8), m.detalhe, p[i]));
  if (runa) { [3, 7, 17, 21].forEach(i => poe(g, new T.OctahedronGeometry(.026), m.brilho, [p[i][0], p[i][1], p[i][2] + .015], null, [.7, 1.5, .7])); for (const s of [1, -1]) poe(g, placa([[0, 0], [.05, .04], [.1, .14], [.03, .1]], .012), m.detalhe, [0, s * .2, .02], [s > 0 ? 0 : PI, -PI / 2, 0]); }
  mini.tips = [V(...p[0]), V(...p[24])]; 
  mini.cordas = [0, 1].map(() => { const c = poe(g, cil(.0045, .0045, 1, 5), m.osso); c.castShadow = false; c.userData.vivo = true; return c; });
  const f = new T.Group(); g.add(f); mini.flecha = f; flecha(f, m);
}
export function flecha(f, m) { poe(f, cil(.008, .008, .56, 6), m.madeira, [0, 0, .28], [PI / 2, 0, 0]); poe(f, new T.ConeGeometry(.024, .085, 6), m.metal, [0, 0, .59], [PI / 2, 0, 0]); [0, 1, 2].forEach(i => poe(f, placa([[0, 0], [.04, -.02], [.04, .06], [0, .1]], .004, .001), m.pano, [0, 0, .02], [PI / 2, i * 2.09, 0])); }

/* Capa: o pano se move sozinho (tecido.js); aqui só entram a malha e os fechos. */
function capa(J, m, comp, larg, rasgo) {
  const c = new Capa({ comp, larg, rasgo }), x = poe(J.peito, c.geo, [m.pano, m.detalhe]); x.userData.vivo = true; x.frustumCulled = false;
  poe(J.peito, tubo([[-.15, .225, .06], [-.05, .235, .112], [.05, .235, .112], [.15, .225, .06]], .012, 14), m.detalhe); for (const s of [1, -1]) poe(J.peito, bola(.03, 12, 10), m.detalhe, [s * .125, .225, .085]);
  return c;
}

/* Partes que balançam: escolhe, em cada peça, o que é pano solto, cabelo ou pluma. */
const MOLE = { robe: () => 'saia', tiras: () => 'saia', faldas: c => c === 'pano' && 'saia', calca: () => 0, elmo: c => c === 'pano' && 'pluma', chapeu: c => c === 'cabelo' ? 'cabelo' : c === 'pano' && 'ponta', mascara: c => c === 'cabelo' && 'cabelo', coroa: c => c === 'cabelo' && 'cabelo', halo: c => c === 'cabelo' && 'cabelo' };
const CALMO = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

/* ── A miniatura ── */
export class Miniatura {
  constructor(skin) { this.grupo = new T.Group(); this.t = Math.random() * 9; this.clarao = 0; this.anim = null; this.vestir(skin); }
  /* Troca a skin inteira. Trocar só cor usa pintar(), que não refaz as malhas. */
  vestir(skin) {
    this.skin = structuredClone(skin); this.grupo.traverse(x => x.geometry && !x.geometry.userData.pacote && x.geometry.dispose()); this.grupo.clear();
    Object.assign(this, { gira: [], flutua: [], asas: [], moles: [], capa: null, arma: null, ponta: null, fio: null, temEscudo: false, ehArco: false, halo: null, flecha: null, cordas: null, aura: null });
    this.m = materiais(this.skin.cores); const J = this.J = esqueleto(); corpo(J, this.m); refina(J, this.m, 'corpo.base');
    for (const s in this.skin.pecas) { const q = this.skin.pecas[s]; PECAS[s]?.[q]?.[1](J, this.m, this); (refina(J, this.m, s + '.' + q) || []).forEach(x => { const tipo = MOLE[q]?.(x.userData.canal); if (tipo && (tipo === 'saia' ? x.parent === J.quadril : true)) this.solta(x, tipo); }); }
    /* Debaixo do robe só aparecem os pés: as pernas furariam o pano ao andar. */
    if (this.skin.pecas.pernas === 'robe') for (const n of ['coxaE', 'coxaD', 'canelaE', 'canelaD']) J[n].children.forEach(x => { if (x.isMesh) x.visible = false; });
    this.corpo = new T.Group(); this.corpo.add(J.raiz); this.grupo.add(this.corpo);
    poe(this.grupo, cil(.37, .4, .07, 40), this.m.base, [0, .035, 0]); this.anel = poe(this.grupo, aro(.378, .022, 56), new T.MeshBasicMaterial({ color: this.skin.time || '#b79bff' }), [0, .066, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + (i * .071) % .2; poe(this.grupo, new T.DodecahedronGeometry(.02 + (i % 3) * .009, 0), this.m.base, [Math.cos(a) * r, .074, Math.sin(a) * r], [i, i, 0]); }
    if (this.skin.aura && !CALMO?.matches) this.poeAura(this.skin.aura);
    this.anim ? this.anim.troca() : this.anim = new Animador(this); this.anima(0);
  }
  solta(x, tipo) { const g = x.geometry, n = new T.BufferGeometry(), p = g.attributes.position; for (const k of ['normal', 'color']) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); n.setAttribute('position', new T.BufferAttribute(p.array.slice(), 3)); x.geometry = n; x.frustumCulled = false; this.moles.push({ p: p.array, a: n.attributes.position, tipo }); }
  pintar(canal, cor) { this.skin.cores[canal] = cor; const m = this.m[canal]; tinta(m, cor); if (canal === 'brilho') m.emissive.set(cor); }
  get golpes() { return this.anim.j.golpes; }
  get ocupado() { return !!this.anim.acao && this.anim.acao.clip !== this.anim.j.mania || !!this.anim.rota || this.anim.tomba; }
  golpe(i, op) { return this.anim.toca(this.golpes[i % this.golpes.length], op); }
  reage(nome, cor, op) { if (cor) { this.corClarao = cor; this.clarao = 1; } return this.anim.reage(nome, op); }
  comemora(op) { return this.anim.toca(this.anim.j.vitoria, op); }
  mania(op) { return this.anim.toca(this.anim.j.mania, op); }
  anda(pontos, fim, v) { this.anim.anda(pontos, fim, v); }
  anima(dt) {
    this.t += dt; const J = this.J, A = this.anim; A.anima(dt); this.asas.forEach(({ g, i, s }) => { const v = Math.min(1.4, Math.hypot(A.vel.x, A.vel.z)), b = Math.sin(this.t * 2.1 - i * .5) * .07; g.rotation.set(-.15 - v * .25, s * (.5 + i * .1 - v * .25 + b), s * -(.35 + i * .42 + b)); });
    this.grupo.updateMatrixWorld(true);
    if (this.ehArco) { const pr = A.x[A.onde.pr] > .5, nq = V(0, 0, -.17 - .24 * Math.min(1.1, A.x[A.onde.px])), treme = pr ? 0 : Math.sin(this.t * 95) * .03 * Math.exp(-(this.solto = (this.solto ?? 9) + dt) * 9); if (pr) this.solto = 0;
      this.cordas.forEach((c, i) => { const a = this.tips[i], B = pr ? nq : V(0, 0, a.z + treme), d = B.clone().sub(a); c.position.copy(a).addScaledVector(d, .5); c.scale.y = d.length(); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }); this.flecha.visible = pr; this.flecha.position.copy(nq); }
    if (this.capa) { const w = o => V().setFromMatrixPosition(o.matrixWorld), pe = w(J.peE).add(w(J.peD)).multiplyScalar(.5); this.capa.anima(dt, J.peito, [pe, w(J.quadril), V(0, .12, 0).applyMatrix4(J.peito.matrixWorld)], this.skin.pecas.pernas === 'robe' ? .27 : .15, A.tomba); }
    this.amolece();
    this.gira.forEach(x => { x.rotation.y = this.t * 1.6; }); this.flutua.forEach(x => { x.position.y = .12 + Math.sin(this.t * 1.7) * .03; }); if (this.halo) this.halo.rotation.z = this.t * .5;
    this.clarao = Math.max(0, this.clarao - dt * 7); for (const n in this.m) if (n !== 'brilho') { this.m[n].emissive.set(this.corClarao || '#ffffff'); this.m[n].emissiveIntensity = this.clarao * .17; }
    this.m.brilho.emissiveIntensity = 1.6 + Math.sin(this.t * 3) * .35 + (A.acao ? .8 : 0); this.aura?.passo(dt);
  }
  /* Dobra saia, cabelo, pluma e ponta do chapéu conforme o corpo anda e as pernas empurram. */
  amolece() {
    const A = this.anim, b = A.balanco, r = A.r; if (!this.moles.length || !r) return; const inv = r.qH.clone().invert(), pe = L => r['tor' + L].clone().sub(r.P).applyQuaternion(inv), E = pe('E'), D = pe('D'), chao = -(r.P.y - A.solo) + .012, no = !A.tomba;
    for (const { p, a, tipo } of this.moles) { const o = a.array; for (let k = 0; k < p.length; k += 3) { let x = p[k], y = p[k + 1], z = p[k + 2];
      if (tipo === 'saia') { const w = Math.max(0, Math.min(1.1, -y / .46)), q = w * Math.sqrt(w), e = Math.max(0, Math.min(1, .5 + x * 4)), ez = E.z * e + D.z * (1 - e), ex = (E.x - .09) * e + (D.x + .09) * (1 - e); x += (b.x + ex * .75) * q; z += (b.z + (z > 0 ? Math.max(ez * .95, ez * .35) : Math.min(ez * .95, ez * .35))) * q; if (no && y < chao) { const f = 1 + (chao - y) * 1.1; x *= f; z *= f; y = chao + (y - chao) * .06; } }
      else { const w = tipo === 'cabelo' ? Math.max(0, (.17 - y) / .37) : tipo === 'pluma' ? Math.max(0, (y - .24) / .16) : Math.max(0, (y - .3) / .4), q = Math.min(1.5, w * w) * (tipo === 'ponta' ? .9 : .55); x += b.x * q; z += b.z * q; }
      o[k] = x; o[k + 1] = y; o[k + 2] = z; } a.needsUpdate = true; }
  }
  /* Partículas em volta: só nas skins especiais. */
  poeAura(tipo) {
    const n = 16, o = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: new T.Color(this.skin.cores.brilho).multiplyScalar(1.6) }), n), d = new T.Object3D(), L = [...Array(n)].map((_, i) => ({ f: i / n, a: i * 2.4, r: .24 + (i * .137) % .2, v: .28 + (i * .071) % .22, s: .016 + (i % 3) * .006 })); o.layers.set(1); o.frustumCulled = false; o.userData.aura = true; this.corpo.add(o);
    this.aura = { o, passo: dt => { L.forEach((q, i) => { q.f = (q.f + dt * q.v * (tipo === 'estrela' ? .35 : .8)) % 1; const f = q.f; let a = q.a + this.t * (tipo === 'estrela' ? .9 : .3), y = tipo === 'folha' ? 1.5 - f * 1.4 : tipo === 'estrela' ? .5 + Math.sin(q.a * 3 + this.t) * .45 : .1 + f * 1.5, r = q.r + (tipo === 'folha' ? Math.sin(f * 9 + i) * .07 : tipo === 'brasa' ? f * .1 : .12), s = q.s * Math.sin(f * PI); d.position.set(Math.sin(a) * r, y, Math.cos(a) * r); d.rotation.set(a * 2, a, f * 6); d.scale.set(s * (tipo === 'folha' ? 1.9 : 1), s * (tipo === 'folha' ? .4 : 1), s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; } }; this.aura.passo(0);
  }
  ponto(nome = 'arma', p = [0, 0, 0]) { this.grupo.updateMatrixWorld(true); return (nome === 'ponta' ? this.ponta || this.arma : nome === 'arma' ? this.arma : this.J[nome]).localToWorld(V(...p)); }
}

/* ── Skins ── A primeira de cada classe é a base, simples e de graça; as outras são as especiais. */
const S = (nome, classe, pecas, cores, efeito, aura) => ({ nome, classe, pecas, cores, efeito, aura }), P = (cabeca, torso, ombros, pernas, capa, arma, apoio) => ({ cabeca, torso, ombros, pernas, capa, arma, apoio });
export const SKINS = {
  guerreiro: [
    S('Recruta', 'guerreiro', P('simples', 'acolchoado', 'nada', 'calca', 'nada', 'ferro', 'rodela'), { pano: '#8a6f9c', pano2: '#3c3450', metal: '#8f94a6', couro: '#5f4030', detalhe: '#9a8a6a', cabelo: '#3a2218', brilho: '#e8dcff' }, '#d9ccff'),
    S('Vigia da Muralha', 'guerreiro', P('elmo', 'placas', 'camadas', 'faldas', 'longa', 'espada', 'escudo'), { pano: '#6d45c9', pano2: '#2d2547', metal: '#b9bfd6', couro: '#6b3f2a', detalhe: '#e0a552', cabelo: '#3a2218', brilho: '#b58cff' }, '#b58cff'),
    S('Fúria do Norte', 'guerreiro', P('chifres', 'gibao', 'espinhos', 'tiras', 'pele', 'machado', 'broquel'), { pano: '#a32638', pano2: '#3a2430', metal: '#7d8396', couro: '#5a3422', detalhe: '#c98a4a', cabelo: '#c4602a', brilho: '#ff6a3c' }, '#ff6a3c', 'brasa'),
    S('Lâmina Azul', 'guerreiro', P('mascara', 'placas', 'camadas', 'faldas', 'asas', 'espadao', 'nada'), { pano: '#1f5fae', pano2: '#1b2944', metal: '#dfe8f5', couro: '#3c3444', detalhe: '#7fc4ff', cabelo: '#e9eef8', brilho: '#5cd0ff' }, '#5cd0ff', 'estrela'),
  ],
  arqueiro: [
    S('Batedor', 'arqueiro', P('capuz', 'acolchoado', 'nada', 'calca', 'nada', 'arco', 'aljava'), { pano: '#6f7d5a', pano2: '#3a3b38', metal: '#8f94a6', couro: '#6b4a34', detalhe: '#9a8a6a', cabelo: '#4a2c1c', brilho: '#eef5d8' }, '#e2efc0'),
    S('Sombra do Bosque', 'arqueiro', P('capuz', 'gibao', 'couro', 'tiras', 'curta', 'arco', 'aljava'), { pano: '#2f7d4c', pano2: '#23352f', metal: '#c3cbd6', couro: '#7a4a2c', detalhe: '#d9b061', cabelo: '#4a2c1c', brilho: '#9dff8a' }, '#9dff8a', 'folha'),
    S('Caçadora Lunar', 'arqueiro', P('galhada', 'gibao', 'camadas', 'tiras', 'longa', 'arcoRunico', 'aljava'), { pano: '#7a5bd0', pano2: '#2a2350', metal: '#cfd6f2', couro: '#4a3a6b', detalhe: '#e8ecff', cabelo: '#eceaff', brilho: '#a9c8ff' }, '#a9c8ff', 'estrela'),
    S('Vento Rubro', 'arqueiro', P('capuz', 'gibao', 'espinhos', 'tiras', 'rasgada', 'arcoRunico', 'aljava'), { pano: '#b3263c', pano2: '#2b1c2b', metal: '#8d8fa3', couro: '#4a2a24', detalhe: '#ff9a5a', cabelo: '#1d1418', brilho: '#ff5a4a' }, '#ff5a4a', 'brasa'),
  ],
  mago: [
    S('Aprendiz', 'mago', P('capuz', 'tunica', 'mangas', 'robe', 'nada', 'galho', 'nada'), { pano: '#5d6488', pano2: '#474062', metal: '#8f94a6', couro: '#5a3a2c', detalhe: '#9a8f7a', cabelo: '#3a2a22', brilho: '#cfe6ff' }, '#cfe6ff'),
    S('Astrônomo', 'mago', P('chapeu', 'tunica', 'mangas', 'robe', 'curta', 'cajado', 'grimorio'), { pano: '#3b48b8', pano2: '#8a63e0', metal: '#c8cce0', couro: '#5a3a2c', detalhe: '#f0bd5e', cabelo: '#e8e4f2', brilho: '#69c8ff' }, '#69c8ff', 'estrela'),
    S('Bruxa da Seiva', 'mago', P('chapeu', 'tunica', 'mangas', 'robe', 'rasgada', 'lua', 'grimorio'), { pano: '#2c2a3e', pano2: '#3f8a5a', metal: '#9aa0b0', couro: '#4a3226', detalhe: '#8fd38c', cabelo: '#d8552f', brilho: '#7dff9a' }, '#7dff9a', 'folha'),
    S('Oráculo do Lacre', 'mago', P('halo', 'tunica', 'camadas', 'robe', 'longa', 'lua', 'nada'), { pano: '#f0e2c6', pano2: '#a8283a', metal: '#e6d9bd', couro: '#7a3a30', detalhe: '#f4583f', cabelo: '#201823', brilho: '#ff7a5c' }, '#ff7a5c', 'brasa'),
  ],
};

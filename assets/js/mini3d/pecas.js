/* Peças de vestir das miniaturas. Cada uma recebe J (onde a roupa prende em cada parte do corpo;
   J.osso são as juntas), m (as cores) e a própria miniatura. Servem em qualquer raça. */
import * as T from 'three';
import { PI, V, lados, poe, caixa, bola, cil, aro, tubo, placa, casca, saia, afina, rasga } from './formas.js';
import { Capa } from './tecido.js';
import { Tira } from './macio.js';
import { olhos, ELMOS } from './elmos.js';

export { olhos };
const cinto = (J, m, y = 0) => { poe(J.cintura, cil(.142, .146, .045, 22), m.couro, [0, y - .02, 0], null, [1, 1, .8]); poe(J.cintura, caixa(.06, .055, .025, .01), m.detalhe, [0, y - .02, .118]); poe(J.cintura, caixa(.026, .024, .03, .004), m.escuro, [0, y - .02, .122]); };
const bolsa = (J, m, x, z, r = 0) => { const g = new T.Group(); g.position.set(x, -.075, z); g.rotation.y = r; J.cintura.add(g); poe(g, caixa(.075, .08, .05, .018), m.couro); poe(g, caixa(.08, .035, .056, .012), m.couro, [0, .028, 0]); poe(g, bola(.01, 8, 6), m.detalhe, [0, .01, .03]); };
const elmo_ = (J, m) => { const c = J.cabeca;
      poe(c, casca(.168, .52, 24, 14), m.metal, [0, .15, 0], null, [.95, 1.08, 1.02]); poe(c, cil(.16, .135, .15, 24), m.metal, [0, .075, 0], null, [.95, 1, 1.02]);
      poe(c, caixa(.245, .035, .06, .01), m.escuro, [0, .135, .135]); olhos(c, m, .135, .163, .9); poe(c, aro(.165, .013, 30), m.detalhe, [0, .165, 0], [PI / 2, 0, 0], [.95, 1.02, 1]);
      poe(c, placa([[-.02, .2], [.02, .2], [.026, .02], [0, -.06], [-.026, .02]], .025), m.detalhe, [0, .105, .168], [-.05, 0, 0]);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) poe(c, caixa(.012, .05 - i * .008, .02, .004), m.escuro, [s * (.05 + i * .026), .06, .142 - i * .016], [0, s * .4, 0]);
      poe(c, aro(.138, .014, 28), m.detalhe, [0, .003, 0], [PI / 2, 0, 0], [.96, 1.02, 1]);
      for (let i = 0; i < 9; i++) { const a = -.55 + i * .3, r = .185 + Math.sin(i / 8 * PI) * .035; poe(c, caixa(.045, .1, .06, .02), m.pano, [0, .155 + Math.cos(a) * r, -Math.sin(a) * r], [-a, 0, 0]); } };
const capuz_ = (J, m) => { const c = J.cabeca;
      poe(c, bola(.178, 26, 18, PI / 2 + .74, PI * 2 - 1.48, 0, PI * .78), m.pano, [0, .135, -.012], null, [1, 1.08, 1.06]);
      const bo = [[-.112, .02, .118], [-.137, .12, .115], [-.1, .235, .115], [0, .285, .125], [.1, .235, .115], [.137, .12, .115], [.112, .02, .118]]; poe(c, tubo(bo, .02, 30), m.pano); poe(c, tubo(bo.map(p => [p[0] * .96, p[1] - .004, p[2] + .016]), .008, 30), m.detalhe);
      poe(c, new T.ConeGeometry(.085, .2, 14), m.pano, [0, .235, -.155], [-2.1, 0, 0]); poe(c, bola(.128, 18, 12), m.escuro, [0, .14, -.02]);
      poe(J.peito, saia([[.075, .285], [.17, .235], [.235, .15], [.25, .1]], { dobras: 7, amp: .016, achata: .78 }), m.pano); poe(J.peito, bola(.026, 12, 10), m.detalhe, [0, .19, .185]); poe(J.peito, bola(.013, 10, 8), m.detalhe, [0, .19, .208]);
      poe(c, saia([[.128, .085], [.136, .03], [.1, -.03]], { a0: -1.15, a1: 1.15, n: 20, amp: .006 }), m.pano2, [0, 0, .014]); };
const chapeu_ = (J, m) => { const c = new T.Group(); c.rotation.x = -.3; c.position.set(0, .012, .012); J.cabeca.add(c);
      poe(c, saia([[.12, .225], [.22, .215], [.3, .19], [.325, .165]], { dobras: 3, amp: .035, n: 60 }), m.pano); poe(c, saia([[.32, .167], [.335, .155]], { dobras: 3, amp: .035, n: 60 }), m.detalhe);
      let y = .21, z = 0, x = 0, r = .15, a = 0; for (let i = 0; i < 9; i++) { const h = .06, r2 = r * .84; const s = poe(c, cil(r2, r, h * 1.25, 20), m.pano, [x, y + h / 2, z], [-a, 0, a * .35]); void s; y += Math.cos(a) * h; z -= Math.sin(a) * h; x -= Math.sin(a * .35) * h; a += .14; r = r2; }
      poe(c, bola(.028, 12, 10), m.detalhe, [x, y, z]); poe(c, cil(.146, .156, .045, 24), m.pano2, [0, .245, 0]); poe(c, caixa(.055, .055, .02, .01), m.detalhe, [0, .247, .152]); poe(c, new T.OctahedronGeometry(.02), m.detalhe, [0, .247, .167]);
      poe(J.cabeca, saia([[.108, .075], [.142, .03], [.158, -.05]], { dobras: 7, amp: .012 }), m.pano2); };
const mangaCurta = (J, m, mt) => lados(L => poe(J['braco' + L], new T.CapsuleGeometry(.07, .08, 5, 12), mt, [0, -.05, 0]));
const acolchoado_ = (J, m) => { const p = J.peito; mangaCurta(J, m, m.pano2); poe(p, caixa(.335, .3, .225, .09), m.pano, [0, .075, 0]); poe(J.cintura, cil(.135, .135, .2, 24), m.pano, [0, .06, 0], null, [1, 1, .84]); [-.1, -.05, 0, .05, .1].forEach(x => poe(p, tubo([[x * .9, .2, .1], [x, .08, .118], [x, -.05, .112]], .02, 10), m.pano)); poe(J.quadril, saia([[.13, .07], [.16, -.04], [.18, -.15]], { dobras: 10, amp: .012, achata: .86 }), m.pano); poe(p, aro(.085, .02, 22), m.pano2, [0, .23, .005], [PI / 2 - .1, 0, 0]); cinto(J, m); };
const placas_ = (J, m) => { const p = J.peito;
      poe(p, bola(.2, 24, 18), m.metal, [0, .09, .012], null, [.95, .92, .68]); poe(p, placa([[-.012, .16], [.012, .16], [.018, -.14], [0, -.17], [-.018, -.14]], .02), m.detalhe, [0, .08, .147]);
      poe(p, aro(.1, .018, 24), m.detalhe, [0, .238, .0], [PI / 2, 0, 0], [1.05, .85, 1]);
      for (const s of [1, -1]) { poe(p, tubo([[s * .03, .15, .15], [s * .1, .17, .135], [s * .155, .1, .1]], .009, 12), m.detalhe); poe(p, bola(.012, 8, 6), m.detalhe, [s * .07, .03, .146]); }
      poe(p, new T.OctahedronGeometry(.03), m.detalhe, [0, .135, .162], null, [1, 1.3, .6]);
      [0, 1].forEach(i => poe(J.cintura, cil(.15 - i * .004, .155 - i * .004, .05, 24), m.metal, [0, .075 - i * .045, 0], null, [1, 1, .78])); cinto(J, m); };
const gibao_ = (J, m) => { const p = J.peito;
      poe(p, caixa(.335, .3, .225, .085), m.couro, [0, .075, 0]); poe(p, caixa(.1, .27, .02, .01), m.pano, [0, .08, .112]);
      for (let i = 0; i < 4; i++) { poe(p, caixa(.13, .012, .014, .004), m.detalhe, [0, .165 - i * .055, .125], [0, 0, i % 2 ? .22 : -.22]); }
      poe(p, tubo([[.15, .21, .06], [.05, .1, .125], [-.08, -.02, .12], [-.15, -.08, .05]], .016, 20), m.pano2); poe(p, caixa(.045, .045, .02, .01), m.detalhe, [.035, .085, .135], [0, 0, .75]);
      cinto(J, m); bolsa(J, m, .12, .07, .7); bolsa(J, m, -.14, .02, -1.2); };
const tunica_ = (J, m) => { const p = J.peito;
      poe(p, caixa(.33, .3, .22, .09), m.pano, [0, .075, 0]); poe(J.cintura, cil(.13, .128, .2, 24), m.pano, [0, .06, 0], null, [1, 1, .84]);
      for (const s of [1, -1]) { poe(p, tubo([[s * .055, .23, .06], [s * .06, .12, .118], [s * .05, -.05, .118]], .022, 16), m.pano2, null, null, [1, 1, 1]); poe(p, tubo([[s * .08, .22, .06], [s * .086, .12, .116], [s * .074, -.05, .116]], .007, 16), m.detalhe); }
      poe(p, aro(.085, .02, 22), m.pano2, [0, .232, .005], [PI / 2 - .15, 0, 0]); poe(p, bola(.034, 14, 12), m.detalhe, [0, .13, .13], null, [1, 1, .5]); poe(p, new T.OctahedronGeometry(.024), m.detalhe, [0, .13, .15]);
      cinto(J, m); poe(J.cintura, tubo([[.07, -.03, .12], [.09, -.14, .15], [.075, -.24, .17]], .011, 12), m.detalhe); poe(J.cintura, new T.ConeGeometry(.02, .05, 8), m.detalhe, [.075, -.26, .17]); };
const camadas_ = (J, m) => lados((L, s) => { const b = J['braco' + L]; [0, 1, 2].forEach(i => { const g = new T.Group(); g.position.set(s * (.012 + i * .012), .035 - i * .048, 0); g.rotation.z = s * (-.32 + i * .12); b.add(g); poe(g, casca(.105 - i * .008, .5, 20, 10), m.metal, null, null, [1, .72, 1.02]); poe(g, aro(.105 - i * .008, .009, 24), m.detalhe, null, [PI / 2, 0, 0], [1, 1.02, 1]); }); poe(b, new T.ConeGeometry(.022, .09, 8), m.detalhe, [s * .075, .11, 0], [0, 0, s * -.6]); bracal(J, m, L, m.metal); });
const couro_ = (J, m) => { mangaCurta(J, m, m.pano); [0, 1].forEach(i => poe(J.bracoE, casca(.1 - i * .006, .5, 18, 10), m.couro, [.012 + i * .012, .03 - i * .05, 0], [0, 0, -.35 + i * .1], [1, .75, 1])); [-.05, 0, .05].forEach(z => poe(J.bracoE, bola(.011, 8, 6), m.detalhe, [.09, .04, z])); lados(L => bracal(J, m, L, m.couro)); };
const mangas_ = (J, m) => lados(L => { poe(J['ante' + L], saia([[.055, .03], [.07, -.05], [.1, -.13], [.115, -.17]], { dobras: 5, amp: .014 }), m.pano); poe(J['ante' + L], saia([[.113, -.165], [.117, -.185]], { dobras: 5, amp: .014 }), m.detalhe); poe(J['braco' + L], new T.CapsuleGeometry(.068, .12, 5, 12), m.pano, [0, -.09, 0]); });
const faldas_ = (J, m) => { [-2, -1, 0, 1, 2].forEach(i => { const a = i * .62; poe(J.quadril, placa([[-.05, .07], [.05, .07], [.056, -.08], [0, -.115], [-.056, -.08]], .016), m.metal, [Math.sin(a) * .152, -.02, Math.cos(a) * .125], [-.22, a, 0]); poe(J.quadril, caixa(.09, .012, .02, .004), m.detalhe, [Math.sin(a) * .163, -.055, Math.cos(a) * .138], [-.22, a, 0]); });
      poe(J.quadril, saia([[.125, .02], [.16, -.1], [.175, -.2]], { a0: 1.7, a1: PI * 2 - 1.7, dobras: 8, amp: .014, n: 26, achata: .85 }), m.pano);
      };
const tiras_ = (J, m) => { for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; poe(J.quadril, placa([[-.034, .05], [.034, .05], [.036, -.13], [0, -.16], [-.036, -.13]], .012, .004), i % 2 ? m.couro : m.pano, [Math.sin(a) * .15, -.02, Math.cos(a) * .122], [-.16, a, 0], 1); poe(J.quadril, bola(.009, 8, 6), m.detalhe, [Math.sin(a) * .168, -.11, Math.cos(a) * .14]); }
      };
const robe_ = (J, m) => { poe(J.quadril, saia([[.118, .15], [.137, .07], [.165, -.08], [.2, -.24], [.245, -.39], [.262, -.45]], { a0: .16, a1: PI * 2 - .16, dobras: 9, amp: .024, n: 72, achata: .92 }), m.pano); poe(J.quadril, saia([[.259, -.44], [.268, -.475]], { a0: .16, a1: PI * 2 - .16, dobras: 9, amp: .024, n: 72, achata: .92 }), m.detalhe);
      poe(J.quadril, placa([[-.05, .06], [.05, .06], [.062, -.36], [0, -.42], [-.062, -.36]], .012, .004), m.pano2, [0, -.01, .152], [-.16, 0, 0]); poe(J.quadril, new T.OctahedronGeometry(.022), m.detalhe, [0, -.3, .21], [-.16, 0, 0], [1, 1.5, .5]); };
const aljava_ = (J, m) => { const g = new T.Group(); g.position.set(-.07, .1, -.17); g.rotation.set(-.12, 0, .5); J.peito.add(g); poe(g, cil(.06, .048, .36, 16), m.couro); [-.13, .12, .17].forEach(y => poe(g, aro(.056 + (y > 0 ? .005 : 0), .01, 18), m.detalhe, [0, y, 0], [PI / 2, 0, 0])); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, x = Math.cos(a) * .03, z = Math.sin(a) * .03; poe(g, cil(.006, .006, .2, 6), m.madeira, [x, .24, z]); [0, PI / 2].forEach(r => poe(g, caixa(.045, .075, .006, .002), i % 2 ? m.pano : m.osso, [x, .32, z], [0, r + a, 0])); } };
const grimorio_ = (J, m, mini) => { const g = new T.Group(); g.position.set(.31, .12, .26); J.peito.add(g); g.rotation.set(.7, -.45, 0); for (const s of [1, -1]) { const p = new T.Group(); p.rotation.z = s * .22; g.add(p); poe(p, caixa(.15, .016, .2, .006), m.pano2, [s * .078, 0, 0]); poe(p, caixa(.135, .028, .185, .008), m.papel, [s * .072, .02, 0]); [0, 1, 2, 3].forEach(i => poe(p, caixa(.09, .004, .01, .001), i ? m.escuro : m.brilho, [s * .072, .036, -.06 + i * .035])); } mini.flutua.push(g); };

/* ── Encaixes nas mãos ── */
function bracal(J, m, L, mt) { const a = J['ante' + L]; poe(a, cil(.066, .054, .125, 16), mt, [0, -.095, 0]); poe(a, aro(.066, .009, 18), m.detalhe, [0, -.036, 0], [PI / 2, 0, 0]); poe(a, aro(.055, .008, 18), m.detalhe, [0, -.156, 0], [PI / 2, 0, 0]); if (mt === m.metal) poe(J['mao' + L], caixa(.09, .06, .095, .02), m.metal, [0, -.015, .004]); }
function empunha(J, L, mini) { const g = new T.Group(); g.position.set(0, -.04, .005); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0))); J.osso['mao' + L].add(g); mini.arma = g; return g; }
function presoNoBraco(J, mini) { if (mini) mini.temEscudo = true; const g = new T.Group(); g.position.set(.075, -.1, .015); g.rotation.set(0, PI / 2 - .25, 0); J.osso.anteE.add(g); return g; }
function escudo(J, m, mini, f) { const g = presoNoBraco(J, mini); poe(g, placa(f, .022), m.metal, [0, 0, 0]); poe(g, placa(f.map(([x, y]) => [x * .84, y * .85]), .03), m.pano, [0, 0, .006]); poe(g, caixa(.022, .4, .02, .006), m.detalhe, [0, -.02, .03]); poe(g, caixa(.28, .022, .02, .006), m.detalhe, [0, .06, .03]); poe(g, bola(.042, 16, 12), m.detalhe, [0, .06, .032], null, [1, 1, .7]); poe(g, new T.OctahedronGeometry(.025), m.detalhe, [0, .06, .066], null, [1, 1.3, .6]); f.forEach(([x, y]) => poe(g, bola(.011, 8, 6), m.detalhe, [x * .92, y * .92, .02])); }
function arco(J, m, mini) {
  const g = new T.Group(); g.position.set(0, -.04, .01); g.rotation.x = PI / 2; J.osso.maoE.add(g); mini.arma = g; mini.ehArco = true;
  const p = []; for (let i = 0; i <= 24; i++) { const t = (i / 24 - .5) * 2, a = Math.abs(t); p.push([0, t * .47, .02 - .19 * a * a + .16 * Math.pow(a, 7)]); }
  poe(g, tubo(p, .017, 44), m.madeira); poe(g, tubo(p.slice(9, 16), .025, 10), m.couro); [5, 19].forEach(i => poe(g, bola(.026, 12, 10), m.detalhe, p[i])); [0, 24].forEach(i => poe(g, bola(.022, 10, 8), m.detalhe, p[i]));
  mini.tips = [V(...p[0]), V(...p[24])]; 
  mini.cordas = [0, 1].map(() => { const c = poe(g, cil(.0045, .0045, 1, 5), m.osso); c.castShadow = false; c.userData.vivo = true; return c; });
  const f = new T.Group(); g.add(f); mini.flecha = f; flecha(f, m);
}
export function flecha(f, m, k = 1) { f.scale.setScalar(1); if (k !== 1) f.scale.set(1.3, 1.3, k); poe(f, cil(.008, .008, .56, 6), m.madeira, [0, 0, .28], [PI / 2, 0, 0]); poe(f, new T.ConeGeometry(.024, .085, 6), m.metal, [0, 0, .59], [PI / 2, 0, 0]); [0, 1, 2].forEach(i => poe(f, placa([[0, 0], [.04, -.02], [.04, .06], [0, .1]], .004, .001), m.pano, [0, 0, .02], [PI / 2, i * 2.09, 0])); }

/* Capa: o pano se move sozinho (tecido.js); aqui só entram a malha e os fechos. */
function capa(J, m, comp, larg, rasgo) {
  const c = new Capa({ comp, larg, rasgo }), x = poe(J.osso.peito, c.geo, [m.pano, m.detalhe]); x.userData.vivo = true; x.frustumCulled = false;
  poe(J.peito, tubo([[-.15, .225, .06], [-.05, .235, .112], [.05, .235, .112], [.15, .225, .06]], .012, 14), m.detalhe); for (const s of [1, -1]) poe(J.peito, bola(.03, 12, 10), m.detalhe, [s * .125, .225, .085]);
  return c;
}
const espada_ = (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, placa([[-.034, .05], [.034, .05], [.03, .46], [0, .54], [-.03, .46]], .014, .007), m.metal); poe(g, caixa(.17, .028, .036, .01), m.metal, [0, .042, 0]); poe(g, cil(.017, .018, .12, 10), m.couro, [0, -.02, 0]); poe(g, bola(.025, 12, 10), m.metal, [0, -.088, 0]); mini.fio = [.2, .54]; };
const cajado_ = (J, m, mini) => { const g = empunha(J, 'D', mini); poe(g, tubo([[0, -.42, 0], [.014, -.2, .006], [-.01, .1, 0], [.012, .35, -.008], [-.01, .52, 0], [-.06, .6, 0], [-.045, .7, 0], [.02, .72, 0]], .02, 34), m.madeira); poe(g, tubo([[0, .46, 0], [.05, .54, .01], [.062, .63, 0]], .012, 12), m.madeira); [0, 1, 2].forEach(i => poe(g, aro(.022, .006, 12), m.couro, [-.004, -.04 + i * .035, 0], [PI / 2, 0, 0])); const k = poe(g, new T.OctahedronGeometry(.036), m.brilho, [.005, .62, 0], null, [1, 1.3, 1]); k.userData.vivo = true; mini.gira.push(k); mini.ponta = k; mini.fio = [.4, .7]; };

/* ── Armas: um molde para cada tipo do jogo ── */
const molde = (dentro, longo, fio, faz) => (J, m, mini) => { const g = empunha(J, 'D', mini); mini.longo = longo; mini.fio = fio; faz(g, m, mini); };
const cabo = (g, m, a, b, r = .018) => poe(g, cil(r * .92, r, b - a, 10), m.madeira, [0, (a + b) / 2, 0]);
const amarra = (g, m, y, n = 3, r = .022) => { for (let i = 0; i < n; i++) poe(g, aro(r, .006, 12), m.couro, [0, y + i * .035, 0], [PI / 2, 0, 0]); };
const ARMAS = {
  espada: ['Espada', (J, m, mini) => { espada_(J, m, mini); mini.longo = [-.1, .54]; }],
  espadao: ['Espada de duas mãos', molde(2, [-.21, .9], [.3, .9], (g, m) => { poe(g, placa([[-.052, .06], [.052, .06], [.046, .74], [0, .9], [-.046, .74]], .014, .008), m.metal); poe(g, caixa(.02, .5, .03, .004), m.detalhe, [0, .33, 0]); poe(g, caixa(.29, .034, .042, .01), m.detalhe, [0, .045, 0]); poe(g, cil(.019, .02, .22, 10), m.couro, [0, -.08, 0]); poe(g, bola(.033, 12, 10), m.detalhe, [0, -.2, 0]); })],
  adaga: ['Adaga', molde(1, [-.07, .32], [.08, .32], (g, m) => { poe(g, placa([[-.026, .04], [.028, .04], [.036, .16], [.012, .33], [-.022, .2]], .012, .006), m.metal); poe(g, caixa(.11, .024, .034, .008), m.detalhe, [0, .035, 0]); poe(g, cil(.016, .017, .1, 10), m.couro, [0, -.015, 0]); poe(g, bola(.021, 10, 8), m.detalhe, [0, -.07, 0]); })],
  machado: ['Machado', molde(1, [-.13, .58], [.26, .56], (g, m) => { cabo(g, m, -.13, .54); poe(g, placa([[.0, .36], [.09, .32], [.19, .22], [.235, .39], [.2, .56], [.09, .47], [0, .46]], .026), m.metal); poe(g, afina([[-.01, .41, 0], [-.08, .415, 0], [-.13, .4, 0]], .03, .004), m.metal); poe(g, cil(.033, .033, .14, 10), m.detalhe, [0, .41, 0]); amarra(g, m, -.06); })],
  martelo: ['Martelo', molde(2, [-.27, .66], [.4, .66], (g, m) => { cabo(g, m, -.27, .6, .02); poe(g, caixa(.27, .17, .17, .03), m.metal, [0, .57, 0]); for (const s of [1, -1]) poe(g, caixa(.045, .2, .2, .02), m.detalhe, [s * .125, .57, 0]); poe(g, new T.ConeGeometry(.03, .08, 8), m.detalhe, [0, .69, 0]); poe(g, bola(.028, 10, 8), m.detalhe, [0, -.28, 0]); amarra(g, m, -.18, 5, .024); })],
  lanca: ['Lança', molde(2, [-.5, .98], [.55, .98], (g, m) => { cabo(g, m, -.5, .78, .016); poe(g, placa([[-.012, .74], [.012, .74], [.05, .84], [0, 1], [-.05, .84]], .012, .007), m.metal); poe(g, cil(.026, .022, .07, 12), m.detalhe, [0, .74, 0]); poe(g, new T.ConeGeometry(.02, .08, 8), m.detalhe, [0, -.53, 0], [PI, 0, 0]); poe(g, saia([[.018, .72], [.045, .66], [.05, .58]], { dobras: 5, amp: .012, n: 20 }), m.pano); amarra(g, m, -.02, 3, .02); })],
  chicote: ['Chicote', molde(1, [-.1, .14], null, (g, m, mini) => { poe(g, cil(.018, .024, .22, 10), m.couro, [0, .01, 0]); poe(g, bola(.028, 10, 8), m.detalhe, [0, -.11, 0]); poe(g, aro(.022, .008, 14), m.detalhe, [0, .12, 0], [PI / 2, 0, 0]); mini.chicote = mini.tira(g, m.couro, { n: 22, comp: 1.55, r0: .021, r1: .007, tipo: 'chicote', base: [0, .12, 0] }); })],
  manoplas: ['Manoplas', (J, m, mini) => { mini.punhos = true; mini.longo = [0, .06]; mini.fio = [-.02, .1]; mini.arma = J.osso.maoD; lados((L, s) => { const h = J.osso['mao' + L], a = J['ante' + L]; poe(h, caixa(.125, .125, .125, .035), m.metal, [0, -.045, .005]); for (const z of [-.04, 0, .04]) poe(h, new T.ConeGeometry(.019, .06, 6), m.detalhe, [0, -.13, z], [PI, 0, 0]); poe(h, caixa(.05, .07, .05, .016), m.metal, [-s * .055, -.03, .055]); poe(a, cil(.085, .062, .15, 16), m.metal, [0, -.1, 0]); poe(a, aro(.085, .012, 20), m.detalhe, [0, -.03, 0], [PI / 2, 0, 0]); poe(a, aro(.064, .01, 18), m.detalhe, [0, -.17, 0], [PI / 2, 0, 0]); }); }],
  arco: ['Arco', (J, m, mini) => { arco(J, m, mini); mini.longo = [-.46, .46]; }],
  besta: ['Besta', molde(2, [-.17, .42], null, (g, m, mini) => { mini.ehBesta = true;
    poe(g, caixa(.06, .56, .05, .016), m.madeira, [.012, .12, 0]); poe(g, caixa(.1, .13, .046, .02), m.madeira, [.03, -.13, 0], [0, 0, .25]); poe(g, caixa(.018, .4, .022, .004), m.metal, [-.022, .18, 0]);
    poe(g, tubo([[.0, .3, -.29], [.0, .37, -.16], [0, .39, 0], [0, .37, .16], [0, .3, .29]], .018, 26), m.metal); poe(g, caixa(.05, .06, .09, .014), m.detalhe, [0, .385, 0]); for (const s of [1, -1]) poe(g, bola(.021, 8, 6), m.detalhe, [0, .3, s * .29]); poe(g, aro(.04, .009, 16, PI * 1.6), m.metal, [0, .45, 0], [0, PI / 2, 0]); poe(g, tubo([[.04, .03, 0], [.085, .05, 0], [.075, -.02, 0]], .008, 10), m.metal);
    mini.tips = [V(-.02, .3, -.29), V(-.02, .3, .29)]; mini.cordas = [0, 1].map(() => { const c = poe(g, cil(.006, .006, 1, 5), m.osso); c.castShadow = false; c.userData.vivo = true; return c; }); const f = new T.Group(); f.rotation.x = -PI / 2; g.add(f); mini.flecha = f; flecha(f, m, .5); })],
  cajado: ['Cajado', (J, m, mini) => { cajado_(J, m, mini); mini.longo = [-.42, .74]; }],
};

/* ── Roupas novas ── */
const pontas = (perfil, o, linha = .1, falta = .09) => rasga(saia(perfil, { n: 66, dobras: 9, ...o }), linha, falta);
const arnes = (J, m) => { const p = J.peito; for (const s of [1, -1]) { poe(p, tubo([[s * .13, .21, .02], [s * .07, .15, .108], [0, .07, .118], [-s * .1, -.05, .1], [-s * .13, -.09, .02]], .02, 20), m.couro); poe(p, tubo([[s * .13, .21, .02], [s * .08, .15, -.108], [0, .07, -.118], [-s * .1, -.05, -.1], [-s * .13, -.09, .02]], .02, 20), m.couro); } poe(p, cil(.045, .045, .03, 16), m.metal, [0, .07, .128], [PI / 2, 0, 0]); cinto(J, m);
  lados((L, s) => { const b = J['braco' + L]; poe(b, casca(.108, .55, 20, 12), m.metal, [s * .012, .012, 0], [0, 0, s * -.3], [1, .85, 1.05]); [[.03, .11, .03, -.2], [.09, .07, 0, -.9], [.03, .1, -.05, -.25]].forEach(([x, y, z, r]) => poe(b, new T.ConeGeometry(.022, .09, 7), m.detalhe, [s * x, y, z], [z * -5, 0, s * r])); bracal(J, m, L, m.metal); }); };
const xale = (J, m) => { const p = J.peito; poe(p, caixa(.3, .27, .2, .08), m.pano2, [0, .07, 0]); poe(p, pontas([[.07, .3], [.15, .27], [.23, .19], [.25, .07], [.24, -.02]], { achata: .8, amp: .014 }, .06, .06), m.pano); for (const [y, r] of [[.27, .105], [.235, .13]]) poe(p, aro(r, .034, 24), m.pano, [0, y, .008], [PI / 2 - .12, 0, 0], [1, .92, 1]); poe(p, tubo([[.13, .2, .15], [.02, .07, .16], [-.11, -.05, .125]], .018, 16), m.couro); cinto(J, m); bolsa(J, m, .11, .08, .6); lados(L => [-.06, -.1, -.14].forEach((y, i) => poe(J['ante' + L], aro(.05 - i * .002, .011, 14), m.pano, [0, y, 0], [PI / 2 + (i % 2 ? .2 : -.2), 0, 0]))); };
const calcaBase = (J, m) => { poe(J.quadril, caixa(.262, .16, .19, .055), m.pano2); lados(L => { poe(J['coxa' + L], new T.CapsuleGeometry(.08, .16, 5, 12), m.pano2, [0, -.11, 0]); poe(J['canela' + L], new T.CapsuleGeometry(.066, .1, 5, 12), m.pano2, [0, -.07, 0]); }); };
const bota = (J, m, L, mt = m.couro) => { const p = J['pe' + L]; poe(p, caixa(.108, .08, .205, .03), mt, [0, -.03, .036]); poe(p, caixa(.114, .022, .215, .008), m.escuro, [0, -.062, .036]); };
const com = (...fs) => (J, m, mini) => fs.forEach(f => f(J, m, mini));

/* cobre: o que a peça de cabeça esconde do corpo. mole: pano que balança. */
export const PECAS = {
  elmo: {
    fechado: ['Elmo fechado', elmo_, { cobre: ['cabelo', 'orelha'], mole: { pano: 'pluma' } }],
    capuz: ['Capuz', capuz_, { cobre: ['cabelo', 'orelha'] }], chapeu: ['Chapéu de mago', chapeu_, { mole: { pano: 'ponta' } }],
    ...ELMOS,
  },
  peito: {
    nada: ['Roupa de baixo', () => { }], gibao: ['Gibão acolchoado', acolchoado_], couro: ['Couro batido', com(gibao_, couro_)], couraca: ['Couraça', com(placas_, camadas_)], tunica: ['Túnica', com(tunica_, mangas_)], arnes: ['Arnês de guerra', arnes], xale: ['Xale rasgado', xale],
  },
  calca: {
    nada: ['Sem calça', () => { }], simples: ['Calça', calcaBase], faldas: ['Faldas de metal', com(calcaBase, faldas_), { mole: { pano: 'saia' } }], tiras: ['Saiote de tiras', com(calcaBase, tiras_), { mole: { pano: 'saia', couro: 'saia', detalhe: 'saia' } }],
    trapos: ['Saiote rasgado', com(calcaBase, (J, m) => { poe(J.quadril, pontas([[.13, .07], [.158, -.03], [.19, -.18], [.215, -.33]], { a0: .55, a1: PI * 2 - .55, achata: .9, amp: .02 }, .12, .13), m.pano); poe(J.quadril, pontas([[.126, .06], [.146, -.04], [.165, -.17], [.175, -.24]], { achata: .9, amp: .014, dobras: 7 }, .09, .1), m.pano2); }), { mole: { pano: 'saia', pano2: 'saia' } }],
    robe: ['Robe longo', robe_, { mole: { pano: 'saia', pano2: 'saia', detalhe: 'saia' }, cobre: ['coxa', 'canela'] }],
  },
  botas: {
    nada: ['Descalço', () => { }],
    couro: ['Botas de couro', (J, m) => lados(L => { const c = J['canela' + L]; bota(J, m, L); poe(c, cil(.074, .06, .17, 16), m.couro, [0, -.135, 0]); poe(c, cil(.081, .078, .035, 16), m.couro, [0, -.055, 0]); poe(c, aro(.066, .008, 16), m.detalhe, [0, -.15, 0], [PI / 2, 0, 0]); }), { cobre: ['pe'] }],
    grevas: ['Grevas', (J, m) => lados(L => { const c = J['canela' + L]; bota(J, m, L); poe(c, cil(.076, .06, .19, 16), m.metal, [0, -.125, .004]); poe(c, bola(.074, 14, 10), m.metal, [0, .0, .018], null, [1, .85, .95]); poe(c, aro(.076, .009, 18), m.detalhe, [0, -.032, .004], [PI / 2, 0, 0]); poe(J['pe' + L], caixa(.116, .06, .13, .025), m.metal, [0, -.018, .062]); }), { cobre: ['pe'] }],
    faixas: ['Faixas', (J, m) => lados(L => { const c = J['canela' + L]; [-.06, -.095, -.13, -.165, -.2].forEach((y, i) => poe(c, aro(.063 - i * .003, .014, 16), m.pano, [0, y, 0], [PI / 2 + (i % 2 ? .16 : -.16), 0, 0])); })],
  },
  capa: {
    nada: ['Sem capa', () => { }], longa: ['Capa longa', (J, m, mini) => { mini.capa = capa(J, m, .72, .74); }], curta: ['Capa curta', (J, m, mini) => { mini.capa = capa(J, m, .42, .7); }], rasgada: ['Capa rasgada', (J, m, mini) => { mini.capa = capa(J, m, .7, .74, true); }],
  },
  acessorio: {
    nada: ['Nada', () => { }], escudo: ['Escudo', (J, m, mini) => escudo(J, m, mini, [[-.17, .2], [0, .235], [.17, .2], [.165, -.05], [.1, -.19], [0, -.28], [-.1, -.19], [-.165, -.05]]), { umaMao: true }], aljava: ['Aljava', aljava_], grimorio: ['Grimório', grimorio_, { umaMao: true }],
    mochila: ['Mochila', (J, m) => { const g = new T.Group(); g.position.set(0, .08, -.2); J.peito.add(g); poe(g, caixa(.23, .26, .15, .05), m.couro); poe(g, caixa(.235, .1, .16, .03), m.pano2, [0, .1, 0]); poe(g, cil(.055, .055, .28, 14), m.pano, [0, .185, 0], [0, 0, PI / 2]); for (const s of [1, -1]) { poe(g, caixa(.05, .13, .1, .02), m.couro, [s * .135, -.04, 0]); poe(g, caixa(.022, .24, .016, .004), m.detalhe, [s * .06, .0, -.078]); poe(J.peito, tubo([[s * .1, .2, -.12], [s * .115, .235, 0], [s * .11, .15, .112], [s * .13, .0, .1], [s * .13, -.05, -.08]], .017, 20), m.couro); } }],
    cachecol: ['Cachecol', (J, m, mini) => { const p = J.peito; for (const [y, r, e] of [[.25, .115, .036], [.29, .1, .032]]) poe(p, aro(r, e, 24), m.pano, [0, y, .008], [PI / 2 - .1, 0, .06]); for (const [x, c] of [[.05, .4], [.0, .33]]) mini.tira(J.osso.peito, m.pano, { n: 9, comp: c, r0: .034, r1: .03, tipo: 'pano', base: [x, .25, -.13], dir: [0, -.5, -1] }); }],
    laco: ['Laço', (J, m, mini) => { const c = J.cabeca; poe(c, caixa(.05, .05, .04, .014), m.pano, [0, .17, -.165]); for (const s of [1, -1]) { poe(c, bola(.05, 12, 8), m.pano, [s * .06, .18, -.165], [0, 0, s * .4], [1.2, .7, .4]); mini.tira(J.osso.cabeca, m.pano, { n: 9, comp: .42, r0: .024, r1: .028, tipo: 'pano', base: [s * .025, .16, -.175], dir: [s * .15, -1, -.5] }); } }],
    bolsas: ['Bolsas', (J, m) => { bolsa(J, m, .13, .05, .9); bolsa(J, m, -.13, .05, -.9); poe(J.peito, tubo([[.14, .21, .05], [.05, .1, .13], [-.08, -.02, .13], [-.15, -.08, .05]], .016, 20), m.couro); poe(J.peito, tubo([[.14, .21, .0], [.05, .1, -.13], [-.08, -.02, -.13], [-.15, -.08, .0]], .016, 20), m.couro); }],
  },
  arma: ARMAS,
};
export const PARTES = { elmo: 'Elmo', peito: 'Peito', calca: 'Calça', botas: 'Botas', capa: 'Capa', acessorio: 'Acessório', arma: 'Arma' };
/* Armas que ocupam as duas mãos: não combinam com escudo nem grimório. */
export const DUAS = new Set(['espadao', 'martelo', 'lanca', 'manoplas', 'arco', 'besta']);

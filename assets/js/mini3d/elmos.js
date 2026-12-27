/* Peças de cabeça das miniaturas. Regra da casa: nenhum rosto aparece, só os olhos acesos numa fresta.
   Orelhas, chifres e antenas ficam para fora: é por eles que se reconhece a raça. */
import * as T from 'three';
import { PI, poe, caixa, bola, aro, tubo, placa, casca, saia, afina } from './formas.js';

export function olhos(c, m, y, z, k = 1) { for (const s of [1, -1]) poe(c, caixa(.036 * k, .015 * k, .016, .006), m.vista, [s * .046, y, z], [0, s * .3, s * .22]); }

/* ── Partes comuns ── */
const joia = (c, m, y, z, k = 1) => { poe(c, new T.OctahedronGeometry(.026 * k), m.detalhe, [0, y, z], null, [1, 1.3, .7]); poe(c, new T.OctahedronGeometry(.015 * k), m.brilho, [0, y, z + .014 * k], null, [1, 1.3, .8]); };
/* Cabelo que escapa: mechas na frente do capuz ou solto atrás do elmo. */
const mechas = (c, m, l) => { for (const s of [1, -1]) for (const [x, r, k] of [[.1, .026, 1], [.128, .02, .7]]) poe(c, afina([[s * x, .15, .115], [s * (x + .022), .04, .142], [s * (x + .012), -.05, .15], [s * x, -.05 - l * k, .135]], r, .005, 14, 6), m.cabelo); };
const rabo = (c, m, comp) => poe(c, saia([[.13, .07], [.155, .02], [.158, comp * .5], [.12, comp]], { a0: 1.75, a1: PI * 2 - 1.75, dobras: 11, amp: .016, n: 30 }), m.cabelo, [0, 0, -.01]);
/* Placa inteira na frente do elmo, com a fresta dos olhos. */
const rosto = (c, m, mat, { queixo = -.045, fino = .105 } = {}) => {
  poe(c, bola(.14, 20, 16), m.escuro, [0, .13, 0]); poe(c, saia([[.168, .175], [.169, .15]], { a0: -1.5, a1: 1.5, dobras: 0, amp: 0, n: 26 }), mat); poe(c, saia([[.167, .116], [.163, .06], [.142, 0], [fino, queixo]], { a0: -1.5, a1: 1.5, dobras: 0, amp: 0, n: 26 }), mat);
  poe(c, caixa(.24, .04, .05, .01), m.escuro, [0, .133, .128]); olhos(c, m, .133, .158, .95);
};
const cranio = (c, mat, alto = 1.08) => { poe(c, casca(.17, .5, 26, 14), mat, [0, .15, 0], null, [1, alto, 1.02]); poe(c, saia([[.17, .155], [.166, .08], [.15, .0], [.155, -.035]], { a0: 1.4, a1: PI * 2 - 1.4, dobras: 0, amp: 0, n: 34 }), mat); };

/* ── Capuz com véu ── */
const capuz = ({ pano = 'pano', veu = 'pano2', ponta = .16, gola = 1, cabelo = 0, tiara = false } = {}) => (J, m) => {
  const c = J.cabeca, M = m[pano], N = m[veu];
  poe(c, bola(.176, 28, 18, PI / 2 + .66, PI * 2 - 1.32, 0, PI * .8), M, [0, .135, -.012], null, [1, 1.08, 1.06]); poe(c, new T.ConeGeometry(.095, ponta, 16), M, [0, .165, -.15 - ponta * .3], [-2.3, 0, 0]); poe(c, bola(.13, 18, 12), m.escuro, [0, .14, -.018]);
  const bo = [[-.098, -.01, .118], [-.126, .1, .122], [-.104, .2, .13], [0, .25, .146], [.104, .2, .13], [.126, .1, .122], [.098, -.01, .118]]; poe(c, tubo(bo, .024, 32), M); poe(c, tubo(bo.map(p => [p[0] * .95, p[1] - .006, p[2] + .02]), .008, 32), m.detalhe);
  poe(c, casca(.177, .31, 28, 10), M, [0, .135, -.012], null, [1, 1.09, 1.07]); poe(c, caixa(.2, .075, .055, .024), M, [0, .208, .112], [-.3, 0, 0]);
  /* Véu: sobe até logo abaixo dos olhos e faz uma quina no nariz. */
  poe(c, saia([[.128, .114], [.14, .075], [.142, .02], [.112, -.05]], { a0: -1.1, a1: 1.1, dobras: 5, amp: .005, n: 24 }), N, [0, 0, .012]); poe(c, afina([[0, .118, .134], [0, .075, .162], [0, .02, .158]], .013, .008, 8, 6), N);
  poe(J.peito, saia([[.078, .29], [.15, .245], [.15 + .075 * gola, .235 - .065 * gola], [.16 + .08 * gola, .22 - .1 * gola]], { dobras: 7, amp: .013, achata: .8 }), M);
  if (cabelo) mechas(c, m, cabelo); if (tiara) { poe(c, tubo([[-.112, .222, .125], [-.05, .232, .158], [0, .218, .166], [.05, .232, .158], [.112, .222, .125]], .009, 24), m.detalhe); joia(c, m, .222, .172); }
};

/* ── Elmos das raças ── */
/* Humano: barbuta de aço, fresta em T, crista e cauda de pano vermelho. */
const barbuta = (J, m) => { const c = J.cabeca; cranio(c, m.metal, 1.12); rosto(c, m, m.metal, { queixo: -.06, fino: .125 }); poe(c, caixa(.034, .16, .03, .008), m.escuro, [0, .045, .148], [.12, 0, 0]);
  for (const s of [1, -1]) { poe(c, tubo([[s * .15, .155, .075], [s * .1, .158, .138], [s * .028, .15, .168]], .009, 14), m.detalhe); poe(c, tubo([[s * .15, .112, .075], [s * .1, .11, .135], [s * .03, .1, .166], [s * .026, .02, .158], [s * .024, -.05, .13]], .009, 22), m.detalhe); poe(c, bola(.012, 8, 6), m.detalhe, [s * .135, .05, .1]); }
  poe(c, tubo([[0, .16, .175], [0, .28, .135], [0, .342, .02], [0, .3, -.11], [0, .17, -.178]], .015, 26), m.detalhe);
  for (const [x, l, r] of [[0, .32, .034], [.035, .26, .028], [-.035, .27, .028]]) poe(c, afina([[x * .4, .335, -.04], [x, .35, -.13], [x * 1.6, .24, -.215], [x * 1.5, .3 - l, -.225]], r, .006, 14, 7), m.pano); };
/* Elfo: elmo alto em folha, com asas de ouro. */
const folha = (J, m) => { const c = J.cabeca; cranio(c, m.metal, 1.22); rosto(c, m, m.metal, { queixo: -.07, fino: .07 }); rabo(c, m, -.3);
  poe(c, placa([[-.17, .13], [-.1, .25], [-.02, .32], [.1, .46], [.06, .33], [.12, .24], [.16, .12], [.1, .22], [0, .28], [-.1, .21]], .02, .005), m.detalhe, null, [0, PI / 2, 0]);
  poe(c, placa([[0, -.06], [.03, .03], [.016, .1], [0, .17], [-.016, .1], [-.03, .03]], .016, .005), m.detalhe, [0, .175, .168], [-.25, 0, 0]); joia(c, m, .205, .178);
  for (const s of [1, -1]) for (const [a, l] of [[.0, .25], [.38, .2], [.75, .15]]) poe(c, placa([[0, 0], [.028, l * .35], [.02, l * .75], [0, l], [-.02, l * .7], [-.022, l * .3]], .012, .004), m.detalhe, [s * .165, .15, .01], [-.3 - a, s * .35, s * -.22]); };
/* Elfa-negra: elmo de aranha, hastes para cima e presas na frente. */
const aranha = (J, m) => { const c = J.cabeca; cranio(c, m.metal); rosto(c, m, m.metal, { queixo: -.06, fino: .08 }); rabo(c, m, -.3);
  for (const [x, l] of [[0, .22], [.06, .17], [-.06, .17], [.115, .12], [-.115, .12]]) poe(c, afina([[x, .2, .15 - Math.abs(x) * .5], [x * 1.25, .2 + l * .55, .15 - Math.abs(x) * .4], [x * 1.45, .22 + l, .08]], .02, .003, 10, 6), m.detalhe);
  for (const s of [1, -1]) { poe(c, afina([[s * .13, .11, .11], [s * .1, .04, .155], [s * .045, -.03, .165], [s * .03, -.085, .15]], .021, .004, 12, 7), m.detalhe); for (const y of [.185, .215]) poe(c, caixa(.017, .012, .014, .004), m.vista, [s * (.03 + (y - .185)), y, .163 - (y - .185) * .5]); } };
/* Draconato: elmo de dragão, com focinho de ferro e dois olhos em brasa no fundo. */
const carranca = leque => (J, m) => { const c = J.cabeca; poe(c, bola(.142, 20, 16), m.escuro, [0, .14, 0]); cranio(c, m.metal, 1.06);
  const bico = poe(c, afina([[0, .1, .02], [0, .1, .12], [0, .08, .21], [0, .055, .27]], .112, .03, 14, 16), m.metal, [0, .012, 0], null, [1, .78, 1]); void bico; poe(c, bola(.031, 12, 10), m.metal, [0, .055, .268], null, [1, .78, .8]);
  poe(c, afina([[0, .03, .0], [0, .012, .1], [0, -.002, .2]], .1, .026, 12, 14), m.metal, [0, -.012, 0], null, [1, .6, 1]); poe(c, tubo([[0, .32, .05], [0, .25, .14], [0, .165, .17], [0, .118, .23], [0, .078, .285]], .013, 24), m.detalhe);
  for (const s of [1, -1]) { poe(c, bola(.046, 14, 10), m.escuro, [s * .076, .168, .118], [0, 0, s * .35], [1.15, .62, .8]); poe(c, caixa(.05, .02, .02, .006), m.vista, [s * .076, .168, .152], [0, s * .5, s * .35]);
    poe(c, afina([[s * .012, .168, .18], [s * .075, .205, .15], [s * .14, .25, .06], [s * .175, .3, -.05]], .022, .005, 16, 7), m.detalhe); for (let i = 0; i < 3; i++) poe(c, caixa(.01, .042 - i * .007, .013, .003), m.escuro, [s * (.082 - i * .016), .088 - i * .009, .115 + i * .042], [0, s * 1.2, s * .3]); poe(c, bola(.008, 8, 6), m.brilho, [s * .016, .072, .288]);
    for (const [y, l] of [[.1, .1], [.04, .08]]) poe(c, afina([[s * .14, y, .01], [s * (.15 + l * .4), y + .01, -.04], [s * (.15 + l * .5), y + .04, -.1]], .024, .004, 8, 6), m.metal); }
  for (let i = 0; i < 4; i++) poe(c, new T.ConeGeometry(.022, .085 - i * .008, 5), m.chifre, [0, .27 - i * .06, -.12 - Math.sin(i * .6 + .4) * .06], [-.9 - i * .3, 0, 0]);
  if (leque) for (const [x, l] of [[0, .17], [.05, .14], [-.05, .14]]) poe(c, placa([[-.02, 0], [.02, 0], [0, l]], .012, .004), m.detalhe, [x, .27, .04], [-.55, 0, -x * 6]);
  else poe(c, placa([[-.1, .27], [-.04, .36], [.03, .42], [.03, .34], [.11, .37], [.09, .29], [.17, .27], [.13, .19]], .018, .005), m.metal, null, [0, PI / 2, 0]); };
/* Dragurd: elmo fechado de osso, em lâminas, com fresta baixa. */
const osso = (J, m) => { const c = J.cabeca; cranio(c, m.osso, 1.08); rosto(c, m, m.osso, { queixo: -.075, fino: .06 }); rabo(c, m, -.16);
  poe(c, placa([[-.034, .1], [0, .16], [.034, .1], [.02, -.02], [0, -.075], [-.02, -.02]], .02, .006), m.osso, [0, .1, .158], [.1, 0, 0]); poe(c, placa([[-.05, 0], [0, .15], [.05, 0], [0, -.045]], .016, .005), m.detalhe, [0, .205, .162], [-.38, 0, 0]); joia(c, m, .215, .182, 1.1);
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) poe(c, afina([[s * .035, .085 - i * .042, .168 - i * .012], [s * .1, .092 - i * .036, .135], [s * .158, .115 - i * .03, .04], [s * .19, .15 - i * .03, -.04]], .017, .004, 14, 7), m.osso); poe(c, afina([[s * .03, .168, .172], [s * .1, .195, .142], [s * .165, .235, .04]], .019, .005, 12, 7), m.osso); }
  poe(c, aro(.168, .012, 30), m.detalhe, [0, .245, -.012], [PI / 2, 0, 0], [.82, .86, 1]); };
/* Nérido: concha com nervuras e corais. */
const concha = (J, m) => { const c = J.cabeca; cranio(c, m.metal, 1.05); rosto(c, m, m.metal, { queixo: -.05, fino: .095 }); rabo(c, m, -.18);
  for (let i = -3; i <= 3; i++) { const a = i * .4; poe(c, tubo([.62, 1, 1.4, 1.8, 2.2, 2.55].map(t => [Math.sin(a) * Math.sin(t) * .186, .15 + Math.cos(a) * Math.sin(t) * .19, Math.cos(t) * .186]), .013, 22), m.detalhe); }
  joia(c, m, .2, .17, 1.1); poe(c, aro(.155, .012, 30), m.detalhe, [0, -.02, 0], [PI / 2, 0, 0]); for (const s of [1, -1]) for (const [x, l] of [[.05, .1], [.085, .075]]) poe(c, afina([[s * x, .22, .13], [s * (x + .025), .22 + l * .6, .15], [s * (x + .02), .22 + l, .12]], .013, .004, 8, 6), m.asa); };
/* Andarilho: pano do deserto. Os olhos de inseto ficam de fora, a boca nunca. */
const enrola = (c, m) => { poe(c, bola(.158, 26, 18), m.escuro, [0, .165, -.012], null, [1, .96, 1.08]); poe(c, saia([[.135, .118], [.158, .085], [.16, .02], [.122, -.06]], { a0: -1.5, a1: 1.5, dobras: 6, amp: .008, n: 30 }), m.couro, [0, 0, .022]); poe(c, aro(.148, .02, 30), m.couro, [0, .085, .012], [PI / 2 + .16, .1, 0], [1, 1.12, 1]); poe(c, aro(.15, .017, 30), m.couro, [0, .04, .014], [PI / 2 - .12, -.12, 0], [.98, 1.1, 1]); for (const s of [1, -1]) poe(c, aro(.066, .013, 20), m.detalhe, [s * .114, .165, .078], [0, s * 1.05, 0], [1, 1.1, 1]); };
const turbante = (J, m) => { const c = J.cabeca; enrola(c, m); poe(c, bola(.15, 22, 14), m.pano, [0, .262, -.03], null, [1.02, .6, 1.05]);
  for (const [y, r, e, x, z, mat] of [[.25, .132, .034, .12, .1, 'pano'], [.282, .122, .034, .1, -.16, 'pano'], [.315, .1, .032, .06, .12, 'pano'], [.268, .154, .011, .12, .02, 'detalhe']]) poe(c, aro(r, e, 30), m[mat], [0, y, -.03], [PI / 2 + x, z, 0]);
  joia(c, m, .285, .138, 1.1); poe(c, afina([[.09, .22, -.13], [.12, .1, -.2], [.1, -.08, -.2], [.13, -.22, -.19]], .04, .02, 12, 7), m.pano); };
const areia = (J, m) => { const c = J.cabeca; enrola(c, m); poe(c, bola(.182, 28, 18, PI / 2 + 1.32, PI * 2 - 2.64, 0, PI * .8), m.pano, [0, .15, -.02], null, [1, 1.06, 1.06]); poe(c, casca(.184, .32, 26, 9), m.pano, [0, .15, -.02], [.22, 0, 0], [1, 1.06, 1.05]);
  poe(c, tubo([[-.17, -.02, .02], [-.178, .14, .02], [-.14, .25, .075], [0, .272, .148], [.14, .25, .075], [.178, .14, .02], [.17, -.02, .02]], .018, 34), m.pano); poe(c, tubo([[-.14, .262, .08], [0, .285, .156], [.14, .262, .08]], .008, 20), m.detalhe); poe(c, new T.ConeGeometry(.09, .2, 14), m.pano, [0, .18, -.2], [-2.3, 0, 0]); joia(c, m, .285, .165); };

const FECHA = { cobre: ['olhos'], mole: { cabelo: 'cabelo' } }, VEU = { mole: { cabelo: 'cabelo' } };
export const ELMOS = {
  barbuta: ['Barbuta', barbuta, { cobre: ['olhos'] }], lenco: ['Capuz de viagem', capuz({ pano: 'pano', veu: 'pano2', ponta: .13 }), {}],
  folha: ['Elmo de folha', folha, FECHA], corte: ['Capuz da corte', capuz({ veu: 'pano2', cabelo: .2, tiara: true }), VEU],
  sombra: ['Capuz de sombra', capuz({ veu: 'couro', ponta: .22, cabelo: .06 }), VEU], aranha: ['Elmo de aranha', aranha, FECHA],
  andante: ['Capuz de andante', capuz({ veu: 'pano2', ponta: .14 }), VEU], oculto: ['Capuz do pacto', capuz({ veu: 'pano2', ponta: .2, tiara: true }), VEU],
  carranca: ['Elmo de dragão', carranca(false), {}], carrancaLeque: ['Elmo de dragão com leque', carranca(true), {}],
  osso: ['Elmo de osso', osso, FECHA], asceta: ['Capuz de asceta', capuz({ veu: 'pano2', ponta: .12, gola: .3, cabelo: .14, tiara: true }), VEU],
  concha: ['Elmo de concha', concha, FECHA], mare: ['Capuz da maré', capuz({ veu: 'pano2', ponta: .15, cabelo: .2, tiara: true }), VEU],
  turbante: ['Turbante', turbante, {}], areia: ['Capuz de areia', areia, {}],
};

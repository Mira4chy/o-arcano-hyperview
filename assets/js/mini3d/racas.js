/* As raças do Arcano em miniatura: medidas, cores e traços de corpo. A roupa vem de pecas.js e serve em todas.
   Regra da casa: ninguém mostra o rosto. Toda cabeça vai coberta por elmo, capuz ou pano (elmos.js). */
import * as T from 'three';
import { PI, V, lados, poe, caixa, bola, cil, aro, tubo, placa, casca, saia, afina } from './formas.js';
import { olhos } from './pecas.js';

/* ── Corpo comum ── */
export function corpo(J, m) {
  poe(J.quadril, caixa(.25, .15, .18, .05), m.pano2); poe(J.cintura, cil(.115, .12, .16), m.pano2, [0, .05, 0], null, [1, 1, .78]); poe(J.peito, caixa(.32, .28, .21, .08), m.pano2, [0, .08, 0]);
  poe(J.peito, cil(.055, .065, .1), m.pele, [0, .25, 0]); poe(J.cabeca, bola(.133, 22, 18), m.sombra, [0, .13, 0], null, [.93, 1.05, .97]);
  lados((L, s) => {
    poe(J['braco' + L], new T.CapsuleGeometry(.056, .13, 5, 12), m.pele, [0, -.09, 0]); poe(J['ante' + L], new T.CapsuleGeometry(.048, .11, 5, 12), m.pele, [0, -.08, 0]);
    const h = J['mao' + L]; poe(h, caixa(.075, .085, .085, .028), m.pele, [0, -.035, 0]); poe(h, caixa(.03, .05, .035, .012), m.pele, [-s * .035, -.025, .035]);
    poe(J['coxa' + L], new T.CapsuleGeometry(.072, .15, 5, 12), m.pele, [0, -.11, 0]); poe(J['canela' + L], new T.CapsuleGeometry(.056, .13, 5, 12), m.pele, [0, -.1, 0]);
  });
}
const pe = (J, m) => lados(L => { const p = J['pe' + L]; poe(p, caixa(.095, .065, .19, .03), m.pele, [0, -.035, .035]); });
const garras = (J, m) => lados((L, s) => { const p = J['pe' + L]; poe(p, caixa(.1, .075, .15, .032), m.pele, [0, -.03, .015]); for (const x of [-.036, 0, .036]) { poe(p, new T.CapsuleGeometry(.021, .05, 4, 8), m.pele, [x, -.045, .1], [PI / 2, 0, 0]); poe(p, new T.ConeGeometry(.015, .055, 6), m.chifre, [x, -.05, .158], [PI / 2 + .25, 0, 0]); } poe(p, new T.ConeGeometry(.015, .05, 6), m.chifre, [0, -.045, -.08], [-PI / 2, 0, 0]); poe(J['canela' + L], new T.ConeGeometry(.02, .07, 6), m.chifre, [0, -.03, .06], [.9, 0, 0]); });

/* ── Cabelo ── (no Blender, cada um vira mechas) */
const cabelo = (comp, abre = 1.1) => (J, m) => { const c = J.cabeca; poe(c, casca(.151, .52, 24, 14), m.cabelo, [0, .148, -.012], [-.22, 0, 0]); poe(c, saia([[.148, .2], [.16, .1], [.157, Math.min(.02, comp + .1)], [.13, comp]], { a0: abre, a1: PI * 2 - abre, dobras: 11, amp: .014, n: 34 }), m.cabelo, [0, 0, -.006]); poe(c, saia([[.09, .27], [.14, .235], [.152, .175]], { a0: -1.1, a1: 1.1, dobras: 9, amp: .02, n: 26 }), m.cabelo); };

/* ── Traços das raças ── */
/* Um grupo por lado: com elmo ou capuz, orelhas e chifres se afastam para ficar do lado de fora. */
const lado = (J, mini, s, k = .036) => { const g = new T.Group(); J.cabeca.add(g); mini.fora.push({ g, s, k }); return g; };
const orelha = (l, sobe, larg) => (J, m, mini) => { for (const s of [1, -1]) poe(lado(J, mini, s), placa([[0, -.035], [l * .45, sobe * .3 - larg * .5], [l, sobe], [l * .4, sobe * .55 + larg * .6], [0, .04]].map(([x, y]) => [x * s, y]), .02, .006), m.pele, [s * .118, .125, .0], [0, s * .5, 0]); };
const espiral = (s, n = 15) => [...Array(n)].map((_, i) => { const f = i / (n - 1), a = -.5 + f * 4.3, r = .085 - f * .028; return [s * (.105 + f * .075), .225 + Math.cos(a) * r - .03, -.045 - Math.sin(a) * r + .02]; });
export const TRACOS = {
  pe: [pe, 'pe'], garras: [garras, 'pe'], olhos: [(J, m) => olhos(J.cabeca, m, .131, .126, 1.1), 'olhos'],
  orelhaLonga: [orelha(.2, .1, .05), 'orelha'], orelhaMedia: [orelha(.13, .05, .05), 'orelha'],
  /* Néridos: orelhas em leque, espinhos na cabeça e barbatana no braço. */
  barbatana: [(J, m, mini) => { for (const s of [1, -1]) { const c = lado(J, mini, s), g = new T.Group(); g.position.set(s * .115, .125, -.01); g.rotation.set(0, s * .75, 0); c.add(g); poe(g, placa([[0, -.04], [.1, -.13], [.12, -.06], [.2, -.05], [.18, .03], [.25, .09], [.16, .11], [.17, .2], [.06, .13], [0, .05]].map(([x, y]) => [x * s, y]), .008, .003), m.asa); for (const [x, y] of [[.1, -.13], [.2, -.05], [.25, .09], [.17, .2]]) poe(g, afina([[0, 0, 0], [s * x * .5, y * .5 + .01, .008], [s * x, y, 0]], .013, .004, 8, 6), m.pele); } }, 'orelha'],
  crista: [(J, m) => { const c = J.cabeca; for (const [x, z, l] of [[0, .02, .13], [.045, -.03, .1], [-.045, -.03, .1], [0, -.075, .12], [0, -.13, .09]]) poe(c, afina([[x, .25, z], [x * 1.3, .25 + l * .6, z - .03], [x * 1.5, .25 + l, z - .09]], .018, .003, 8, 6), m.chifre); lados((L, s) => poe(J['ante' + L], placa([[0, .02], [.055, -.02], [.085, -.09], [.045, -.09], [.055, -.15], [0, -.14]].map(([x, y]) => [x * s, y]), .008, .003), m.asa, [s * .04, 0, -.02])); }],
  chifreDragao: [(J, m) => { for (const s of [1, -1]) { poe(J.cabeca, afina([[s * .07, .235, .02], [s * .14, .3, -.01], [s * .165, .4, -.02], [s * .14, .5, .02], [s * .105, .55, .08]], .052, .006, 18), m.chifre); for (const y of [.275, .315]) poe(J.cabeca, aro(.036, .008, 12), m.detalhe, [s * (.115 + (y - .275) * .7), y, -.005], [PI / 2, s * .7, 0]); } }],
  chifreCurvo: [(J, m, mini) => { for (const s of [1, -1]) poe(lado(J, mini, s), afina([[s * .08, .24, .03], [s * .14, .3, -.005], [s * .165, .385, -.05], [s * .13, .45, -.03]], .038, .004, 14), m.chifre); }],
  carneiro: [(J, m, mini) => { for (const s of [1, -1]) poe(lado(J, mini, s, .07), afina(espiral(s), .042, .006, 26), m.chifre); }],
  caudaDragao: [(J, m, mini) => mini.tira(J.osso.quadril, m.pele, { n: 18, r0: .068, r1: .008, tipo: 'cauda', crista: .9, pts: [[0, .02, -.06], [0, -.1, -.18], [.03, -.3, -.3], [.1, -.47, -.4], [.24, -.52, -.42], [.38, -.5, -.3]] })],
  caudaFina: [(J, m, mini) => mini.tira(J.osso.quadril, m.pele, { n: 16, r0: .034, r1: .012, tipo: 'cauda', pts: [[0, .03, -.07], [-.02, -.1, -.18], [-.05, -.3, -.24], [-.14, -.42, -.32], [-.27, -.33, -.38], [-.3, -.18, -.36]] })],
  asas: [(J, m, mini) => { for (const s of [1, -1]) { const g = new T.Group(); g.position.set(s * .07, .13, -.115); J.peito.add(g); mini.asas.push({ g, s }); const X = L => L.map(([x, y]) => [x * s, y]);
    poe(g, placa(X([[0, .02], [.1, .24], [.2, .52], [.42, .5], [.68, .3], [.58, .16], [.62, -.08], [.46, -.06], [.42, -.32], [.29, -.17], [.17, -.36], [.11, -.13], [0, -.1]]), .006, .002), m.asa);
    for (const [L, r] of [[[[0, .0, 0], [.09, .26, -.01], [.2, .53, 0]], .036], [[[.2, .53, 0], [.46, .51, .01], [.69, .3, 0]], .026], [[[.2, .53, 0], [.48, .26, .012], [.62, -.08, 0]], .023], [[[.2, .53, 0], [.37, .16, .012], [.42, -.32, 0]], .022], [[[.2, .53, 0], [.2, .08, .012], [.17, -.36, 0]], .02]]) poe(g, afina(L.map(([x, y, z]) => [x * s, y, z]), r, r * .4, 12, 7), m.chifre); poe(g, afina([[s * .2, .52, 0], [s * .19, .6, .01], [s * .23, .66, .03]], .022, .003, 7, 6), m.chifre); } }],
  escamas: [(J, m) => { for (let i = 0; i < 4; i++) poe(J.peito, new T.ConeGeometry(.02, .07, 5), m.chifre, [0, .2 - i * .075, -.115], [-1.2, 0, 0]); lados((L, s) => { for (let i = 0; i < 2; i++) poe(J['ante' + L], new T.ConeGeometry(.018, .06, 5), m.chifre, [s * .02, -.02 - i * .06, -.055], [-1.9, 0, 0]); }); }],
  /* Andarilho: carapaça, olhos enormes, antenas e placas nos membros. */
  inseto: [(J, m, mini) => { const c = J.cabeca; poe(c, bola(.15, 22, 16), m.pele, [0, .165, -.012], null, [.98, .92, 1.08]); poe(c, caixa(.13, .1, .12, .045), m.pele, [0, .08, .085], [.35, 0, 0]); for (const s of [1, -1]) { poe(c, bola(.066, 16, 12), m.olho, [s * .108, .165, .07], null, [.72, 1.1, 1]); poe(c, aro(.062, .011, 18), m.pele, [s * .108, .165, .068], [0, s * 1.05, 0], [1, 1.1, 1]); mini.tira(J.osso.cabeca, m.chifre, { n: 10, r0: .013, r1: .005, tipo: 'antena', pts: [[s * .045, .27, .07], [s * .08, .4, .1], [s * .13, .5, .06], [s * .18, .52, -.06], [s * .2, .46, -.16]] }); }
    for (let i = 0; i < 3; i++) poe(c, saia([[.05 + i * .035, .312 - i * .03], [.075 + i * .036, .29 - i * .034]], { dobras: 0, amp: 0, n: 24 }), m.pele, [0, 0, -.02]);
    lados((L, s) => { poe(J['braco' + L], casca(.085, .55, 16, 10), m.pele, [s * .01, .01, 0], [0, 0, s * -.3], [1, .9, 1]); poe(J['ante' + L], afina([[0, .0, -.04], [0, -.09, -.055], [0, -.15, -.045]], .026, .012, 8, 6), m.pele); const k = J['canela' + L]; poe(k, placa([[-.045, .03], [0, .08], [.045, .03], [.03, -.11], [0, -.15], [-.03, -.11]], .02, .008), m.pele, [0, -.01, .058], [.06, 0, 0]); poe(k, afina([[0, .0, -.05], [0, -.04, -.1], [0, -.03, -.14]], .018, .003, 7, 6), m.chifre); }); }],
};
export const CABELOS = { longo: cabelo(-.22) };

/* ── Medidas ── g: grossura; alt: altura. Tudo parte do mesmo esqueleto, por isso a roupa serve em todos. */
const G = { m: { alt: 1, ombro: 1.03, peito: 1.04, cintura: 1.03, quadril: .97, braco: 1.06, perna: 1.02, mao: 1.05 }, f: { alt: .955, ombro: .86, peito: .85, cintura: .82, quadril: 1.07, braco: .82, perna: .95, mao: .86 } };
export function medidas(raca, g) {
  const a = G[g] || G.m, b = RACAS[raca]?.med || {}, v = k => a[k] * (b[k] || 1), q = b.longo || 1, D = { alt: v('alt'), ombro: .205 * v('ombro'), oy: .185, braco: .19 * q, ante: .18 * q, anca: .09 * (g === 'f' ? 1.04 : 1), coxa: .235, canela: .225 };
  const B = v('braco'), P = v('perna'), M = v('mao'); D.k = { quadril: [v('quadril'), 1, v('quadril') * .5 + .5], cintura: [v('cintura'), 1, v('cintura') * .6 + .4], peito: [v('peito'), 1, v('peito') * .7 + .3], cabeca: [1, 1, 1], braco: [B, q, B], ante: [B, q, B], mao: [M, M, M], coxa: [P, 1, P], canela: [P, 1, P], pe: [P, 1, P * .5 + .5] }; return D;
}

const cores = (pele, sombra, cabelo, brilho, pano, pano2, extra) => ({ pele, sombra, cabelo, brilho, pano, pano2, metal: '#9398a8', couro: '#6a452e', detalhe: '#b08d58', chifre: '#d9c8a8', asa: '#c9a994', ...extra });
const T_ = (elmo, peito, calca, botas, capa, acessorio, arma) => ({ elmo, peito, calca, botas, capa, acessorio, arma });
export const RACAS = {
  humanos: { nome: 'Humano', med: {}, tracos: ['olhos', 'pe'], cores: cores('#cf9f7c', '#1b1114', '#4a2f22', '#ffe2a8', '#8f2a35', '#46404f'),
    traje: { m: T_('barbuta', 'couraca', 'trapos', 'grevas', 'rasgada', 'nada', 'espada'), f: T_('lenco', 'couro', 'simples', 'couro', 'nada', 'cachecol', 'lanca') } },
  elfo: { nome: 'Elfo', med: { alt: 1.04, peito: .93, braco: .88, perna: .92, ombro: .97 }, tracos: ['olhos', 'pe', 'orelhaLonga'], cores: cores('#ecc9a6', '#1d1319', '#e6cb8c', '#ffe9b8', '#7d2632', '#55425e', { metal: '#aaa48e', detalhe: '#c99a55' }),
    traje: { m: T_('folha', 'couro', 'tiras', 'couro', 'nada', 'aljava', 'arco'), f: T_('corte', 'tunica', 'robe', 'couro', 'longa', 'laco', 'cajado') } },
  'elfo-negro': { nome: 'Elfo-Negro', med: { alt: .985, peito: .93, braco: .9, perna: .93 }, tracos: ['olhos', 'pe', 'orelhaLonga'], cores: cores('#7d6b90', '#120c18', '#a49cb4', '#ff3c3c', '#3f3348', '#2f2638', { metal: '#5b5468', couro: '#59394a', detalhe: '#b5603f' }),
    traje: { m: T_('sombra', 'couro', 'simples', 'faixas', 'rasgada', 'nada', 'adaga'), f: T_('aranha', 'couro', 'tiras', 'couro', 'nada', 'cachecol', 'besta') } },
  tierfling: { nome: 'Tierfling', med: { peito: .97, braco: .95 }, tracos: ['olhos', 'pe', 'orelhaMedia', 'carneiro', 'caudaFina'], cores: cores('#a8405c', '#180a18', '#40203f', '#ffb545', '#5e3a86', '#3a2946', { chifre: '#cf4638', detalhe: '#c9964c' }),
    traje: { m: T_('andante', 'gibao', 'simples', 'couro', 'nada', 'bolsas', 'chicote'), f: T_('oculto', 'tunica', 'trapos', 'couro', 'nada', 'mochila', 'cajado') } },
  draconato: { nome: 'Draconato', med: { alt: 1.09, ombro: 1.13, peito: 1.16, cintura: 1.1, quadril: 1.17, braco: 1.28, perna: 1.2, mao: 1.18 }, tracos: ['garras', 'chifreDragao', 'escamas'], cores: cores('#4b3a44', '#130c11', '#201419', '#ff7a2a', '#8a2229', '#33262d', { metal: '#756a6c', detalhe: '#b07a38', chifre: '#b08c62' }),
    traje: { m: T_('carranca', 'arnes', 'trapos', 'nada', 'rasgada', 'nada', 'machado'), f: T_('carrancaLeque', 'couraca', 'trapos', 'nada', 'nada', 'nada', 'martelo') } },
  dragurd: { nome: 'Dragurd', med: { alt: 1.03, braco: .95, perna: .97 }, tracos: ['olhos', 'garras', 'orelhaMedia', 'chifreCurvo', 'caudaDragao', 'asas'], cores: cores('#cdbdac', '#1b1319', '#ddd2c0', '#ff4b4b', '#b89a6e', '#7c6654', { chifre: '#a3845c', asa: '#a57f63', detalhe: '#c4933f' }),
    traje: { m: T_('osso', 'arnes', 'trapos', 'nada', 'nada', 'nada', 'espadao'), f: T_('asceta', 'tunica', 'trapos', 'nada', 'nada', 'nada', 'cajado') } },
  neridos: { nome: 'Nérido', med: { alt: 1.01, peito: .96, braco: .92, perna: .95 }, tracos: ['olhos', 'pe', 'barbatana', 'crista'], cores: cores('#86aade', '#17223f', '#33499a', '#c07aff', '#3c5068', '#6c7488', { chifre: '#c3d3ee', metal: '#7893ad', asa: '#e09383', detalhe: '#bd9450' }),
    traje: { m: T_('concha', 'xale', 'tiras', 'faixas', 'nada', 'bolsas', 'lanca'), f: T_('mare', 'tunica', 'robe', 'nada', 'longa', 'nada', 'cajado') } },
  'andarilho-das-dunas': { nome: 'Andarilho das Dunas', med: { alt: 1.07, ombro: .95, peito: .88, cintura: .84, quadril: 1.0, braco: .76, perna: .78, mao: .92, longo: 1.07 }, tracos: ['inseto', 'garras'], cores: cores('#b59c74', '#3a2c22', '#3a2c22', '#d8341f', '#b03330', '#a8987a', { chifre: '#8a4630', metal: '#8f8778', couro: '#64503c', detalhe: '#94713f' }),
    traje: { m: T_('turbante', 'xale', 'trapos', 'faixas', 'nada', 'mochila', 'manoplas'), f: T_('areia', 'xale', 'tiras', 'faixas', 'rasgada', 'bolsas', 'besta') } },
};
/* Os três genéricos de classe, para quem não quer usar o modelo da raça. */
export const GENERICOS = {
  cavaleiro: { nome: 'Cavaleiro', cores: { pano: '#6d45c9', pano2: '#2d2547', metal: '#b9bfd6', couro: '#6b3f2a', detalhe: '#e0a552', brilho: '#b58cff' }, traje: T_('fechado', 'couraca', 'faldas', 'grevas', 'longa', 'escudo', 'espada') },
  arqueiro: { nome: 'Arqueiro', cores: { pano: '#2f7d4c', pano2: '#23352f', metal: '#c3cbd6', couro: '#7a4a2c', detalhe: '#d9b061', brilho: '#9dff8a' }, traje: T_('capuz', 'couro', 'tiras', 'couro', 'curta', 'aljava', 'arco') },
  mago: { nome: 'Mago', cores: { pano: '#3b48b8', pano2: '#8a63e0', metal: '#c8cce0', couro: '#5a3a2c', detalhe: '#f0bd5e', cabelo: '#cfcadb', brilho: '#69c8ff' }, cabelo: 'longo', traje: T_('chapeu', 'tunica', 'robe', 'couro', 'curta', 'grimorio', 'cajado') },
};
/* Todos os modelos que existem: um masculino e um feminino por raça, e os genéricos. São fixos: só a arma muda. */
export const MODELOS = [...Object.keys(RACAS).flatMap(r => ['m', 'f'].map(g => ({ id: `${r}.${g}`, raca: r, genero: g, nome: RACAS[r].nome }))), ...Object.keys(GENERICOS).map(c => ({ id: c, nome: GENERICOS[c].nome }))];
/* Na ficha basta guardar { id, arma }. Sem arma, vem a que combina com o modelo. */
export function modelo(id, arma) {
  const [a, genero = 'm'] = id.split('.'), g = GENERICOS[a], raca = g ? 'humanos' : RACAS[a] ? a : 'humanos', r = RACAS[raca], traje = g ? g.traje : r.traje[genero];
  return { id, nome: (g || r).nome, raca, genero, cabelo: g?.cabelo, pecas: { ...traje, arma: arma || traje.arma }, cores: { ...r.cores, ...(g?.cores || {}) } };
}

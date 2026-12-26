/* Motor de animação das miniaturas.
   Cada golpe diz onde ficam quadril, tronco, mãos e arma em cada instante; os braços e as pernas
   se dobram sozinhos para chegar lá. Molas dão atraso e peso, e os pés só saem do chão dando passo.
   Espaço do personagem: olha para +Z, a esquerda dele é +X. Mãos contam a partir do peito. */
import * as T from 'three';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, f) => a + (b - a) * f;
const volta = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ── Canais: [quantos números, rapidez da mola, amortecimento]. Menos de 1 passa do ponto e volta. ── */
const CANAL = {
  q: [3, 50, 1],      // quadril: desvio de posição
  qr: [3, 48, .95],   // quadril: giro
  ci: [3, 42, .85],   // cintura: giro
  pt: [3, 37, .78],   // peito: giro
  ol: [3, 20, .72],   // cabeça: para onde olha
  d: [3, 50, .85],    // mão direita
  dd: [3, 44, .62],   // para onde a arma aponta
  gu: [3, 40, 1],     // para onde vai o fio
  e: [3, 40, .8],     // mão esquerda
  es: [3, 36, .9],    // frente do escudo
  pe: [4, 60, 1], pd: [4, 60, 1], // pés: x, z, giro, altura
  av: [1, 60, 1],     // avanço, em casas
  pu: [1, 70, 1],     // altura do pulo
  du: [1, 40, 1],     // mão esquerda também na arma
  of: [1, 40, 1],     // onde ela segura
  px: [1, 60, .8],    // corda puxada
  pr: [1, 0, 1],      // flecha na corda
  gi: [1, 60, 1],     // rodopio
  et: [1, 45, .38],   // estica e achata
  tb: [2, 42, .8],    // tombo
};
const ONDE = {}; let N = 0; for (const k in CANAL) { ONDE[k] = N; N += CANAL[k][0]; }
const W = new Float32Array(N), Z = new Float32Array(N); for (const k in CANAL) for (let i = 0; i < CANAL[k][0]; i++) { W[ONDE[k] + i] = CANAL[k][1]; Z[ONDE[k] + i] = CANAL[k][2]; }
const poeEm = (x, pose) => { for (const k in pose) { const v = pose[k]; if (typeof v === 'number') x[ONDE[k]] = v; else for (let i = 0; i < v.length; i++) x[ONDE[k] + i] = v[i]; } return x; };
const EASE = { io: t => t * t * (3 - 2 * t), sai: t => 1 - (1 - t) ** 3, entra: t => t * t * t, seco: t => t, fica: t => t * .999 };

const BASE = { q: [0, -.045, 0], qr: [0, 0, 0], ci: [0, 0, 0], pt: [.04, 0, 0], ol: [0, 0, 0], d: [-.27, -.1, .1], dd: [0, .6, .8], gu: [0, 0, 0], e: [.27, -.1, .1], es: [.6, 0, .8], pe: [.1, .06, .2, 0], pd: [-.1, -.06, -.4, 0], av: 0, pu: 0, du: 0, of: -.13, px: 0, pr: 0, gi: 0, et: 1, tb: [0, 0] };

/* ── Jeitos: cada arma tem guarda, golpes, mania e comemoração próprios. ── */
const G = 'guarda';
const espada = {
  guarda: { q: [0, -.055, 0], qr: [0, -.35, 0], ci: [.05, -.1, 0], pt: [.07, -.1, 0], d: [-.3, -.03, .12], dd: [.12, .72, .55], e: [.16, .04, .3], es: [.25, 0, 1], pe: [.1, .14, .1, 0], pd: [-.13, -.13, -.7, 0] },
  golpes: [
    { nome: 'Corte cruzado', dur: 1.62, rastro: [[.33, .5], [.7, .86]], fala: [[.02, 'poeira', .5], [.41, 'acerta', .75], [.77, 'acerta', 1.1]], quadros: [
      [.2, 'sai', { q: [-.02, -.1, -.05], qr: [0, -.6, 0], ci: [.02, -.3, 0], pt: [-.04, -.4, .08], d: [-.28, .33, -.12], dd: [-.35, .55, -.75], e: [.2, .1, .26], et: .95 }],
      [.33, 'io', { av: .82, q: [0, -.08, .04], pt: [.05, -.35, .05], et: 1.05 }],
      [.41, 'entra', { av: 1, q: [.02, -.12, .06], qr: [.05, .3, 0], ci: [.1, .25, 0], pt: [.2, .4, -.1], d: [.04, .1, .4], dd: [.35, -.05, .95], gu: [2, -1.4, 0], pe: [.12, .2, .2, 0], pd: [-.12, -.2, -.6, 0], et: 1 }],
      [.49, 'sai', { qr: [.05, .5, 0], ci: [.12, .3, 0], pt: [.28, .45, -.12], d: [.22, -.12, .24], dd: [.88, -.42, .1], e: [.3, -.04, .02] }],
      [.63, 'fica', { q: [.03, -.13, .07], d: [.23, -.09, .2], dd: [.85, -.3, -.15] }],
      [.76, 'entra', { q: [-.01, -.09, .09], qr: [0, -.05, 0], ci: [0, -.15, 0], pt: [.05, -.3, .1], d: [-.12, .13, .38], dd: [-.25, .2, .95], gu: [-2, .8, 0], pd: [-.13, .16, -.2, 0], pe: [.12, -.08, .5, 0] }],
      [.86, 'sai', { qr: [0, -.35, 0], ci: [-.03, -.3, 0], pt: [-.08, -.45, .14], d: [-.38, .28, .08], dd: [-.85, .5, .05], e: [.2, .02, .28] }],
      [1.05, 'fica', { d: [-.37, .25, .05], dd: [-.8, .55, -.1], q: [-.01, -.08, .07], gu: [0, 0, 0] }],
      [1.24, 'io', { av: .25, q: [0, -.06, -.03], pt: [.12, -.1, 0], d: [-.3, .02, .1], dd: [-.1, .8, .4], e: [.16, .05, .3], pe: [.1, .14, .1, 0], pd: [-.13, -.13, -.7, 0] }],
      [1.45, 'sai', G]] },
    { nome: 'Escudo e estocada', dur: 1.7, rastro: [[.6, .76]], fala: [[.28, 'pancada', .6], [.68, 'acerta', 1.2]], quadros: [
      [.15, 'sai', { q: [0, -.13, -.07], qr: [.1, -.25, 0], pt: [.15, -.1, 0], e: [.13, .02, .2], d: [-.3, -.06, .02], dd: [0, .35, .95], et: .92 }],
      [.28, 'entra', { av: 1, q: [0, -.07, .09], qr: [.08, -.55, 0], ci: [.05, -.2, 0], pt: [.1, -.25, 0], e: [.06, .13, .47], es: [0, .05, 1], d: [-.28, .02, -.16], dd: [.12, .06, 1], et: 1.06 }],
      [.4, 'sai', { q: [0, -.09, .05], e: [.1, .11, .4] }],
      [.56, 'io', { q: [0, -.14, -.03], qr: [.02, -.7, 0], ci: [0, -.3, 0], pt: [.04, -.4, 0], d: [-.2, .1, -.24], dd: [.16, .0, 1], e: [.16, .13, .3], et: .95 }],
      [.67, 'entra', { q: [0, -.15, .12], qr: [.12, .35, 0], ci: [.1, .25, 0], pt: [.16, .4, 0], d: [-.02, .1, .5], dd: [.02, -.02, 1], gu: [0, -1.5, 0], e: [.32, -.02, -.04], es: [1, 0, .1], pd: [-.12, -.27, -.7, 0], pe: [.1, .24, .1, 0], et: 1.05 }],
      [.9, 'fica', { d: [-.02, .08, .47], q: [0, -.155, .1] }],
      [1.02, 'sai', { d: [-.22, .04, .1], dd: [0, .3, .95], q: [0, -.08, 0], qr: [0, -.3, 0], pt: [.08, -.1, 0], gu: [0, 0, 0] }],
      [1.28, 'io', { av: .2, d: [-.3, .0, .1], dd: [.1, .7, .5], e: [.16, .06, .3], es: [.25, 0, 1], pe: [.1, .14, .1, 0], pd: [-.13, -.13, -.7, 0] }],
      [1.5, 'sai', G]] }],
  mania: { nome: 'Bate no escudo', dur: 1.7, fala: [[.42, 'tinido'], [.8, 'tinido']], quadros: [
    [.25, 'sai', { d: [-.3, .16, .2], dd: [.1, .9, .2], pt: [0, -.2, 0], ol: [-.1, 0, .06] }], [.42, 'entra', { d: [-.06, .1, .42], dd: [.75, .5, .15], e: [.18, .06, .33], pt: [.08, .05, 0], q: [0, -.075, .01] }], [.6, 'sai', { d: [-.24, .15, .26], dd: [.2, .9, .2], e: [.16, .05, .3] }],
    [.8, 'entra', { d: [-.06, .1, .42], dd: [.75, .5, .15], e: [.18, .06, .33], q: [0, -.08, .01] }], [1.05, 'sai', { d: [-.32, .1, .1], dd: [-.2, .9, .3], pt: [-.05, -.15, 0] }], [1.4, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.3, fala: [[.5, 'brilha']], quadros: [
    [.25, 'sai', { q: [0, -.14, 0], pt: [.25, 0, 0], ol: [.25, 0, 0], d: [-.24, -.14, .2], dd: [.2, -.4, .9], et: .93 }], [.5, 'entra', { q: [0, -.005, 0], qr: [0, .1, 0], pt: [-.18, .1, .05], ol: [-.3, 0, 0], d: [-.2, .52, .06], dd: [.05, 1, 0], e: [.34, -.02, .1], es: [.6, .1, .8], pe: [.12, .0, .4, 0], pd: [-.12, 0, -.4, 0], et: 1.06 }],
    [1.6, 'fica', { d: [-.2, .54, .05], ol: [-.34, 0, 0] }], [2.05, 'io', G]] },
};
const machado = {
  guarda: { q: [0, -.085, 0], qr: [.08, -.2, 0], ci: [.1, -.05, 0], pt: [.2, -.1, 0], ol: [.06, 0, 0], d: [-.27, .1, .12], dd: [-.2, .62, -.72], e: [.22, -.02, .24], es: [.5, .1, .9], pe: [.15, .1, .35, 0], pd: [-.16, -.1, -.6, 0] },
  golpes: [
    { nome: 'Rachador', dur: 1.95, rastro: [[.5, .74]], fala: [[.3, 'poeira', 1], [.67, 'acerta', 1.5], [.67, 'racha', 1], [1.3, 'poeira', .6]], quadros: [
      [.26, 'sai', { q: [0, -.19, -.06], qr: [.2, -.35, 0], pt: [.3, -.25, 0], d: [-.32, -.1, -.08], dd: [-.3, -.2, -.9], e: [.2, -.02, .3], et: .88 }],
      [.47, 'sai', { av: .62, pu: .42, q: [0, .0, 0], qr: [-.1, -.2, 0], ci: [-.12, 0, 0], pt: [-.3, -.15, 0], d: [-.14, .47, .02], dd: [.08, .5, -.9], e: [.0, .44, .06], es: [1, .3, 0], pe: [.12, -.12, .2, .06], pd: [-.12, -.2, -.2, .1], et: 1.12 }],
      [.58, 'entra', { av: .88, pu: .28, pt: [.05, 0, 0], d: [-.08, .4, .26], dd: [.03, .95, .35], gu: [0, 0, 2] }],
      [.67, 'seco', { av: .96, pu: 0, q: [0, -.2, .05], qr: [.25, .05, 0], ci: [.28, .05, 0], pt: [.5, .1, 0], ol: [-.35, 0, 0], d: [-.03, -.1, .4], dd: [0, -.35, .95], gu: [0, -2, .4], e: [.28, -.06, .08], pe: [.16, .2, .3, 0], pd: [-.15, -.2, -.6, 0], et: .84 }],
      [1.0, 'fica', { q: [0, -.21, .04], et: 1 }],
      [1.12, 'io', { q: [0, -.17, -.02], pt: [.36, .1, .08], d: [-.05, -.05, .36], dd: [.05, -.28, .95], e: [.12, -.04, .36] }],
      [1.2, 'entra', { q: [0, -.2, .0], pt: [.45, .1, -.05], d: [-.03, -.09, .39] }],
      [1.36, 'sai', { q: [0, -.07, -.07], qr: [0, -.4, 0], ci: [0, -.15, 0], pt: [-.12, -.25, 0], ol: [0, 0, 0], d: [-.32, .24, .04], dd: [-.35, .8, -.2], gu: [0, 0, 0], e: [.24, .05, .24], av: .7 }],
      [1.62, 'io', { av: .15, d: [-.28, .14, .1], dd: [-.2, .65, -.65], pt: [.12, -.1, 0], pe: [.15, .1, .35, 0], pd: [-.16, -.1, -.6, 0] }], [1.8, 'sai', G]] },
    { nome: 'Redemoinho', dur: 1.95, rastro: [[.32, 1.12]], fala: [[.3, 'poeira', 1], [.5, 'acerta', .6], [.76, 'acerta', .7], [1.03, 'acerta', 1.2]], quadros: [
      [.28, 'sai', { q: [.03, -.14, -.04], qr: [.05, -.8, 0], ci: [.05, -.4, 0], pt: [.1, -.5, .1], d: [-.3, .02, -.2], dd: [-.6, .1, -.8], e: [.12, .08, .3], et: .92 }],
      [.42, 'entra', { av: .5, gi: 2.2, q: [0, -.1, 0], qr: [.05, 0, 0], ci: [.05, 0, 0], pt: [.08, 0, -.1], d: [-.5, .1, .06], dd: [-1, .04, .0], gu: [0, 0, 3], e: [.42, .06, -.04], es: [1, 0, 0], pe: [.1, .02, 0, .025], pd: [-.1, -.02, 0, .025] }],
      [1.0, 'seco', { av: .92, gi: PI * 5.85, dd: [-1, -.1, 0] }],
      [1.1, 'sai', { gi: PI * 6, q: [.02, -.16, .06], pt: [.3, .4, -.1], d: [.12, -.04, .34], dd: [.8, -.25, .45], gu: [2, 0, 0], e: [.3, .04, -.02], pe: [.17, .16, .3, 0], pd: [-.17, -.14, -.6, 0] }],
      [1.34, 'fica', { d: [.14, -.06, .3], q: [.03, -.17, .05] }], [1.62, 'io', { av: .15, q: [0, -.09, 0], pt: [.15, 0, 0], d: [-.2, .1, .2], dd: [-.1, .95, .1], gu: [0, 0, 0], e: [.22, 0, .24], es: [.5, .1, .9] }], [1.8, 'sai', G]] }],
  mania: { nome: 'Pisa e bufa', dur: 1.8, fala: [[.52, 'poeira', .7], [.95, 'poeira', .7]], quadros: [
    [.32, 'sai', { q: [-.05, -.06, 0], pt: [.05, -.2, -.1], pe: [.15, .12, .35, .13], ol: [0, 0, -.12], d: [-.3, .16, .1] }], [.5, 'entra', { q: [.03, -.11, .02], pt: [.32, 0, .06], pe: [.15, .12, .35, 0], d: [-.27, .06, .14], et: .95 }], [.76, 'sai', { q: [.05, -.06, 0], pt: [.05, .05, .1], pd: [-.16, -.06, -.6, .13], et: 1 }],
    [.94, 'entra', { q: [-.02, -.12, .02], pt: [.36, 0, -.04], pd: [-.16, -.06, -.6, 0], et: .95 }], [1.5, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.5, fala: [[.45, 'brilha'], [1.0, 'tremor']], quadros: [
    [.25, 'sai', { q: [0, -.2, 0], pt: [.45, 0, 0], ol: [.3, 0, 0], d: [-.3, -.12, .1], e: [.3, -.12, .1], et: .88 }], [.48, 'entra', { q: [0, 0, 0], pt: [-.35, 0, 0], ci: [-.12, 0, 0], ol: [-.55, 0, 0], d: [-.42, .42, .06], dd: [-.35, .95, .1], e: [.42, .4, .06], es: [.4, .2, 1], pe: [.17, 0, .4, 0], pd: [-.17, 0, -.4, 0], et: 1.1 }],
    [.7, 'io', { d: [-.41, .38, .08], q: [0, -.03, 0], pt: [-.28, .08, .05] }], [.95, 'io', { d: [-.43, .43, .05], q: [0, 0, 0], pt: [-.36, -.08, -.05] }], [1.7, 'fica', { ol: [-.6, 0, 0] }], [2.2, 'io', G]] },
};
const espadao = {
  guarda: { q: [0, -.055, 0], qr: [0, -.3, 0], ci: [.02, -.1, 0], pt: [.03, -.05, 0], d: [-.13, .0, .22], dd: [-.3, .72, -.62], du: 1, of: -.13, e: [.1, -.06, .3], pe: [.12, .12, .15, 0], pd: [-.13, -.12, -.8, 0] },
  golpes: [
    { nome: 'Varrida', dur: 1.95, rastro: [[.5, .84]], fala: [[.3, 'poeira', .6], [.66, 'acerta', 1.5], [.67, 'vento', 1]], quadros: [
      [.36, 'sai', { q: [-.05, -.14, -.07], qr: [.02, -.75, 0], ci: [0, -.4, 0], pt: [-.02, -.5, .1], d: [-.22, .02, -.02], dd: [-.62, .12, -.75], pe: [.12, .2, .3, 0], pd: [-.15, -.18, -1.1, 0], et: .93 }],
      [.5, 'fica', { q: [-.055, -.15, -.08], dd: [-.66, .08, -.72], av: .1 }],
      [.6, 'entra', { av: .9, q: [0, -.13, .04], qr: [.05, -.1, 0], ci: [.05, -.05, 0], pt: [.1, -.1, 0], d: [-.12, .03, .31], dd: [-.7, .0, .72], gu: [1.5, 0, 2] }],
      [.67, 'seco', { av: 1, qr: [.05, .35, 0], ci: [.05, .2, 0], pt: [.14, .25, 0], d: [.04, .03, .36], dd: [.3, -.04, .95], gu: [3, 0, 0], pd: [-.12, -.2, -.6, 0], et: 1.05 }],
      [.76, 'sai', { qr: [.03, .75, 0], ci: [.03, .4, 0], pt: [.06, .4, -.1], d: [.2, .06, .18], dd: [.9, .08, -.3], gu: [0, 0, -3], pd: [-.1, .1, .2, 0] }],
      [.88, 'sai', { d: [.2, .12, .06], dd: [.5, .35, -.8] }],
      [1.16, 'fica', { q: [.05, -.12, .03], dd: [.42, .45, -.8] }],
      [1.42, 'io', { av: .3, q: [0, -.05, 0], qr: [0, .1, 0], ci: [0, 0, 0], pt: [-.02, 0, 0], d: [.0, .16, .26], dd: [.05, 1, -.1], gu: [0, 0, 0], pd: [-.13, -.12, -.8, 0], pe: [.12, .12, .15, 0] }], [1.75, 'io', G]] },
    { nome: 'Queda do céu', dur: 2.25, rastro: [[.56, .86]], fala: [[.36, 'poeira', 1.2], [.8, 'acerta', 1.9], [.8, 'racha', 1.5], [.8, 'vento', 1]], quadros: [
      [.32, 'sai', { q: [0, -.21, -.05], qr: [.18, -.25, 0], pt: [.25, -.15, 0], d: [-.12, -.12, .18], dd: [-.3, -.3, -.9], et: .86 }],
      [.56, 'sai', { av: .55, pu: .62, q: [0, 0, 0], qr: [-.15, 0, 0], ci: [-.18, 0, 0], pt: [-.35, 0, 0], d: [-.05, .44, .0], dd: [.02, .35, -.95], pe: [.1, -.16, .1, .12], pd: [-.1, -.22, -.1, .05], et: 1.14 }],
      [.7, 'entra', { av: .85, pu: .5, pt: [-.1, 0, 0], d: [-.03, .42, .2], dd: [0, 1, .15], gu: [0, 0, 2] }],
      [.8, 'seco', { av: .94, pu: 0, q: [0, -.22, .04], qr: [.25, 0, 0], ci: [.28, 0, 0], pt: [.48, 0, 0], ol: [-.3, 0, 0], d: [-.01, -.08, .38], dd: [0, -.24, .97], gu: [0, -2, .3], pe: [.17, .18, .3, 0], pd: [-.16, -.2, -.6, 0], et: .82 }],
      [1.3, 'fica', { q: [0, -.225, .03], et: 1 }],
      [1.55, 'io', { q: [0, -.08, -.03], qr: [0, -.1, 0], ci: [0, 0, 0], pt: [.05, 0, 0], ol: [0, 0, 0], d: [-.04, .05, .3], dd: [0, .75, .6], gu: [0, 0, 0], av: .6 }],
      [1.85, 'io', { av: .1, d: [-.12, .06, .22], dd: [-.2, .9, -.3], pe: [.12, .12, .15, 0], pd: [-.13, -.12, -.8, 0] }], [2.08, 'sai', G]] }],
  mania: { nome: 'Finca a lâmina', dur: 2.6, fala: [[.5, 'poeira', .5]], quadros: [
    [.3, 'sai', { d: [-.02, .2, .3], dd: [0, -.5, .6], pt: [-.05, .1, 0], q: [0, -.03, 0], qr: [0, -.1, 0], pe: [.13, .0, .35, 0], pd: [-.13, 0, -.35, 0] }], [.5, 'entra', { d: [0, .1, .32], dd: [0, -1, .02], q: [0, -.07, 0], pt: [.12, 0, 0], of: -.05 }], [1.9, 'fica', { pt: [.15, 0, 0], ol: [.1, .3, 0], d: [0, .09, .32] }], [2.35, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.5, fala: [[.62, 'brilha']], quadros: [
    [.3, 'sai', { q: [0, -.14, 0], pt: [.2, .3, 0], d: [.02, -.1, .3], dd: [.6, -.4, .6], et: .93 }], [.62, 'sai', { q: [0, -.01, 0], pt: [-.18, 0, 0], ol: [-.3, 0, 0], d: [-.2, .5, .04], dd: [-.1, 1, .05], du: 0, e: [.32, -.06, .06], pe: [.13, 0, .4, 0], pd: [-.13, 0, -.4, 0], et: 1.06 }], [1.7, 'fica', { ol: [-.34, .1, 0] }], [2.2, 'io', G]] },
};
const MIRA = { q: [-.01, -.075, -.02], qr: [0, -.85, 0], ci: [0, -.2, 0], pt: [0, -.25, 0], e: [.05, .19, .53], dd: [.12, 1, 0], gu: [0, 0, 4], pe: [.05, .19, .5, 0], pd: [-.07, -.18, -1.3, 0] };
const arco = {
  guarda: { q: [-.03, -.04, 0], qr: [0, -.4, -.04], ci: [.0, -.1, .04], pt: [.03, -.1, .02], d: [-.27, -.14, .06], e: [.27, -.14, .16], dd: [.18, .75, .62], gu: [0, -1, 1.4], pe: [.12, .1, .5, 0], pd: [-.1, -.06, -.6, 0] },
  golpes: [
    { nome: 'Tiro firme', dur: 2.05, fala: [[.98, 'carrega', .3], [1.16, 'solta', 1]], quadros: [
      [.2, 'io', { q: [-.02, -.05, 0], qr: [0, -.65, 0], pt: [-.05, -.2, .08], ol: [.05, .1, 0], d: [-.24, .42, -.12], e: [.16, .0, .34], dd: [.25, .85, .4] }],
      [.28, 'fica', { d: [-.24, .4, -.13] }],
      [.5, 'io', { ...MIRA, e: [.06, .06, .46], dd: [.25, .9, .2], d: [.0, .08, .3], pr: 0 }],
      [.52, 'seco', { pr: 1 }],
      [.88, 'io', { ...MIRA, px: 1, pt: [-.05, -.32, 0], ol: [.02, .02, -.06] }],
      [1.13, 'fica', { px: 1.05, q: [-.015, -.085, -.03] }],
      [1.16, 'seco', { px: .1, pr: 0, d: [-.18, .2, -.12] }],
      [1.24, 'sai', { px: 0, d: [-.3, .2, -.26], pt: [.02, -.5, 0], e: [.06, .18, .55], dd: [.05, .82, .62], q: [-.01, -.07, -.035] }],
      [1.5, 'fica', { d: [-.31, .16, -.24], dd: [.05, .78, .66] }], [1.85, 'io', G]] },
    { nome: 'Salto e disparo duplo', dur: 2.0, fala: [[.18, 'poeira', 1], [.5, 'solta', .7], [.98, 'solta', .9], [.66, 'poeira', .7]], quadros: [
      [.16, 'sai', { ...MIRA, q: [0, -.18, .02], pt: [.2, -.2, 0], e: [.08, .06, .42], dd: [.35, .9, .1], pr: 1, px: .1, et: .88 }],
      [.4, 'sai', { ...MIRA, av: -.8, pu: .42, q: [0, -.02, 0], pt: [-.05, -.35, .1], px: .95, pe: [.08, .16, .5, .03], pd: [-.1, -.2, -1, .14], et: 1.1 }],
      [.5, 'fica', { pu: .4, av: -.95 }], [.52, 'seco', { px: 0, pr: 0, d: [-.24, .22, -.18], dd: [.05, .85, .5] }],
      [.68, 'entra', { av: -1.05, pu: 0, q: [0, -.19, -.02], pt: [.1, -.3, 0], d: [-.24, .36, -.12], pe: [.06, .2, .5, 0], pd: [-.1, -.22, -1.2, 0], et: .88 }],
      [.78, 'io', { q: [0, -.15, -.02], d: [.0, .16, .3], dd: [.12, 1, 0], et: 1 }], [.79, 'seco', { pr: 1, px: .05 }],
      [.94, 'io', { px: 1, pt: [-.02, -.35, 0] }], [.98, 'fica', {}], [1.0, 'seco', { px: 0, pr: 0, d: [-.2, .2, -.16] }],
      [1.08, 'sai', { d: [-.3, .18, -.25], dd: [.05, .8, .62] }], [1.3, 'fica', {}], [1.7, 'io', { ...G_(), av: 0 }]] }],
  mania: { nome: 'Testa a corda', dur: 2.0, quadros: [
    [.35, 'io', { e: [.14, .02, .34], dd: [.55, .8, .1], gu: [-.5, 0, 2], pt: [.1, -.1, 0], ol: [.3, .2, 0], d: [-.02, .02, .22] }], [.36, 'seco', { px: 0 }], [.75, 'io', { d: [-.08, .02, .14] }], [.8, 'entra', { d: [-.14, .06, .16] }], [1.2, 'fica', { ol: [.1, .45, .1] }], [1.7, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.3, fala: [[.6, 'brilha']], quadros: [
    [.3, 'sai', { q: [0, -.11, 0], pt: [.3, .1, 0], e: [.1, -.1, .3], d: [-.1, -.05, .28], et: .94 }], [.6, 'sai', { q: [.02, -.01, 0], qr: [0, .1, 0], pt: [-.14, .1, 0], ol: [-.22, 0, .08], e: [.32, .46, .06], dd: [.2, .95, .2], d: [-.25, -.04, .02], et: 1.05 }], [1.5, 'fica', {}], [2.0, 'io', G]] },
};
function G_() { return { q: [-.03, -.04, 0], qr: [0, -.4, -.04], ci: [.0, -.1, .04], pt: [.03, -.1, .02], d: [-.27, -.14, .06], e: [.27, -.14, .16], dd: [.18, .75, .62], gu: [0, -1, 1.4], pe: [.12, .1, .5, 0], pd: [-.1, -.06, -.6, 0], pr: 0, px: 0 }; }
const cajado = {
  guarda: { q: [-.02, -.035, 0], qr: [0, -.2, 0], pt: [.05, .05, 0], ol: [.04, 0, 0], d: [-.31, -.19, .16], dd: [-.03, 1, .06], e: [.28, -.03, .2], es: [0, 1, 0], pe: [.1, .04, .3, 0], pd: [-.1, -.04, -.4, 0] },
  golpes: [
    { nome: 'Lança arcana', dur: 2.35, fala: [[.5, 'runa', 1.7], [.5, 'poeira', .8], [.62, 'suga', .72], [1.42, 'solta', 1]], quadros: [
      [.1, 'entra', { d: [-.3, .04, .22], dd: [-.12, .2, 1], q: [0, -.05, 0], pt: [.02, -.15, 0] }], [.19, 'seco', { dd: [-.1, -1, .15], d: [-.32, .08, .22] }], [.28, 'seco', { dd: [-.16, -.1, -1], d: [-.32, .12, .16] }], [.37, 'seco', { dd: [-.05, 1, -.1], d: [-.3, .16, .18] }],
      [.5, 'entra', { d: [-.28, -.2, .22], dd: [0, 1, .02], q: [0, -.1, .02], pt: [.2, -.1, 0], ol: [.12, 0, 0], et: .92 }],
      [.62, 'fica', {}],
      [.95, 'io', { pu: .07, q: [0, 0, -.04], qr: [-.05, -.5, 0], ci: [-.08, -.2, 0], pt: [-.22, -.25, .05], ol: [-.1, 0, 0], d: [-.2, .42, .0], dd: [.08, 1, -.22], e: [.24, .2, .32], pe: [.08, .02, .2, .02], pd: [-.08, -.08, -.3, .03], et: 1.06 }],
      [1.25, 'fica', { pu: .1, d: [-.2, .45, -.04], dd: [.08, 1, -.34] }],
      [1.36, 'entra', { pu: 0, q: [0, -.12, .09], qr: [.1, .3, 0], ci: [.1, .2, 0], pt: [.2, .3, 0], ol: [-.1, 0, 0], d: [-.04, .16, .44], dd: [.04, .2, 1], e: [.34, .04, -.12], pe: [.11, .2, .1, 0], pd: [-.12, -.2, -.7, 0], et: 1.04 }],
      [1.44, 'sai', { q: [0, -.11, .03], d: [-.07, .2, .34], dd: [.02, .5, .9], pt: [.02, .15, 0] }], [1.75, 'fica', { dd: [.02, .42, .95] }], [2.15, 'io', G]] },
    { nome: 'Erupção', dur: 2.3, fala: [[.25, 'runa', 1.6], [.35, 'suga', .5], [1.02, 'racha', .8], [1.02, 'solo', 1]], quadros: [
      [.3, 'io', { d: [-.2, .1, .3], dd: [-.7, .7, .1], du: 1, of: .34, q: [0, -.09, 0], pt: [.12, .1, 0] }],
      [.78, 'io', { pu: .12, q: [0, .0, -.03], qr: [-.12, 0, 0], ci: [-.12, 0, 0], pt: [-.25, 0, 0], ol: [-.2, 0, 0], d: [-.18, .46, .06], dd: [.35, .95, 0], of: -.2, pe: [.09, -.02, .2, .02], pd: [-.09, -.1, -.2, .04], et: 1.08 }],
      [.9, 'fica', { pu: .15 }],
      [1.02, 'entra', { pu: 0, q: [0, -.21, .05], qr: [.2, 0, 0], ci: [.2, 0, 0], pt: [.35, 0, 0], ol: [-.35, 0, 0], d: [-.05, -.22, .34], dd: [0, 1, .12], of: .16, pe: [.13, .16, .3, 0], pd: [-.12, -.2, -.6, 0], et: .86 }],
      [1.55, 'fica', { q: [0, -.2, .04], et: 1 }], [1.95, 'io', { du: 0, ...{ q: [0, -.06, 0], pt: [.05, 0, 0], d: [-.3, -.1, .18] } }], [2.15, 'sai', G]] }],
  mania: { nome: 'Vira a página', dur: 2.4, quadros: [
    [.4, 'io', { e: [.36, .1, .22], ol: [.3, .5, 0], pt: [.08, .15, 0] }], [.7, 'sai', { e: [.24, .13, .32] }], [1.4, 'fica', { ol: [.34, .55, .06] }], [1.6, 'sai', { e: [.36, .1, .22] }], [2.1, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.6, fala: [[.6, 'brilha'], [.4, 'runa', 1.8]], quadros: [
    [.3, 'sai', { q: [0, -.1, 0], pt: [.2, 0, 0], ol: [.2, 0, 0] }], [.65, 'sai', { pu: .1, q: [0, 0, 0], pt: [-.2, 0, 0], ol: [-.3, 0, 0], d: [-.3, .42, .06], dd: [-.1, 1, 0], e: [.36, .34, .1], pe: [.08, .0, .2, .02], pd: [-.08, -.05, -.2, .03], et: 1.05 }], [1.8, 'fica', { pu: .14 }], [2.3, 'io', G]] },
};
const lua = {
  flutua: true,
  guarda: { pu: .09, q: [0, -.02, 0], qr: [.06, -.3, 0], ci: [-.04, 0, 0], pt: [.02, .05, 0], d: [-.33, -.04, .02], dd: [-.22, .9, -.32], e: [.27, -.02, .24], es: [0, 1, 0], pe: [.06, -.02, .1, 0], pd: [-.06, -.1, -.1, .02] },
  golpes: [
    { nome: 'Ceifa lunar', dur: 2.1, rastro: [[.38, .74], [1.0, 1.2]], fala: [[.1, 'suga', .3], [.66, 'crescente', .8], [1.13, 'crescente', 1.1]], quadros: [
      [.3, 'sai', { pu: .1, q: [-.03, -.05, -.03], qr: [0, -.8, 0], ci: [0, -.35, 0], pt: [0, -.4, .1], d: [-.28, .06, -.16], dd: [-.7, .25, -.65], e: [.18, .12, .3], et: .95 }],
      [.44, 'entra', { gi: 2.0, pu: .16, qr: [0, 0, 0], ci: [0, 0, 0], pt: [.05, 0, -.12], d: [-.46, .08, .06], dd: [-1, .05, .1], gu: [0, 0, 3], e: [.4, .1, 0] }],
      [.62, 'seco', { gi: PI * 2 - .3, pu: .2 }],
      [.7, 'sai', { gi: PI * 2, qr: [.05, .5, 0], ci: [0, .2, 0], pt: [.05, .4, -.12], d: [.12, .04, .34], dd: [.85, .1, .4], gu: [2, 0, 0], e: [.36, .1, -.06] }],
      [.92, 'fica', { d: [.18, .1, .22], dd: [.9, .3, -.1] }],
      [1.02, 'io', { q: [.02, -.05, -.04], qr: [0, .65, 0], d: [.2, .18, .1], dd: [.75, .5, -.4], pu: .14 }],
      [1.13, 'entra', { pu: .2, q: [0, 0, .05], qr: [.05, -.2, 0], ci: [0, -.2, 0], pt: [-.02, -.35, .14], d: [-.2, .22, .36], dd: [-.5, .55, .7], gu: [-3, 1, 0], e: [.3, -.02, .1], et: 1.06 }],
      [1.22, 'sai', { d: [-.42, .3, .04], dd: [-.75, .65, -.2], pt: [-.12, -.45, .16] }], [1.5, 'fica', { pu: .17, gu: [0, 0, 0] }], [1.9, 'io', G]] },
    { nome: 'Eclipse', dur: 2.7, fala: [[.3, 'runa', 1.9], [.4, 'orbe', 1.15], [1.67, 'desaba', 1]], quadros: [
      [.3, 'sai', { pu: .04, q: [0, -.1, 0], qr: [.1, 0, 0], pt: [.2, 0, 0], d: [-.2, -.08, .26], dd: [0, 1, .1], e: [.2, -.06, .26] }],
      [.75, 'io', { pu: .34, q: [0, 0, 0], qr: [-.1, 0, 0], ci: [-.15, 0, 0], pt: [-.3, 0, 0], ol: [-.35, 0, 0], d: [-.36, .4, .04], dd: [-.12, 1, .05], e: [.38, .38, .04], et: 1.08 }],
      [1.4, 'fica', { pu: .42, d: [-.34, .44, .02], e: [.36, .42, .02] }],
      [1.5, 'io', { pu: .44, d: [-.3, .48, -.06], dd: [-.05, .85, -.5], pt: [-.36, 0, 0] }],
      [1.62, 'entra', { pu: .16, q: [0, -.03, .06], qr: [.2, .1, 0], ci: [.15, 0, 0], pt: [.35, .1, 0], ol: [-.2, 0, 0], d: [-.1, .0, .44], dd: [0, .1, 1], e: [.2, -.02, .38], et: .92 }],
      [2.05, 'fica', { pu: .13, et: 1 }], [2.5, 'io', G]] }],
  mania: { nome: 'Gira a lua', dur: 2.0, quadros: [
    [.3, 'io', { d: [-.32, .08, .2], dd: [-.6, .75, .2], ol: [0, -.35, .08] }], [.55, 'seco', { dd: [-.2, -.2, 1] }], [.75, 'seco', { dd: [.1, -1, .1] }], [.95, 'seco', { dd: [-.2, -.1, -1] }], [1.2, 'sai', { dd: [-.2, 1, -.1], d: [-.33, .1, .14] }], [1.7, 'io', G]] },
  vitoria: { nome: 'Vitória', dur: 2.7, fala: [[.6, 'brilha'], [.4, 'runa', 1.9]], quadros: [
    [.3, 'sai', { q: [0, -.08, 0], pt: [.18, 0, 0] }], [.95, 'io', { gi: PI * 2, pu: .28, pt: [-.24, 0, 0], ol: [-.3, 0, 0], d: [-.32, .44, .04], dd: [-.1, 1, 0], e: [.38, .3, .04], et: 1.05 }], [1.9, 'fica', { pu: .32 }], [2.4, 'io', G]] },
};
export const JEITOS = { ferro: espada, espada, lamina: espada, machado, espadao, arco, arcoRunico: arco, galho: cajado, cajado, lua };

/* Reações, iguais para todos: só mexem no corpo, e a arma vem atrás. */
const REACAO = {
  leve: { dur: .72, quadros: [[.06, 'sai', { q: [0, -.07, -.09], qr: [-.12, .2, 0], ci: [-.12, .1, 0], pt: [-.3, .25, .12], ol: [-.3, .2, .15], av: -.06, et: .95 }], [.2, 'io', { q: [.02, -.09, -.05], pt: [.12, .1, -.05], ol: [.15, 0, 0], av: -.1, et: 1 }], [.55, 'io', G]] },
  forte: { dur: 1.15, fala: [[.2, 'poeira', .7]], quadros: [
    [.07, 'sai', { q: [0, -.05, -.13], qr: [-.28, .3, .06], ci: [-.22, .1, 0], pt: [-.42, .35, .2], ol: [-.5, .3, .2], d: [-.42, .24, .12], e: [.44, .2, .14], av: -.14, et: 1.05 }], [.24, 'sai', { av: -.36, q: [0, -.15, -.08], qr: [.05, .1, 0], pt: [.05, .15, -.1], ol: [-.1, 0, 0], d: [-.42, .02, .1], e: [.42, .0, .1], pe: [.13, .12, .3, 0], pd: [-.13, -.2, -.6, 0], et: .94 }],
    [.42, 'io', { q: [0, -.19, 0], pt: [.42, 0, 0], ol: [.2, 0, 0], d: [-.3, -.12, .16], e: [.3, -.1, .2] }], [.7, 'fica', { pt: [.38, 0, 0] }], [1.0, 'io', G]] },
  bloqueio: { dur: .85, fala: [[.02, 'tinido']], quadros: [[.05, 'sai', { q: [0, -.13, -.05], qr: [.05, -.45, 0], pt: [.15, -.2, 0], ol: [.1, 0, 0], e: [.06, .15, .32], es: [0, .1, 1] }], [.14, 'sai', { e: [.07, .13, .22], q: [0, -.16, -.1], av: -.08, pt: [.05, -.2, 0], et: .94 }], [.36, 'fica', { et: 1 }], [.68, 'io', G]] },
  cair: { dur: 1.5, fica: true, fala: [[.75, 'poeira', 1.3], [.75, 'tremor']], quadros: [
    [.08, 'sai', { q: [0, -.03, -.1], pt: [-.45, .3, .15], ol: [-.5, .2, .2], d: [-.4, .26, .1], e: [.42, .22, .1], av: -.08 }], [.36, 'io', { q: [0, -.25, 0], qr: [.1, 0, 0], pt: [.35, 0, .1], ol: [.4, 0, .1], d: [-.32, -.14, .1], e: [.32, -.14, .12], pe: [.1, -.02, .3, 0], pd: [-.1, -.06, -.3, 0] }],
    [.5, 'fica', {}], [.75, 'entra', { tb: [-1.5, .12], q: [0, -.06, 0], qr: [0, 0, 0], pt: [-.05, 0, 0], ol: [-.1, .4, .1], d: [-.42, .06, -.02], e: [.42, -.02, -.02] }], [.87, 'sai', { tb: [-1.36, .1], ol: [.15, .4, .1] }], [1.0, 'entra', { tb: [-1.52, .12], ol: [-.1, .5, .1] }], [1.5, 'fica', {}]] },
  levanta: { dur: 1.4, quadros: [[.02, 'seco', { tb: [-1.52, .12], d: [-.42, .06, -.02], e: [.42, -.02, -.02] }], [.4, 'io', { tb: [-.7, .05], pt: [.5, 0, 0], q: [0, -.2, 0], ol: [.2, 0, 0], d: [-.34, -.1, .1], e: [.36, -.16, .1] }], [.72, 'io', { tb: [0, 0], q: [0, -.24, 0], pt: [.45, 0, 0] }], [.92, 'fica', {}], [1.25, 'io', G]] },
};

const guardaDe = j => (j.x ??= poeEm(poeEm(new Float32Array(N), BASE), j.guarda));
function compila(j, clip) {
  const memo = (j.prontos ??= new Map()); if (memo.has(clip)) return memo.get(clip);
  let x = guardaDe(j).slice(); const L = [{ t: 0, e: EASE.io, x: null }];
  for (const [t, e, p] of clip.quadros) { const gi = x[ONDE.gi]; x = p === G ? guardaDe(j).slice() : poeEm(x.slice(), p); if (p === G) x[ONDE.gi] = gi; L.push({ t, e: EASE[e], x }); }
  if (!clip.fica && L.at(-1).t < clip.dur) L.push({ t: clip.dur, e: EASE.io, x }); memo.set(clip, L); return L;
}

/* ── Contas dos membros ── */
const _m = new T.Matrix4(), _x = V(), _y = V(), _z = V();
/* Orientação em que o osso aponta para `dir` (para baixo no repouso) e o lado +Z vai para `frente`. */
function osso(dir, frente) { _y.copy(dir).negate().normalize(); _z.copy(frente).addScaledVector(_y, -frente.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(_y.y, _y.z, _y.x).addScaledVector(_y, -(_y.y * _y.x + _y.z * _y.y + _y.x * _y.z)); _z.normalize(); _x.crossVectors(_y, _z); return new T.Quaternion().setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
/* Punho: a arma sai pelo +Z da mão e o fio pelo -Y, que é a frente dos dedos. */
function punho(dir, fio) { _z.copy(dir).normalize(); _y.copy(fio).negate(); _y.addScaledVector(_z, -_y.dot(_z)); if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0).addScaledVector(_z, -_z.y); _y.normalize(); _x.crossVectors(_y, _z); return new T.Quaternion().setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
function dobra(A, alvo, l1, l2, polo) {
  const u = alvo.clone().sub(A), D = lim(u.length(), .05, l1 + l2 - .003); u.normalize(); const p = polo.clone().addScaledVector(u, -polo.dot(u)).normalize(), c = lim((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1);
  return { meio: A.clone().addScaledVector(u, l1 * c).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - c * c))), fim: A.clone().addScaledVector(u, D), p };
}
const eul = new T.Euler(0, 0, 0, 'YXZ'), giro = (x, i) => new T.Quaternion().setFromEuler(eul.set(x[i], x[i + 1], x[i + 2], 'YXZ'));
const PASSO = 1 / 120, TOPO = .075, TORN = .073, QUADRIL = .56, PERNA = .457;

/* ── O animador de uma miniatura ── */
export class Animador {
  constructor(mini) {
    this.mini = mini; this.onde = ONDE; this.t = Math.random() * 9; this.sobra = 0; this.acao = null; this.alcance = 1; this.vel = V(); this.olhar = 0; this.olharT = 1; this.maniaT = 5 + Math.random() * 6; this.velho = null; this.rota = null; this.baixa = 0; this.solo = TOPO; this.tomba = false; this.balanco = { x: 0, z: 0, vx: 0, vz: 0 };
    this.pes = { E: { x: 0, z: 0, g: 0, y: TOPO, k: 1 }, D: { x: 0, z: 0, g: 0, y: TOPO, k: 1 } }; this.troca();
  }
  /* A arma mudou: assume a guarda nova. */
  troca() { this.j = JEITOS[this.mini.skin.pecas.arma] || espada; this.x = guardaDe(this.j).slice(); this.v = new Float32Array(N); this.alvo = this.x.slice(); this.acao = null; this.tomba = false; this.assenta(); }
  /* Põe os pés no lugar de uma vez (nasceu, trocou de casa ou de roupa). */
  assenta() { this.quadro(); for (const L of ['E', 'D']) { const p = this.pes[L], d = this.mundo(this.x[ONDE[L === 'E' ? 'pe' : 'pd']], this.x[ONDE[L === 'E' ? 'pe' : 'pd'] + 1]); Object.assign(p, { x: d.x, z: d.z, g: this.A + this.x[ONDE[L === 'E' ? 'pe' : 'pd'] + 2], y: this.chao(d.x, d.z), k: 1 }); } this.velho = null; this.vel.set(0, 0, 0); }
  toca(clip, { alcance = 1, ouve, fim } = {}) { this.acao = { clip, L: compila(this.j, clip), t: 0, i: 0, alcance, ouve, fim, de: this.alvo.slice(), fala: (clip.fala || []).slice().sort((a, b) => a[0] - b[0]) }; this.rota = null; this.maniaT = 6 + Math.random() * 7; return clip; }
  reage(nome, op) { this.tomba = nome === 'cair'; return this.toca(REACAO[nome], op); }
  /* Posição do corpo no tabuleiro: a base fica na casa, a figura sai dela para golpear. */
  quadro() { const g = this.mini.grupo, a = g.rotation.y, z = this.x[ONDE.av]; this.A = a + this.x[ONDE.gi]; this.O = V(g.position.x + Math.sin(a) * z, 0, g.position.z + Math.cos(a) * z); this.c = Math.cos(this.A); this.s = Math.sin(this.A); }
  mundo(x, z) { return { x: this.O.x + x * this.c + z * this.s, z: this.O.z - x * this.s + z * this.c }; }
  local(x, z) { const a = x - this.O.x, b = z - this.O.z; return { x: a * this.c - b * this.s, z: a * this.s + b * this.c }; }
  chao(x, z) { const g = this.mini.grupo.position; return Math.hypot(x - g.x, z - g.z) < .37 ? TOPO : .004; }

  miraAlvo(h) {
    const a = this.alvo, g = guardaDe(this.j), c = this.acao;
    if (c) {
      c.t += h; while (c.fala.length && c.t >= c.fala[0][0]) { const f = c.fala.shift(); c.ouve?.(f[1], f[2] ?? 1); }
      while (c.i < c.L.length - 2 && c.t > c.L[c.i + 1].t) c.i++;
      const A = c.L[c.i], B = c.L[c.i + 1], f = B.e(lim((c.t - A.t) / Math.max(1e-4, B.t - A.t), 0, 1)), ax = A.x || c.de; for (let i = 0; i < N; i++) a[i] = mix(ax[i], B.x[i], f);
      a[ONDE.pr] = f > .5 ? B.x[ONDE.pr] : ax[ONDE.pr]; a[ONDE.av] *= A.x ? c.alcance : f * c.alcance; if (!A.x) a[ONDE.av] = mix(c.de[ONDE.av], B.x[ONDE.av] * c.alcance, f);
      if (c.t >= c.clip.dur && !c.clip.fica) { const v = Math.round(this.x[ONDE.gi] / (PI * 2)) * PI * 2; this.x[ONDE.gi] -= v; a[ONDE.gi] = 0; this.acao = null; this.tomba = false; c.fim?.(); }
    } else a.set(g);
    /* Vida: respira, troca o peso de perna e olha em volta. */
    const t = this.t, calma = c && !c.clip.nome?.startsWith('V') ? .35 : 1, r = Math.sin(t * 1.9), r2 = Math.sin(t * 1.9 - .7), vq = lim(this.vel.length() / 1.2, 0, 1);
    if (this.tomba) return;
    a[ONDE.pt] += r * .028 * calma; a[ONDE.d + 1] += r2 * .011 * calma; a[ONDE.e + 1] += r2 * .013 * calma; a[ONDE.q + 1] += r * .005 * calma; a[ONDE.q] += Math.sin(t * .53) * .016 * calma * (1 - vq); a[ONDE.qr + 2] += Math.sin(t * .53) * .03 * calma * (1 - vq); a[ONDE.dd] += Math.sin(t * 1.13) * .03 * calma; a[ONDE.dd + 2] += Math.sin(t * .9 + 1) * .03 * calma;
    if (this.j.flutua) a[ONDE.pu] += Math.sin(t * 1.5) * .022 * (1 - vq * .5);
    if (!c) { this.olharT -= h; if (this.olharT < 0) { this.olharT = 1.4 + Math.random() * 2.6; this.olhar = Math.random() < .45 ? 0 : (Math.random() - .5) * .9; } a[ONDE.ol + 1] += this.olhar * (1 - vq); a[ONDE.ol + 2] += this.olhar * .12; }
    /* Andando: tronco de frente, inclinado, e braços contra as pernas. */
    if (vq > .02 && !c) { const E = this.local(this.pes.E.x, this.pes.E.z), D = this.local(this.pes.D.x, this.pes.D.z), b = lim(E.z - D.z, -.35, .35) * vq; for (const k of ['qr', 'ci', 'pt']) a[ONDE[k] + 1] *= 1 - .8 * vq; a[ONDE.pt] += .12 * vq; a[ONDE.qr + 1] -= b * .5; a[ONDE.pt + 1] += b * .9; a[ONDE.d + 2] += b * .28; a[ONDE.e + 2] -= b * .28; a[ONDE.d + 1] += Math.abs(b) * .08; a[ONDE.dd + 2] += b * .25;
      for (const [k, s] of [['pe', 1], ['pd', -1]]) { a[ONDE[k]] = mix(a[ONDE[k]], s * .075, vq); a[ONDE[k] + 1] *= 1 - vq; a[ONDE[k] + 2] *= 1 - .8 * vq; } }
  }
  molas(h) { const x = this.x, v = this.v, a = this.alvo; for (let i = 0; i < N; i++) { const w = W[i]; if (!w) { x[i] = a[i]; continue; } v[i] += ((a[i] - x[i]) * w * w - 2 * Z[i] * w * v[i]) * h; x[i] += v[i] * h; } }

  pisa(h) {
    const x = this.x, pu = x[ONDE.pu], vel = this.vel, vq = Math.hypot(vel.x, vel.z);
    for (const L of ['E', 'D']) {
      const p = this.pes[L], o = this.pes[L === 'E' ? 'D' : 'E'], i = ONDE[L === 'E' ? 'pe' : 'pd'], d = this.mundo(x[i], x[i + 1]), g = this.A + x[i + 2], alto = Math.max(0, x[i + 3]), solta = pu > .02 || alto > .012; p.inc ??= 0;
      if (solta) { const f = 1 - Math.exp(-h * 38); p.x += (d.x - p.x) * f; p.z += (d.z - p.z) * f; p.g += volta(g - p.g) * f; p.y = this.chao(this.O.x, this.O.z) * (pu > .02 ? 0 : 1) + (pu > .02 ? Math.max(this.solo + pu + alto, this.chao(p.x, p.z)) : alto); p.k = 1; p.inc += ((pu > .02 ? .55 : .2) - p.inc) * f; p.solta = true; continue; }
      if (p.solta) { p.solta = false; p.k = 1; }
      const lx = d.x + vel.x * .11, lz = d.z + vel.z * .11;
      if (p.k < 1) { p.k = Math.min(1, p.k + h / p.dur); const f = EASE.io(p.k); p.x = mix(p.ax, lx, f); p.z = mix(p.az, lz, f); p.g = p.ag + volta(g - p.ag) * f; p.y = mix(p.ay, this.chao(p.x, p.z), f) + Math.sin(p.k * PI) * p.arco; p.inc = (p.k < .5 ? .5 : -.28) * Math.sin(p.k * PI) * lim(p.arco * 12, 0, 1); if (p.k >= 1 && vq > .6) this.mini.pisou?.(p.x, p.z); continue; }
      p.y += (this.chao(p.x, p.z) - p.y) * (1 - Math.exp(-h * 40)); p.inc *= Math.exp(-h * 25);
      const dist = Math.hypot(lx - p.x, lz - p.z), limite = .035 + .1 * lim(vq, 0, 1); if ((dist > limite || Math.abs(volta(g - p.g)) > .4) && (o.k >= 1 && (dist >= (o.falta || 0) - .01) || dist > .34)) Object.assign(p, { k: 0, ax: p.x, az: p.z, ag: p.g, ay: p.y, dur: lim(.23 - dist * .16 - vq * .03, .095, .22), arco: .025 + Math.min(.11, dist * .24) }); p.falta = dist;
    }
  }
  /* Resolve o corpo inteiro no espaço do personagem. */
  resolve(h) {
    const x = this.x, c = this.r ??= {}, m = this.mini, voa = x[ONDE.pu] > .02, qH = giro(x, ONDE.qr);
    const sE = this.pes.E, sD = this.pes.D, lE = this.local(sE.x, sE.z), lD = this.local(sD.x, sD.z); c.torE = V(lE.x, sE.y + TORN, lE.z); c.torD = V(lD.x, sD.y + TORN, lD.z);
    const piso = Math.min(this.chao(sE.x, sE.z), this.chao(sD.x, sD.z)); if (!voa) this.solo += (piso - this.solo) * (1 - Math.exp(-h * 16));
    const P = V(x[ONDE.q], this.solo + QUADRIL + x[ONDE.q + 1] + Math.max(0, x[ONDE.pu]), x[ONDE.q + 2]), anca = s => V(s * .09, -.03, 0).applyQuaternion(qH).add(P); let teto = 9;
    if (!voa) for (const [s, tor] of [[1, c.torE], [-1, c.torD]]) { const a = anca(s), hh = Math.hypot(a.x - tor.x, a.z - tor.z), L = PERNA + .022; teto = Math.min(teto, tor.y + Math.sqrt(Math.max(.02, L * L - hh * hh)) - a.y); }
    this.baixa += (Math.min(0, teto) - this.baixa) * (1 - Math.exp(-h * 45)); P.y += this.baixa; c.P = P; c.qH = qH;
    c.qC = qH.clone().multiply(giro(x, ONDE.ci)); const pC = V(0, .06, 0).applyQuaternion(qH).add(P); c.pP = V(0, .13, 0).applyQuaternion(c.qC).add(pC); c.qP = c.qC.clone().multiply(giro(x, ONDE.pt)); c.qO = giro(x, ONDE.ol); c.qO.slerp(c.qP, .18);
    for (const [L, s] of [['E', 1], ['D', -1]]) { const A = anca(s), tor = c['tor' + L], p = this.pes[L], frente = V(Math.sin(p.g - this.A) * .55 + s * .12, 0, Math.cos(p.g - this.A)), al = tor.clone(), falta = A.distanceTo(tor) - PERNA; if (falta > 0) al.y += falta * 1.15; const k = dobra(A, al, .235, .225, frente); c['coxa' + L] = osso(k.meio.clone().sub(A), k.p); c['canela' + L] = osso(k.fim.clone().sub(k.meio), k.p); c['pe' + L] = new T.Quaternion().setFromEuler(eul.set(p.inc + Math.max(0, falta) * 5, p.g - this.A, 0, 'YXZ')); }
    /* Braços: primeiro o da arma, depois o outro, que pode ajudar a segurar. */
    const dir = V(x[ONDE.dd], x[ONDE.dd + 1], x[ONDE.dd + 2]).normalize(), gume = V(x[ONDE.gu], x[ONDE.gu + 1], x[ONDE.gu + 2]), arq = m.ehArco, pri = arq ? 'E' : 'D', seg = arq ? 'D' : 'E', mao = L => V(x[ONDE[L === 'E' ? 'e' : 'd']], x[ONDE[L === 'E' ? 'e' : 'd'] + 1], x[ONDE[L === 'E' ? 'e' : 'd'] + 2]).add(c.pP);
    const braco = (L, alvo, armado, fr) => {
      const s = L === 'E' ? 1 : -1, om = V(s * .205, .185, 0), O = om.clone().applyQuaternion(c.qP).add(c.pP), est = alvo.distanceTo(O), sobe = lim((est - .3) * .35, 0, .045); if (sobe) { O.addScaledVector(alvo.clone().sub(O).normalize(), sobe); } c['om' + L] = O;
      const polo = V(s * .75, -.85, -.42).applyQuaternion(c.qP); let q = null, pulso = alvo.clone();
      if (armado) { for (let n = 0; n < 2; n++) { const k = dobra(O, pulso, .19, .18, polo), f = k.fim.clone().sub(k.meio).normalize().multiplyScalar(.7).add(gume); q = punho(dir, f); pulso = alvo.clone().sub(V(0, -.04, .005).applyQuaternion(q)); } }
      const k = dobra(O, pulso, .19, .18, polo); c['braco' + L] = osso(k.meio.clone().sub(O), k.p.clone().negate()); const ab = k.fim.clone().sub(k.meio); c['ante' + L] = fr ? (() => { const y = ab.clone().normalize(), f = V().crossVectors(fr, y.negate()); return osso(ab, f); })() : osso(ab, k.p.clone().negate()); c['mao' + L] = q || c['ante' + L].clone(); return k.fim;
    };
    const fim = braco(pri, mao(pri), true); c.pega = V(0, -.04, .005).applyQuaternion(c['mao' + pri]).add(fim); c.dir = dir; c.fio = V(0, -1, 0).applyQuaternion(c['mao' + pri]);
    let b = mao(seg); if (arq) { c.no = c.pega.clone().addScaledVector(c.fio, -(.17 + .24 * lim(x[ONDE.px], 0, 1.1))); if (x[ONDE.pr] > .5) b = c.no.clone().addScaledVector(c.fio, -.045); } else if (x[ONDE.du] > .01) b.lerp(c.pega.clone().addScaledVector(dir, x[ONDE.of]), lim(x[ONDE.du], 0, 1));
    braco(seg, b, !arq && x[ONDE.du] > .5, m.temEscudo && seg === 'E' ? V(x[ONDE.es], x[ONDE.es + 1], x[ONDE.es + 2]) : null);
  }
  aplica() {
    const J = this.mini.J, c = this.r, x = this.x, loc = (n, pai, q) => J[n].quaternion.copy(pai).invert().multiply(q), e = lim(x[ONDE.et], .7, 1.3), g = this.mini.corpo; g.position.set(0, 0, x[ONDE.av]); g.rotation.y = x[ONDE.gi];
    const tb = x[ONDE.tb]; J.raiz.rotation.set(tb, 0, x[ONDE.tb + 1]); J.raiz.position.set(0, Math.abs(Math.sin(tb)) * .19, 0); J.raiz.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e));
    J.quadril.position.copy(c.P); J.quadril.quaternion.copy(c.qH); loc('cintura', c.qH, c.qC); loc('peito', c.qC, c.qP); loc('cabeca', c.qP, c.qO); const inv = c.qP.clone().invert();
    for (const L of ['E', 'D']) { loc('coxa' + L, c.qH, c['coxa' + L]); loc('canela' + L, c['coxa' + L], c['canela' + L]); loc('pe' + L, c['canela' + L], c['pe' + L]); J['braco' + L].position.copy(c['om' + L]).sub(c.pP).applyQuaternion(inv); loc('braco' + L, c.qP, c['braco' + L]); loc('ante' + L, c['braco' + L], c['ante' + L]); loc('mao' + L, c['ante' + L], c['mao' + L]); }
  }
  /* Caminha pelo tabuleiro. pontos: [[x, z], ...] */
  anda(pontos, fim, veloc = 1.25) { this.acao = null; this.rota = { L: pontos.map(p => [...p]), v: 0, fim, veloc, volta: this.mini.grupo.rotation.y }; }
  caminha(h) {
    const r = this.rota, g = this.mini.grupo; if (!r) return; const p = r.L[0], ult = r.L.length < 2;
    if (!p) { const d = volta(r.volta - g.rotation.y); g.rotation.y += d * (1 - Math.exp(-h * 9)); if (Math.abs(d) < .03) { this.rota = null; r.fim?.(); } return; }
    const dx = p[0] - g.position.x, dz = p[1] - g.position.z, D = Math.hypot(dx, dz), d = volta(Math.atan2(dx, dz) - g.rotation.y); g.rotation.y += d * (1 - Math.exp(-h * 10)); const quer = Math.abs(d) > .9 ? .1 : r.veloc * (ult ? lim(D / .3, .15, 1) : 1); r.v += lim(quer - r.v, -h * 6, h * 4.5);
    if (D < .02) { r.L.shift(); if (!r.L.length) r.v = 0; } else { const k = Math.min(1, r.v * h / D); g.position.x += dx * k; g.position.z += dz * k; }
  }
  anima(dt) {
    this.sobra = Math.min(this.sobra + dt, .1); const amostras = this.amostras = [];
    if (!this.acao && !this.rota && !this.tomba) { this.maniaT -= dt; if (this.maniaT < 0 && this.mini.vivo !== false) { this.toca(this.j.mania, { ouve: this.mini.ouve }); } }
    let fez = false; while (this.sobra >= PASSO - 1e-6 || !this.r) {
      const h = PASSO; this.sobra -= h; this.t += h; this.caminha(h); this.miraAlvo(h); this.molas(h); this.quadro();
      const c = V(this.O.x, 0, this.O.z); if (this.velho) { const vx = (c.x - this.velho.x) / h, vz = (c.z - this.velho.z) / h, f = 1 - Math.exp(-h * 14); if (Math.hypot(vx, vz) > 25) this.assenta(); else { this.vel.x += (vx - this.vel.x) * f; this.vel.z += (vz - this.vel.z) * f; } } this.velho = c;
      this.pisa(h); this.resolve(h); fez = true;
      /* Pano solto (robe, pluma, cabelo) balança contra o movimento. */
      const b = this.balanco, l = { x: this.vel.x * this.c - this.vel.z * this.s, z: this.vel.x * this.s + this.vel.z * this.c }, rx = -lim(l.x, -3, 3) * .07 - this.v[ONDE.pt + 1] * .006, rz = -lim(l.z, -3, 3) * .07 + this.v[ONDE.pt] * .01; b.vx += ((rx - b.x) * 90 - 6.5 * b.vx) * h; b.vz += ((rz - b.z) * 90 - 6.5 * b.vz) * h; b.x += b.vx * h; b.z += b.vz * h;
      const a = this.acao, corta = a?.clip.rastro?.some(([i, f]) => a.t >= i && a.t <= f); if (this.mini.fio) { const F = this.mini.fio, w = k => { const p = this.r.pega.clone().addScaledVector(this.r.dir, k), q = this.mundo(p.x, p.z); return V(q.x, p.y, q.z); }; amostras.push(corta ? [w(F[0]), w(F[1])] : null); }
      if (this.sobra < PASSO - 1e-6) break;
    }
    if (fez) this.aplica();
  }
}

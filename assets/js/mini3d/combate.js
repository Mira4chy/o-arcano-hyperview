/* Liga os golpes aos efeitos: cada "fala" da animação vira impacto, poeira, flecha ou magia. */
import * as T from 'three';
import { flecha } from './pecas.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
/* A que distância do alvo cada arma para. */
const PERTO = { espada: .86, adaga: .7, machado: .86, espadao: 1.08, martelo: .98, lanca: 1.32, manoplas: .6, chicote: 1.95 };

export class Combate {
  constructor(fx, numero = () => { }) { this.fx = fx; this.numero = numero; this.rastros = new Map(); }
  /* Efeitos que qualquer animação pode pedir, com ou sem alvo. */
  ouve(m, alvo, op = {}) {
    const fx = this.fx, cor = m.skin.efeito, chao = () => V().setFromMatrixPosition(m.corpo.matrixWorld).setY(0), peito = () => V(0, .06, 0).applyMatrix4(alvo.J.peito.matrixWorld), frente = () => { const a = m.anim.A; return V(Math.sin(a), 0, Math.cos(a)); };
    const acerta = (k, p) => {
      p ??= peito().addScaledVector(frente(), -.16); const bloqueia = alvo.temEscudo && op.bloqueia; fx.impacto(p, bloqueia ? '#ffe9c0' : cor, bloqueia ? k * .6 : k); fx.onda(V(alvo.grupo.position.x, 0, alvo.grupo.position.z), cor, .6 + k * .35);
      const fala = this.ouve(alvo, m); if (bloqueia) alvo.reage('bloqueio', null, { ouve: fala }); else if (op.mata && k >= 1) alvo.reage('cair', cor, { ouve: fala }); else alvo.reage(k >= 1 ? 'forte' : 'leve', cor, { ouve: fala });
      this.numero(alvo, bloqueia ? Math.round((op.dano || 12) * k * .3) : Math.round((op.dano || 12) * k), bloqueia);
    };
    const f = {
      poeira: k => fx.poeira(chao(), 5 + 5 * k | 0, .5 + .5 * k), tremor: () => { fx.tremor = .035; }, racha: k => fx.racha(chao().addScaledVector(frente(), alvo && m.fio?.[1] < .7 ? .62 : .8), cor, k), vento: () => fx.onda(chao(), cor, 1.25, .4),
      tinido: () => { const p = m.ponto(m.temEscudo ? 'anteE' : 'maoD', m.temEscudo ? [.13, -.1, .03] : [0, 0, 0]); fx.estrela(p, '#ffe9c0', .45); fx.faiscas(p, '#ffe9c0', { n: 9, forca: 1.9, tam: .02 }); },
      brilha: () => { const p = m.ponta ? m.ponto('ponta') : m.ehArco ? m.ponto('arma', [0, .45, 0]) : m.ponto('arma', [0, m.fio?.[1] || .5, 0]); fx.estrela(p, cor, .75, .32); fx.faiscas(p, cor, { n: 22, forca: 2.2 }); fx.clareia(p, cor, 4); fx.onda(chao(), cor, .9); },
      estala: k => { const p = alvo ? peito().addScaledVector(frente(), -.2) : m.ponto('chicote'); fx.estrela(p, '#ffe9c0', .7 * k, .16); fx.faiscas(p, cor, { n: 12, forca: 2.4 * k, tam: .022 }); },
      runa: d => fx.runa(chao(), cor, 1.05, d), suga: d => fx.suga(() => m.ponto('ponta'), cor, d), carrega: d => fx.suga(() => m.ponto('arma', [0, 0, .3]), cor, d, 14),
    };
    if (alvo) Object.assign(f, {
      acerta: k => acerta(k), pancada: k => acerta(k, peito().addScaledVector(frente(), -.2)),
      solta: k => { if (m.ehArco || m.ehBesta) { const x = new T.Group(); flecha(x, m.m, m.ehBesta ? .6 : 1); fx.tiro(x, m.ehBesta ? m.ponto('arma', [0, .5, 0]) : m.ponto('arma', [0, 0, .1]), peito(), cor, () => acerta(k)); } else { const o = m.ponto('ponta'); fx.estrela(o, cor, .8); fx.magia(o, peito(), cor, () => { acerta(1.25 * k); fx.explosao(peito(), cor, 1.1); fx.poeira(alvo.grupo.position, 9); }); } },
      crescente: k => fx.crescente(m.ponto('peito', [0, .02, .3]), peito(), cor, k, () => { acerta(k); fx.poeira(alvo.grupo.position, 6); }),
      solo: k => fx.solo(chao().addScaledVector(frente(), .35), V(alvo.grupo.position.x, 0, alvo.grupo.position.z), cor, () => acerta(1.25 * k)),
      orbe: d => fx.orbe(V(alvo.grupo.position.x, 2.05, alvo.grupo.position.z), cor, d), desaba: k => fx.desaba(peito(), cor, () => { acerta(1.5 * k); fx.explosao(peito(), cor, 1.25); fx.racha(V(alvo.grupo.position.x, 0, alvo.grupo.position.z), cor, 1.1); fx.poeira(alvo.grupo.position, 11, 1.2); }),
    });
    return (n, k) => f[n]?.(k);
  }
  /* op: { golpe, dano, bloqueia, mata, fim } */
  golpear(m, alvo, op = {}) {
    const D = Math.hypot(alvo.grupo.position.x - m.grupo.position.x, alvo.grupo.position.z - m.grupo.position.z), alcance = m.ehArco || m.ehBesta ? .5 : PERTO[m.skin.pecas.arma] ? Math.max(0, D - PERTO[m.skin.pecas.arma]) : 1;
    return m.golpe(op.golpe || 0, { alcance, ouve: this.ouve(m, alvo, op), fim: op.fim });
  }
  /* Chamar a cada quadro, depois de animar as miniaturas. */
  passo(dt, minis) {
    for (const m of minis) { let r = this.rastros.get(m); if (!r) this.rastros.set(m, r = this.fx.rastro(m.skin.efeito)); r.cor(m.skin.efeito); r.passo(dt, m.anim.amostras || []); m.pisou ??= (x, z) => this.fx.poeira(V(x, 0, z), 2, .35); m.ouve ??= (n, k) => this.ouve(m)(n, k); }
    for (const [m, r] of this.rastros) if (!minis.includes(m)) { r.fim(); this.rastros.delete(m); }
  }
}

/* Os cinco monstros do Arcano: silhuetas modeladas no Blender (ferramentas/cenario). Só a cor muda.
   Usam os mesmos comandos da Miniatura (golpe, reage, anda, anima), então lutam no mesmo tabuleiro. */
import * as T from 'three';
import { PI, V, cil, aro, poe } from './formas.js';
import { peca } from './cenario.js';
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), sua = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), sin = Math.sin, abs = Math.abs;
/* partes: quem prende em quem. alto: altura da cabeça, para números e mira. */
export const MONSTROS = {
  fera: { nome: 'Fera', cor: '#7f8fd0', alto: .8, partes: { cabeca: 'corpo', mandibula: 'cabeca', perna0: 'corpo', perna1: 'corpo', perna2: 'corpo', perna3: 'corpo', cauda: 'corpo' }, golpes: ['Mordida', 'Bote'] },
  aranha: { nome: 'Aranha', cor: '#9a5bd0', alto: .55, partes: { cabeca: 'corpo', ...Object.fromEntries([...Array(8)].map((_, i) => ['perna' + i, 'corpo'])) }, golpes: ['Ferroada', 'Salto'] },
  espectro: { nome: 'Espectro', cor: '#4fc7b8', alto: 1.1, partes: { cabeca: 'corpo', bracoE: 'corpo', bracoD: 'corpo' }, golpes: ['Garras', 'Abraço frio'] },
  colosso: { nome: 'Colosso', cor: '#d0705a', alto: 1.1, partes: { cabeca: 'corpo', bracoE: 'corpo', bracoD: 'corpo', pernaE: null, pernaD: null }, golpes: ['Murro', 'Pancada no chão'] },
  serpente: { nome: 'Serpente', cor: '#7dbb52', alto: 1.05, partes: { tronco: 'corpo', pescoco: 'tronco', cabeca: 'pescoco', mandibula: 'cabeca' }, golpes: ['Bote', 'Rabada'] },
};
const PERTO = { fera: .82, aranha: .72, espectro: .72, colosso: .84, serpente: .7 };
export const monstro = (id, cor) => { const M = MONSTROS[id] ? id : 'fera'; return { id: M, monstro: M, nome: MONSTROS[M].nome, efeito: cor || MONSTROS[M].cor, pecas: { arma: M }, cores: { brilho: cor || MONSTROS[M].cor } }; };
const rampa = (() => { const t = new T.DataTexture(new Uint8Array([60, 120, 195, 255]), 4, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();

export class Monstro {
  constructor(skin) {
    this.skin = structuredClone(skin); this.id = skin.monstro; this.tipo = MONSTROS[this.id]; this.grupo = new T.Group(); this.corpo = new T.Group(); this.grupo.add(this.corpo); this.perto = PERTO[this.id];
    this.t = Math.random() * 9; this.passada = 0; this.v = 0; this.bate = 0; this.queda = 0; this.clarao = 0; this.temEscudo = this.ehArco = this.ehBesta = false; this.fio = this.arma = this.ponta = this.capa = null; this.tiras = []; this.med = { alt: 1 };
    this.anim = { A: 0, amostras: [], acao: null, rota: null, tomba: false, vel: V(), assenta() { }, x: [], maniaT: 6 + Math.random() * 8 };
    const cor = new T.MeshToonMaterial({ vertexColors: true, gradientMap: rampa }), olho = new T.MeshBasicMaterial({ color: new T.Color('#ffe08a').multiplyScalar(1.7) }), base = new T.MeshToonMaterial({ color: '#2c2340', gradientMap: rampa }); this.m = { corpo: cor, olho, base }; this.pintar(this.skin.efeito);
    this.P = {}; const faz = (n, pai) => { const g = new T.Group(), L = peca(`${this.id}.${n}`); g.rotation.order = 'YXZ'; g.name = n; g.pino = V(...L[0].p); L.forEach(q => { const x = new T.Mesh(q.geo, this.m[q.m]); x.castShadow = x.receiveShadow = true; g.add(x); }); (pai ? this.P[pai] : this.corpo).add(g); g.casa = g.pino.clone().sub(pai ? this.P[pai].pino : V()); g.position.copy(g.casa); this.P[n] = g; };
    faz('corpo', null); for (const n in this.tipo.partes) faz(n, this.tipo.partes[n]); this.J = { peito: this.P.corpo, cabeca: this.P.cabeca, maoD: this.P.bracoD || this.P.cabeca };
    this.disco = poe(this.grupo, cil(.37, .4, .07, 40), base, [0, .035, 0]); this.anel = poe(this.grupo, aro(.378, .022, 56), new T.MeshBasicMaterial({ color: '#b79bff' }), [0, .066, 0], [PI / 2, 0, 0]); this.corpo.position.y = .07; this.anima(0);
  }
  pintar(cor) { this.skin.efeito = cor; this.m.corpo.color.set(cor).multiplyScalar(.82); }
  get golpes() { return this.tipo.golpes.map(nome => ({ nome })); }
  get ocupado() { return !!this.anim.acao || !!this.anim.rota || this.anim.tomba; }
  /* Tempo de cada golpe: recua, dispara, acerta e volta. */
  golpe(i, { alcance = 1, ouve, fim } = {}) { i %= 2; const forte = i === 1; this.anim.rota = null; this.anim.acao = { nome: 'golpe', i, t: 0, dur: forte ? 1.35 : 1, bate: forte ? .62 : .42, alcance, ouve, fim }; return this.golpes[i]; }
  reage(nome, cor, { ouve, fim } = {}) {
    if (cor) { this.corClarao = cor; this.clarao = 1; } const A = this.anim;
    if (nome === 'cair') { A.tomba = true; A.rota = null; A.acao = { nome, t: 0, dur: .75, ouve, fim }; } else if (nome === 'levanta') { A.acao = { nome, t: 0, dur: .9, ouve, fim }; } else { this.bate = nome === 'forte' ? 1.6 : .9; if (!A.acao || A.acao.nome === 'golpe') A.acao = null; setTimeout(() => fim?.(), 450); }
  }
  comemora(op) { return this.mania(op); }
  mania({ fim } = {}) { this.anim.acao = { nome: 'mania', t: 0, dur: 1.6, fim }; }
  anda(pontos, fim, veloc = 1.25) { this.anim.acao = null; this.anim.rota = { L: pontos.map(p => [...p]), veloc, fim }; }
  ponto(nome = 'arma', p = [0, 0, 0]) { this.grupo.updateMatrixWorld(true); return (nome === 'cabeca' || nome === 'arma' || nome === 'ponta' ? this.P.cabeca : this.P.corpo).localToWorld(V(...p)); }
  anima(dt) {
    dt = Math.min(dt, .1); this.t += dt; const A = this.anim, g = this.grupo, r = A.rota, P = this.P, t = this.t; let quer = 0;
    if (r) { const p = r.L[0]; if (!p) { A.rota = null; r.fim?.(); } else { const dx = p[0] - g.position.x, dz = p[1] - g.position.z, D = Math.hypot(dx, dz), a = volta(Math.atan2(dx, dz) - g.rotation.y); g.rotation.y += a * (1 - Math.exp(-dt * 10)); quer = abs(a) > 1 ? .15 : 1; const k = Math.min(1, r.veloc * quer * dt / (D || 1)); g.position.x += dx * k; g.position.z += dz * k; if (D < .03) r.L.shift(); } }
    this.v += (quer - this.v) * (1 - Math.exp(-dt * 9)); this.passada += dt * 9 * (r?.veloc || 1.2) * this.v; this.bate *= Math.exp(-dt * 6); A.A = g.rotation.y;
    if (!A.acao && !r && !A.tomba) { A.maniaT -= dt; if (A.maniaT < 0) { A.maniaT = 7 + Math.random() * 9; this.mania(); } }
    let a = A.acao, recua = 0, vai = 0, forte = 0, gesto = 0;
    if (a) { a.t += dt; const k = a.t / a.dur;
      if (a.nome === 'golpe') { const b = a.bate; forte = a.i; recua = sua(a.t / (b * .7)) * (1 - sua((a.t - b * .7) / (b * .3))); vai = sua((a.t - b * .7) / (b * .3)) * (1 - sua((a.t - b - .16) / (a.dur - b - .16))); if (!a.foi && a.t >= b) { a.foi = true; if (forte) { a.ouve?.('poeira', 1.1); a.ouve?.('tremor'); if (this.id === 'colosso') a.ouve?.('racha', 1); } a.ouve?.('acerta', 1); } }
      if (a.nome === 'mania') gesto = sin(lim(k, 0, 1) * PI); if (a.nome === 'cair') { this.queda = sua(k * k * 1.05); if (!a.foi && k > .85) { a.foi = true; a.ouve?.('poeira', 1); } } if (a.nome === 'levanta') this.queda = 1 - sua(k);
      if (k >= 1) { A.acao = null; if (a.nome === 'levanta') { A.tomba = false; this.queda = 0; } a.fim?.(); } }
    for (const n in P) { P[n].position.copy(P[n].casa); P[n].rotation.set(0, 0, 0); P[n].scale.setScalar(1); }
    this.corpo.position.set(0, .07, vai * (a?.alcance || 0) - recua * .12 - this.bate * .12); this.corpo.rotation.set(-this.bate * .16, 0, sin(t * 40) * this.bate * .03);
    const s = this.passada, v = this.v, resp = sin(t * 2) * (1 - this.queda), q = this.queda; this[this.id]({ P, t, s, v, resp, recua, vai, forte, gesto, q });
    this.clarao = Math.max(0, this.clarao - dt * 7); this.m.corpo.emissive.set(this.corClarao || '#fff'); this.m.corpo.emissiveIntensity = this.clarao * .3; this.m.olho.visible = q < .8 && (t % 4.3) > .12; if (v > .5 && (this.pisa = (this.pisa || 0) + dt) > .22) { this.pisa = 0; if (this.id !== 'espectro') this.pisou?.(g.position.x, g.position.z); }
  }
  fera({ P, t, s, v, resp, recua, vai, forte, gesto, q }) {
    const salto = forte * sin(lim(vai, 0, 1) * PI) * .3; P.corpo.position.y += resp * .008 + abs(sin(s)) * .035 * v - recua * .09 + salto - q * .3; P.corpo.rotation.set(recua * .14 - vai * .1 + sin(s) * .05 * v, 0, q * 1.45); P.corpo.position.x += q * .08;
    P.cabeca.rotation.set(-recua * .25 + vai * .3 - gesto * .75 + resp * .03 + q * .2, sin(t * .7) * .22 * (1 - v) * (1 - vai - recua), 0); P.cabeca.position.z += vai * .07; P.mandibula.rotation.x = .06 + recua * .65 + gesto * .5 + vai * .1 + q * .3; P.cauda.rotation.set(-.2 * v - gesto * .4 + q * .4, sin(t * 2.6) * .28 + sin(s) * .2 * v, 0);
    for (let i = 0; i < 4; i++) { const f = s + (i === 0 || i === 3 ? 0 : PI), fr = i < 2; P['perna' + i].rotation.set(sin(f) * .62 * v + (fr ? -vai * .8 * forte - recua * .25 : recua * .3 + vai * .6 * forte) + q * (fr ? -.35 : .3), 0, 0); P['perna' + i].position.y += Math.max(0, Math.cos(f)) * .05 * v + recua * .07; }
  }
  aranha({ P, t, s, v, resp, recua, vai, forte, gesto, q }) {
    const salto = forte * sin(lim(vai, 0, 1) * PI) * .55; P.corpo.position.y += resp * .012 - recua * .07 + salto + q * .12 + abs(sin(s * 1.4)) * .02 * v; P.corpo.rotation.set(-recua * .35 + vai * .25 - gesto * .3, 0, q * PI * .98); P.cabeca.rotation.x = -recua * .3 + vai * .5 - gesto * .3; P.cabeca.position.z += vai * .05;
    for (let i = 0; i < 8; i++) { const par = i >> 1, l = i % 2 ? -1 : 1, f = s * 1.4 + par * 1.6 + (l > 0 ? 0 : PI), ergue = Math.max(0, sin(f)) * v; P['perna' + i].rotation.set(0, l * Math.cos(f) * .3 * v, l * (ergue * .3 + (par === 0 ? recua * .75 + gesto * .6 - vai * .15 : 0) + sin(t * 1.7 + i) * .02 + q * .95)); P['perna' + i].position.y += recua * .05; }
  }
  espectro({ P, t, s, v, resp, recua, vai, forte, gesto, q }) {
    void s; P.corpo.position.y += .1 + sin(t * 1.6) * .045 - q * .42; P.corpo.rotation.set(v * .3 - recua * .28 + vai * .38 - gesto * .15, sin(t * .8) * .08, sin(t * 1.1) * .035); P.corpo.scale.set(1 + q * .35, 1 - q * .72, 1 + q * .35); P.cabeca.rotation.set(resp * .04 + vai * .15 - gesto * .4 + q * .7, sin(t * .6) * .25 * (1 - vai), 0); if (q) P.cabeca.scale.y = 1 + q * 1.4;
    for (const [n, l] of [['bracoE', 1], ['bracoD', -1]]) { const um = forte || l < 0 ? 1 : .15; P[n].rotation.set(-.12 + sin(t * 1.6 + l) * .08 - um * (recua * 2.3 + vai * .95) - gesto * 1.3 + v * .45, l * -vai * .35 * um, l * (.08 + recua * .45 * forte + gesto * .55 - vai * .1)); }
  }
  colosso({ P, t, s, v, resp, recua, vai, forte, gesto, q }) {
    P.corpo.position.y += resp * .012 + abs(sin(s * .7)) * .04 * v - vai * .08 * forte - q * .36; P.corpo.rotation.set(-recua * .28 + vai * .42 - gesto * .2 + q * 1.35, (1 - forte) * (recua * .5 - vai * .55), sin(s * .7) * .07 * v); P.corpo.position.z += q * .22; P.cabeca.rotation.set(-gesto * .55 + recua * .2 - vai * .25 - q * .4, sin(t * .5) * .25 * (1 - v) * (1 - vai - recua), 0);
    for (const [n, l] of [['bracoE', 1], ['bracoD', -1]]) { const um = forte || l < 0 ? 1 : 0; P[n].rotation.set(sin(s * .7) * l * .4 * v - um * (recua * (forte ? 2.5 : .2) + vai * (forte ? .95 : 1.25)) + um * recua * (forte ? 0 : 1) - gesto * .3 - q * .9, 0, l * (resp * .02 + gesto * .75 + um * recua * .2)); }
    P.pernaE.rotation.x = -sin(s * .7) * .55 * v + q * .9; P.pernaD.rotation.x = sin(s * .7) * .55 * v + q * .75; P.pernaE.position.y -= q * .22; P.pernaD.position.y -= q * .22; P.pernaE.position.z -= q * .1; P.pernaD.position.z -= q * .1;
  }
  serpente({ P, t, s, v, resp, recua, vai, forte, gesto, q }) {
    const o = sin(t * 1.3), c = sin(t * 1.3 - .8); P.corpo.rotation.y = sin(s * .8) * .35 * v + forte * (recua * -1.3 + vai * 5.0); P.corpo.scale.set(1 + resp * .008, 1 + resp * .02, 1 + resp * .008); P.tronco.rotation.set(-recua * .45 + vai * .85 + v * .25 + q * 1.35, forte * -(recua * -1.3 + vai * 5.0), o * .09 * (1 - q) + q * .25); P.tronco.position.y -= q * .05; P.pescoco.rotation.set(-recua * .4 + vai * .25 - gesto * .2 + q * .3, 0, c * .12 * (1 - q)); P.cabeca.rotation.set(recua * .55 - vai * .85 + resp * .03 - q * .35, sin(t * .8) * .2 * (1 - vai), -c * .15); P.mandibula.rotation.x = .04 + recua * .6 + vai * .45 + gesto * .5; P.pescoco.scale.set(1 + gesto * .25 + recua * .2, 1, 1);
  }
}

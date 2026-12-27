/* Motor de animação das miniaturas.
   Cada golpe diz onde ficam quadril, tronco, mãos e arma em cada instante; os braços e as pernas
   se dobram sozinhos para chegar lá. Molas dão atraso e peso, e os pés só saem do chão dando passo.
   Espaço do personagem: olha para +Z, a esquerda dele é +X. Mãos contam a partir do peito. */
import * as T from 'three';
import { JEITOS, REACAO } from './golpes.js';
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
  fr: [1, 40, 1],     // pernas soltas do chão
};
const ONDE = {}; let N = 0; for (const k in CANAL) { ONDE[k] = N; N += CANAL[k][0]; }
const W = new Float32Array(N), Z = new Float32Array(N); for (const k in CANAL) for (let i = 0; i < CANAL[k][0]; i++) { W[ONDE[k] + i] = CANAL[k][1]; Z[ONDE[k] + i] = CANAL[k][2]; }
const poeEm = (x, pose) => { for (const k in pose) { const v = pose[k]; if (typeof v === 'number') x[ONDE[k]] = v; else for (let i = 0; i < v.length; i++) x[ONDE[k] + i] = v[i]; } return x; };
const EASE = { io: t => t * t * (3 - 2 * t), sai: t => 1 - (1 - t) ** 3, entra: t => t * t * t, seco: t => t, fica: t => t * .999 };

const BASE = { q: [0, -.045, 0], qr: [0, 0, 0], ci: [0, 0, 0], pt: [.04, 0, 0], ol: [0, 0, 0], d: [-.27, -.1, .1], dd: [0, .6, .8], gu: [0, 0, 0], e: [.27, -.1, .1], es: [.6, 0, .8], pe: [.1, .06, .2, 0], pd: [-.1, -.06, -.4, 0], av: 0, pu: 0, du: 0, of: -.13, px: 0, pr: 0, gi: 0, et: 1, tb: [0, 0], fr: 0 };


const guardaDe = j => (j.x ??= poeEm(poeEm(new Float32Array(N), BASE), j.guarda));
function compila(j, clip) {
  const memo = (j.prontos ??= new Map()); if (memo.has(clip)) return memo.get(clip);
  let x = guardaDe(j).slice(); const L = [{ t: 0, e: EASE.io, x: null }];
  for (const [t, e, p] of clip.quadros) { const gi = x[ONDE.gi]; x = p === 'guarda' ? guardaDe(j).slice() : poeEm(x.slice(), p); if (p === 'guarda') x[ONDE.gi] = gi; L.push({ t, e: EASE[e], x }); }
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
/* Distância de um ponto a uma cápsula do corpo: devolve quanto falta para sair e em que direção. */
const _a = V(), _b = V();
function entrou(p, c, folga) { _a.subVectors(c.b, c.a); const f = lim(_b.subVectors(p, c.a).dot(_a) / (_a.lengthSq() || 1e-9), 0, 1); _b.copy(p).sub(_a.multiplyScalar(f).add(c.a)); const d = _b.length(), R = c.r + folga; return d < R ? { f: R - d, n: _b.clone().multiplyScalar(1 / (d || 1e-6)) } : null; }

/* ── O animador de uma miniatura ── */
export class Animador {
  constructor(mini) {
    this.mini = mini; this.onde = ONDE; this.t = Math.random() * 9; this.sobra = 0; this.acao = null; this.alcance = 1; this.vel = V(); this.olhar = 0; this.olharT = 1; this.maniaT = 5 + Math.random() * 6; this.velho = null; this.rota = null; this.baixa = 0; this.solo = TOPO; this.tomba = false; this.balanco = { x: 0, z: 0, vx: 0, vz: 0 };
    this.pes = { E: { x: 0, z: 0, g: 0, y: TOPO, k: 1 }, D: { x: 0, z: 0, g: 0, y: TOPO, k: 1 } }; this.troca();
  }
  /* A arma mudou: assume a guarda nova. */
  troca() { this.j = JEITOS[this.mini.skin.pecas.arma] || JEITOS.espada; this.x = guardaDe(this.j).slice(); this.v = new Float32Array(N); this.alvo = this.x.slice(); this.acao = null; this.tomba = false; this.desvio = null; this.giros = null; this.assenta(); }
  /* Põe os pés no lugar de uma vez (nasceu, trocou de casa ou de roupa). */
  assenta() { this.quadro(); for (const L of ['E', 'D']) { const p = this.pes[L], d = this.mundo(this.x[ONDE[L === 'E' ? 'pe' : 'pd']], this.x[ONDE[L === 'E' ? 'pe' : 'pd'] + 1]); Object.assign(p, { x: d.x, z: d.z, g: this.A + this.x[ONDE[L === 'E' ? 'pe' : 'pd'] + 2], y: this.chao(d.x, d.z), k: 1 }); } this.velho = null; this.vel.set(0, 0, 0); }
  toca(clip, { alcance = 1, ouve, fim } = {}) { this.acao = { clip, L: compila(this.j, clip), t: 0, i: 0, alcance, ouve, fim, de: this.alvo.slice(), fala: (clip.fala || []).slice().sort((a, b) => a[0] - b[0]) }; this.rota = null; this.maniaT = 6 + Math.random() * 7; return clip; }
  reage(nome, op) { this.tomba = nome === 'cair'; return this.toca(REACAO[nome], op); }
  /* Posição do corpo no tabuleiro: a base fica na casa, a figura sai dela para golpear. */
  quadro() { const g = this.mini.grupo, a = g.rotation.y, z = this.x[ONDE.av]; this.A = a + this.x[ONDE.gi]; this.O = V(g.position.x + Math.sin(a) * z, 0, g.position.z + Math.cos(a) * z); this.c = Math.cos(this.A); this.s = Math.sin(this.A); }
  mundo(x, z) { x *= this.esc; z *= this.esc; return { x: this.O.x + x * this.c + z * this.s, z: this.O.z - x * this.s + z * this.c }; }
  local(x, z) { const a = x - this.O.x, b = z - this.O.z; return { x: (a * this.c - b * this.s) / this.esc, z: (a * this.s + b * this.c) / this.esc }; }
  chao(x, z) { const g = this.mini.grupo.position; return (Math.hypot(x - g.x, z - g.z) < .37 ? TOPO : .004) / this.esc; }
  get esc() { return this.mini.med.alt; }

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
    const x = this.x, c = this.r ??= {}, m = this.mini, D = m.med, K = D.k, voa = x[ONDE.pu] > .02, qH = giro(x, ONDE.qr), fr = lim(x[ONDE.fr], 0, 1);
    const sE = this.pes.E, sD = this.pes.D, lE = this.local(sE.x, sE.z), lD = this.local(sD.x, sD.z); c.torE = V(lE.x, sE.y + TORN, lE.z); c.torD = V(lD.x, sD.y + TORN, lD.z);
    /* As canelas não se cruzam: os tornozelos guardam distância. */
    { const dx = c.torE.x - c.torD.x, dz = c.torE.z - c.torD.z, d = Math.hypot(dx, dz), R = .135 * K.pe[0]; if (d < R) { const f = (R - d) / 2, ux = d > .02 ? dx / d : 1, uz = d > .02 ? dz / d : 0; c.torE.x += ux * f; c.torE.z += uz * f; c.torD.x -= ux * f; c.torD.z -= uz * f; } }
    /* Caído, as pernas acompanham o corpo: uma dobrada, outra estendida. */
    if (fr > .001) { c.torE.lerp(V(.15, this.solo + TORN + .13, .15), fr); c.torD.lerp(V(-.13, this.solo + TORN + .015, .035), fr); }
    const piso = Math.min(this.chao(sE.x, sE.z), this.chao(sD.x, sD.z)); if (!voa) this.solo += (piso - this.solo) * (1 - Math.exp(-h * 16));
    const P = V(x[ONDE.q], this.solo + QUADRIL + x[ONDE.q + 1] + Math.max(0, x[ONDE.pu]), x[ONDE.q + 2]), anca = s => V(s * D.anca, -.03, 0).applyQuaternion(qH).add(P); let teto = 9;
    if (!voa) for (const [s, tor] of [[1, c.torE], [-1, c.torD]]) { const a = anca(s), hh = Math.hypot(a.x - tor.x, a.z - tor.z), L = PERNA + .022; teto = Math.min(teto, tor.y + Math.sqrt(Math.max(.02, L * L - hh * hh)) - a.y); }
    this.baixa += (Math.min(0, teto) - this.baixa) * (1 - Math.exp(-h * 45)); P.y += this.baixa; c.P = P; c.qH = qH;
    c.qC = qH.clone().multiply(giro(x, ONDE.ci)); const pC = V(0, .06, 0).applyQuaternion(qH).add(P); c.pP = V(0, .13, 0).applyQuaternion(c.qC).add(pC); c.qP = c.qC.clone().multiply(giro(x, ONDE.pt)); c.qO = giro(x, ONDE.ol); c.qO.slerp(c.qP, .18);
    const noPeito = (a, b, z) => V(a, b, z).applyQuaternion(c.qP).add(c.pP), pescoco = noPeito(0, .27, 0), corpo = c.corpo = [
      { n: 'tronco', a: V(0, -.02, 0).applyQuaternion(qH).add(P), b: noPeito(0, .13, 0), r: .128 * (K.peito[0] + K.peito[2]) / 2 + m.volume.peito }, { n: 'ombros', a: noPeito(.085 * K.peito[0], .13, 0), b: noPeito(-.085 * K.peito[0], .13, 0), r: .105 * K.peito[2] + m.volume.peito },
      { n: 'cabeca', a: V(0, .1, 0).applyQuaternion(c.qO).add(pescoco), b: V(0, .18, -.01).applyQuaternion(c.qO).add(pescoco), r: .14 + m.volume.cabeca }];
    for (const [L, s] of [['E', 1], ['D', -1]]) { const A = anca(s), tor = c['tor' + L], p = this.pes[L], giroPe = volta(p.g - this.A) * (1 - fr), frente = V(Math.sin(giroPe) * .55 + s * (.12 + fr * .2), 0, Math.cos(giroPe)), al = tor.clone(), falta = A.distanceTo(tor) - PERNA; if (falta > 0) al.y += falta * 1.15; const k = dobra(A, al, D.coxa, D.canela, frente); c['coxa' + L] = osso(k.meio.clone().sub(A), k.p); c['canela' + L] = osso(k.fim.clone().sub(k.meio), k.p); c['pe' + L] = new T.Quaternion().setFromEuler(eul.set(p.inc * (1 - fr) + Math.max(0, falta) * 5 + fr * .55, giroPe, 0, 'YXZ'));
      corpo.push({ n: 'coxa' + L, a: A, b: k.meio, r: .066 * K.coxa[0] + m.volume.perna }, { n: 'canela' + L, a: k.meio, b: k.fim, r: .056 * K.canela[0] + m.volume.perna }); }
    /* Elmo com focinho comprido também ocupa lugar. */
    if (m.volume.focinho) corpo.push({ n: 'focinho', a: V(0, .085, .1).applyQuaternion(c.qO).add(pescoco), b: V(0, .06, .21).applyQuaternion(c.qO).add(pescoco), r: .045 });
    /* Braços: primeiro o da arma, depois o outro, que pode ajudar a segurar. */
    const dir = V(x[ONDE.dd], x[ONDE.dd + 1], x[ONDE.dd + 2]).normalize(), gume = V(x[ONDE.gu], x[ONDE.gu + 1], x[ONDE.gu + 2]), arq = m.ehArco, pri = arq ? 'E' : 'D', seg = arq ? 'D' : 'E', mao = L => V(x[ONDE[L === 'E' ? 'e' : 'd']], x[ONDE[L === 'E' ? 'e' : 'd'] + 1], x[ONDE[L === 'E' ? 'e' : 'd'] + 2]).add(c.pP), gr = .033 * K.mao[0];
    const maoP = mao(pri), maoS = mao(seg); { const q = arq && x[ONDE.pr] > .5 ? 1 : 0; this.prende = (this.prende ?? 0) + (q - (this.prende ?? 0)) * (1 - Math.exp(-h * (q ? 26 : 45))); } const duas = !arq && x[ONDE.du] > .01;
    /* Quem tem focinho segura a arma um pouco mais longe do rosto. */
    if (m.volume.focinho) for (const v of [maoP, maoS]) { const q = v.clone().sub(c.pP); v.addScaledVector(V(0, 0, 1).applyQuaternion(c.qP), .1 * lim((q.y + .02) / .14, 0, 1) * lim(1.5 - Math.abs(q.x) / .16, 0, 1)); }
    this.livra(h, maoP, maoS, dir, duas, arq);
    const braco = (L, alvo, armado, fr2) => {
      const s = L === 'E' ? 1 : -1, om = V(s * D.ombro, D.oy, 0), O = om.clone().applyQuaternion(c.qP).add(c.pP), al = D.braco + D.ante, est = alvo.distanceTo(O), sobe = lim((est - al * .81) * .35, 0, .045); if (sobe) { O.addScaledVector(alvo.clone().sub(O).normalize(), sobe); } c['om' + L] = O;
      const solta = this.cotovelo(L, O, alvo, s, armado ? dir : null, h); let q = null, pulso = alvo.clone();
      if (armado) { const antes = this.giros?.['m' + L]?.clone(); for (let n = 0; n < 2; n++) { const k = dobra(O, pulso, D.braco, D.ante, solta), f = k.fim.clone().sub(k.meio).normalize().multiplyScalar(.7).add(gume); if (antes) this.giros['m' + L] = antes.clone(); q = punho(dir, this.vira('m' + L, dir, f, 20 * h, h, V(0, 0, 1))); pulso = alvo.clone().sub(V(0, -.04, .005).applyQuaternion(q)); } }
      const k = dobra(O, pulso, D.braco, D.ante, solta); c['cot' + L] = k.meio; c['pul' + L] = k.fim; c['braco' + L] = osso(k.meio.clone().sub(O), k.p.clone().negate()); const ab = k.fim.clone().sub(k.meio); c['ante' + L] = fr2 ? (() => { const y = ab.clone().normalize(), f = V().crossVectors(fr2, y.negate()); return osso(ab, f); })() : osso(ab, k.p.clone().negate()); c['mao' + L] = q || c['ante' + L].clone(); (c.atras ??= { E: V(), D: V() })[L].lerp(V().copy(k.fim).sub(alvo).clampLength(0, .06), .3); return k.fim;
    };
    const punhos = m.punhos, fim = braco(pri, maoP, !punhos); c.pega = V(0, -.04, .005).applyQuaternion(c['mao' + pri]).add(fim); c.dir = punhos ? fim.clone().sub(c['cot' + pri]).normalize() : dir; c.fio = V(0, -1, 0).applyQuaternion(c['mao' + pri]); void gr;
    let b = maoS; if (arq) { let px = lim(x[ONDE.px], 0, 1.1); for (;; px -= .06) { c.no = c.pega.clone().addScaledVector(c.fio, -(.17 + .24 * px)); if (px <= .3 || !corpo.slice(0, 3).some(cp => entrou(c.no.clone().addScaledVector(c.fio, -.045), cp, .03 * K.mao[0]))) break; } c.puxe = px; b.lerp(c.no.clone().addScaledVector(c.fio, -.045), this.prende); } else if (duas) b.lerp(c.pega.clone().addScaledVector(dir, this.pegada), lim(x[ONDE.du], 0, 1));
    for (const cp of corpo) { if (cp.n === 'focinho') continue; const e = entrou(b, cp, .045 * K.mao[0]); if (e) b.addScaledVector(e.n, e.f); }
    braco(seg, b, !arq && !punhos && x[ONDE.du] > .5, m.temEscudo && seg === 'E' ? V(x[ONDE.es], x[ONDE.es + 1], x[ONDE.es + 2]) : null);
  }
  /* Não deixa arma, mãos e antebraços entrarem no corpo. A arma é um corpo rígido preso na mão: cada ponto
     que toca o corpo a empurra e a gira na medida certa. A correção nasce na hora e some devagar. */
  livra(h, mP, mS, dir, duas, arq) {
    const c = this.r, m = this.mini, x = this.x, X = m.med, K = X.k, D = this.desvio ??= { p: V(), s: V(), d: V(), of: 0 }, p0 = mP.clone(), s0 = mS.clone(), d0 = dir.clone(), deitado = x[ONDE.fr] > .3, solta = arq ? this.prende : 0, puxa = solta > .05, some = Math.exp(-h * 14);
    mP.addScaledVector(D.p, some); mS.addScaledVector(D.s, some); dir.addScaledVector(D.d, some).normalize();
    const C = c.corpo, maos = C.filter(q => q.n !== 'focinho'), tronco = c.corpo.slice(0, 3), rm = .045 * K.mao[0] + .01, manga = m.volume.manga, rb = .05 * K.braco[0] + .006 + manga * .6, rp = .045 * K.braco[0] + manga, [a, b] = m.longo || [0, 0], n = m.punhos || !m.longo ? 0 : 14, ra = arq ? (puxa ? .012 : .035) : m.skin.pecas.arma === 'espadao' ? .052 : .03, cabo = { cajado: .035, machado: .02, martelo: .03 }[m.skin.pecas.arma] || 0;
    const aj = duas ? lim(x[ONDE.du], 0, 1) : 0, pri = arq ? 'E' : 'D', seg = arq ? 'D' : 'E', no = puxa && c.no && c.pega ? c.no.clone().sub(c.pega) : null, q = V(), g = V(), I = .05 + (b * b + a * a) * .12, of0 = x[ONDE.of]; let of = of0 + D.of * some;
    const om = L => V((L === 'E' ? 1 : -1) * X.ombro, X.oy, 0).applyQuaternion(c.qP).add(c.pP), oP = om(pri), oS = om(seg), al = X.braco + X.ante, cot = (L, O, mao) => { const s = L === 'E' ? 1 : -1, u = g.copy(mao).sub(O).normalize(); return dobra(O, mao, X.braco, X.ante, this.giros?.[L] ? this.giros[L].clone().applyQuaternion(c.qP) : V(s * .75, -.85, -.42).applyQuaternion(c.qP).applyAxisAngle(u, this.cotos?.[L] || 0)).meio; };
    /* Um toque a uma distância s da mão: parte vira empurrão, parte vira giro. */
    const toca = (s, nor, f) => { const l = f / (1 + s * s / I); mP.addScaledVector(nor, l); if (s) dir.addScaledVector(g.copy(nor).addScaledVector(dir, -nor.dot(dir)), l * s / I).normalize(); };
    const segunda = () => { q.copy(mS); if (aj) q.lerp(V().copy(mP).addScaledVector(dir, of), aj); if (no) q.lerp(V().copy(mP).add(no), solta); return q; }, tocaS = (nor, f) => { if (no) { mP.addScaledVector(nor, f * solta); mS.addScaledVector(nor, f); } else { if (aj < 1) mS.addScaledVector(nor, f); if (aj > .05) toca(of, nor, f); } };
    const PASSADAS = 12; let cP, cS;
    for (let v = 0; v < PASSADAS; v++) {
      let pior = 0; const conta = f => { pior = Math.max(pior, f); };
      /* A segunda mão alcança o cabo: escorrega por ele e, se não bastar, traz a arma. */
      if (aj > .3) { let S = segunda(), falta = S.distanceTo(oS) - al * .93; if (falta > 0) { const perto = -Math.sign(of) * Math.min(.03, falta * .8, Math.max(0, Math.abs(of) - .095)); if (perto && V().copy(mP).addScaledVector(dir, of + perto).distanceTo(oS) < S.distanceTo(oS)) of += perto; S = segunda(); falta = S.distanceTo(oS) - al * .93; if (falta > 0) { conta(falta); toca(of, V().copy(oS).sub(S).normalize(), falta); } } }
      { const falta = mP.distanceTo(oP) - al * 1.06; if (falta > 0 && !arq) { mP.addScaledVector(V().copy(oP).sub(mP).normalize(), falta); } }
      for (const cp of maos) { const e = entrou(mP, cp, rm); if (e) { conta(e.f); mP.addScaledVector(e.n, e.f); } }
      for (const cp of maos) { const e = entrou(segunda(), cp, no ? rm * .85 : rm); if (e) { conta(e.f); tocaS(e.n, e.f); } }
      /* O pulso fica um pouco atrás da mão e leva a boca da manga. */
      if (c.atras) for (const cp of tronco) { let e = entrou(q.copy(mP).add(c.atras[pri]), cp, rp); if (e) { conta(e.f); mP.addScaledVector(e.n, e.f); } if (!m.temEscudo) { e = entrou(segunda().add(c.atras[seg]), cp, rp); if (e) { conta(e.f); tocaS(e.n, e.f); } } }
      if (v % 3 === 0) { cP = cot(pri, oP, mP); cS = cot(seg, oS, segunda()); }
      for (const f of [.25, .5, .75]) for (const cp of tronco) { let e = entrou(q.copy(mP).lerp(cP, f), cp, rb); if (e) { const k = Math.min(.06, e.f); conta(k); mP.addScaledVector(e.n, k); } e = entrou(segunda().lerp(cS, f), cp, rb); if (e) { const k = Math.min(.06, e.f); conta(k); tocaS(e.n, k); } }
      for (let i = 0; i < n; i++) { const s = a + (b - a) * i / (n - 1); if (Math.abs(s) < .05) continue; for (const cp of C) { const e = entrou(q.copy(mP).addScaledVector(dir, s), cp, ra + (s > b - .14 ? cabo : 0)); if (e) { conta(e.f); toca(s, e.n, e.f); } } }
      /* A ponta não fura o chão. */
      if (n && !deitado) for (const s of [a, b]) { const falta = .03 - (mP.y + dir.y * s); if (falta > 0) toca(s, V(0, 1, 0), falta); }
      /* Uma mão não atravessa a outra. */
      if (!duas && !puxa) { const u = V().copy(mS).sub(mP), L = u.length(), R = rm * 2.1; if (L < R) { u.multiplyScalar((R - L) / 2 / (L || 1e-6)); mS.add(u); mP.sub(u); } }
      if (m.temEscudo) { const S = q.copy(mS).addScaledVector(V().copy(mS).sub(c.corpo[0].b).setY(0).normalize(), .02).clone(); for (const cp of C) { const e = entrou(S, cp, .1); if (e) { conta(e.f); mS.addScaledVector(e.n, e.f); } } }
      if (pior < .002) break;
    }
    /* Média com o instante anterior: tira o zigue-zague sem atrasar o desvio. */
    const M = .55; D.p.lerp(mP.clone().sub(p0), M); D.s.lerp(mS.clone().sub(s0), M); D.d.lerp(dir.clone().sub(d0), M); D.of += (of - of0 - D.of) * M; this.pegada = of0 + D.of;
    mP.copy(p0).add(D.p); mS.copy(s0).add(D.s); dir.copy(d0).add(D.d).normalize();
  }
  /* Cotovelo e pulso giram até o lado novo com velocidade de gente; nunca trocam de lado num salto. */
  vira(chave, u, alvo, max, h, reserva) {
    const G = this.giros ??= {}, qP = this.r.qP, plano = v => v.addScaledVector(u, -v.dot(u)), novo = plano(alvo.clone()); if (novo.lengthSq() < 1e-5) novo.copy(plano(reserva.clone().applyQuaternion(qP))); novo.normalize(); const ant = G[chave] && plano(G[chave].clone().applyQuaternion(qP));
    if (ant && ant.lengthSq() > 1e-4) { ant.normalize(); const ang = Math.atan2(V().crossVectors(ant, novo).dot(u), ant.dot(novo)); novo.copy(ant).applyAxisAngle(u, lim(ang * (1 - Math.exp(-h * 40)), -max, max)); }
    G[chave] = novo.clone().applyQuaternion(qP.clone().invert()); return novo;
  }
  /* Escolhe para onde o cotovelo aponta: longe do tronco e sem quebrar o pulso. */
  cotovelo(L, O, alvo, s, dir, h) {
    const c = this.r, D = this.mini.med, polo = V(s * .75, -.85, -.42).applyQuaternion(c.qP), u = alvo.clone().sub(O).normalize(), memo = (this.cotos ??= { E: 0, D: 0 }), M = D.k.braco[0] + this.mini.volume.manga * 12, q = new T.Quaternion(), pr = V(); let bom = 0, menor = 1e9;
    for (let i = -7; i <= 7; i++) { const a = i * .24 * s; q.setFromAxisAngle(u, a); pr.copy(polo).applyQuaternion(q); const k = dobra(O, alvo, D.braco, D.ante, pr); let custo = Math.abs(a) * .012 + Math.abs(a - memo[L]) * .035;
      for (const cp of c.corpo) { let e = cp.n === 'ombros' ? null : entrou(k.meio, cp, .05 * M); if (e) custo += e.f * 4; e = entrou(k.meio.clone().lerp(k.fim, .5), cp, .045 * M); if (e) custo += e.f * 4; }
      if (dir) { const w = k.fim.clone().sub(k.meio).normalize().dot(dir); custo += Math.max(0, -w - .55) * .5; } if (custo < menor) { menor = custo; bom = a; } }
    memo[L] += (bom - memo[L]) * (1 - Math.exp(-h * 34)); polo.applyQuaternion(q.setFromAxisAngle(u, memo[L]));
    return this.vira(L, u, polo, 13 * h, h, V(s, .1, -.3));
  }
  aplica() {
    const J = this.mini.J, c = this.r, x = this.x, loc = (n, pai, q) => J[n].quaternion.copy(pai).invert().multiply(q), e = lim(x[ONDE.et], .7, 1.3), g = this.mini.corpo; g.position.set(0, 0, x[ONDE.av]); const k = this.esc; g.rotation.y = x[ONDE.gi];
    const tb = x[ONDE.tb]; J.raiz.rotation.set(tb, 0, x[ONDE.tb + 1]); J.raiz.position.set(0, Math.abs(Math.sin(tb)) * this.mini.altoDeitado, -Math.sin(tb) * .6 * k); J.raiz.scale.set(k / Math.sqrt(e), k * e, k / Math.sqrt(e));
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
      const a = this.acao, corta = a?.clip.rastro?.some(([i, f]) => a.t >= i && a.t <= f); if (this.mini.fio) { const F = this.mini.fio, w = k => { const p = this.r.pega.clone().addScaledVector(this.r.dir, k), q = this.mundo(p.x, p.z); return V(q.x, p.y * this.esc, q.z); }; amostras.push(corta ? [w(F[0]), w(F[1])] : null); }
      if (this.sobra < PASSO - 1e-6) break;
    }
    if (fez) this.aplica();
  }
}

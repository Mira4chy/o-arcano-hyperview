/* O grid em 3D: recebe do app o mapa, as peças e os avisos desenhados no chão, e devolve em que
   quadrado a pessoa tocou. As regras continuam todas no app; aqui só se mostra. 1 quadrado = 1. */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { carrega, Miniatura, modelo, MODELOS, PECAS, RACAS, GENERICOS } from './miniatura.js';
import { Monstro, MONSTROS, monstro } from './monstros.js';
import { Cenario, carregaCenario } from './cenario.js';
import { Pixelado } from './pixel.js';
import { Efeitos } from './efeitos.js';
import { Combate } from './combate.js';
export { MODELOS, PECAS, RACAS, GENERICOS, MONSTROS };
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (x, a, b) => Math.min(b, Math.max(a, x)), CALMO = matchMedia('(prefers-reduced-motion: reduce)'), FRACO = matchMedia('(pointer: coarse)').matches;
const COR = { vez: '#c6b0ff', escolhida: '#f3ead7', alvo: '#ff755c' }, INCLINA = .82;
let pronto = null; export const prepara = () => (pronto ??= Promise.all([carrega(), carregaCenario()]).catch(e => { pronto = null; throw e; }));
/* m: { modelo, arma } ou { monstro, cor } */
export const cria = m => (m.monstro ? new Monstro(monstro(m.monstro, m.cor)) : new Miniatura(modelo(m.modelo, m.arma)));

function estudio(canvas) {
  const rd = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.setPixelRatio(1);
  const cena = new T.Scene(); cena.background = new T.Color('#0a0614'); const pm = new T.PMREMGenerator(rd); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); cena.environmentIntensity = .55;
  cena.add(new T.HemisphereLight('#cbbcff', '#3a2658', 1.25)); const sol = new T.DirectionalLight('#ffe9cc', 2.6); sol.castShadow = true; sol.shadow.mapSize.setScalar(FRACO ? 1024 : 2048); sol.shadow.bias = -.0008; sol.shadow.normalBias = .02; cena.add(sol, sol.target); const c = new T.DirectionalLight('#7f9dff', 1.1); cena.add(c, c.target); return { rd, cena, sol, contra: c, px: new Pixelado(rd) };
}

export class Mesa3D {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'combat-gl'; this.canvas.setAttribute('aria-hidden', 'true'); Object.assign(this, estudio(this.canvas)); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 120); this.cam.layers.enable(1);
    this.cenario = new Cenario(this.cena); this.fx = new Efeitos(this.cena, this.cam); this.luta = new Combate(this.fx, (m, n, b) => this.numero?.(m, n, b)); this.minis = new Map(); this.zoom = 0; this.giro = 0; this.giroQ = 0; this.foco = V(5, 0, 5); this.w = this.h = 1; this.dpr = 1; this.fila = []; this.total = 0; this.vez = 0;
    this.chao = document.createElement('canvas'); this.tex = new T.CanvasTexture(this.chao); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4; this.placa = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.placa.layers.set(1); this.placa.renderOrder = 2; this.placa.frustumCulled = false; this.cena.add(this.placa);
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdeu?.(); });
  }
  /* ── Tamanho e câmera ── */
  mede(w, h) { const d = Math.min(2, devicePixelRatio || 1); if (this.w === w && this.h === h && this.dpr === d) return; Object.assign(this, { w, h, dpr: d }); this.rd.setSize(Math.max(2, w * d | 0), Math.max(2, h * d | 0), false); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.sujo = true; }
  enquadra(map, inteiro) {
    const a = this.eixos(), pts = [[0, 0], [map.w, 0], [0, map.h], [map.w, map.h]].map(([x, z]) => [x * a.dx + z * a.dz, (x * a.fx + z * a.fz) * Math.sin(INCLINA)]), larg = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])), alt = Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1])) + 1, z = Math.min(this.w / (larg + .6), this.h / (alt + .6));
    this.zoom = lim(inteiro ? z : Math.max(z, FRACO || this.w < 600 ? 46 : 40), 8, 160); this.foco.set(map.w / 2, 0, map.h / 2); this.limite = map; this.sujo = true;
  }
  eixos() { const g = PI / 4 + this.giro * PI / 2; return { dx: Math.cos(g), dz: -Math.sin(g), fx: Math.sin(g), fz: Math.cos(g) }; }
  arrasta(dx, dy) { const a = this.eixos(), s = 1 / this.zoom, k = s / Math.sin(INCLINA); this.foco.x -= dx * s * a.dx + dy * k * a.fx; this.foco.z -= dx * s * a.dz + dy * k * a.fz; if (this.limite) { this.foco.x = lim(this.foco.x, 0, this.limite.w); this.foco.z = lim(this.foco.z, 0, this.limite.h); } this.sujo = true; }
  /* Aproxima mantendo parado o ponto que está sob o dedo. */
  aproxima(k, x = this.w / 2, y = this.h / 2) { const z = lim(this.zoom * k, 8, 160), f = z / this.zoom; this.zoom = z; const dx = (x - this.w / 2) * (1 - f), dy = (y - this.h / 2) * (1 - f); this.arrasta(dx, dy); }
  gira(q) { this.giroQ += q; this.sujo = true; }
  olha(x, z) { this.vaiPara = V(x, 0, z); }
  posiciona() {
    const a = this.eixos(), c = this.cam, W = this.w / this.zoom / 2, H = this.h / this.zoom / 2, k = Math.cos(INCLINA) * 40; c.left = -W; c.right = W; c.top = H; c.bottom = -H; c.position.set(this.foco.x + a.fx * k, Math.sin(INCLINA) * 40, this.foco.z + a.fz * k); c.lookAt(this.foco); if (this.fx.tremor > .001 && !CALMO.matches) { c.position.x += Math.sin(this.total * 91) * this.fx.tremor; c.position.y += Math.sin(this.total * 77) * this.fx.tremor; } c.updateProjectionMatrix(); c.updateMatrixWorld();
    const R = Math.min(40, Math.hypot(W, H / Math.sin(INCLINA)) + 2), s = this.sol, sc = s.shadow.camera, passo = R * 2 / s.shadow.mapSize.x * 8, fx = Math.round(this.foco.x / passo) * passo, fz = Math.round(this.foco.z / passo) * passo; s.target.position.set(fx, 0, fz); s.position.set(fx - 9, 20, fz + 6); if (sc.right !== R) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 60 }); sc.updateProjectionMatrix(); } this.contra.target.position.set(fx, 0, fz); this.contra.position.set(fx + 4, 5, fz - 7);
  }
  projeta(x, y, z) { const v = V(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  /* Quadrado sob o ponto da tela. alto: também aceita tocar na parede, na árvore ou no corpo da peça. */
  casa(px, py, map, alto) {
    const n = x => T.MathUtils.clamp(x, -1e4, 1e4), o = V(n(px / this.w * 2 - 1), n(1 - py / this.h * 2), -1).unproject(this.cam), d = V(0, 0, -1).transformDirection(this.cam.matrixWorld), em = y => { const t = (y - o.y) / d.y; return [Math.floor(o.x + d.x * t), Math.floor(o.z + d.z * t)]; }, dentro = ([x, y]) => x >= 0 && y >= 0 && x < map.w && y < map.h;
    if (alto) {
      let melhor = null, perto = .42 * this.zoom; for (const p of this.minis.values()) { if (!p.m.grupo.visible) continue; const g = p.m.grupo.position, s = p.d.s, a = this.projeta(g.x, .1, g.z), b = this.projeta(g.x, (p.d.caido ? .3 : 1.05) * s, g.z), l = (b[1] - a[1]) || 1, f = lim((py - a[1]) / l, 0, 1), q = Math.hypot(px - a[0], py - a[1] - l * f) / Math.sqrt(s); if (q < perto) { perto = q; melhor = p.d; } } if (melhor) return { x: melhor.x, y: melhor.y };
      for (let y = 1.15; y > 0; y -= .06) { const c = em(y); if (!dentro(c)) continue; const q = map.obj[c[1] * map.w + c[0]], h = { 1: .94, W: .94, D: 1.1, A: 1.1, P: .4, C: .6, B: .6, M: .45, T: .6, F: .2 }[q] || 0; if (h >= y) return { x: c[0], y: c[1] }; }
    }
    const c = em(0); return dentro(c) ? { x: c[0], y: c[1] } : null;
  }
  /* ── Mapa ── */
  mapa(map, ve, fundo) { this.limite = map; this.dados = map; if (this.cenario.mapa(map, ve, fundo)) this.sujo = true; }
  /* O app desenha no canvas this.chao (alcance, área, linhas, régua) e chama isto. */
  marcas(w, h) { if (this.placaT !== `${w} ${h} ${this.chao.width} ${this.chao.height}`) { this.placaT = `${w} ${h} ${this.chao.width} ${this.chao.height}`; this.tex.dispose(); this.placa.scale.set(w, 1, h); this.placa.position.set(w / 2, .062, h / 2); } this.tex.needsUpdate = true; this.sujo = true; }
  /* ── Peças ── L: [{ id, x, y, s, mini, vez, escolhida, alvo, sumida, caido }] */
  pecas(L) {
    const vivas = new Set(); this.sujo = true;
    for (const d of L) {
      vivas.add(d.id); let p = this.minis.get(d.id); const chave = JSON.stringify([d.mini, d.s]), cx = d.x + d.s / 2, cz = d.y + d.s / 2;
      if (p && p.chave !== chave) { this.some(d.id); p = null; }
      if (!p) { const m = cria(d.mini); this.minis.set(d.id, p = { m, d, chave, sobra: 0 }); if (d.s !== 1) { if (m.id) m.grupo.scale.setScalar(d.s); else { m.med.alt *= d.s; m.altoDeitado *= d.s; m.grupo.children.forEach(x => { if (x !== m.corpo) x.scale.setScalar(d.s); }); } } m.grupo.position.set(cx, 0, cz); m.grupo.rotation.y = PI / 4 + this.giro * PI / 2 - (m.id ? .7 : .25); m.anim.assenta(); this.cena.add(m.grupo); if (d.caido) { m.reage('cair'); for (let i = 0; i < 30; i++) m.anima(.06); } }
      else if (p.d.x !== d.x || p.d.y !== d.y) this.caminha(p, d, cx, cz);
      if (p.d.caido !== d.caido && !p.lutando) this.cai(p, d.caido);
      p.d = d; const cor = d.alvo ? COR.alvo : d.escolhida ? COR.escolhida : d.vez ? COR.vez : d.cor || '#b79bff'; p.m.anel.material.color.set(cor).multiplyScalar(d.alvo || d.escolhida || d.vez ? 1.6 : 1); const k = d.vez || d.escolhida || d.alvo ? 1.12 : 1; p.m.anel.scale.set(k * (p.m.id ? 1 : d.s), k * (p.m.id ? 1 : d.s), k * (d.vez ? 2.2 : 1.4)); if (!!p.sumida !== !!d.sumida) { p.sumida = d.sumida; for (const n in p.m.m) { const q = p.m.m[n]; q.transparent = !!d.sumida; q.opacity = d.sumida ? .45 : 1; q.needsUpdate = true; } }
    }
    for (const id of [...this.minis.keys()]) if (!vivas.has(id)) this.some(id);
  }
  some(id) { const p = this.minis.get(id); if (!p) return; this.cena.remove(p.m.grupo); this.minis.delete(id); p.m.grupo.traverse(x => { if (x.geometry && !x.geometry.userData.pacote) x.geometry.dispose(); }); for (const n in p.m.m) p.m.m[n].dispose(); }
  cai(p, sim) { if (sim) { if (!p.m.anim.tomba) p.m.reage('cair', null, { ouve: this.luta.ouve(p.m) }); } else if (p.m.anim.tomba) p.m.reage('levanta', null, { ouve: this.luta.ouve(p.m) }); }
  /* Vai a pé, desviando do que bloqueia. Longe demais ou sem caminho, aparece lá. */
  caminha(p, d, cx, cz) {
    const map = this.dados, a = p.d, m = p.m, s = d.s, livre = (x, y) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (x + i < 0 || y + j < 0 || x + i >= map.w || y + j >= map.h || ' 1'.includes(map.cells[(y + j) * map.w + x + i])) return false; return true; };
    const teleporta = () => { m.grupo.position.set(cx, 0, cz); m.anim.rota = null; m.anim.assenta(); if (m.capa) m.capa.novo = true; m.tiras.forEach(t => { t.novo = true; }); }; if (!map || m.anim.tomba || CALMO.matches || Math.max(Math.abs(d.x - a.x), Math.abs(d.y - a.y)) > 14) return teleporta();
    const de = `${a.x},${a.y}`, veio = new Map([[de, null]]), F = [[a.x, a.y]]; let achou = false; for (let i = 0; i < F.length && i < 1500; i++) { const [x, y] = F[i]; if (x === d.x && y === d.y) { achou = true; break; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy, k = `${nx},${ny}`; if (veio.has(k) || !livre(nx, ny) || (dx && dy && (!livre(x + dx, y) || !livre(x, y + dy)))) continue; veio.set(k, [x, y]); F.push([nx, ny]); } }
    if (!achou) return teleporta(); const C = []; for (let q = [d.x, d.y]; q; q = veio.get(q.join())) C.unshift([q[0] + s / 2, q[1] + s / 2]); C.shift(); const L = C.filter((q, i) => { const o = C[i - 1], n = C[i + 1]; return !o || !n || q[0] - o[0] !== n[0] - q[0] || q[1] - o[1] !== n[1] - q[1]; });
    m.anda(L, () => { this.sujo = true; }, lim(1.5 + C.length * .22, 1.7, 3.6) * (m.id ? 1 : 1));
  }
  /* ── Golpes ── L: [{ id, total, erra, bloqueia, cai }]. Um golpe por vez, na ordem em que chegam. */
  ataca(quem, L, golpe) { this.fila.push({ quem, L, golpe }); while (this.fila.length > 4) this.fila.shift(); this.proximo(); }
  proximo() {
    if (this.lutando || !this.fila.length) return; const { quem, L, golpe } = this.fila.shift(), A = this.minis.get(quem), alvos = L.map(q => ({ ...q, p: this.minis.get(q.id) })).filter(q => q.p && q.p !== A); if (!A || A.m.anim.tomba || document.hidden || CALMO.matches) { return this.proximo(); }
    const acaba = () => { clearTimeout(relogio); if (!this.lutando) return; this.lutando = false; [A, ...alvos.map(q => q.p)].forEach(p => { p.lutando = false; if (!!p.d.caido !== p.m.anim.tomba) this.cai(p, p.d.caido); }); setTimeout(() => this.proximo(), 120); }, relogio = setTimeout(acaba, 4200);
    this.lutando = true; const m = A.m, um = alvos[0], g = m.grupo; A.lutando = true; alvos.forEach(q => { q.p.lutando = true; });
    if (!um) { m.golpe(golpe ?? this.vez++, { alcance: .2, ouve: (n, k) => ['acerta', 'pancada', 'solta', 'crescente', 'solo', 'orbe', 'desaba'].includes(n) ? (n === 'desaba' || n === 'orbe' ? 0 : this.fx.onda(V(g.position.x, 0, g.position.z), m.skin.efeito, 1.2)) : this.luta.ouve(m)(n, k), fim: acaba }); return; }
    const outro = um.p.m.grupo.position, dx = outro.x - g.position.x, dz = outro.z - g.position.z, D = Math.hypot(dx, dz); g.rotation.y = Math.atan2(dx, dz); if (!um.p.m.anim.tomba && !um.p.m.anim.rota) um.p.m.grupo.rotation.y = Math.atan2(-dx, -dz); const folga = (A.d.s + um.p.d.s) / 2 - 1, longe = D - folga > 2.3, tiro = m.ehArco || m.ehBesta || m.ponta, mostrou = new Set();
    this.numero = (al, _n, b) => { const q = alvos.find(x => x.p.m === al); if (!q || mostrou.has(q)) return; mostrou.add(q); if (q.total) this.avisa?.(q.id, `−${q.total}`, b); };
    const falas = alvos.map(q => ({ q, f: this.luta.ouve(m, q.p.m, { dano: q.total || 1, bloqueia: q.bloqueia, mata: q.cai }) })), errou = q => { if (mostrou.has(q)) return; mostrou.add(q); this.avisa?.(q.id, 'Errou', true); this.fx.poeira(V(q.p.m.grupo.position.x, 0, q.p.m.grupo.position.z), 4, .5); }, IMPACTO = ['acerta', 'pancada', 'solta', 'crescente', 'solo', 'desaba'];
    const ouve = (n, k) => { if (!IMPACTO.includes(n)) return falas[0].f(n, k); falas.forEach(({ q, f }, i) => { if (q.erra) return errou(q); const vira = longe && !tiro && (n === 'acerta' || n === 'pancada'); if (n === 'desaba' && i) return f('acerta', k); f(vira ? 'crescente' : n, k); }); };
    const perto = m.perto || { espada: .86, adaga: .7, machado: .86, espadao: 1.08, martelo: .98, lanca: 1.32, manoplas: .6, chicote: 1.95 }[m.skin.pecas.arma]; m.golpe(golpe ?? this.vez++, { alcance: m.ehArco || m.ehBesta ? .5 : longe ? .35 : perto ? Math.max(0, D - perto - folga * .8) / (m.id ? A.d.s : 1) : 1, ouve, fim: acaba });
  }
  /* ── Quadro a quadro ── */
  passo(dt) {
    dt = Math.min(.05, dt); this.total += dt; if (Math.abs(this.giroQ - this.giro) > .001) { this.giro += (this.giroQ - this.giro) * (1 - Math.exp(-dt * (CALMO.matches ? 99 : 9))); } else this.giro = this.giroQ; if (this.vaiPara) { this.foco.lerp(this.vaiPara, 1 - Math.exp(-dt * 6)); if (this.foco.distanceTo(this.vaiPara) < .05) this.vaiPara = null; }
    let d = dt; if (this.fx.pausa > 0) { this.fx.pausa -= dt; d = dt * .06; }
    /* Quem está agindo anima sempre; os parados se revezam para o computador não sofrer. */
    const T_ = [...this.minis.values()], ativos = T_.filter(p => p.m.ocupado || p.lutando || p.m.clarao > 0), quietos = T_.filter(p => !ativos.includes(p)); ativos.forEach(p => { p.m.anima(d + p.sobra); p.sobra = 0; }); const cota = Math.min(quietos.length, FRACO ? 2 : 5); quietos.forEach(p => { p.sobra = Math.min(.1, p.sobra + d); }); for (let i = 0; i < cota; i++) { const p = quietos[(this.roda = (this.roda || 0) + 1) % quietos.length]; p.m.anima(p.sobra); p.sobra = 0; }
    this.luta.passo(d, T_.map(p => p.m)); this.fx.anima(d); this.cenario.anima(dt, this.foco); this.posiciona();
    this.px.porCasa(this.cam, this.rd.domElement.width, this.rd.domElement.height); this.px.desenha(this.cena, this.cam); this.sujo = false;
  }
  liga(quadro) { this.quadro = quadro; if (this.vivo) return; this.vivo = true; let ult = performance.now(), sobra = 0; const roda = t => { if (!this.vivo) return; requestAnimationFrame(roda); const dt = (t - ult) / 1000; ult = t; if (document.hidden || !this.canvas.isConnected) return; sobra += dt; if (FRACO && sobra < .03) return; this.passo(Math.max(.001, sobra)); sobra = 0; this.quadro?.(); }; requestAnimationFrame(roda); }
  desliga() { this.vivo = false; this.canvas.remove(); }
}

/* Vitrine: uma miniatura girando, para a ficha e a bandeja. */
export class Vitrine {
  constructor(canvas) { this.canvas = canvas; Object.assign(this, estudio(canvas)); this.cena.background = new T.Color('#1b1230'); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40); this.fx = new Efeitos(this.cena, this.cam); this.luta = new Combate(this.fx); this.giro = .5; const p = new T.Mesh(new T.CylinderGeometry(1.5, 1.6, .2, 48), new T.MeshToonMaterial({ color: '#241c3c' })); p.position.y = -.1; p.receiveShadow = true; this.cena.add(p); Object.assign(this.sol.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, far: 20 }); this.sol.shadow.camera.updateProjectionMatrix(); this.sol.position.set(-3, 7, 4.5); this.contra.position.set(4, 3, -5); }
  mostra(d) { const k = JSON.stringify(d); if (this.k === k) return; this.k = k; if (this.m) { this.cena.remove(this.m.grupo); for (const n in this.m.m) this.m.m[n].dispose(); } this.m = cria(d); this.cena.add(this.m.grupo); this.m.anim.assenta(); this.alto = d.monstro ? Math.max(1.5, (this.m.tipo?.alto || 1) + .55) : 1.75; }
  /* Retrato para os cartões: monta o modelo ao lado, fotografa e devolve a miniatura que estava. */
  foto(d, alvo) {
    const antes = [this.m, this.alto, this.giro], m = cria(d); if (antes[0]) antes[0].grupo.visible = false;
    this.m = m; this.alto = d.monstro ? Math.max(1.5, (this.m.tipo?.alto || 1) + .55) : 1.75; this.giro = .5; this.cena.add(m.grupo); m.anim.assenta(); this.desenha(.016);
    const c = alvo.getContext('2d'), l = Math.min(this.W, this.H); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, alvo.width, alvo.height); c.drawImage(this.canvas, (this.W - l) / 2, (this.H - l) / 2, l, l, 0, 0, alvo.width, alvo.height);
    this.cena.remove(m.grupo); for (const n in m.m) m.m[n].dispose(); [this.m, this.alto, this.giro] = antes; if (this.m) this.m.grupo.visible = true;
  }
  golpeia() { if (this.m && !this.m.ocupado) this.m.golpe(this.n = (this.n ?? -1) + 1, { alcance: .15, ouve: (n, k) => (['acerta', 'pancada', 'solta', 'crescente', 'solo', 'orbe', 'desaba'].includes(n) ? 0 : this.luta.ouve(this.m)(n, k)) }); }
  desenha(dt) { const r = this.canvas.getBoundingClientRect(), z = Math.min(2, devicePixelRatio || 1), w = Math.max(2, r.width * z | 0), h = Math.max(2, r.height * z | 0); if (this.W !== w || this.H !== h) { this.W = w; this.H = h; this.rd.setSize(w, h, false); } const a = w / h, H = Math.max(this.alto || 1.7, 1.45 / a); Object.assign(this.cam, { left: -H * a / 2, right: H * a / 2, top: H / 2, bottom: -H / 2 }); this.cam.position.set(Math.sin(this.giro) * 8, 4.6, Math.cos(this.giro) * 8); this.cam.lookAt(0, (this.alto || 1.7) * .4, 0); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); if (this.m) { this.m.anima(dt); this.luta.passo(dt, [this.m]); } this.fx.anima(dt); this.px.porCasa(this.cam, w, h, 78); this.px.desenha(this.cena, this.cam); }
  liga() { if (this.vivo) return; this.vivo = true; let u = performance.now(); const roda = t => { if (!this.vivo) return; if (!this.canvas.isConnected) return this.fim(); requestAnimationFrame(roda); const dt = Math.min(.05, (t - u) / 1000); u = t; if (!document.hidden) this.desenha(Math.max(.001, dt)); }; requestAnimationFrame(roda); }
  fim() { this.vivo = false; this.rd.dispose(); this.rd.forceContextLoss(); }
}

/* Laboratório: página de teste das miniaturas (classe, peças, cores, pixel e ataque). */
import * as T from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { carrega, Miniatura, PECAS, SKINS, CANAIS } from './miniatura.js';
import { Pixelado } from './pixel.js';
import { Efeitos } from './efeitos.js';
import { Combate } from './combate.js';
import { palco } from './palco.js';

await carrega().catch(e => console.warn('pacote', e));
const $ = s => document.querySelector(s), tela = $('#tela'), rd = new T.WebGLRenderer({ canvas: tela, antialias: false }), px = new Pixelado(rd), V = (x, y, z) => new T.Vector3(x, y, z);
rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.setPixelRatio(1);
const cena = new T.Scene(); cena.background = new T.Color('#0b0617'); cena.environment = new T.PMREMGenerator(rd).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .55;
const cam = new T.OrthographicCamera(-3, 3, 2, -2, .1, 30), gira = new OrbitControls(cam, tela); Object.assign(gira, { enablePan: false, enableDamping: true, minPolarAngle: .5, maxPolarAngle: 1.35, minZoom: .5, maxZoom: 4 });
const chamas = palco(cena), fx = new Efeitos(cena, cam), DIST = { guerreiro: 2, arqueiro: 4, mago: 3.6 }, GOLPE = { guerreiro: 12, arqueiro: 13, mago: 14 }, luta = new Combate(fx, (m, n, b) => numero(m.ponto('cabeca', [0, .62, 0]), n, b));
const E = { classe: 'guerreiro', i: 0, skin: null, perto: false, dano: 0 }, NOMES = { guerreiro: 'Guerreiro', arqueiro: 'Arqueiro', mago: 'Mago' }, GRUPOS = { cabeca: 'Cabeça', torso: 'Torso', ombros: 'Ombros', pernas: 'Pernas', capa: 'Capa', arma: 'Arma', apoio: 'Apoio' }, ARMAS = { guerreiro: ['ferro', 'espada', 'lamina', 'machado', 'espadao'], arqueiro: ['arco', 'arcoRunico'], mago: ['galho', 'cajado', 'lua'] };
const alvoSkin = structuredClone(SKINS.guerreiro[2]); alvoSkin.time = '#ff3f4f'; let eu, alvo, foco = V(0, .6, 0), alt = 3, tremer = V(0, 0, 0);

function monta() { if (eu) cena.remove(eu.grupo); if (alvo) cena.remove(alvo.grupo); eu = new Miniatura(E.skin); alvo ??= new Miniatura(alvoSkin); cena.add(eu.grupo, alvo.grupo); arruma(); }
function arruma() { const d = DIST[E.classe] / 2; eu.grupo.position.set(-d, 0, 0); alvo.grupo.position.set(d, 0, 0); eu.grupo.rotation.y = Math.PI / 2; alvo.grupo.rotation.y = -Math.PI / 2; eu.anim.rota = null; alvo.grupo.visible = !E.perto; const antes = foco.clone(); foco.set(E.perto ? -d : 0, E.perto ? .85 : E.classe === 'mago' ? .95 : .78, 0); if (E.perto) eu.grupo.rotation.y = .35; [eu, alvo].forEach(m => { m.anim.assenta(); if (m.capa) m.capa.novo = true; }); alt = E.perto ? 2.25 : E.classe === 'guerreiro' ? 3.5 : E.classe === 'mago' ? 3.7 : 3.6; cam.position.add(foco).sub(antes); gira.target.copy(foco); mede(); }
function mede() { const r = $('#palco').getBoundingClientRect(), w = r.width | 0, h = r.height | 0; rd.setSize(w, h, false); px.medida(w, h); const a = w / h, larg = E.perto ? 1.5 : DIST[E.classe] + 2, H = Math.max(alt, larg / a); Object.assign(cam, { left: -H * a / 2, right: H * a / 2, top: H / 2, bottom: -H / 2 }); cam.updateProjectionMatrix(); }
const liga = (el, nome, on, fn, papel) => { const b = document.createElement('button'); b.className = 'bt bt--p'; b.textContent = nome; b.setAttribute(papel || 'aria-pressed', on); if (papel) b.role = 'tab'; b.onclick = fn; el.append(b); };
function painel() {
  const c = $('#classes'), s = $('#skins'), k = $('#cores'), p = $('#pecas'); [c, s, k, p].forEach(x => { x.innerHTML = ''; });
  for (const n in NOMES) liga(c, NOMES[n], n === E.classe, () => { E.classe = n; escolhe(0); }, 'aria-selected');
  s.innerHTML = '<h3>Base</h3><div class="lab__chips"></div><h3>Especiais</h3><div class="lab__chips"></div>'; SKINS[E.classe].forEach((x, i) => liga(s.children[i ? 3 : 1], x.nome, i === E.i, () => escolhe(i)));
  const an = $('#movimentos'); an.innerHTML = ''; eu.golpes.forEach((g, i) => liga(an, g.nome, false, () => golpeia(i))); for (const [n, f] of MOVES) liga(an, n, false, f);
  for (const n in CANAIS) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.value = E.skin.cores[n]; i.oninput = () => { E.skin.cores[n] = i.value; eu.pintar(n, i.value); if (n === 'brilho') E.skin.efeito = i.value; }; l.append(i, CANAIS[n]); k.append(l); }
  for (const g in GRUPOS) { const x = document.createElement('section'), h = document.createElement('h2'), d = document.createElement('div'); h.textContent = GRUPOS[g]; d.className = 'lab__chips'; x.append(h, d); for (const q in PECAS[g]) if (g !== 'arma' || ARMAS[E.classe].includes(q)) liga(d, PECAS[g][q][0], E.skin.pecas[g] === q, () => { E.skin.pecas[g] = q; monta(); painel(); }); p.append(x); }
}
function escolhe(i) { E.i = i; E.skin = structuredClone(SKINS[E.classe][i]); monta(); painel(); }
function numero(p, n, bloqueou) { const v = p.clone().project(cam), b = document.createElement('b'), r = $('#palco').getBoundingClientRect(); b.textContent = '−' + n; if (bloqueou) b.className = 'fraco'; b.style.left = (v.x + 1) / 2 * r.width + 'px'; b.style.top = (1 - v.y) / 2 * r.height + 'px'; $('#numeros').append(b); setTimeout(() => b.remove(), 950); }

/* ── Movimentos ── */
let vez = 0; const longe = () => { if (E.perto) { E.perto = false; $('#perto').setAttribute('aria-pressed', false); arruma(); } }, livre = () => !eu.ocupado && !alvo.ocupado;
function golpeia(i) { longe(); if (!livre()) return; vez = i + 1; luta.golpear(eu, alvo, { golpe: i, dano: GOLPE[E.classe] }); }
const atacar = () => golpeia(vez % eu.golpes.length), so = f => () => { if (!eu.ocupado || eu.anim.tomba) f({ ouve: luta.ouve(eu) }); };
const MOVES = [
  ['Andar', () => { longe(); if (!livre()) return; const { x } = eu.grupo.position; eu.anda([[x, 1.1], [x - .9, 1.1], [x - .9, 0], [x, 0]]); }],
  ['Receber golpe', () => { longe(); if (livre()) luta.golpear(alvo, eu, { golpe: vez++ % 2, dano: 9 }); }],
  ['Bloquear', () => { longe(); if (livre()) luta.golpear(alvo, eu, { golpe: 0, dano: 9, bloqueia: true }); }],
  ['Cair', () => { longe(); if (livre()) luta.golpear(alvo, eu, { golpe: 0, dano: 20, mata: true }); }],
  ['Levantar', () => { if (eu.anim.tomba) eu.reage('levanta', null, { ouve: luta.ouve(eu) }); }],
  ['Comemorar', so(o => eu.comemora(o))], ['Gesto', so(o => eu.mania(o))],
];
let total = 0;
function passo(dt) {
  total += dt; let d = dt; if (fx.pausa > 0) { fx.pausa -= dt; d = dt * .06; }
  eu.anima(d); if (alvo.grupo.visible) alvo.anima(d); luta.passo(d, [eu, alvo]); fx.anima(d); chamas(total); gira.update(); cam.position.sub(tremer); tremer.set(Math.sin(total * 91), Math.sin(total * 77 + 1), 0).multiplyScalar(fx.tremor); cam.position.add(tremer); cam.updateMatrixWorld(); px.desenha(cena, cam);
}
cam.position.set(4.2, 5.2, 7.6); gira.target.set(0, 0, 0); escolhe(0); new ResizeObserver(mede).observe($('#palco'));
$('#atacar').onclick = atacar; $('#perto').onclick = e => { E.perto = !E.perto; e.currentTarget.setAttribute('aria-pressed', E.perto); arruma(); }; $('#pixel').oninput = e => { px.tamanho = +e.target.value; mede(); }; $('#contorno').oninput = e => { px.u.contorno.value = +e.target.value; };
if (innerWidth < 760) { px.tamanho = 2; $('#pixel').value = 2; mede(); }
const lab = window.lab = { E, SKINS, PECAS, passo, atacar, golpeia, MOVES, luta, eu: () => eu, alvo: () => alvo, escolhe, px, cena, cam, gira, rd, T, Miniatura, parado: false, classe(n, i = 0) { E.classe = n; escolhe(i); }, perto(v) { E.perto = v; arruma(); } };
let ult = performance.now(); (function roda(t) { requestAnimationFrame(roda); const dt = Math.min(.05, Math.max(0, (t - ult) / 1000 || 0)); ult = t; if (!lab.parado && !document.hidden) passo(dt); })(ult);

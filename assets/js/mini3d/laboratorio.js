/* Laboratório: página de teste das miniaturas (modelos de raça e de classe, armas e movimentos). */
import * as T from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { carrega, Miniatura, PECAS, RACAS, GENERICOS, MODELOS, modelo } from './miniatura.js';
import { Pixelado } from './pixel.js';
import { Efeitos } from './efeitos.js';
import { Combate } from './combate.js';
import { palco } from './palco.js';

if (!new URLSearchParams(location.search).has('cru')) await carrega().catch(e => console.warn('pacote', e));
const $ = s => document.querySelector(s), tela = $('#tela'), rd = new T.WebGLRenderer({ canvas: tela, antialias: false }), px = new Pixelado(rd), V = (x, y, z) => new T.Vector3(x, y, z);
rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; rd.setPixelRatio(1);
const cena = new T.Scene(); cena.background = new T.Color('#0b0617'); cena.environment = new T.PMREMGenerator(rd).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .55;
const cam = new T.OrthographicCamera(-3, 3, 2, -2, .1, 30), gira = new OrbitControls(cam, tela); Object.assign(gira, { enablePan: false, enableDamping: true, minPolarAngle: .5, maxPolarAngle: 1.35, minZoom: .5, maxZoom: 4 });
/* Distância do alvo e dano de exemplo, por arma. */
const LONGE = { arco: 4, besta: 4, cajado: 3.6, chicote: 3 }, DANO = { espada: 11, espadao: 11, adaga: 7, machado: 9, martelo: 11, lanca: 11, chicote: 9, manoplas: 5, arco: 13, besta: 20, cajado: 12 };
const chamas = palco(cena), fx = new Efeitos(cena, cam), luta = new Combate(fx, (m, n, b) => numero(m.ponto('cabeca', [0, .62, 0]), n, b));
const E = { id: 'humanos.m', arma: null, skin: null, perto: false }, dist = () => LONGE[E.skin.pecas.arma] || 2;
const alvoSkin = { ...modelo('draconato.m'), time: '#ff3f4f' }; let eu, alvo, foco = V(0, .6, 0), alt = 3, tremer = V(0, 0, 0), W = 1, H = 1;

function monta() { if (eu) cena.remove(eu.grupo); eu = new Miniatura(E.skin); E.skin = structuredClone(eu.skin); if (!alvo) { alvo = new Miniatura(alvoSkin); cena.add(alvo.grupo); } cena.add(eu.grupo); arruma(); }
function arruma() { const d = dist() / 2; eu.grupo.position.set(-d, 0, 0); alvo.grupo.position.set(d, 0, 0); eu.grupo.rotation.y = Math.PI / 2; alvo.grupo.rotation.y = -Math.PI / 2; eu.anim.rota = null; alvo.grupo.visible = !E.perto; const antes = foco.clone(); foco.set(E.perto ? -d : 0, E.perto ? .85 : .8, 0); if (E.perto) eu.grupo.rotation.y = .35; [eu, alvo].forEach(m => { m.anim.assenta(); if (m.capa) m.capa.novo = true; m.tiras.forEach(t => { t.novo = true; }); }); alt = E.perto ? 2.3 : 3.6; cam.position.add(foco).sub(antes); gira.target.copy(foco); mede(); }
function mede() { const r = $('#palco').getBoundingClientRect(), z = Math.min(3, devicePixelRatio || 1); W = Math.max(2, r.width * z | 0); H = Math.max(2, r.height * z | 0); rd.setSize(W, H, false); const a = W / H, larg = E.perto ? 1.6 : dist() + 2, h = Math.max(alt, larg / a); Object.assign(cam, { left: -h * a / 2, right: h * a / 2, top: h / 2, bottom: -h / 2 }); cam.updateProjectionMatrix(); }
const liga = (el, nome, on, fn, papel) => { const b = document.createElement('button'); b.className = 'bt bt--p'; b.textContent = nome; b.setAttribute(papel || 'aria-pressed', on); b.onclick = fn; el.append(b); return b; };
function painel() {
  const r = $('#racas'), g = $('#genericos'), a = $('#armas'), an = $('#movimentos'); [r, g, a, an].forEach(x => { x.innerHTML = ''; });
  for (const k in RACAS) { const l = document.createElement('div'), n = document.createElement('span'); l.className = 'lab__raca'; n.textContent = RACAS[k].nome; l.append(n); for (const [s, t] of [['m', 'Masculino'], ['f', 'Feminino']]) { const b = liga(l, t, E.id === `${k}.${s}`, () => escolhe(`${k}.${s}`)); b.setAttribute('aria-label', `${RACAS[k].nome}, ${t.toLowerCase()}`); } r.append(l); }
  for (const k in GENERICOS) liga(g, GENERICOS[k].nome, k === E.id, () => escolhe(k));
  for (const k in PECAS.arma) liga(a, PECAS.arma[k][0], E.skin.pecas.arma === k, () => escolhe(E.id, k));
  eu.golpes.forEach((q, i) => liga(an, q.nome, false, () => golpeia(i))); for (const [n, f] of MOVES) liga(an, n, false, f);
}
/* Trocar de modelo volta para a arma que combina com ele. */
function escolhe(id, arma) { E.id = id; E.skin = modelo(id, arma); monta(); painel(); }
function numero(p, n, bloqueou) { const v = p.clone().project(cam), b = document.createElement('b'), r = $('#palco').getBoundingClientRect(); b.textContent = '−' + n; if (bloqueou) b.className = 'fraco'; b.style.left = (v.x + 1) / 2 * r.width + 'px'; b.style.top = (1 - v.y) / 2 * r.height + 'px'; $('#numeros').append(b); setTimeout(() => b.remove(), 950); }

/* ── Movimentos ── */
let vez = 0; const longe = () => { if (E.perto) { E.perto = false; $('#perto').setAttribute('aria-pressed', false); arruma(); } }, livre = () => !eu.ocupado && !alvo.ocupado;
/* O alvo usa machado: ele só acerta de perto, então chega junto antes de bater. */
const apanha = op => { longe(); if (!livre()) return; if (dist() > 2) { const x = eu.grupo.position.x; alvo.grupo.position.x = x + 2; alvo.anim.assenta(); } luta.golpear(alvo, eu, { golpe: vez++ % 2, dano: 9, ...op, fim: () => { alvo.grupo.position.x = dist() / 2; alvo.anim.assenta(); } }); };
function golpeia(i) { longe(); if (!livre()) return; vez = i + 1; luta.golpear(eu, alvo, { golpe: i, dano: DANO[E.skin.pecas.arma] || 6 }); }
const atacar = () => golpeia(vez % eu.golpes.length), so = f => () => { if (!eu.ocupado || eu.anim.tomba) f({ ouve: luta.ouve(eu) }); };
const MOVES = [
  ['Andar', () => { longe(); if (!livre()) return; const { x } = eu.grupo.position; eu.anda([[x, 1.1], [x - .9, 1.1], [x - .9, 0], [x, 0]]); }],
  ['Receber golpe', () => apanha({})], ['Bloquear', () => apanha({ golpe: 0, bloqueia: true })], ['Cair', () => apanha({ golpe: 0, dano: 20, mata: true })],
  ['Levantar', () => { if (eu.anim.tomba) eu.reage('levanta', null, { ouve: luta.ouve(eu) }); }],
  ['Comemorar', so(o => eu.comemora(o))], ['Gesto', so(o => eu.mania(o))],
];
let total = 0;
function passo(dt) {
  total += dt; let d = dt; if (fx.pausa > 0) { fx.pausa -= dt; d = dt * .06; }
  eu.anima(d); if (alvo.grupo.visible) alvo.anima(d); luta.passo(d, [eu, alvo]); fx.anima(d); chamas(total); gira.update(); cam.position.sub(tremer); tremer.set(Math.sin(total * 91), Math.sin(total * 77 + 1), 0).multiplyScalar(fx.tremor); cam.position.add(tremer); cam.updateMatrixWorld(); px.porCasa(cam, W, H); px.desenha(cena, cam);
}
cam.position.set(4.2, 5.2, 7.6); gira.target.set(0, 0, 0); escolhe('humanos.m'); new ResizeObserver(mede).observe($('#palco'));
$('#atacar').onclick = atacar; $('#perto').onclick = e => { E.perto = !E.perto; e.currentTarget.setAttribute('aria-pressed', E.perto); arruma(); };
const lab = window.lab = { E, RACAS, GENERICOS, MODELOS, PECAS, modelo, passo, atacar, golpeia, MOVES, luta, eu: () => eu, alvo: () => alvo, escolhe, px, cena, cam, gira, rd, T, Miniatura, parado: false, arma(a) { escolhe(E.id, a); }, perto(v) { E.perto = v; arruma(); } };
let ult = performance.now(); (function roda(t) { requestAnimationFrame(roda); const dt = Math.min(.05, Math.max(0, (t - ult) / 1000 || 0)); ult = t; if (!lab.parado && !document.hidden) passo(dt); })(ult);

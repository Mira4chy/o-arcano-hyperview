/* O Arcano — pisos e objetos do mapa: o que são, como se comportam e como aparecem no 2D.
   O mapa guarda três textos do mesmo tamanho, um caractere por quadrado:
     cells  a regra, que o banco também lê: ' ' fora, '0' livre, '1' bloqueado, '2' custa o dobro
     piso   o chão (PISOS), ' ' fora do mapa
     obj    o que está em cima (OBJETOS), ' ' nada
   cells sempre sai dos outros dois. Mapa antigo, só com cells, ganha pedra e parede. */
(() => {
  const PISOS = [
    { id: '0', nome: 'Pedra' }, { id: 'm', nome: 'Madeira' }, { id: 'g', nome: 'Grama' }, { id: 't', nome: 'Terra' }, { id: 's', nome: 'Areia' },
    { id: 'a', nome: 'Água', custa: 1, diz: 'custa o dobro para andar' }, { id: 'l', nome: 'Lava', diz: 'área perigosa' }, { id: '2', nome: 'Escombros', custa: 1, diz: 'custa o dobro para andar' }
  ];
  /* passa: dá para andar por cima. tapa: ninguém vê através. */
  const OBJETOS = [
    { id: '1', nome: 'Parede', tapa: 1 }, { id: 'W', nome: 'Parede de madeira', curto: 'Tábuas', tapa: 1 }, { id: 'D', nome: 'Porta', tapa: 1 }, { id: 'A', nome: 'Árvore', tapa: 1 },
    { id: 'P', nome: 'Pedra grande', curto: 'Rocha' }, { id: 'C', nome: 'Caixa' }, { id: 'B', nome: 'Barril' }, { id: 'M', nome: 'Mesa' }, { id: 'T', nome: 'Tocha', passa: 1 }, { id: 'F', nome: 'Fogueira' }
  ];
  const ABERTA = 'o'; // porta aberta: só aparece ao tocar na porta
  const piso = Object.fromEntries(PISOS.map((p) => [p.id, p])), obj = Object.fromEntries([...OBJETOS, { id: ABERTA, nome: 'Porta aberta', passa: 1 }].map((o) => [o.id, o]));
  OBJETOS.forEach((o) => { o.diz = `${o.passa ? 'dá para passar' : 'bloqueia a passagem'}${o.tapa ? ' e a visão' : o.passa ? '' : ', mas dá para ver por cima'}`; });
  const PAREDES = '1W', PORTAS = `D${ABERTA}`;

  const regra = (p, o) => (!piso[p] ? ' ' : obj[o] && !obj[o].passa ? '1' : piso[p].custa ? '2' : '0');
  const troca = (texto, i, c) => texto.slice(0, i) + c + texto.slice(i + 1);

  /* Completa e conserta as camadas. Onde discordam, vale cells: é o que o banco usa. */
  function normaliza(map) {
    const n = map.w * map.h, c = String(map.cells || '').padEnd(n, ' ').slice(0, n), P = String(map.piso || '').padEnd(n, ' ').slice(0, n).split(''), O = String(map.obj || '').padEnd(n, ' ').slice(0, n).split('');
    for (let i = 0; i < n; i++) {
      if (regra(P[i], O[i]) === c[i]) { if (!piso[P[i]]) { P[i] = ' '; O[i] = ' '; } else if (!obj[O[i]]) O[i] = ' '; continue; }
      if (c[i] === '1') { if (!piso[P[i]]) P[i] = '0'; O[i] = '1'; }
      else { O[i] = ' '; if (c[i] === ' ') P[i] = ' '; else if (c[i] === '2') P[i] = piso[P[i]]?.custa ? P[i] : '2'; else P[i] = piso[P[i]] && !piso[P[i]].custa ? P[i] : '0'; }
    }
    map.cells = c; map.piso = P.join(''); map.obj = O.join('');
    return map;
  }
  const fixa = (map, i, p, o) => {
    if (map.piso[i] === p && map.obj[i] === o) return false;
    map.piso = troca(map.piso, i, p); map.obj = troca(map.obj, i, o); map.cells = troca(map.cells, i, regra(p, o));
    return true;
  };
  /* Pinta um quadrado. Piso novo derruba parede e porta, mas deixa árvore, caixa e o resto. */
  function pinta(map, i, id) {
    if (piso[id]) return fixa(map, i, id, (PAREDES + PORTAS).includes(map.obj[i]) ? ' ' : map.obj[i]);
    return obj[id] ? fixa(map, i, map.piso[i] === ' ' ? '0' : map.piso[i], id) : false;
  }
  /* Apaga primeiro o objeto; sem objeto, tira o chão. */
  const apaga = (map, i) => (map.obj[i] !== ' ' ? fixa(map, i, map.piso[i], ' ') : fixa(map, i, ' ', ' '));
  const limpa = (map, i) => fixa(map, i, ' ', ' ');
  const porta = (map, i) => (PORTAS.includes(map.obj[i]) && map.obj[i] !== ' ' ? fixa(map, i, map.piso[i], map.obj[i] === 'D' ? ABERTA : 'D') : false);
  const ehPorta = (map, i) => map.obj[i] === 'D' || map.obj[i] === ABERTA;
  const oNome = (id) => (piso[id] || obj[id] || {}).nome || '';
  const no = (map, x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? ' ' : map.obj[y * map.w + x]);
  const tapa = (map, x, y) => !!obj[no(map, x, y)]?.tapa;
  /* Porta entre paredes: de lado a lado (false) ou de cima a baixo (true). */
  const portaEmPe = (map, x, y) => { const p = (a, b) => (PAREDES + PORTAS).includes(no(map, a, b)) && no(map, a, b) !== ' '; return (p(x, y - 1) || p(x, y + 1)) && !(p(x - 1, y) && p(x + 1, y)); };
  /* O mesmo quadrado sorteia sempre o mesmo desenho, em 2D e em 3D. */
  const sorte = (x, y, k = 0) => { let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(k + 3, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ── 2D: cada desenho é feito uma vez por tamanho e depois só carimbado. Medidas de 0 a 100. ── */
  const COR = { '0': ['#4a3d6e', '#4f4275'], m: ['#7a5138', '#83583d'], g: ['#38664a', '#3c6d4f'], t: ['#6b4c3c', '#725141'], s: ['#b3946a', '#ba9b71'], a: ['#2f6a9e', '#3371a7'], l: ['#c4421f', '#cf4a22'], '2': ['#453a63', '#4a3f69'] };
  const PISO = {
    m(c, r) { c.strokeStyle = 'rgba(38,18,10,.55)'; c.lineWidth = 4; c.beginPath(); [25, 50, 75].forEach((y) => { c.moveTo(0, y); c.lineTo(100, y); }); [0, 1, 2, 3].forEach((k) => { const x = 15 + r(k) * 70; c.moveTo(x, k * 25); c.lineTo(x, k * 25 + 25); }); c.stroke(); },
    g(c, r) { c.strokeStyle = '#5f9a66'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 4; k++) { const x = 14 + r(k) * 70, y = 28 + r(k + 9) * 62; c.moveTo(x, y); c.lineTo(x - 5, y - 13); c.moveTo(x + 5, y); c.lineTo(x + 9, y - 11); } c.stroke(); },
    t(c, r) { c.fillStyle = 'rgba(40,22,16,.4)'; for (let k = 0; k < 5; k++) bola(c, 10 + r(k) * 80, 10 + r(k + 9) * 80, 3 + r(k + 5) * 5); },
    s(c, r) { c.strokeStyle = 'rgba(120,86,48,.5)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 3; k++) { const x = r(k) * 45, y = 20 + k * 28 + r(k + 9) * 10; c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 12, x + 46, y); } c.stroke(); },
    a(c, r) { c.strokeStyle = 'rgba(178,222,255,.6)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 3; k++) { const x = 8 + r(k) * 40, y = 22 + k * 28; c.moveTo(x, y); c.quadraticCurveTo(x + 11, y - 9, x + 22, y); c.quadraticCurveTo(x + 33, y + 9, x + 44, y); } c.stroke(); },
    l(c, r) { c.fillStyle = '#ffb03a'; for (let k = 0; k < 3; k++) bola(c, 16 + r(k) * 68, 16 + r(k + 9) * 68, 6 + r(k + 5) * 9); c.fillStyle = 'rgba(70,14,12,.55)'; for (let k = 3; k < 6; k++) bola(c, 10 + r(k) * 80, 10 + r(k + 9) * 80, 8 + r(k + 5) * 8); },
    2(c, r) { for (let k = 0; k < 6; k++) { const x = 12 + r(k) * 72, y = 14 + r(k + 9) * 70, s = 7 + r(k + 5) * 9; c.fillStyle = k % 2 ? '#7d70a3' : '#251a3f'; c.beginPath(); c.moveTo(x - s, y + s * .5); c.lineTo(x - s * .4, y - s * .7); c.lineTo(x + s * .8, y - s * .4); c.lineTo(x + s, y + s * .6); c.closePath(); c.fill(); } }
  };
  const bola = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const caixa = (c, x, y, w, h, r, cor, fio) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (cor) { c.fillStyle = cor; c.fill(); } if (fio) { c.strokeStyle = fio; c.stroke(); } };
  const sombra = (c, x, y, a, b) => { c.fillStyle = 'rgba(12,6,26,.38)'; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fill(); };
  /* f: { topo } a parede mostra a borda de cima; { empe } a porta fica de cima a baixo. */
  const OBJ = {
    1(c, r, f) { c.fillStyle = '#1d1433'; c.fillRect(0, 0, 100, 100); c.strokeStyle = 'rgba(106,90,153,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 58); c.lineTo(100, 58); c.moveTo(30 + r(1) * 40, 18); c.lineTo(30 + r(1) * 40, 58); c.moveTo(20 + r(2) * 60, 58); c.lineTo(20 + r(2) * 60, 100); c.stroke(); if (f.topo) { c.fillStyle = '#6a5a99'; c.fillRect(0, 0, 100, 17); } },
    W(c, r, f) { c.fillStyle = '#4d2d1c'; c.fillRect(0, 0, 100, 100); c.strokeStyle = '#2a150c'; c.lineWidth = 5; c.beginPath(); [25, 50, 75].forEach((x) => { c.moveTo(x, 0); c.lineTo(x, 100); }); c.stroke(); c.fillStyle = '#6d4329'; c.fillRect(0, 60, 100, 13); if (f.topo) { c.fillStyle = '#a06a41'; c.fillRect(0, 0, 100, 17); } },
    D(c, r, f) { gira(c, f.empe); c.fillStyle = '#2a150c'; c.fillRect(0, 30, 100, 40); caixa(c, 8, 36, 84, 28, 4, '#a8683a'); c.strokeStyle = '#5b3019'; c.lineWidth = 4; c.beginPath(); [36, 64].forEach((x) => { c.moveTo(x, 36); c.lineTo(x, 64); }); c.stroke(); c.fillStyle = '#f0c063'; bola(c, 80, 50, 5.5); },
    [ABERTA](c, r, f) { gira(c, f.empe); c.fillStyle = '#2a150c'; c.fillRect(0, 30, 12, 40); c.fillRect(88, 30, 12, 40); caixa(c, 8, 0, 15, 52, 4, '#a8683a'); c.fillStyle = '#f0c063'; bola(c, 15, 10, 4.5); },
    A(c, r) { sombra(c, 54, 60, 48, 44); c.fillStyle = '#1f4a35'; [[50, 50, 45], [30, 36, 24], [70, 34, 25], [72, 66, 24], [32, 70, 23]].forEach((q) => bola(c, ...q)); c.fillStyle = '#2f7a4c'; bola(c, 46, 44, 32); c.fillStyle = '#54a866'; bola(c, 38 + r(1) * 6, 35, 15); bola(c, 60, 44 + r(2) * 8, 9); },
    P(c, r) { sombra(c, 53, 62, 42, 32); c.fillStyle = '#6f6690'; c.beginPath(); [[14, 60], [22 + r(1) * 8, 30], [48, 14 + r(2) * 8], [78, 26], [90, 56], [74, 82], [34, 84]].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.fillStyle = '#9b92bd'; c.beginPath(); [[26, 50], [32, 33], [50, 22], [70, 32], [56, 48]].forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
    C(c) { sombra(c, 53, 58, 44, 40); c.lineWidth = 7; caixa(c, 13, 13, 74, 74, 5, '#a26a3d', '#5b3019'); c.strokeStyle = '#6f4122'; c.lineWidth = 8; c.beginPath(); c.moveTo(20, 20); c.lineTo(80, 80); c.moveTo(80, 20); c.lineTo(20, 80); c.stroke(); },
    B(c) { sombra(c, 53, 56, 38, 36); c.fillStyle = '#5b3019'; bola(c, 50, 50, 36); c.fillStyle = '#9a6238'; bola(c, 50, 50, 29); c.strokeStyle = '#6f4122'; c.lineWidth = 4; c.beginPath(); [36, 50, 64].forEach((x) => { c.moveTo(x, 26); c.lineTo(x, 74); }); c.stroke(); c.strokeStyle = '#b8bfd2'; c.lineWidth = 4; c.beginPath(); c.arc(50, 50, 33, 0, 7); c.stroke(); },
    M(c) { sombra(c, 52, 58, 48, 38); c.lineWidth = 6; caixa(c, 6, 16, 88, 68, 8, '#8d5a36', '#4d2817'); c.strokeStyle = 'rgba(60,28,14,.6)'; c.lineWidth = 4; c.beginPath(); [39, 61].forEach((y) => { c.moveTo(10, y); c.lineTo(90, y); }); c.stroke(); },
    T(c) { const g = c.createRadialGradient(50, 50, 6, 50, 50, 50); g.addColorStop(0, 'rgba(255,176,74,.75)'); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100); c.fillStyle = '#3b2a22'; bola(c, 50, 50, 15); c.fillStyle = '#ff8a2e'; bola(c, 50, 50, 11); c.fillStyle = '#ffe28a'; bola(c, 50, 50, 6); },
    F(c) { const g = c.createRadialGradient(50, 50, 10, 50, 50, 50); g.addColorStop(0, 'rgba(255,150,54,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 100, 100); c.fillStyle = '#7d7399'; for (let k = 0; k < 8; k++) bola(c, 50 + Math.cos(k * .785) * 32, 50 + Math.sin(k * .785) * 32, 9); c.strokeStyle = '#5b3019'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(33, 38); c.lineTo(67, 62); c.moveTo(67, 38); c.lineTo(33, 62); c.stroke(); c.fillStyle = '#ff8a2e'; bola(c, 50, 50, 15); c.fillStyle = '#ffe28a'; bola(c, 50, 50, 8); }
  };
  const gira = (c, sim) => { if (sim) { c.translate(100, 0); c.rotate(Math.PI / 2); } };
  const CARIMBO = new Map();
  function carimbo(tipo, id, px, v, f = {}) {
    const k = `${tipo}${id}${px}|${v}|${f.topo ? 1 : 0}${f.empe ? 1 : 0}`;
    let q = CARIMBO.get(k);
    if (!q) {
      if (CARIMBO.size > 900) CARIMBO.clear(); // zoom novo refaz tudo: não deixa acumular
      q = document.createElement('canvas'); q.width = q.height = px;
      const c = q.getContext('2d'); c.scale(px / 100, px / 100);
      const r = (n) => sorte(v, n, id.charCodeAt(0));
      if (tipo === 'p') { c.fillStyle = COR[id][v & 1]; c.fillRect(0, 0, 100, 100); PISO[id]?.(c, r); } else OBJ[id](c, r, f);
      CARIMBO.set(k, q);
    }
    return q;
  }
  const variante = (x, y) => ((sorte(x, y) * 4) | 0) * 2 + ((x + y) & 1);
  /* fundo: há uma imagem embaixo. Nela, a pedra comum fica transparente e as paredes só o Mestre vê. */
  function desenhaPiso(ctx, map, x, y, cs, dpr, fundo) {
    const p = map.piso[y * map.w + x];
    if (!piso[p] || (fundo && p === '0')) return;
    if (fundo) { ctx.save(); ctx.globalAlpha = .72; }
    ctx.drawImage(carimbo('p', p, Math.round(cs * dpr), variante(x, y)), x * cs, y * cs, cs, cs);
    if (fundo) ctx.restore();
  }
  function desenhaObj(ctx, map, x, y, cs, dpr) {
    const o = no(map, x, y);
    if (!obj[o]) return;
    const parede = PAREDES.includes(o), px = Math.round(cs * dpr);
    ctx.drawImage(carimbo('o', o, px, variante(x, y) >> 1, { topo: parede && !(PAREDES.includes(no(map, x, y - 1)) && no(map, x, y - 1) !== ' '), empe: PORTAS.includes(o) && portaEmPe(map, x, y) }), x * cs, y * cs, cs, cs);
  }
  /* Amostra para os botões da paleta e retrato do mapa inteiro para os cartões. */
  const icones = {};
  function icone(id) {
    if (icones[id]) return icones[id];
    const q = document.createElement('canvas'); q.width = q.height = 72;
    const c = q.getContext('2d');
    c.drawImage(carimbo('p', piso[id] ? id : '0', 72, 0), 0, 0);
    if (obj[id]) c.drawImage(carimbo('o', id, 72, 1, { topo: true }), 0, 0);
    return (icones[id] = q.toDataURL());
  }
  function retrato(canvas, m, larg = 480) {
    const map = normaliza({ ...m }), cs = Math.max(2, Math.min(40, larg / map.w)), W = Math.round(map.w * cs), H = Math.round(map.h * cs);
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d');
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) desenhaPiso(c, map, x, y, cs, 1);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) desenhaObj(c, map, x, y, cs, 1);
  }

  window.ArcanoTerreno = { PISOS, OBJETOS, PAREDES, CAMADAS: ['cells', 'piso', 'obj'], normaliza, pinta, apaga, limpa, fixa, porta, ehPorta, portaEmPe, tapa, regra, ehPiso: (id) => !!piso[id], nome: oNome, sorte, desenhaPiso, desenhaObj, icone, retrato };
})();

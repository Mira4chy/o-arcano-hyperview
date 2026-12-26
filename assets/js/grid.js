/* O Arcano — grid de exemplo: mostra o alcance e a área de uma magia, arma ou habilidade.
   Não conhece regra de sistema nenhum. A conta da área (celulas) é a mesma que o mapa da mesa usa.
   Área: { alcance, forma, tamanho, largura, alvos }. forma: alvo, quadrado, raio, cone, linha ou cena;
   alvos: inimigos, aliados, todos ou proprio. */
(() => {
  const { esc, janela } = window.ArcanoBlocos;
  const n = (x) => parseInt(x, 10) || 0;
  const DE = { x: 0, y: 0, s: 1 }; // quem usa, no exemplo

  /* ── A conta, igual para o mapa e o exemplo ── */
  const cobre = (p, x, y) => x >= p.x && y >= p.y && x < p.x + p.s && y < p.y + p.s;
  /* Quadrados de uma peça até um ponto: 1 = encostado, inclusive na diagonal. */
  const dist = (p, x, y) => Math.max(0, p.x - x, x - (p.x + p.s - 1), p.y - y, y - (p.y + p.s - 1));
  /* de: quem usa ({ x, y, s: tamanho em quadrados }); cx, cy: o quadrado mirado. Não olha paredes nem bordas. */
  function celulas(de, a, cx, cy) {
    const out = [], t = Math.max(1, a.tamanho), l = Math.max(1, a.largura), s = de.s;
    const o = { x: de.x + (s - 1) / 2, y: de.y + (s - 1) / 2 };
    if (a.forma === 'quadrado') {
      const x0 = cx - Math.floor((t - 1) / 2), y0 = cy - Math.floor((l - 1) / 2);
      for (let y = y0; y < y0 + l; y++) for (let x = x0; x < x0 + t; x++) out.push([x, y]);
    } else if (a.forma === 'raio') {
      const c = a.alcance === 0 ? o : { x: cx, y: cy };
      for (let y = Math.floor(c.y - t); y <= Math.ceil(c.y + t); y++) for (let x = Math.floor(c.x - t); x <= Math.ceil(c.x + t); x++) {
        if ((x - c.x) ** 2 + (y - c.y) ** 2 <= t * t + 0.01 && (a.alcance > 0 || !cobre(de, x, y))) out.push([x, y]);
      }
    } else if (a.forma === 'cone' || a.forma === 'linha') {
      const dx = cx - o.x, dy = cy - o.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      for (let y = de.y - t - s; y <= de.y + t + s; y++) for (let x = de.x - t - s; x <= de.x + t + s; x++) {
        if (cobre(de, x, y)) continue;
        const vx = x - o.x, vy = y - o.y, along = vx * ux + vy * uy, across = Math.abs(-vx * uy + vy * ux), reach = along - (s - 1) / 2;
        if (reach > 0 && reach <= t + 0.01 && across <= (a.forma === 'cone' ? along + 0.01 : l / 2)) out.push([x, y]);
      }
    }
    return out;
  }

  /* ── O quadro: quanto do chão aparece ── */
  const limpa = (a) => ({ alcance: Math.max(0, n(a.alcance)), forma: a.forma || 'alvo', tamanho: Math.max(1, n(a.tamanho)), largura: Math.max(1, n(a.largura)), alvos: a.alvos || 'inimigos' });
  /* Só em si mesmo não há o que mostrar. */
  const vale = (a) => !!a && !(a.forma === 'alvo' && a.alvos === 'proprio');
  const prende = (x, a, b) => Math.min(b, Math.max(a, x));
  /* [máximo de colunas e linhas, mínimo, proporção mínima e máxima, folga]. No pequeno, alcance longo é cortado: o número já está ao lado. */
  const JEITOS = { mini: [19, 9, 11, 5, 2.2, 2.2, 1], painel: [33, 15, 11, 5, 2.2, 2.2, 1], vivo: [27, 17, 11, 7, 1.4, 2.2, 2] };
  function quadro(a, jeito = 'vivo') {
    const t = a.tamanho, l = a.largura, meio = a.forma === 'cena' || (['raio', 'quadrado'].includes(a.forma) && !a.alcance);
    const frente = { alvo: a.alcance || 1, raio: a.alcance + t, quadrado: a.alcance + Math.floor(t / 2), cone: t, linha: t, cena: 4 }[a.forma];
    const lado = { alvo: 1, raio: t, quadrado: Math.floor(l / 2), cone: t, linha: Math.floor(l / 2), cena: 2 }[a.forma];
    const [maxC, maxL, minC, minL, fino, largo, folga] = JEITOS[jeito];
    const quer = meio ? 2 * (frente + folga) + 1 : frente + 1 + 2 * folga;
    let linhas = prende(2 * (lado + folga) - (folga === 1 ? 1 : 0), minL, maxL), cols = prende(quer, minC, maxC);
    linhas = prende(Math.max(linhas, Math.floor(cols / largo)), minL, maxL) | 1;
    cols = prende(Math.max(cols, Math.ceil(linhas * fino)), minC, maxC);
    if (meio) cols |= 1;
    const x0 = meio ? -(cols >> 1) : -Math.max(folga, (cols - 1 - frente) >> 1), h = linhas >> 1;
    const q = { cols, linhas, x0, x1: x0 + cols - 1, h, cortado: x0 + cols - 1 < frente || h < lado };
    /* A mira começa no fim do alcance, com a área inteira à vista quando cabe. */
    const vai = a.forma === 'alvo' ? q.x1 - 1 : q.x1 - (a.forma === 'raio' ? t : Math.floor(t / 2));
    q.mira = meio ? [0, 0] : [['cone', 'linha'].includes(a.forma) ? Math.min(t, q.x1) : prende(vai, 1, a.alcance || 1), 0];
    q.dentro = ([x, y]) => x >= q.x0 && x <= q.x1 && Math.abs(y) <= h;
    q.todas = Array.from({ length: cols * linhas }, (_, i) => [x0 + (i % cols), Math.floor(i / cols) - h]);
    return q;
  }
  const area = (a, q, [x, y]) => (a.forma === 'cena' ? q.todas : celulas(DE, a, x, y).filter(q.dentro));

  /* ── Peças do exemplo: sempre nos mesmos lugares, umas dentro da área e outras fora ── */
  function pecas(a, q) {
    const cs = area(a, q, q.mira).filter(([x, y]) => x || y), out = [], ocupa = new Set(['0,0']);
    const poe = (c, lado) => { if (c && q.dentro(c) && !ocupa.has(String(c))) { ocupa.add(String(c)); out.push({ x: c[0], y: c[1], lado }); } };
    const quem = a.alvos === 'aliados' ? 'aliado' : 'inimigo', outro = quem === 'aliado' ? 'inimigo' : 'aliado';
    const perto = (lista, [x, y]) => lista.filter((c) => !ocupa.has(String(c))).sort((p, r) => (Math.hypot(p[0] - x, p[1] - y) - Math.hypot(r[0] - x, r[1] - y)) || p[1] - r[1] || p[0] - r[0])[0];
    if (a.forma === 'alvo') poe(q.mira, quem);
    else {
      const m = [cs.reduce((s, c) => s + c[0], 0) / (cs.length || 1), 0];
      poe(perto(cs, q.mira[0] ? m : [2, 0]), quem);
      if (cs.length > 3) poe(perto(cs, [m[0] + (a.tamanho > 2 ? 2 : 1), -1]), quem);
      if (cs.length > 4) poe(perto(cs, [m[0] - 1, 1]), outro);
    }
    const fora = q.todas.filter(([x, y]) => !cs.some((c) => c[0] === x && c[1] === y));
    poe(perto(fora, [q.x1 - 1, q.h - 1]), quem);
    poe(perto(fora, [-1, -q.h + 1]), outro);
    return out;
  }
  const serve = (a, lado) => a.alvos === 'todos' || (a.alvos === 'proprio' ? lado === 'eu' : a.alvos === 'aliados' ? lado !== 'inimigo' : lado === 'inimigo');

  /* ── Desenho: 1 quadrado = 1 unidade ── */
  const traco = (cs) => cs.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');
  const peca = (x, y, lado, pego) => {
    const c = `class="grid__${lado}${pego ? ' grid__pego' : ''}"`;
    return lado === 'inimigo' ? `<path ${c} d="M${x + .5} ${y + .1}l.4 .4l-.4 .4l-.4 -.4z"/>` : `<circle ${c} cx="${x + .5}" cy="${y + .5}" r="${lado === 'eu' ? .38 : .32}"/>`;
  };
  const chao = (a, q) => {
    const linhas = [];
    for (let x = q.x0; x <= q.x1 + 1; x++) linhas.push(`M${x} ${-q.h}v${q.linhas}`);
    for (let y = -q.h; y <= q.h + 1; y++) linhas.push(`M${q.x0} ${y}h${q.cols}`);
    const alcanca = a.alcance > 0 && ['alvo', 'raio', 'quadrado'].includes(a.forma) ? q.todas.filter(([x, y]) => (x || y) && dist(DE, x, y) <= a.alcance) : [];
    return `${alcanca.length ? `<path class="grid__alcance" d="${traco(alcanca)}"/>` : ''}<path class="grid__linhas" d="${linhas.join('')}"/>`;
  };
  const svg = (q, dentro, at) => `<svg viewBox="${q.x0 - .05} ${-q.h - .05} ${q.cols + .1} ${q.linhas + .1}" ${at}>${dentro}</svg>`;
  const caminho = ([x, y]) => (Math.max(Math.abs(x), Math.abs(y)) > 1 ? `<path class="grid__mira" d="M.5 .5L${x + .5} ${y + .5}"/>` : '');
  const mirado = (a) => ['alvo', 'raio', 'quadrado'].includes(a.forma);
  function parado(a, jeito) {
    const q = quadro(a, jeito), cs = a.forma === 'alvo' ? [q.mira] : area(a, q, q.mira);
    return [q, `${chao(a, q)}<path class="grid__area" d="${traco(cs)}"/>${mirado(a) ? caminho(q.mira) : ''}${peca(0, 0, 'eu')}`];
  }

  /* Pequeno, para cartas e botões. O texto ao lado já diz a regra. */
  function mini(a0) {
    if (!vale(a0)) return '';
    return svg(...parado(limpa(a0), 'mini'), 'class="grid grid--mini" aria-hidden="true"');
  }
  /* Parado, ao criar. rotulo: a área por extenso, para quem não vê o desenho. */
  function desenho(a0, rotulo) {
    if (!vale(a0)) return '';
    const [q, d] = parado(limpa(a0), 'painel');
    return `<div class="grid-caixa">${svg(q, d, `class="grid" role="img" aria-label="${esc(rotulo)}"`)}${q.cortado ? '<p>É maior que este desenho.</p>' : ''}</div>`;
  }

  /* ── Exemplo vivo: tocar ou arrastar mira ── */
  const conta = (l, um, varios) => (l ? `${l} ${l === 1 ? um : varios}` : '');
  function cena(a, mira) {
    const q = quadro(a), ps = pecas(a, q), alvo = a.forma === 'alvo';
    let cs = [], pegos = [], diz = '', eu = false;
    if (alvo) {
      const p = ps.find((x) => x.x === mira[0] && x.y === mira[1]), d = dist(DE, ...mira), ate = Math.max(1, a.alcance);
      cs = [mira];
      if (!p) diz = mira[0] || mira[1] ? 'Não há ninguém aí.' : 'Este é quem usa.';
      else if (!serve(a, p.lado)) diz = `Não vale para ${p.lado}.`;
      else if (d > ate) diz = `Fora do alcance: está a ${d}q e alcança ${ate}q.`;
      else pegos = [p];
    } else {
      cs = area(a, q, mira);
      const pega = (x, y) => cs.some((c) => c[0] === x && c[1] === y);
      pegos = ps.filter((p) => serve(a, p.lado) && pega(p.x, p.y));
      eu = serve(a, 'eu') && pega(0, 0);
    }
    const quem = [conta(pegos.filter((p) => p.lado === 'inimigo').length, 'inimigo', 'inimigos'), conta(pegos.filter((p) => p.lado === 'aliado').length, 'aliado', 'aliados'), eu ? 'quem usa' : ''].filter(Boolean);
    diz ||= quem.length ? `Atinge ${quem.length > 1 ? `${quem.slice(0, -1).join(', ')} e ${quem.at(-1)}` : quem[0]}.` : 'Não atinge ninguém.';
    return { q, diz, dentro: `${chao(a, q)}<path class="grid__area" d="${traco(cs)}"/>${mirado(a) ? caminho(mira) : ''}${ps.map((p) => peca(p.x, p.y, p.lado, pegos.includes(p))).join('')}${peca(0, 0, 'eu', eu)}` };
  }
  const sinal = (lado, nome) => `<span><svg viewBox="0 0 1 1" class="grid__sinal" aria-hidden="true">${peca(0, 0, lado)}</svg>${nome}</span>`;
  /* A cena inteira e o que sai em volta de quem usa não têm o que mirar. */
  const fixo = (a) => a.forma === 'cena' || (a.forma === 'raio' && !a.alcance);
  function vivo(a0) {
    if (!vale(a0)) return '';
    const a = limpa(a0), mira = quadro(a).mira, c = cena(a, mira);
    return `<div class="grid-caixa" data-grid="${esc(JSON.stringify(a))}" data-mira="${mira}">
      ${svg(c.q, c.dentro, fixo(a) ? 'class="grid" role="img" aria-label="Exemplo no grid"' : 'class="grid grid--vivo" tabindex="0" role="application" aria-label="Exemplo no grid. Use as setas para mirar."')}
      <p role="status">${c.diz}</p>
      <div class="grid__legenda">${sinal('eu', 'Quem usa')}${sinal('inimigo', 'Inimigo')}${sinal('aliado', 'Aliado')}</div>
      ${fixo(a) ? '' : `<small>Toque ou arraste no grid para mirar.${c.q.cortado ? ' O alcance real passa deste desenho.' : ''}</small>`}</div>`;
  }
  function mirar(caixa, x, y) {
    const a = JSON.parse(caixa.dataset.grid), q = quadro(a);
    x = prende(x, q.x0, q.x1); y = prende(y, -q.h, q.h);
    /* A área para na borda do alcance, onde o mapa também não deixa passar. */
    if (a.forma !== 'alvo' && a.alcance > 0 && mirado(a)) { x = prende(x, -a.alcance, a.alcance); y = prende(y, -a.alcance, a.alcance); }
    if (!x && !y && ['cone', 'linha'].includes(a.forma)) return; // sem direção
    if (caixa.dataset.mira === `${x},${y}`) return;
    caixa.dataset.mira = `${x},${y}`;
    const c = cena(a, [x, y]);
    caixa.querySelector('.grid').innerHTML = c.dentro;
    caixa.querySelector('[role="status"]').textContent = c.diz;
  }
  let arrasta = null;
  const aponta = (e) => {
    const m = arrasta.getScreenCTM();
    if (m) mirar(arrasta.closest('[data-grid]'), Math.floor((e.clientX - m.e) / m.a), Math.floor((e.clientY - m.f) / m.d));
  };
  document.addEventListener('pointerdown', (e) => { const g = e.button ? null : e.target.closest?.('.grid--vivo'); if (g) { arrasta = g; aponta(e); } });
  document.addEventListener('pointermove', (e) => { if (arrasta) aponta(e); });
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { arrasta = null; }));
  document.addEventListener('keydown', (e) => {
    const g = e.target.closest?.('.grid--vivo'), passo = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!g || !passo) return;
    e.preventDefault();
    const caixa = g.closest('[data-grid]'), a = JSON.parse(caixa.dataset.grid);
    let [x, y] = caixa.dataset.mira.split(',').map(Number);
    x += passo[0]; y += passo[1];
    if (!x && !y && ['cone', 'linha'].includes(a.forma)) { x += passo[0]; y += passo[1]; } // passa por cima de quem usa
    mirar(caixa, x, y);
  });

  /* Botão que abre o exemplo numa janela, para fichas e habilidades. */
  const botao = (nome, a, classe = 'bt bt--p') => (vale(a) ? `<button type="button" class="${classe}" data-ver-grid="${esc(JSON.stringify(limpa(a)))}" data-nome="${esc(nome)}">Ver no grid</button>` : '');
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ver-grid]');
    if (b) { e.preventDefault(); janela(b.dataset.nome, vivo(JSON.parse(b.dataset.verGrid))); }
  });

  window.ArcanoGrid = { celulas, dist, vale, mini, desenho, vivo, botao };
})();

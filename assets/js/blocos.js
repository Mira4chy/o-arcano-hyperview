/* O Arcano — blocos: criar, carta, lista e página, iguais para qualquer sistema e qualquer parte do livro.
   Aqui não há regra de jogo nenhuma. Tudo vem da definição (assets/js/sistemas/).

   Definição de uma parte:
     nome, artigo      'magia', 'a'
     blocos            { id: { nome, campos: [...], linhas?, fixo?, dica?, quando? } } na ordem da tela; 'base' é o primeiro
     moldes            { tipo: [ids] }  com que blocos cada tipo começa (o tipo é base.tipo; sem tipos, use '')
     partida           { tipo: { bloco: {...} } }  valores iniciais que fogem do padrão
     carta(v)          { nome, img, cor, numeros: [[valor, rótulo]], frase }

   Campo: { id, nome, tipo, ops, vazio, inicial, pede, dica, exemplo, min, max, largo, alto, quando(v, linha) }
     tipo: texto | area | numero | dados (3d6) | lista | opcoes (botões) | imagem */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const pares = (ops) => (Array.isArray(ops) ? ops.map((o) => (Array.isArray(o) ? o : [o, o])) : Object.entries(ops || {}));
  const icone = (d, t = 18) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const X = 'M18 6 6 18M6 6l12 12', MAIS = 'M12 5v14M5 12h14', VOLTA = 'M15 18l-6-6 6-6', VAI = 'M9 18l6-6-6-6';

  /* ── Valores ─────────────────────────────────── */
  const tipoDe = (v) => v.base.tipo || '';
  const linhaVazia = (b) => Object.fromEntries(b.campos.map((c) => [c.id, c.inicial ?? '']));
  const blocoVazio = (def, id, tipo) => {
    const b = def.blocos[id];
    const dado = { ...linhaVazia(b), ...(def.partida?.[tipo]?.[id] || {}) };
    return b.linhas ? [dado] : dado;
  };
  const cabe = (b, v, linha) => !b.quando || b.quando(v, linha);
  const temLinha = (b, l) => b.campos.some((c) => c.inicial === undefined && String(l[c.id] ?? '').trim() !== '');

  function novo(def, tipo = Object.keys(def.moldes)[0]) {
    const v = { blocos: [...def.moldes[tipo]] };
    Object.keys(def.blocos).forEach((id) => { v[id] = blocoVazio(def, id, tipo); });
    if ('tipo' in v.base) v.base.tipo = tipo;
    return v;
  }
  /* Trocar o tipo troca o molde, sem perder o que já foi escrito. */
  function trocarTipo(def, v, antes) {
    const agora = tipoDe(v), sai = def.moldes[antes] || [], entra = def.moldes[agora] || [];
    const mexido = (id) => !igual(v[id], blocoVazio(def, id, antes));
    v.blocos = Object.keys(def.blocos).filter((id) => id !== 'base' && cabe(def.blocos[id], v)
      && (entra.includes(id) || (v.blocos.includes(id) && (!sai.includes(id) || mexido(id)))));
    Object.keys(def.blocos).forEach((id) => { if (id !== 'base' && !mexido(id)) v[id] = blocoVazio(def, id, agora); });
  }

  const DADOS = /^\s*\d{1,2}\s*d\s*\d{1,3}\s*$/i;
  function faltas(def, v) {
    const out = [];
    ['base', ...v.blocos].forEach((id) => {
      const b = def.blocos[id];
      (b.linhas ? v[id] : [v[id]]).forEach((l, i) => b.campos.forEach((c) => {
        if (!cabe(c, v, l)) return;
        const txt = String(l[c.id] ?? '').trim();
        const chave = b.linhas ? `${id}.${i}.${c.id}` : `${id}.${c.id}`;
        if (c.pede && !txt && (!b.linhas || temLinha(b, l))) out.push({ chave, nome: c.nome });
        if (c.tipo === 'dados' && txt && !DADOS.test(txt)) out.push({ chave, nome: `${c.nome} no formato 3d6` });
      }));
    });
    return out;
  }

  /* ── Carta ───────────────────────────────────── */
  function carta(c, { titulo = 'strong', frase = true } = {}) {
    return `<div class="carta carta--regra"><div class="carta__folha">
      <div class="carta__arte" ${c.cor ? `style="color:${esc(c.cor)}"` : ''}>${window.ArcanoSigilo ? ArcanoSigilo.html(c.nome || '?') : ''}${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</div>
      <${titulo} class="carta__nome">${esc(c.nome || 'Sem nome')}</${titulo}>
      ${c.numeros.length || (frase && c.frase) ? `<div class="carta__regra">
        ${c.numeros.length ? `<div class="carta__nums">${c.numeros.map(([n, r]) => `<span><b>${esc(n)}</b><small>${esc(r)}</small></span>`).join('')}</div>` : ''}
        ${frase && c.frase ? `<p>${esc(c.frase)}</p>` : ''}
      </div>` : ''}
    </div></div>`;
  }

  /* ── Criar e editar ──────────────────────────── */
  function campoHTML(c, v, linha, chave) {
    if (!cabe(c, v, linha)) return '';
    const val = linha[c.id] ?? '', id = `c-${chave.replace(/\./g, '-')}`;
    const at = `id="${id}" data-c="${chave}"`;
    const rotulo = `${esc(c.nome)}${c.dica ? ` <small>${esc(c.dica)}</small>` : ''}`;
    if (c.tipo === 'opcoes') {
      return `<div class="campo campo--largo" role="group" aria-label="${esc(c.nome)}"><span>${rotulo}</span><div class="opcoes" ${at} tabindex="-1">
        ${pares(c.ops).map(([k, n]) => `<button type="button" class="opcao" data-op="${esc(k)}" aria-pressed="${k === val}">${esc(n)}</button>`).join('')}</div></div>`;
    }
    if (c.tipo === 'imagem') {
      return `<div class="campo campo--largo imagem" data-solta><input type="file" accept="image/*" ${at} hidden>
        <label class="bt" for="${id}">${val ? 'Trocar imagem' : 'Escolher imagem'}</label>
        ${val ? `<button type="button" class="bt bt--vazio" data-sem-imagem="${chave}">Tirar</button>` : '<span>ou arraste para cá</span>'}</div>`;
    }
    let campo;
    if (c.tipo === 'lista') {
      const ops = pares(c.ops);
      if (val && !ops.some(([k]) => k === val)) ops.push([val, val]);
      campo = `<select ${at}>${c.vazio !== undefined ? `<option value="">${esc(c.vazio)}</option>` : ''}${ops.map(([k, n]) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    } else if (c.tipo === 'area') campo = `<textarea ${at} rows="${c.alto || 4}" placeholder="${esc(c.exemplo)}">${esc(val)}</textarea>`;
    else if (c.tipo === 'numero') campo = `<input type="number" inputmode="numeric" ${at} value="${esc(val)}" min="${c.min ?? 0}" max="${c.max ?? 999}" placeholder="${esc(c.exemplo)}">`;
    else campo = `<input type="text" ${at} value="${esc(val)}" maxlength="${c.max || 200}" placeholder="${esc(c.exemplo)}" autocomplete="off">`;
    return `<label class="campo ${c.largo || c.tipo === 'area' ? 'campo--largo' : ''}"><span>${rotulo}</span>${campo}</label>`;
  }

  function blocoHTML(def, v, id) {
    const b = def.blocos[id];
    const campos = (l, k) => b.campos.map((c) => campoHTML(c, v, l, `${k}.${c.id}`)).join('');
    const dica = typeof b.dica === 'function' ? b.dica(v) : b.dica;
    return `<section class="bloco" data-bloco="${id}">
      <header><h2>${esc(b.nome)}</h2>${b.fixo || id === 'base' ? '' : `<button type="button" class="bloco__x" data-tira="${id}" aria-label="Tirar ${esc(b.nome)}">${icone(X)}</button>`}</header>
      ${dica ? `<p class="bloco__dica">${esc(dica)}</p>` : ''}
      ${b.linhas
        ? `${v[id].map((l, i) => `<div class="bloco__linha"><div class="bloco__campos">${campos(l, `${id}.${i}`)}</div>
            ${v[id].length > 1 ? `<button type="button" class="bloco__x" data-tira-linha="${id}.${i}" aria-label="Tirar ${esc(b.linhas)} ${i + 1}">${icone(X)}</button>` : ''}</div>`).join('')}
          <button type="button" class="bt bt--p bt--vazio bloco__mais" data-mais-linha="${id}">${icone(MAIS, 16)}${esc(b.linhas)}</button>`
        : `<div class="bloco__campos">${campos(v[id], id)}</div>`}
    </section>`;
  }

  function blocosHTML(def, v) {
    const sobra = Object.keys(def.blocos).filter((id) => id !== 'base' && !v.blocos.includes(id) && cabe(def.blocos[id], v));
    return ['base', ...v.blocos].map((id) => blocoHTML(def, v, id)).join('') + (sobra.length ? `
      <section class="bloco bloco--soma"><header><h2>Adicionar</h2></header><div class="opcoes">
        ${sobra.map((id) => `<button type="button" class="opcao" data-poe="${id}">${icone(MAIS, 16)}${esc(def.blocos[id].nome)}</button>`).join('')}</div></section>` : '');
  }

  function form({ def, valor, titulo, voltar, voltarNome, avisos = [], dados = '' }) {
    const salvar = `Salvar ${esc(def.nome)}`;
    return `<form class="oficina" data-oficina ${dados} novalidate>
      <header class="oficina__topo"><a class="bt bt--p" href="${esc(voltar)}">${icone(VOLTA, 16)}${esc(voltarNome)}</a><h1>${esc(titulo)}</h1></header>
      ${avisos.length ? `<div class="oficina__aviso"><strong>Confira antes de salvar</strong><ul>${avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
      <div class="oficina__blocos">${blocosHTML(def, valor)}</div>
      <aside class="oficina__lado" data-lado><div data-carta>${carta(def.carta(valor))}</div>
        <p class="oficina__erro" role="alert" data-erro hidden></p>
        <button type="submit" class="bt bt--lacre bt--g">${salvar}</button></aside>
      <div class="oficina__pe"><p class="oficina__erro" role="alert" data-erro hidden></p>
        <button type="button" class="bt" data-ver-carta aria-expanded="false">Ver carta</button><button type="submit" class="bt bt--lacre">${salvar}</button></div>
    </form>`;
  }

  /* salvar(v, arquivo) grava e muda de tela; se der erro, lança. imagemOk(arquivo) pode recusar a imagem. */
  function ligar(raiz, { def, valor, salvar, imagemOk = async () => true }) {
    const v = valor, corpo = raiz.querySelector('.oficina__blocos');
    let arquivo = null, tentou = false;
    const onde = (chave) => {
      const p = chave.split('.');
      return p.length === 3 ? [v[p[0]][+p[1]], p[2], def.blocos[p[0]].campos.find((c) => c.id === p[2])] : [v[p[0]], p[1], def.blocos[p[0]].campos.find((c) => c.id === p[1])];
    };
    const erros = () => {
      const f = tentou ? faltas(def, v) : [];
      raiz.querySelectorAll('[data-c]').forEach((el) => { if (f.some((x) => x.chave === el.dataset.c)) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
      raiz.querySelectorAll('[data-erro]').forEach((el) => { el.hidden = !f.length; el.textContent = f.length ? `Falta: ${[...new Set(f.map((x) => x.nome))].join(', ')}.` : ''; });
      return f;
    };
    const verCarta = () => { raiz.querySelector('[data-carta]').innerHTML = carta(def.carta(v)); };
    const mudou = () => { verCarta(); erros(); };
    const refaz = (foco) => {
      corpo.innerHTML = blocosHTML(def, v);
      mudou();
      if (foco) corpo.querySelector(foco)?.focus();
    };
    /* Só redesenha os blocos quando um campo aparece ou some por causa de outro. */
    const desenho = () => ['base', ...v.blocos].map((id) => { const b = def.blocos[id]; return (b.linhas ? v[id] : [v[id]]).map((l) => b.campos.map((c) => (cabe(c, v, l) ? 1 : 0)).join('')).join('/') + (typeof b.dica === 'function' ? b.dica(v) : ''); }).join('|');
    const poe = (chave, novoValor) => {
      const antes = desenho(), tipo = tipoDe(v), [obj, id] = onde(chave);
      obj[id] = novoValor;
      if (chave === 'base.tipo' && tipo !== novoValor) trocarTipo(def, v, tipo);
      if (desenho() !== antes || chave === 'base.tipo') refaz(`[data-c="${chave}"]${corpo.querySelector(`[data-c="${chave}"]`)?.matches('.opcoes') ? ` [data-op="${CSS.escape(novoValor)}"]` : ''}`);
      else mudou();
    };
    const imagem = async (chave, f) => {
      if (!f || !(await imagemOk(f))) return;
      arquivo = f;
      poe(chave, URL.createObjectURL(f));
      refaz();
    };

    raiz.addEventListener('input', (e) => { const c = e.target.closest('[data-c]'); if (c && e.target.type !== 'file') poe(c.dataset.c, e.target.value); });
    raiz.addEventListener('change', (e) => { if (e.target.type === 'file') imagem(e.target.dataset.c, e.target.files[0]); });
    raiz.addEventListener('dragover', (e) => { if (e.target.closest('[data-solta]')) e.preventDefault(); });
    raiz.addEventListener('drop', (e) => {
      const solta = e.target.closest('[data-solta]');
      if (!solta) return;
      e.preventDefault();
      imagem(solta.querySelector('[data-c]').dataset.c, e.dataTransfer.files[0]);
    });
    const verNoCelular = (abre) => { raiz.classList.toggle('mostra-carta', abre); raiz.querySelector('[data-ver-carta]').setAttribute('aria-expanded', abre); raiz.querySelector('[data-ver-carta]').textContent = abre ? 'Fechar carta' : 'Ver carta'; };
    raiz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input')) e.preventDefault();
      if (e.key === 'Escape') verNoCelular(false);
    });
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) { if (e.target.closest('[data-lado]') && raiz.classList.contains('mostra-carta')) verNoCelular(false); return; }
      const d = b.dataset;
      if (d.op !== undefined) {
        const alvo = b.closest('[data-c]');
        alvo.querySelectorAll('[data-op]').forEach((o) => o.setAttribute('aria-pressed', o === b));
        poe(alvo.dataset.c, d.op);
      } else if (d.poe) {
        v.blocos = Object.keys(def.blocos).filter((id) => id === d.poe || v.blocos.includes(id));
        if (def.blocos[d.poe].linhas && !v[d.poe].length) v[d.poe] = blocoVazio(def, d.poe, tipoDe(v));
        refaz(`[data-bloco="${d.poe}"] :is(input:not([hidden]), select, textarea, .opcao)`);
        corpo.querySelector(`[data-bloco="${d.poe}"]`).scrollIntoView({ block: 'nearest' });
      } else if (d.tira) { v.blocos = v.blocos.filter((id) => id !== d.tira); refaz(`[data-poe="${d.tira}"]`); }
      else if (d.maisLinha) { v[d.maisLinha].push(linhaVazia(def.blocos[d.maisLinha])); refaz(`[data-c^="${d.maisLinha}.${v[d.maisLinha].length - 1}."]`); }
      else if (d.tiraLinha) { const [id, i] = d.tiraLinha.split('.'); v[id].splice(+i, 1); refaz(`[data-mais-linha="${id}"]`); }
      else if (d.semImagem) { arquivo = null; const [o, id] = onde(d.semImagem); o[id] = ''; refaz(); }
      else if ('verCarta' in d) verNoCelular(!raiz.classList.contains('mostra-carta'));
    });
    raiz.addEventListener('submit', async (e) => {
      e.preventDefault();
      tentou = true;
      const f = erros();
      if (f.length) {
        verNoCelular(false);
        const alvo = corpo.querySelector(`[data-c="${f[0].chave}"]`);
        alvo?.scrollIntoView({ block: 'center' });
        alvo?.focus({ preventScroll: true });
        return;
      }
      const botoes = raiz.querySelectorAll('[type="submit"]'), texto = botoes[0].textContent;
      botoes.forEach((b) => { b.disabled = true; b.textContent = 'Salvando…'; });
      try { await salvar(copia(v), arquivo); }
      catch (err) {
        console.error(err);
        raiz.querySelectorAll('[data-erro]').forEach((el) => { el.hidden = false; el.textContent = `Não foi possível salvar: ${err.message || err}`; });
        botoes.forEach((b) => { b.disabled = false; b.textContent = texto; });
      }
    });
  }

  /* ── Lista ───────────────────────────────────── */
  const guardado = {}; // busca e filtros de cada lista, enquanto a página estiver aberta
  /* pecas: [{ href, carta, busca, filtros: { chave: valor } }]; filtros: [{ id, nome, ops }] */
  function lista({ id, titulo, criar, criarNome, pecas, filtros, vazio }) {
    const usados = filtros.map((f) => ({ ...f, ops: pares(f.ops).filter(([k]) => pecas.some((p) => p.filtros[f.id] === k)) })).filter((f) => f.ops.length > 1);
    return `<section class="acervo" data-acervo="${esc(id)}">
      <header class="acervo__topo"><h1>${esc(titulo)}</h1>${criar ? `<a class="bt bt--lacre" href="${esc(criar)}">${icone(MAIS)}${esc(criarNome)}</a>` : ''}</header>
      ${pecas.length ? `
      <div class="acervo__filtros">
        <label class="campo"><input type="search" data-acha placeholder="Buscar em ${esc(titulo)}" aria-label="Buscar em ${esc(titulo)}"></label>
        ${usados.map((f) => `<div class="opcoes" role="group" aria-label="${esc(f.nome)}">${f.ops.map(([k, n]) => `<button type="button" class="opcao" data-f="${esc(f.id)}" data-op="${esc(k)}" aria-pressed="false">${esc(n)}</button>`).join('')}</div>`).join('')}
      </div>
      <div class="acervo__grade">${pecas.map((p) => `<a class="acervo__peca" href="${esc(p.href)}" data-busca="${esc(norm(p.busca))}" data-filtros="${esc(JSON.stringify(p.filtros))}">${carta(p.carta, { frase: false })}</a>`).join('')}</div>
      <p class="acervo__nada" role="status" data-nada hidden>Nada com esses filtros. <button type="button" class="bt bt--p" data-limpa>Limpar</button></p>`
      : `<p class="acervo__nada">${esc(vazio)}</p>`}
    </section>`;
  }
  function ligarLista(raiz) {
    if (raiz.dataset.bound) return;
    raiz.dataset.bound = '1';
    const est = guardado[raiz.dataset.acervo] ||= { busca: '', f: {} };
    const acha = raiz.querySelector('[data-acha]');
    if (!acha) return;
    const pecas = [...raiz.querySelectorAll('.acervo__peca')].map((el) => ({ el, busca: el.dataset.busca, f: JSON.parse(el.dataset.filtros) }));
    const aplica = () => {
      const q = norm(est.busca).trim();
      let n = 0;
      pecas.forEach((p) => { const ok = (!q || p.busca.includes(q)) && Object.entries(est.f).every(([k, x]) => !x || p.f[k] === x); p.el.hidden = !ok; n += ok; });
      raiz.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', est.f[b.dataset.f] === b.dataset.op));
      raiz.querySelector('[data-nada]').hidden = n > 0;
    };
    acha.value = est.busca;
    acha.addEventListener('input', () => { est.busca = acha.value; aplica(); });
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('[data-f], [data-limpa]');
      if (!b) return;
      if ('limpa' in b.dataset) { est.busca = acha.value = ''; est.f = {}; } else est.f[b.dataset.f] = est.f[b.dataset.f] === b.dataset.op ? '' : b.dataset.op;
      aplica();
    });
    aplica();
  }

  /* ── Página ──────────────────────────────────── */
  /* partes: [{ titulo, texto }] ou [{ titulo, itens: [{ nome, meta, texto }] }] */
  function pagina({ c, marcas, partes, voltar, voltarNome, antes, depois, acoes = '', nota = '' }) {
    const lado = (p, dir) => (p ? `<a class="bt bt--p" href="${esc(p.href)}" data-vizinho="${dir}" aria-label="${dir === 'antes' ? 'Anterior' : 'Próxima'}: ${esc(p.nome)}" title="${esc(p.nome)}">${icone(dir === 'antes' ? VOLTA : VAI)}</a>` : '');
    const texto = (t) => String(t).split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
    return `<article class="folha">
      <nav class="folha__topo"><a class="bt bt--p" href="${esc(voltar)}">${icone(VOLTA, 16)}${esc(voltarNome)}</a><span>${lado(antes, 'antes')}${lado(depois, 'depois')}</span></nav>
      <div class="folha__carta">${carta(c, { titulo: 'h1', frase: false })}</div>
      <div class="folha__texto">
        ${marcas.length ? `<p class="folha__marcas">${marcas.map(esc).join(' · ')}</p>` : ''}
        ${c.frase ? `<p class="folha__frase">${esc(c.frase)}</p>` : ''}
        ${nota ? `<p class="folha__nota">${esc(nota)}</p>` : ''}
        ${partes.filter((p) => p.texto || p.itens?.length).map((p) => `<section><h2>${esc(p.titulo)}</h2>${p.texto ? texto(p.texto) : `<dl>${p.itens.map((i) => `<div><dt>${esc(i.nome)}${i.meta ? ` <small>${esc(i.meta)}</small>` : ''}</dt><dd>${texto(i.texto)}</dd></div>`).join('')}</dl>`}</section>`).join('')}
        ${acoes ? `<div class="folha__acoes">${acoes}</div>` : ''}
      </div>
    </article>`;
  }
  document.addEventListener('keydown', (e) => {
    if (!/^Arrow(Left|Right)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    document.querySelector(`.folha [data-vizinho="${e.key === 'ArrowLeft' ? 'antes' : 'depois'}"]`)?.click();
  });

  window.ArcanoSistemas = window.ArcanoSistemas || {};
  window.ArcanoBlocos = { novo, faltas, carta, form, ligar, lista, ligarLista, pagina, temLinha };
})();

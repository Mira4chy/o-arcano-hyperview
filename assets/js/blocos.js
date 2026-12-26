/* O Arcano — blocos: criar, carta, lista e página, iguais para qualquer sistema e qualquer parte do livro.
   Aqui não há regra de jogo nenhuma. Tudo vem da definição (assets/js/sistemas/).

   Definição de uma parte:
     nome, artigo, plural   'item', 'o', 'itens'  (sem artigo vale 'a'; sem plural, soma um s)
     blocos            { id: { nome, campos: [...], linhas?, fixo?, dica?, quando?, desenho? } } na ordem da tela; 'base' é o primeiro
                       desenho(v) = um desenho pronto embaixo dos campos, que acompanha o que se escreve
     moldes            { tipo: [ids] }  com que blocos cada tipo começa (o tipo é base.tipo; sem tipos, use '')
     partida           { tipo: { bloco: {...} } }  valores iniciais que fogem do padrão
     mudou(v, bloco, campo)  opcional: um campo que preenche outros. Devolve true se mexeu neles
     carta(v)          { nome, img, cor, numeros: [[valor, rótulo]], frase, desenho? }
   Um bloco em linhas pode ter outra definição dentro (dentro: habilidade): cada linha é um painel completo,
   com resumo(v) = [nome, detalhe] na linha fechada.

   Campo: { id, nome, tipo, ops, vazio, inicial, pede, dica, exemplo, min, max, largo, alto, quando(v, linha) }
     tipo: texto (sugere: [..]) | area | numero | dados (3d6) | lista | opcoes (botões) | varios (botões, mais de um)
           | cor | rico (texto com formatação) | imagem
     ops também pode ser uma função, para listas que vêm do livro (ganchos.fonte). */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const pares = (ops) => (typeof ops === 'function' ? pares(ops()) : Array.isArray(ops) ? ops.map((o) => (Array.isArray(o) ? o : [o, o])) : Object.entries(ops || {}));
  const icone = (d, t = 18) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  /* O app preenche: editor de texto, listas do livro e limpeza de HTML. */
  const ganchos = { rico: () => '', ligarRico: () => {}, fonte: () => [], limpa: () => '', magia: () => null };
  const X = 'M18 6 6 18M6 6l12 12', MAIS = 'M12 5v14M5 12h14', VOLTA = 'M15 18l-6-6 6-6', VAI = 'M9 18l6-6-6-6';

  /* ── Valores ─────────────────────────────────── */
  const tipoDe = (v) => v.base.tipo || '';
  const vazioDe = (c) => copia(c.inicial ?? (c.tipo === 'varios' ? [] : ''));
  const linhaVazia = (b) => (b.dentro ? novo(b.dentro, b.inicio) : Object.fromEntries(b.campos.map((c) => [c.id, vazioDe(c)])));
  const blocoVazio = (def, id, tipo) => {
    const b = def.blocos[id];
    const pronto = def.partida?.[tipo]?.[id];
    if (Array.isArray(pronto)) return copia(pronto);
    if (b.dentro) return [];
    const dado = { ...linhaVazia(b), ...(pronto || {}) };
    return b.linhas ? [dado] : dado;
  };
  const cabe = (b, v, linha) => !b.quando || b.quando(v, linha);
  const temLinha = (b, l) => !!b.dentro || b.campos.some((c) => c.inicial === undefined && String(l[c.id] ?? '').trim() !== '');

  function novo(def, tipo = Object.keys(def.moldes)[0]) {
    const v = { blocos: [...def.moldes[tipo]] };
    Object.keys(def.blocos).forEach((id) => { v[id] = blocoVazio(def, id, tipo); });
    if ('tipo' in v.base) v.base.tipo = tipo;
    return v;
  }
  /* Trocar o tipo troca o molde, sem perder o que já foi escrito. */
  function trocarTipo(def, v, antes) {
    const agora = tipoDe(v), sai = def.moldes[antes] || [], entra = def.moldes[agora] || [];
    if (!def.moldes[agora]) return;
    const mexido = (id) => !igual(v[id], blocoVazio(def, id, antes));
    v.blocos = Object.keys(def.blocos).filter((id) => id !== 'base' && cabe(def.blocos[id], v)
      && (entra.includes(id) || (v.blocos.includes(id) && (!sai.includes(id) || mexido(id)))));
    Object.keys(def.blocos).forEach((id) => { if (id !== 'base' && !mexido(id)) v[id] = blocoVazio(def, id, agora); });
  }

  const DADOS = /^\s*\d{1,2}\s*d\s*\d{1,3}\s*$/i;
  function faltas(def, v, pre = '') {
    const out = [];
    ['base', ...v.blocos].forEach((id) => {
      const b = def.blocos[id];
      if (!cabe(b, v)) return;
      if (b.dentro) { v[id].forEach((l, i) => out.push(...faltas(b.dentro, l, `${pre}${id}.${i}.`).map((f) => ({ ...f, nome: `${f.nome} em ${b.dentro.resumo(l)[0]}` })))); return; }
      (b.linhas ? v[id] : [v[id]]).forEach((l, i) => b.campos.forEach((c) => {
        if (!cabe(c, v, l)) return;
        const txt = String(l[c.id] ?? '').trim();
        const chave = pre + (b.linhas ? `${id}.${i}.${c.id}` : `${id}.${c.id}`);
        if (c.pede && !txt && (!b.linhas || temLinha(b, l))) out.push({ chave, nome: c.nome });
        if (c.tipo === 'dados' && txt && !DADOS.test(txt)) out.push({ chave, nome: `${c.nome} no formato 3d6` });
      }));
    });
    return out;
  }
  /* 'habilidades.0.dano.1.dados' → a habilidade 0, bloco dano, linha 1, campo dados. */
  function achar(def, v, chave) {
    let p = chave.split('.'), pre = '';
    while (def.blocos[p[0]].dentro && p.length > 2) { pre += `${p[0]}.${p[1]}.`; v = v[p[0]][+p[1]]; def = def.blocos[p[0]].dentro; p = p.slice(2); }
    const id = p[0], b = def.blocos[id];
    return { def, v, pre, id, b, i: b.linhas ? +p[1] : -1, campo: b.linhas ? p[2] : p[1], dono: b.linhas ? v[id][+p[1]] : v[id] };
  }

  /* ── Carta ───────────────────────────────────── */
  function carta(c, { titulo = 'strong', frase = true, desenho = true } = {}) {
    return `<div class="carta carta--regra"><div class="carta__folha">
      <div class="carta__arte" ${c.cor ? `style="color:${esc(c.cor)}"` : ''}>${window.ArcanoSigilo ? ArcanoSigilo.html(c.nome || '?') : ''}${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</div>
      <${titulo} class="carta__nome">${esc(c.nome || 'Sem nome')}</${titulo}>
      ${c.numeros.length || (frase && c.frase) || (desenho && c.desenho) ? `<div class="carta__regra">
        ${c.numeros.length ? `<div class="carta__nums">${c.numeros.map(([n, r]) => `<span><b>${esc(n)}</b><small>${esc(r)}</small></span>`).join('')}</div>` : ''}
        ${desenho && c.desenho ? c.desenho : ''}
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
      const ops = pares(c.ops);
      if (val && !ops.some(([k]) => k === val)) ops.push([val, val]);
      return `<div class="campo campo--largo" role="group" aria-label="${esc(c.nome)}"><span>${rotulo}</span><div class="opcoes" ${at} tabindex="-1">
        ${ops.map(([k, n]) => `<button type="button" class="opcao" data-op="${esc(k)}" aria-pressed="${k === val}">${esc(n)}</button>`).join('')}</div></div>`;
    }
    if (c.tipo === 'varios') {
      const ops = pares(c.ops);
      val.forEach((x) => { if (!ops.some(([k]) => k === x)) ops.push([x, x]); });
      return ops.length ? `<div class="campo campo--largo" role="group" aria-label="${esc(c.nome)}"><span>${rotulo}</span><div class="opcoes" ${at} data-varios tabindex="-1">
        ${ops.map(([k, n]) => `<button type="button" class="opcao" data-op="${esc(k)}" aria-pressed="${val.includes(k)}">${esc(n)}</button>`).join('')}</div></div>` : '';
    }
    if (c.tipo === 'rico') return `<div class="rico" ${at} data-rico>${ganchos.rico(val)}</div>`;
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
    else if (c.tipo === 'cor') campo = `<input type="color" ${at} value="${esc(val || '#8b5cf6')}">`;
    else campo = `${c.sugere ? `<datalist id="${id}-s">${c.sugere.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>` : ''}<input type="text" ${at} ${c.sugere ? `list="${id}-s"` : ''} value="${esc(val)}" maxlength="${c.max || 200}" placeholder="${esc(c.exemplo)}" autocomplete="off">`;
    return `<label class="campo ${c.largo || c.tipo === 'area' ? 'campo--largo' : ''}"><span>${rotulo}</span>${campo}</label>`;
  }

  const abertos = new WeakSet(); // linhas com painel dentro que estão abertas
  const resumoHTML = (def, l) => { const [nome, meta] = def.resumo(l); return `<strong>${esc(nome)}</strong>${meta ? ` <small>${esc(meta)}</small>` : ''}`; };
  function blocoHTML(def, v, id, pre) {
    const b = def.blocos[id], chave = pre + id;
    const campos = (l, k) => b.campos.map((c) => campoHTML(c, v, l, `${k}.${c.id}`)).join('');
    const dica = typeof b.dica === 'function' ? b.dica(v) : b.dica;
    const xis = (i) => `<button type="button" class="bloco__x" data-tira-linha="${chave}.${i}" aria-label="Tirar ${esc(b.linhas)} ${i + 1}">${icone(X)}</button>`;
    const linhas = () => v[id].map((l, i) => (b.dentro
      ? `<div class="bloco__linha"><details class="dentro" data-linha="${chave}.${i}" ${abertos.has(l) ? 'open' : ''}><summary>${resumoHTML(b.dentro, l)}</summary><div>${blocosHTML(b.dentro, l, `${chave}.${i}.`)}</div></details>${xis(i)}</div>`
      : `<div class="bloco__linha"><div class="bloco__campos">${campos(l, `${chave}.${i}`)}</div>${v[id].length > 1 ? xis(i) : ''}</div>`)).join('');
    const T = pre ? 'h3' : 'h2';
    return `<section class="bloco" data-bloco="${chave}">
      <header><${T}>${esc(b.nome)}</${T}>${b.fixo || id === 'base' ? '' : `<button type="button" class="bloco__x" data-tira="${chave}" aria-label="Tirar ${esc(b.nome)}">${icone(X)}</button>`}</header>
      ${dica ? `<p class="bloco__dica">${esc(dica)}</p>` : ''}
      ${b.linhas ? `${linhas()}<button type="button" class="bt bt--p bt--vazio bloco__mais" data-mais-linha="${chave}">${icone(MAIS, 16)}${esc(b.linhas)}</button>`
        : `<div class="bloco__campos">${campos(v[id], chave)}</div>`}
      ${b.desenho ? `<div data-desenho="${chave}">${b.desenho(v)}</div>` : ''}
    </section>`;
  }

  function blocosHTML(def, v, pre = '') {
    const sobra = Object.keys(def.blocos).filter((id) => id !== 'base' && !v.blocos.includes(id) && cabe(def.blocos[id], v));
    return ['base', ...v.blocos].filter((id) => cabe(def.blocos[id], v)).map((id) => blocoHTML(def, v, id, pre)).join('') + (sobra.length ? `
      <section class="bloco bloco--soma"><header><${pre ? 'h3' : 'h2'}>Adicionar</${pre ? 'h3' : 'h2'}></header><div class="opcoes">
        ${sobra.map((id) => `<button type="button" class="opcao" data-poe="${pre}${id}">${icone(MAIS, 16)}${esc(def.blocos[id].nome)}</button>`).join('')}</div></section>` : '');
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
    const onde = (chave) => { const a = achar(def, v, chave); return [a.dono, a.campo, a]; };
    const erros = () => {
      const f = tentou ? faltas(def, v) : [];
      raiz.querySelectorAll('[data-c]').forEach((el) => { if (f.some((x) => x.chave === el.dataset.c)) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
      raiz.querySelectorAll('[data-erro]').forEach((el) => { el.hidden = !f.length; el.textContent = f.length ? `Falta: ${[...new Set(f.map((x) => x.nome))].join(', ')}.` : ''; });
      return f;
    };
    const verCarta = () => { raiz.querySelector('[data-carta]').innerHTML = carta(def.carta(v)); };
    const mudou = () => {
      corpo.querySelectorAll('[data-linha] > summary').forEach((s) => { const a = achar(def, v, s.parentNode.dataset.linha); s.innerHTML = resumoHTML(a.b.dentro, a.dono); });
      corpo.querySelectorAll('[data-desenho]').forEach((el) => { const a = achar(def, v, el.dataset.desenho); el.innerHTML = a.b.desenho(a.v); });
      verCarta(); erros();
    };
    const refaz = (foco) => {
      const rico = corpo.querySelector('[data-rico]'); // o editor continua o mesmo, com o cursor e o desfazer dele
      corpo.innerHTML = blocosHTML(def, v);
      if (rico) corpo.querySelector('[data-rico]')?.replaceWith(rico);
      mudou();
      if (foco) corpo.querySelector(foco)?.focus();
    };
    /* Só redesenha os blocos quando um campo aparece ou some por causa de outro. */
    const desenho = (d = def, x = v) => ['base', ...x.blocos].map((id) => {
      const b = d.blocos[id];
      if (!cabe(b, x)) return '-';
      if (b.dentro) return x[id].map((l) => desenho(b.dentro, l)).join('/');
      return (b.linhas ? x[id] : [x[id]]).map((l) => b.campos.map((c) => (cabe(c, x, l) ? 1 : 0)).join('')).join('/') + (typeof b.dica === 'function' ? b.dica(x) : '');
    }).join('|');
    const poe = (chave, novoValor) => {
      const [obj, id, a] = onde(chave), antes = desenho(), tipo = tipoDe(a.v), ehTipo = a.id === 'base' && id === 'tipo';
      obj[id] = novoValor;
      if (ehTipo && tipo !== novoValor) trocarTipo(a.def, a.v, tipo);
      const mexeu = a.def.mudou?.(a.v, a.id, id);
      if (desenho() !== antes || ehTipo || mexeu) refaz(`[data-c="${chave}"]${corpo.querySelector(`[data-c="${chave}"]`)?.matches('.opcoes') ? ` [data-op="${CSS.escape(novoValor)}"]` : ''}`);
      else mudou();
    };
    const imagem = async (chave, f) => {
      if (!f || !(await imagemOk(f))) return;
      arquivo = f;
      poe(chave, URL.createObjectURL(f));
      refaz();
    };

    raiz.addEventListener('input', (e) => { const c = e.target.closest('[data-c]'); if (!c || e.target.type === 'file') return; if ('rico' in c.dataset) lerRico(); else poe(c.dataset.c, e.target.value); });
    const lerRico = () => { const c = corpo.querySelector('[data-rico]'), t = c?.querySelector('[contenteditable]'); if (t) { const [o, id] = onde(c.dataset.c); o[id] = t.innerHTML === ricoAntes[0] ? ricoAntes[1] : t.innerHTML; } };
    const ricoAntes = (() => { const c = corpo.querySelector('[data-rico]'), t = c?.querySelector('[contenteditable]'); if (!t) return []; const [o, id] = onde(c.dataset.c); return [t.innerHTML, o[id]]; })(); // sem mexer, o texto volta idêntico
    corpo.addEventListener('toggle', (e) => { const d = e.target; if (!d.dataset?.linha) return; const l = achar(def, v, d.dataset.linha).dono; if (d.open) abertos.add(l); else abertos.delete(l); }, true);
    /* O editor de texto tem o próprio botão de imagem, sem data-c: aquela fica no meio do texto e não vira capa. */
    raiz.addEventListener('change', (e) => { if (e.target.type === 'file' && e.target.dataset.c) imagem(e.target.dataset.c, e.target.files[0]); });
    raiz.addEventListener('dragover', (e) => { if (e.target.closest('[data-solta]')) e.preventDefault(); });
    raiz.addEventListener('drop', (e) => {
      const solta = e.target.closest('[data-solta]');
      if (!solta) return;
      e.preventDefault();
      imagem(solta.querySelector('[data-c]').dataset.c, e.dataTransfer.files[0]);
    });
    const abrir = (l) => { abertos.add(l); return l; };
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
        if ('varios' in alvo.dataset) {
          const [o, id] = onde(alvo.dataset.c), liga = !o[id].includes(d.op);
          b.setAttribute('aria-pressed', liga);
          poe(alvo.dataset.c, liga ? [...o[id], d.op] : o[id].filter((x) => x !== d.op));
          return;
        }
        alvo.querySelectorAll('[data-op]').forEach((o) => o.setAttribute('aria-pressed', o === b));
        poe(alvo.dataset.c, d.op);
      } else if (d.poe) {
        const a = achar(def, v, d.poe);
        a.v.blocos = Object.keys(a.def.blocos).filter((id) => id === a.id || a.v.blocos.includes(id));
        if (a.b.linhas && !a.v[a.id].length) a.v[a.id] = a.b.dentro ? [abrir(linhaVazia(a.b))] : blocoVazio(a.def, a.id, tipoDe(a.v));
        refaz(`[data-bloco="${d.poe}"] :is(input:not([hidden]), select, textarea, .opcao)`);
        corpo.querySelector(`[data-bloco="${d.poe}"]`).scrollIntoView({ block: 'nearest' });
      } else if (d.tira) { const a = achar(def, v, d.tira); a.v.blocos = a.v.blocos.filter((id) => id !== a.id); refaz(`[data-poe="${d.tira}"]`); }
      else if (d.maisLinha) { const a = achar(def, v, d.maisLinha), l = linhaVazia(a.b); a.v[a.id].push(a.b.dentro ? abrir(l) : l); refaz(`[data-c^="${d.maisLinha}.${a.v[a.id].length - 1}."]`); }
      else if (d.tiraLinha) { const a = achar(def, v, d.tiraLinha); a.v[a.id].splice(a.i, 1); refaz(`[data-mais-linha="${a.pre}${a.id}"]`); }
      else if (d.semImagem) { arquivo = null; const [o, id] = onde(d.semImagem); o[id] = ''; refaz(); }
      else if ('verCarta' in d) verNoCelular(!raiz.classList.contains('mostra-carta'));
    });
    if (corpo.querySelector('[data-rico]')) ganchos.ligarRico();
    raiz.addEventListener('submit', async (e) => {
      e.preventDefault();
      tentou = true;
      lerRico();
      const f = erros();
      if (f.length) {
        verNoCelular(false);
        corpo.querySelectorAll('details').forEach((x) => { if (f[0].chave.startsWith(`${x.dataset.linha}.`)) x.open = true; });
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
  function lista({ id, titulo, criar, criarNome, pecas, filtros, vazio, acoes = '', frase = false }) {
    const valores = (p, f) => [].concat(p.filtros[f.id] ?? []).filter(Boolean);
    /* Filtro sem ops: os valores que mais se repetem na lista. */
    const comuns = (f) => {
      const m = new Map();
      pecas.forEach((p) => valores(p, f).forEach((x) => { const o = m.get(norm(x)) || [x, 0]; o[1] += 1; m.set(norm(x), o); }));
      return [...m.values()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([x]) => [x, x]);
    };
    const usados = filtros.map((f) => ({ ...f, ops: f.ops ? pares(f.ops).filter(([k]) => pecas.some((p) => valores(p, f).includes(k))) : comuns(f) })).filter((f) => f.ops.length > 1);
    return `<section class="acervo" data-acervo="${esc(id)}">
      <header class="acervo__topo"><h1>${esc(titulo)}</h1>${criar || acoes ? `<div class="acervo__acoes">${acoes}${criar ? `<a class="bt bt--lacre" href="${esc(criar)}">${icone(MAIS)}${esc(criarNome)}</a>` : ''}</div>` : ''}</header>
      ${pecas.length ? `
      <div class="acervo__filtros">
        <label class="campo"><input type="search" data-acha placeholder="Buscar em ${esc(titulo)}" aria-label="Buscar em ${esc(titulo)}"></label>
        ${usados.map((f) => `<div class="opcoes" role="group" aria-label="${esc(f.nome)}">${f.ops.map(([k, n]) => `<button type="button" class="opcao" data-f="${esc(f.id)}" data-op="${esc(k)}" aria-pressed="false">${esc(n)}</button>`).join('')}</div>`).join('')}
      </div>
      <div class="acervo__grade ${frase ? 'acervo__grade--texto' : ''}">${pecas.map((p) => `<a class="acervo__peca" href="${esc(p.href)}" data-busca="${esc(norm(p.busca))}" data-filtros="${esc(JSON.stringify(p.filtros))}">${carta(p.carta, { frase })}</a>`).join('')}</div>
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
      pecas.forEach((p) => { const ok = (!q || p.busca.includes(q)) && Object.entries(est.f).every(([k, x]) => !x || [].concat(p.f[k] ?? []).some((y) => norm(y) === norm(x))); p.el.hidden = !ok; n += ok; });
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
  /* partes, na ordem: { titulo, e um de: texto | itens: [{ nome, meta, texto, regra, href, acao }] | numeros: [[valor, rótulo]] | html (já limpo) | desenho }
     leitura: texto corrido no lugar da carta, para regras, histórias e lugares. */
  function pagina({ c, marcas, partes, voltar, voltarNome, antes, depois, acoes = '', nota = '', artigo = 'a', leitura = false }) {
    const lado = (p, dir) => (p ? `<a class="bt bt--p" href="${esc(p.href)}" data-vizinho="${dir}" aria-label="${dir === 'antes' ? 'Anterior' : `Próxim${artigo}`}: ${esc(p.nome)}" title="${esc(p.nome)}">${icone(dir === 'antes' ? VOLTA : VAI)}</a>` : '');
    const texto = (t) => String(t).split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
    const nome = (i) => (i.href ? `<a href="${esc(i.href)}">${esc(i.nome)}</a>` : esc(i.nome));
    const parte = (p) => (p.desenho || (p.texto ? texto(p.texto) : p.html ? `<div class="rt-content">${p.html}</div>`
      : p.numeros ? `<div class="folha__nums">${p.numeros.map(([n, r]) => `<span><b>${esc(n)}</b><small>${esc(r)}</small></span>`).join('')}</div>`
      : `<dl>${p.itens.map((i) => `<div><dt>${nome(i)}${i.meta ? ` <small>${esc(i.meta)}</small>` : ''}</dt><dd>${texto(i.texto || '')}${i.regra ? `<p class="folha__regra">${esc(i.regra)}</p>` : ''}${i.acao || ''}</dd></div>`).join('')}</dl>`));
    return `<article class="folha ${leitura ? 'folha--leitura' : ''}">
      <nav class="folha__topo"><a class="bt bt--p" href="${esc(voltar)}">${icone(VOLTA, 16)}${esc(voltarNome)}</a><span>${lado(antes, 'antes')}${lado(depois, 'depois')}</span></nav>
      ${leitura ? '' : `<div class="folha__carta">${carta(c, { titulo: 'h1', frase: false, desenho: false })}</div>`}
      <div class="folha__texto">
        ${leitura ? `${c.img ? `<img class="folha__capa" src="${esc(c.img)}" alt="" decoding="async" onerror="this.remove()">` : ''}<h1>${esc(c.nome)}</h1>` : ''}
        ${marcas.length ? `<p class="folha__marcas">${marcas.map(esc).join(' · ')}</p>` : ''}
        ${c.frase ? `<p class="folha__frase">${esc(c.frase)}</p>` : ''}
        ${nota ? `<p class="folha__nota">${esc(nota)}</p>` : ''}
        ${partes.filter((p) => p.texto || p.html || p.desenho || p.numeros?.length || p.itens?.length).map((p) => `<section>${p.titulo ? `<h2>${esc(p.titulo)}</h2>` : ''}${parte(p)}</section>`).join('')}
        ${acoes ? `<div class="folha__acoes">${acoes}</div>` : ''}
      </div>
    </article>`;
  }
  document.addEventListener('keydown', (e) => {
    if (!/^Arrow(Left|Right)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable], [role="application"]')) return;
    document.querySelector(`.folha [data-vizinho="${e.key === 'ArrowLeft' ? 'antes' : 'depois'}"]`)?.click();
  });

  /* ── Janela ──────────────────────────────────── */
  function janela(titulo, corpo) {
    const d = document.createElement('dialog');
    d.className = 'janela';
    d.innerHTML = `<header><h2>${esc(titulo)}</h2><button type="button" class="bt bt--p bt--vazio" data-fecha>Fechar</button></header>${corpo}`;
    d.addEventListener('click', (e) => { if (e.target.closest('[data-fecha]')) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  }

  window.ArcanoSistemas = window.ArcanoSistemas || {};
  window.ArcanoBlocos = { novo, faltas, carta, form, ligar, lista, ligarLista, pagina, janela, temLinha, pares, cabe, linhaVazia, trocarTipo, vazioDe, ganchos, esc, norm, copia };
})();

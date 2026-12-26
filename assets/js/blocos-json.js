/* O Arcano — importar e exportar qualquer parte em blocos como JSON, para editar com ajuda de IA.
   Usa a mesma definição das telas (assets/js/blocos.js): o arquivo leva um guia com os campos e as opções. */
(() => {
  const { novo, faltas, pares, cabe, linhaVazia, trocarTipo, temLinha, vazioDe, ganchos, esc, norm, copia } = window.ArcanoBlocos;
  const FORMATO = 'arcano-livro';
  const vazio = (x) => x === '' || x === null || x === undefined || (Array.isArray(x) && !x.length);
  const temTipo = (def) => def.blocos.base.campos.some((c) => c.id === 'tipo');

  /* ── Valor da tela → JSON ── */
  function paraJson(def, v) {
    const linha = (b, l) => Object.fromEntries(b.campos.filter((c) => cabe(c, v, l) && !vazio(l[c.id])).map((c) => [c.id, c.tipo === 'numero' && Number.isFinite(+l[c.id]) ? +l[c.id] : l[c.id]]));
    return Object.fromEntries(['base', ...v.blocos].filter((id) => cabe(def.blocos[id], v)).map((id) => [id, def.blocos[id].dentro ? v[id].map((l) => paraJson(def.blocos[id].dentro, l)) : def.blocos[id].linhas ? v[id].filter((l) => temLinha(def.blocos[id], l)).map((l) => linha(def.blocos[id], l)) : linha(def.blocos[id], v[id])]));
  }
  function guia(def) {
    const campo = (c) => [
      { numero: `Número inteiro de ${c.min ?? 0} a ${c.max ?? 999}`, dados: 'Dados no formato 3d6', imagem: 'Endereço https de uma imagem', area: 'Texto livre', cor: 'Cor no formato #a78bfa',
        rico: 'Texto em HTML simples: p, h2, h3, ul, ol, li, strong, em, blockquote', varios: `Lista entre colchetes com estes: ${pares(c.ops || []).map(([k, n]) => (k === n ? k : `${k} (${n})`)).join(' | ') || 'nenhum cadastrado'}` }[c.tipo]
        || (c.ops ? `Um destes: ${pares(c.ops).map(([k, n]) => (k === n ? k : `${k} (${n})`)).join(' | ')}` : `Texto de até ${c.max || 200} letras`),
      c.guia, c.pede ? 'Obrigatório' : ''].filter(Boolean).join('. ');
    return {
      como_usar: [
        'Devolva o arquivo inteiro neste formato, só com JSON. As entradas ficam em "entradas".',
        'Para mudar uma entrada, mantenha o "id". Para criar, não ponha "id".',
        'Numa entrada que já existe, o bloco ou campo que faltar fica como está. Para tirar um bloco, use null. Para limpar um campo, use "".',
        'Um bloco em lista é trocado inteiro pela lista nova.',
        'Use só os blocos, campos e opções descritos aqui. Ponha só os blocos que a entrada usa.'],
      ...(temTipo(def) ? { blocos_comuns_por_tipo: def.moldes } : { blocos_comuns: Object.values(def.moldes)[0] }),
      blocos: blocosDoGuia(def)
    };
    function blocosDoGuia(d) { return Object.fromEntries(Object.entries(d.blocos).map(([id, b]) => {
        if (b.dentro) return [id, { nome: b.nome, cada_linha: { ...(temTipo(b.dentro) ? { blocos_comuns_por_tipo: b.dentro.moldes } : {}), blocos: blocosDoGuia(b.dentro) } }];
        const campos = Object.fromEntries(b.campos.map((c) => [c.id, `${c.nome}. ${campo(c)}`]));
        return [id, { nome: b.nome, campos: b.linhas ? [campos] : campos }];
      })); }
  }
  const arquivo = (def, parte, itens) => JSON.stringify({ formato: FORMATO, versao: 1, sistema: 'arcano', parte, guia: guia(def), entradas: itens.map((x) => ({ id: x.id, ...paraJson(def, x.v) })) }, null, 2);

  /* ── JSON → valor da tela, com tudo conferido ── */
  function deJson(def, obj, antes) {
    const erros = [], avisos = [], comTipo = temTipo(def);
    const ler = (c, x, velho, onde) => {
      if (x === velho || (typeof x !== 'object' && String(x) === String(velho ?? ''))) return velho;
      if (vazio(x)) return vazioDe(c);
      if (c.tipo === 'varios') {
        const ops = pares(c.ops);
        return [].concat(x).map((y) => {
          const achado = (velho || []).includes(y) ? [y] : ops.find(([k, n]) => norm(k) === norm(y) || norm(n) === norm(y));
          if (!achado) erros.push(`${onde}: "${y}" não existe no livro`);
          return achado?.[0];
        }).filter(Boolean);
      }
      if (typeof x === 'object') { erros.push(`${onde}: esperava um valor simples`); return velho; }
      const s = String(x).trim();
      if (c.tipo === 'numero') {
        if (!/^[+-]?\d+$/.test(s) || +s < (c.min ?? 0) || +s > (c.max ?? 999)) erros.push(`${onde}: "${s}" não é um número inteiro de ${c.min ?? 0} a ${c.max ?? 999}`);
        return String(+s);
      }
      if (c.ops) {
        const achado = s === velho ? [s] : pares(c.ops).find(([k, n]) => norm(k) === norm(s) || norm(n) === norm(s));
        if (!achado) erros.push(`${onde}: "${s}" não existe. Use um destes: ${pares(c.ops).map(([k]) => k).join(', ')}`);
        return achado ? achado[0] : velho;
      }
      if (c.tipo === 'imagem' && s !== velho && !/^https:\/\/[^\s"'<>]+$/.test(s)) erros.push(`${onde}: a imagem precisa ser um endereço https`);
      if (c.tipo === 'cor' && !/^#[0-9a-f]{6}$/i.test(s)) erros.push(`${onde}: a cor precisa ser como #a78bfa`);
      if (c.tipo === 'rico') return s === velho ? s : ganchos.limpa(s);
      if (!c.tipo.match(/area|imagem/) && s.length > (c.max || 200)) erros.push(`${onde}: passa de ${c.max || 200} letras`);
      return s;
    };
    const preenche = (b, alvo, dado, onde) => {
      if (!dado || typeof dado !== 'object' || Array.isArray(dado)) { erros.push(`${onde}: esperava campos entre chaves`); return; }
      Object.entries(dado).forEach(([k, x]) => {
        const c = b.campos.find((y) => y.id === k);
        if (c) alvo[k] = ler(c, x, alvo[k], `${onde}.${k}`); else avisos.push(`${onde}.${k} não existe e foi ignorado`);
      });
    };
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { v: null, erros: ['a entrada não é um objeto'], avisos };
    let v;
    if (antes) v = copia(antes);
    else {
      const campo = def.blocos.base.campos.find((c) => c.id === 'tipo');
      const pedeTipo = comTipo && (!campo.quando || campo.quando({ base: { ...obj.base } })); // magia do livro não tem tipo próprio
      const tipo = pedeTipo ? ler(campo, obj.base?.tipo, '', 'base.tipo') : undefined;
      if (pedeTipo && !tipo && !erros.length) erros.push('base.tipo: falta o tipo');
      v = novo(def, tipo && def.moldes[tipo] ? tipo : undefined);
      v.blocos = v.blocos.filter((id) => def.blocos[id].fixo);
      if (erros.length) { v.base.nome = String(obj.base?.nome || ''); return { v, erros, avisos }; }
    }
    if (obj.base) { const de = v.base.tipo; preenche(def.blocos.base, v.base, obj.base, 'base'); if (comTipo && de !== v.base.tipo) trocarTipo(def, v, de); }
    const velhasDe = copia(v);
    Object.entries(obj).forEach(([id, dado]) => {
      if (id === 'id' || id === 'base') return;
      const b = Object.prototype.hasOwnProperty.call(def.blocos, id) && def.blocos[id];
      if (!b) { avisos.push(`"${id}" não existe e foi ignorado`); return; }
      if (dado === null) { if (b.fixo) avisos.push(`"${id}" não pode sair`); else v.blocos = v.blocos.filter((x) => x !== id); return; }
      if (!cabe(b, v)) { avisos.push(`"${id}" não vale para este tipo e foi ignorado`); return; }
      if (b.dentro) {
        const velhas = velhasDe[id];
        v[id] = [].concat(dado).map((l, i) => {
          const nome = norm(l?.base?.nome), mesma = (x) => (nome ? norm(x.base.nome) === nome : l?.base?.magia && x.base.magia === l.base.magia), r = deJson(b.dentro, l, velhas.find(mesma)), pre = `${b.linhas} "${l?.base?.nome || i + 1}", `;
          erros.push(...r.erros.map((x) => pre + x)); avisos.push(...r.avisos.map((x) => pre + x));
          return r.v || linhaVazia(b);
        });
      } else if (b.linhas) v[id] = [].concat(dado).map((l, i) => { 
        const nova = linhaVazia(b), c0 = b.campos[0].id;
        preenche(b, nova, l, `${id}.${i + 1}`);
        /* O que a linha antiga guardava além dos campos (símbolo, cor) segue junto. */
        const velha = velhasDe[id].find((x) => nova[c0] && norm(x[c0]) === norm(nova[c0]));
        return { ...Object.fromEntries(Object.entries(velha || {}).filter(([k]) => !b.campos.some((c) => c.id === k))), ...nova };
      });
      else preenche(b, v[id], dado, id);
      v.blocos = Object.keys(def.blocos).filter((x) => x !== 'base' && (x === id || v.blocos.includes(x)));
    });
    return { v, erros, avisos };
  }

  /* Lê o texto e diz o que cada entrada faria. atuais: [{ id, v, nota }] */
  function conferir(def, parte, texto, atuais) {
    let d;
    try { d = JSON.parse(String(texto).trim().replace(/^```\w*\s*|\s*```$/g, '')); }
    catch (e) { throw new Error(`O texto não é um JSON válido (${e.message}).`); }
    if (d?.parte && norm(d.parte) !== norm(parte)) throw new Error(`Este arquivo é de ${d.parte}. Abra essa parte do livro para importar.`);
    const lista = Array.isArray(d) ? d : d?.entradas;
    if (!Array.isArray(lista) || !lista.length) throw new Error('Não achei nenhuma entrada no arquivo.');
    const vistos = new Set();
    return lista.map((obj, i) => {
      const nome = String(obj?.base?.nome ?? '');
      const atual = atuais.find((x) => obj?.id && x.id === obj.id) || atuais.find((x) => nome && norm(x.v.base.nome) === norm(nome));
      const r = deJson(def, obj, atual?.v), chave = atual ? `id:${atual.id}` : norm(nome);
      if (vistos.has(chave)) r.erros.push('aparece duas vezes no arquivo');
      vistos.add(chave);
      const a = atual && paraJson(def, atual.v), n = r.v && paraJson(def, r.v);
      const muda = a && n ? [...new Set([...Object.keys(a), ...Object.keys(n)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(n[k])).map((k) => def.blocos[k].nome) : [];
      /* Entrada antiga e incompleta que ninguém mexeu continua como está. */
      if (!r.erros.length && (!atual || muda.length)) faltas(def, r.v).forEach((f) => r.erros.push(`${f.chave}: falta ${f.nome}`));
      const estado = r.erros.length ? 'erro' : !atual ? 'nova' : muda.length ? 'muda' : 'igual';
      if (estado === 'muda' && atual.nota) r.avisos.push(atual.nota);
      return { ...r, atual, muda, estado, nome: r.v?.base.nome || nome || `Entrada ${i + 1}` };
    });
  }

  /* ── Janelas ── */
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
  function baixar(nome, texto) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([texto], { type: 'application/json' })), download: nome });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const copiar = async (b, texto) => { try { await navigator.clipboard.writeText(texto); b.textContent = 'Copiado'; } catch (_) { b.textContent = 'Não deu para copiar'; } };
  const hoje = () => new Date().toISOString().slice(0, 10);

  function exportar({ def, parte, itens }) {
    const texto = arquivo(def, parte, itens);
    const d = janela(`Exportar ${parte}`, `<p>${itens.length} no arquivo. Ele já leva as regras de preenchimento: entregue à IA, diga o que quer mudar ou criar, e importe o que ela devolver.</p>
      <div class="janela__acoes"><button type="button" class="bt" data-copia>Copiar texto</button><button type="button" class="bt bt--lacre" data-baixa>Baixar arquivo</button></div>`);
    d.querySelector('[data-baixa]').onclick = () => baixar(`arcano-${norm(parte)}-${hoje()}.json`, texto);
    d.querySelector('[data-copia]').onclick = (e) => copiar(e.target, texto);
  }

  /* gravar(item) salva um; fim() atualiza a tela. */
  function importar({ def, parte, atuais, gravar, fim }) {
    const d = janela(`Importar ${parte}`, `<div data-corpo></div>`), corpo = d.querySelector('[data-corpo]');
    let ocupado = false;
    d.addEventListener('cancel', (e) => { if (ocupado) e.preventDefault(); });
    const pedir = (erro = '') => {
      corpo.innerHTML = `<label class="janela__solta" data-solta><input type="file" accept=".json,application/json,text/plain" hidden data-arquivo><span class="bt bt--lacre">Escolher arquivo JSON</span><span>ou arraste para cá</span></label>
        <label class="campo"><span>Ou cole o texto da IA</span><textarea rows="6" data-texto></textarea></label>
        <p class="oficina__erro" role="alert" ${erro ? '' : 'hidden'}>${esc(erro)}</p>
        <div class="janela__acoes"><button type="button" class="bt" data-le>Conferir</button></div>`;
    };
    const mostrar = (texto) => {
      let itens;
      try { itens = conferir(def, parte, texto, atuais); } catch (e) { pedir(e.message); return; }
      const nomes = { nova: 'Cria', muda: 'Muda', igual: 'Igual', erro: 'Com erro' }, erros = itens.filter((x) => x.estado === 'erro');
      corpo.innerHTML = `<p>Nada foi salvo ainda. Confira e escolha o que entra.</p>
        <ul class="janela__lista">${itens.map((x, i) => `<li><label><input type="checkbox" data-i="${i}" ${['nova', 'muda'].includes(x.estado) ? 'checked' : 'disabled'}><span><strong>${esc(x.nome)}</strong> <b data-estado="${x.estado}">${nomes[x.estado]}</b>
          ${[x.estado === 'muda' ? x.muda.join(', ') : '', ...x.erros, ...x.avisos].filter(Boolean).map((t) => `<small>${esc(t)}</small>`).join('')}</span></label></li>`).join('')}</ul>
        <p class="oficina__erro" role="alert" hidden></p>
        <div class="janela__acoes"><button type="button" class="bt bt--vazio" data-volta>Trocar arquivo</button>${erros.length ? '<button type="button" class="bt" data-erros>Copiar erros para a IA</button>' : ''}<button type="button" class="bt bt--lacre" data-importa></button></div>`;
      const marcados = () => [...corpo.querySelectorAll('[data-i]:checked')].map((c) => itens[c.dataset.i]);
      const botao = corpo.querySelector('[data-importa]');
      const conta = () => { const n = marcados().length; botao.disabled = !n; botao.textContent = n ? `Importar ${n}` : 'Nada para importar'; };
      conta();
      corpo.querySelector('ul').onchange = conta;
      corpo.querySelector('[data-volta]').onclick = () => pedir();
      const copia = corpo.querySelector('[data-erros]');
      if (copia) copia.onclick = () => copiar(copia, `Corrija estes erros e devolva o JSON inteiro:\n${erros.map((x) => `- ${x.nome}: ${x.erros.join('; ')}`).join('\n')}`);
      botao.onclick = async () => {
        const vao = marcados(), falhas = [], mudaram = [];
        ocupado = true;
        d.querySelectorAll('button, input').forEach((b) => { b.disabled = true; });
        for (const [i, x] of vao.entries()) {
          botao.textContent = `Salvando ${i + 1} de ${vao.length}`;
          try { await gravar(x); if (x.atual) mudaram.push(x.atual); } catch (e) { console.error(e); falhas.push(`${x.nome}: ${e.message || e}`); }
        }
        ocupado = false;
        d.querySelectorAll('button, input').forEach((b) => { b.disabled = false; });
        corpo.innerHTML = `<p role="status">${vao.length - falhas.length} de ${vao.length} importadas.</p>${falhas.length ? `<ul>${falhas.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
          ${mudaram.length ? '<p>Se algo não ficou bom, baixe como estava antes e importe esse arquivo para voltar.</p><div class="janela__acoes"><button type="button" class="bt" data-antes>Baixar como estava</button></div>' : ''}`;
        const antes = corpo.querySelector('[data-antes]');
        if (antes) antes.onclick = () => baixar(`arcano-${norm(parte)}-antes-${hoje()}.json`, arquivo(def, parte, mudaram));
        fim();
      };
    };
    const abrir = async (f) => { if (f) mostrar(await f.text()); };
    pedir();
    corpo.addEventListener('change', (e) => { if (e.target.matches('[data-arquivo]')) abrir(e.target.files[0]); });
    corpo.addEventListener('dragover', (e) => e.preventDefault());
    corpo.addEventListener('drop', (e) => { e.preventDefault(); abrir(e.dataTransfer.files[0]); });
    corpo.addEventListener('click', (e) => { if (e.target.closest('[data-le]')) mostrar(corpo.querySelector('[data-texto]').value); });
  }
  window.ArcanoJson = { paraJson, deJson, conferir, arquivo, exportar, importar };
})();

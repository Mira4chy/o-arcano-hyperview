/* O Arcano — as regras do sistema em forma de lista.
   Outro sistema é outro arquivo como este; as telas (assets/js/blocos.js) são as mesmas. */
(() => {
  /* ── Listas do sistema (o combate do app.js lê daqui) ── */
  const combate = {
    atributos: ['Força', 'Destreza', 'Resistência', 'Inteligência', 'Sabedoria', 'Carisma'],
    usos: { ataque: 'Ataque contra a DA', efeito: 'Efeito sem rolagem', nenhum: 'Não usa no grid' },
    acoes: { acao: 'Gasta a ação', livre: 'Livre', movimento: 'Gasta o movimento' },
    alvos: { inimigos: 'Inimigos', aliados: 'Aliados', todos: 'Qualquer criatura', proprio: 'Só o próprio' },
    formas: { alvo: 'Alvo único', quadrado: 'Quadrado', raio: 'Raio', cone: 'Cone', linha: 'Linha', cena: 'Toda a cena' },
    danos: { fisico: 'Físico', magico: 'Mágico', cura: 'Cura' },
    muda: ['Força', 'Destreza', 'Resistência', 'Inteligência', 'Sabedoria', 'Carisma',
      'Movimento', 'DA', 'Iniciativa', 'Resultado Final', 'Ataques extras', 'Ações extras'],
    efeitos: ['Atordoamento', 'Cegueira', 'Condutividade', 'Corte de Cura', 'Dano por Tempo', 'Iluminação',
      'Escurecimento', 'Marcar Alvo', 'Desorientação', 'Pânico', 'Consumo de Mana', 'Propagação',
      'Imobilização', 'Silêncio', 'Veneno', 'Queimadura', 'Combustão Direta', 'Dano de Fogo Arcano'],
    niveis: ['', 'I', 'II', 'III', 'IV', 'V'],
    /* Atributo do ataque mágico, pela Forma de Uso (regra Combate em Grid). */
    atributoDaForma: { 'Técnica': 'Inteligência', 'Tecnologia': 'Inteligência', 'Instinto': 'Sabedoria', 'Tradição': 'Sabedoria', 'Anomalia': 'Carisma' }
  };
  const magias = {
    tipos: { ativa: 'Ativa', passiva: 'Passiva' },
    afinidades: { Elemental: 'var(--corte)', Arcanista: 'var(--arcana)', 'Druídico': 'var(--seiva)', Celestial: 'var(--osso)' },
    classificacoes: ['Ancestral', 'Técnica', 'Codificada', 'Fragmentada'],
    controles: ['Selvagem', 'Instável', 'Moldada', 'Refinada', 'Codificada', 'Degradada'],
    formasDeUso: ['Instinto', 'Tradição', 'Técnica', 'Tecnologia', 'Anomalia'],
    duracoes: ['instantâneo', '1 turno', ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `${n} turnos`), 'concentração'],
    ativacoes: ['Sempre ativa', 'Ao receber dano', 'Ao iniciar combate', 'Quando HP < X%', 'Manual (custo MP)'],
    escopos: ['Dano', 'Cura', 'Buff', 'Debuff', 'Controle', 'Utilidade'],
    custos: ['MP', 'HP'],
    notas: ['Gatilho', 'Dano', 'Cura', 'Buff', 'Debuff', 'Controle', 'Condição', 'Complicação', 'Especial'],
    notasDuram: ['Instantâneo', '1 turno', '2 turnos', '3 turnos', 'Cena', 'Até dissipar', 'Permanente']
  };

  /* ── Frases: a regra escrita a partir dos blocos ── */
  const n = (x) => parseInt(x, 10) || 0;
  const junta = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
  const porTurnos = (t) => (n(t) ? ` por ${n(t)} ${n(t) === 1 ? 'turno' : 'turnos'}` : '');
  const sinal = (x) => (n(x) > 0 ? `+${n(x)}` : String(n(x)));
  const onde = (a) => {
    const t = n(a.tamanho) || 1, l = n(a.largura) || 1;
    const area = { alvo: '', raio: ` em raio de ${t}q`, quadrado: ` numa área de ${t} × ${l}q`, cone: ` num cone de ${t}q`, linha: ` numa linha de ${t}q por ${l}q`, cena: ' em toda a cena' }[a.forma] || '';
    const longe = a.forma === 'cena' ? '' : n(a.alcance) > 1 ? `, a até ${n(a.alcance)}q` : n(a.alcance) === 1 ? ', corpo a corpo' : area ? ', a partir de quem usa' : '';
    return area + longe;
  };
  const dadoTxt = (d) => `${d.dados}${n(d.bonus) ? sinal(d.bonus) : ''}`;
  const danoTxt = (d) => `${dadoTxt(d)} ${combate.danos[d.tipo].toLowerCase()}${d.elemento ? ` de ${d.elemento.replace(/^de\s+/i, '')}` : ''}`;
  /* Só o que está na tela e preenchido. */
  const usa = (v) => {
    const tem = (id) => v.blocos.includes(id);
    return {
      tem,
      dano: tem('dano') ? v.dano.filter((d) => String(d.dados).trim()) : [],
      muda: tem('muda') ? v.muda.filter((m) => n(m.valor)) : [],
      efeitos: tem('efeitos') ? v.efeitos.filter((e) => e.nome) : [],
      escopos: tem('escopos') ? v.escopos.filter((s) => String(s.detalhe).trim()) : [],
      notas: tem('notas') ? v.notas.filter((x) => String(x.title).trim() || String(x.text).trim()) : []
    };
  };
  const atributoDe = (v) => v.acerto.atributo || combate.atributoDaForma[v.base.uso] || '';
  function regra(v) {
    const u = usa(v), out = [], a = u.tem('alcance') ? v.alcance : { alcance: 1, forma: 'alvo' };
    if (u.tem('gatilho')) {
      if (v.gatilho.condicao) out.push(`${v.gatilho.condicao}.`);
      if (n(v.gatilho.manutencao)) out.push(`Manter custa ${n(v.gatilho.manutencao)} ${v.custo.unidade} por turno.`);
    }
    if (v.acerto.uso === 'ataque') {
      const at = atributoDe(v);
      out.push(`Ataque${at ? ` de ${at}` : ''} contra a DA${onde(a)}.`);
      if (v.acerto.alvos === 'todos' && a.forma !== 'alvo') out.push('Pega aliados na área.');
    } else if (v.acerto.uso === 'efeito') {
      if (v.acerto.alvos === 'proprio') out.push(a.forma === 'alvo' ? 'Vale para quem usa.' : `Vale para quem usa${onde(a)}.`);
      else out.push(`Atinge ${combate.alvos[v.acerto.alvos].toLowerCase()}${onde(a)}, sem rolar.`);
    }
    const fere = u.dano.filter((d) => d.tipo !== 'cura'), cura = u.dano.filter((d) => d.tipo === 'cura');
    if (fere.length) out.push(`Causa ${junta(fere.map(danoTxt))}.`);
    if (cura.length) out.push(`Cura ${junta(cura.map(dadoTxt))}.`);
    u.muda.forEach((m) => out.push(`${sinal(m.valor)} em ${m.stat}${porTurnos(m.turnos)}.`));
    if (u.efeitos.length) out.push(`Deixa ${junta(u.efeitos.map((e) => `${e.nome}${e.nivel ? ` ${e.nivel}` : ''}${porTurnos(e.turnos)}`))}.`);
    if (u.tem('tempo')) {
      const d = v.tempo.duracao;
      if (d && d !== 'instantâneo') out.push(d === 'concentração' ? 'Dura enquanto houver concentração.' : `Dura ${d}.`);
      if (d !== 'instantâneo' && n(v.tempo.manutencao)) out.push(`Manter custa ${n(v.tempo.manutencao)} ${v.custo.unidade} por turno.`);
      if (v.tempo.acao === 'livre') out.push('Não gasta a ação.');
      if (v.tempo.acao === 'movimento') out.push('Gasta o movimento.');
    }
    return out.join(' ');
  }
  function numeros(v) {
    const u = usa(v), out = [];
    if (u.tem('custo') && n(v.custo.valor)) out.push([`${n(v.custo.valor)} ${v.custo.unidade}`, 'custo']);
    if (u.dano[0]) out.push([dadoTxt(u.dano[0]), u.dano[0].tipo === 'cura' ? 'cura' : u.dano[0].elemento || combate.danos[u.dano[0].tipo].toLowerCase()]);
    if (u.tem('alcance') && n(v.alcance.alcance)) out.push([`${n(v.alcance.alcance)}q`, 'alcance']);
    if (u.muda[0]) out.push([sinal(u.muda[0].valor), u.muda[0].stat]);
    if (u.tem('tempo') && /^\d/.test(v.tempo.duracao)) out.push(v.tempo.duracao.split(' '));
    return out.slice(0, 3);
  }

  /* ── Blocos: servem a magias, itens, criaturas e raças do Arcano ── */
  const comArea = (l) => !['alvo', 'cena'].includes(l.forma);
  const blocos = {
    custo: { nome: 'Custo', campos: [
      { id: 'valor', nome: 'Quanto', tipo: 'numero', max: 9999, exemplo: '5' },
      { id: 'unidade', nome: 'Paga com', tipo: 'lista', ops: magias.custos, inicial: 'MP' }] },
    alcance: { nome: 'Alcance e área', dica: 'Em quadrados, 1q = 1 m. Use 0 para quem usa e 1 para corpo a corpo.', campos: [
      { id: 'alcance', nome: 'Alcance', tipo: 'numero', max: 200, inicial: 1 },
      { id: 'forma', nome: 'Área', tipo: 'lista', ops: combate.formas, inicial: 'alvo' },
      { id: 'tamanho', nome: 'Tamanho', tipo: 'numero', min: 1, max: 200, inicial: 1, quando: (v, l) => comArea(l) },
      { id: 'largura', nome: 'Largura', tipo: 'numero', min: 1, max: 200, inicial: 1, quando: (v, l) => ['quadrado', 'linha'].includes(l.forma) }] },
    acerto: { nome: 'Como acerta', fixo: true,
      dica: (v) => ({ ataque: `Dados de ${atributoDe(v) || 'atributo'} + 1d12 contra a DA do alvo.`, efeito: 'Funciona sem rolar.', nenhum: 'O mapa não usa: fica só na narrativa.' }[v.acerto.uso]), campos: [
      { id: 'uso', nome: 'Teste', tipo: 'opcoes', ops: { ataque: 'Ataque contra a DA', efeito: 'Sempre acerta', nenhum: 'Só na narrativa' }, inicial: 'ataque' },
      { id: 'atributo', nome: 'Atributo', tipo: 'lista', ops: combate.atributos, vazio: 'Pela Forma de uso', inicial: '', quando: (v, l) => l.uso === 'ataque' },
      { id: 'alvos', nome: 'Quem atinge', tipo: 'lista', ops: combate.alvos, inicial: 'inimigos', quando: (v, l) => l.uso !== 'nenhum' }] },
    dano: { nome: 'Dano ou cura', linhas: 'Dano ou cura', campos: [
      { id: 'dados', nome: 'Dados', tipo: 'dados', max: 8, exemplo: '3d6' },
      { id: 'bonus', nome: 'Bônus', tipo: 'numero', min: -99, max: 99, exemplo: '0' },
      { id: 'tipo', nome: 'Tipo', tipo: 'lista', ops: combate.danos, inicial: 'magico' },
      { id: 'elemento', nome: 'Elemento', tipo: 'texto', max: 40, exemplo: 'fogo', quando: (v, l) => l.tipo !== 'cura' }] },
    efeitos: { nome: 'Efeito', linhas: 'Efeito', dica: 'Da Lista de Efeitos. O mapa marca sozinho.', campos: [
      { id: 'nome', nome: 'Efeito', tipo: 'lista', ops: combate.efeitos, vazio: 'Escolha' },
      { id: 'nivel', nome: 'Nível', tipo: 'lista', ops: combate.niveis.slice(1), vazio: 'Sem nível', inicial: '' },
      { id: 'turnos', nome: 'Turnos', tipo: 'numero', max: 99, exemplo: 'sem fim' }] },
    muda: { nome: 'Bônus ou penalidade', linhas: 'Bônus ou penalidade', campos: [
      { id: 'stat', nome: 'O que muda', tipo: 'lista', ops: combate.muda, inicial: 'Destreza' },
      { id: 'valor', nome: 'Quanto', tipo: 'numero', min: -99, max: 99, exemplo: '+2' },
      { id: 'turnos', nome: 'Turnos', tipo: 'numero', max: 99, exemplo: 'sem fim' }] },
    tempo: { nome: 'Tempo', campos: [
      { id: 'duracao', nome: 'Duração', tipo: 'lista', ops: magias.duracoes, inicial: 'instantâneo' },
      { id: 'manutencao', nome: 'Manter, por turno', tipo: 'numero', max: 9999, exemplo: '0', quando: (v, l) => l.duracao !== 'instantâneo' },
      { id: 'acao', nome: 'Para usar', tipo: 'lista', ops: combate.acoes, inicial: 'acao' }] },
    texto: { nome: 'Descrição', fixo: true, campos: [
      { id: 'texto', nome: 'O que se vê e o que acontece', tipo: 'area', pede: true }] },
    mesa: { nome: 'Por conta do Mestre', dica: 'O que o mapa não faz sozinho.', campos: [
      { id: 'nota', nome: 'Lembrete', tipo: 'texto', max: 400, largo: true, exemplo: 'Empurra 2q para trás' }] },
    imagem: { nome: 'Imagem', dica: 'Sem imagem, a carta mostra o sigilo do nome.', campos: [{ id: 'url', nome: 'Imagem', tipo: 'imagem' }] }
  };

  /* ── Magias ──────────────────────────────────── */
  const passiva = (v) => v.base.tipo === 'passiva';
  const magia = {
    nome: 'magia', pasta: 'spells',
    blocos: {
      base: { nome: 'O que é', campos: [
        { id: 'nome', nome: 'Nome', tipo: 'texto', max: 120, pede: true, largo: true },
        { id: 'tipo', nome: 'Tipo', tipo: 'opcoes', ops: magias.tipos },
        { id: 'afinidade', nome: 'Afinidade', tipo: 'opcoes', ops: Object.keys(magias.afinidades), pede: true },
        { id: 'classificacao', nome: 'Classificação', tipo: 'lista', ops: magias.classificacoes, vazio: 'Escolha', pede: true },
        { id: 'controle', nome: 'Grau de controle', tipo: 'lista', ops: magias.controles, vazio: 'Escolha', pede: true },
        { id: 'uso', nome: 'Forma de uso', tipo: 'lista', ops: magias.formasDeUso, vazio: 'Escolha', pede: true }] },
      gatilho: { nome: 'Quando funciona', fixo: true, quando: passiva, campos: [
        { id: 'condicao', nome: 'Condição', tipo: 'lista', ops: magias.ativacoes, inicial: 'Sempre ativa' },
        { id: 'manutencao', nome: 'Manutenção por turno', tipo: 'numero', exemplo: '0' }] },
      custo: blocos.custo, alcance: blocos.alcance, acerto: blocos.acerto, dano: blocos.dano, efeitos: blocos.efeitos, muda: blocos.muda,
      tempo: { ...blocos.tempo, quando: (v) => !passiva(v) },
      texto: blocos.texto,
      notas: { nome: 'Efeito adicional', linhas: 'Efeito adicional', dica: 'Variações, gatilhos, evoluções e exceções.', campos: [
        { id: 'title', nome: 'Nome', tipo: 'texto', max: 80 },
        { id: 'type', nome: 'Tipo', tipo: 'lista', ops: magias.notas, vazio: 'Livre', inicial: '' },
        { id: 'duration', nome: 'Duração', tipo: 'lista', ops: magias.notasDuram, vazio: 'Sem duração', inicial: '' },
        { id: 'text', nome: 'O que acontece', tipo: 'area' }] },
      escopos: { nome: 'Regra escrita', linhas: 'Regra escrita', dica: 'Para o que os outros blocos não dizem.', campos: [
        { id: 'tipo', nome: 'Sobre', tipo: 'lista', ops: magias.escopos, inicial: 'Utilidade' },
        { id: 'detalhe', nome: 'Regra', tipo: 'area', alto: 2 }] },
      mesa: blocos.mesa, imagem: blocos.imagem
    },
    moldes: {
      ativa: ['custo', 'alcance', 'acerto', 'dano', 'tempo', 'texto'],
      passiva: ['gatilho', 'acerto', 'muda', 'texto']
    },
    partida: { passiva: { acerto: { uso: 'efeito', alvos: 'proprio' }, alcance: { alcance: 0 } } },
    filtros: [
      { id: 'tipo', nome: 'Tipo', ops: magias.tipos },
      { id: 'afinidade', nome: 'Afinidade', ops: Object.keys(magias.afinidades) },
      { id: 'classificacao', nome: 'Classificação', ops: magias.classificacoes }],
    carta: (v) => ({ nome: v.base.nome.trim(), img: v.blocos.includes('imagem') ? v.imagem.url : '', cor: magias.afinidades[v.base.afinidade] || 'var(--arcana)', numeros: numeros(v), frase: regra(v) }),
    marcas: (v) => [magias.tipos[v.base.tipo], v.base.afinidade, v.base.classificacao, v.base.controle, v.base.uso].filter(Boolean),
    partes: (v) => {
      const u = usa(v);
      return [
        { titulo: 'Descrição', texto: v.texto.texto },
        { titulo: 'Regra escrita', itens: u.escopos.map((s) => ({ nome: s.tipo, texto: s.detalhe })) },
        { titulo: 'Efeitos adicionais', itens: u.notas.map((x) => ({ nome: x.title || 'Efeito', meta: [x.type, x.duration].filter(Boolean).join(', '), texto: x.text })) },
        { titulo: 'Por conta do Mestre', texto: u.tem('mesa') ? v.mesa.nota : '' }
      ];
    },
    /* Do que está salvo para os blocos. lido: { combate, notas, escopos } já normalizados pelo app. */
    ler(e, lido) {
      const f = e.fields || {}, tipo = magias.tipos[e.subtype] ? e.subtype : 'ativa';
      const v = ArcanoBlocos.novo(magia, tipo), c = lido.combate;
      const texto = (...ks) => String(ks.map((k) => f[k]).find((x) => x != null && String(x).trim() !== '') ?? '').trim();
      Object.assign(v.base, { nome: e.title || '', tipo, afinidade: texto('Afinidade'), classificacao: texto('Classificação Arcana', 'Classificação', 'Classificacao'),
        controle: texto('Grau de Controle', 'Controle'), uso: texto('Forma de Uso', 'Uso') });
      v.custo = { valor: texto('Custo'), unidade: magias.custos.includes(f.CustoUnidade) ? f.CustoUnidade : 'MP' };
      v.gatilho = { condicao: texto('Condição de Ativação') || 'Sempre ativa', manutencao: texto('Manutenção') };
      v.tempo = { duracao: texto('Duração') || 'instantâneo', manutencao: texto('Manutenção'), acao: c?.acao || 'acao' };
      v.texto.texto = tipo === 'passiva' ? texto('Efeito Contínuo', 'Descrição') : texto('Descrição', 'Efeito Contínuo');
      if (c) {
        v.alcance = { alcance: c.alcance, forma: c.forma, tamanho: c.tamanho, largura: c.largura };
        v.acerto = { uso: c.uso, atributo: c.atributo, alvos: c.alvos };
        const linhas = { dano: c.dano, muda: c.mods, efeitos: c.efeitos };
        Object.entries(linhas).forEach(([id, l]) => { if (l.length) v[id] = l.map((x) => ({ ...x, ...('turnos' in x ? { turnos: x.turnos || '' } : { bonus: x.bonus || '' }) })); });
        v.mesa.nota = c.nota;
      }
      const escopos = lido.escopos.filter((s) => !s.auto && s.detalhe);
      if (escopos.length) v.escopos = escopos;
      if (lido.notas.length) v.notas = lido.notas;
      v.imagem.url = e.image || '';
      const cheio = { custo: v.custo.valor, alcance: c && c.uso !== 'nenhum' && !(tipo === 'passiva' && !c.alcance && c.forma === 'alvo'),
        dano: c?.dano.length, muda: c?.mods.length, efeitos: c?.efeitos.length, tempo: tipo === 'ativa', notas: lido.notas.length, escopos: escopos.length, mesa: v.mesa.nota, imagem: e.image };
      v.blocos = Object.keys(magia.blocos).filter((id) => id !== 'base' && (cheio[id] || (magia.blocos[id].fixo && (!magia.blocos[id].quando || magia.blocos[id].quando(v)))));
      return v;
    },
    /* Dos blocos para o formato que o banco e o mapa já conhecem. */
    gravar(v, antes) {
      const u = usa(v), a = u.tem('alcance') ? v.alcance : { alcance: passiva(v) ? 0 : 1, forma: 'alvo' };
      const t = n(a.tamanho) || 1, l = n(a.largura) || 1;
      const area = { quadrado: [t, l], linha: [t, l], cone: [t, t], raio: [2 * t + 1, 2 * t + 1], cena: ['', ''] }[a.forma] || [1, 1];
      const auto = [
        ['Dano', junta(u.dano.filter((d) => d.tipo !== 'cura').map(danoTxt))], ['Cura', junta(u.dano.filter((d) => d.tipo === 'cura').map(dadoTxt))],
        ['Buff', junta(u.muda.filter((m) => n(m.valor) > 0).map((m) => `${sinal(m.valor)} em ${m.stat}${porTurnos(m.turnos)}`))],
        ['Debuff', junta(u.muda.filter((m) => n(m.valor) < 0).map((m) => `${sinal(m.valor)} em ${m.stat}${porTurnos(m.turnos)}`))],
        ['Controle', junta(u.efeitos.map((e) => `${e.nome}${e.nivel ? ` ${e.nivel}` : ''}${porTurnos(e.turnos)}`))]
      ].filter(([tipo, detalhe]) => detalhe && !u.escopos.some((s) => s.tipo === tipo)).map(([tipo, detalhe]) => ({ tipo, detalhe, auto: true }));
      const texto = v.texto.texto.trim();
      const notas = u.notas.map((x, i) => ({ ...x, title: x.title.trim() || `Efeito ${i + 1}`, text: x.text.trim() }));
      const fields = {
        'Classificação Arcana': v.base.classificacao, 'Grau de Controle': v.base.controle, 'Forma de Uso': v.base.uso, Afinidade: v.base.afinidade,
        Custo: u.tem('custo') ? String(v.custo.valor).trim() : '', CustoUnidade: v.custo.unidade,
        Escopos: [...u.escopos, ...auto],
        'Efeitos Adicionais': notas, 'Efeito Adicional': notas.map((x) => x.text).filter(Boolean).join('\n'),
        ...(passiva(v)
          ? { 'Condição de Ativação': v.gatilho.condicao, 'Efeito Contínuo': texto, 'Manutenção': String(v.gatilho.manutencao).trim() }
          : { 'Duração': u.tem('tempo') ? v.tempo.duracao : 'instantâneo', 'Descrição': texto,
            ...(v.tempo.manutencao || antes?.tempo.manutencao ? { 'Manutenção': u.tem('tempo') && v.tempo.duracao !== 'instantâneo' ? String(v.tempo.manutencao).trim() : '' } : {}) }),
        Combate: {
          uso: v.acerto.uso, acao: u.tem('tempo') ? v.tempo.acao : 'acao', alvos: v.acerto.alvos, atributo: v.acerto.uso === 'ataque' ? v.acerto.atributo : '',
          alcance: a.alcance, forma: a.forma, tamanho: t, largura: l,
          dano: u.dano, mods: u.muda, efeitos: u.efeitos, nota: u.tem('mesa') ? v.mesa.nota : ''
        }
      };
      /* A área antiga foi escrita à mão: só muda se o bloco mudou. */
      if (!passiva(v) && !(antes && antes.blocos.includes('alcance') === u.tem('alcance') && JSON.stringify(antes.alcance) === JSON.stringify(v.alcance))) {
        Object.assign(fields, { Alcance: String(n(a.alcance)), AreaLargura: String(area[0]), AreaAltura: String(area[1]) });
      }
      return { title: v.base.nome.trim(), subtype: v.base.tipo, summary: texto.slice(0, 200), fields };
    }
  };

  window.ArcanoSistemas.arcano = { combate, magias, partes: { magia } };
})();

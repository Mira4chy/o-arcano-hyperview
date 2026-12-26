/* O Arcano — as regras do sistema em forma de lista.
   Outro sistema é outro arquivo como este; as telas (assets/js/blocos.js) são as mesmas. */
(() => {
  /* ── Listas do sistema (o combate do app.js lê daqui) ── */
  /* As 11 armas (Sistemas › Armas Medievais). Os números são os da versão comum; faz é o que o mapa executa:
       guarda: +DA depois de acertar · varrer: parte do dano em outro inimigo encostado · emboscada: Destino que já escolhe a parte
       sangrar: dados no fim do próximo turno do alvo · esmagar: níveis de DF ignorados · passaAliado: aliado não dá cobertura
       prender: o alvo não anda · golpes: ataques por ação · tiro: metade dos dados com inimigo encostado
       recarga: gasta uma ação depois de atirar · canalizar: bônus nas magias · ou: usa o maior dos dois atributos */
  const armas = {
    espada: { nome: 'Espada', tipo: 'arma_cc', dano: '3d6', elemento: 'corte', atributo: 'Força', maos: 'Uma mão', alcance: 1,
      passiva: 'Guarda', regra: 'ao acertar, +1 de DA até o fim do seu próximo turno', faz: { guarda: 1 } },
    espadao: { nome: 'Espada de duas mãos', tipo: 'arma_cc', dano: '2d10', elemento: 'corte', atributo: 'Força', maos: 'Duas mãos', alcance: 1,
      passiva: 'Varrer', regra: 'ao acertar, outro inimigo encostado em você sofre metade do dano', faz: { varrer: 0.5 } },
    adaga: { nome: 'Adaga', tipo: 'arma_cc', dano: '2d6', elemento: 'perfuração', atributo: 'Destreza', maos: 'Uma mão', alcance: 1,
      passiva: 'Emboscada', regra: 'com Destino 7 ou mais, escolhe a parte do corpo. Se o alvo não vê você, escolhe sempre e dobra os dados', faz: { emboscada: 7 } },
    machado: { nome: 'Machado', tipo: 'arma_cc', dano: '2d8', elemento: 'corte', atributo: 'Força', maos: 'Uma mão', alcance: 1,
      passiva: 'Sangrar', regra: 'ao acertar, a mesma parte sofre 1d4 no fim do próximo turno do alvo. A DF reduz', faz: { sangrar: '1d4' } },
    martelo: { nome: 'Martelo', tipo: 'arma_cc', dano: '3d6', elemento: 'impacto', atributo: 'Força', maos: 'Duas mãos', alcance: 1,
      passiva: 'Esmagar', regra: 'ignora 1 nível de DF', faz: { esmagar: 1 } },
    lanca: { nome: 'Lança', tipo: 'arma_cc', dano: '3d6', elemento: 'perfuração', atributo: 'Destreza', maos: 'Duas mãos', alcance: 2,
      passiva: 'Distância', regra: 'acerta a 2q, e um aliado no caminho não dá cobertura ao alvo', faz: { passaAliado: true } },
    chicote: { nome: 'Chicote', tipo: 'arma_cc', dano: '2d8', elemento: 'corte', atributo: 'Destreza', maos: 'Uma mão', alcance: 3,
      passiva: 'Prender', regra: 'ao acertar, o alvo não anda no próximo turno dele. Não prende o mesmo alvo dois turnos seguidos', faz: { prender: true } },
    manoplas: { nome: 'Manoplas', tipo: 'arma_cc', dano: '2d4', elemento: 'impacto', atributo: 'Força', maos: 'Duas mãos', alcance: 1,
      passiva: 'Sequência', regra: 'dois ataques no mesmo alvo com uma ação, cada um com o próprio teste', faz: { golpes: 2 } },
    arco: { nome: 'Arco', tipo: 'arma_dist', dano: '3d8', elemento: 'perfuração', atributo: 'Destreza', maos: 'Duas mãos', alcance: 8, municao: 'flechas',
      passiva: 'Cadência', regra: 'atira todo turno. Com um inimigo encostado, perde metade dos dados', faz: { tiro: true } },
    besta: { nome: 'Besta', tipo: 'arma_dist', dano: '6d8', elemento: 'perfuração', atributo: 'Destreza', maos: 'Duas mãos', alcance: 8, municao: 'virotes', recarga: 'uma ação para recarregar',
      passiva: 'Tiro pesado', regra: 'depois de atirar, gasta uma ação para recarregar. Com um inimigo encostado, perde metade dos dados', faz: { tiro: true, recarga: true } },
    cajado: { nome: 'Cajado', tipo: 'arma_cc', dano: '1d6', elemento: 'impacto', atributo: 'Inteligência', ou: 'Sabedoria', maos: 'Uma mão', alcance: 1,
      passiva: 'Canalizar', regra: 'enquanto equipado, +1 no Resultado Final das suas magias. Bate com Inteligência ou Sabedoria, a maior', faz: { canalizar: 1 } }
  };
  /* Partes vitais: a criatura cai quando uma delas chega a 0. O nome diz quais são, se a ficha não marcar. */
  const vital = (nome, marca) => (marca === 'sim' ? true : marca === 'nao' ? false
    : /\b(cabeca|rosto|pescoco|peito|torax|tronco|abdomen|corpo|coracao|nucleo)\b/.test(String(nome).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
  const combate = {
    armas, vital,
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
    /* Quanto cada nível de DF ou DM corta do dano, em %. */
    reducao: [0, 10, 20, 35, 50, 65, 75],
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
    const uso = u.tem('acerto') ? v.acerto.uso : 'nenhum';
    if (uso === 'ataque') {
      const at = atributoDe(v);
      out.push(`Ataque${at ? ` de ${at}` : ''} contra a DA${onde(a)}.`);
      if (v.acerto.alvos === 'todos' && a.forma !== 'alvo') out.push('Pega aliados na área.');
    } else if (uso === 'efeito') {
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
  /* A área para o grid de exemplo. Sem o bloco de alcance, vale o corpo a corpo de quem age no mapa. */
  function areaDe(v) {
    const u = usa(v), age = u.tem('acerto') && v.acerto.uso !== 'nenhum';
    if (!u.tem('alcance') && !age) return null;
    return { ...(u.tem('alcance') ? v.alcance : { alcance: 1, forma: 'alvo' }), alvos: age ? v.acerto.alvos : 'todos' };
  }
  const areaTxt = (a) => `Exemplo no grid${onde(a)}`;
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
      { id: 'largura', nome: 'Largura', tipo: 'numero', min: 1, max: 200, inicial: 1, quando: (v, l) => ['quadrado', 'linha'].includes(l.forma) }],
      desenho: (v) => { const a = areaDe(v); return ArcanoGrid.desenho(a, a && areaTxt(a)); } },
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

  /* O que o mapa usa, montado a partir dos blocos. */
  function combateDe(v, longe = 1) {
    const u = usa(v), a = u.tem('alcance') ? v.alcance : { alcance: longe, forma: 'alvo' };
    if (!u.tem('acerto') || v.acerto.uso === 'nenhum') return { uso: 'nenhum' };
    return {
      uso: v.acerto.uso, alvos: v.acerto.alvos, atributo: v.acerto.uso === 'ataque' ? v.acerto.atributo : '',
      alcance: a.alcance, forma: a.forma, tamanho: n(a.tamanho) || 1, largura: n(a.largura) || 1,
      dano: u.dano, mods: u.muda, efeitos: u.efeitos, nota: u.tem('mesa') ? v.mesa.nota : ''
    };
  }
  /* O caminho de volta: põe um uso de combate nos blocos e diz quais ficam cheios. */
  function lerCombate(v, c) {
    if (!c || c.uso === 'nenhum') return {};
    v.alcance = { alcance: c.alcance, forma: c.forma, tamanho: c.tamanho, largura: c.largura };
    v.acerto = { uso: c.uso, atributo: c.atributo, alvos: c.alvos };
    Object.entries({ dano: c.dano, muda: c.mods, efeitos: c.efeitos }).forEach(([id, l]) => {
      if (l.length) v[id] = l.map((x) => ({ ...x, ...('turnos' in x ? { turnos: x.turnos || '' } : { bonus: x.bonus || '' }) }));
    });
    v.mesa.nota = c.nota;
    return { alcance: true, acerto: true, dano: c.dano.length, muda: c.mods.length, efeitos: c.efeitos.length, mesa: c.nota };
  }
  /* Só os blocos cheios, os fixos e os que servem ao tipo. */
  const ativos = (def, v, cheio) => Object.keys(def.blocos).filter((id) => id !== 'base' && (!def.blocos[id].quando || def.blocos[id].quando(v)) && (cheio[id] || def.blocos[id].fixo));

  /* Fora das magias o acerto pode sair e não há Forma de uso para dizer o atributo. */
  function acertoLivre(b) { return { ...b, fixo: false, campos: b.campos.map((c) => (c.id === 'atributo' ? { ...c, vazio: 'Escolha' } : c)) }; }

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
    carta: (v) => ({ nome: v.base.nome.trim(), img: v.blocos.includes('imagem') ? v.imagem.url : '', cor: magias.afinidades[v.base.afinidade] || 'var(--arcana)', numeros: numeros(v), frase: regra(v), desenho: ArcanoGrid.mini(areaDe(v)) }),
    marcas: (v) => [magias.tipos[v.base.tipo], v.base.afinidade, v.base.classificacao, v.base.controle, v.base.uso].filter(Boolean),
    partes: (v) => {
      const u = usa(v);
      return [
        { titulo: 'No grid', desenho: ArcanoGrid.vivo(areaDe(v)) },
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

  /* ── Itens: listas ── */
  const itens = {
    tipos: { arma_cc: 'Arma corpo a corpo', arma_dist: 'Arma à distância', armadura: 'Armadura', escudo: 'Escudo', acessorio: 'Acessório',
      consumivel: 'Consumível', ferramenta: 'Ferramenta', material: 'Material', tesouro: 'Tesouro' },
    raridades: { Comum: 'var(--osso-2)', Incomum: 'var(--seiva)', Raro: '#60a5fa', 'Épico': 'var(--arcana)', 'Lendário': '#fbbf24', 'Único': '#f472b6' },
    pesos: ['Leve', 'Médio', 'Pesado'],
    maos: ['Uma mão', 'Duas mãos'],
    custos: ['MP', 'HP', 'Carga']
  };

  /* ── Habilidades: de criaturas e de raças ────── */
  const { ganchos } = ArcanoBlocos;
  const fonte = (tab) => () => ganchos.fonte(tab);
  const nomeDe = (tab, id) => ganchos.fonte(tab).find(([k]) => k === id)?.[1] || '';
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const propria = (v) => !v.base.magia;
  const parada = (v) => ['Passiva', 'Limitação'].includes(v.base.tipo);
  const alcanceTxt = (a) => {
    const t = n(a.tamanho) || 1, longe = n(a.alcance) > 1 ? ` a até ${n(a.alcance)}q` : '';
    return { alvo: n(a.alcance) > 1 ? `${n(a.alcance)}q` : n(a.alcance) ? 'Corpo a corpo' : 'Próprio', raio: `Raio de ${t}q${longe}`, cone: `Cone de ${t}q`,
      linha: `Linha de ${t}q por ${n(a.largura) || 1}q`, quadrado: `Área ${t}x${n(a.largura) || 1}q${longe}`, cena: 'Toda a cena' }[a.forma];
  };
  const daMagia = (b) => ({ ...b, quando: propria });
  const habilidade = {
    nome: 'habilidade',
    blocos: {
      base: { nome: 'O que é', campos: [
        { id: 'magia', nome: 'É uma magia do livro?', tipo: 'lista', ops: fonte('Magias'), vazio: 'Não, é própria', inicial: '', largo: true, guia: 'Se for, preencha só este campo: o resto vem da magia' },
        { id: 'nome', nome: 'Nome', tipo: 'texto', max: 120, pede: true, largo: true, quando: propria },
        { id: 'tipo', nome: 'Tipo', tipo: 'opcoes', ops: ['Ativa', 'Passiva', 'Reação', 'Limitação'], quando: propria }] },
      gatilho: daMagia({ nome: 'Quando acontece', campos: [{ id: 'texto', nome: 'Gatilho', tipo: 'texto', largo: true, exemplo: 'Ao sofrer dano mágico' }] }),
      custo: daMagia(blocos.custo), alcance: daMagia(blocos.alcance), acerto: daMagia(acertoLivre(blocos.acerto)), dano: daMagia(blocos.dano), efeitos: daMagia(blocos.efeitos), muda: daMagia(blocos.muda),
      tempo: daMagia({ nome: 'Tempo', campos: [
        { id: 'duracao', nome: 'Duração', tipo: 'texto', max: 60, sugere: ['Instantâneo', '1 turno', '2 turnos', '3 turnos', 'Cena', 'Sempre'] },
        { id: 'acao', nome: 'Para usar', tipo: 'lista', ops: combate.acoes, inicial: 'acao' }] }),
      texto: daMagia({ nome: 'Texto', fixo: true, campos: [
        { id: 'efeito', nome: 'O que faz', tipo: 'area', alto: 3 },
        { id: 'limite', nome: 'Limite ou exceção', tipo: 'area', alto: 2 },
        { id: 'resumo', nome: 'Como se vê', tipo: 'texto', max: 300, largo: true }] }),
      mesa: daMagia(blocos.mesa)
    },
    moldes: { Ativa: ['custo', 'alcance', 'acerto', 'dano', 'texto'], Passiva: ['texto'], 'Reação': ['gatilho', 'alcance', 'acerto', 'tempo', 'texto'], 'Limitação': ['texto'] },
    partida: { 'Reação': { tempo: { acao: 'livre' } } },
    resumo(v) {
      if (v.base.magia) return [nomeDe('Magias', v.base.magia) || v.base.nome || 'Magia', 'Magia do livro'];
      const u = usa(v), luta = u.tem('acerto') && v.acerto.uso !== 'nenhum' ? regra(v) : '';
      return [v.base.nome.trim() || 'Nova habilidade', [v.base.tipo, u.tem('custo') && n(v.custo.valor) ? `${n(v.custo.valor)} ${v.custo.unidade}` : '', luta].filter(Boolean).join(' · ')];
    },
    /* a: a habilidade como está salva; c: o combate dela, salvo ou lido do texto. */
    ler(a, c, bruto = a) {
      const v = ArcanoBlocos.novo(habilidade, a.kind), custo = String(a.cost || '').match(/(\d+)\s*(mp|hp)?/i);
      Object.assign(v.base, { magia: a.source === 'magic' ? a.refId : '', nome: a.name || '', tipo: a.kind });
      v.gatilho.texto = a.trigger || '';
      if (custo) v.custo = { valor: custo[1], unidade: (custo[2] || 'MP').toUpperCase() };
      v.tempo = { duracao: a.duration || '', acao: c?.acao || 'acao' };
      v.texto = { efeito: a.effect || '', limite: a.limit || '', resumo: a.summary || '' };
      const cheio = { ...lerCombate(v, v.base.magia ? null : c), gatilho: a.trigger, custo, tempo: a.duration || v.tempo.acao !== 'acao' };
      v.blocos = v.base.magia ? [] : ativos(habilidade, v, cheio);
      v.cru = { a, bruto, c, v: JSON.parse(JSON.stringify(v)) };
      return v;
    },
    /* O que não mudou volta como estava escrito ("Linha de 4q", "10 HP"). */
    gravar(v) {
      const { cru, ...puro } = v, u = usa(v), t = (b, k) => (u.tem(b) ? String(v[b][k]).trim() : '');
      if (cru && igual(puro, cru.v)) return cru.bruto;
      if (v.base.magia) return cru?.v.base.magia === v.base.magia ? cru.bruto : ganchos.magia(v.base.magia);
      const mesmo = (id) => cru && !cru.v.base.magia && cru.v.blocos.includes(id) === u.tem(id) && igual(cru.v[id], v[id]);
      const age = u.dano.length || u.muda.length || u.efeitos.length;
      const luta = parada(v) && !u.tem('acerto') ? (age ? { uso: 'efeito', alvos: 'proprio', alcance: 0, forma: 'alvo', dano: u.dano, mods: u.muda, efeitos: u.efeitos, nota: t('mesa', 'nota') } : null) : combateDe(v);
      return {
        source: 'custom', refId: '', name: v.base.nome.trim(), kind: v.base.tipo, trigger: t('gatilho', 'texto'),
        cost: mesmo('custo') ? cru.a.cost : u.tem('custo') && n(v.custo.valor) ? `${n(v.custo.valor)} ${v.custo.unidade}` : '',
        range: mesmo('alcance') ? cru.a.range : u.tem('alcance') ? alcanceTxt(v.alcance) : '',
        duration: t('tempo', 'duracao'), effect: t('texto', 'efeito'), limit: t('texto', 'limite'), summary: t('texto', 'resumo'),
        combat: luta && { ...luta, acao: u.tem('tempo') ? v.tempo.acao : 'acao', custo: u.tem('custo') ? { valor: n(v.custo.valor), unidade: v.custo.unidade } : null }
      };
    },
    /* Para a página: o texto escrito e, quando a regra foi confirmada, a frase do mapa. */
    mostrar(v) {
      const { a, c } = v.cru, u = usa(v), nome = habilidade.resumo(v)[0];
      /* Sem alcance escrito nem regra confirmada, o grid seria um palpite. */
      const luta = c && c.uso !== 'nenhum' && !parada(v) && (v.base.magia || v.cru.bruto.combat || a.range) ? c : null;
      return { nome, acao: ArcanoGrid.botao(nome, luta), href: v.base.magia ? `#/Magias/${encodeURIComponent(v.base.magia)}` : '',
        meta: [a.kind, a.cost, a.range, a.duration].filter(Boolean).join(' · '),
        texto: [a.trigger && `Quando: ${a.trigger}.`.replace(/\.\.$/, '.'), a.effect || a.summary, a.limit && `Limite: ${a.limit}`].filter(Boolean).join('\n'),
        regra: v.cru.bruto.combat && u.tem('acerto') && v.acerto.uso !== 'nenhum' ? `No mapa: ${regra(v)}` : '' };
    }
  };

  /* ── Peças que criaturas, raças e textos dividem ── */
  const resumoCampo = { id: 'resumo', nome: 'Em uma frase', tipo: 'area', alto: 2 };
  const nomeCampo = { id: 'nome', nome: 'Nome', tipo: 'texto', max: 120, pede: true, largo: true };
  const escrita = (nome) => ({ nome, fixo: true, campos: [{ id: 'html', nome, tipo: 'rico' }] });
  const marcasBloco = { nome: 'Marcas', linhas: 'Marca', dica: 'Servem para filtrar e buscar. Até 8.', campos: [
    { id: 'label', nome: 'Marca', tipo: 'texto', max: 32 }, { id: 'color', nome: 'Cor', tipo: 'cor', inicial: '#8b5cf6' }] };
  const vidaBloco = { nome: 'Vida', linhas: 'Parte do corpo', dica: 'A vida total é a soma das partes. Quem chega a 0 numa parte vital cai.', campos: [
    { id: 'nome', nome: 'Parte', tipo: 'texto', max: 60, pede: true }, { id: 'hp', nome: 'HP', tipo: 'numero', max: 9999 }] };
  /* Nas criaturas, o corpo foge do comum: o Mestre pode dizer o que é vital. */
  const vidaCriatura = { ...vidaBloco, campos: [...vidaBloco.campos,
    { id: 'vital', nome: 'Vital', tipo: 'lista', ops: { sim: 'Sim', nao: 'Não' }, vazio: 'Pelo nome', inicial: '' }] };
  const vidaDe = (v) => (v.blocos.includes('vida') ? v.vida.filter((p) => String(p.nome).trim()) : []);
  const soma = (v) => vidaDe(v).reduce((t, p) => t + n(p.hp), 0);
  const marcasDe = (v) => (v.blocos.includes('marcas') ? v.marcas.filter((m) => String(m.label).trim()) : []);
  const comum = { // o que toda parte com texto lê e grava igual
    ler(v, e) {
      Object.assign(v.base, { nome: e.title || '', resumo: e.summary || '' });
      v.texto.html = e.bodyHtml || '';
      if (e.tags?.length) v.marcas = e.tags.map((t) => ({ label: t.label, color: t.color }));
      v.imagem.url = e.image || '';
      return { marcas: e.tags?.length, imagem: e.image };
    },
    gravar: (v) => ({ title: v.base.nome.trim(), summary: v.base.resumo.trim(), bodyHtml: v.texto.html, tags: marcasDe(v).slice(0, 8) }),
    img: (v) => (v.blocos.includes('imagem') ? v.imagem.url : ''),
    fim: (v) => [{ html: ganchos.limpa(v.texto.html) }]
  };

  /* ── Criaturas ───────────────────────────────── */
  const criaturas = {
    perigos: { Trivial: 'var(--osso-2)', Perigoso: 'var(--seiva)', Mortal: '#60a5fa', Letal: 'var(--arcana)', Pesadelo: '#fbbf24', Cataclismo: 'var(--corte)' },
    guia: { sinais: 'Sinais', comportamento: 'Comportamento', fraquezas: 'Fraquezas', conducao: 'Condução' }
  };
  const dadosDe = (nota) => Math.max(1, Math.floor((n(nota) - 10) / 2) + 1), notaDe = (dados) => 10 + (Math.max(1, n(dados)) - 1) * 2;
  const dropDe = (d) => ({ item: nomeDe('Itens', d.refId) ? d.refId : '', nome: d.name || '', quantidade: d.quantity || '', chance: d.chance || '', nota: d.note || '' });
  const criatura = {
    nome: 'criatura', plural: 'criaturas', pasta: 'stories',
    blocos: {
      base: { nome: 'O que é', campos: [
        nomeCampo, resumoCampo,
        { id: 'perigo', nome: 'Perigo', tipo: 'opcoes', ops: Object.keys(criaturas.perigos), inicial: 'Perigoso' },
        { id: 'especie', nome: 'Espécie', tipo: 'texto', max: 80, exemplo: 'Aberração, Fera, Morto-vivo' },
        { id: 'habitat', nome: 'Onde vive', tipo: 'texto', max: 160, exemplo: 'Pântanos de mana morta' },
        { id: 'instinto', nome: 'Instinto', tipo: 'texto', max: 200, largo: true, exemplo: 'Proteger o ninho' }] },
      atributos: { nome: 'Atributos', dica: 'Quantos d6 ela rola em cada um.', campos: [
        ...combate.atributos.map((a) => ({ id: a, nome: a, tipo: 'numero', min: 1, max: 30, inicial: 1 })),
        { id: 'da', nome: 'DA vem de', tipo: 'lista', ops: combate.atributos, vazio: 'Escolha', pede: true, largo: true }] },
      vida: vidaCriatura,
      defesa: { nome: 'Defesas e mana', campos: [
        { id: 'df', nome: 'Defesa Física (0 a 6)', tipo: 'numero', max: 6, inicial: '0' }, { id: 'dm', nome: 'Defesa Mágica (0 a 6)', tipo: 'numero', max: 6, inicial: '0' },
        { id: 'mana', nome: 'Mana', tipo: 'texto', max: 20, exemplo: 'sem mana' }] },
      habilidades: { nome: 'Habilidades', linhas: 'Habilidade', dentro: habilidade },
      guia: { nome: 'Guia do Mestre', campos: Object.entries(criaturas.guia).map(([id, nome]) => ({ id, nome, tipo: 'area', alto: 2 })) },
      drops: { nome: 'O que deixa cair', linhas: 'Espólio', campos: [
        { id: 'item', nome: 'Item do livro', tipo: 'lista', ops: fonte('Itens'), vazio: 'Não está no livro', inicial: '' },
        { id: 'nome', nome: 'O que é', tipo: 'texto', max: 120, quando: (v, l) => !l.item },
        { id: 'quantidade', nome: 'Quantidade', tipo: 'texto', max: 40, exemplo: '2d4' }, { id: 'chance', nome: 'Chance', tipo: 'texto', max: 20, exemplo: '50%' },
        { id: 'nota', nome: 'Condição', tipo: 'texto', max: 200, largo: true }] },
      texto: escrita('História e detalhes'), marcas: marcasBloco, imagem: blocos.imagem
    },
    moldes: { '': ['atributos', 'vida', 'defesa', 'habilidades', 'texto'] },
    partida: { '': { vida: [{ nome: 'Corpo', hp: '' }] } },
    filtros: [{ id: 'perigo', nome: 'Perigo', ops: Object.keys(criaturas.perigos) }],
    carta: (v) => ({ nome: v.base.nome.trim(), img: comum.img(v), cor: criaturas.perigos[v.base.perigo] || 'var(--osso-2)', frase: v.base.resumo.trim(),
      numeros: [soma(v) && [soma(v), 'vida'], ...(v.blocos.includes('defesa') ? [[`DF ${n(v.defesa.df)}`, 'física'], [`DM ${n(v.defesa.dm)}`, 'mágica']] : [])].filter(Boolean) }),
    marcas: (v) => [v.base.perigo, v.base.especie].filter(Boolean),
    partes(v) {
      const tem = (id) => v.blocos.includes(id), b = v.base;
      return [
        { titulo: 'Atributos', numeros: tem('atributos') ? [...combate.atributos.map((a) => [`${n(v.atributos[a])}d6`, a]), ...(v.atributos.da ? [[v.atributos.da, 'DA vem de']] : [])] : [] },
        { titulo: 'Vida e defesas', numeros: [...vidaDe(v).map((p) => [n(p.hp), vital(p.nome, p.vital) ? `${p.nome} (vital)` : p.nome]),
          ...(tem('defesa') ? [[`DF ${n(v.defesa.df)}`, `corta ${combate.reducao[Math.min(6, n(v.defesa.df))]}% do físico`], [`DM ${n(v.defesa.dm)}`, `corta ${combate.reducao[Math.min(6, n(v.defesa.dm))]}% do mágico`], ...(v.defesa.mana ? [[v.defesa.mana, 'Mana']] : [])] : [])] },
        { titulo: 'Habilidades', itens: tem('habilidades') ? v.habilidades.map(habilidade.mostrar) : [] },
        { titulo: 'Para o Mestre', itens: [['Onde vive', b.habitat], ['Instinto', b.instinto], ...(tem('guia') ? Object.entries(criaturas.guia).map(([k, nome]) => [nome, v.guia[k]]) : [])].filter(([, x]) => x).map(([nome, texto]) => ({ nome, texto })) },
        { titulo: 'O que deixa cair', itens: tem('drops') ? v.drops.filter((d) => d.item || d.nome).map((d) => ({ nome: nomeDe('Itens', d.item) || d.nome, href: d.item ? `#/Itens/${encodeURIComponent(d.item)}` : '', meta: [d.quantidade, d.chance].filter(Boolean).join(' · '), texto: d.nota })) : [] },
        ...comum.fim(v)];
    },
    /* lido: { vida, da, habilidades: [{ a, c, bruto }], drops: [{ d, bruto }] }; bruto é como está no banco */
    ler(e, lido) {
      const v = ArcanoBlocos.novo(criatura), f = e.fields || {}, t = (k) => String(f[k] ?? '').trim(), cheio = comum.ler(v, e);
      Object.assign(v.base, { perigo: t('Perigo'), especie: t('Tipo'), habitat: t('Habitat'), instinto: t('Instinto') });
      const at = f.Atributos && typeof f.Atributos === 'object' ? f.Atributos : null;
      combate.atributos.forEach((a) => { v.atributos[a] = dadosDe(at?.[a] ?? 10); });
      v.atributos.da = lido.da;
      if (lido.vida.length) v.vida = lido.vida.map((p) => ({ nome: p.name, hp: p.hp, vital: p.vital || '' }));
      v.defesa = { df: t('DF') || '0', dm: t('DM') || '0', mana: t('Mana') };
      v.guia = { sinais: t('Sinais'), comportamento: t('Comportamento'), fraquezas: t('Fraquezas'), conducao: t('Condução') };
      v.habilidades = lido.habilidades.map(({ a, c, bruto }) => habilidade.ler(a, c, bruto));
      if (lido.drops.length) v.drops = lido.drops.map(({ d, bruto }) => ({ ...dropDe(d), cru: { d, bruto } }));
      v.cru = at;
      Object.assign(cheio, { atributos: at || lido.da, vida: lido.vida.length, defesa: ['DF', 'DM', 'Mana'].some(t), habilidades: v.habilidades.length, guia: Object.values(v.guia).some(Boolean), drops: lido.drops.length });
      v.blocos = ativos(criatura, v, cheio);
      return v;
    },
    gravar(v) {
      const tem = (id) => v.blocos.includes(id), b = v.base, t = (id, k) => (tem(id) && String(v[id][k] ?? '').trim()) || undefined;
      return { ...comum.gravar(v), fields: {
        Perigo: b.perigo || undefined, Tipo: b.especie.trim() || undefined, Habitat: b.habitat.trim() || undefined, Instinto: b.instinto.trim() || undefined,
        /* Nota ímpar antiga dá os mesmos dados: só muda se os dados mudarem. */
        Atributos: tem('atributos') ? Object.fromEntries(combate.atributos.map((a) => [a, v.cru && a in v.cru && dadosDe(v.cru[a]) === n(v.atributos[a]) ? v.cru[a] : notaDe(v.atributos[a])])) : undefined,
        'DA Base': t('atributos', 'da'), PartesHP: tem('vida') ? vidaDe(v).map((p) => ({ name: p.nome.trim(), hp: String(p.hp).trim(), ...(p.vital ? { vital: p.vital } : {}) })) : undefined,
        DF: tem('defesa') ? String(n(v.defesa.df)) : undefined, DM: tem('defesa') ? String(n(v.defesa.dm)) : undefined, Mana: t('defesa', 'mana'),
        Sinais: t('guia', 'sinais'), Comportamento: t('guia', 'comportamento'), Fraquezas: t('guia', 'fraquezas'), 'Condução': t('guia', 'conducao'),
        Habilidades: tem('habilidades') ? v.habilidades.map(habilidade.gravar) : undefined,
        Drops: tem('drops') ? v.drops.filter((d) => d.item || String(d.nome).trim()).map(({ cru, ...d }) => (cru && igual(d, dropDe(cru.d)) ? cru.bruto
          : { refId: d.item, name: nomeDe('Itens', d.item) || d.nome.trim(), summary: '', quantity: d.quantidade.trim(), chance: d.chance.trim(), note: d.nota.trim() })) : undefined
      } };
    },
    velhos: ['Atributo de DA', 'DA', 'HP', 'Cabeça', 'Peito', 'Abdômen', 'Braço Direito', 'Braço Esquerdo', 'Perna Direita', 'Perna Esquerda']
  };

  /* ── Raças ───────────────────────────────────── */
  const racas = {
    naturezas: ['Humanoide', 'Ancestral', 'Etérico', 'Artificial', 'Bestial', 'Abissal', 'Casta', 'Outro'],
    portes: ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme'],
    corpo: { porte: 'Porte', longevidade: 'Longevidade', deslocamento: 'Deslocamento', alimentacao: 'Alimentação', constituicao: 'Constituição', sentidos: 'Sentidos', resistencia: 'Resistência natural', limitacao: 'Limitação física' },
    mundo: { Paises: 'Países', Biomas: 'Biomas', Culturas: 'Culturas', Faccoes: 'Facções', Deuses: 'Deuses' },
    vida: [['Cabeça', 55], ['Peito', 85], ['Abdômen', 75], ['Braço Direito', 65], ['Braço Esquerdo', 65], ['Perna Direita', 65], ['Perna Esquerda', 65]]
  };
  const bonusDe = (v) => combate.atributos.filter((a) => n(v.ficha[a])).map((a) => [sinal(v.ficha[a]), a]);
  const modDe = (v, at) => (v.cru?.mod && combate.atributos.every((a) => n(at[a]) === n(v.cru.at[a])) ? v.cru.mod : combate.atributos.filter((a) => n(at[a])).map((a) => `${sinal(at[a])} ${a}`).join(', '));
  const raca = {
    nome: 'raça', plural: 'raças', pasta: 'stories',
    blocos: {
      base: { nome: 'O que é', campos: [
        nomeCampo, resumoCampo,
        { id: 'raridade', nome: 'Raridade', tipo: 'opcoes', ops: Object.keys(itens.raridades), inicial: 'Comum' },
        { id: 'natureza', nome: 'Natureza', tipo: 'lista', ops: racas.naturezas, vazio: 'Não diz', inicial: '' },
        { id: 'origem', nome: 'Origem', tipo: 'area', alto: 2 }] },
      corpo: { nome: 'Corpo', campos: Object.entries(racas.corpo).map(([id, nome]) => (id === 'porte'
        ? { id, nome, tipo: 'lista', ops: racas.portes, vazio: 'Não diz', inicial: 'Médio' }
        : { id, nome, tipo: 'texto', max: 300, ...({ longevidade: { exemplo: '80 a 110 anos' }, deslocamento: { inicial: '1 metro' }, limitacao: { largo: true } }[id] || {}) })) },
      ficha: { nome: 'Na ficha do personagem', dica: 'Dados a mais ou a menos em cada atributo, de −2 a +2.', campos: [
        ...combate.atributos.map((a) => ({ id: a, nome: a, tipo: 'numero', min: -2, max: 2, inicial: 0 })), { id: 'mana', nome: 'Mana', tipo: 'texto', max: 20, exemplo: '15' }] },
      vida: vidaBloco,
      aptidoes: { nome: 'Aptidões e limitações', linhas: 'Aptidão', dentro: habilidade, inicio: 'Passiva' },
      mundo: { nome: 'No mundo', quando: () => Object.keys(racas.mundo).some((t) => ganchos.fonte(t).length), campos: Object.entries(racas.mundo).map(([id, nome]) => ({ id, nome, tipo: 'varios', ops: fonte(id) })) },
      texto: escrita('História e detalhes'), marcas: marcasBloco, imagem: blocos.imagem
    },
    moldes: { '': ['corpo', 'ficha', 'vida', 'aptidoes', 'texto'] },
    partida: { '': { vida: racas.vida.map(([nome, hp]) => ({ nome, hp })) } },
    filtros: [{ id: 'natureza', nome: 'Natureza', ops: racas.naturezas }, { id: 'raridade', nome: 'Raridade', ops: Object.keys(itens.raridades) }],
    carta: (v) => ({ nome: v.base.nome.trim(), img: comum.img(v), cor: itens.raridades[v.base.raridade] || 'var(--osso-2)', frase: v.base.resumo.trim(),
      numeros: [soma(v) && [soma(v), 'vida'], v.blocos.includes('ficha') && n(v.ficha.mana) && [n(v.ficha.mana), 'mana'], ...(v.blocos.includes('ficha') ? bonusDe(v) : [])].filter(Boolean).slice(0, 3) }),
    marcas: (v) => [v.base.natureza, v.base.raridade, v.blocos.includes('corpo') && v.corpo.porte && `Porte ${v.corpo.porte.toLowerCase()}`].filter(Boolean),
    partes(v) {
      const tem = (id) => v.blocos.includes(id);
      return [
        { titulo: 'Na ficha', numeros: tem('ficha') ? [...bonusDe(v), ...(v.ficha.mana ? [[v.ficha.mana, 'Mana']] : [])] : [] },
        { titulo: 'Vida', numeros: vidaDe(v).map((p) => [n(p.hp), p.nome]) },
        { titulo: 'Aptidões e limitações', itens: tem('aptidoes') ? v.aptidoes.map(habilidade.mostrar) : [] },
        { titulo: 'Corpo e origem', itens: [['Bônus escrito', !bonusDe(v).length && modDe(v, v.ficha)], ['Origem', v.base.origem], ...(tem('corpo') ? Object.entries(racas.corpo).slice(1).map(([k, nome]) => [nome, v.corpo[k]]) : [])].filter(([, x]) => x).map(([nome, texto]) => ({ nome, texto })) },
        { titulo: 'No mundo', itens: tem('mundo') ? Object.keys(racas.mundo).flatMap((t) => v.mundo[t].map((id) => ({ nome: nomeDe(t, id) || id, href: `#/${t}/${encodeURIComponent(id)}`, meta: racas.mundo[t] }))) : [] },
        ...comum.fim(v)];
    },
    /* lido: { atributos, vida, habilidades, relacoes } */
    ler(e, lido) {
      const v = ArcanoBlocos.novo(raca), f = e.fields || {}, t = (...ks) => String(ks.map((k) => f[k]).find((x) => x != null && x !== '') ?? '').trim(), cheio = comum.ler(v, e);
      Object.assign(v.base, { raridade: t('Raridade'), natureza: t('Tipo'), origem: t('Origem') });
      v.corpo = { ...Object.fromEntries(Object.entries(racas.corpo).map(([id, k]) => [id, t(k)])), resistencia: t('Resistência natural', 'Ponto forte'), limitacao: t('Limitação física', 'Ponto fraco') };
      v.ficha = { ...lido.atributos, mana: t('Mana') };
      if (lido.vida.length) v.vida = lido.vida.map((p) => ({ nome: p.name, hp: p.hp }));
      v.aptidoes = lido.habilidades.map(({ a, c, bruto }) => habilidade.ler(a, c, bruto));
      v.mundo = lido.relacoes;
      v.cru = { mod: t('Modificador'), at: { ...lido.atributos } }; // texto antigo ("+1 SAB"): fica até alguém mexer nos números
      Object.assign(cheio, { corpo: Object.values(v.corpo).some(Boolean), ficha: true, vida: lido.vida.length, aptidoes: v.aptidoes.length, mundo: Object.values(v.mundo).some((l) => l.length) });
      v.blocos = ativos(raca, v, cheio);
      return v;
    },
    gravar(v) {
      const tem = (id) => v.blocos.includes(id), b = v.base, at = Object.fromEntries(combate.atributos.map((a) => [a, tem('ficha') ? Math.max(-2, Math.min(2, n(v.ficha[a]))) : 0]));
      const rel = tem('mundo') ? Object.fromEntries(Object.entries(v.mundo).filter(([, l]) => l.length)) : {};
      return { ...comum.gravar(v), fields: {
        Raridade: b.raridade || undefined, Tipo: b.natureza || undefined, Origem: b.origem.trim() || undefined,
        ...Object.fromEntries(Object.entries(racas.corpo).map(([id, k]) => [k, (tem('corpo') && String(v.corpo[id]).trim()) || undefined])),
        Atributos: at, Modificador: modDe(v, at) || undefined, Mana: (tem('ficha') && String(v.ficha.mana).trim()) || undefined,
        Anatomia: tem('vida') ? vidaDe(v).map((p) => ({ name: p.nome.trim(), hp: String(p.hp).trim() })) : undefined,
        Aptidoes: tem('aptidoes') && v.aptidoes.length ? v.aptidoes.map(habilidade.gravar) : undefined,
        Relacoes: Object.keys(rel).length ? rel : undefined, SchemaRaca: 2
      } };
    },
    velhos: ['Ponto forte', 'Ponto fraco', 'Talento racial', 'Passivas', 'Penalidade', ...racas.vida.map(([p]) => p)]
  };

  /* ── Textos: regras, histórias, lugares e povos ── */
  /* campos: { id: [chave no banco, campo] }; o resto é igual para todos. */
  function texto(nome, artigo, plural, campos = {}, mais = {}) {
    const def = {
      nome, artigo, plural, pasta: 'stories', leitura: true,
      blocos: { base: { nome: 'O que é', campos: [nomeCampo, resumoCampo, ...Object.entries(campos).map(([id, [, c]]) => ({ id, ...c }))] },
        texto: escrita('Texto'), marcas: marcasBloco, imagem: blocos.imagem },
      moldes: { '': ['texto'] },
      filtros: [{ id: 'marcas', nome: 'Marcas' }],
      filtrar: (v) => ({ ...v.base, marcas: marcasDe(v).map((m) => m.label) }),
      carta: (v) => ({ nome: v.base.nome.trim(), img: comum.img(v), cor: 'var(--arcana)', numeros: [], frase: v.base.resumo.trim() }),
      marcas: (v) => marcasDe(v).map((m) => m.label),
      partes: comum.fim,
      ler(e) {
        const v = ArcanoBlocos.novo(def), cheio = comum.ler(v, e), f = e.fields || {};
        Object.entries(campos).forEach(([id, [k]]) => { if (f[k] != null && f[k] !== '') v.base[id] = f[k]; else if (k in f) v.base[id] = ''; });
        v.blocos = ativos(def, v, cheio);
        return v;
      },
      gravar: (v) => ({ ...comum.gravar(v), fields: Object.fromEntries(Object.entries(campos).map(([id, [k, c]]) => [k, c.tipo === 'numero' ? (v.base[id] === '' ? undefined : typeof v.base[id] === 'number' ? v.base[id] : String(v.base[id])) : v.base[id]])) }),
      ...mais
    };
    return def;
  }
  const historias = { importancias: ['Vestígio', 'Descoberta', 'Pacto', 'Ascensão', 'Guerra', 'Catástrofe', 'Ruptura de era', 'Fim'] };
  const historia = texto('história', 'a', 'histórias', {
    era: ['Era', { nome: 'Era', tipo: 'lista', ops: fonte('Eras'), vazio: 'Escolha', pede: true }],
    data: ['Data no mundo', { nome: 'Data no mundo', tipo: 'texto', max: 60, exemplo: 'ano 720' }],
    posicao: ['Posição temporal', { nome: 'Lugar na era', dica: '0 é o começo, 100 é o fim.', tipo: 'numero', max: 100, inicial: 50 }],
    importancia: ['Importância', { nome: 'O que foi', tipo: 'lista', ops: historias.importancias, inicial: 'Vestígio' }],
    realidade: ['Realidade', { nome: 'Realidade', tipo: 'opcoes', ops: ['Cânone', 'Realidade alternativa'], inicial: 'Cânone' }],
    divergencia: ['Ponto de divergência', { nome: 'Separa-se em', tipo: 'lista', ops: fonte('Historias'), vazio: 'Não se separa', inicial: '', quando: (v) => v.base.realidade !== 'Cânone' || !!v.base.divergencia }]
  }, {
    filtros: [{ id: 'importancia', nome: 'O que foi', ops: historias.importancias }, { id: 'marcas', nome: 'Marcas' }],
    marcas: (v) => [nomeDe('Eras', v.base.era), v.base.data, v.base.importancia, v.base.realidade !== 'Cânone' && v.base.realidade].filter(Boolean)
  });
  const era = texto('era', 'a', 'eras', {
    ordem: ['Ordem', { nome: 'Ordem na linha do tempo', tipo: 'numero', min: 1, max: 99, inicial: 1 }],
    inicio: ['Início', { nome: 'Começa em', tipo: 'texto', max: 40 }], fim: ['Fim', { nome: 'Termina em', tipo: 'texto', max: 40 }],
    cor: ['Cor', { nome: 'Cor', tipo: 'cor', inicial: '#a78bfa' }]
  }, { marcas: (v) => [[v.base.inicio, v.base.fim].filter(Boolean).join(' a ')].filter(Boolean) });

  /* ── Itens ───────────────────────────────────── */
  const nivelDe = (sigla, x) => (n(x) ? [`${sigla} ${n(x)}`, `corta ${combate.reducao[Math.min(6, n(x))]}% ${sigla === 'DF' ? 'do físico' : 'do mágico'}`] : null);
  const ehArma = (v) => ['arma_cc', 'arma_dist'].includes(v.base.tipo);
  const armaDe = (v) => (ehArma(v) && armas[v.base.arma]) || null;
  const passivaTxt = (a) => `${a.passiva}: ${a.regra}.`;
  const semNada = (t) => /^sem efeito especial\.?$/i.test(String(t).trim());
  const item = {
    nome: 'item', artigo: 'o', plural: 'itens', pasta: 'itens',
    blocos: {
      base: { nome: 'O que é', campos: [
        { id: 'nome', nome: 'Nome', tipo: 'texto', max: 120, pede: true, largo: true },
        { id: 'tipo', nome: 'Tipo', tipo: 'opcoes', ops: itens.tipos },
        { id: 'arma', nome: 'Que arma é', dica: 'Preenche o dano, o alcance e a mecânica.', tipo: 'lista', ops: Object.fromEntries(Object.entries(armas).map(([k, a]) => [k, a.nome])), vazio: 'Outra, sem mecânica', inicial: '', quando: ehArma,
          guia: 'O mapa aplica a mecânica dela sozinho, mas ponha também os blocos empunhar, alcance, acerto e dano' },
        { id: 'raridade', nome: 'Raridade', tipo: 'opcoes', ops: Object.keys(itens.raridades), inicial: 'Comum' },
        { id: 'valor', nome: 'Valor', tipo: 'texto', max: 40, exemplo: '15 moedas' },
        { id: 'peso', nome: 'Peso', tipo: 'lista', ops: itens.pesos, vazio: 'Sem peso', inicial: '' },
        { id: 'origem', nome: 'De onde vem', tipo: 'texto', max: 80, exemplo: 'criatura, região ou ofício', quando: (v) => ['material', 'tesouro'].includes(v.base.tipo) || !!v.base.origem }] },
      empunhar: { nome: 'Nas mãos', campos: [
        { id: 'maos', nome: 'Mãos', tipo: 'lista', ops: itens.maos, vazio: 'Não diz', inicial: 'Uma mão' },
        { id: 'municao', nome: 'Munição', tipo: 'texto', max: 40, exemplo: 'flechas' },
        { id: 'recarga', nome: 'Recarga', tipo: 'texto', max: 60, exemplo: 'uma ação para recarregar' }] },
      defesa: { nome: 'Defesa', dica: 'Soma na ficha enquanto o item está equipado. Vai de 0 a 6.', campos: [
        { id: 'df', nome: 'Defesa Física (DF)', tipo: 'numero', max: 6, exemplo: '0' },
        { id: 'dm', nome: 'Defesa Mágica (DM)', tipo: 'numero', max: 6, exemplo: '0' },
        { id: 'penalidade', nome: 'Penalidade', tipo: 'texto', max: 80, largo: true, exemplo: '−1q de movimento' }] },
      equipar: { nome: 'Equipado', campos: [
        { id: 'onde', nome: 'Onde vai', tipo: 'texto', max: 30, exemplo: 'pescoço', sugere: ['Cabeça', 'Pescoço', 'Mão', 'Dedo', 'Cintura', 'Costas', 'Pés'] },
        { id: 'passivo', nome: 'Enquanto equipado', tipo: 'texto', max: 160, largo: true }] },
      gasto: { nome: 'Para usar', campos: [
        { id: 'usos', nome: 'Usos até acabar', tipo: 'numero', max: 99, exemplo: 'sem fim' },
        { id: 'acao', nome: 'Gasta', tipo: 'lista', ops: combate.acoes, inicial: 'acao' }] },
      custo: { ...blocos.custo, campos: [blocos.custo.campos[0], { ...blocos.custo.campos[1], ops: itens.custos }] },
      alcance: blocos.alcance,
      acerto: acertoLivre(blocos.acerto),
      dano: { ...blocos.dano, campos: blocos.dano.campos.map((c) => (c.id === 'tipo' ? { ...c, inicial: 'fisico' } : c.id === 'elemento' ? { ...c, exemplo: 'corte' } : c)) },
      efeitos: blocos.efeitos, muda: blocos.muda,
      texto: { nome: 'Texto', fixo: true, campos: [
        { id: 'efeito', nome: 'Efeito', dica: 'A regra que os outros blocos não dizem.', tipo: 'area', alto: 2 },
        { id: 'texto', nome: 'Descrição', dica: 'Aparência e história. Não é regra.', tipo: 'area' }] },
      mesa: blocos.mesa, imagem: blocos.imagem
    },
    moldes: {
      arma_cc: ['empunhar', 'alcance', 'acerto', 'dano', 'texto'], arma_dist: ['empunhar', 'alcance', 'acerto', 'dano', 'texto'],
      armadura: ['defesa', 'texto'], escudo: ['empunhar', 'defesa', 'texto'], acessorio: ['equipar', 'texto'],
      consumivel: ['gasto', 'alcance', 'acerto', 'dano', 'texto'], ferramenta: ['gasto', 'texto'], material: ['texto'], tesouro: ['texto']
    },
    partida: {
      arma_cc: { acerto: { atributo: 'Força' } },
      arma_dist: { acerto: { atributo: 'Destreza' }, alcance: { alcance: 10 }, empunhar: { maos: 'Duas mãos' } },
      consumivel: { gasto: { usos: 1 }, acerto: { uso: 'efeito', alvos: 'proprio' }, alcance: { alcance: 0 }, dano: { tipo: 'cura' } }
    },
    filtros: [{ id: 'tipo', nome: 'Tipo', ops: itens.tipos }, { id: 'raridade', nome: 'Raridade', ops: Object.keys(itens.raridades) }],
    /* Escolher a arma põe os números dela nos blocos; dali em diante são da pessoa. */
    mudou(v, bloco, campo) {
      const a = bloco === 'base' && campo === 'arma' && armas[v.base.arma];
      if (!a) return false;
      if (v.base.tipo !== a.tipo) { const antes = v.base.tipo; v.base.tipo = a.tipo; ArcanoBlocos.trocarTipo(item, v, antes); }
      v.empunhar = { maos: a.maos, municao: a.municao || '', recarga: a.recarga || '' };
      v.alcance = { alcance: a.alcance, forma: 'alvo', tamanho: 1, largura: 1 };
      v.acerto = { uso: 'ataque', atributo: a.atributo, alvos: 'inimigos' };
      v.dano = [{ dados: a.dano, bonus: '', tipo: 'fisico', elemento: a.elemento }];
      v.blocos = Object.keys(item.blocos).filter((id) => v.blocos.includes(id) || ['empunhar', 'alcance', 'acerto', 'dano'].includes(id));
      return true;
    },
    carta(v) {
      const u = usa(v), b = v.base, luta = u.tem('acerto') && v.acerto.uso !== 'nenhum', a = luta && armaDe(v), frase = luta ? [regra(v), a && passivaTxt(a)].filter(Boolean).join(' ') : '';
      const nums = [
        u.tem('defesa') && nivelDe('DF', v.defesa.df), u.tem('defesa') && nivelDe('DM', v.defesa.dm), ...(luta ? numeros(v) : []),
        luta && v.acerto.uso === 'ataque' && atributoDe(v) && [atributoDe(v).slice(0, 3).toUpperCase(), 'atributo'],
        u.tem('gasto') && n(v.gasto.usos) && [n(v.gasto.usos), n(v.gasto.usos) === 1 ? 'uso' : 'usos']].filter(Boolean);
      if (!nums.length && b.valor) nums.push([b.valor, 'valor']);
      const texto = semNada(v.texto.efeito) ? '' : v.texto.efeito.trim();
      return { nome: b.nome.trim(), img: u.tem('imagem') ? v.imagem.url : '', cor: itens.raridades[b.raridade] || 'var(--osso-2)', numeros: nums.slice(0, 3),
        frase: frase || texto || (u.tem('equipar') ? v.equipar.passivo : ''), desenho: ArcanoGrid.mini(areaDe(v)) };
    },
    marcas: (v) => [armaDe(v)?.nome || itens.tipos[v.base.tipo], v.base.raridade, v.base.peso, v.base.valor].filter(Boolean),
    partes(v) {
      const u = usa(v), frase = item.carta(v).frase, dif = (t) => (String(t || '').trim() === frase ? '' : t);
      const fatos = [
        ...(u.tem('empunhar') ? [['Mãos', v.empunhar.maos], ['Munição', v.empunhar.municao], ['Recarga', v.empunhar.recarga]] : []),
        ...(u.tem('equipar') ? [['Onde vai', v.equipar.onde], ['Enquanto equipado', dif(v.equipar.passivo)]] : []),
        ...(u.tem('defesa') ? [['Penalidade', v.defesa.penalidade]] : []),
        ...(u.tem('custo') && n(v.custo.valor) ? [['Custo', `${n(v.custo.valor)} ${v.custo.unidade}`]] : []),
        ...(u.tem('gasto') ? [['Usos', v.gasto.usos && String(v.gasto.usos)], ['Para usar', v.gasto.acao !== 'acao' && combate.acoes[v.gasto.acao]]] : []),
        ['De onde vem', v.base.origem]].filter(([, x]) => x);
      return [
        { titulo: 'No grid', desenho: ArcanoGrid.vivo(areaDe(v)) },
        ...(armaDe(v) ? [{ titulo: armaDe(v).passiva, texto: `${armaDe(v).regra[0].toUpperCase()}${armaDe(v).regra.slice(1)}. O mapa faz isso sozinho.` }] : []),
        { titulo: 'Efeito', texto: semNada(v.texto.efeito) ? '' : dif(v.texto.efeito) },
        { titulo: 'Detalhes', itens: fatos.map(([nome, texto]) => ({ nome, texto })) },
        { titulo: 'Descrição', texto: v.texto.texto },
        { titulo: 'Por conta do Mestre', texto: u.tem('mesa') ? v.mesa.nota : '' }];
    },
    /* lido: { combate, tipo, campo(nome) } — tipo e campo já entendem os cadastros antigos. */
    ler(e, lido) {
      const v = ArcanoBlocos.novo(item, lido.tipo), f = (k) => String(lido.campo(k) ?? '').trim(), c = lido.combate;
      Object.assign(v.base, { nome: e.title || '', raridade: f('Raridade') || 'Comum', valor: f('Valor'), peso: f('Peso'), origem: f('Origem') });
      v.empunhar = { maos: f('Maos'), municao: f('Municao'), recarga: f('Recarga') };
      v.defesa = { df: f('DF'), dm: f('DM'), penalidade: f('Penalidade') };
      v.equipar = { onde: f('Slot'), passivo: f('Efeito passivo') };
      v.gasto = { usos: f('Usos'), acao: c?.acao || 'acao' };
      v.texto = { efeito: f('Efeito') || (f('Efeito passivo') || f('Descricao') ? '' : e.summary || ''), texto: f('Descricao') };
      if (c?.custo) v.custo = { ...c.custo };
      v.base.arma = c?.arma || '';
      v.imagem.url = e.image || '';
      const cheio = lerCombate(v, c), algum = (b) => Object.values(v[b]).some(Boolean);
      Object.assign(cheio, { custo: c?.custo, empunhar: algum('empunhar'), defesa: algum('defesa'), equipar: algum('equipar'), gasto: v.gasto.usos || v.gasto.acao !== 'acao', imagem: e.image });
      v.blocos = ativos(item, v, cheio);
      return v;
    },
    gravar(v) {
      const u = usa(v), t = (b, k) => (u.tem(b) && String(v[b][k] ?? '').trim()) || undefined, b = v.base;
      const fields = {
        Raridade: b.raridade || undefined, Valor: b.valor.trim() || undefined, Peso: b.peso || undefined, Origem: b.origem.trim() || undefined,
        Maos: t('empunhar', 'maos'), Municao: t('empunhar', 'municao'), Recarga: t('empunhar', 'recarga'),
        DF: t('defesa', 'df'), DM: t('defesa', 'dm'), Penalidade: t('defesa', 'penalidade'),
        Slot: t('equipar', 'onde'), 'Efeito passivo': t('equipar', 'passivo'), Usos: t('gasto', 'usos'),
        Efeito: t('texto', 'efeito'), Descricao: t('texto', 'texto'),
        Combate: { ...combateDe(v), arma: armaDe(v) ? b.arma : '', acao: u.tem('gasto') ? v.gasto.acao : 'acao', custo: u.tem('custo') ? v.custo : null }
      };
      return { title: b.nome.trim(), subtype: b.tipo, summary: (fields.Efeito || fields['Efeito passivo'] || fields.Descricao || '').slice(0, 200),
        bodyHtml: fields.Descricao ? `<p>${ArcanoBlocos.esc(fields.Descricao)}</p>` : '', fields };
    }
  };

  window.ArcanoSistemas.arcano = { combate, magias, itens, criaturas, racas, historias,
    /* Cada parte do livro e o painel dela. */
    partes: { Magias: magia, Itens: item, Bestiario: criatura, Racas: raca, Historias: historia, Eras: era,
      Sistemas: texto('regra', 'a', 'regras'), Deuses: texto('deus', 'o', 'deuses'), Culturas: texto('cultura', 'a', 'culturas'), Faccoes: texto('facção', 'a', 'facções'),
      Cenarios: texto('cenário', 'o', 'cenários'), Paises: texto('país', 'o', 'países'), Biomas: texto('bioma', 'o', 'biomas'), Mapa: texto('mapa', 'o', 'mapas'), Campanhas: texto('campanha', 'a', 'campanhas') } };
})();

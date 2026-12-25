/* Só para teste: a mesma tela de criar magia com a forma de outros três sistemas.
   Não entra no site e não traz conteúdo deles: só os nomes dos campos, com magias inventadas. */
(() => {
  const nome = { id: 'nome', nome: 'Nome', tipo: 'texto', pede: true, largo: true };
  const texto = { nome: 'Descrição', fixo: true, campos: [{ id: 'texto', nome: 'O que acontece', tipo: 'area' }] };
  const dano = (tipos, mais = []) => ({ nome: 'Dano ou cura', linhas: 'Dano ou cura', campos: [
    { id: 'dados', nome: 'Dados', tipo: 'dados', exemplo: '3d6' }, { id: 'tipo', nome: 'Tipo', tipo: 'lista', ops: tipos, inicial: tipos[0] }, ...mais] });
  const resiste = (nomeTeste, testes, sePassa) => ({ nome: 'Resistência', campos: [
    { id: 'teste', nome: nomeTeste, tipo: 'lista', ops: testes, inicial: testes[0] }, { id: 'passa', nome: 'Se passar', tipo: 'lista', ops: sePassa, inicial: sePassa[0] }] });
  const alcance = (ops) => ({ nome: 'Alcance e alvo', campos: [
    { id: 'alcance', nome: 'Alcance', tipo: 'lista', ops, inicial: ops[1] }, { id: 'alvo', nome: 'Alvo ou área', tipo: 'texto', exemplo: 'Uma criatura' }] });
  const tempo = (acoes, duracoes) => ({ nome: 'Tempo', campos: [
    { id: 'acao', nome: 'Execução', tipo: 'lista', ops: acoes, inicial: acoes[0] }, { id: 'duracao', nome: 'Duração', tipo: 'lista', ops: duracoes, inicial: duracoes[0] }] });
  const versoes = (nomeBloco, custo) => ({ nome: nomeBloco, linhas: nomeBloco, campos: [
    { id: 'custo', nome: custo, tipo: 'texto' }, { id: 'muda', nome: 'O que muda', tipo: 'texto', largo: true }] });
  const parte = (blocos, numero) => ({
    nome: 'magia', blocos, moldes: { '': Object.keys(blocos).filter((id) => id !== 'base') },
    carta: (v) => ({ nome: v.base.nome, img: '', numeros: [numero(v), v.dano[0].dados && [v.dano[0].dados, v.dano[0].tipo], v.alcance && [v.alcance.alcance, 'alcance']].filter(Boolean),
      frase: `${v.resiste.teste}: ${v.resiste.passa.toLowerCase()}.` })
  });
  window.ArcanoSistemas.exemplos = {
    'D&D': parte({
      base: { nome: 'O que é', campos: [nome, { id: 'nivel', nome: 'Nível', tipo: 'opcoes', ops: ['Truque', '1º', '2º', '3º', '4º', '5º', '6º', '7º', '8º', '9º'], inicial: '1º' },
        { id: 'escola', nome: 'Escola', tipo: 'lista', ops: ['Evocação', 'Abjuração', 'Ilusão'], inicial: 'Evocação' }] },
      alcance: alcance(['Toque', '18 m', '36 m']), resiste: resiste('Salvaguarda', ['Destreza', 'Constituição', 'Sabedoria'], ['Metade', 'Nada']),
      dano: dano(['Fogo', 'Frio', 'Cura']), tempo: tempo(['1 ação', 'Ação bônus', 'Reação'], ['Instantânea', 'Concentração, 1 minuto']),
      versoes: versoes('Em nível maior', 'Nível do espaço'), texto
    }, (v) => [v.base.nivel, 'nível']),
    Tormenta: parte({
      base: { nome: 'O que é', campos: [nome, { id: 'circulo', nome: 'Círculo', tipo: 'opcoes', ops: ['1º', '2º', '3º', '4º', '5º'], inicial: '1º' },
        { id: 'fonte', nome: 'Fonte', tipo: 'opcoes', ops: ['Arcana', 'Divina', 'Universal'], inicial: 'Arcana' }] },
      custo: { nome: 'Custo', campos: [{ id: 'pm', nome: 'PM', tipo: 'numero', inicial: 1 }] },
      alcance: alcance(['Toque', 'Curto', 'Médio', 'Longo']), resiste: resiste('Teste', ['Fortitude', 'Reflexos', 'Vontade'], ['Reduz à metade', 'Anula', 'Parcial']),
      dano: dano(['Fogo', 'Essência', 'Cura']), tempo: tempo(['Padrão', 'Movimento', 'Completa'], ['Instantânea', 'Cena', 'Sustentada']),
      versoes: versoes('Aprimoramento', 'Mais PM'), texto
    }, (v) => [`${v.custo.pm} PM`, 'custo']),
    Ordem: parte({
      base: { nome: 'O que é', campos: [nome, { id: 'elemento', nome: 'Elemento', tipo: 'opcoes', ops: ['Sangue', 'Morte', 'Energia', 'Conhecimento', 'Medo'], inicial: 'Energia' },
        { id: 'circulo', nome: 'Círculo', tipo: 'opcoes', ops: ['1º', '2º', '3º', '4º'], inicial: '1º' }] },
      custo: { nome: 'Custo', campos: [{ id: 'pe', nome: 'PE', tipo: 'numero', inicial: 1 }] },
      alcance: alcance(['Toque', 'Curto', 'Médio']), resiste: resiste('Teste', ['Fortitude', 'Reflexos', 'Vontade'], ['Reduz à metade', 'Anula', 'Parcial']),
      dano: dano(['Energia', 'Sangue', 'Cura']), tempo: tempo(['Padrão', 'Completa'], ['Instantânea', 'Cena', 'Sustentada']),
      versoes: versoes('Forma mais forte', 'Mais PE'), texto
    }, (v) => [`${v.custo.pe} PE`, 'custo'])
  };
})();

// O livro em blocos: criar, editar, listar e ler, com o banco de mentira.
const path = require('path');
const { test, expect } = require('@playwright/test');
const { isolar } = require('../apoio/mesa.js');

// Mestre com acesso ao livro; extra são histórias a mais no banco de mentira.
const abrir = async (page, rota, papel = 'mestre', extra = []) => {
  await isolar(page, papel);
  await page.addInitScript(([tier, e]) => { window.__TIER = tier; window.__EXTRA = e; }, [papel === 'mestre' ? 'platina' : 'bronze', extra]);
  await page.goto(`/index.html?skipIntro#/${rota}`);
  await page.waitForSelector('[data-oficina][data-bound], [data-acervo][data-bound], .estante');
};
const salvo = (page, titulo) => page.evaluate((t) => structuredClone([...window.__db.stories, ...window.__db.mesa_codex].filter((e) => e.title === t).at(-1)), titulo);
const campo = (page, chave) => page.locator(`[data-c="${chave}"]`);
const opcao = (page, chave, valor) => page.click(`[data-c="${chave}"] [data-op="${valor}"]`);
const largura = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function base(page, nome, afinidade = 'Elemental') {
  await campo(page, 'base.nome').fill(nome);
  await opcao(page, 'base.afinidade', afinidade);
  await campo(page, 'base.classificacao').selectOption('Ancestral');
  await campo(page, 'base.controle').selectOption('Refinada');
  await campo(page, 'base.uso').selectOption('Instinto');
}

test('criar magia: a carta acompanha e o mapa recebe tudo', async ({ page }) => {
  await abrir(page, 'Magias/criar');
  await page.waitForSelector('[data-oficina]');
  await page.click('.oficina__lado [type=submit]');
  await expect(page.locator('.oficina__lado [data-erro]')).toContainText('Falta: Nome, Afinidade');
  await base(page, 'Brasa Longa');
  await campo(page, 'custo.valor').fill('5');
  await campo(page, 'alcance.alcance').fill('10');
  await expect(campo(page, 'alcance.tamanho')).toHaveCount(0);
  await campo(page, 'alcance.forma').selectOption('raio');
  await campo(page, 'alcance.tamanho').fill('2');
  await campo(page, 'dano.0.dados').fill('4d');
  await campo(page, 'dano.0.elemento').fill('fogo');
  await page.click('[data-mais-linha="dano"]');
  await campo(page, 'dano.1.dados').fill('1d6');
  await campo(page, 'dano.1.tipo').selectOption('fisico');
  await page.click('[data-poe="efeitos"]');
  await campo(page, 'efeitos.0.nome').selectOption('Queimadura');
  await campo(page, 'efeitos.0.nivel').selectOption('I');
  await campo(page, 'efeitos.0.turnos').fill('2');
  await campo(page, 'texto.texto').fill('Uma brasa que não apaga.');
  await page.click('.oficina__lado [type=submit]');
  await expect(page.locator('.oficina__lado [data-erro]')).toContainText('3d6');
  await campo(page, 'dano.0.dados').fill('4d6');
  await expect(page.locator('.oficina__lado .carta__regra p')).toHaveText('Ataque de Sabedoria contra a DA em raio de 2q, a até 10q. Causa 4d6 mágico de fogo e 1d6 físico. Deixa Queimadura I por 2 turnos.');
  await page.click('.oficina__lado [type=submit]');
  await expect(page.locator('.folha h1')).toHaveText('Brasa Longa');
  const { fields: f, subtype } = await salvo(page, 'Brasa Longa');
  expect(subtype).toBe('ativa');
  expect(f).toMatchObject({ Custo: '5', CustoUnidade: 'MP', Alcance: '10', AreaLargura: '5', AreaAltura: '5', Afinidade: 'Elemental', 'Forma de Uso': 'Instinto', 'Descrição': 'Uma brasa que não apaga.' });
  expect(f.Combate).toMatchObject({ uso: 'ataque', alcance: 10, forma: 'raio', tamanho: 2, custo: null, efeitos: [{ nome: 'Queimadura', nivel: 'I', turnos: 2 }] });
  expect(f.Combate.dano).toHaveLength(2);
  expect(f.Escopos.map((s) => s.tipo)).toEqual(['Dano', 'Controle']);
  expect(page.erros).toEqual([]);
});

test('trocar o tipo muda os blocos sem perder o que foi escrito', async ({ page }) => {
  await abrir(page, 'Magias/criar');
  await base(page, 'Pele de Pedra', 'Druídico');
  await campo(page, 'custo.valor').fill('3');
  await opcao(page, 'base.tipo', 'passiva');
  await expect(campo(page, 'gatilho.condicao')).toHaveValue('Sempre ativa');
  await expect(campo(page, 'custo.valor')).toHaveValue('3');
  await expect(page.locator('[data-bloco="dano"], [data-bloco="tempo"]')).toHaveCount(0);
  await expect(campo(page, 'base.nome')).toHaveValue('Pele de Pedra');
  await campo(page, 'muda.0.stat').selectOption('DA');
  await campo(page, 'muda.0.valor').fill('2');
  await campo(page, 'texto.texto').fill('A pele endurece.');
  await page.click('[data-tira="custo"]');
  await page.click('[data-poe="custo"]');
  await expect(campo(page, 'custo.valor')).toHaveValue('3');
  await page.click('.oficina__lado [type=submit]');
  await expect(page.locator('.folha__frase')).toHaveText('Sempre ativa. Vale para quem usa. +2 em DA.');
  const { fields: f } = await salvo(page, 'Pele de Pedra');
  expect(f).toMatchObject({ 'Efeito Contínuo': 'A pele endurece.', 'Condição de Ativação': 'Sempre ativa', Custo: '3' });
  expect(f.Combate).toMatchObject({ uso: 'efeito', alvos: 'proprio', alcance: 0, mods: [{ stat: 'DA', valor: 2, turnos: 0 }] });
});

test('editar magia antiga guarda o que o painel não mostra', async ({ page }) => {
  const antigos = { Afinidade: 'Elemental', Alcance: '4', AreaLargura: '3', AreaAltura: '5', Custo: '10', CustoUnidade: 'HP', 'Descrição': 'Atravessa o ar em silêncio.', 'Duração': '2 turnos',
    'Classificação Arcana': 'Técnica', 'Grau de Controle': 'Moldada', 'Forma de Uso': 'Técnica', 'Era de origem': 'Primeira', Escopos: [{ tipo: 'Dano', detalhe: '2d6 de fogo, dobra em alvo molhado. Aplica Queimadura II.' }],
    'Efeitos Adicionais': [{ title: 'Eco', text: 'Repete no turno seguinte.', symbol: '☽', color: '#a78bfa', type: 'Gatilho', duration: '1 turno' }], 'Efeito Adicional': 'Repete no turno seguinte.' };
  await abrir(page, 'Magias/velha/editar', 'mestre', [{ id: 'velha', tab: 'Magias', title: 'Velha', summary: '', subtype: 'ativa', tags: [], created_at: new Date(0).toISOString(), fields: antigos }]);
  await expect(campo(page, 'escopos.0.detalhe')).toHaveValue(antigos.Escopos[0].detalhe);
  await expect(campo(page, 'notas.0.title')).toHaveValue('Eco');
  await expect(campo(page, 'dano.0.dados')).toHaveValue('2d6');
  await expect(campo(page, 'efeitos.0.nome')).toHaveValue('Queimadura');
  await expect(campo(page, 'efeitos.1.nome')).toHaveCount(0);
  await campo(page, 'texto.texto').fill('Texto novo.');
  await page.click('.oficina__lado [type=submit]');
  await page.waitForSelector('.folha');
  const { fields: f } = await salvo(page, 'Velha');
  const { 'Descrição': d, Combate, ...resto } = f, { 'Descrição': _, ...esperado } = antigos;
  expect(d).toBe('Texto novo.');
  resto.Escopos = resto.Escopos.filter((s) => !s.auto); // o painel só acrescenta o resumo dele
  expect(resto).toEqual(esperado);
  expect(Combate.dano[0].dados).toBe('2d6');
});

test('a mesa usa o mesmo painel', async ({ page }) => {
  const mesa = 'Mesas/11111111-1111-1111-1111-111111111111/magias';
  await abrir(page, `${mesa}/criar`);
  await base(page, 'Sopro da Mesa');
  await campo(page, 'texto.texto').fill('Só desta campanha.');
  await page.click('.oficina__lado [type=submit]');
  await expect.poll(() => salvo(page, 'Sopro da Mesa').then((e) => e?.kind)).toBe('magia');
  expect(page.url()).toContain(mesa);
  expect(page.erros).toEqual([]);
});

test('lista: busca, filtro e volta', async ({ page }) => {
  await abrir(page, 'Magias', 'jogador');
  await expect(page.locator('.acervo__peca:visible')).toHaveCount(3);
  await expect(page.locator('.acervo__topo .bt--lacre')).toHaveCount(0);
  await page.fill('[data-acha]', 'cura');
  const n = await page.locator('.acervo__peca:visible').count();
  expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(3);
  await page.locator('.acervo__peca:visible').first().click();
  await page.waitForSelector('.folha');
  await page.click('.folha__topo > .bt');
  await expect(page.locator('[data-acha]')).toHaveValue('cura');
  await page.fill('[data-acha]', 'zzz');
  await page.click('[data-limpa]');
  await expect(page.locator('.acervo__peca:visible')).toHaveCount(3);
});

test('no celular: cabe na tela, carta abre e botão de salvar sempre à mão', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, 'Magias/criar');
  await campo(page, 'base.nome').fill('Um Nome Bem Comprido Para Testar');
  expect(await largura(page)).toBeLessThanOrEqual(0);
  await expect(page.locator('.oficina__pe [type=submit]')).toBeInViewport();
  await page.click('[data-ver-carta]');
  await expect(page.locator('.oficina__lado .carta')).toBeInViewport();
  await page.click('[data-ver-carta]');
  await expect(page.locator('.oficina__lado')).toBeHidden();
  await page.click('.oficina__pe [type=submit]');
  await expect(page.locator('.oficina__pe [data-erro]')).toBeVisible();
  for (const r of ['Magias', 'Magias/mag1']) { await page.goto(`/index.html?skipIntro#/${r}`); await page.waitForSelector('.acervo, .folha'); expect(await largura(page)).toBeLessThanOrEqual(0); }
});

for (const sistema of ['D&D', 'Tormenta', 'Ordem']) {
  test(`o mesmo painel serve para ${sistema}`, async ({ page }) => {
    await abrir(page, 'Livros');
    await page.waitForSelector('.estante');
    await page.addScriptTag({ path: path.join(__dirname, '..', 'apoio', 'sistemas-exemplo.js') });
    await page.evaluate((s) => {
      const def = ArcanoSistemas.exemplos[s], valor = ArcanoBlocos.novo(def), alvo = document.querySelector('.estante');
      alvo.outerHTML = ArcanoBlocos.form({ def, valor, titulo: `Nova magia de ${s}`, voltar: '#/Livros', voltarNome: 'Magias' });
      ArcanoBlocos.ligar(document.querySelector('[data-oficina]'), { def, valor, salvar: async (v) => { window.__salvo = v; } });
    }, sistema);
    await campo(page, 'base.nome').fill('Vento de Vidro');
    await campo(page, 'dano.0.dados').fill('3d8');
    await campo(page, 'versoes.0.muda').fill('+1d8 de dano');
    await expect(page.locator('.oficina__lado .carta__nums b')).toHaveCount(3);
    await page.click('.oficina__lado [type=submit]');
    const v = await page.waitForFunction(() => window.__salvo).then((h) => h.jsonValue());
    expect(v).toMatchObject({ base: { nome: 'Vento de Vidro' }, dano: [{ dados: '3d8' }], versoes: [{ muda: '+1d8 de dano' }] });
    expect(page.erros).toEqual([]);
  });
}

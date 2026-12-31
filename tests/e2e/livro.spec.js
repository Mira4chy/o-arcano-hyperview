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
/* Lê o arquivo sem baixar de verdade: baixar um blob derruba esta versão do Playwright com o Edge. */
const baixar = async (page) => {
  await page.evaluate(() => {
    URL.createObjectURL = (b) => { b.text().then((t) => { window.__arquivo = t; }); return 'blob:teste'; };
    HTMLAnchorElement.prototype.click = function () { window.__nome = this.download; };
  });
  await page.click('[data-baixa]');
  const texto = await page.waitForFunction(() => window.__arquivo).then((h) => h.jsonValue());
  expect(await page.evaluate(() => window.__nome)).toMatch(/\.json$/);
  return JSON.parse(texto);
};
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

test('JSON: exporta com o guia, confere, importa nova e mudança, e recusa erro', async ({ page }) => {
  await abrir(page, 'Magias');
  await page.click('[data-json="exportar"]');
  const d = await baixar(page);
  expect(d).toMatchObject({ formato: 'arcano-livro', parte: 'Magias' });
  expect(d.entradas).toHaveLength(3);
  expect(d.guia.blocos.dano.campos[0].dados).toContain('3d6');
  await page.click('[data-fecha]');
  const completa = { afinidade: 'elemental', classificacao: 'Ancestral', controle: 'Refinada', uso: 'Instinto' };
  const raio = d.entradas.find((x) => x.id === 'mag1');
  const entradas = [
    { id: 'mag1', base: completa, dano: [{ ...raio.dano[0], dados: '5d6' }], texto: { texto: 'Cai do céu.' } },
    { base: { nome: 'Gelo Fino', tipo: 'Ativa', ...completa }, custo: { valor: 3 }, dano: [{ dados: '2d6', elemento: 'gelo' }], texto: { texto: 'Congela.' }, inventado: 1 },
    { base: { nome: 'Quebrada', tipo: 'ativa', ...completa, afinidade: 'Fogo' }, texto: { texto: 'x' } }];
  await page.click('[data-json="importar"]');
  await page.fill('[data-texto]', '```json\n' + JSON.stringify({ parte: 'Magias', entradas }) + '\n```');
  await page.click('[data-le]');
  await expect(page.locator('[data-estado]')).toHaveText(['Muda', 'Cria', 'Com erro']);
  await expect(page.locator('.janela__lista')).toContainText('"Fogo" não existe');
  await expect(page.locator('.janela__lista')).toContainText('"inventado" não existe');
  await page.click('[data-importa]');
  await expect(page.locator('.janela [role=status]')).toHaveText('2 de 2 importadas.');
  const nova = await salvo(page, 'Gelo Fino'), mudou = await salvo(page, 'Raio');
  expect(nova.fields).toMatchObject({ Custo: '3', Afinidade: 'Elemental', Combate: { dano: [{ dados: '2d6', elemento: 'gelo' }] } });
  expect(mudou.id).toBe('mag1');
  expect(mudou.fields).toMatchObject({ Custo: '5', 'Descrição': 'Cai do céu.', Combate: { alcance: 30, dano: [{ dados: '5d6' }] } });
  expect(await salvo(page, 'Quebrada')).toBeUndefined();
  await page.click('[data-fecha]');
  await expect(page.locator('.acervo__peca')).toHaveCount(4);
  await page.click('[data-json="importar"]');
  await page.fill('[data-texto]', '{"parte":"Itens","entradas":[{}]}');
  await page.click('[data-le]');
  await expect(page.locator('.janela [role=alert]')).toContainText('Este arquivo é de Itens');
  expect(page.erros).toEqual([]);
});

test('JSON: só Platina vê os botões', async ({ page }) => {
  await abrir(page, 'Magias', 'jogador');
  await expect(page.locator('[data-json]')).toHaveCount(0);
});

const MESA = 'Mesas/11111111-1111-1111-1111-111111111111';
const salvar = (page) => page.click('.oficina__lado [type=submit]');
const linha = (page, bloco) => page.click(`[data-mais-linha="${bloco}"]`);

test('criar item: arma com dano chega ao mapa', async ({ page }) => {
  await abrir(page, 'Itens/criar');
  await campo(page, 'base.nome').fill('Foice de Sal');
  await campo(page, 'dano.0.dados').fill('2d8');
  await expect(page.locator('.oficina__lado .carta')).toContainText('2d8');
  await salvar(page);
  await page.waitForSelector('.folha');
  expect((await salvo(page, 'Foice de Sal')).fields.Combate.dano[0]).toMatchObject({ dados: '2d8' });
  expect(page.erros).toEqual([]);
});

test('criar criatura: habilidade própria, magia do livro, vida e texto', async ({ page }) => {
  await abrir(page, 'Bestiario/criar');
  await campo(page, 'base.nome').fill('Garça de Vidro');
  await campo(page, 'atributos.Destreza').fill('4');
  await campo(page, 'vida.0.hp').fill('90');
  await campo(page, 'defesa.df').fill('2');
  await linha(page, 'habilidades');
  await campo(page, 'habilidades.0.base.nome').fill('Bico');
  await campo(page, 'habilidades.0.acerto.atributo').selectOption('Destreza');
  await campo(page, 'habilidades.0.dano.0.dados').fill('3d6');
  await linha(page, 'habilidades');
  await campo(page, 'habilidades.1.base.magia').selectOption('mag1');
  await page.fill('#rtEditor', 'Vive em lagos parados.');
  await salvar(page);
  await expect(page.locator('.oficina__lado .oficina__erro')).toContainText('DA'); // falta dizer de onde vem a DA
  await campo(page, 'atributos.da').selectOption('Destreza');
  await salvar(page);
  await expect(page.locator('.folha')).toContainText('Vive em lagos parados.');
  const c = await salvo(page, 'Garça de Vidro');
  expect(c.fields).toMatchObject({ 'DA Base': 'Destreza', DF: '2', PartesHP: [{ name: 'Corpo', hp: '90' }], Atributos: { Destreza: 18, 'Força': 10 } });
  expect(c.fields.Habilidades[0]).toMatchObject({ source: 'custom', name: 'Bico', kind: 'Ativa', combat: { uso: 'ataque', atributo: 'Destreza', dano: [{ dados: '3d6' }] } });
  expect(c.fields.Habilidades[1]).toMatchObject({ source: 'magic', refId: 'mag1', name: 'Raio' });
  expect(page.erros).toEqual([]);
});

test('editar criatura antiga sem mexer não muda nada', async ({ page }) => {
  await abrir(page, 'Bestiario/besta1/editar');
  const antes = await salvo(page, 'Dragao');
  await campo(page, 'atributos.da').selectOption('Força'); // o painel pede; a antiga não dizia
  await salvar(page);
  await page.waitForSelector('.folha');
  const depois = await salvo(page, 'Dragao');
  expect(depois.fields.Habilidades).toEqual(antes.fields.Habilidades);
  expect(depois.fields).toMatchObject({ PartesHP: antes.fields.PartesHP, Atributos: antes.fields.Atributos });
});

test('raça: o bônus chega à ficha; número repetido por escrito não se perde', async ({ page }) => {
  await abrir(page, 'Racas/antiga/editar', 'mestre', [{ id: 'antiga', tab: 'Racas', title: 'Antiga', fields: { Modificador: '+1 SAB', 'Cabeça': '57', Passivas: ['Respira na água'] } }]);
  await salvar(page);
  await page.waitForSelector('.folha');
  let f = (await salvo(page, 'Antiga')).fields;
  expect(f).toMatchObject({ Modificador: '+1 SAB', Anatomia: [{ name: 'Cabeça', hp: '57' }], Aptidoes: [{ name: 'Respira na água', kind: 'Passiva' }] });
  await page.click('.folha__acoes a');
  await campo(page, 'ficha.Sabedoria').fill('2');
  await salvar(page);
  await expect.poll(async () => (await salvo(page, 'Antiga')).fields.Modificador).toBe('+2 Sabedoria');
  expect(page.erros).toEqual([]);
});

const ERA = { id: 'era1', tab: 'Eras', title: 'Primeira', fields: { Ordem: 1, 'Início': '0', Fim: '100', Cor: '#a78bfa' } };
test('história: pede a era, guarda o lugar no tempo e aparece na linha do tempo', async ({ page }) => {
  await abrir(page, 'Historias/criar', 'mestre', [ERA]);
  await campo(page, 'base.nome').fill('A Queda');
  await page.fill('#rtEditor', 'Tudo caiu.');
  await salvar(page);
  await expect(page.locator('.oficina__lado .oficina__erro')).toContainText('Era');
  await campo(page, 'base.era').selectOption('era1');
  await campo(page, 'base.posicao').fill('70');
  await salvar(page);
  await expect(page.locator('.folha--leitura h1')).toHaveText('A Queda');
  const h = await salvo(page, 'A Queda');
  expect(h.fields).toMatchObject({ Era: 'era1', Realidade: 'Cânone' });
  expect(Number(h.fields['Posição temporal'])).toBe(70);
  expect(h.body_html).toContain('Tudo caiu.');
  await page.goto('/index.html?skipIntro#/Eras');
  await expect(page.locator('[data-chronoscope]')).toBeVisible();
  expect(page.erros).toEqual([]);
});

test('NPC da mesa usa o painel da criatura', async ({ page }) => {
  await abrir(page, `${MESA}/npcs/npc1/editar`);
  await campo(page, 'base.instinto').fill('Guardar a ponte');
  await salvar(page);
  await expect(page.locator('.folha')).toContainText('Guardar a ponte');
  const n = await page.evaluate(() => window.__db.mesa_npcs[0]);
  expect(n.fields.Instinto).toBe('Guardar a ponte');
  expect(n.combat).toMatchObject({ cur: 3, conds: ['Sangrando'] });
  await page.click('[data-npc-visibility]');
  await expect.poll(() => page.evaluate(() => window.__db.mesa_npcs[0].visible)).toBe(false);
  expect(page.erros).toEqual([]);
});

test('JSON: mudar um campo não apaga o texto longo nem as habilidades', async ({ page }) => {
  const longa = { id: 'longa', tab: 'Bestiario', title: 'Longa', summary: '', image: '', tags: [], body_html: '<p>Texto <b>enorme</b>.</p>', fields: { Perigo: 'Letal', 'DA Base': 'Força', PartesHP: [{ name: 'Corpo', hp: '10' }], Habilidades: [{ source: 'custom', name: 'Coice', kind: 'Ativa', range: 'Linha 12q', effect: 'Empurra.', combat: null }] } };
  await abrir(page, 'Bestiario', 'mestre', [longa]);
  const antes = await salvo(page, 'Longa');
  await page.click('[data-json="exportar"]');
  const d = await baixar(page);
  const x = d.entradas.find((e) => e.id === 'longa');
  expect(JSON.stringify(x)).toContain('enorme');
  await page.click('[data-fecha]');
  /* O arquivo inteiro de volta, sem mexer, não muda nada. */
  await page.click('[data-json="importar"]');
  await page.fill('[data-texto]', JSON.stringify(d));
  await page.click('[data-le]');
  expect(new Set(await page.locator('[data-estado]').allTextContents())).toEqual(new Set(['Igual']));
  await page.click('[data-fecha]');
  await page.click('[data-json="importar"]');
  await page.fill('[data-texto]', JSON.stringify({ parte: 'Bestiario', entradas: [{ id: 'longa', base: { instinto: 'Correr' } }] }));
  await page.click('[data-le]');
  await expect(page.locator('[data-estado]')).toHaveText(['Muda']);
  await page.click('[data-importa]');
  await expect(page.locator('.janela [role=status]')).toHaveText('1 de 1 importadas.');
  const depois = await salvo(page, 'Longa');
  expect(depois.body_html).toBe(antes.body_html);
  expect(depois.fields.Habilidades).toEqual(antes.fields.Habilidades);
  expect(depois.fields.Instinto).toBe('Correr');
  expect(page.erros).toEqual([]);
});

test('JSON: criatura nova escrita por IA, com habilidade própria, magia do livro e texto limpo', async ({ page }) => {
  await abrir(page, 'Bestiario');
  await page.click('[data-json="importar"]');
  await page.fill('[data-texto]', JSON.stringify({ parte: 'Bestiario', entradas: [{
    base: { nome: 'Corvo de Giz', perigo: 'letal', especie: 'Ave' }, atributos: { Destreza: 5, da: 'Destreza' }, vida: [{ nome: 'Corpo', hp: 40 }], defesa: { df: 1, dm: 2 },
    habilidades: [{ base: { nome: 'Rasante', tipo: 'Ativa' }, acerto: { uso: 'ataque', atributo: 'Destreza' }, dano: [{ dados: '2d8', tipo: 'fisico' }] }, { base: { magia: 'Raio' } }],
    texto: { html: '<p>Risca o céu.</p><script>window.__mal = 1</script><img src=x onerror="window.__mal = 1">' } }] }));
  await page.click('[data-le]');
  await expect(page.locator('[data-estado]')).toHaveText(['Cria']);
  await page.click('[data-importa]');
  await expect(page.locator('.janela [role=status]')).toHaveText('1 de 1 importadas.');
  const c = await salvo(page, 'Corvo de Giz');
  expect(c.fields).toMatchObject({ Perigo: 'Letal', 'DA Base': 'Destreza', DM: '2', Atributos: { Destreza: 20 }, PartesHP: [{ name: 'Corpo', hp: '40' }] });
  expect(c.fields.Habilidades).toMatchObject([{ name: 'Rasante', combat: { uso: 'ataque', dano: [{ dados: '2d8', tipo: 'fisico' }] } }, { source: 'magic', refId: 'mag1', name: 'Raio' }]);
  expect(c.body_html).toContain('Risca o céu.');
  expect(c.body_html).not.toMatch(/script|onerror/);
  expect(await page.evaluate(() => window.__mal)).toBeUndefined();
  expect(page.erros).toEqual([]);
});

for (const parte of ['Racas', 'Bestiario', 'Sistemas', 'Historias', 'Itens']) test(`no celular, criar em ${parte} cabe na tela`, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await abrir(page, `${parte}/criar`);
  expect(await largura(page)).toBeLessThanOrEqual(0);
  expect(page.erros).toEqual([]);
});

test('Sistemas: imagem anexada no texto fica no texto e não troca a capa', async ({ page }) => {
  await abrir(page, 'Sistemas/nota/editar', 'mestre', [{ id: 'nota', tab: 'Sistemas', title: 'Nota', subtype: null, summary: 's', tags: [], fields: {}, image: 'https://exemplo.test/capa.webp', image_path: 'capa.webp', body_html: '<p>Texto.</p>', created_at: '2026-01-01' }]);
  await page.locator('#rtImageInput').setInputFiles('assets/images/armas/lanca.webp');
  await expect(page.locator('#rtEditor .rt-figure img')).toHaveCount(1);
  await page.click('.oficina__lado [type="submit"]');
  await expect(page.locator('.rt-content .rt-figure img, .folha .rt-figure img').first()).toBeAttached();
  const nota = await page.evaluate(() => window.__db.stories.find((x) => x.id === 'nota'));
  expect(nota.image).toBe('https://exemplo.test/capa.webp');
  expect(nota.body_html).toMatch(/<p>Texto\.<\/p>[\s\S]*<img[^>]+storage\/v1\/object\/public\/banners\/stories\/nota\/inline/);
  expect(page.erros).toEqual([]);
});

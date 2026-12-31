// @ts-check
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');

/* Exibir item: a carta do item aparece no chat da mesa para todos. */
const LIVRO = [
  { id: 'espada-x', tab: 'Itens', title: 'Espada de Teste', subtype: 'arma_cc', summary: 'Corta bem.', image: 'assets/images/itens/espada-de-ferro.webp', tags: [], fields: { Raridade: 'Raro', Combate: { v: 1, uso: 'ataque', acao: 'acao', arma: 'espada', atributo: 'Força', alvos: 'inimigos', alcance: 1, forma: 'alvo', dano: [{ dados: '4d6', tipo: 'fisico', elemento: 'corte' }] } } },
  { id: 'pedra-x', tab: 'Itens', title: 'Pedra de Teste', subtype: 'material', summary: 'Pesa.', image: '', tags: [], fields: { Raridade: 'Comum', Efeito: 'Pesa.' } }
];
const FICHA = [{ refId: 'pedra-x', name: 'Pedra de Teste', qty: 1 }, { refId: '', name: 'Carta <b>rasgada</b>', summary: 'Falta um pedaço.' }, { refId: 'espada-x', name: 'Espada de Teste', qty: 1, equipped: true }];

async function abrir(page, papel, ficha = FICHA) {
  await page.addInitScript(([livro, inv]) => {
    const t = setInterval(() => {
      if (!window.__db) return;
      clearInterval(t);
      window.__db.stories.push(...livro);
      window.__db.characters[0].inventory = inv;
    }, 0);
  }, [LIVRO, ficha]);
  return abrirMesa(page, papel);
}
const cartas = (page) => page.locator('.chat-msg--item');
test.afterEach(async ({ page }) => { expect(page.erros).toEqual([]); });

test('jogador exibe o item equipado: a carta entra no chat em nome do personagem', async ({ page }) => {
  await abrir(page, 'jogador');
  await page.getByRole('button', { name: 'Exibir item' }).click();
  const linhas = page.locator('[data-item-show]');
  await expect(linhas).toHaveCount(3); // só o que está na ficha: nada do livro
  await expect(linhas.first()).toContainText('Espada de Teste');
  await expect(linhas.first()).toContainText('equipado');
  await linhas.first().click();
  await expect(page.locator('#itemShow')).toHaveCount(0);
  const c = cartas(page);
  await expect(c).toHaveCount(1);
  await expect(c).toContainText('Lia exibiu um item');
  await expect(c.locator('.carta__nome')).toHaveText('Espada de Teste');
  await expect(c).toContainText('4d6');
  await expect(c.locator('.carta__arte img')).toHaveJSProperty('naturalWidth', 1000);
  await expect(c.getByRole('link', { name: 'abrir a página' })).toHaveAttribute('href', '#/Itens/espada-x');
  const row = await page.evaluate(() => window.__db.mesa_messages.at(-1));
  expect(row.kind).toBe('imagem'); // tipo que o banco já aceita
  expect(row.data.item.ref).toBe('espada-x');
});

test('item avulso aparece sem link e sem virar HTML', async ({ page }) => {
  await abrir(page, 'jogador');
  await page.getByRole('button', { name: 'Exibir item' }).click();
  await page.fill('[data-item-search]', 'rasgada');
  await expect(page.locator('[data-item-show]')).toHaveCount(1);
  await page.locator('[data-item-show]').click();
  await expect(cartas(page).locator('.carta__nome')).toHaveText('Carta <b>rasgada</b>');
  await expect(cartas(page)).toContainText('Falta um pedaço.');
  await expect(cartas(page).getByRole('link')).toHaveCount(0);
});

test('Mestre busca no livro e exibe; Esc fecha sem mandar nada', async ({ page }) => {
  await abrir(page, 'mestre');
  const abre = page.getByRole('button', { name: 'Exibir item' });
  await abre.click();
  await expect(page.locator('.imodal__grupo')).toHaveText(['Livro do Arcano']);
  await page.keyboard.press('Escape');
  await expect(page.locator('#itemShow')).toHaveCount(0);
  await expect(abre).toBeFocused();
  await expect(cartas(page)).toHaveCount(0);
  await abre.click();
  await page.fill('[data-item-search]', 'nada disso');
  await expect(page.locator('#itemShow')).toContainText('Nada encontrado.');
  await page.fill('[data-item-search]', 'pedra');
  await page.locator('[data-item-show]').click();
  await expect(cartas(page).locator('.carta__nome')).toHaveText('Pedra de Teste');
});

test('ficha sem itens avisa', async ({ page }) => {
  await abrir(page, 'jogador', []);
  await page.getByRole('button', { name: 'Exibir item' }).click();
  await expect(page.locator('#itemShow')).toContainText('Nenhum item na sua ficha ainda.');
});

test('carta de outra pessoa com dados estranhos não quebra o chat', async ({ page }) => {
  await abrir(page, 'mestre');
  await page.evaluate(() => {
    const m = { id: 'm-x', mesa_id: window.__db.mesa_members[0].mesa_id, user_id: window.__db.mesa_members[1].user_id, author: 'Jogador', kind: 'imagem', body: '', tone: 'normal', created_at: new Date().toISOString(), speaker: { type: 'character', id: 'char1', name: 'Lia' },
      data: { item: { nome: '<img src=x onerror=window.__furo=1>', img: 'x" onerror="window.__furo=1', raridade: 'red;x', numeros: 'nada', marcas: 7, frase: null } } };
    window.__db.mesa_messages.push(m); window.__emit('mesa_messages', 'INSERT', m);
  });
  await expect(cartas(page)).toHaveCount(1);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__furo)).toBeUndefined();
});

for (const [nome, viewport] of [['celular', { width: 360, height: 740 }], ['computador', { width: 1440, height: 900 }]]) {
  test(`${nome}: botão, janela e carta cabem na tela`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await abrir(page, 'jogador');
    const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const envia = await page.getByRole('button', { name: 'Enviar', exact: true }).boundingBox();
    expect(envia.x + envia.width).toBeLessThanOrEqual(viewport.width);
    expect((await page.locator('#mesaChatForm textarea').boundingBox()).width).toBeGreaterThan(90);
    await page.getByRole('button', { name: 'Exibir item' }).click();
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/janela-${nome}.png` });
    expect(await sobra()).toBeLessThanOrEqual(0);
    await page.locator('[data-item-show]').first().click();
    await expect(cartas(page)).toBeInViewport({ ratio: 0.5 });
    await page.waitForTimeout(400);
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/chat-${nome}.png` });
    expect(await sobra()).toBeLessThanOrEqual(0);
  });
}

test('com o mapa aberto, o botão fica livre ao lado do nome de quem fala', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const m = await abrir(page, 'mestre');
  await m.novoMapa();
  await page.getByRole('button', { name: 'Exibir item' }).click({ timeout: 5000 });
  await page.locator('[data-item-show]').first().click();
  await expect(cartas(page)).toHaveCount(1);
  if (process.env.FOTOS) { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.FOTOS}/mapa.png` }); }
  const caixas = await page.locator('.chat__input > :not(textarea)').evaluateAll((l) => l.map((e) => { const r = (e.querySelector('.chat-speaker__toggle') || e).getBoundingClientRect(); return [r.left, r.right]; }));
  expect(caixas).toHaveLength(4);
  for (let i = 1; i < caixas.length; i++) expect(caixas[i][0]).toBeGreaterThanOrEqual(caixas[i - 1][1]);
});

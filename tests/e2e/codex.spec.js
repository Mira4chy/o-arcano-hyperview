// @ts-check
const { test, expect } = require('@playwright/test');
const { isolar } = require('../apoio/mesa');

/* A área logada com um banco de mentira: não precisa de conta e não toca nos dados de verdade. */
test.beforeEach(async ({ page }) => { await isolar(page, 'mestre'); });
test.afterEach(async ({ page }) => { expect(page.erros).toEqual([]); });

test('a home da plataforma mostra mesas e sistemas, sem erro de JavaScript', async ({ page }) => {
  await page.goto('/index.html#/');
  await expect(page.locator('a.platform-system[href="#/Arcano"]')).toHaveCount(1);
  await expect(page.locator('a[href="#/Mesas/criar"]').first()).toBeVisible();
});

test('Livros abre a estante: o Arcano entra, os outros são "em breve"', async ({ page }) => {
  await page.goto('/index.html#/');
  await page.locator('#topoNav').getByRole('link', { name: 'Livros' }).click();
  await expect(page.locator('.livro')).toHaveCount(4);
  await expect(page.locator('.livro.is-breve')).toHaveCount(3);
  await expect(page.locator('.livro.is-breve a, a.is-breve')).toHaveCount(0);
  await expect(page.locator('#indice')).toBeHidden();
  await page.getByRole('link', { name: 'Abrir o livro' }).click();
  await expect(page.locator('.sumario__parte')).toHaveCount(15);
  await expect(page.locator('#indice')).toBeVisible();
});

test('o índice fica à vista em todas as partes, leva ao Bestiário e some ao criar', async ({ page }) => {
  await page.goto('/index.html#/Arcano');
  await page.locator('#indice').getByRole('link', { name: /Bestiário/ }).click();
  await expect(page.locator('.entry-card--beast')).toHaveCount(3);
  await expect(page.locator('#indice [aria-current]')).toContainText('Bestiário');
  await page.locator('.entry-card--beast', { hasText: 'Dragao' }).click();
  await expect(page.locator('.breadcrumb a').first()).toHaveAttribute('href', '#/Arcano');
  await expect(page.locator('#indice [aria-current]')).toContainText('Bestiário');
  await page.goto('/index.html#/Bestiario/criar');
  await expect(page.locator('#view')).not.toBeEmpty();
  await expect(page.locator('#indice')).toBeHidden();
});

test('no celular, a parte aberta aparece na faixa do índice', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html#/Racas');
  const aberta = page.locator('#indice [aria-current]');
  await expect(aberta).toContainText('Raças');
  const caixa = await aberta.boundingBox();
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(375);
});

test('parte sem conteúdo é "em breve" e não abre para quem só lê', async ({ page }) => {
  await page.goto('/index.html#/Arcano');
  const mapa = page.locator('#indice .indice__item', { hasText: 'Mapa' });
  await expect(mapa).toContainText('em breve');
  expect(await mapa.evaluate((e) => e.tagName)).toBe('SPAN');
});

for (const tab of ['Mesas', 'Mesas/criar', 'Livros', 'Arcano', 'Bestiario', 'Magias', 'Itens', 'Racas', 'Sistemas', 'Eras']) {
  test(`#/${tab} abre sem quebrar`, async ({ page }) => {
    await page.goto(`/index.html#/${tab}`);
    await expect(page.locator('#view')).not.toBeEmpty();
    await expect(page.locator('body.is-routing')).toHaveCount(0, { timeout: 15_000 });
  });
}

test('linha do tempo: nenhum marco fica cortado pela borda do trilho', async ({ page }) => {
  await page.goto('/index.html#/Eras');
  const events = page.locator('.chrono-event');
  test.skip((await events.count()) === 0, 'Sem acontecimentos cadastrados.');
  const track = await page.locator('.chrono-track-scroll').boundingBox();
  for (const box of await events.evaluateAll((nodes) => nodes.map((n) => { const r = n.getBoundingClientRect(); return { x: r.x, right: r.right }; }))) {
    expect(box.x).toBeGreaterThanOrEqual((track?.x ?? 0) - 1);
    expect(box.right).toBeLessThanOrEqual((track?.x ?? 0) + (track?.width ?? 0) + 1);
  }
});

test('o botão de sair pede confirmação com diálogo próprio', async ({ page }) => {
  await page.goto('/index.html#/');
  await page.getByRole('button', { name: 'Sair' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

for (const aba of ['', 'Mesas', 'Mesas/criar', 'Livros', 'Bestiario', 'Arcano']) {
  test(`#/${aba} cabe na tela do celular`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/index.html#/${aba}`);
    await expect(page.locator('#view')).not.toBeEmpty();
    await expect(page.locator('body.is-routing')).toHaveCount(0);
    const fora = await page.evaluate(() => [...document.querySelectorAll('#view *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute' && !e.closest('[class*="scroll"], [class*="chips"], [class*="pills"], svg, .sigilo-vivo, .story-topstrip'); }).slice(0, 5).map((e) => e.className || e.tagName));
    expect(fora).toEqual([]);
  });
}

test('criatura e raça com imagem mostram a imagem; sem imagem, o sigilo', async ({ page }) => {
  await page.goto('/index.html#/Bestiario');
  await expect(page.locator('.entry-card--beast', { hasText: 'Dragao' }).locator('img[src*="cao-de-pavio"]')).toHaveCount(1);
  await expect(page.locator('.entry-card--beast', { hasText: 'Sem Rosto' }).locator('.sigilo')).toBeVisible();
  await page.goto('/index.html#/Racas');
  await expect(page.locator('.entry-card', { hasText: 'Povo de Teste' }).locator('img')).toHaveCount(1);
});

test('as cartas das mesas são dadas uma vez só', async ({ page }) => {
  await page.goto('/index.html#/');
  await expect(page.locator('.mesas[data-chega]')).toHaveCount(1);
  await page.waitForTimeout(2300);
  await page.evaluate(() => { location.hash = '#/Mesas/criar'; });
  await expect(page.locator('#mesaCreateForm')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('.mesas')).toBeVisible();
  await expect(page.locator('.mesas[data-chega]')).toHaveCount(0);
});

test('NPC copiado do Bestiário mostra o retrato da criatura', async ({ page }) => {
  await page.goto('/index.html#/');
  await expect(page.locator('.mesas')).toBeVisible();
  const mesa = await page.evaluate(() => {
    const db = window.__db, base = db.mesa_npcs[0];
    db.mesa_npcs.push({ ...base, id: 'npcA', title: 'Copiado', image: 'assets/images/bestiary/cao-de-pavio.webp', image_path: '' });
    return base.mesa_id;
  });
  await page.evaluate((h) => { location.hash = h; }, `#/Mesas/${mesa}/npcs/npcA`);
  await expect(page.locator('#view')).toContainText('Copiado');
  await expect(page.locator('#view img[src*="cao-de-pavio"]').first()).toBeVisible();
});

test('o baralho tem as 22 cartas, cada uma com a sua imagem', async ({ page }) => {
  await page.goto('/index.html#/');
  const cartas = await page.evaluate(async () => {
    const A = window.ArcanoArtes;
    return Promise.all(A.arcanos.map(async (id) => { const { mini, cheia } = A.arquivo ? A.arquivo(id) : { mini: `assets/images/mini/${id}.webp`, cheia: `assets/images/arcanos/${id}.webp` }; const [a, b] = await Promise.all([fetch(mini), fetch(cheia)]); return { n: A.dados[id].n, ok: a.ok && b.ok, cheia }; }));
  });
  expect(cartas.map((c) => c.n)).toEqual(Array.from({ length: 22 }, (_, i) => i));
  expect(cartas.filter((c) => !c.ok)).toEqual([]);
  expect(new Set(cartas.map((c) => c.cheia)).size).toBe(22);
});

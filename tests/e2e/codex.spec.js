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

test('o livro do Arcano mostra o índice do sistema', async ({ page }) => {
  await page.goto('/index.html#/Arcano');
  await expect(page.locator('.codex-home__group')).toHaveCount(4);
});

for (const tab of ['Mesas', 'Mesas/criar', 'Bestiario', 'Magias', 'Itens', 'Racas', 'Sistemas', 'Eras']) {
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

for (const aba of ['', 'Mesas', 'Mesas/criar', 'Bestiario', 'Arcano']) {
  test(`#/${aba} cabe na tela do celular`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/index.html#/${aba}`);
    await expect(page.locator('#view')).not.toBeEmpty();
    await expect(page.locator('body.is-routing')).toHaveCount(0);
    const fora = await page.evaluate(() => [...document.querySelectorAll('#view *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute' && !e.closest('[class*="scroll"], [class*="chips"], [class*="pills"], svg, .sigilo-vivo, .story-topstrip'); }).slice(0, 5).map((e) => e.className || e.tagName));
    expect(fora).toEqual([]);
  });
}

test('a arte antiga das criaturas não aparece; a nova e a das raças, sim', async ({ page }) => {
  await page.goto('/index.html#/Bestiario');
  const antiga = page.locator('.entry-card--beast', { hasText: 'Dragao' }), nova = page.locator('.entry-card--beast', { hasText: 'Vela Nova' });
  await expect(antiga.locator('.sigilo')).toBeVisible();
  await expect(antiga.locator('img')).toHaveCount(0);
  await expect(nova.locator('img')).toHaveCount(1);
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

test('NPC copiado do Bestiário perde o retrato antigo; retrato enviado na mesa fica', async ({ page }) => {
  const pedidas = []; page.on('request', (r) => { if (r.resourceType() === 'image') pedidas.push(r.url()); });
  await page.goto('/index.html#/');
  await expect(page.locator('.mesas')).toBeVisible();
  const mesa = await page.evaluate(() => {
    const db = window.__db, base = db.mesa_npcs[0];
    db.mesa_npcs.push({ ...base, id: 'npcA', title: 'Copiado', image: 'assets/images/bestiary/cao-de-pavio.webp', image_path: '' });
    db.mesa_npcs.push({ ...base, id: 'npcB', title: 'Enviado', image: 'assets/images/Logo.webp', image_path: 'mesas/x/npcs/retrato-1.webp' });
    return base.mesa_id;
  });
  for (const [id, nome, imagens] of [['npcA', 'Copiado', 0], ['npcB', 'Enviado', 1]]) {
    await page.evaluate((h) => { location.hash = h; }, `#/Mesas/${mesa}/npcs/${id}`);
    await expect(page.locator('#view')).toContainText(nome);
    await expect.poll(() => page.locator('#view img[src*="Logo.webp"]').count()).toBe(imagens);
  }
  expect(pedidas.filter((u) => u.includes('/bestiary/'))).toEqual([]);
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

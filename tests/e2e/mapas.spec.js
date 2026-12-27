// @ts-check
/* Página Mapas: construir fora da mesa e usar na mesa. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });
const mapas = (page) => page.evaluate(() => structuredClone(window.__db.combate_mapas));
const pinta = async (page, x, y) => { const [a, b] = await page.evaluate(([cx, cy]) => { const r = document.querySelector('[data-combat-canvas]').getBoundingClientRect(), cs = r.width / 12; return [r.left + (cx + .5) * cs, r.top + (cy + .5) * cs]; }, [x, y]); await page.mouse.click(a, b); await page.waitForTimeout(200); };
async function novo(page, nome) {
  await page.evaluate(() => { location.hash = '#/Mapas'; }); await page.click('.mapas__topo a');
  await page.fill('[data-mapa-nome]', nome); await page.fill('[data-start-w]', '12'); await page.fill('[data-start-h]', '8'); await page.click('[data-start-blank]'); await page.waitForSelector('[data-combat-palette]:not([hidden])'); await page.waitForTimeout(300);
}

test('construir, salvar sozinho, reabrir e usar na mesa', async ({ page }) => {
  await abrirMesa(page); const mesa = await page.evaluate(() => location.hash);
  await page.evaluate(() => { location.hash = '#/Mapas'; }); await page.click('.mapas__topo a'); await page.waitForSelector('[data-start-blank]');
  expect(await mapas(page)).toHaveLength(0); // entrar não cria mapa vazio
  await novo(page, 'Taverna');
  await page.click('[data-combat-terrain="W"]'); await pinta(page, 3, 3); await pinta(page, 4, 3);
  let L = await mapas(page); expect(L).toHaveLength(1); expect(L[0]).toMatchObject({ name: 'Taverna' }); expect([L[0].map.obj[3 * 12 + 3], L[0].map.obj[3 * 12 + 4]]).toEqual(['W', 'W']);
  await page.click('[data-combat-undo]'); await page.waitForTimeout(250); L = await mapas(page); expect(L[0].map.obj[3 * 12 + 4]).toBe(' ');
  await page.fill('[data-mapa-nome]', 'Taverna do Corvo'); await page.keyboard.press('Enter');
  await page.click('.mesa-topo__volta'); await expect(page.locator('.mapa-cartao strong')).toHaveText('Taverna do Corvo');
  await page.click('.mapa-cartao > a'); await page.waitForSelector('[data-combat-canvas]'); await expect(page.locator('[data-mapa-nome]')).toHaveValue('Taverna do Corvo');
  await page.click('[data-combat-terrain="P"]'); await pinta(page, 6, 5); L = await mapas(page); expect(L).toHaveLength(1); expect(L[0].map.obj[5 * 12 + 6]).toBe('P');
  // Na mesa, o mapa está na biblioteca e nenhum desfazer do construtor vem junto.
  await page.evaluate((h) => { location.hash = h; }, mesa); await page.waitForSelector('[data-chat]:not([data-construtor])');
  if (!(await page.$('[data-combat-new]'))) await page.click('[data-chat-tool="combate"]');
  await page.click('[data-combat-new]'); await page.click('.combat-start [data-lib-use]'); await page.waitForSelector('[data-combat-canvas]'); await page.waitForTimeout(300);
  const c = await page.evaluate(() => window.__db.mesa_combates.slice(-1)[0].map); expect([c.w, c.h, c.obj[3 * 12 + 3], c.obj[5 * 12 + 6]]).toEqual([12, 8, 'W', 'P']);
});

test('duplicar e excluir, com aviso de que não volta', async ({ page }) => {
  await abrirMesa(page); await novo(page, 'Cripta'); await page.click('.mesa-topo__volta');
  await page.click('[data-mapa-copia]'); await expect(page.locator('.mapa-cartao')).toHaveCount(2);
  await page.click('.mapa-cartao:has-text("cópia") [data-mapa-apaga]'); await expect(page.locator('.dlg')).toContainText('não dá para recuperar'); await page.click('[data-dlg="no"]'); expect(await mapas(page)).toHaveLength(2);
  await page.click('.mapa-cartao:has-text("cópia") [data-mapa-apaga]'); await page.click('[data-dlg="yes"]'); await expect(page.locator('.mapa-cartao')).toHaveCount(1); expect((await mapas(page))[0].name).toBe('Cripta');
});

test('construtor não mostra bandeja, iniciativa nem névoa; mapa sumido avisa', async ({ page }) => {
  await abrirMesa(page); await novo(page, 'Torre');
  for (const q of ['.combat-tray', '.combat-hud', '[data-combat-tool="fog"]']) await expect(page.locator(q)).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#/Mapas/nao-existe'; }); await expect(page.locator('[data-mapa-lado]')).toContainText('Mapa não encontrado');
});

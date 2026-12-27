// @ts-check
/* Ateliê: token e miniatura na ficha do jogador e nas peças do Mestre. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });
const FOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="300" fill="red"/><rect y="300" width="400" height="300" fill="blue"/></svg>');
const lia = (page) => page.evaluate(() => structuredClone(window.__db.characters.find((c) => c.id === 'char1').identity));

test('jogador escolhe borda, cor, enquadra a foto e troca a miniatura', async ({ page }) => {
  // A ficha já nasce com foto e raça.
  await page.addInitScript((f) => { let db; Object.defineProperty(window, '__db', { get: () => db, set: (v) => { Object.assign(v.characters.find((c) => c.id === 'char1'), { image: f, race_name: 'Elfo' }); db = v; } }); }, FOTO);
  await abrirMesa(page, 'jogador');
  await page.evaluate(() => { location.hash = '#/Persona/char1'; });
  await page.waitForSelector('.btn-token');
  await expect.poll(() => page.evaluate(() => document.querySelector('.btn-token canvas').getContext('2d').getImageData(36, 20, 1, 1).data[3])).toBe(255); // o botão já mostra o token
  await page.click('.btn-token'); await page.waitForSelector('.atelie');
  await page.click('[data-borda="lua"]'); await expect(page.locator('[data-aviso]')).toContainText('em breve para assinantes');
  await page.click('[data-borda="runas"]'); await page.click('[data-cores="token"] [data-cor]:nth-child(4)');
  const r = await page.locator('[data-token]').boundingBox();
  await page.mouse.move(r.x + 150, r.y + 150); await page.mouse.down(); await page.mouse.move(r.x + 150, r.y + 60, { steps: 4 }); await page.mouse.up();
  await page.click('[data-aba="mini"]'); await page.waitForSelector('.atelie__modelo', { timeout: 25_000 });
  expect(await page.locator('.atelie__modelo').count()).toBe(5); // a própria raça (2) e as classes (3), nenhum monstro
  await page.click('[data-mini*="elfo.f"]'); await page.click('[data-arma="lanca"]'); await page.click('[data-pronto]');
  await expect(page.locator('.atelie')).toHaveCount(0);
  const i = await lia(page);
  expect(i.mini).toEqual({ modelo: 'elfo.f', arma: 'lanca' });
  expect(i.token).toMatchObject({ borda: 'runas', zoom: 1 }); expect(i.token.cor).toMatch(/^#[0-9a-f]{6}$/);
});

test('Mestre troca o monstro e a cor de uma criatura no mapa', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('b:besta1', 'bestiario', 8, 8); await page.keyboard.press('Escape'); await m.tocar(8, 8);
  await page.click('[data-pc="look"]'); await page.click('[data-borda="espinhos"]'); await page.click('[data-aba="mini"]'); await page.waitForSelector('.atelie__modelo', { timeout: 25_000 });
  await page.click('[data-mini*="aranha"]'); await expect(page.locator('[data-armas]')).toBeHidden();
  await page.click('[data-cores="mini"] [data-cor="#5e9f9a"]'); await page.click('[data-pronto]'); await expect(page.locator('.atelie')).toHaveCount(0); await page.waitForTimeout(300);
  const p = (await m.combate()).pieces[0];
  expect(p.mini).toEqual({ monstro: 'aranha', cor: '#5e9f9a' }); expect(p.token.borda).toBe('espinhos');
});

test('NPC guarda o visual no cadastro; fechar não salva', async ({ page }) => {
  await abrirMesa(page); const npc = () => page.evaluate(() => structuredClone(window.__db.mesa_npcs[0].combat));
  await page.click('[data-chat-tool="ficha"]'); await page.click('[data-ficha-open="n:npc1"]');
  await page.click('.btn-token'); await page.click('[data-borda="dupla"]'); await page.keyboard.press('Escape');
  await expect(page.locator('.atelie')).toHaveCount(0); expect((await npc()).token).toBeUndefined();
  await page.click('.btn-token'); await page.click('[data-borda="dupla"]'); await page.click('[data-pronto]'); await expect(page.locator('.atelie')).toHaveCount(0);
  expect(await npc()).toMatchObject({ cur: 3, max: 10, conds: ['Sangrando'], token: { borda: 'dupla' } });
});

test('borda trancada ou dado estranho vindo de outra ficha não passa', async ({ page }) => {
  await abrirMesa(page);
  expect(await page.evaluate(() => [window.ArcanoToken.limpa({ borda: 'sol', cor: 'red;x', zoom: 99, x: -3 }), window.ArcanoAtelie.limpaMini({ modelo: '<img>', arma: 1 }), window.ArcanoAtelie.racaDe('Humanos'), window.ArcanoAtelie.racaDe('Salinos')])).toEqual([{ borda: 'lisa', cor: '', x: 0, y: .25, zoom: 5 }, null, 'humanos', '']);
});

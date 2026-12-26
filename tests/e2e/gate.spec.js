// @ts-check
const { test, expect } = require('@playwright/test');
const { isolar } = require('../apoio/mesa');

/* Quem chega sem login: a vitrine, a porta de entrada e nada do conteúdo protegido. */
test.beforeEach(async ({ page }) => { await isolar(page, 'fora'); });
test.afterEach(async ({ page }) => { expect(page.erros).toEqual([]); });

test('a vitrine abre com os botões de entrar e criar conta', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page).toHaveTitle(/O Arcano/);
  await expect(page.locator('.vt-topo [data-vt-porta="login"]')).toBeVisible();
  await expect(page.locator('.vt-hero [data-vt-porta="request"]')).toBeVisible();
});

test('a porta abre, alterna entre entrar e criar conta e fecha', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.vt-topo [data-vt-porta="login"]').click();
  const gate = page.locator('#authGate');
  await expect(gate).toHaveAttribute('data-mode', 'login');
  await expect(page.locator('#authEmail')).toBeVisible();
  await page.locator('#authSubmit').click();
  await expect(page.locator('#authLoginForm [data-auth-error]')).not.toBeEmpty();
  await gate.locator('[data-auth-switch="request"]').click();
  await expect(gate).toHaveAttribute('data-mode', 'request');
  await expect(page.locator('#requestName')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#authEmail')).toBeHidden();
});

test('conteúdo protegido não aparece antes do login', async ({ page }) => {
  await page.goto('/index.html#/Bestiario');
  await expect(page.locator('.vt-topo [data-vt-porta="login"]')).toBeVisible();
  await expect(page.locator('.entry-card, .acervo__peca, .folha')).toHaveCount(0);
});

for (const [name, width, height] of [['celular', 375, 812], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
  test(`sem rolagem horizontal no ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: Number(width), height: Number(height) });
    await page.goto('/index.html');
    await expect(page.locator('.vt-hero')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });
}

test('o céu se move no computador e fica parado no celular', async ({ page }) => {
  const mudou = async () => { const foto = () => page.evaluate(() => document.querySelector('.vt-ceu').toDataURL()); const a = await foto(); await page.waitForTimeout(500); return a !== (await foto()); };
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/index.html');
  await expect(page.locator('.vt-hero')).toBeVisible();
  expect(await mudou()).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('.vt-hero')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await mudou()).toBe(false);
});

test('a vitrine não usa a arte antiga', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('.vt-hero')).toBeVisible();
  const fontes = await page.locator('.vt img').evaluateAll((xs) => xs.map((x) => x.srcset || x.src));
  expect(fontes.length).toBeGreaterThan(15);
  expect(fontes.filter((x) => /bestiary|hero-arcano|crystal|mage-collapse/.test(x))).toEqual([]);
});

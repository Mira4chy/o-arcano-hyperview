// @ts-check
/* A mesa inteira com um banco de mentira: cada teste guarda um defeito que já existiu. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
const LIA = ['c:char1', 'jogadores'], GUARDA = ['n:npc1', 'npcs'], DRAGAO = ['b:besta1', 'bestiario'];
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });

test('criatura do Bestiário entra com a vida e os atributos dela', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...DRAGAO, 9, 4);
  await expect.poll(async () => (await m.peca('Dragao'))?.hp.Corpo?.max).toBe(200);
  expect((await m.peca('Dragao')).attrs['Força']).toBeGreaterThan(1);
});

for (const atraso of [0, 300]) test(`parede desenhada depressa não some (aviso do banco com ${atraso} ms)`, async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await page.evaluate((e) => { window.__echo = e; window.__lat = 80; }, atraso);
  await page.click('[data-combat-tool="pencil"]');
  for (let k = 0; k < 6; k++) {
    const y = 1 + k * 2; const [a, b] = await m.ponto(1, y); const [c] = await m.ponto(20, y);
    await page.mouse.move(a, b); await page.mouse.down();
    for (let i = 1; i <= 19; i++) { await page.mouse.move(a + (c - a) * i / 19, b); await page.waitForTimeout(8); }
    await page.mouse.up(); await page.waitForTimeout(40);
  }
  await expect.poll(async () => [...(await m.combate()).map.cells].filter((x) => x === '1').length).toBe(120);
});

test('tocar no vazio só solta a peça', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...GUARDA, 10, 4); await page.keyboard.press('Escape');
  await m.tocar(10, 4); await expect(page.locator('.combat-pop__name')).toHaveText('Guarda');
  await m.tocar(18, 12); await page.waitForTimeout(300);
  const g = await m.peca('Guarda'); expect([g.x, g.y]).toEqual([10, 4]);
  await expect(page.locator('.combat-pop__name')).toHaveCount(0);
});

test('reforço no meio da luta entra na ordem e a vez não muda', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 10, 4); await m.lutar();
  const era = await m.vez();
  await m.por(...DRAGAO, 14, 8);
  await expect.poll(m.ordem).toHaveLength(3);
  expect(await m.vez()).toBe(era);
});

test('desfazer não devolve a vida que outra pessoa tirou', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 10, 4);
  await m.mudar((c) => { c.pieces.find((p) => p.name === 'Lia').hp.Corpo.cur = 5; });
  await page.click('[data-combat-undo]');
  await expect.poll(async () => (await m.combate()).pieces.length).toBe(1);
  expect((await m.peca('Lia')).hp.Corpo.cur).toBe(5);
  await page.click('[data-combat-redo]');
  await expect.poll(async () => (await m.combate()).pieces.length).toBe(2);
});

test('NPC guarda vida e condições ao reabrir a mesa e ao entrar no mapa', async ({ page }) => {
  const m = await abrirMesa(page);
  await page.click('[data-chat-tool="ficha"]'); await page.click('[data-ficha-open="n:npc1"]');
  await page.click('[data-ficha-sub="condicao"]');
  await expect(page.locator('[data-chat-tool-panel]')).toContainText('Sangrando');
  await page.click('[data-ficha-sub="sobre"]');
  await expect(page.locator('[data-npc-name]')).toHaveValue('Guarda');
  await m.novoMapa(); await m.por(...GUARDA, 10, 4);
  await expect.poll(async () => Object.values((await m.peca('Guarda'))?.hp || {}).reduce((s, x) => s + x.cur, 0)).toBe(3);
});

test('magia sem mana fica bloqueada', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 8, 4); await m.lutar(); await m.darVez('Lia');
  await m.tocar(4, 4); await page.click('[data-pop-act="Magias"]');
  const raio = page.locator('[data-act-pick]', { hasText: 'Raio' });
  await expect(raio).toBeDisabled(); await expect(raio).toContainText('Custa 5 MP');
});

test('quem estava caído levanta ao ser curado', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 8, 4); await m.lutar();
  await m.mudar((c) => { const g = c.pieces.find((p) => p.name === 'Guarda'); Object.values(g.hp).forEach((h) => { h.cur = 0; }); g.down = true; });
  await m.darVez('Lia'); await m.tocar(4, 4); await page.click('[data-pop-act="Magias"]');
  await page.locator('[data-act-pick]', { hasText: /^\s*Cura/ }).click(); await m.tocar(8, 4);
  await page.click('[data-act-confirm]');
  const fim = page.locator('[data-act-damage],[data-act-apply]').first();
  await fim.click({ timeout: 2500 }).catch(() => {});
  await expect.poll(async () => (await m.peca('Guarda')).down).toBe(false);
  expect((await m.combate()).turn.actions).toBe(0);
});

test('ação livre funciona sem ação sobrando e não libera as outras', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 8, 4); await m.lutar(); await m.darVez('Lia', { actions: 0 });
  await m.tocar(4, 4); await page.click('[data-pop-act="Magias"]');
  await expect(page.locator('[data-act-pick]')).toHaveCount(1);
  await page.locator('[data-act-pick]', { hasText: 'Sussurro' }).click(); await m.tocar(8, 4);
  await page.click('[data-act-confirm]');
  await page.locator('[data-act-damage],[data-act-apply]').first().click({ timeout: 2500 }).catch(() => {});
  await expect.poll(async () => page.evaluate(() => window.__db.mesa_messages.filter((x) => x.kind === 'combate').length)).toBeGreaterThan(1);
  expect((await m.combate()).turn.actions).toBe(0);
});

test('encerrar leva o resultado para as fichas só se o Mestre quiser', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...GUARDA, 8, 4); await m.lutar();
  await m.mudar((c) => { const p = c.pieces[0]; Object.values(p.hp)[0].cur = 1; });
  await page.click('[data-combat-close]'); await m.sim();
  await page.click('[data-dlg="yes"]');
  await expect(page.locator('[data-combat-canvas]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__db.mesa_npcs[0].combat.cur)).toBe(1);
  await expect(page.locator('.chat__log')).toBeVisible();
});

test('tirar quem já jogou não pula a vez de ninguém', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 8, 4); await m.por(...DRAGAO, 13, 8); await m.lutar();
  await page.click('[data-combat-endturn]'); await page.waitForTimeout(350);
  const era = await m.vez(); const primeiro = await m.peca((await m.ordem())[0]);
  await page.keyboard.press('Escape'); await m.tocar(primeiro.x, primeiro.y);
  await page.click('[data-pc="remove"]'); await m.sim();
  await expect.poll(m.ordem).toHaveLength(2);
  expect(await m.vez()).toBe(era);
});

test('duas gravações ao mesmo tempo: nenhuma se perde', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, 10, 4); await page.keyboard.press('Escape');
  // Dano de um jogador entra no banco sem o Mestre ter recebido o aviso ainda.
  await page.evaluate(() => { window.__echo = 1500; const c = window.__db.mesa_combates.slice(-1)[0]; c.pieces.find((p) => p.name === 'Lia').hp.Corpo.cur = 7; window.__stamp(c); });
  const [a, b] = await m.ponto(10, 4), [c, d] = await m.ponto(12, 6);
  await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move((a + c) / 2, (b + d) / 2, { steps: 4 }); await page.mouse.move(c, d, { steps: 4 }); await page.mouse.up();
  await expect.poll(async () => { const g = await m.peca('Guarda'); return [g.x, g.y]; }).toEqual([12, 6]);
  expect((await m.peca('Lia')).hp.Corpo.cur).toBe(7);
});

test('no computador o mapa e o chat aparecem juntos', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await expect(page.locator('.chat__log')).toBeVisible();
  await expect(page.locator('[data-combat-canvas]')).toBeVisible();
  await page.fill('textarea[name="body"]', 'Olá, mesa'); await page.keyboard.press('Enter');
  await expect(page.locator('.chat__log')).toContainText('Olá, mesa');
});

test('jogador vê só as ferramentas dele', async ({ page }) => {
  await abrirMesa(page, 'jogador');
  await expect(page.locator('[data-chat-tool]')).toHaveCount(5);
  await expect(page.locator('[data-chat-tool="cena"]')).toHaveCount(0);
});

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('mapa ocupa a tela, chat avisa e nada sobra para os lados', async ({ page }) => {
    const m = await abrirMesa(page); await m.novoMapa();
    const alt = await page.evaluate(() => document.querySelector('[data-combat-scroll]').clientHeight);
    expect(alt).toBeGreaterThan(420);
    expect(await page.evaluate(() => { const r = document.querySelector('.combat-stage').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth + 1]; })).toEqual([true, true]);
    await page.evaluate(() => window.__emit('mesa_messages', 'INSERT', { id: 'zz', mesa_id: '11111111-1111-1111-1111-111111111111', user_id: 'x', kind: 'fora', body: 'oi', data: {}, created_at: new Date().toISOString() }));
    await expect(page.locator('[data-chat-novas]')).toHaveText('1');
    await page.click('[data-combat-view-set="chat"]');
    await expect(page.locator('.chat__log')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
  for (const width of [320, 360, 390, 430]) {
    test(`na sua vez, a barra do combate cabe em ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const m = await abrirMesa(page); await m.novoMapa();
      await m.por(...LIA, 4, 4); await m.por(...GUARDA, 7, 4); await m.lutar(); await m.darVez('Lia');
      await m.mudar((c) => { c.turn.moveLeft = 12; c.turn.actions = 2; c.pieces.find((p) => p.name === 'Lia').name = 'Lia das Marés Compridas do Sul'; });
      await expect(page.locator('.combat-hud__mine')).toContainText('12q');
      for (const b of ['[data-combat-focus]', '[data-combat-endturn]']) await expect(page.locator(b)).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => { const c = document.querySelector('.chat__main'); return [c.scrollLeft, c.scrollWidth - c.clientWidth]; })).toEqual([0, 0]);
    });
  }
});

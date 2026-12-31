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

test('no computador, esconder o mapa abre o chat inteiro só nesta tela', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('c:char1', 'jogadores', 4, 4); await page.keyboard.press('Escape');
  const antes = await m.combate(), log = page.locator('.chat__log'), larga = async () => (await log.boundingBox()).width, estreito = await larga();
  await expect(page.locator('.chat__fmt')).toBeHidden();
  await page.fill('textarea[name="body"]', 'rascunho');
  await page.getByRole('button', { name: 'Esconder mapa' }).click();
  await expect(page.locator('[data-combat-stage]')).toBeHidden();
  await expect(page.locator('.chat__fmt')).toBeVisible(); // Ação, Fala, Pensamento
  await expect(page.locator('textarea[name="body"]')).toHaveValue('rascunho');
  expect(await larga()).toBeGreaterThan(estreito * 1.8);
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/sem-mapa.png` });
  await m.mudar((c) => { c.turn.round = 2; }); // mudança de outra pessoa não reabre
  await expect(page.locator('[data-combat-stage]')).toBeHidden();
  const mostra = page.getByRole('button', { name: 'Mostrar mapa' });
  await expect(mostra).toBeFocused(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-combat-canvas]')).toBeVisible();
  if (process.env.FOTOS) { await page.waitForTimeout(300); await page.screenshot({ path: `${process.env.FOTOS}/com-mapa.png` }); }
  expect((await m.combate()).pieces).toEqual(antes.pieces);
});
test('mapa escondido avisa o jogador na vez dele; o 3D volta inteiro', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const m = await abrirMesa(page, 'jogador');
  await page.evaluate(() => {
    const n = 256, p = (id, name, owner, x) => ({ id, kind: owner ? 'char' : 'npc', name, owner, x, y: 5, size: 1, attrs: {}, effects: [] });
    const c = { id: 'cj', mesa_id: window.__db.mesas[0].id, status: 'ativo', created_at: '2026-01-01T00:00:00Z', map: { w: 16, h: 16, cells: '0'.repeat(n), revealed: '1'.repeat(n), fog: 'ambos', vision: 12, started: true }, pieces: [p('a', 'Lia', '00000000-0000-0000-0000-00000000000b', 5), p('b', 'Guarda', '', 8)], turn: { order: ['b', 'a'], index: 0, round: 1 } };
    window.__db.mesa_combates.push(c); window.__emit('mesa_combates', 'INSERT', c);
  });
  await page.waitForSelector('[data-combat-canvas]'); await page.click('[data-combat-3d]');
  await page.waitForFunction(() => document.querySelector('.combat-gl')?.mesa?.zoom > 0, null, { timeout: 25_000 });
  await page.getByRole('button', { name: 'Esconder mapa' }).click(); await expect(page.locator('.combat-gl')).toHaveCount(0);
  await m.mudar((c) => { c.turn.index = 1; });
  await page.getByRole('button', { name: 'Sua vez: mostrar mapa' }).click();
  await expect(page.locator('.combat-gl')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('.combat-gl').mesa.minis.size)).toBe(2);
});

test('NPC com ficha luta ao lado do grupo; o Mestre troca o lado de qualquer peça', async ({ page }) => {
  await page.addInitScript(() => { const t = setInterval(() => { if (window.__db) { clearInterval(t); Object.assign(window.__db.characters[0], { user_id: window.__db.mesas[0].owner_id, is_npc: true }); } }, 0); });
  const m = await abrirMesa(page); await m.novoMapa(); await page.keyboard.press('Escape');
  await page.evaluate(() => { // como na mesa: ficha sem jogador ao lado da criatura
    const p = (id, name, kind, x) => ({ id, kind, name, owner: '', x, y: 5, size: 1, attrs: { Destreza: 3, 'Força': 3 }, effects: [], mods: [], hp: { Corpo: { cur: 30, max: 30 } }, da: 1, initRoll: 50, attacks: [] });
    const c = window.__db.mesa_combates.slice(-1)[0]; c.pieces = [p('o', 'Osven', 'char', 5), p('l', 'Lobo', 'beast', 6)];
    Object.assign(c, { status: 'ativo', turn: { phase: 'rodadas', order: ['o', 'l'], index: 0, round: 1, actions: 1, attacks: 0, moveLeft: 4 } }); window.__emit('mesa_combates', 'UPDATE', c);
  });
  await page.waitForTimeout(400);
  const mira = async () => { await page.keyboard.press('Escape'); await m.tocar(5, 5); await page.click('[data-pop-act="Armas e itens"]'); if (await page.$('[data-act-pick]')) await page.locator('[data-act-pick]').first().click(); await m.tocar(6, 5); await page.waitForTimeout(250); };
  await mira(); await expect(page.locator('.combat-sheet')).toContainText('Lobo'); await expect(page.locator('.combat-sheet')).not.toContainText('mesmo lado');
  await page.keyboard.press('Escape'); await m.tocar(6, 5);
  const lado = page.getByRole('group', { name: 'Lado de Lobo' });
  await expect(lado.getByRole('button', { name: 'Contra eles' })).toHaveAttribute('aria-pressed', 'true');
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/lado.png` });
  await lado.getByRole('button', { name: 'Com os jogadores' }).click(); await page.waitForTimeout(400);
  expect((await m.peca('Lobo')).lado).toBe('j');
  await mira(); await expect(page.locator('.combat-sheet')).toContainText('Lobo está do mesmo lado que Osven');
});

test('bônus de raça abreviado (+1 INT, +1 SAB) soma dados', async ({ page }) => {
  await page.addInitScript(() => { const t = setInterval(() => { if (window.__db) { clearInterval(t); window.__db.stories.find((x) => x.id === 'raca1').fields = { Modificador: '+1 INT, +1 SAB' }; Object.assign(window.__db.characters[0], { race_id: 'raca1', attributes: { 'Inteligência': 12, Sabedoria: 10 } }); } }, 0); });
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('c:char1', 'jogadores', 4, 4);
  expect((await m.peca('Lia')).attrs).toEqual({ 'Força': 0, Destreza: 0, 'Inteligência': 2, 'Resistência': 0, Carisma: 0, Sabedoria: 1 });
});
test('atributo 10 dá 0d6 e 12 dá 1d6; combate antigo se ajusta e o chat separa o Destino', async ({ page }) => {
  await page.addInitScript(() => { const t = setInterval(() => { if (window.__db) { clearInterval(t); window.__db.characters[0].attributes = { 'Força': 10, Destreza: 11, 'Inteligência': 12, 'Resistência': 14, Carisma: 8, Sabedoria: 16 }; } }, 0); });
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('c:char1', 'jogadores', 4, 4); await m.por('b:besta1', 'bestiario', 5, 4);
  const lia = await m.peca('Lia'); expect(lia.attrs).toEqual({ 'Força': 0, Destreza: 0, 'Inteligência': 1, 'Resistência': 2, Carisma: 0, Sabedoria: 3 });
  // Peça de um combate de antes: 10 valia 1 dado. Ao abrir, passa a valer 0, uma vez só.
  await m.mudar((c) => { const p = c.pieces.find((x) => x.name === 'Lia'); delete p.d0; p.attrs = { 'Força': 1, Destreza: 1, 'Inteligência': 1, 'Resistência': 2, Carisma: 1, Sabedoria: 3 }; });
  await m.lutar(); await m.mudar((c) => { c.pieces.find((x) => x.name === 'Dragao').da = 99; });
  const p = await m.peca('Lia'); expect([p.attrs['Força'], p.attrs['Inteligência'], p.attrs['Resistência']]).toEqual([0, 1, 2]);
  await m.darVez('Lia'); await m.tocar(4, 4); await page.click('[data-pop-act="Armas e itens"]'); if (await page.$('[data-act-pick]')) await page.locator('[data-act-pick]').first().click();
  await m.tocar(5, 4); await page.click('[data-act-confirm]'); await expect(page.locator('.combat-roll')).toContainText('Força 0d6 + Destino');
  await page.click('[data-act-apply]');
  if (process.env.FOTOS) { await page.waitForTimeout(400); await page.locator('.chat-msg--combat').last().screenshot({ path: `${process.env.FOTOS}/rolagem.png` }); }
  await expect(page.locator('.chat-combat__roll').last()).toHaveText(/^Força 0d6 \+ Destino (\d+)\1$/);
});

test('a ficha mostra a vida do mapa durante o combate, travada, e volta a ser editável no fim', async ({ page }) => {
  const m = await abrirMesa(page, 'jogador');
  await page.evaluate(() => { const map = { w: 12, h: 8, cells: '0'.repeat(96), started: true, fog: 'nenhuma' }; window.__db.mesa_combates.push({ id: 'cx', mesa_id: window.__db.mesas[0].id, status: 'ativo', map, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    turn: { order: ['pl'], index: 0, round: 1, phase: 'rodadas', moveLeft: 1, actions: 1, oa: [] }, pieces: [{ id: 'pl', kind: 'char', ref: 'char1', name: 'Lia', owner: window.__db.characters[0].user_id, x: 3, y: 3, d0: true, attrs: {}, scores: {}, mods: [], effects: [], move: 1, da: 8, hp: { Corpo: { cur: 20, max: 20 } }, mp: { cur: 2, max: 10 } }] }); });
  await m.mudar(() => {});
  await page.click('[data-chat-tool="ficha"]'); const abre = page.locator('[data-ficha-open="c:char1"]'); if (await abre.count()) await abre.click();
  const corpo = page.locator('.tool-meter', { hasText: 'Corpo' });
  await expect(corpo).toContainText('20/20'); await expect(corpo.locator('button').first()).toBeDisabled();
  await m.mudar((c) => { c.pieces[0].hp.Corpo.cur = 9; });
  await expect(corpo).toContainText('9/20'); await expect(page.locator('[data-em-luta]')).toBeVisible();
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/ficha-luta.png` });
  expect(await page.evaluate(() => window.__db.characters[0].vitals.hp.Corpo.cur)).toBe(20); // a ficha gravada só muda no fim
  // A página da ficha acompanha do mesmo jeito.
  await page.evaluate(() => { location.hash = `#/Mesas/${window.__db.mesas[0].id}/fichas/char1`; });
  await page.waitForSelector('#charVitals', { state: 'attached' });
  await expect(page.locator('#charVitals')).toContainText('9'); await expect(page.locator('#charVitals [data-hp]')).toHaveCount(0);
  await m.mudar((c) => { c.pieces[0].hp.Corpo.cur = 5; });
  await expect(page.locator('#charVitals [data-cur]').first()).toHaveText('5');
  // Fim: o Mestre levou o resultado; a ficha relê e destrava.
  await m.mudar((c) => { window.__db.characters[0].vitals.hp.Corpo.cur = 5; c.status = 'encerrado'; });
  await expect(page.locator('#charVitals [data-hp]').first()).toBeAttached(); await expect(page.locator('#charVitals [data-cur]').first()).toHaveText('5');
});

test('Investida: corre em linha reta, ataca, gasta ação e movimento e expõe quem correu', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por(...LIA, 3, 4); await m.por(...GUARDA, 6, 4); await m.lutar(); await m.darVez('Lia');
  await m.mudar((c) => { const l = c.pieces.find((p) => p.name === 'Lia'), g = c.pieces.find((p) => p.name === 'Guarda'); l.move = 1; c.turn.moveLeft = 1; g.da = 1; g.hp = { Corpo: { cur: 50, max: 50 } }; g.down = false; });
  await page.keyboard.press('Escape'); await m.tocar(3, 4); await page.click('[data-pop-act="Investida"]');
  if (await page.$('[data-act-pick]')) await page.locator('[data-act-pick]').first().click();
  await m.tocar(6, 4); await expect(page.locator('[data-act-confirm]')).toBeEnabled();
  if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/investida.png` });
  await page.click('[data-act-confirm]'); await page.click('[data-act-damage]');
  await expect(page.locator('.combat-sheet')).toContainText('Exposto');
  const l = await m.peca('Lia'), c = await m.combate();
  expect([l.x, l.y, c.turn.actions, c.turn.moveLeft]).toEqual([5, 4, 0, 0]);
  expect(l.mods.filter((x) => x.stat === 'DA').reduce((s, x) => s + x.valor, 0)).toBe(-2);
  expect((await m.peca('Guarda')).hp.Corpo.cur).toBeLessThan(50);
  await expect(page.locator('.chat-msg--combat').last()).toContainText('Investida');
});

test('Investida recusa alvo longe, encostado ou com algo no caminho; preso não investe', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por(...LIA, 3, 4); await m.por(...GUARDA, 8, 4); await m.lutar(); await m.darVez('Lia');
  const mira = async (x) => { await m.mudar((c, gx) => { c.pieces.find((p) => p.name === 'Lia').move = 1; c.turn.moveLeft = 1; c.pieces.find((p) => p.name === 'Guarda').x = gx; }, x); await page.keyboard.press('Escape'); await m.tocar(3, 4); await page.click('[data-pop-act="Investida"]'); if (await page.$('[data-act-pick]')) await page.locator('[data-act-pick]').first().click(); await m.tocar(x, 4); };
  await mira(8); await expect(page.locator('.combat-sheet')).toContainText('longe demais'); await expect(page.locator('[data-act-confirm]')).toBeDisabled();
  await mira(4); await expect(page.locator('.combat-sheet')).toContainText('já está ao alcance');
  await m.mudar((c) => { const i = 4 * c.map.w + 4; c.map.cells = c.map.cells.slice(0, i) + '1' + c.map.cells.slice(i + 1); });
  await mira(6); await expect(page.locator('.combat-sheet')).toContainText('no caminho');
  await m.mudar((c) => { c.pieces.find((p) => p.name === 'Lia').mods = [{ stat: 'Movimento', valor: -99, turnos: 1, efeito: 'Preso' }]; c.turn.moveLeft = 0; });
  await page.keyboard.press('Escape'); await m.tocar(3, 4); await expect(page.locator('[data-pop-act="Investida"]')).toBeDisabled();
});

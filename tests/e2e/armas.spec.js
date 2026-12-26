// @ts-check
/* As 11 armas no mapa: cada teste cobre o que só aquela arma faz. Os dados saem da fila que o teste escreve. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
const LIA = ['c:char1', 'jogadores'], GUARDA = ['n:npc1', 'npcs'], DRAGAO = ['b:besta1', 'bestiario'];
const CORPO = { 'Cabeça': 55, Peito: 85, 'Abdômen': 75, 'Braço Direito': 65 };
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });

/* Lia com a arma na mão, em (4,4); o Guarda em (x,4). Os dois rolam 1d6 em tudo e o Guarda tem DA 5. */
async function luta(page, arma, { x = 5, antes, peca = {}, magias, dragao } = {}) {
  await page.addInitScript(({ arma, magias }) => {
    window.__dados = [];
    const sorteia = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (b) => { if (b instanceof Uint32Array && b.length === 1 && window.__dados.length) { b[0] = window.__dados.shift() - 1; return b; } return sorteia(b); };
    const t = setInterval(() => {
      if (!window.__db || !window.ArcanoSistemas?.arcano) return;
      clearInterval(t);
      const a = window.ArcanoSistemas.arcano.combate.armas[arma];
      window.__db.stories.push({ id: 'arma', tab: 'Itens', title: a.nome, subtype: a.tipo, summary: '', tags: [], image: '', created_at: '2026-01-01', fields: { Combate: { uso: 'ataque', alvos: 'inimigos', atributo: a.atributo, alcance: a.alcance, forma: 'alvo', dano: [{ dados: a.dano, tipo: 'fisico' }], arma } } });
      const c = window.__db.characters[0];
      c.inventory = [{ refId: 'arma', name: a.nome, qty: 1, equipped: true }];
      if (magias) c.vitals.mana.cur = 10;
    }, 0);
  }, { arma, magias });
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por(...LIA, 4, 4); await m.por(...GUARDA, x, 4);
  if (dragao) await m.por(...DRAGAO, ...dragao);
  if (antes) await antes(m);
  await m.lutar(); await m.darVez('Lia');
  await m.mudar((c, a) => c.pieces.forEach((p) => {
    Object.keys(p.attrs).forEach((k) => { p.attrs[k] = 1; });
    p.da = 5; p.df = 0;
    if (p.name !== 'Lia') { p.hp = Object.fromEntries(Object.entries(a.corpo).map(([k, v]) => [k, { cur: v, max: v }])); p.down = false; p.effects = []; if (p.name === 'Guarda') Object.assign(p, a.peca); }
  }), { corpo: CORPO, peca });
  const jogo = {
    ...m,
    dados: (...l) => page.evaluate((d) => { window.__dados = d; }, l),
    escolher: async (grupo = 'Armas e itens', nome = null) => {
      await page.keyboard.press('Escape');
      if (!(await page.locator('[data-pop-act]').count())) await m.tocar(4, 4);
      await page.click(`[data-pop-act="${grupo}"]`);
      await page.locator('[data-act-pick]', { hasText: nome || new RegExp(arma === 'espadao' ? 'Espada de duas' : '^\\s*(?!Ataque desarmado)') }).last().click();
    },
    // dados: d6 do atributo, Destino, depois a parte sorteada e o dano.
    atacar: async (dados, alvo = [x, 4]) => { await jogo.escolher(); await m.tocar(...alvo); await jogo.dados(...dados); await page.click('[data-act-confirm]'); },
    ferir: async () => { await page.click('[data-act-damage]'); await expect(page.locator('.combat-sheet [data-act-cancel].cbtn--wide')).toBeVisible(); await page.click('.combat-sheet [data-act-cancel].cbtn--wide'); await page.waitForTimeout(200); },
    fim: async () => { const era = await m.vez(); await page.locator('[data-combat-endturn]').first().click(); await expect.poll(m.vez).not.toBe(era); await page.waitForTimeout(200); },
    vida: async (nome, parte) => (await m.peca(nome)).hp[parte].cur,
    fx: async (nome) => ((await m.peca(nome)).effects || []).map((e) => e.nome)
  };
  return jogo;
}

test('Espada: Guarda soma 1 de DA uma vez só e dura até o fim do próximo turno', async ({ page }) => {
  const j = await luta(page, 'espada');
  const guarda = async () => ((await j.peca('Lia')).mods || []).filter((x) => x.stat === 'DA').reduce((s, x) => s + x.valor, 0);
  await j.atacar([3, 6, 2, 4, 4, 4]); await j.ferir(); // Destino 6: d4 → 2, Peito
  expect(await j.vida('Guarda', 'Peito')).toBe(73);
  expect(await guarda()).toBe(1);
  await j.fim(); expect(await guarda()).toBe(1); // vale no turno do inimigo
  await j.fim(); expect(await guarda()).toBe(1);
  await j.atacar([3, 6, 2, 1, 1, 1]); await j.ferir(); expect(await guarda()).toBe(1); // não acumula
  await j.fim(); await j.fim(); await j.fim(); expect(await guarda()).toBe(0);
});

test('Espada de duas mãos: Varrer dá metade do dano a outro inimigo encostado', async ({ page }) => {
  const j = await luta(page, 'espadao', { dragao: [4, 5] });
  await j.atacar([3, 6, 2]);
  await expect(page.locator('[data-act-sweep]')).toContainText('Dragao');
  await j.dados(3, 10, 8); // parte do Dragão, depois 2d10 = 18
  await j.ferir();
  expect(await j.vida('Guarda', 'Peito')).toBe(67);
  expect(Object.values((await j.peca('Dragao')).hp).reduce((s, x) => s + x.max - x.cur, 0)).toBe(9);
});

test('Adaga: Destino 7 escolhe a parte; escondida, escolhe sempre, dobra os dados e se revela', async ({ page }) => {
  const j = await luta(page, 'adaga');
  await j.atacar([3, 7]);
  await expect(page.locator('[data-act-part]')).toHaveValue('Cabeça'); // a vital com menos vida
  await page.selectOption('[data-act-part]', 'Peito');
  await j.dados(5, 6); await j.ferir();
  expect(await j.vida('Guarda', 'Peito')).toBe(74);
  await j.fim(); await j.fim();
  await j.mudar((c) => { c.pieces.find((p) => p.name === 'Lia').effects = [{ nome: 'Escondido', turnos: 0 }]; });
  await j.atacar([5, 1]);
  await expect(page.locator('.combat-sheet')).toContainText('Emboscada');
  await expect(page.locator('[data-act-part]')).toBeVisible();
  await j.dados(6, 6, 6, 6); await j.ferir();
  expect(await j.vida('Guarda', 'Cabeça')).toBe(31);
  expect(await j.fx('Lia')).not.toContain('Escondido');
});

test('Machado: sangra 1d4 na mesma parte no fim do turno do alvo, com a DF cortando', async ({ page }) => {
  const j = await luta(page, 'machado', { peca: { df: 4 } });
  await j.atacar([3, 6, 2, 8, 8]); await j.ferir(); // 16 com DF 4 = 8
  expect(await j.vida('Guarda', 'Peito')).toBe(77);
  expect(await j.fx('Guarda')).toEqual(['Sangramento']);
  await j.fim(); expect(await j.vida('Guarda', 'Peito')).toBe(77);
  await j.dados(4); await j.fim();
  expect(await j.vida('Guarda', 'Peito')).toBe(75);
  expect(await j.fx('Guarda')).toEqual([]);
  expect(await page.evaluate(() => window.__db.mesa_messages.some((x) => /sangra: perde \*\*2\*\* em Peito/.test(x.body)))).toBe(true);
});

test('Martelo: ignora um nível de DF', async ({ page }) => {
  const j = await luta(page, 'martelo', { peca: { df: 4 } });
  await j.atacar([3, 6, 2, 6, 6, 6]); await j.ferir(); // DF 4 vira 3: corta 35%
  expect(await j.vida('Guarda', 'Peito')).toBe(73);
});

test('Lança: alcança 2q, aliado no caminho não dá cobertura e inimigo dá', async ({ page }) => {
  const j = await luta(page, 'lanca', { x: 6, dragao: [5, 4] });
  await j.mudar((c) => { c.pieces.find((p) => p.name === 'Dragao').owner = '00000000-0000-0000-0000-00000000000b'; });
  await j.atacar([2, 3]);
  await expect(page.locator('.combat-results')).toContainText('DA 5');
  await expect(page.locator('.combat-results')).toContainText('Acertou');
  await expect(page.locator('.combat-sheet')).not.toContainText('metade dos dados');
  await page.locator('.combat-sheet [data-act-cancel]').first().click();
  await j.mudar((c) => { c.pieces.find((p) => p.name === 'Dragao').owner = null; });
  await j.atacar([2, 3]);
  await expect(page.locator('.combat-results')).toContainText('DA 7 (+2 cobertura)');
});

test('Chicote: prende a até 3q, não prende em turnos seguidos e volta a prender depois', async ({ page }) => {
  const j = await luta(page, 'chicote', { x: 7 });
  const anda = async () => (await j.combate()).turn.moveLeft;
  const bate = async () => { await j.atacar([3, 6, 2, 1, 1]); await j.ferir(); };
  await bate(); await j.fim();
  expect(await j.vez()).toBe('Guarda'); expect(await anda()).toBe(0);
  await j.tocar(7, 4); await expect(page.locator('[data-combat-dash]')).toBeDisabled();
  await j.fim(); await bate(); await j.fim();
  expect(await anda()).toBeGreaterThan(0);
  await j.fim(); await bate(); await j.fim();
  expect(await anda()).toBe(0);
});

test('Manoplas: dois golpes na mesma ação, cada um com teste e parte próprios', async ({ page }) => {
  const j = await luta(page, 'manoplas');
  await j.atacar([3, 6, 1, 1, 2, 2]); // o segundo Destino é 1: total 3, erra
  await expect(page.locator('.combat-results li')).toHaveCount(2);
  await expect(page.locator('.combat-results li').nth(0)).toContainText('Acertou');
  await expect(page.locator('.combat-results li').nth(1)).toContainText('Errou');
  await page.locator('.combat-sheet [data-act-cancel]').first().click();
  await j.atacar([3, 6, 6, 5, 2, 2]);
  await page.evaluate(() => { window.__dados = []; });
  await j.ferir();
  expect((await j.combate()).turn.actions).toBe(0);
  const msg = await page.evaluate(() => window.__db.mesa_messages.at(-1).data);
  expect(msg.rolls).toHaveLength(2); expect(msg.damage).toHaveLength(2);
});

test('Arco: metade dos dados com inimigo encostado, inteiro de longe', async ({ page }) => {
  const j = await luta(page, 'arco', { x: 12 });
  await j.atacar([3, 6, 2, 5, 5, 5]); await j.ferir();
  expect(await j.vida('Guarda', 'Peito')).toBe(70);
  await j.mudar((c) => { c.pieces.find((p) => p.name === 'Guarda').x = 5; }); await j.fim(); await j.fim();
  await j.atacar([3, 6, 2, 5], [5, 4]);
  await expect(page.locator('.combat-sheet')).toContainText('metade dos dados');
  await j.dados(5); await j.ferir();
  expect(await j.vida('Guarda', 'Peito')).toBe(65);
});

test('Besta: depois de atirar, a arma vira recarregar e gasta a ação', async ({ page }) => {
  const j = await luta(page, 'besta', { x: 12 });
  await j.atacar([3, 6, 2, 5, 5, 5, 5, 5, 5]); await j.ferir();
  expect(await j.vida('Guarda', 'Peito')).toBe(55);
  await j.fim(); await j.fim(); await j.tocar(4, 4); await page.click('[data-pop-act="Armas e itens"]');
  await expect(page.locator('[data-act-pick]')).toHaveText([/Ataque desarmado/, /Recarregar Besta/]);
  await page.locator('[data-act-pick]').last().click(); await page.click('[data-act-confirm]');
  await expect.poll(() => j.fx('Lia')).toEqual([]);
  expect((await j.combate()).turn.actions).toBe(0);
  await page.locator('.combat-sheet [data-act-cancel]').first().click(); await j.fim(); await j.fim();
  await j.escolher(); await expect(page.locator('.combat-sheet__head')).not.toContainText('Recarregar');
});

test('Cajado: +1 nas magias enquanto equipado e usa a maior entre Inteligência e Sabedoria', async ({ page }) => {
  const j = await luta(page, 'cajado', { magias: true });
  await j.mudar((c) => { c.pieces.find((p) => p.name === 'Lia').attrs.Sabedoria = 2; });
  await j.escolher('Magias', 'Raio'); await j.tocar(5, 4); await j.dados(2, 2); await page.click('[data-act-confirm]');
  await expect(page.locator('.combat-roll__total')).toHaveText('5'); // 2 + 2 + 1
  await page.locator('.combat-sheet [data-act-cancel]').first().click();
  await j.atacar([2, 2, 2]);
  await expect(page.locator('.combat-roll')).toContainText('Sabedoria 2d6');
  await expect(page.locator('.combat-roll__total')).toHaveText('6'); // o bônus é só das magias
});

test('partes vitais: cabeça a 0 derruba, braço a 0 não', async ({ page }) => {
  const j = await luta(page, 'espada');
  await j.mudar((c) => { const h = c.pieces.find((p) => p.name === 'Guarda').hp; h['Braço Direito'].cur = 3; h['Cabeça'].cur = 3; });
  await j.atacar([3, 6, 4, 4, 4, 4]); await j.ferir();
  expect(await j.vida('Guarda', 'Braço Direito')).toBe(0); expect((await j.peca('Guarda')).down).toBe(false);
  await j.fim(); await j.fim(); await j.tocar(5, 4);
  await expect(page.locator('.combat-pop__vital')).toHaveText(/Partes vitais\s*Cabeça 3\/55\s*Peito 85\/85\s*Abdômen 75\/75/);
  await j.atacar([3, 6, 1, 4, 4, 4]); await j.ferir();
  expect((await j.peca('Guarda')).down).toBe(true);
});

test('esconder: à vista não dá; atrás da parede testa, gasta a ação e tira da mira', async ({ page }) => {
  const j = await luta(page, 'adaga', { x: 9 });
  await j.tocar(4, 4); await page.click('[data-combat-hide]');
  await expect(page.locator('body')).toContainText('Guarda está vendo Lia');
  expect((await j.combate()).turn.actions).toBe(1);
  await j.mudar((c) => { const { w } = c.map, cs = [...c.map.cells]; for (let y = 0; y < c.map.h; y++) cs[y * w + 7] = '1'; c.map.cells = cs.join(''); });
  await j.dados(6, 12, 1, 1); await page.click('[data-combat-hide]');
  await expect.poll(() => j.fx('Lia')).toEqual(['Escondido']);
  expect((await j.combate()).turn.actions).toBe(0);
  // O Mestre marca à mão quem está no escuro.
  await j.tocar(9, 4); await page.click('[data-pc="edit"]');
  await page.click('[data-cp-away]');
  await expect.poll(() => j.fx('Guarda')).toEqual(['Escondido']);
});

test('jogador não vê criatura escondida', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por(...LIA, 4, 4); await m.por(...GUARDA, 6, 4); await m.lutar();
  const linha = await page.evaluate(() => JSON.stringify(window.__db.mesa_combates.slice(-1)[0]));
  const outra = await page.context().newPage();
  const j = await abrirMesa(outra, 'jogador');
  const poe = (fx) => outra.evaluate(([l, e]) => { const c = JSON.parse(l); c.map.fog = 'nenhuma'; c.pieces.find((p) => p.name === 'Guarda').effects = e; window.__db.mesa_combates = [c]; window.__emit('mesa_combates', 'INSERT', c); }, [linha, fx]);
  await poe([]); await outra.waitForTimeout(400); if (!(await outra.locator('.combat-order').count())) await outra.click('[data-chat-tool="combate"]');
  await expect(outra.locator('.combat-order')).toContainText('Guarda');
  await poe([{ nome: 'Escondido', turnos: 0 }]);
  await expect(outra.locator('.combat-order')).not.toContainText('Guarda');
  expect(outra.erros).toEqual([]); void j;
});

test('criar item: escolher a arma preenche os blocos e a regra', async ({ page }) => {
  const { isolar } = require('../apoio/mesa');
  await isolar(page, 'mestre'); await page.addInitScript(() => { window.__TIER = 'platina'; });
  await page.goto('/index.html?skipIntro#/Itens/criar'); await page.waitForSelector('.oficina[data-bound]');
  await page.fill('[data-c="base.nome"]', 'Arco de Mirra'); await page.selectOption('[data-c="base.arma"]', 'arco');
  await expect(page.locator('[data-c="dano.0.dados"]')).toHaveValue('3d8');
  await expect(page.locator('[data-c="alcance.alcance"]')).toHaveValue('8');
  await expect(page.locator('[data-c="acerto.atributo"]')).toHaveValue('Destreza');
  await expect(page.locator('[data-op="arma_dist"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.oficina__lado .carta')).toContainText('Cadência: atira todo turno');
  await page.fill('[data-c="dano.0.dados"]', '4d8'); await page.click('.oficina__lado [type="submit"]');
  await expect.poll(() => page.evaluate(() => window.__db.stories.find((x) => x.title === 'Arco de Mirra')?.fields.Combate)).toMatchObject({ arma: 'arco', alcance: 8, dano: [{ dados: '4d8' }] });
  await expect(page.locator('.folha')).toContainText('O mapa faz isso sozinho');
});

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('balão e dois golpes das Manoplas cabem na tela', async ({ page }) => {
    const j = await luta(page, 'manoplas');
    await j.tocar(4, 4);
    await expect(page.locator('[data-combat-hide]')).toBeVisible();
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/cel-balao.png` });
    const cabe = (sel) => page.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; });
    expect(await cabe('.combat-pop')).toBe(true);
    await j.atacar([3, 6, 1, 3, 6, 2]);
    await expect(page.locator('.combat-results li')).toHaveCount(2);
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/cel-golpes.png` });
    expect(await cabe('.combat-sheet')).toBe(true);
    await expect(page.locator('[data-act-damage]')).toBeInViewport();
  });
});

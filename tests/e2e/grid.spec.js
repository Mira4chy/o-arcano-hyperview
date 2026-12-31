// O grid de exemplo: ao criar, na página, nas cartas, nas habilidades e na ficha.
const { test, expect } = require('@playwright/test');
const { isolar, abrirMesa } = require('../apoio/mesa.js');

const luta = (c) => ({ v: 1, uso: 'ataque', acao: 'acao', alvos: 'inimigos', atributo: 'Força', alcance: 1, forma: 'alvo', tamanho: 1, largura: 1, dano: [{ dados: '2d6', bonus: 0, tipo: 'fisico', elemento: '' }], mods: [], efeitos: [], custo: null, nota: '', ...c });
const arma = (id, title, c) => ({ id, tab: 'Itens', title, subtype: 'arma_dist', summary: '', tags: [], image_url: '', body_html: '', created_at: '2026-01-01', fields: { Combate: luta(c) } });
const ITENS = [arma('ar1', 'Arco Longo', { alcance: 6 }), arma('ar2', 'Bomba', { alcance: 5, forma: 'raio', tamanho: 2, alvos: 'todos' }), arma('ar3', 'Leque', { alcance: 0, forma: 'cone', tamanho: 3 }), arma('ar4', 'Tremor', { alcance: 0, forma: 'raio', tamanho: 2 }), arma('ar5', 'Eclipse', { alcance: 60, forma: 'raio', tamanho: 30 })];
const abrir = async (page, rota, espera = '.folha, .acervo, .oficina[data-bound]') => {
  await isolar(page, 'mestre');
  await page.addInitScript((e) => {
    window.__TIER = 'platina'; window.__EXTRA = e;
    const t = setInterval(() => { if (window.__db) { clearInterval(t); window.__db.characters[0].inventory = [{ refId: 'ar1', name: 'Arco Longo', qty: 1, equipped: true }, { refId: 'ar2', name: 'Bomba', qty: 2 }, { name: 'Pedra', qty: 1 }]; } }, 0);
  }, ITENS);
  await page.goto(`/index.html?skipIntro#/${rota}`);
  await page.waitForSelector(espera);
};
const quadrados = (l) => l.locator('.grid__area').first().evaluate((p) => (p.getAttribute('d').match(/M/g) || []).length);
/* Ponto na tela do quadrado (x, y), contando de quem usa. */
const ponto = (page, x, y) => page.locator('.grid--vivo').evaluate((s, [cx, cy]) => { s.scrollIntoView({ block: 'center', behavior: 'instant' }); const m = s.getScreenCTM(); return [m.a * (cx + .5) + m.e, m.d * (cy + .5) + m.f]; }, [x, y]);
/* Ao abrir uma página o site volta ao topo depois de um instante: espera isso antes de tocar. */
const tocar = async (page, x, y) => { await page.waitForTimeout(300); await page.mouse.click(...(await ponto(page, x, y))); };
const diz = (page) => page.locator('[data-grid] [role=status]');

test('ao criar, o desenho acompanha os números', async ({ page }) => {
  await abrir(page, 'Magias/criar');
  const d = page.locator('[data-bloco="alcance"] .grid');
  expect(await quadrados(page.locator('[data-bloco="alcance"]'))).toBe(1);
  await page.fill('[data-c="alcance.alcance"]', '4');
  await page.selectOption('[data-c="alcance.forma"]', 'raio');
  await page.fill('[data-c="alcance.tamanho"]', '2');
  expect(await quadrados(page.locator('[data-bloco="alcance"]'))).toBe(13);
  await expect(d).toHaveAttribute('aria-label', /raio de 2q, a até 4q/);
  expect(await quadrados(page.locator('.oficina__lado .carta'))).toBe(13);
  await page.selectOption('[data-c="alcance.forma"]', 'quadrado');
  await page.fill('[data-c="alcance.tamanho"]', '3'); await page.fill('[data-c="alcance.largura"]', '2');
  expect(await quadrados(page.locator('[data-bloco="alcance"]'))).toBe(6);
  await expect(page.locator('[data-c="alcance.largura"]')).toBeFocused();
  await page.selectOption('[data-c="acerto.alvos"]', 'proprio'); await page.selectOption('[data-c="alcance.forma"]', 'alvo');
  await expect(d).toHaveCount(0); // só em si mesmo: nada a mostrar
  expect(page.erros).toEqual([]);
});

test('exemplo vivo: toque, arrasto e setas miram; a área para no alcance', async ({ page }) => {
  await abrir(page, 'Itens/ar2');
  await expect(diz(page)).toHaveText('Atinge 2 inimigos e 1 aliado.');
  await tocar(page, 0, 0);
  await expect(diz(page)).toContainText('quem usa');
  await tocar(page, 7, 0);
  await expect(page.locator('[data-grid]')).toHaveAttribute('data-mira', '5,0');
  await page.mouse.move(...(await ponto(page, 1, 0))); await page.mouse.down();
  await page.mouse.move(...(await ponto(page, 3, 1)), { steps: 4 }); await page.mouse.up();
  await expect(page.locator('[data-grid]')).toHaveAttribute('data-mira', '3,1');
  await page.mouse.move(...(await ponto(page, 1, 1)));
  await expect(page.locator('[data-grid]')).toHaveAttribute('data-mira', '3,1'); // soltou, parou
  await page.focus('.grid--vivo'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-grid]')).toHaveAttribute('data-mira', '2,0');
  expect(new URL(page.url()).hash).toBe('#/Itens/ar2'); // as setas não trocam de página
  expect(page.erros).toEqual([]);
});

test('alvo único diz por que não acerta; cone vira; ao redor não mira; área enorme avisa', async ({ page }) => {
  await abrir(page, 'Itens/ar1');
  await expect(diz(page)).toHaveText('Atinge 1 inimigo.');
  await tocar(page, 1, 2);
  await expect(diz(page)).toHaveText('Não há ninguém aí.');
  const longe = await page.locator('.grid__inimigo').evaluateAll((l) => l.map((p) => p.getAttribute('d').match(/[\d.-]+/g).slice(0, 2).map((x) => Math.floor(+x))).sort((a, b) => b[0] - a[0])[0]);
  await tocar(page, ...longe);
  await expect(diz(page)).toHaveText(`Fora do alcance: está a ${longe[0]}q e alcança 6q.`);
  await page.goto('/index.html?skipIntro#/Itens/ar3'); await page.waitForSelector('text=Leque');
  await tocar(page, -2, 0);
  expect(await page.locator('[data-grid] .grid__area').evaluate((p) => p.getAttribute('d').match(/M(-?\d+)/g).every((x) => +x.slice(1) < 0))).toBe(true);
  await page.goto('/index.html?skipIntro#/Itens/ar4'); await page.waitForSelector('text=Tremor');
  await expect(page.locator('.grid--vivo')).toHaveCount(0);
  await expect(diz(page)).toContainText('Atinge');
  await page.goto('/index.html?skipIntro#/Itens/ar5'); await page.waitForSelector('text=Eclipse');
  await expect(page.locator('[data-grid]')).toContainText('passa deste desenho');
  expect(page.erros).toEqual([]);
});

test('cartas da lista mostram a área; no celular nada sobra para os lados', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, 'Itens');
  expect(await quadrados(page.locator('.acervo__peca', { hasText: 'Bomba' }))).toBe(13);
  await page.locator('.acervo__peca', { hasText: 'Bomba' }).click();
  await page.waitForSelector('.folha');
  await expect(page.locator('.folha__carta .grid')).toHaveCount(0); // a página já tem o grande
  await tocar(page, 2, 1);
  await expect(page.locator('[data-grid]')).toHaveAttribute('data-mira', '2,1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('habilidade de criatura abre o grid numa janela', async ({ page }) => {
  await abrir(page, 'Bestiario/criar');
  await page.fill('[data-c="base.nome"]', 'Garça'); await page.fill('[data-c="vida.0.hp"]', '9'); await page.selectOption('[data-c="atributos.da"]', 'Destreza');
  await page.click('[data-mais-linha="habilidades"], [data-poe="habilidades"]');
  if (!(await page.locator('[data-c="habilidades.0.base.nome"]').count())) await page.click('[data-mais-linha="habilidades"]');
  await page.fill('[data-c="habilidades.0.base.nome"]', 'Grito');
  await page.selectOption('[data-c="habilidades.0.alcance.forma"]', 'cone'); await page.fill('[data-c="habilidades.0.alcance.tamanho"]', '3');
  expect(await quadrados(page.locator('[data-desenho="habilidades.0.alcance"]'))).toBeGreaterThan(6);
  await page.selectOption('[data-c="habilidades.0.acerto.atributo"]', 'Destreza'); await page.fill('[data-c="habilidades.0.dano.0.dados"]', '1d6');
  await page.click('.oficina__lado [type=submit]');
  await page.click('.folha [data-ver-grid]');
  await expect(page.locator('dialog.janela h2')).toHaveText('Grito');
  await expect(page.locator('dialog.janela [role=status]')).toContainText('Atinge');
  await page.click('dialog.janela [data-fecha]');
  await expect(page.locator('dialog.janela')).toHaveCount(0);
  expect(page.erros).toEqual([]);
});

test('ficha: magia, arma equipada e item da mochila abrem o grid', async ({ page }) => {
  await abrir(page, 'Persona/char1', '.char-sheet, [data-ver-grid]');
  await expect(page.locator('.eq-slot [data-ver-grid]')).toHaveCount(1);
  await expect(page.locator('.inv-list [data-ver-grid]')).toHaveCount(1); // a pedra avulsa não tem
  expect(await page.locator('.spell-card [data-ver-grid]').count()).toBeGreaterThan(0);
  await page.locator('.eq-slot [data-ver-grid]').evaluate((b) => b.click());
  await expect(page.locator('dialog.janela h2')).toHaveText('Arco Longo');
  expect(page.erros).toEqual([]);
});

test('no mapa, cada opção de ação mostra a área antes de usar', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await m.por('c:char1', 'jogadores', 4, 4); await m.por('n:npc1', 'npcs', 8, 4); await m.lutar(); await m.darVez('Lia');
  await m.tocar(4, 4); await page.click('[data-pop-act="Magias"]');
  await expect(page.locator('[data-act-pick]', { hasText: 'Raio' }).locator('.grid--mini')).toBeVisible();
  expect(page.erros).toEqual([]);
});

/* O banco guarda à parte a coluna grande, e o aviso em tempo real chega sem ela quando ela não mudou. */
test('aviso sem as peças não some com ninguém: Mestre pinta e tudo continua', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('c:char1', 'jogadores', 4, 4); await m.por('n:npc1', 'npcs', 8, 4); await page.keyboard.press('Escape');
  await page.evaluate(() => { window.__semColunas = ['pieces']; });
  await page.click('[data-combat-tool="pencil"]'); await page.click('[data-palette-tab="obj"]'); await page.click('[data-combat-terrain="M"]');
  await m.tocar(6, 6); await page.waitForTimeout(700);
  await expect(page.locator('[data-chat-tool-panel]')).toContainText('Lia'); await expect(page.locator('[data-chat-tool-panel]')).toContainText('Guarda');
  // Pôr outra peça depois não apaga as que já estavam no banco.
  await page.keyboard.press('Escape'); await page.click('[data-combat-tool="select"]'); await m.por('b:besta1', 'bestiario', 10, 8); await page.waitForTimeout(600);
  expect((await m.combate()).pieces.map((p) => p.name).sort()).toEqual(['Dragao', 'Guarda', 'Lia']);
});
test('aviso sem as peças ou sem o mapa não apaga a tela do jogador', async ({ page }) => {
  const m = await abrirMesa(page, 'jogador');
  await page.evaluate(() => {
    const n = 256, c = { id: 'cj', mesa_id: window.__db.mesas[0].id, status: 'ativo', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', map: { w: 16, h: 16, cells: '0'.repeat(n), revealed: '0'.repeat(n), fog: 'ambos', vision: 12, started: true }, pieces: [{ id: 'a', kind: 'char', ref: 'char1', name: 'Lia', owner: '00000000-0000-0000-0000-00000000000b', x: 5, y: 5, size: 1, attrs: {}, effects: [], hp: { Corpo: { cur: 20, max: 20 } } }], turn: { order: ['a'], index: 0, round: 1 } };
    window.__db.mesa_combates.push(c); window.__emit('mesa_combates', 'INSERT', c);
  });
  await page.waitForSelector('[data-combat-canvas]'); await page.waitForTimeout(500);
  const claro = () => page.evaluate(() => { const c = document.querySelector('[data-combat-canvas]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0, t = 0; for (let i = 0; i < d.length; i += 400) { t++; if (d[i] + d[i + 1] + d[i + 2] > 120) k++; } return k / t; });
  expect(await claro()).toBeGreaterThan(0.5);
  for (const falta of [['pieces'], ['map'], ['pieces', 'map']]) {
    await page.evaluate((f) => { window.__semColunas = f; }, falta);
    await m.mudar((c) => { c.turn.round += 1; }); await page.waitForTimeout(500);
    expect(await claro()).toBeGreaterThan(0.5);
  }
});

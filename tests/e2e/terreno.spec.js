// @ts-check
/* Pisos e objetos do mapa: o que cada um bloqueia e como as ferramentas mexem neles. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });
const em = async (m, x, y) => { const { map } = await m.combate(); const i = y * map.w + x; return [map.piso[i], map.obj[i], map.cells[i]].join(''); };
const escolhe = async (page, aba, id) => { await page.click(`[data-palette-tab="${aba}"]`); await page.click(`[data-combat-terrain="${id}"]`); };

test('cada objeto bloqueia o que promete', async ({ page }) => {
  await abrirMesa(page);
  const r = await page.evaluate(() => {
    const T = window.ArcanoTerreno, out = {};
    for (const { id } of [...T.PISOS, ...T.OBJETOS]) { const m = T.normaliza({ w: 1, h: 1, cells: '0' }); T.pinta(m, 0, id); out[id] = m.cells + (T.tapa(m, 0, 0) ? 'x' : ''); }
    return out;
  });
  expect(r).toEqual({ 0: '0', m: '0', g: '0', t: '0', s: '0', a: '2', l: '0', 2: '2', 1: '1x', W: '1x', D: '1x', A: '1x', P: '1', C: '1', B: '1', M: '1', T: '0', F: '1' });
});

test('mapa antigo, só com chão e parede, continua igual', async ({ page }) => {
  await abrirMesa(page);
  const r = await page.evaluate(() => { const m = window.ArcanoTerreno.normaliza({ w: 4, h: 1, cells: '01 2' }); return [m.cells, m.piso, m.obj]; });
  expect(r).toEqual(['01 2', '00 2', ' 1  ']);
});

test('lápis põe árvore na grama e a borracha tira um de cada vez', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await page.click('[data-combat-tool="pencil"]');
  await escolhe(page, 'piso', 'g'); await m.tocar(4, 4);
  await escolhe(page, 'obj', 'A'); await m.tocar(4, 4);
  await expect.poll(() => em(m, 4, 4)).toBe('gA1');
  await page.click('[data-combat-tool="erase"]'); await m.tocar(4, 4);
  await expect.poll(() => em(m, 4, 4)).toBe('g 0');
  await m.tocar(4, 4);
  await expect.poll(() => em(m, 4, 4)).toBe('   ');
});

test('balde troca o piso todo e desfazer volta', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await page.click('[data-combat-tool="fill"]'); await escolhe(page, 'piso', 's'); await m.tocar(3, 3);
  await expect.poll(async () => [...(await m.combate()).map.piso].filter((c) => c === 's').length).toBe(24 * 16);
  await page.click('[data-combat-undo]');
  await expect.poll(async () => [...(await m.combate()).map.piso].filter((c) => c === '0').length).toBe(24 * 16);
});

test('o Mestre abre e fecha a porta com um toque', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa();
  await page.click('[data-combat-tool="pencil"]'); await escolhe(page, 'obj', 'D'); await m.tocar(6, 5);
  await page.click('[data-combat-tool="select"]');
  await m.tocar(6, 5); await expect.poll(() => em(m, 6, 5)).toBe('0o0');
  await m.tocar(6, 5); await expect.poll(() => em(m, 6, 5)).toBe('0D1');
});

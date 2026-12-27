// @ts-check
/* O mesmo mapa em 3D: ferramentas, toques, golpes e volta para o 2D. */
const { test, expect } = require('@playwright/test');
const { abrirMesa } = require('../apoio/mesa');
test.describe.configure({ mode: 'parallel' });
test.afterEach(async ({ page }) => { expect(page.erros || []).toEqual([]); });

async function em3d(page) {
  await page.click('[data-combat-3d]');
  await page.waitForFunction(() => document.querySelector('.combat-gl')?.mesa?.zoom > 0, null, { timeout: 25_000 });
  await page.waitForTimeout(400);
  // Onde fica, na tela, o centro de um quadrado.
  const ponto = (x, y, alto = 0) => page.evaluate(([a, b, h]) => { const c = document.querySelector('.combat-gl'), r = c.getBoundingClientRect(), [px, py] = c.mesa.projeta(a + 0.5, h, b + 0.5); return [r.left + px, r.top + py]; }, [x, y, alto]);
  return { ponto, tocar: async (x, y, alto) => { await page.mouse.click(...(await ponto(x, y, alto))); await page.waitForTimeout(300); } };
}
const celula = async (m, x, y) => { const { map } = await m.combate(); return map.obj[y * map.w + x]; };

test('desenha no 3D e a escolha fica no aparelho', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); const d = await em3d(page);
  await page.click('[data-combat-tool="pencil"]'); await page.click('[data-palette-tab="obj"]'); await page.click('[data-combat-terrain="W"]');
  await d.tocar(12, 8); await d.tocar(9, 6);
  expect([await celula(m, 12, 8), await celula(m, 9, 6)]).toEqual(['W', 'W']);
  await page.click('[data-combat-gira]'); await page.waitForTimeout(900);
  await page.keyboard.press('q'); await expect.poll(() => page.evaluate(() => document.querySelector('.combat-gl').mesa.giroQ)).toBe(2); await page.waitForTimeout(900);
  await d.tocar(12, 10); expect(await celula(m, 12, 10)).toBe('W');
  expect(await page.evaluate(() => localStorage.getItem('arcano-grid-3d'))).toBe('true');
  await page.click('[data-combat-3d]'); await expect(page.locator('.combat-gl')).toHaveCount(0);
  await m.tocar(3, 3); expect(await celula(m, 3, 3)).toBe('W');
});

test('no 3D: porta abre no toque, peça anda arrastando, fundo move a câmera', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('n:npc1', 'npcs', 10, 8); await page.keyboard.press('Escape');
  await m.mudar((c) => { window.ArcanoTerreno.normaliza(c.map); window.ArcanoTerreno.pinta(c.map, 8 * c.map.w + 14, 'D'); });
  const d = await em3d(page);
  await d.tocar(14, 8, 0.5); expect(await celula(m, 14, 8)).toBe('o');
  await page.mouse.move(...(await d.ponto(10, 8, 0.3))); await page.mouse.down(); await page.mouse.move(...(await d.ponto(11, 9)), { steps: 5 }); await page.mouse.move(...(await d.ponto(11, 10)), { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(400);
  expect(await m.peca('Guarda')).toMatchObject({ x: 11, y: 10 });
  const foco = () => page.evaluate(() => { const f = document.querySelector('.combat-gl').mesa.foco; return [f.x, f.z]; });
  const antes = await foco(), p = await d.ponto(13, 5); await page.keyboard.press('Escape');
  await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move(p[0] + 90, p[1] - 40, { steps: 6 }); await page.mouse.up();
  expect(await foco()).not.toEqual(antes);
});

test('o resultado do ataque vira golpe e número de dano', async ({ page }) => {
  const m = await abrirMesa(page); await m.novoMapa(); await m.por('c:char1', 'jogadores', 10, 8); await m.por('n:npc1', 'npcs', 11, 8); await page.keyboard.press('Escape');
  await em3d(page);
  const visto = await page.evaluate(async () => {
    const c = window.__db.mesa_combates.slice(-1)[0], id = (n) => c.pieces.find((p) => p.name === n).id, M = document.querySelector('.combat-gl').mesa, avisos = [], era = M.avisa;
    M.avisa = (...a) => { avisos.push(a.slice(0, 2)); era(...a); };
    const row = { id: 'golpe1', mesa_id: c.mesa_id, user_id: 'x', kind: 'combate', body: '', speaker: { name: 'Lia' }, created_at: new Date().toISOString(), data: { action: 'Espada', peca: id('Lia'), lines: [{ target: 'Guarda', id: id('Guarda'), hit: true, dealt: 7, caiu: false, text: '7' }] } };
    window.__emit('mesa_messages', 'INSERT', row);
    const fim = Date.now() + 12000; while (!avisos.length && Date.now() < fim) await new Promise((r) => setTimeout(r, 60));
    return avisos.map(([p, texto]) => [p === id('Guarda'), String(texto).replace('−', '-')]);
  });
  expect(visto[0]).toEqual([true, '-7']);
});

test('jogador em 3D não recebe o que está na névoa', async ({ page }) => {
  const m = await abrirMesa(page, 'jogador');
  await page.evaluate(() => { const n = 24 * 16, c = { id: 'cj', mesa_id: window.__db.mesas[0].id, status: 'ativo', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', map: { w: 24, h: 16, cells: '0'.repeat(n), revealed: '1'.repeat(30) + '0'.repeat(n - 30), fog: 'manual', vision: 12, started: true }, pieces: [{ id: 'a', kind: 'avulso', name: 'Vista', x: 2, y: 0, size: 1, hp: { Corpo: { cur: 5, max: 5 } } }, { id: 'b', kind: 'avulso', name: 'Oculta', x: 20, y: 14, size: 1, hp: { Corpo: { cur: 5, max: 5 } } }], turn: { round: 1, index: 0, order: ['a', 'b'] } }; window.__db.mesa_combates.push(c); window.__emit('mesa_combates', 'INSERT', c); });
  await page.waitForSelector('[data-combat-canvas]'); await em3d(page);
  expect(await page.evaluate(() => [...document.querySelector('.combat-gl').mesa.minis.keys()])).toEqual(['a']);
});

// Abre a mesa de teste com o banco de mentira. Os arquivos vêm direto do disco.
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
const BANCO = fs.readFileSync(path.join(__dirname, 'banco-falso.js'), 'utf8');
const MESA = '11111111-1111-1111-1111-111111111111';
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml' };

async function isolar(page, papel) {
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message));
  await page.addInitScript((r) => { window.__ROLE = r; }, papel);
  await page.route('**/*', (rota) => {
    const url = new URL(rota.request().url());
    if (/supabase-js/.test(url.href)) return rota.fulfill({ contentType: 'text/javascript', body: BANCO });
    if (url.protocol === 'data:' || url.protocol === 'blob:') return rota.continue();
    if (url.hostname !== '127.0.0.1') return rota.abort();
    const arquivo = path.join(RAIZ, decodeURIComponent(url.pathname.slice(1)) || 'index.html');
    if (!fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) return rota.fulfill({ status: 404, body: '' });
    const ext = arquivo.split('.').pop();
    return rota.fulfill({ contentType: `${TIPO[ext] || 'application/octet-stream'}; charset=utf-8`, body: fs.readFileSync(arquivo) });
  });
}

async function abrirMesa(page, papel = 'mestre') {
  await isolar(page, papel);
  await page.goto(`/index.html?skipIntro#/Mesas/${MESA}`);
  await page.waitForSelector('[data-chat]');
  const m = {
    combate: () => page.evaluate(() => structuredClone(window.__db.mesa_combates.slice(-1)[0])),
    peca: async (nome) => (await m.combate()).pieces.find((p) => p.name === nome),
    ordem: async () => { const c = await m.combate(); return c.turn.order.map((id) => c.pieces.find((p) => p.id === id)?.name); },
    vez: async () => { const c = await m.combate(); return c.pieces.find((p) => p.id === c.turn.order[c.turn.index])?.name; },
    // Como se outra pessoa tivesse gravado no banco.
    mudar: async (fn, arg) => { await page.evaluate(`(() => { const c = window.__db.mesa_combates.slice(-1)[0]; (${fn})(c, ${JSON.stringify(arg ?? null)}); window.__emit('mesa_combates', 'UPDATE', c); })()`); await page.waitForTimeout(260); },
    ponto: async (x, y) => page.evaluate(([cx, cy]) => { const r = document.querySelector('[data-combat-canvas]').getBoundingClientRect(); const cs = r.width / window.__db.mesa_combates.slice(-1)[0].map.w; return [r.left + (cx + 0.5) * cs, r.top + (cy + 0.5) * cs]; }, [x, y]),
    tocar: async (x, y) => { await page.mouse.click(...(await m.ponto(x, y))); await page.waitForTimeout(220); },
    sim: async () => { await page.click('[data-dlg="yes"]'); await page.waitForTimeout(220); },
    novoMapa: async () => {
      if (!(await page.$('[data-combat-new]'))) await page.click('[data-chat-tool="combate"]');
      await page.click('[data-combat-new]');
      await page.click('[data-start-blank]');
      await page.waitForSelector('[data-combat-canvas]');
      await page.waitForTimeout(300);
    },
    bandeja: async () => { if (await page.$('.combat-tray.is-closed')) await page.click('.combat-tray__toggle'); },
    por: async (chave, aba, x, y) => { await m.bandeja(); await page.click(`[data-tray-tab="${aba}"]`); await page.click(`[data-tray-card="${chave}"]`); await m.tocar(x, y); },
    lutar: async () => {
      await page.click('[data-combat-call]');
      await page.waitForTimeout(350);
      await page.click('[data-combat-rounds]');
      await page.waitForTimeout(200);
      if (await page.$('[data-dlg="yes"]')) await m.sim();
      await page.waitForTimeout(250);
      await page.keyboard.press('Escape');
    },
    // Dá a vez a uma peça, com a ação inteira.
    darVez: async (nome, extra = {}) => { await m.mudar((c, a) => { const p = c.pieces.find((x) => x.name === a.nome); Object.assign(c.turn, { index: c.turn.order.indexOf(p.id), actions: 1, attacks: 0, moveLeft: 4 }, a.extra); p.attrs.Destreza = 30; }, { nome, extra }); await page.keyboard.press('Escape'); }
  };
  return m;
}
module.exports = { abrirMesa, isolar, MESA };

/* Ateliê: a janela onde a pessoa monta o token (foto + borda) e escolhe a miniatura 3D.
   ArcanoAtelie.abre({ nome, foto, cor, cores, token, mini, raca, mestre, aba, salva }) — salva({ token, mini }) grava onde for. */
(function () {
  const E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    x: I('<path d="M18 6L6 18M6 6l12 12"/>'), mais: I('<path d="M12 5v14M5 12h14"/>'), menos: I('<path d="M5 12h14"/>'), centro: I('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
    cadeado: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
    espada: I('<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4"/>'), gira: I('<path d="M20 12a8 8 0 11-2.6-5.9"/><path d="M20 3v5h-5"/>')
  };
  const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z]+/g, '-');
  /* Raça da ficha → modelo. O nome no livro pode estar no plural. */
  const CHAVES = ['humanos', 'elfo', 'elfo-negro', 'tierfling', 'draconato', 'dragurd', 'neridos', 'andarilho-das-dunas'];
  const semS = (s) => s.split('-').map((p) => p.replace(/s$/, '')).join('-');
  const racaDe = (nome) => { const s = semS(slug(nome)); return s ? CHAVES.find((k) => semS(k) === s) || '' : ''; };

  let motor = null;
  const carrega3d = () => (motor ??= import('./mini3d/mesa3d.js').then(async (m) => { await m.prepara(); return m; }).catch((e) => { motor = null; throw e; }));

  function abre(o) {
    const T = window.ArcanoToken, volta = document.activeElement;
    const S = { aba: o.aba || 'token', token: T.limpa(o.token), mini: { ...(o.mini || {}) }, vit: null, M: null, fim: false };
    const raca = racaDe(o.raca);
    if (!S.mini.modelo && !S.mini.monstro) S.mini = o.padrao ? { ...o.padrao } : { modelo: raca ? `${raca}.m` : 'cavaleiro' };
    const el = document.createElement('div'); el.className = 'atelie'; el.innerHTML = `
      <div class="atelie__janela" role="dialog" aria-modal="true" aria-label="Token e miniatura de ${E(o.nome)}">
        <header class="atelie__topo">
          <h2>${E(o.nome)}</h2>
          <div class="atelie__abas" role="tablist"><button type="button" role="tab" data-aba="token">Token</button><button type="button" role="tab" data-aba="mini">Miniatura</button></div>
          <button type="button" class="ctool atelie__fecha" data-fecha aria-label="Fechar sem salvar" data-tip="Fechar sem salvar">${IC.x}</button>
        </header>
        <section class="atelie__corpo" data-painel="token">
          <div class="atelie__palco">
            <canvas data-token tabindex="0" aria-label="Foto do token: arraste para mover, role para aproximar"></canvas>
            <div class="atelie__botoes" ${o.foto ? '' : 'hidden'}><button type="button" class="ctool" data-zoom="1.2" aria-label="Aproximar" data-tip="Aproximar">${IC.mais}</button><button type="button" class="ctool" data-zoom="${1 / 1.2}" aria-label="Afastar" data-tip="Afastar">${IC.menos}</button><button type="button" class="ctool" data-centro aria-label="Voltar ao começo" data-tip="Voltar ao começo">${IC.centro}</button></div>
            <p class="atelie__dica">${o.foto ? 'Arraste a foto para enquadrar.' : 'A ficha está sem foto. Quando tiver uma, ela aparece aqui.'}</p>
          </div>
          <div class="atelie__opcoes">
            <h3>Borda</h3>
            <div class="atelie__bordas">${Object.entries(T.BORDAS).map(([k, b]) => `<button type="button" class="atelie__borda" data-borda="${k}" ${b.tranca ? 'data-tranca' : ''} aria-label="${b.nome}${b.tranca ? ', em breve para assinantes' : ''}"><canvas width="128" height="128"></canvas><span>${b.tranca ? IC.cadeado : ''}${b.nome}</span></button>`).join('')}</div>
            <p class="atelie__aviso" data-aviso role="status"></p>
            <h3>Cor da borda</h3>
            <div class="atelie__cores" data-cores="token"></div>
          </div>
        </section>
        <section class="atelie__corpo" data-painel="mini" hidden>
          <div class="atelie__palco atelie__palco--3d">
            <canvas data-vitrine aria-label="Miniatura: arraste para girar"></canvas>
            <div class="atelie__botoes"><button type="button" class="ctool" data-golpe aria-label="Ver o golpe" data-tip="Ver o golpe">${IC.espada}</button><button type="button" class="ctool" data-vira aria-label="Girar" data-tip="Girar">${IC.gira}</button></div>
            <p class="atelie__dica" data-dica3d>Montando a miniatura…</p>
          </div>
          <div class="atelie__opcoes" data-opcoes3d></div>
        </section>
        <footer class="atelie__pe"><button type="button" class="cbtn cbtn--primary" data-pronto>Usar no mapa</button></footer>
      </div>`;
    const $ = (q) => el.querySelector(q), $$ = (q) => [...el.querySelectorAll(q)];
    document.body.appendChild(el); document.documentElement.classList.add('tem-atelie');

    /* ── Token ── */
    const tela = $('[data-token]'); let img = null;
    const q = () => ({ img, nome: o.nome, cor: o.cor, token: S.token });
    function pintaToken() {
      const r = tela.getBoundingClientRect(), z = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * z)); if (tela.width !== w || tela.height !== w) tela.width = tela.height = w;
      const c = tela.getContext('2d'); c.clearRect(0, 0, w, w); T.desenha(c, q(), w / 2, w / 2, w / 2 - 2);
      $$('[data-borda]').forEach((b) => { const k = b.dataset.borda, d = b.firstElementChild.getContext('2d'); d.clearRect(0, 0, 128, 128); T.desenha(d, { ...q(), previa: k }, 64, 64, 62); b.classList.toggle('is-on', S.token.borda === k); b.setAttribute('aria-pressed', S.token.borda === k); });
      pintaCores();
    }
    function coresHTML(atual) { const L = [...new Set([o.cor, ...(o.cores || [])].filter(Boolean).map((c) => c.toLowerCase()))], fora = !L.includes(String(atual).toLowerCase()); return L.map((c) => `<button type="button" class="atelie__cor ${c === String(atual).toLowerCase() ? 'is-on' : ''}" style="--c:${E(c)}" data-cor="${E(c)}" aria-label="Cor ${E(c)}"></button>`).join('') + `<label class="atelie__cor atelie__cor--livre ${fora ? 'is-on' : ''}" ${fora ? `style="--c:${E(atual)}"` : ''} data-tip="Outra cor"><input type="color" value="${E(atual)}" data-cor-livre aria-label="Outra cor"></label>`; }
    function pintaCores() {
      const a = $('[data-cores="token"]'), cor = S.token.cor || o.cor; if (a.dataset.k !== cor) { a.dataset.k = cor; if (!a.contains(document.activeElement) || !document.activeElement.matches('input')) a.innerHTML = coresHTML(cor); }
      const b = $('[data-cores="mini"]'); if (b) { const c = S.mini.cor || S.M?.MONSTROS[S.mini.monstro]?.cor || o.cor; b.parentElement.hidden = !S.mini.monstro; if (b.dataset.k !== c) { b.dataset.k = c; if (!b.contains(document.activeElement) || !document.activeElement.matches('input')) b.innerHTML = coresHTML(c); } }
    }
    const zoom = (k) => { if (!img) return; S.token.zoom = Math.min(5, Math.max(1, S.token.zoom * k)); pintaToken(); };
    const move = (dx, dy) => { if (!img) return; const c = T.recorte(img, S.token), D = tela.getBoundingClientRect().width * T.BORDAS[S.token.borda].k, f = c.lado / D, W = img.naturalWidth - c.lado, H = img.naturalHeight - c.lado, lim = (v) => Math.min(1, Math.max(0, v)); if (W > 1) S.token.x = lim(S.token.x - dx * f / W); if (H > 1) S.token.y = lim(S.token.y - dy * f / H); pintaToken(); };
    const dedos = new Map(); let abertura = 0;
    tela.addEventListener('pointerdown', (e) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); abertura = 0; try { tela.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } });
    tela.addEventListener('pointermove', (e) => { const a = dedos.get(e.pointerId); if (!a) return; const d = [e.clientX - a[0], e.clientY - a[1]]; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size > 1) { const [p, s] = [...dedos.values()], n = Math.hypot(p[0] - s[0], p[1] - s[1]); if (abertura) zoom(n / abertura); abertura = n; } move(d[0] / dedos.size, d[1] / dedos.size); });
    const solta = (e) => { dedos.delete(e.pointerId); abertura = 0; }; tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
    tela.addEventListener('wheel', (e) => { if (!img) return; e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0016)); }, { passive: false });
    tela.addEventListener('keydown', (e) => { const p = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (p) { e.preventDefault(); move(...p); } else if (e.key === '+' || e.key === '=') zoom(1.1); else if (e.key === '-') zoom(1 / 1.1); });
    if (o.foto) { const i = new Image(); i.onload = () => { img = i; if (!S.fim) pintaToken(); }; i.src = o.foto; }

    /* ── Miniatura ── */
    const vitrine = $('[data-vitrine]');
    const escolha = () => (S.mini.monstro ? { monstro: S.mini.monstro, cor: S.mini.cor || undefined } : { modelo: S.mini.modelo, arma: S.mini.arma || undefined });
    const cartao = (d, nome) => `<button type="button" class="atelie__modelo" data-mini='${E(JSON.stringify(d))}'><canvas width="176" height="176"></canvas><span>${E(nome)}</span></button>`;
    async function abre3d() {
      if (S.vit || S.abrindo) return; S.abrindo = true;
      try {
        const M = S.M = await carrega3d(); if (S.fim) return;
        S.vit = new M.Vitrine(vitrine);
        const racas = o.mestre ? CHAVES : raca ? [raca] : [], dois = (r) => [cartao({ modelo: `${r}.m` }, o.mestre ? `${M.RACAS[r].nome} M` : 'Masculino'), cartao({ modelo: `${r}.f` }, o.mestre ? `${M.RACAS[r].nome} F` : 'Feminino')].join('');
        const armas = Object.entries(M.PECAS.arma).filter(([k]) => k !== 'nada');
        $('[data-opcoes3d]').innerHTML = `
          ${o.mestre ? `<h3>Monstros</h3><div class="atelie__modelos">${Object.entries(M.MONSTROS).map(([k, m]) => cartao({ monstro: k }, m.nome)).join('')}</div>` : ''}
          <div hidden><h3>Cor do monstro</h3><div class="atelie__cores" data-cores="mini"></div></div>
          <div data-armas><h3>Arma na mão</h3><div class="atelie__armas">${armas.map(([k, a]) => `<button type="button" data-arma="${E(k)}">${E(a.nome || a[0] || k)}</button>`).join('')}</div></div>
          <h3>Classe</h3><div class="atelie__modelos">${Object.entries(M.GENERICOS).map(([k, m]) => cartao({ modelo: k }, m.nome)).join('')}</div>
          ${racas.length ? `<h3>${o.mestre ? 'Raças' : E(M.RACAS[raca].nome)}</h3><div class="atelie__modelos">${racas.map(dois).join('')}</div>` : ''}`;
        // Personagem vê primeiro a própria raça.
        if (!o.mestre && racas.length) { const p = $('[data-opcoes3d]'), n = [...p.children].slice(-2); p.prepend(...n); }
        pintaMini(); S.vit.liga(); $('[data-dica3d]').textContent = 'Arraste para girar.';
        for (const b of $$('.atelie__modelo')) { await new Promise((r) => setTimeout(r, 12)); if (S.fim) return; S.vit.foto(JSON.parse(b.dataset.mini), b.firstElementChild); }
      } catch (e) { console.warn('ateliê 3D', e); $('[data-dica3d]').textContent = 'Este aparelho não conseguiu abrir o 3D. O token funciona do mesmo jeito.'; $('[data-painel="mini"]').classList.add('sem-3d'); } finally { S.abrindo = false; }
    }
    function pintaMini() {
      if (!S.vit) return; const d = escolha(); S.vit.mostra(d);
      $$('.atelie__modelo').forEach((b) => { const m = JSON.parse(b.dataset.mini), on = d.monstro ? m.monstro === d.monstro : m.modelo === d.modelo; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
      const naMao = S.vit.m.skin?.pecas?.arma; $('[data-armas]').hidden = !!d.monstro; $$('[data-arma]').forEach((b) => { b.classList.toggle('is-on', b.dataset.arma === naMao); b.setAttribute('aria-pressed', b.dataset.arma === naMao); });
      pintaCores();
    }
    let gx = null;
    vitrine.addEventListener('pointerdown', (e) => { gx = e.clientX; try { vitrine.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } });
    vitrine.addEventListener('pointermove', (e) => { if (gx === null || !S.vit) return; S.vit.giro -= (e.clientX - gx) * .012; gx = e.clientX; });
    ['pointerup', 'pointercancel'].forEach((n) => vitrine.addEventListener(n, () => { gx = null; }));

    /* ── Janela ── */
    function aba(k) { S.aba = k; $$('[data-aba]').forEach((b) => b.setAttribute('aria-selected', b.dataset.aba === k)); $$('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== k; }); if (k === 'mini') abre3d(); else pintaToken(); }
    function fecha() { if (S.fim) return; S.fim = true; document.removeEventListener('keydown', tecla, true); removeEventListener('resize', pintaToken); S.vit?.fim(); el.remove(); document.documentElement.classList.remove('tem-atelie'); volta?.focus?.(); }
    function tecla(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(); return; }
      if (e.key === 'Tab') { const L = $$('button, input, canvas[tabindex]').filter((b) => b.offsetParent), a = L[0], z = L[L.length - 1]; if (!el.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      e.stopPropagation(); // os atalhos do mapa ficam quietos enquanto o ateliê está aberto
      if (e.target === tela) return;
    }
    const usaCor = (alvo, cor) => { if (alvo.closest('[data-cores]').dataset.cores === 'token') { S.token.cor = cor; pintaToken(); } else { S.mini.cor = cor; pintaMini(); } };
    el.addEventListener('input', (e) => { if (e.target.matches('[data-cor-livre]')) usaCor(e.target, e.target.value); });
    el.addEventListener('click', async (e) => {
      if (e.target === el) return fecha();
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.fecha !== undefined) return fecha();
      if (d.aba) return aba(d.aba);
      if (d.zoom) return zoom(Number(d.zoom));
      if (d.centro !== undefined) { Object.assign(S.token, { x: .5, y: .25, zoom: 1 }); return pintaToken(); }
      if (d.borda) { const t = d.tranca !== undefined; $('[data-aviso]').textContent = t ? `${T.BORDAS[d.borda].nome}: em breve para assinantes.` : ''; if (!t) { S.token.borda = d.borda; pintaToken(); } return; }
      if (d.cor) return usaCor(b, d.cor);
      if (d.mini) { const m = JSON.parse(d.mini); S.mini = m.monstro ? { monstro: m.monstro, cor: S.mini.cor } : { modelo: m.modelo }; return pintaMini(); }
      if (d.arma) { S.mini.arma = d.arma; return pintaMini(); }
      if (d.golpe !== undefined) return S.vit?.golpeia();
      if (d.vira !== undefined) { if (S.vit) S.vit.giro += Math.PI / 4; return; }
      if (d.pronto !== undefined) { b.disabled = true; try { await o.salva({ token: { ...S.token }, mini: limpaMini(S.mini) }); fecha(); } catch (err) { b.disabled = false; $('[data-aviso]').textContent = 'Não salvou: ' + (err.message || err); aba('token'); } }
    });
    document.addEventListener('keydown', tecla, true); addEventListener('resize', pintaToken);
    aba(S.aba); $('[data-aba][aria-selected="true"]').focus();
    return { fecha };
  }
  /* O que pode sair e entrar da ficha, seja de quem for. */
  function limpaMini(m) {
    m = m && typeof m === 'object' ? m : {}; const nome = (v) => (/^[a-z-]{2,30}(\.[mf])?$/.test(String(v || '')) ? String(v) : ''), cor = /^#[0-9a-f]{6}$/i.test(String(m.cor || '')) ? m.cor : '';
    if (nome(m.monstro)) return { monstro: m.monstro, ...(cor ? { cor } : {}) };
    return nome(m.modelo) ? { modelo: m.modelo, ...(nome(m.arma) ? { arma: m.arma } : {}) } : null;
  }
  window.ArcanoAtelie = { abre, racaDe, limpaMini };
})();

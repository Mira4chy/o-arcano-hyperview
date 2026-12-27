/* Token 2D: a foto da ficha dentro de um círculo, com uma borda à escolha. Não tem relação com a miniatura 3D.
   O que fica salvo na ficha é pequeno: { borda, cor, x, y, zoom }. x e y dizem que parte da foto aparece (0 a 1). */
(function () {
  const TAU = Math.PI * 2;
  /* k: até onde vai a foto, em relação ao raio. tranca: aparece com cadeado, em breve para assinantes. */
  const BORDAS = {
    lisa: { nome: 'Lisa', k: .9 }, dupla: { nome: 'Dupla', k: .8 }, runas: { nome: 'Runas', k: .77 }, espinhos: { nome: 'Espinhos', k: .76 }, folhas: { nome: 'Folhas', k: .77 },
    corrente: { nome: 'Corrente', k: .78, tranca: true }, sol: { nome: 'Sol', k: .72, tranca: true }, lua: { nome: 'Lua', k: .78, tranca: true }
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  const entre = (v, a, b, p) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(b, Math.max(a, Number(v))) : p);
  /* Só passa o que o desenho entende: vem da ficha de outra pessoa. */
  function limpa(t) {
    t = t && typeof t === 'object' ? t : {};
    return { borda: BORDAS[t.borda] && !BORDAS[t.borda].tranca ? t.borda : 'lisa', cor: HEX.test(String(t.cor || '')) ? t.cor : '', x: entre(t.x, 0, 1, .5), y: entre(t.y, 0, 1, .25), zoom: entre(t.zoom, 1, 5, 1) };
  }
  const mistura = (hex, alvo, f) => { const n = parseInt(hex.slice(1), 16), m = parseInt(alvo.slice(1), 16), c = (s) => Math.round(((n >> s) & 255) * (1 - f) + ((m >> s) & 255) * f); return `rgb(${c(16)}, ${c(8)}, ${c(0)})`; };

  const RUNAS = ['M0-1V1M0-1L.6-.4M0-.2L.6.4', 'M-.4 1V-1L.4 0V1', 'M0-1V1M-.5-.5L.5.1', 'M-.4-1L.4 0L-.4 1', 'M-.5-1L.5 1M.5-1L-.5 1', 'M0-1V1M0-1L-.6-.3M0-1L.6-.3'];
  function pinta(c, id, cor) { // raio 1, centro na origem
    const claro = mistura(cor, '#ffffff', .45), escuro = mistura(cor, '#0b0616', .6), noite = mistura(cor, '#0b0616', .86);
    const aro = (r, l, s) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = l; c.strokeStyle = s; c.stroke(); };
    const roda = (n, f) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); f(i); c.restore(); } };
    const forma = (L, s) => { c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = s; c.fill(); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (id === 'dupla') {
      aro(.9, .2, noite); aro(.96, .07, cor); aro(.835, .05, cor); aro(.975, .018, claro);
      roda(4, () => { c.beginPath(); c.arc(0, -.9, .085, 0, TAU); c.fillStyle = escuro; c.fill(); c.beginPath(); c.arc(0, -.9, .055, 0, TAU); c.fillStyle = claro; c.fill(); });
    } else if (id === 'runas') {
      aro(.885, .23, noite); aro(.975, .035, cor); aro(.79, .035, cor);
      roda(12, (i) => { c.translate(0, -.883); c.scale(.062, .062); c.lineWidth = .42; c.strokeStyle = claro; c.stroke(new Path2D(RUNAS[i % RUNAS.length])); });
    } else if (id === 'espinhos') {
      roda(18, () => { forma([[-.1, -.82], [.02, -1], [.1, -.82]], escuro); forma([[-.055, -.82], [.012, -.965], [.02, -.82]], claro); });
      aro(.81, .1, cor); aro(.845, .02, claro); aro(.77, .03, noite);
    } else if (id === 'folhas') {
      aro(.86, .05, escuro);
      roda(20, (i) => { c.translate(0, -.875); c.rotate(i % 2 ? .75 : 2.35); c.beginPath(); c.moveTo(0, .02); c.quadraticCurveTo(.085, -.06, 0, -.17); c.quadraticCurveTo(-.085, -.06, 0, .02); c.fillStyle = i % 2 ? cor : mistura(cor, '#0b0616', .25); c.fill(); c.lineWidth = .012; c.strokeStyle = claro; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.12); c.stroke(); });
      aro(.79, .035, cor);
    } else if (id === 'corrente') {
      aro(.885, .22, noite);
      roda(22, (i) => { c.beginPath(); c.ellipse(0, -.885, i % 2 ? .095 : .13, i % 2 ? .03 : .066, 0, 0, TAU); c.lineWidth = .042; c.strokeStyle = i % 2 ? escuro : cor; c.stroke(); if (!(i % 2)) { c.beginPath(); c.ellipse(0, -.895, .12, .058, 0, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = .014; c.strokeStyle = claro; c.stroke(); } });
    } else if (id === 'sol') {
      roda(24, (i) => { const l = i % 2 ? .88 : 1, w = i % 2 ? .06 : .1; forma([[-w, -.76], [0, -l], [w, -.76]], i % 2 ? escuro : cor); if (!(i % 2)) forma([[-w * .5, -.76], [0, -l], [0, -.76]], claro); });
      aro(.76, .075, cor); aro(.785, .018, claro); aro(.725, .02, noite);
    } else if (id === 'lua') {
      aro(.885, .22, noite); aro(.985, .025, cor);
      c.save(); c.beginPath(); c.arc(0, 0, .985, 0, TAU); c.arc(0, -.1, .885, 0, TAU, true); c.fillStyle = cor; c.fill('evenodd'); c.restore();
      c.beginPath(); c.arc(0, 0, .97, .25, Math.PI - .25); c.lineWidth = .016; c.strokeStyle = claro; c.stroke();
      [-2.2, -1.85, -1.3, -.95].forEach((a, i) => { c.save(); c.rotate(a + Math.PI / 2); c.translate(0, -.885); const r = i % 3 ? .06 : .042; forma([[0, -r], [r * .25, -r * .25], [r, 0], [r * .25, r * .25], [0, r], [-r * .25, r * .25], [-r, 0], [-r * .25, -r * .25]], claro); c.restore(); });
    } else { aro(.945, .11, cor); aro(.985, .02, claro); aro(.9, .02, noite); }
  }

  /* A borda é a mesma em todo quadro: guarda pronta por modelo, cor e tamanho. */
  const guarda = new Map();
  function borda(id, cor, px) {
    const k = `${id}|${cor}|${px}`; let q = guarda.get(k);
    if (!q) { if (guarda.size > 160) guarda.clear(); q = document.createElement('canvas'); q.width = q.height = px; const c = q.getContext('2d'); c.translate(px / 2, px / 2); c.scale(px / 2, px / 2); pinta(c, id, cor); guarda.set(k, q); }
    return q;
  }
  /* Parte da foto que cabe no círculo. */
  function recorte(img, t) { const W = img.naturalWidth, H = img.naturalHeight, lado = Math.min(W, H) / t.zoom; return { x: (W - lado) * t.x, y: (H - lado) * t.y, lado }; }
  /* q: { img, nome, cor, token, previa } · previa mostra também as bordas trancadas. */
  function desenha(ctx, q, cx, cy, r) {
    const t = limpa(q.token), id = q.previa && BORDAS[q.previa] ? q.previa : t.borda, cor = t.cor || (HEX.test(q.cor || '') ? q.cor : '#c6b0ff'), ri = r * BORDAS[id].k + .5;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, ri, 0, TAU); ctx.clip();
    ctx.fillStyle = '#1a1030'; ctx.fillRect(cx - ri, cy - ri, ri * 2, ri * 2);
    if (q.img) { const c = recorte(q.img, t); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(q.img, c.x, c.y, c.lado, c.lado, cx - ri, cy - ri, ri * 2, ri * 2); }
    else {
      ctx.fillStyle = HEX.test(q.cor || '') ? q.cor : cor; ctx.fillRect(cx - ri, cy - ri, ri * 2, ri * 2);
      ctx.fillStyle = '#1a1030'; ctx.font = `800 ${Math.round(ri * 1.05)}px "Alegreya Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((q.nome || '?').charAt(0).toUpperCase(), cx, cy + 1);
    }
    if (q.apaga) { ctx.fillStyle = 'rgba(10, 8, 20, .6)'; ctx.fillRect(cx - ri, cy - ri, ri * 2, ri * 2); }
    ctx.restore();
    const m = ctx.getTransform().a || 1, px = Math.max(8, Math.ceil(r * 2 * m)); ctx.drawImage(borda(id, cor, px), cx - r, cy - r, r * 2, r * 2);
  }
  window.ArcanoToken = { BORDAS, limpa, desenha, recorte };
})();

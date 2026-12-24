/* O Arcano — céu de estrelas
   Estrelas em três distâncias que andam devagar e acompanham o mouse e a rolagem.
   As andarilhas, maiores, se ligam em constelações, também com o mouse. De vez em quando cai uma estrela.
   No celular, ou para quem pediu menos movimento, o céu é um desenho parado. */
(() => {
  'use strict';
  const CORES = ['243,234,215', '243,234,215', '243,234,215', '185,164,255', '255,156,134'];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const QUADRO = 1000 / 30, entre = (a, b) => a + Math.random() * (b - a);
  let mx = 0, my = 0, px = -999, py = -999;
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; mx = (px / innerWidth) * 2 - 1; my = (py / innerHeight) * 2 - 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { px = py = -999; mx = my = 0; });

  function monta(tela) {
    const c = tela.getContext('2d');
    let W = 0, H = 0, parado = false, estrelas = [], andarilhas = [], cadente = null, proxima = 0, antes = 0, sx = 0, sy = 0, vivo = true;

    function mede() {
      const w = innerWidth, h = innerHeight;
      // A barra do navegador no celular muda a altura ao rolar: não vale refazer o céu por isso.
      if (w === W && Math.abs(h - H) < 120) return;
      W = w; H = h; parado = calmo.matches || W < 861;
      const d = Math.min(devicePixelRatio || 1, 1.5);
      tela.width = W * d; tela.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
      estrelas = Array.from({ length: Math.min(340, Math.round((W * H) / (parado ? 6500 : 4600))) }, () => {
        const z = Math.random() ** 1.6, viva = Math.random() > .94;
        return { x: Math.random() * W, y: Math.random() * H, z, r: viva ? entre(1.2, 1.9) : .35 + z * .9, a: viva ? entre(.75, 1) : .22 + z * .5, f: Math.random() * 6.28, v: entre(.5, 1.7), viva, cor: CORES[Math.floor(Math.random() * CORES.length)] };
      });
      andarilhas = Array.from({ length: parado ? 0 : Math.max(8, Math.round(W / 130)) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: entre(-7, 7), vy: entre(-5, 5), z: entre(.5, 1), r: entre(3, 5), f: Math.random() * 6.28, cor: CORES[Math.floor(Math.random() * CORES.length)] }));
    }

    /* Estrela de quatro pontas, a mesma forma do tarô. */
    function ponta(x, y, r, cor, a) {
      const k = r * .2; c.fillStyle = `rgba(${cor},${a})`; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + k, y - k); c.lineTo(x + r, y); c.lineTo(x + k, y + k); c.lineTo(x, y + r); c.lineTo(x - k, y + k); c.lineTo(x - r, y); c.lineTo(x - k, y - k); c.fill();
    }
    const volta = (v, m) => ((v % m) + m) % m;
    function liga(a, b, alcance, forca) {
      const d = Math.hypot(a.X - b.X, a.Y - b.Y); if (d >= alcance || d < 1) return;
      c.strokeStyle = `rgba(243,234,215,${((1 - d / alcance) * forca).toFixed(3)})`; c.beginPath(); c.moveTo(a.X, a.Y); c.lineTo(b.X, b.Y); c.stroke();
    }

    function desenha(t, dt) {
      c.clearRect(0, 0, W, H);
      sx += (mx - sx) * .05; sy += (my - sy) * .05;
      const rola = parado ? 0 : scrollY;
      for (const e of estrelas) {
        if (!parado) e.x += (1.5 + e.z * 7) * dt;
        const x = volta(e.x - sx * e.z * 26, W), y = volta(e.y - sy * e.z * 20 - rola * (.03 + e.z * .13), H);
        const a = parado ? e.a * .8 : e.a * (.62 + .38 * Math.sin(e.f + t * e.v));
        if (e.viva) ponta(x, y, e.r * 3.4, e.cor, a);
        else { c.fillStyle = `rgba(${e.cor},${a})`; c.beginPath(); c.arc(x, y, e.r, 0, 6.29); c.fill(); }
      }
      if (parado) return;
      for (const o of andarilhas) {
        o.x += o.vx * dt; o.y += o.vy * dt;
        o.X = volta(o.x - sx * o.z * 34 + 60, W + 120) - 60; o.Y = volta(o.y - sy * o.z * 26 - rola * o.z * .16 + 60, H + 120) - 60;
      }
      c.lineWidth = 1; const mouse = { X: px, Y: py };
      andarilhas.forEach((o, i) => { for (let j = i + 1; j < andarilhas.length; j++) liga(o, andarilhas[j], 270, .5); liga(o, mouse, 240, .75); });
      for (const o of andarilhas) ponta(o.X, o.Y, o.r * (1.25 + .25 * Math.sin(o.f + t * 1.3)), o.cor, .95);

      if (!cadente && t > proxima) { cadente = { x: entre(W * .15, W * .95), y: entre(-20, H * .35), v: entre(620, 900), g: entre(2.45, 2.75), n: 0 }; }
      if (cadente) {
        const q = cadente; q.n += dt; q.x += Math.cos(q.g) * q.v * dt; q.y += Math.sin(q.g) * q.v * dt;
        const a = Math.max(0, 1 - q.n / .95);
        for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(243,234,215,${(a * (1 - i / 9) * .9).toFixed(3)})`; c.lineWidth = 2 - i * .18; c.beginPath(); c.moveTo(q.x - Math.cos(q.g) * i * 15, q.y - Math.sin(q.g) * i * 15); c.lineTo(q.x - Math.cos(q.g) * (i + 1) * 15, q.y - Math.sin(q.g) * (i + 1) * 15); c.stroke(); }
        ponta(q.x, q.y, 6, '243,234,215', a);
        if (!a) { cadente = null; proxima = t + entre(5, 12); }
      }
    }

    const visivel = () => !document.hidden && tela.getClientRects().length > 0;
    function roda(agora) {
      if (!vivo) return;
      if (!tela.isConnected) { vivo = false; removeEventListener('resize', refaz); return; }
      if (parado) return;
      if (!visivel()) { antes = 0; setTimeout(() => requestAnimationFrame(roda), 700); return; }
      if (!antes || agora - antes >= QUADRO - 2) { const dt = antes ? Math.min(.1, (agora - antes) / 1000) : 0; antes = agora; desenha(agora / 1000, dt); }
      requestAnimationFrame(roda);
    }
    function comeca() { mede(); proxima = performance.now() / 1000 + 2.5; desenha(performance.now() / 1000, 0); antes = 0; if (!parado) requestAnimationFrame(roda); }
    let espera; function refaz() { clearTimeout(espera); espera = setTimeout(() => { const era = parado; mede(); desenha(performance.now() / 1000, 0); if (era && !parado) requestAnimationFrame(roda); }, 160); }
    addEventListener('resize', refaz);
    comeca();
  }

  window.ArcanoCeu = { monta };
  const fundo = document.getElementById('cosmos'); if (fundo) monta(fundo);
})();

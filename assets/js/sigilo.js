/* O Arcano — sigilos
   Desenha um círculo ritual a partir de uma semente (ex.: o id da mesa). A mesma semente dá sempre o mesmo sigilo. */
(() => {
  'use strict';
  const RUNAS = ['M0-6V6M0-6L5-2M0 0L5 4', 'M-4 6V-6L4 6V-6', 'M0-6V6M-4-3L4 3M4-3L-4 3', 'M-4 6L0-6L4 6M-2 1H2', 'M-4-6H4L-4 6H4', 'M0 6V-1M0-1L-4-6M0-1L4-6', 'M-4 0A4 4 0 1 1 4 0A4 4 0 1 1-4 0M0-6V-4M0 4V6', 'M-4-6V6M4-6V6M-4-2L4 2',
    'M-3 6V-6L4-1L-3 2', 'M4-6C-5-5-5 5 4 6M-1 0H4', 'M0-6V6M-4 1L0 6L4 1', 'M-4-6L4 0L-4 6', 'M-4-5H4M0-5V6M-3 6H3', 'M-4 4L0-6L4 4ZM0 0V6'];
  const semente = (texto) => { let h = 2166136261; for (const c of String(texto)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const sorte = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = (r, g) => [(r * Math.sin((g * Math.PI) / 180)).toFixed(1), (-r * Math.cos((g * Math.PI) / 180)).toFixed(1)];
  const svg = (classe, corpo) => `<svg class="sigilo ${classe}" viewBox="-200 -200 400 400" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;

  function partes(chave) {
    const r = sorte(semente(chave)), n = 5 + Math.floor(r() * 5), k = n === 6 ? 2 : 2 + Math.floor(r() * Math.max(1, Math.ceil(n / 2) - 2)), giro = r() * 360;
    let fora = '<circle r="196"/><circle r="191" stroke-width=".7"/><circle r="160"/>';
    let riscos = ''; for (let i = 0; i < 72; i++) { const a = i * 5; const [x, y] = p(160, a), [X, Y] = p(i % 6 ? 155 : 149, a); riscos += `M${x} ${y}L${X} ${Y}`; }
    fora += `<path d="${riscos}" stroke-width=".9"/>`;
    const q = 16 + Math.floor(r() * 4) * 2;
    for (let i = 0; i < q; i++) { const a = (i * 360) / q; const [x, y] = p(175.5, a); fora += `<path transform="translate(${x} ${y}) rotate(${a.toFixed(1)}) scale(1.35)" d="${RUNAS[Math.floor(r() * RUNAS.length)]}" stroke-width="1.1"/>`; }
    const v = Array.from({ length: n }, (_, i) => p(140, giro + (i * 360) / n));
    let dentro = `<circle r="140" stroke-width=".7"/>`, estrela = '';
    v.forEach((a, i) => { const b = v[(i + k) % n]; estrela += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; });
    dentro += `<path d="${estrela}"/><circle r="${(140 * Math.cos((k * Math.PI) / n)).toFixed(1)}" stroke-width=".7"/>`;
    v.forEach(([x, y], i) => { dentro += `<circle cx="${x}" cy="${y}" r="${i % 2 ? 7 : 11}" fill="var(--sigilo-fundo, none)"/>${i % 2 ? '' : `<circle cx="${x}" cy="${y}" r="4" fill="currentColor" stroke="none"/>`}`; });
    // O olho do eclipse, marca do Arcano.
    const olho = '<circle r="30" fill="var(--sigilo-fundo, none)"/><circle r="22" stroke-width="5"/><path d="M-46 9C-22 15 22 3 46-12C30 6-20 19-46 9Z" fill="currentColor" stroke="none"/>';
    return { fora, dentro, olho };
  }

  window.ArcanoSigilo = {
    /* Um desenho só, parado: selos, cartas, estados vazios. */
    html: (chave, classe = '') => { const s = partes(chave); return svg(classe, s.fora + s.dentro + s.olho); },
    /* Camadas separadas, para girar sem pesar. */
    vivo: (chave, classe = '') => { const s = partes(chave); return `<div class="sigilo-vivo ${classe}" aria-hidden="true">${svg('sigilo--fora', s.fora)}${svg('sigilo--dentro', s.dentro)}${svg('', s.olho)}</div>`; },
    semente
  };

  /* A carta de arcano: moldura única para capa, mesas e criaturas. */
  const ROMANOS = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  window.ArcanoCarta = {
    romano: (n) => { if (!n) return '0'; let s = ''; ROMANOS.forEach(([v, t]) => { while (n >= v) { s += t; n -= v; } }); return s; },
    html: ({ numero = '', nome = '', img = '', classe = '' }) => `<span class="carta ${classe}"><span class="carta__folha"><span class="carta__num">${numero}</span><span class="carta__arte">${img}</span><span class="carta__nome">${nome}</span></span></span>`
  };
})();

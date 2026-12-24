/* O Arcano — lista das artes
   Cada lugar do site pede uma arte pelo nome. O arquivo fica em assets/images/arcanos/<nome>.webp e, pequeno, em assets/images/mini/<nome>.webp.
   Prompts: docs/imagens-leonardo.md, imagens-lote-2.md e imagens-lote-3.md */
(() => {
  'use strict';
  const ARTES = {
    'arcano-louco': { n: 0, nome: 'O Louco', foco: '50% 20%' },
    'arcano-imperatriz': { n: 3, nome: 'A Imperatriz', foco: '50% 20%' },
    'arcano-imperador': { n: 4, nome: 'O Imperador', foco: '50% 20%' },
    'arcano-hierofante': { n: 5, nome: 'O Hierofante', foco: '50% 20%' },
    'arcano-enamorados': { n: 6, nome: 'Os Enamorados', foco: '50% 20%' },
    'arcano-carro': { n: 7, nome: 'O Carro', foco: '50% 20%' },
    'arcano-forca': { n: 8, nome: 'A Força', foco: '50% 20%' },
    'arcano-justica': { n: 11, nome: 'A Justiça', foco: '50% 20%' },
    'arcano-temperanca': { n: 14, nome: 'A Temperança', foco: '50% 20%' },
    'arcano-diabo': { n: 15, nome: 'O Diabo', foco: '50% 20%' },
    'arcano-mago': { n: 1, nome: 'O Mago', foco: '50% 20%' },
    'arcano-sacerdotisa': { n: 2, nome: 'A Sacerdotisa', foco: '50% 20%' },
    'arcano-eremita': { n: 9, nome: 'O Eremita', foco: '50% 20%' },
    'arcano-roda': { n: 10, nome: 'A Roda', foco: '50% 20%' },
    'arcano-enforcado': { n: 12, nome: 'O Enforcado', foco: '50% 50%' },
    'arcano-morte': { n: 13, nome: 'A Morte', foco: '50% 15%' },
    'arcano-torre': { n: 16, nome: 'A Torre', foco: '50% 10%' },
    'arcano-estrela': { n: 17, nome: 'A Estrela', foco: '50% 20%' },
    'arcano-lua': { n: 18, nome: 'A Lua', foco: '50% 10%' },
    'arcano-sol': { n: 19, nome: 'O Sol', foco: '50% 20%' },
    'arcano-julgamento': { n: 20, nome: 'O Julgamento', foco: '50% 20%' },
    'arcano-mundo': { n: 21, nome: 'O Mundo', foco: '50% 20%' },
    'retrato-lia': { foco: '50% 50%' },
    'retrato-teo': { foco: '50% 45%' },
    'retrato-nara': { foco: '50% 45%' },
    'cena-ritual': { foco: '72% 35%', larga: true },
    'cena-livro': { foco: '50% 48%', larga: true },
    'cena-porta': { foco: '50% 25%' },
    'cena-cronica': { foco: '50% 10%' },
    'cena-perfil': { foco: '60% 40%', larga: true }
  };
  const arquivo = (id) => {
    const a = ARTES[id];
    return { mini: `assets/images/mini/${id}.webp`, cheia: `assets/images/arcanos/${id}.webp`, foco: a.foco, larga: a.larga };
  };
  const ARCANOS = Object.keys(ARTES).filter((k) => ARTES[k].n != null).sort((x, y) => ARTES[x].n - ARTES[y].n);
  window.ArcanoArtes = {
    dados: ARTES, arquivo, arcanos: ARCANOS,
    img: (id, { alt = '', sizes = '320px', extra = 'loading="lazy"' } = {}) => { const a = arquivo(id); return `<img src="${a.mini}" srcset="${a.mini} 640w, ${a.cheia} ${a.larga ? 1672 : 1024}w" sizes="${sizes}" alt="${alt}" style="object-position:${a.foco}" decoding="async" draggable="false" ${extra}>`; },
    /* A mesma mesa recebe sempre o mesmo arcano. */
    daMesa: (id) => ARCANOS[window.ArcanoSigilo.semente(id) % ARCANOS.length]
  };
})();

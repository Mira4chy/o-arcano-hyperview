/* Tira do site as formas simples de cada peça e grava em pecas.json, para o melhora.py refinar no Blender.
   Uso: node ferramentas/miniaturas/exporta.js <saida.json>  (com o servidor local na porta 5173) */
const { chromium } = require('@playwright/test'), fs = require('fs'), saida = process.argv[2];
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage(); p.on('pageerror', e => { console.log('ERRO', e.message); process.exitCode = 1; });
  await p.goto('http://127.0.0.1:5173/laboratorio.html?cru'); await p.waitForFunction('window.lab');
  const d = await p.evaluate(async () => {
    const M = await import('/assets/js/mini3d/miniatura.js'), out = [], D = M.medidas('humanos', 'm'); D.ombro = .205; const cores = M.modelo('humanos.m').cores, m = M.materiais(cores);
    const abre = J => { J.bracoE.rotation.z = .35; J.bracoD.rotation.z = -.35; };
    const faz = (chave, fn) => {
      const J = M.esqueleto(D), C = M.carne(J), mini = { gira: [], flutua: [], asas: [], fora: [], tiras: [], tira(...a) { const t = new M.Tira(...a); this.tiras.push(t); return t; } }; abre(J); fn(C, m, mini); J.raiz.updateMatrixWorld(true); mini.tiras.forEach(t => t.anima(0));
      const gs = [], mp = new Map(); J.raiz.traverse(x => {
        if (!x.isMesh || Array.isArray(x.material)) return; if (!gs.includes(x.parent)) gs.push(x.parent); const k = gs.indexOf(x.parent) + '.' + x.material.name + (x.userData.vivo ? '.vivo' : '');
        if (!mp.has(k)) mp.set(k, { chave, g: gs.indexOf(x.parent), mat: x.material.name, vivo: !!x.userData.vivo, junta: (() => { let q = x.parent; while (!q.name) q = q.parent; return q.name; })(), matriz: x.parent.matrixWorld.toArray(), partes: [] });
        x.updateMatrix(); const g = x.geometry.clone().applyMatrix4(x.matrix), P = g.attributes.position, I = g.index ? [...g.index.array] : [...Array(P.count).keys()]; mp.get(k).partes.push({ tipo: x.geometry.type, p: [...P.array].map(v => +v.toFixed(5)), i: I });
      }); out.push(...mp.values());
    };
    faz('corpo.base', M.corpo); for (const t in M.TRACOS) faz('traco.' + t, M.TRACOS[t][0]); for (const c in M.CABELOS) faz('cabelo.' + c, M.CABELOS[c]); for (const s in M.PECAS) for (const q in M.PECAS[s]) faz(s + '.' + q, M.PECAS[s][q][1]);
    const J = M.esqueleto(D); abre(J); J.raiz.updateMatrixWorld(true); const poses = {}, skins = [];
    for (const { id, genero: g } of M.MODELOS) {
      const s = M.modelo(id), q = new M.Miniatura(s), R = M.RACAS[s.raca], P = q.skin.pecas, some = new Set(Object.keys(P).flatMap(k => M.PECAS[k][P[k]][2]?.cobre || [])), cab = s.cabelo; s.nome += g ? (g === 'm' ? ' (masculino)' : ' (feminino)') : ''; q.anima(0); q.grupo.updateMatrixWorld(true);
      poses[s.nome] = Object.fromEntries(Object.keys(q.J).map(k => [k, (k === 'raiz' ? q.J : q.C)[k].matrixWorld.toArray()]));
      skins.push({ ...s, chaves: ['corpo.base', ...R.tracos.filter(t => !some.has(M.TRACOS[t][1])).map(t => 'traco.' + t), ...(some.has('cabelo') || !cab ? [] : ['cabelo.' + cab]), ...Object.keys(P).map(k => k + '.' + P[k])] });
    }
    return { poses, pecas: out, juntas: Object.fromEntries(Object.entries(J).map(([k, v]) => [k, v.matrixWorld.toArray()])), skins, fixas: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, '#' + v.color.getHexString()])) };
  });
  fs.writeFileSync(saida, JSON.stringify(d)); console.log(d.pecas.length, 'grupos', d.skins.length, 'modelos', (fs.statSync(saida).size / 1e6).toFixed(1), 'MB'); await b.close();
})().catch(e => { console.log('FALHOU', e.message.slice(0, 600)); process.exit(1); });

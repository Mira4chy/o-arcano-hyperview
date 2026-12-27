/* Cenário do grid 3D: pisos, paredes, árvores e móveis modelados no Blender (ferramentas/cenario).
   O mapa é dividido em blocos de 16 × 16; cada bloco desenha de uma vez todas as peças iguais. */
import * as T from 'three';
const PI = Math.PI, Te = () => window.ArcanoTerreno, BLOCO = 16;
let PACOTE = null;
export async function carregaCenario(base = 'assets/modelos/cenario') {
  if (PACOTE) return; const [d, b] = await Promise.all([fetch(base + '.json').then(r => r.json()), fetch(base + '.bin').then(r => r.arrayBuffer())]), P = {}, lin = [...Array(256)].map((_, i) => { const c = i / 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  for (const k in d) P[k] = d[k].map(({ m, v, i, e, o, oi, p }) => {
    const cru = new Int16Array(b, o, v * 8), oito = new Int8Array(b, o, v * 16), tom = new Uint8Array(b, o, v * 16), a = new Float32Array(v * 3), n = new Float32Array(v * 3), c = new Float32Array(v * 3);
    for (let q = 0; q < v; q++) for (let x = 0; x < 3; x++) { a[q * 3 + x] = cru[q * 8 + x] / 32766 * e; n[q * 3 + x] = oito[q * 16 + 8 + x] / 126; c[q * 3 + x] = lin[tom[q * 16 + 12 + x]]; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(a, 3)); geo.setAttribute('normal', new T.BufferAttribute(n, 3)); geo.setAttribute('color', new T.BufferAttribute(c, 3)); geo.setIndex(new T.BufferAttribute(new Uint16Array(b, oi, i), 1)); geo.userData.pacote = true; return { m, geo, p };
  }); PACOTE = P;
}
export const peca = k => PACOTE[k];
const rampa = (() => { const t = new T.DataTexture(new Uint8Array([88, 150, 212, 255]), 4, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();

/* Água e lava: planos que ondulam em faixas de cor, sem emenda entre um quadrado e outro. */
const fluido = (corpo) => new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: `varying vec3 vP;varying float vL;void main(){vec4 p=vec4(position,1.);vL=1.;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vL=instanceColor.r;
  #endif
  p=modelMatrix*p;vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `varying vec3 vP;varying float vL;uniform float t;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=vP.xz;vec3 c;${corpo} gl_FragColor=vec4(c*min(vL,1.),1.);}` });
const AGUA = `float a=ru(p*2.2+vec2(t*.35,t*.2)),b=ru(p*2.2-vec2(t*.28,-t*.31)+7.);float q=abs(a-b);c=mix(vec3(.03,.13,.32),vec3(.06,.27,.52),step(.42,ru(p*.9+t*.08)));c=mix(c,vec3(.12,.45,.72),step(q,.075));c=mix(c,vec3(.75,.95,1.05),step(q,.022)*step(.5,ru(p*3.+t*.5)));`;
const LAVA = `float a=ru(p*1.8+vec2(t*.12,-t*.09)),b=ru(p*3.7-vec2(t*.1,t*.14)+3.);float q=a*.65+b*.35+.04*sin(t*1.4+p.x*3.);c=mix(vec3(.5,.05,.02),vec3(1.15,.22,.03),smoothstep(.3,.48,q));c=mix(c,vec3(1.9,.75,.12),step(.55,q));c=mix(c,vec3(2.3,1.6,.6),step(.68,q));`;

export class Cenario {
  constructor(cena) {
    this.cena = cena; this.blocos = new Map(); this.fogos = []; this.portas = new Map(); this.t = 0; const o = new T.Object3D(); this.o = o;
    this.m = { solido: new T.MeshToonMaterial({ vertexColors: true, gradientMap: rampa }), brilho: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.9, 1.7, 1.5) }), agua: fluido(AGUA), lava: fluido(LAVA) };
    this.plano = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
    /* Chamas: três cones por fogo, todos no mesmo desenho. */
    const cone = new T.ConeGeometry(1, 1, 7).translate(0, .5, 0); this.chama = new T.InstancedMesh(cone, new T.MeshBasicMaterial({ color: '#fff' }), 384); this.chama.count = 0; this.chama.frustumCulled = false; cena.add(this.chama); this.luzes = [...Array(4)].map(() => { const l = new T.PointLight('#ff9a4c', 0, 5.2, 1.5); cena.add(l); return l; });
  }
  /* ve(i): 1 à vista, 0 escondido de quem joga (não desenha), .4 na névoa do Mestre. */
  mapa(map, ve, fundo) {
    const nb = Math.ceil(map.w / BLOCO), usados = new Set(); let mudou = false;
    for (let by = 0; by * BLOCO < map.h; by++) for (let bx = 0; bx < nb; bx++) {
      const k = `${bx},${by}`; usados.add(k); let s = `${map.w}${!!fundo}|`; for (let y = by * BLOCO; y < Math.min(map.h, by * BLOCO + BLOCO); y++) for (let x = bx * BLOCO; x < Math.min(map.w, bx * BLOCO + BLOCO); x++) { const i = y * map.w + x; s += map.piso[i] + map.obj[i] + (ve(i) * 10 | 0) + (map.obj[i] === 'D' || map.obj[i] === 'o' ? +Te().portaEmPe(map, x, y) : ''); }
      const v = this.blocos.get(k); if (v?.s === s) continue; mudou = true; this.tira(k); this.blocos.set(k, this.monta(map, ve, fundo, bx, by, s));
    }
    for (const k of [...this.blocos.keys()]) if (!usados.has(k)) { this.tira(k); mudou = true; }
    if (mudou) { this.fogos = [...this.blocos.values()].flatMap(b => b.fogos); const vivas = new Set(); for (const b of this.blocos.values()) for (const p of b.portas) vivas.add(p.k); for (const k of [...this.portas.keys()]) if (!vivas.has(k)) this.portas.delete(k); }
    return mudou;
  }
  tira(k) { const b = this.blocos.get(k); if (!b) return; this.cena.remove(b.g); b.g.traverse(x => x.isInstancedMesh && x.dispose()); this.blocos.delete(k); }
  monta(map, ve, fundo, bx, by, s) {
    const g = new T.Group(), L = new Map(), fogos = [], portas = [], Q = Te(), o = this.o, cor = new T.Color();
    /* A pedra fica mais apagada que o resto: quem tem que saltar aos olhos são as peças. */
    const TOM = k => (k.startsWith('piso.0') ? [.43, .52, .35] : k.startsWith('piso.2') ? [.62, .66, .55] : k.startsWith('obj.1') ? [.8, .85, .68] : k[0] === 'p' ? [.8, .8, .8] : [1, 1, 1]);
    const poe = (chave, x, y, gi = 0, luz = 1, esc = 1, dy = 0) => { if (!L.has(chave)) L.set(chave, []); o.position.set(x + .5, dy, y + .5); o.rotation.set(0, gi, 0); o.scale.setScalar(esc); o.updateMatrix(); const j = 1 + (Q.sorte(x, y, 9) - .5) * .13; L.get(chave).push([o.matrix.clone(), luz * (luz < 1 ? .55 : 1) * j]); };
    for (let y = by * BLOCO; y < Math.min(map.h, by * BLOCO + BLOCO); y++) for (let x = bx * BLOCO; x < Math.min(map.w, bx * BLOCO + BLOCO); x++) {
      const i = y * map.w + x, p = map.piso[i], c = map.obj[i], v = ve(i), a = Q.sorte(x, y), b = Q.sorte(x, y, 5), quarto = (b * 4 | 0) * PI / 2; if (p === ' ' || !v) continue;
      const pedraFunda = fundo && (p === '0' || c === '1');
      if (!pedraFunda) { const n = { 0: 4, m: 2, g: 3, t: 2, s: 2, a: 1, l: 2, 2: 2 }[p] || 1; let q = a * n | 0; if (p === '0') q = a < .5 ? 0 : a < .72 ? 1 : a < .92 ? 2 : 3; if (p === 'g') q = a < .5 ? 0 : a < .88 ? 1 : 2; if (!'1W'.includes(c) || c === ' ') poe(`piso.${p}.${q}`, x, y, p === 'm' || p === 's' ? (b < .5 ? 0 : PI) : quarto, v); if (p === 'a') poe('agua', x, y, 0, v, 1, -.075); if (p === 'l') poe('lava', x, y, 0, v, 1, -.07); }
      if (c === ' ' || (fundo && c === '1')) continue;
      if (c === '1') poe(`obj.1.${a < .42 ? 0 : a < .84 ? 1 : 2}`, x, y, quarto, v); else if (c === 'W') poe(`obj.W.${a * 2 | 0}`, x, y, quarto, v);
      else if (c === 'D' || c === 'o') { const gi = Q.portaEmPe(map, x, y) ? PI / 2 : 0, k = `${x},${y}`; poe('obj.D.0', x, y, gi, v); const f = new T.Group(), h = new T.Group(); f.position.set(x + .5, 0, y + .5); f.rotation.y = gi; h.position.x = -.365; const ab = c === 'o' ? 1 : 0, antes = this.portas.get(k), P = { k, h, ab: antes ? antes.ab : ab, quer: ab }; PACOTE['porta.folha'].forEach(q => { const m = new T.Mesh(q.geo, v < 1 ? (this.m.escuro ??= new T.MeshToonMaterial({ vertexColors: true, gradientMap: rampa, color: '#383838' })) : this.m.solido); m.castShadow = m.receiveShadow = true; h.add(m); }); h.rotation.y = -P.ab * 1.75; f.add(h); g.add(f); portas.push(P); this.portas.set(k, P); }
      else if (c === 'A') poe(`obj.A.${a < .4 ? 0 : a < .75 ? 1 : 2}`, x, y, b * PI * 2, v, .92 + b * .16); else if (c === 'P') poe(`obj.P.${a * 3 | 0}`, x, y, b * PI * 2, v, 1.05); else if (c === 'C') poe(`obj.C.${a < .6 ? 0 : 1}`, x, y, quarto + (b - .5) * .3, v); else if (c === 'B') poe(`obj.B.${a * 2 | 0}`, x, y, b * PI * 2, v); else if (c === 'M') poe('obj.M.0', x, y, no(map, x, y - 1) === 'M' || no(map, x, y + 1) === 'M' ? PI / 2 : 0, v);
      else if (c === 'T') { poe('obj.T.0', x, y, quarto, v); if (v === 1) fogos.push({ x: x + .5, y: .76, z: y + .5, k: 1, f: a * 9 }); } else if (c === 'F') { poe('obj.F.0', x, y, b * PI * 2, v); if (v === 1) fogos.push({ x: x + .5, y: .08, z: y + .5, k: 1.55, f: a * 9 }); }
    }
    for (const [k, M] of L) for (const q of PACOTE[k] || [{ m: k, geo: this.plano }]) { const tom = TOM(k), x = new T.InstancedMesh(q.geo, this.m[q.m], M.length); M.forEach(([mt, l], i) => { x.setMatrixAt(i, mt); x.setColorAt(i, cor.setRGB(l * tom[0], l * tom[1], l * tom[2])); }); x.receiveShadow = q.m === 'solido'; x.castShadow = k.startsWith('obj'); x.computeBoundingSphere(); g.add(x); }
    this.cena.add(g); return { g, s, fogos, portas };
  }
  /* olho: onde a câmera mira; as quatro luzes ficam nos fogos mais próximos. */
  anima(dt, olho) {
    this.t += dt; const t = this.t, o = this.o, cor = new T.Color(); this.m.agua.uniforms.t.value = this.m.lava.uniforms.t.value = t; let mexe = false;
    for (const p of this.portas.values()) if (Math.abs(p.ab - p.quer) > .002) { p.ab += (p.quer - p.ab) * (1 - Math.exp(-dt * 9)); p.h.rotation.y = -p.ab * 1.75; mexe = true; }
    const F = this.fogos.slice(0, 128); let n = 0; for (const f of F) for (let j = 0; j < 3; j++) { const w = Math.sin(t * (9 + j * 3) + f.f + j * 2) * .5 + Math.sin(t * 15 + f.f * 2 + j) * .5, r = [.115, .08, .045][j] * f.k, h = [.36, .29, .17][j] * f.k * (1 + w * .16); o.position.set(f.x + Math.sin(t * 6 + f.f + j) * .012, f.y, f.z + Math.cos(t * 5 + f.f) * .012); o.rotation.set(0, t * 2 + j, w * .07); o.scale.set(r, h, r); o.updateMatrix(); this.chama.setMatrixAt(n, o.matrix); this.chama.setColorAt(n++, cor.set(['#ff5a1c', '#ff9a30', '#ffe08a'][j]).multiplyScalar([1.5, 1.8, 2][j])); }
    this.chama.count = n; if (n) { this.chama.instanceMatrix.needsUpdate = true; this.chama.instanceColor.needsUpdate = true; }
    const P = F.length > 4 ? [...F].sort((a, b) => Math.hypot(a.x - olho.x, a.z - olho.z) - Math.hypot(b.x - olho.x, b.z - olho.z)) : F; this.luzes.forEach((l, i) => { const f = P[i]; l.intensity = f ? 5.5 * f.k * (1 + Math.sin(t * 11 + f.f) * .06 + Math.sin(t * 17 + f.f) * .05) : 0; if (f) l.position.set(f.x, f.y + .55, f.z); }); return mexe;
  }
}
const no = (map, x, y) => (x < 0 || y < 0 || x >= map.w || y >= map.h ? ' ' : map.obj[y * map.w + x]);

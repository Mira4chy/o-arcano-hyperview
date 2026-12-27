"""Oficina das miniaturas do Arcano, no Blender.
Lê as peças do site, refina cada uma e devolve tudo num pacote leve.
Uso: blender -b --factory-startup --python melhora.py -- pecas.json saida.blend saida.bin saida.json"""
import bpy, bmesh, json, sys, os, re, math, random, struct, time
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
ARQ, BLEND, BIN, IDX = sys.argv[sys.argv.index('--') + 1:][:4]
D = json.load(open(ARQ, encoding='utf-8')); T0 = time.time(); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()   # site (Y para cima) → Blender (Z para cima)
mat4 = lambda a: C @ Matrix([a[i::4] for i in range(4)]) @ Ci
P = lambda x, y, z: V((x, -z, y))
MOLE = {'pano', 'pano2', 'couro', 'cabelo'}

# ── Materiais ─────────────────────────────────────────────
def material(nome, cor):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    r, g, c = [((int(cor[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]; canal = nome.split('.')[-1]
    a = n.new('ShaderNodeVertexColor'); a.layer_name = 'pintura'; x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    cor_in = [i for i in x.inputs if i.type == 'RGBA']; cor_in[0].default_value = (r * 1.2, g * 1.2, c * 1.2, 1); l.new(a.outputs[0], cor_in[1]); l.new([o for o in x.outputs if o.type == 'RGBA'][0], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = {'metal': .85, 'detalhe': .8}.get(canal, 0); b.inputs['Roughness'].default_value = {'metal': .32, 'detalhe': .3, 'olho': .15, 'brilho': .2, 'pele': .55}.get(canal, .8)
    if canal == 'brilho': b.inputs['Emission Color'].default_value = (r, g, c, 1); b.inputs['Emission Strength'].default_value = 3
    return m
MATS = {}
def mat(canal, skin=None):
    k = f"{skin['nome'] if skin else 'padrao'}.{canal}"
    if k not in MATS: MATS[k] = material(k, (skin['cores'].get(canal) if skin else None) or D['fixas'][canal])
    return MATS[k]

# ── Formas ────────────────────────────────────────────────
def objeto(bm, nome='x'):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); return o
def modifica(o, *mods):
    for tipo, k in mods:
        m = o.modifiers.new(tipo, tipo)
        for a, v in k.items(): setattr(m, a, v)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); velho = o.data; o.data = me; bpy.data.meshes.remove(velho); return o
def junta(objs):
    bm = bmesh.new()
    for o in objs: bm.from_mesh(o.data); me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return objeto(bm)
def parte(p):
    bm = bmesh.new(); q = p['p']; vs = [bm.verts.new(P(*q[i:i + 3])) for i in range(0, len(q), 3)]
    for i in range(0, len(p['i']), 3):
        try: bm.faces.new([vs[j] for j in p['i'][i:i + 3]])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.verts.ensure_lookup_table(); return bm
aberta = lambda bm: any(e.is_boundary for e in bm.edges)
def elipsoide(c, r, rot=0, n=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); m = Matrix.Rotation(rot, 4, 'Y')
    for v in bm.verts: v.co = m @ V((v.co.x * r[0], v.co.y * r[2], v.co.z * r[1])) + P(*c)
    return objeto(bm)
def divide(o, maior, vezes=2):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(vezes):
        e = [e for e in bm.edges if e.calc_length() > maior]
        if not e: break
        bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free(); return o
def esculpe(o, f):
    """f(ponto no espaço do site, normal) devolve o novo ponto."""
    me = o.data; ns = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, ns):
        q = f(V((v.co.x, v.co.z, -v.co.y)), V((n.x, n.z, -n.y)))
        if q is not None: v.co = P(*q)
    me.update(); return o
def funde(objs, voxel=.007, sobra=.4, lisa=3):
    o = junta(objs); return modifica(o, ('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=lisa)), ('DECIMATE', dict(ratio=sobra)))
def mecha(pts, larg, chato=.55, n=11, lados=6, cresce=.25):
    """Mecha de cabelo, pelo ou pena: tubo achatado que afina na ponta."""
    pts = [V(p) for p in pts]; bm = bmesh.new(); an = []; L = len(pts) - 1
    def cv(t):
        x = min(t * L, L - 1e-5); i = int(x); f = x - i; a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(L, i + 2)]
        return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    fora = V((0, 0, 0))
    for p in pts: fora += V((p.x, 0, p.z))
    for i in range(n + 1):
        t = i / n; c = cv(t); d = (cv(min(1, t + .02)) - cv(max(0, t - .02))).normalized(); l = d.cross(V((c.x, .001, c.z))).normalized(); u = l.cross(d); w = larg * (min(1, t / cresce) ** .5) * (1 - t ** 2.6) + .0012
        an.append([bm.verts.new(P(*(c + l * math.cos(a) * w + u * math.sin(a) * w * chato * (1.35 if math.sin(a) > 0 else .7)))) for a in [k / lados * 2 * math.pi for k in range(lados)]])
    for a, b in zip(an, an[1:]):
        for k in range(lados): bm.faces.new((a[k], a[(k + 1) % lados], b[(k + 1) % lados], b[k]))
    bm.faces.new(an[0][::-1]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return objeto(bm)
R = random.uniform
G = lambda d2, s: math.exp(-d2 / (s * s))

# ── Elmos e capuzes: ver cabecas.py ─
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True; import cabecas; cabecas.usa(globals()); PRONTAS = {}
# ── Corpo, roupas e armas: ver moldes.py, armas.py, roupas.py e corpos.py ─
import moldes; moldes.usa(globals()); NOVAS = {}
for nome, lista in (('armas', 'ARMAS'), ('roupas', 'ROUPAS'), ('corpos', 'CORPOS')):
    if os.path.exists(os.path.join(sys.path[0], nome + '.py')): q = __import__(nome); q.usa(globals()); NOVAS.update(getattr(q, lista))

# ── Peças refeitas do zero ────────────────────────────────
def cabelo_solto(franja, topo=True, y0=.2, comp=-.2):
    L = []
    if topo: L.append(elipsoide((0, .165, -.022), (.134, .124, .137), n=3))
    for camada, (n, r, w) in enumerate([(17, .148, .034), (15, .163, .028)]):
        for i in range(n):
            a = 1.02 + (i + camada * .5) / n * (2 * math.pi - 2.04); s, c = math.sin(a), math.cos(a); f = comp * R(.75, 1.12) if abs(c) < .96 else comp; tras = -c
            q = [(s * .03, .285, c * .03 - .02), (s * .1, .255, c * .1 - .012)] if topo else [(s * .11, y0 + .02, c * .11)]
            q += [(s * r * .98, .15, c * r - .012), (s * r * 1.05, max(.02, comp + .045), c * r - .012), (s * r * .98, f * .55 if comp < 0 else comp + .02, c * r - .02), (s * r * (.92 + R(-.12, .22)), f, c * r * (.95 + R(-.05, .25)) - .02)]
            L.append(mecha(q, w))
    if franja:
        for i, (x, h) in enumerate([(-.115, .1), (-.078, .172), (-.035, .19), (.012, .183), (.055, .176), (.098, .15), (.122, .08)]): L.append(mecha([(.03, .29, .0), (x * .55 + .012, .294, .078), (x * .97, .248, .14 - abs(x) * .25), (x * 1.13, h, .156 - abs(x) * .42)], .031))
    return L
def penacho():
    L = []
    for i in range(17):
        a = -.75 + i * .165; r = .176; alto = .1 + .075 * math.sin(min(1, i / 11) * math.pi * .62); o = V((0, .155 + math.cos(a) * r, -math.sin(a) * r)); f = V((0, math.cos(a), -math.sin(a))); t = V((0, -math.sin(a), -math.cos(a)))
        for s in (-.012, .012): L.append(mecha([o + V((s, 0, 0)), o + f * alto * .55 + V((s * 1.5, 0, 0)), o + f * alto + t * .035 + V((s * 2.2, 0, 0)), o + f * alto * 1.02 + t * .1 + V((s * 2.6, 0, 0))], .024, .7, 8))
    return L
def pelame():
    L = []
    for fila in range(4):
        for i in range(30):
            a = .72 + (i + fila * .37) / 29 * (2 * math.pi - 1.44); s, c = math.sin(a), math.cos(a); e = .165 + fila * .014; y = .245 - fila * .026; b = V((s * e * 1.12, y, c * e * .8 - .008)); f = V((s, R(.1, .45) - fila * .28, c)).normalized(); L.append(mecha([b, b + f * .04, b + f * .068 + V((0, -.028, 0)), b + f * .075 + V((R(-.012, .012), -.062, 0))], .02, .8, 6, 5))
    return L
def vulto():
    """A cabeça é só um vulto liso: ninguém mostra o rosto."""
    E = elipsoide; return funde([E((0, .155, -.01), (.12, .12, .13), n=3), E((0, .1, .02), (.1, .098, .1), n=3), E((0, .05, .035), (.072, .05, .075))], .008, .35, 6)
def mao(s):
    """Punho fechado em volta do cabo, com quatro dedos e polegar."""
    E = elipsoide; L = [E((s * .008, -.018, 0), (.026, .03, .04)), E((0, .002, 0), (.031, .022, .034))]
    for i, z in enumerate((.033, .011, -.011, -.032)):
        r = .031 - (i == 3) * .003
        for k in range(9): a = -.35 + k * .36; L.append(E((s * math.cos(a) * r, -.041 - math.sin(a) * r * 1.05, z), (.0125, .0125, .0118), n=1))
    for k in range(6): t = k / 5; L.append(E((-s * (.018 + .018 * math.sin(t * 2.4)), -.006 - t * .04, .036 - t * .02), (.0125, .0125, .0125), n=1))
    return funde(L, .0045, .4, 1)
def bota(s):
    E = elipsoide; L = [E((0, .035, -.006), (.056, .07, .058)), E((0, -.01, -.012), (.052, .045, .058)), E((s * .002, -.028, .035), (.052, .036, .075)), E((s * .006, -.036, .092), (.05, .028, .052)), E((0, -.05, -.03), (.044, .02, .045))]
    o = funde(L, .006, .45, 3); return esculpe(o, lambda p, n: V((p.x, max(p.y, -.056), p.z)) + n * .004 * math.sin(p.y * 150 + nz(p, 14) * 4) * G((p.y - .015) ** 2, .035))
def refeita(chave, g):
    j, m = g['junta'], g['mat']; s = 1 if j.endswith('E') else -1
    if chave in cabecas.CABECAS:
        if chave not in PRONTAS: PRONTAS[chave] = cabecas.CABECAS[chave]()
        return PRONTAS[chave].pop((j, m), None)
    if chave == 'corpo.base':
        if j == 'cabeca' and m == 'sombra': return vulto()
        if j.startswith('mao') and m == 'pele': return mao(s)
    if chave in ('botas.couro', 'botas.grevas') and j.startswith('pe') and j != 'peito' and m == 'couro': return bota(s)
    if chave == 'traco.pe' and m == 'pele': return bota(s)
    if chave.startswith('cabelo.') and m == 'cabelo': return junta(cabelo_solto(True, comp={'curto': .075, 'medio': -.08, 'longo': -.24, 'solto': -.38}[chave[7:]]))
    if chave == 'elmo.fechado' and m == 'pano': return junta(penacho())

def montada(chave, gs):
    """Peça inteira feita no Blender: cada parte vai para o grupo da sua junta (nome) ou para um grupo da própria peça (número)."""
    L = [(None, g) for g in gs if g['vivo']]
    for (j, m), o in NOVAS[chave]().items():
        c = [g for g in gs if (g['g'] == j if isinstance(j, int) else g['junta'] == j)]
        if not c: print('ERROR', chave, (j, m), 'sem lugar no site'); continue
        g = min(c, key=lambda g: (g['mat'] != m, g['g']))
        if not isinstance(j, int): o.data.transform((mat4(D['juntas'][j]).inverted() @ mat4(g['matriz'])).inverted())
        L.append((o, dict(chave=chave, g=g['g'], junta=g['junta'], mat=m, matriz=g['matriz'], vivo=False)))
    return L

# ── Ajustes de escultura por peça ─────────────────────────
nz = lambda p, f, k=0: noise.noise(V((p.x * f + k, p.y * f, p.z * f)))
def dobras(j):
    """Vincos de roupa perto das juntas."""
    if j.startswith(('braco', 'ante')): return lambda p, n: p + n * (.0052 * math.sin(p.y * 120 + p.x * 34 + nz(p, 14) * 5) * (G((p.y + .19) ** 2, .07) + .5 * G(p.y ** 2, .05)))
    if j.startswith(('coxa', 'canela')): return lambda p, n: p + n * (.006 * math.sin(p.y * 95 + p.x * 40 + nz(p, 12) * 5) * (G((p.y + .22) ** 2, .08) + .6 * G(p.y ** 2, .06)))
    return lambda p, n: p + n * (.004 * nz(p, 22) + .003 * math.sin(p.y * 60 + p.x * 50 + nz(p, 9) * 4))
def couraca(p, n):
    if n.z < .1: return p
    x = abs(p.x); q = p + V((0, 0, 1)) * (.011 * G(p.x ** 2, .022) + .012 * G((x - .075) ** 2 + (p.y - .125) ** 2, .06)); return q - V((0, 0, 1)) * .003 * G((p.y - .055 - x * .12) ** 2, .014)
def fio(o):
    """Afina a lâmina até o fio e deixa pequenos dentes de uso."""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); zs = [v.co.y for v in bm.verts]; zm = max(map(abs, zs)); lado = [v.co.copy() for v in bm.verts if abs(v.normal.y) < .55]
    if len(lado) > 6:
        from mathutils.kdtree import KDTree
        k = KDTree(len(lado)); [k.insert(V((c.x, 0, c.z)), i) for i, c in enumerate(lado)]; k.balance()
        for v in bm.verts:
            d = k.find(V((v.co.x, 0, v.co.z)))[2]; v.co.y *= .14 + 1.15 * min(1, d / .034) ** .8
            if d < .004 and noise.noise(v.co * 60) > .35: c = V((0, v.co.y, v.co.z)); v.co = v.co.lerp(c, .09)
    bm.to_mesh(o.data); bm.free(); return o

def melhora(chave, g):
    m, j = g['mat'], g['junta']
    if g['vivo']: return None
    o = refeita(chave, g)
    if o: return o
    abertos, fechados, duros = [], [], []
    for p in g['partes']:
        bm = parte(p); ab = aberta(bm)
        if m in MOLE: (abertos if ab else fechados).append(objeto(bm))
        else: duros.append((objeto(bm), ab, p['tipo']))
    if duros:
        L = []
        for o, ab, tipo in duros:
            mods = [('SOLIDIFY', dict(thickness=.009, offset=-1))] if ab else []
            if m not in ('brilho', 'papel', 'vista', 'olho', 'asa') and tipo not in ('CapsuleGeometry', 'SphereGeometry', 'TorusGeometry', 'TubeGeometry', 'IcosahedronGeometry', 'DodecahedronGeometry'): mods.append(('BEVEL', dict(width=.0045, segments=2, limit_method='ANGLE', angle_limit=math.radians(34))))
            if mods: o = modifica(o, *mods)
            if tipo == 'ExtrudeGeometry' and chave.startswith('arma') and m == 'metal': o = fio(divide(o, .022, 4))
            else: o = divide(o, .034, 2)
            L.append(o)
        o = junta(L)
        if chave == 'peito.couraca' and j == 'peito' and m == 'metal': o = esculpe(divide(o, .017, 2), couraca)
        if m in ('metal', 'detalhe', 'osso', 'madeira'):
            k = {'metal': .0004 if chave.startswith('arma') else .0013, 'detalhe': .0008, 'osso': .002, 'madeira': .0022}[m]; o = esculpe(o, lambda p, n: p + n * k * (nz(p, 38) + .6 * nz(p, 90, 3)))
        if chave == 'cabeca.chifres' and m == 'metal': o = esculpe(o, lambda p, n: p + n * (.0035 * math.sin(p.y * 330) * math.sin(math.atan2(p.x, p.z) * 46) if p.y < .012 else 0))
        if m == 'chifre' and len(o.data.vertices) > 60: o = esculpe(o, lambda p, n: p + n * .0024 * math.sin(p.length * 190))
        if m == 'madeira': o = esculpe(divide(o, .02, 2), lambda p, n: p + n * .0018 * math.sin((p.x - p.z) * 420 + nz(p, 16) * 3))
        if m == 'osso' and chave == 'cabeca.chifres': o = esculpe(divide(o, .014, 2), lambda p, n: p + n * .0028 * math.sin(p.length * 210))
    else:
        L = []
        if abertos:
            a = modifica(junta(abertos), ('SOLIDIFY', dict(thickness=.011, offset=0)), ('SUBSURF', dict(levels=1, render_levels=1)))
            k = {'calca.robe': .7, 'elmo.chapeu': 1.6}.get(chave, 1); L.append(esculpe(a, lambda p, n: p + n * k * (.0042 * nz(p, 16) + .0035 * math.sin(math.atan2(p.x, p.z) * 23 + p.y * 9 + nz(p, 7) * 3) * min(1, abs(p.y) * 5))))
        if chave in ('elmo.capuz',) and m == 'pano' and j == 'cabeca': fechados.append(elipsoide((0, .287, .045), (.1, .036, .1), n=3))
        if fechados: b = funde(fechados, .0062, .36, 2); L.append(esculpe(b, dobras(j) if m != 'couro' else (lambda p, n: p + n * (.0022 * nz(p, 45) + .0022 * nz(p, 18)))))
        o = junta(L)
        if chave == 'elmo.chapeu' and m == 'pano': o = esculpe(o, lambda p, n: p + (n * (.0075 * math.sin(p.y * 62 + math.atan2(p.x, p.z) * 1.3 + nz(p, 9) * 4) * min(1, max(0, p.y - .27) * 9))))
    if chave == 'apoio.escudo': o = esculpe(o, lambda p, n: V((p.x, p.y, p.z - p.x * p.x * 1.5 - p.y * p.y * .25)))
    return o

# ── Pintura: sombra nos cantos, quina gasta e luz de cima ─
RAIOS = []
for i in range(22): z = (i + .5) / 22; r = math.sqrt(1 - z); a = i * 2.39996; RAIOS.append(V((r * math.cos(a), r * math.sin(a), math.sqrt(z))))
def pinta(o, mw, bvh, m, forca=1):
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); rot = mw.to_3x3(); tons = []
    quina = {'metal': .34, 'detalhe': .3, 'madeira': .3, 'couro': .3, 'osso': .25, 'pele': .1, 'cabelo': .34}.get(m, .2) * forca
    for v in bm.verts:
        n = (rot @ v.normal).normalized(); p = mw @ v.co + n * .003; q = n.to_track_quat('Z', 'Y'); bate = 0
        for r in RAIOS:
            h = bvh.ray_cast(p, q @ r, .24)
            if h[0]: bate += 1 - h[3] / .24
        oc = 1 - min(1, bate / len(RAIOS) * 1.25); k = sum((e.other_vert(v).co - v.co).normalized().dot(v.normal) for e in v.link_edges) / max(1, len(v.link_edges))
        tons.append(max(.16, min(1, (.36 + .47 * oc) - k * quina * (1.4 if k < 0 else 1.7) + .06 * n.z)))
    for _ in range(1): tons = [t * .6 + .4 * sum(tons[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges)) for v, t in zip(bm.verts, tons)]
    bm.free(); a = me.color_attributes.new('pintura', 'FLOAT_COLOR', 'POINT')
    for i, t in enumerate(tons): a.data[i].color = (t, t, t, 1)

# ── Produção ──────────────────────────────────────────────
grupos = {}
SO = os.environ.get('SO')   # expressão com as peças a refazer; as outras ficam como estão no pacote
for g in D['pecas']:
    if not SO or g['chave'] == 'corpo.base' or re.match(SO, g['chave']): grupos.setdefault(g['chave'], []).append(g)
feitos = {}
def arvore(lista):
    vs, fs = [], []
    for o, mw in lista:
        b = len(vs); vs += [mw @ v.co for v in o.data.vertices]; fs += [[b + i for i in f.vertices] for f in o.data.polygons]
    return BVHTree.FromPolygons(vs, fs)
for chave, gs in list(grupos.items()):
    L = []
    pares = montada(chave, gs) if chave in NOVAS else [(melhora(chave, g), g) for g in gs]
    if chave in NOVAS: grupos[chave] = [g for _, g in pares]
    for o, g in pares:
        if not o: continue
        if g['mat'] not in MOLE or g['mat'] == 'x': o = modifica(o, ('EDGE_SPLIT', dict(split_angle=math.radians(44))))
        teto = (5200 if 'carranca' in chave else 3600) if chave in cabecas.CABECAS else 1700 if chave in NOVAS else 1200
        if len(o.data.vertices) > teto * 1.08: o = modifica(o, ('DECIMATE', dict(ratio=teto / len(o.data.vertices))))
        if g['mat'] not in ('brilho', 'papel', 'vista', 'olho'): o.data.shade_smooth()
        o.name = o.data.name = f"{chave}.{g['junta']}.{g['g']}.{g['mat']}"; L.append((o, mat4(g['matriz']), g))
    feitos[chave] = L
base = [(o, m) for o, m, _ in feitos['corpo.base']]
for k, r in PRONTAS.items():
    if r: print('ERROR', k, 'sobrou sem lugar no site:', list(r))
for chave, L in feitos.items():
    so = chave.startswith('arma') or chave in ('acessorio.escudo', 'acessorio.grimorio', 'traco.asas'); eu = [(o, m) for o, m, _ in L]; b = arvore(eu if so or chave == 'corpo.base' else eu + base)
    for o, m, g in L: pinta(o, m, b, g['mat'], (2.4 if chave in cabecas.CABECAS else 1.6) if (chave in cabecas.CABECAS or chave in NOVAS) and g['mat'] in MOLE else 1)
print('REFINADAS', sum(map(len, feitos.values())), 'malhas,', sum(len(o.data.vertices) for L in feitos.values() for o, _, _ in L), 'vértices,', sum(len(o.data.loop_triangles) or len(o.data.polygons) for L in feitos.values() for o, _, _ in L), 'faces', round(time.time() - T0), 's')

# ── Pacote para o site ────────────────────────────────────
b = bytearray(); idx = {}
for chave, L in feitos.items():
    for o, _, g in L:
        me = o.data; me.calc_loop_triangles(); n = len(me.vertices); esc = max(1e-6, max(max(map(abs, v.co)) for v in me.vertices)); ini = len(b); t = me.color_attributes['pintura'].data
        for v in me.vertices: c, q = v.co / esc * 32766, v.normal * 126; b += struct.pack('<4h4b', int(c.x), int(c.z), int(-c.y), 0, int(q.x), int(q.z), int(-q.y), 0)
        for i in range(n): b.append(int(t[i].color[0] * 255))
        while len(b) % 4: b.append(0)
        ii = len(b); tri = [i for f in me.loop_triangles for i in f.vertices]; b += struct.pack(f"<{len(tri)}{'H' if n < 65536 else 'I'}", *tri)
        while len(b) % 4: b.append(0)
        idx.setdefault(chave, []).append(dict(g=g['g'], m=g['mat'], v=n, i=len(tri), e=round(esc, 6), o=ini, oi=ii))
if SO: idx = {k: v for k, v in idx.items() if re.match(SO, k)}
open(BIN, 'wb').write(b); json.dump(idx, open(IDX, 'w'), separators=(',', ':')); print('PACOTE', round(len(b) / 1e6, 2), 'MB')

if SO: sys.exit(0)
# ── Arquivo .blend: os modelos prontos e a biblioteca ─
def colecao(nome, pai=None): c = bpy.data.collections.new(nome); (pai or cena.collection).children.link(c); return c
bib = colecao('Biblioteca de peças')
for i, (chave, L) in enumerate(feitos.items()):
    c = colecao(chave, bib)
    for o, m, g in L: cena.collection.objects.unlink(o); c.objects.link(o); o.matrix_world = Matrix.Translation(V(((i % 9) * 1.3 - 5.2, 9 + (i // 9) * 1.6, 0))) @ m; o.data.materials.append(mat(g['mat']))
    if chave.startswith('capa') : c['aviso'] = 'O pano da capa é animado no site'
for x, y, sk in [((i % 8 - 3.5) * 1.3, (i // 8) * 1.9, sk) for i, sk in enumerate(D['skins'])]:
    c = colecao(sk['nome']); lugar = Matrix.Translation(V((x, y, 0)))
    for chave in sk['chaves']:
        for g in grupos.get(chave, []):
            if chave == 'corpo.base' and sk['pecas']['calca'] == 'robe' and g['junta'].startswith(('coxa', 'canela')): continue
            rel = mat4(D['juntas'][g['junta']]).inverted() @ mat4(g['matriz']); mw = lugar @ mat4(D['poses'][sk['nome']][g['junta']]) @ rel; f = [o for o, _, q in feitos[chave] if q is g]
            if g['vivo']: f = [junta([objeto(parte(p)) for p in g['partes']])]; cena.collection.objects.unlink(f[0]); a = f[0].data.color_attributes.new('pintura', 'FLOAT_COLOR', 'POINT'); [setattr(q, 'color', (.8, .8, .8, 1)) for q in a.data]
            for o in f: n = o.copy(); c.objects.link(n); n.matrix_world = mw; n.material_slots or n.data.materials.append(mat(g['mat'])); n.material_slots[0].link = 'OBJECT'; n.material_slots[0].material = mat(g['mat'], sk)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.39, depth=.07, location=(x, y, .037)); q = bpy.context.object; q.name = 'Base ' + sk['nome']; modifica(q, ('BEVEL', dict(width=.012, segments=3))); q.data.color_attributes.new('pintura', 'FLOAT_COLOR', 'POINT'); [setattr(t, 'color', (.8, .8, .8, 1)) for t in q.data.color_attributes[0].data]; q.data.materials.append(mat('base'))
bib.hide_render = True
w = bpy.data.worlds.new('m'); cena.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .13, .26, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, .0)); bpy.context.object.data.materials.append(material('chao.base', '#2b2146')); bpy.context.object.name = 'Chão'; bpy.context.object.data.color_attributes.new('pintura', 'FLOAT_COLOR', 'POINT')
for q in bpy.context.object.data.color_attributes[0].data: q.color = (.8, .8, .8, 1)
for nome, e, tam, cor, p in [('Principal', 520, 3, (1, .88, .74), (-4, -4.4, 6)), ('Contraluz', 700, 3, (.5, .55, 1), (4, 7, 5)), ('Preenche', 200, 4, (.8, .6, 1), (5, -4, 3))]:
    l = bpy.data.lights.new(nome, 'AREA'); l.energy, l.size, l.color = e, tam, cor; o = bpy.data.objects.new(nome, l); cena.collection.objects.link(o); o.location = p; o.rotation_euler = (V((0, 0, .8)) - V(p)).to_track_quat('-Z', 'Y').to_euler()
k = bpy.data.cameras.new('Câmera'); k.lens = 58; o = bpy.data.objects.new('Câmera', k); cena.collection.objects.link(o); o.location = (0, -7.2, 6.4); o.rotation_euler = (V((0, 1.75, .55)) - o.location).to_track_quat('-Z', 'Y').to_euler(); cena.camera = o
cena.render.resolution_x, cena.render.resolution_y = 1500, 1300; cena.view_settings.view_transform = 'AgX'; cena.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [i.identifier for i in cena.view_settings.bl_rna.properties['look'].enum_items] else 'None'
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True); print('BLEND salvo', round(time.time() - T0), 's')

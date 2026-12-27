"""Cenário e monstros do grid 3D do Arcano, modelados no Blender.
Medidas do site: 1 casa = 1, Y para cima, o topo do chão fica em 0 e os monstros olham para +Z.
Uso: blender -b --factory-startup --python cenario.py -- saida.blend saida.bin saida.json"""
import bpy, bmesh, json, sys, math, random, struct, time
from mathutils import Vector as V, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
BLEND, BIN, IDX = sys.argv[sys.argv.index('--') + 1:][:3]
T0 = time.time(); PI = math.pi; sin, cos = math.sin, math.cos
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene
R = random.Random(4); u = lambda a, b: R.uniform(a, b)
lin = lambda h: V([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)])
srgb = lambda c: max(0, min(255, round(255 * (1.055 * c ** (1 / 2.4) - .055 if c > .0031 else c * 12.92))))

# ── Formas: cada uma devolve (malha, cor) ─────────────────
def solta(bm, cor, canal='solido', var=.0):
    me = bpy.data.meshes.new('x'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('x', me); cena.collection.objects.link(o); return dict(o=o, cor=lin(cor) * (1 + u(-var, var)), m=canal)
def mods(q, *L):
    o = q['o']
    for tipo, k in L:
        m = o.modifiers.new(tipo, tipo)
        for a, v in k.items(): setattr(m, a, v)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return q
def torto(bm, f, k=2.3):
    s = V((u(0, 99), u(0, 99), u(0, 99)))
    for v in bm.verts: v.co += noise.noise_vector(v.co * k + s) * f
def cubo(c, d, cor, r=.02, rot=(0, 0, 0), torce=0, var=.1, tira=None, canal='solido'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = V((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2])) + V((u(-1, 1), u(-1, 1), u(-1, 1))) * torce
    if r: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(d) * .45), segments=1, affect='EDGES')
    m = Matrix.Translation(V(c)) @ Euler(rot).to_matrix().to_4x4(); bm.transform(m)
    if tira:
        bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if tira(f.calc_center_median(), f.normal)], context='FACES')
    me = bpy.data.meshes.new('x'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('x', me); cena.collection.objects.link(o); return dict(o=o, cor=lin(cor) * (1 + u(-var, var)), m=canal)
def pedra(c, r, cor, n=13, chata=1, var=.12):
    bm = bmesh.new(); r = r if hasattr(r, '__len__') else (r, r * chata, r)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; a = i * 2.4 + u(-.5, .5); k = math.sqrt(1 - y * y); q = u(.82, 1.08); bm.verts.new(V((cos(a) * k * r[0], y * r[1], sin(a) * k * r[2])) * q + V(c))
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=list({*h['geom_interior'], *h['geom_unused']} & set(bm.verts)), context='VERTS'); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r) * .07, segments=1, affect='EDGES'); return solta(bm, cor, var=var)
def tubo(pts, rs, cor, n=7, passos=8, chato=1, canal='solido', torce=0, var=.08):
    """Tubo por uma curva, com a grossura mudando de ponto em ponto."""
    p = [V(q) for q in pts]; L = len(p) - 1; bm = bmesh.new(); an = []; fr = None
    def cv(t):
        x = min(t * L, L - 1e-5); i = int(x); f = x - i; a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(L, i + 2)]; return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    def ra(t): x = min(t * L, L - 1e-5); i = int(x); f = x - i; return rs[i] * (1 - f) + rs[i + 1] * f
    N = max(1, passos if L > 1 else 1)
    for j in range(N + 1):
        t = j / N; o = cv(t); d = (cv(min(1, t + .02)) - cv(max(0, t - .02))).normalized(); fr = d.orthogonal().normalized() if fr is None else (fr - d * fr.dot(d)).normalized(); b = d.cross(fr); r = max(ra(t), 1e-4)
        an.append([bm.verts.new(o + (fr * cos(2 * PI * k / n) + b * sin(2 * PI * k / n) * chato) * r) for k in range(n)])
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(an[0]); bm.faces.new(an[-1]); torto(bm, torce) if torce else None; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=3e-4); return solta(bm, cor, canal, var)
def elip(c, r, cor='#ffffff', rot=(0, 0, 0), sub=2, torce=0, k=4, canal='solido', var=.05):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); r = r if hasattr(r, '__len__') else (r,) * 3
    for v in bm.verts: v.co = V((v.co.x * r[0], v.co.y * r[1], v.co.z * r[2]))
    bm.transform(Matrix.Translation(V(c)) @ Euler(rot).to_matrix().to_4x4()); torto(bm, torce, k) if torce else None; return solta(bm, cor, canal, var)
def torno(perfil, cor, n=12, c=(0, 0, 0), canal='solido', var=.06, dente=0, dn=0):
    bm = bmesh.new(); an = [[bm.verts.new(V(c) + V((cos(2 * PI * k / n) * r * (1 + dente * cos(2 * PI * k / n * dn)), y, sin(2 * PI * k / n) * r * (1 + dente * cos(2 * PI * k / n * dn))))) for k in range(n)] for r, y in perfil]
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new((a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]))
    bm.faces.new(an[0]); bm.faces.new(an[-1]); return solta(bm, cor, canal, var)
def chapa(cor, alto, n=9, h=.16, var=.04):
    """Quadrado de chão com relevo por cima; as beiras ficam retas para emendar com o vizinho."""
    bm = bmesh.new(); g = [[bm.verts.new((x / n - .5, 0, z / n - .5)) for x in range(n + 1)] for z in range(n + 1)]
    for z in range(n):
        for x in range(n): bm.faces.new((g[z][x], g[z + 1][x], g[z + 1][x + 1], g[z][x + 1]))
    for l in g:
        for v in l: k = min(1, (0.5 - max(abs(v.co.x), abs(v.co.z))) * 6); v.co.y = alto(v.co.x, v.co.z) * k - .004
    b = [v for v in bm.verts if max(abs(v.co.x), abs(v.co.z)) > .499]; e = [e for e in bm.edges if e.is_boundary]; q = bmesh.ops.extrude_edge_only(bm, edges=e)
    for v in q['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.y = -h
    return solta(bm, cor, var=var)
def tufo(x, z, cor, n=3, alto=.12):
    return [tubo([(x + u(-.02, .02), -.01, z + u(-.02, .02)), (x + u(-.07, .07), alto * u(.7, 1.2), z + u(-.07, .07))], [.017, .001], cor, n=4) for _ in range(n)]
def funde(L, cor, voxel=.022, sobra=.45, lisa=4, canal='corpo'):
    bm = bmesh.new()
    for q in L: bm.from_mesh(q['o'].data); bpy.data.objects.remove(q['o'])
    o = solta(bm, cor, canal); return mods(o, ('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=lisa)), ('DECIMATE', dict(ratio=sobra)))

PECAS = {}
def peca(chave, *itens, pino=(0, 0, 0), chao=True):
    L = []
    for i in itens: L += i if isinstance(i, list) else [i]
    PECAS[chave] = dict(L=L, pino=pino, chao=chao)

# ── Pisos ─────────────────────────────────────────────────
PD, PD2, PDT = '#594b8c', '#4d4079', '#7f6fb4'
dentro = lambda c, n: n.y < -.5
def laje(x0, z0, x1, z1, y=0, cor=PD): g = .022; return cubo(((x0 + x1) / 2, -.09 + y, (z0 + z1) / 2), (x1 - x0 - g, .18, z1 - z0 - g), cor, .028, (u(-.012, .012), 0, u(-.012, .012)), var=.13, tira=dentro)
fundo = lambda cor='#1a1230', y=-.05: cubo((0, y - .06, 0), (1, .12, 1), cor, 0, var=0, tira=dentro)
def racha(x, z, a, n=4):
    L = []
    for i in range(n): b = a + u(-.7, .7); k = u(.08, .15); L.append(cubo((x + cos(b) * k / 2, .001, z + sin(b) * k / 2), (k + .01, .006, .014), '#2c2150', 0, (0, -b, 0), var=0)); x += cos(b) * k; z += sin(b) * k
    return L
peca('piso.0.0', fundo(), laje(-.5, -.5, .5, .5)); peca('piso.0.1', fundo(), laje(-.5, -.5, .08, .5), laje(.08, -.5, .5, .05, -.012), laje(.08, .05, .5, .5, .004))
peca('piso.0.2', fundo(), laje(-.5, -.5, .5, -.05, .004), laje(-.5, -.05, -.1, .5, -.01), laje(-.1, -.05, .5, .5)); peca('piso.0.3', fundo(), laje(-.5, -.5, .5, .5, -.004), racha(-.35, -.3, .7, 5), tufo(.46, .2, '#4b9a78', 3, .08))
def tabuas(v):
    L = [fundo('#1f110d')]
    for i in range(4):
        z = -.375 + i * .25; j = [-.5, u(-.25, .3), .5] if (i + v) % 2 else [-.5, .5]
        for a, b in zip(j, j[1:]): L += [cubo(((a + b) / 2, -.05 + u(-.006, .004), z), (b - a - .012, .1, .228), '#9a6540', .016, (u(-.01, .01), 0, 0), var=.2, tira=dentro)] + [cubo((x, .002, z + s * .07), (.022, .012, .022), '#2b1a14', 0, var=0) for x in (a + .05, b - .05) for s in (1, -1)]
    return L
peca('piso.m.0', tabuas(0)); peca('piso.m.1', tabuas(1))
mole = lambda a, k=3.1: (lambda s: lambda x, z: noise.noise(V((x * k + s, 0, z * k))) * a + a * .3)(u(0, 90))
for i in range(3): peca(f'piso.g.{i}', chapa('#3f8a55', mole(.05)), [t for _ in range(3 + i) for t in tufo(u(-.38, .38), u(-.38, .38), R.choice(['#6cc06c', '#58ab62']), 3, .13)], [elip((u(-.3, .3), .075, u(-.3, .3)), .024, '#efd9ff', sub=1) for _ in range(2 if i == 2 else 0)])
for i in range(2): peca(f'piso.t.{i}', chapa('#87604a', mole(.055)), [pedra((u(-.4, .4), .015, u(-.4, .4)), u(.02, .05), R.choice(['#a98469', '#6b4a3a']), 9) for _ in range(5)])
for i in range(2): s = u(0, 9); peca(f'piso.s.{i}', chapa('#d8b885', lambda x, z: .022 * sin((z + .22 * sin(x * 4 + s)) * 21 + s) + .014, 14), [pedra((u(-.35, .35), .015, u(-.35, .35)), .03, '#a98a64', 9)] if i else [])
peca('piso.a.0', cubo((0, -.24, 0), (1, .06, 1), '#24507c', 0, var=0, tira=dentro), [pedra((u(-.38, .38), -.2, u(-.38, .38)), u(.05, .09), '#3d6f9d', 9, .5) for _ in range(4)])
for i in range(2): peca(f'piso.l.{i}', [pedra((x + u(-.05, .05), -.075, z + u(-.05, .05)), (u(.1, .19), .06, u(.1, .17)), '#3a1f2a', 11) for x, z in ([(-.28, -.26), (.24, -.3), (.05, .05), (-.33, .24), (.32, .3)] if i else [(-.1, -.3), (.32, .02), (-.3, .1), (.08, .34)])])
def entulho(): return [fundo('#2a2048', -.03)] + [pedra((x + u(-.06, .06), .0, z + u(-.06, .06)), (u(.09, .17), u(.06, .11), u(.09, .16)), R.choice([PD, PD2, PDT]), 11) for x in (-.33, 0, .33) for z in (-.33, 0, .33)] + [pedra((u(-.45, .45), .02, u(-.45, .45)), .04, PDT, 9) for _ in range(6)]
peca('piso.2.0', entulho()); peca('piso.2.1', entulho())

# ── Paredes e porta ───────────────────────────────────────
ALT = .94
def parede(v):
    L = []; ys = [0, .24, .47, .69, ALT - .1]; some = lambda c, n: n.y < -.5 or (max(abs(c.x), abs(c.z)) < .46 and c.y < ALT - .14)
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        xs = [-.5, u(-.12, .12), .5] if i % 2 else [-.5, u(-.27, -.2), u(.2, .27), .5]; zs = [-.5, u(-.12, .12), .5] if not i % 2 else [-.5, u(-.27, -.2), u(.2, .27), .5]
        L.append(cubo((0, (a + b) / 2, 0), (.94, b - a, .94), '#241a3e', 0, var=0, tira=lambda c, n: abs(n.y) > .5))
        for x0, x1 in zip(xs, xs[1:]):
            for s in (1, -1): L.append(cubo(((x0 + x1) / 2, (a + b) / 2, s * .42), (x1 - x0 - .02, b - a - .02, .16), PD2, .022, torce=.006, var=.2, tira=some))
        for z0, z1 in zip(zs, zs[1:]):
            for s in (1, -1): L.append(cubo((s * .42, (a + b) / 2, (z0 + z1) / 2), (.16, b - a - .02, z1 - z0 - .02), PD2, .022, torce=.006, var=.2, tira=some))
    for x0, x1, z0, z1 in ([(-.5, 0, -.5, .5), (0, .5, -.5, .5)], [(-.5, .5, -.5, 0), (-.5, .5, 0, .5)], [(-.5, .1, -.5, .5), (.1, .5, -.5, .02), (.1, .5, .02, .5)])[v]: L.append(cubo(((x0 + x1) / 2, ALT - .05, (z0 + z1) / 2), (x1 - x0 - .012, .12, z1 - z0 - .012), PDT, .026, torce=.004, var=.09, tira=dentro))
    if v == 2: L += [t for t in tufo(.3, .5, '#4b9a78', 5, .16)]
    return L
for i in range(3): peca(f'obj.1.{i}', parede(i))
def tapume(v):
    L = [cubo((0, .44, 0), (.9, .88, .9), '#2a150f', 0, var=0, tira=lambda c, n: abs(n.y) > .5)]
    for lado in range(4):
        m = Matrix.Rotation(lado * PI / 2, 4, 'Y')
        for i in range(4): h = .86 + u(-.02, .03); q = cubo((-.375 + i * .25, h / 2, .44), (.236, h, .1), '#85532f', .016, (0, 0, u(-.012, .012)), var=.24, tira=lambda c, n: n.y < -.5 or n.z < -.5); q['o'].data.transform(m); L.append(q)
        for y in (.2, .68): q = cubo((0, y, .485), (1, .1, .05), '#5b3620', .014, (0, 0, u(-.01, .01)), var=.1); q['o'].data.transform(m); L.append(q)
    return L + [cubo((0, ALT - .05, -.375 + i * .25), (1, .09, .24), '#b27a4b', .018, var=.14, tira=dentro) for i in range(4)]
peca('obj.W.0', tapume(0)); peca('obj.W.1', tapume(1))
FER = '#8d93ad'
peca('obj.D.0', [cubo((s * .435, .54, 0), (.13, 1.08, .3), '#6d5fa0', .025, var=.06, tira=dentro) for s in (1, -1)], cubo((0, 1.13, 0), (1.04, .15, .34), PDT, .03), cubo((0, .02, 0), (.76, .04, .26), PD2, .012), [cubo((0, 1.2, .0), (.2, .16, .36), '#9686cc', .03)])
peca('porta.folha', [cubo((.09 + i * .182, .52, 0), (.176, .98, .08), '#a5693c', .014, var=.17) for i in range(4)], [cubo((.365, y, 0), (.72, .085, .11), FER, .014) for y in (.24, .8)], [cubo((x, y, s * .062), (.03, .03, .02), '#d5d9e8', 0) for x in (.08, .28, .46, .65) for y in (.24, .8) for s in (1, -1)], [torno([(.05, -.012), (.05, .012)], '#f0c063', 8, (.6, .52, s * .068)) for s in (1, -1)], pino=(-.365, 0, 0))

# ── Árvores, pedras e móveis ──────────────────────────────
CAS, FOL = '#6b4330', ['#2f7a4c', '#3a8f56', '#4aa762']
def copa(c, r, cor):
    q = elip(c, r, cor, sub=3, torce=r * .3, k=5.5, var=.08); q['folha'] = True; bm = bmesh.new(); bm.from_mesh(q['o'].data); torto(bm, .035, 17); bm.to_mesh(q['o'].data); bm.free(); q = mods(q, ('DECIMATE', dict(ratio=.62))); L = [q]
    for i in range(11):   # tufos de folha quebram o contorno redondo
        y = 1 - 1.5 * (i + .5) / 11; a = i * 2.4 + u(-.3, .3); k = math.sqrt(max(0, 1 - y * y)); d = V((cos(a) * k, y, sin(a) * k)); p = V(c) + d * r * .93; w = tubo([p - d * .05, p + (d + V((u(-.5, .5), u(-.2, .4), u(-.5, .5)))) * .075], [.062, .004], cor, 5, var=.12); w['folha'] = True; L.append(w)
    return L
def arvore(v):
    t = u(-.05, .05); L = [tubo([(0, -.02, 0), (.03 + t, .3, .02), (-.02, .62, 0), (.03, .95, .01)], [.12, .085, .08, .06], CAS, 8, 8, torce=.012)] + [tubo([(0, .13, 0), (cos(a) * .13, .06, sin(a) * .13), (cos(a) * .27, -.015, sin(a) * .27)], [.06, .05, .015], CAS, 6, 4) for a in [u(0, .5) + k * 1.26 for k in range(5)]]
    L += [tubo([(0, .55, 0), (cos(a) * .15, .72, sin(a) * .15), (cos(a) * .26, .9, sin(a) * .26)], [.045, .035, .02], CAS, 6, 4) for a in (.6, 2.8, 4.9)]
    return L + [q for a, k, y, r, c in ([(.6, .23, .98, .25, 0), (2.7, .24, 1.0, .26, 0), (4.8, .23, .95, .24, 0), (0, .02, 1.22, .3, 1), (1.7, .13, 1.4, .2, 2)] if v == 0 else [(.2, .22, 1.02, .24, 0), (2.2, .24, .96, .25, 0), (4.1, .22, 1.06, .25, 1), (5.3, .2, 1.28, .2, 1), (1.2, .1, 1.36, .25, 2)]) for q in copa((cos(a) * k, y, sin(a) * k), r, FOL[c])]
def pinheiro():
    L = [tubo([(0, -.02, 0), (.01, .5, 0)], [.095, .07], CAS, 8)] + [tubo([(0, .08, 0), (cos(a) * .2, -.015, sin(a) * .2)], [.05, .012], CAS, 6) for a in (.4, 2, 3.7, 5.2)]
    for i, (y, r, h) in enumerate([(.3, .44, .5), (.62, .36, .46), (.92, .27, .42), (1.2, .17, .4)]):
        q = torno([(r * .5, y + .06), (r, y), (r * .62, y + h * .38), (.02, y + h)], FOL[min(2, i)], 18, dente=.13, dn=9, var=.05); q['folha'] = True; L.append(q)
    return L
peca('obj.A.0', arvore(0)); peca('obj.A.1', arvore(1)); peca('obj.A.2', pinheiro())
RO = ['#8b80b4', '#776ca1', '#9a90c2']
peca('obj.P.0', pedra((0, .22, 0), (.38, .34, .34), RO[0], 17), pedra((.28, .09, .24), .14, RO[1]), pedra((-.32, .06, .2), .1, RO[2])); peca('obj.P.1', pedra((-.09, .27, -.04), (.28, .42, .28), RO[1], 17), pedra((.2, .16, .1), (.22, .24, .24), RO[0], 15), pedra((-.18, .06, .32), .1, RO[2])); peca('obj.P.2', pedra((.03, .17, 0), (.42, .26, .36), RO[2], 19), pedra((-.12, .36, -.06), (.22, .16, .2), RO[0], 13), tufo(.36, .28, '#4b9a78', 4, .14))
def caixote(c, s, g):
    L = []; h = s / 2; b = s * .16
    def bt(p, d, cor): q = cubo(p, d, cor, .014, var=.12); L.append(q)
    bt((0, h, 0), (s * .92, s * .92, s * .92), '#a06a3e')
    for x in (1, -1):
        for z in (1, -1): bt((x * (h - b / 2), h, z * (h - b / 2)), (b, s, b), '#74452a')
        for y in (b / 2, s - b / 2): bt((0, y, x * (h - b * .35)), (s * .7, b, b * .7), '#8a5533'); bt((x * (h - b * .35), y, 0), (b * .7, b, s * .7), '#8a5533')
        q = cubo((0, h, x * (h - .02)), (s * .98, b * .8, .04), '#8a5533', .01, (0, 0, .78)); L.append(q); q = cubo((x * (h - .02), h, 0), (.04, b * .8, s * .98), '#8a5533', .01, (.78, 0, 0)); L.append(q)
    m = Matrix.Translation(V(c)) @ Matrix.Rotation(g, 4, 'Y'); [q['o'].data.transform(m) for q in L]; return L
peca('obj.C.0', caixote((0, 0, 0), .68, .08)); peca('obj.C.1', caixote((-.1, 0, -.06), .56, -.12), caixote((.24, 0, .27), .32, .5), caixote((-.06, .56, -.08), .34, .35))
aduela = lambda c=(0, 0, 0): [torno([(.235, .0), (.29, .16), (.315, .33), (.29, .5), (.24, .66)], '#9a6238', 14, c, dente=.022, dn=7), torno([(.2, .655), (.2, .675)], '#c08a57', 14, c)] + [torno([(r - .02, y - .032), (r, y - .028), (r, y + .028), (r - .02, y + .032)], FER, 14, c) for r, y in ((.292, .1), (.329, .33), (.296, .55))]
peca('obj.B.0', aduela()); peca('obj.B.1', aduela((.02, 0, 0)), [cubo((.02, .69, z), (.36, .03, .1), '#b27a4b', .01, (0, .4, 0)) for z in (-.06, .06)])
vela = lambda x, y, z, h=.12: [torno([(.034, y), (.034, y + h)], '#f3e6c8', 7, (x, 0, z)), torno([(.075, y - .001), (.08, y + .018)], '#d9a850', 9, (x, 0, z)), tubo([(x, y + h, z), (x, y + h + .035, z), (x, y + h + .085, z)], [.013, .025, .002], '#ffc65a', 6, 4, canal='brilho')]
peca('obj.M.0', [cubo((0, .47, -.255 + i * .17), (.92, .07, .162), '#b07545', .016, var=.16) for i in range(4)], [cubo((x * .37, .22, z * .24), (.09, .45, .09), '#74452a', .014) for x in (1, -1) for z in (1, -1)], [cubo((x * .37, .13, 0), (.06, .06, .46), '#5b3620', .01) for x in (1, -1)], vela(-.27, .505, -.1), torno([(.055, .505), (.062, .61), (.05, .612)], FER, 9, (.28, 0, .13)), [cubo((.03, .512, .03), (.3, .01, .22), '#efe0bf', 0, (0, .3, 0))], [cubo((-.14, .53, .19), (.17, .05, .12), '#8b3247', .01, (0, -.3, 0))])
peca('obj.T.0', torno([(.2, 0), (.17, .05), (.05, .085), (.042, .56), (.075, .6)], '#4a4468', 9), torno([(.06, .58), (.19, .7), (.205, .76), (.16, .755), (.13, .7)], '#6a6290', 10), [tubo([(cos(a) * .17, .7, sin(a) * .17), (cos(a) * .235, .84, sin(a) * .235)], [.024, .006], '#8d84b8', 5) for a in [k * PI / 2 + .4 for k in range(4)]], [pedra((cos(a) * .07, .75, sin(a) * .07), .06, '#ff8a3a', 8) | dict(m='brilho') for a in (0, 2.1, 4.2)])
peca('obj.F.0', [pedra((cos(a) * .34, .05, sin(a) * .34), (.095, .085, .095), R.choice(RO), 11) for a in [k * PI / 4.5 for k in range(9)]], [tubo([(cos(a) * .27, .035, sin(a) * .27), (-cos(a) * .05, .23, -sin(a) * .05)], [.052, .042], '#6b3f28', 7) for a in (.3, 1.6, 2.9, 4.2, 5.4)], [pedra((u(-.12, .12), .03, u(-.12, .12)), .06, '#ff7a30', 8) | dict(m='brilho') for _ in range(5)])

# ── Monstros: silhuetas lisas, uma cor só e olhos acesos ──
C_ = '#ffffff'; e = lambda c, r, rot=(0, 0, 0): elip(c, r, C_, rot); t = lambda p, r, n=8, passos=10, chato=1: tubo(p, r, C_, n, passos, chato); olho = lambda *L: [elip(c, r, C_, rot, 1, canal='olho') for c, r, rot in L]; esp = lambda f: f(1) + f(-1)
corpo = lambda *L, voxel=.02, sobra=.4, lisa=3: funde([q for i in L for q in (i if isinstance(i, list) else [i])], C_, voxel, sobra, lisa)
bico = lambda p, r, n=6: tubo(p, r, C_, n, 6, canal='corpo')
# Fera: cão grande, peito fundo, juba em pontas.
peca('fera.corpo', corpo(e((0, .48, .12), (.19, .21, .22)), e((0, .48, -.08), (.145, .15, .2)), e((0, .48, -.25), (.15, .16, .16)), e((0, .6, .25), (.14, .155, .16), (-.6, 0, 0))), [bico([(x, .56 + .045 * (z + .3), z), (x * 1.6, .69 + k, z - .09), (x * 1.9, .72 + k, z - .2)], [.05, .032, .001]) for x, z, k in [(0, .24, .07), (.07, .18, .02), (-.07, .18, .02), (0, .1, .03), (.06, .02, -.02), (-.06, .02, -.02), (0, -.06, -.02), (0, -.18, -.04)]], pino=(0, .47, 0))
peca('fera.cabeca', corpo(e((0, .7, .36), (.125, .11, .12)), e((0, .67, .49), (.068, .053, .105)), e((0, .65, .58), (.046, .035, .038)), esp(lambda s: [e((s * .06, .74, .43), (.038, .027, .045))]), voxel=.014), esp(lambda s: [bico([(s * .085, .77, .33), (s * .125, .89, .29), (s * .13, .97, .23)], [.052, .036, .001])] + olho(((s * .072, .712, .462), (.02, .016, .024), (0, 0, s * .5)))), [bico([(s * .03, .64, z), (s * .031, .595, z + .006)], [.011, .001], 5) for s in (1, -1) for z in (.52, .565)], pino=(0, .62, .29))
peca('fera.mandibula', corpo(e((0, .61, .4), (.075, .035, .07)), e((0, .604, .49), (.045, .024, .08)), voxel=.013), pino=(0, .625, .36))
def pata(tras): return lambda s: corpo(t([(s * .1, .46, z0 := (-.27 if tras else .16)), (s * .125, .3, z0 + (.08 if tras else -.03)), (s * .125, .16, z0 - (.06 if tras else -.01)), (s * .125, .035, z0 + .0)], [.1 if tras else .085, .066, .043, .043]), e((s * .125, .028, z0 + .035), (.055, .032, .075)), voxel=.016)
for n, tr, s in (('perna0', 0, 1), ('perna1', 0, -1), ('perna2', 1, 1), ('perna3', 1, -1)): z = -.27 if tr else .16; peca('fera.' + n, pata(tr)(s), [bico([(s * .125 + k * .022, .022, z + .08), (s * .125 + k * .026, .004, z + .125)], [.011, .001], 5) for k in (-1, 0, 1)], pino=(s * .1, .46, z))
peca('fera.cauda', corpo(t([(0, .52, -.36), (0, .5, -.5), (0, .38, -.6), (0, .33, -.7)], [.035, .055, .05, .006]), voxel=.015), pino=(0, .52, -.36))
# Aranha: abdome alto e oito pernas em arco.
peca('aranha.corpo', corpo(e((0, .43, -.26), (.215, .19, .26), (.3, 0, 0)), e((0, .33, .1), (.13, .1, .16)), e((0, .34, -.04), (.07, .06, .09)), voxel=.022), [bico([(x, .56, z), (x * 1.3, .7 - abs(x) * .4, z - .05)], [.032, .001]) for x, z in ((0, -.18), (.09, -.26), (-.09, -.26), (0, -.34), (.07, -.42), (-.07, -.42))], pino=(0, .35, 0))
peca('aranha.cabeca', corpo(e((0, .325, .25), (.09, .075, .09)), voxel=.016), esp(lambda s: [bico([(s * .04, .29, .31), (s * .055, .2, .36), (s * .022, .12, .345)], [.032, .024, .001])] + olho(((s * .03, .36, .322), (.017,) * 3, (0, 0, 0)), ((s * .07, .352, .298), (.012,) * 3, (0, 0, 0)), ((s * .028, .395, .292), (.01,) * 3, (0, 0, 0)))), pino=(0, .325, .17))
for i in range(4):
    for j, s in enumerate((1, -1)): a = [.75, .22, -.3, -.85][i]; k = [.5, .47, .47, .5][i]; d = lambda r, y: (s * cos(a) * r, y, .08 - i * .045 + sin(a) * r); peca(f'aranha.perna{i * 2 + j}', corpo(t([d(.08, .32), d(.2, .54), d(.3, .6), d(k * .82, .27), d(k, .0)], [.034, .032, .04, .024, .006], 7, 14), voxel=.014, sobra=.5, lisa=1), pino=d(.08, .32))
# Espectro: capuz vazio, manto em farrapos, garras longas.
def manto():
    q = torno([(.03, 1.0), (.13, .97), (.19, .86), (.17, .68), (.19, .46), (.235, .24), (.27, .1), (.24, .1), (.15, .3), (.1, .6)], C_, 26, dente=.06, dn=6, canal='corpo')
    for v in q['o'].data.vertices:
        a = math.atan2(v.co.x, v.co.z)
        if v.co.y < .3: v.co.y += .13 * abs(sin(a * 3.5)) - .07; v.co.z -= .05
        v.co.z *= .82
    return q
peca('espectro.corpo', manto(), [bico([(s * .12, .9, -.02), (s * .22, .87, -.05), (s * .3, .93, -.12)], [.08, .06, .001]) for s in (1, -1)], [bico([(x, .3, -.12), (x * 1.5, .16, -.24), (x * 1.3, .1, -.4)], [.06, .04, .001]) for x in (-.13, 0, .13)], pino=(0, .6, 0))
def capuz():
    q = elip((0, 1.1, 0), (.135, .155, .145), C_, sub=3, canal='corpo')
    for v in q['o'].data.vertices:
        c = v.co; k = (c.x / .095) ** 2 + ((c.y - 1.075) / .105) ** 2
        if c.z > .03 and k < 1: c.z = .03 - .05 * (1 - k)
        if c.z < -.04: c.y += (-.04 - c.z) * .35; c.z *= 1.35
    return q
peca('espectro.cabeca', capuz(), [bico([(0, 1.22, .06), (0, 1.25, .13), (0, 1.2, .18)], [.05, .035, .001])], olho(*[((s * .04, 1.085, .022), (.02, .011, .012), (0, 0, s * .4)) for s in (1, -1)]), pino=(0, .98, 0))
for n, s in (('bracoE', 1), ('bracoD', -1)): peca('espectro.' + n, corpo(t([(s * .15, .9, 0), (s * .25, .72, .03), (s * .25, .56, .16)], [.05, .042, .055]), t([(s * .25, .6, .12), (s * .255, .5, .2)], [.075, .02]), voxel=.016), [bico([(s * .25 + k * .03, .54, .19), (s * .25 + k * .05, .46, .27), (s * .245 + k * .045, .36, .3)], [.018, .014, .001], 5) for k in (-1, -.3, .4, 1.1)], pino=(s * .15, .9, 0))
# Colosso: costas enormes, cabeça afundada, braços até o chão.
peca('colosso.corpo', corpo(e((0, .82, .0), (.3, .24, .22), (.25, 0, 0)), e((0, .57, .02), (.2, .2, .17)), e((0, .42, 0), (.18, .11, .15)), esp(lambda s: [e((s * .25, .92, .01), (.13, .12, .14))])), [bico([(x, .95 - abs(x) * .2, -.12), (x * 1.25, 1.17 - abs(x) * .5, -.24)], [.075, .001], 5) for x in (0, .14, -.14)] + [bico([(x, .8, -.18), (x * 1.2, .9, -.34)], [.065, .001], 5) for x in (.08, -.08)] + [bico([(s * .3, .98, -.02), (s * .4, 1.12, -.05)], [.06, .001], 5) for s in (1, -1)], pino=(0, .45, 0))
peca('colosso.cabeca', corpo(e((0, .97, .22), (.1, .105, .105)), e((0, .915, .28), (.085, .055, .07)), voxel=.017), esp(lambda s: [bico([(s * .07, 1.03, .22), (s * .17, 1.09, .24), (s * .19, 1.2, .29)], [.04, .032, .001]), bico([(s * .045, .9, .335), (s * .052, .965, .355)], [.018, .001], 5)] + olho(((s * .04, .985, .31), (.019, .012, .014), (0, 0, s * .4)))), pino=(0, .93, .12))
for n, s in (('bracoE', 1), ('bracoD', -1)): peca('colosso.' + n, corpo(t([(s * .3, .9, .02), (s * .43, .66, .02), (s * .42, .42, .1), (s * .4, .2, .13)], [.1, .095, .105, .085]), e((s * .4, .14, .14), (.105, .1, .11)), voxel=.021), [bico([(s * .4 + k * .055, .1, .22), (s * .4 + k * .06, .03, .27)], [.03, .008], 5) for k in (-1, 0, 1)], pino=(s * .3, .9, .02))
for n, s in (('pernaE', 1), ('pernaD', -1)): peca('colosso.' + n, corpo(t([(s * .12, .42, 0), (s * .16, .24, .04), (s * .16, .07, 0)], [.115, .09, .085]), e((s * .16, .045, .05), (.09, .048, .13)), voxel=.02), pino=(s * .12, .42, 0))
# Serpente: enrolada na base, pescoço erguido com capelo.
volta_ = lambda k: (k * .5 + 1.9, max(.13, .345 - k * .0075), .085 + max(0, k - 11) * .008)
peca('serpente.corpo', corpo(t([(cos(a) * r, y, sin(a) * r - .03) for a, r, y in map(volta_, range(28))], [.012, .035, .06, .08] + [.098] * 24, 9, 84), voxel=.024, sobra=.32), [bico([(cos(a) * .33, .16, sin(a) * .33 - .03), (cos(a) * .4, .26, sin(a) * .4 - .03)], [.036, .001], 5) for a in [k * .7 for k in range(9)]], pino=(0, .1, -.03))
peca('serpente.tronco', corpo(t([(.06, .2, -.12), (0, .34, -.15), (0, .5, -.1), (0, .62, -.01)], [.1, .105, .1, .094], 10), voxel=.02), pino=(0, .22, -.12))
peca('serpente.pescoco', corpo(t([(0, .6, -.03), (0, .76, .03), (0, .92, .045), (0, 1.0, .07)], [.093, .088, .076, .066], 10), e((0, .87, -.01), (.27, .21, .052), (.12, 0, 0)), esp(lambda s: [e((s * .14, .78, .0), (.11, .16, .045))]), voxel=.02), pino=(0, .6, -.03))
peca('serpente.cabeca', corpo(e((0, 1.03, .12), (.108, .076, .125)), e((0, 1.02, .24), (.08, .05, .11)), esp(lambda s: [e((s * .07, 1.055, .155), (.044, .038, .06))]), voxel=.018), esp(lambda s: [bico([(s * .07, 1.09, .09), (s * .115, 1.19, 0), (s * .11, 1.24, -.09)], [.034, .026, .001]), bico([(s * .042, .995, .31), (s * .04, .895, .305)], [.017, .001], 5)] + olho(((s * .088, 1.06, .205), (.016, .017, .026), (0, 0, 0)))), pino=(0, 1.0, .05))
peca('serpente.mandibula', corpo(e((0, .965, .16), (.076, .028, .1)), e((0, .96, .25), (.058, .023, .085)), voxel=.016), pino=(0, .98, .1))

# ── Pintura: sombra de encosto, luz de cima e manchas ─────
def pinta(chave, q, bvh, chao):
    me = q['o'].data; a = me.color_attributes.new('pintura', 'FLOAT_COLOR', 'POINT').data; mons = q['m'] in ('corpo', 'olho'); dirs = [V((sin(p) * sin(w), cos(p), sin(p) * cos(w))) for p, n in ((.35, 4), (.85, 7), (1.3, 9)) for w in [2 * PI * k / n for k in range(n)]]; s = u(0, 50)
    for i, v in enumerate(me.vertices):
        n = v.normal; f = 1
        if q['m'] in ('solido', 'corpo'):
            m = n.to_track_quat('Y', 'X').to_matrix(); p = v.co + n * .006; b = 0
            for d in dirs:
                w = m @ d; h = bvh.ray_cast(p, w, .3)[3]; g = -p.y / w.y if chao and w.y < -.05 else 9; h = min(h if h is not None else 9, g if g > 0 else 9); b += max(0, 1 - h / .3) if h < .3 else 0
            f = (1 - .72 * min(1, b / len(dirs) * 1.5)) * (.86 + .14 * n.y) * (1 + .1 * noise.noise(v.co * 7 + V((s, s, s))))
            if q.get('folha'): f *= .78 + .42 * max(0, n.y) + .25 * noise.noise(v.co * 11)
            if mons: f *= .34 + .72 * min(1, max(0, v.co.y / (.75 if chave[0] in 'fa' else 1.05)))
        c = q['cor'] * f; a[i].color = (c.x, c.y, c.z, 1)
b = bytearray(); idx = {}; tot = 0
for chave, pc in PECAS.items():
    for q in pc['L']:
        q['o'].data.update(); mons = q['m'] in ('corpo', 'olho'); mods(q, ('EDGE_SPLIT', dict(split_angle=math.radians(62 if mons else 50 if q.get('folha') else 28)))); q['o'].data.shade_smooth() if hasattr(q['o'].data, 'shade_smooth') else None
    bm = bmesh.new(); [bm.from_mesh(q['o'].data) for q in pc['L']]; bvh = BVHTree.FromBMesh(bm); bm.free(); canais = {}
    for q in pc['L']: pinta(chave, q, bvh, pc['chao'] and not chave.startswith('piso')); canais.setdefault(q['m'], []).append(q)
    for m, L in canais.items():
        P, N, C, I = [], [], [], []; z = V(pc['pino'])
        for q in L:
            me = q['o'].data; me.calc_loop_triangles(); k = len(P); t_ = me.color_attributes['pintura'].data; P += [v.co - z for v in me.vertices]; N += [v.normal.copy() for v in me.vertices]; C += [t_[i].color[:3] for i in range(len(me.vertices))]; I += [i + k for f in me.loop_triangles for i in f.vertices]
        n = len(P); esc = max(max(map(abs, p)) for p in P); ini = len(b); tot += n
        for p, w, c in zip(P, N, C): b += struct.pack('<4h4b4B', *[int(x / esc * 32766) for x in p], 0, *[int(x * 126) for x in w], 0, *[srgb(x) for x in c], 0)
        ii = len(b); b += struct.pack(f'<{len(I)}H', *I); b += b'\0' * (-len(b) % 4); idx.setdefault(chave, []).append(dict(m=m, v=n, i=len(I), e=round(esc, 6), o=ini, oi=ii, p=[round(x, 5) for x in pc['pino']]))
        assert n < 65536, chave
open(BIN, 'wb').write(b); json.dump(idx, open(IDX, 'w'), separators=(',', ':')); print('PACOTE', len(PECAS), 'peças', tot, 'vértices', round(len(b) / 1e6, 2), 'MB', round(time.time() - T0), 's'); print(' '.join(f"{k}:{sum(x['v'] for x in v)}" for k, v in idx.items()))

# ── Arquivo .blend, organizado para abrir e mexer ─────────
def material(nome, cor, luz=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree; p = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'); a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'pintura'; x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; k = [i for i in x.inputs if i.type == 'RGBA']; k[0].default_value = (*lin(cor), 1); n.links.new(a.outputs[0], k[1]); s = [o for o in x.outputs if o.type == 'RGBA'][0]; n.links.new(s, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .8
    if luz: n.links.new(s, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = luz
    return m
M = dict(solido=material('solido', '#ffffff'), brilho=material('brilho', '#ffffff', 3), olho=material('olho', '#ffd257', 5)); COR = dict(fera='#7f8fd0', aranha='#9a5bd0', espectro='#4fc7b8', colosso='#d0705a', serpente='#7dbb52'); G = Matrix.Rotation(PI / 2, 4, 'X'); grupos = {}
for chave in PECAS: grupos.setdefault('.'.join(chave.split('.')[:3]) if chave.startswith(('piso', 'obj')) else chave.split('.')[0], []).append(chave)
nomes = list(grupos); mons = [n for n in nomes if n in COR]; resto = [n for n in nomes if n not in COR]
for i, n in enumerate(resto + mons):
    c = bpy.data.collections.new(n); cena.collection.children.link(c); x, y = ((i % 9 - 4) * 1.35, (i // 9) * 1.7) if n in resto else ((mons.index(n) - 2) * 1.6, -2.2)
    for ch in grupos[n]:
        for q in PECAS[ch]['L']:
            o = q['o']; cena.collection.objects.unlink(o); c.objects.link(o); o.name = ch; o.matrix_world = Matrix.Translation((x, y, 0)) @ G; o.data.materials.clear(); o.data.materials.append(M.setdefault(n, material(n, COR[n])) if q['m'] == 'corpo' else M[q['m']])
w = bpy.data.worlds.new('m'); cena.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .13, .26, 1)
l = bpy.data.lights.new('Sol', 'SUN'); l.energy = 3.4; l.color = (1, .9, .78); o = bpy.data.objects.new('Sol', l); cena.collection.objects.link(o); o.rotation_euler = (.75, -.35, -.3)
k = bpy.data.cameras.new('Câmera'); k.type = 'ORTHO'; k.ortho_scale = 13.5; o = bpy.data.objects.new('Câmera', k); cena.collection.objects.link(o); o.location = (0, -10, 11); o.rotation_euler = (V((0, 2.1, .3)) - o.location).to_track_quat('-Z', 'Y').to_euler(); cena.camera = o
cena.render.resolution_x, cena.render.resolution_y = 1600, 1150; cena.view_settings.view_transform = 'Standard'
bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
if '--foto' in sys.argv: cena.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in cena.render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'; cena.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)
print('PRONTO', round(time.time() - T0), 's')

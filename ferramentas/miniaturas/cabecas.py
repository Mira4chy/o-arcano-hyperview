"""Elmos e capuzes modelados direto no Blender (o site só guarda o lugar e o material de cada parte).
Tudo é desenhado sobre um casco: a = volta da cabeça (0 é a frente, + é a esquerda dela), v = altura (0 na testa, 1.57 no topo, negativo desce).
Espaço do site: Y para cima, Z para a frente."""
import math, random
from mathutils import Vector as V, noise
from mathutils.geometry import delaunay_2d_cdt
PI = math.pi
def usa(g):
    globals()['_g'] = g
    for k in ('bpy', 'bmesh', 'P', 'objeto', 'modifica', 'junta', 'esculpe', 'mecha', 'elipsoide', 'funde'): globals()[k] = g[k]
G = lambda d, s: math.exp(-(d / s) ** 2)
sobe = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
nz = lambda x, y, z=0: noise.noise(V((x, y, z)))

# ── Casco: a forma de base ────────────────────────────────
class Casco:
    def __init__(s, rx=.166, zf=.176, zb=.182, H=.198, yc=.145, baixo=((0, 1, 1, 1), (-.5, .98, 1, .95), (-1, .88, .95, .9), (-1.5, .82, .9, .98)), quilha=0, crista=0, extra=None):
        s.__dict__.update(rx=rx, zf=zf, zb=zb, H=H, yc=yc, baixo=baixo, quilha=quilha, crista=crista, extra=extra)
    def escala(s, v):
        if v >= 0: return (1, 1, 1)
        L = s.baixo
        for p, q in zip(L, L[1:]):
            if v >= q[0]: t = sobe(v, p[0], q[0]) if p[0] < q[0] else (p[0] - v) / (p[0] - q[0]); return tuple(p[i] + (q[i] - p[i]) * t for i in (1, 2, 3))
        return L[-1][1:]
    def base(s, a, v):
        sx, sf, sb = s.escala(v); S, C = math.sin(a), math.cos(a); k = math.cos(v) if v > 0 else 1; f = sobe(C, -.35, .35); rz = s.zb * sb * (1 - f) + s.zf * sf * f
        p = V((s.rx * sx * S * k, s.yc + (s.H * math.sin(v) if v > 0 else .17 * v), rz * C * k))
        p.z += s.quilha * G(a, .3) * k
        if v > 0 and s.crista: p += V((0, math.sin(v), C * k)) * s.crista * G(p.x, .026) * sobe(v, 0, .5)
        return p
    def cru(s, a, v): p = s.base(a, v); return s.extra(p, a, v) if s.extra else p
    def normal(s, a, v):
        if v > 1.5: return V((0, 1, 0))
        e = .012; n = (s.cru(a + e, v) - s.cru(a - e, v)).cross(s.cru(a, v + e) - s.cru(a, v - e))
        if n.length < 1e-9: return V((0, 1, 0))
        n.normalize(); return n
    def __call__(s, a, v, d=0): return s.cru(a, v) + (s.normal(a, v) * d if d else V((0, 0, 0)))

# ── Ferramentas ───────────────────────────────────────────
def suave(pts, n=6, fecha=False):
    """Passa uma curva macia pelos pontos."""
    pts = [V(p) for p in pts]; L = len(pts); o = []; g = (lambda i: pts[i % L]) if fecha else (lambda i: pts[max(0, min(L - 1, i))])
    for i in range(L if fecha else L - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for k in range(n): f = k / n; o.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    if not fecha: o.append(pts[-1])
    return o
def dentro(p, poli):
    x, y = p; r = False
    for (x1, y1), (x2, y2) in zip(poli, poli[1:] + poli[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: r = not r
    return r
def dist(p, linha):
    x, y = p; m = 9
    for (x1, y1), (x2, y2) in zip(linha, linha[1:]):
        dx, dy = x2 - x1, y2 - y1; q = dx * dx + dy * dy; t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / q)) if q else 0; m = min(m, math.hypot(x - x1 - dx * t, y - y1 - dy * t))
    return m
def adensa(poli, passo):
    o = []
    for a, b in zip(poli, poli[1:] + poli[:1]):
        k = max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); o += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]
    return o
def recorte(poli, furos=(), passo=.09):
    """Malha plana (a, v) de um contorno com furos."""
    poli = adensa([tuple(p[:2]) for p in poli], passo); furos = [adensa([tuple(p[:2]) for p in f], passo * .8) for f in furos]; vs, es = [], []
    for q in [poli] + furos: b = len(vs); vs += q; es += [(b + i, b + (i + 1) % len(q)) for i in range(len(q))]
    x0, x1, y0, y1 = min(p[0] for p in poli), max(p[0] for p in poli), min(p[1] for p in poli), max(p[1] for p in poli); linhas = [q + q[:1] for q in [poli] + furos]; j = 0; y = y0 + passo / 2
    while y < y1:
        x = x0 + (passo / 2 if j % 2 else 0)
        while x < x1:
            if dentro((x, y), poli) and not any(dentro((x, y), f) for f in furos) and min(dist((x, y), l) for l in linhas) > passo * .5: vs.append((x, y))
            x += passo
        y += passo * .87; j += 1
    pv, _, fs, *_ = delaunay_2d_cdt([V(p) for p in vs], es, [], 0, 1e-6); fs2 = []
    for f in fs:
        c = sum((pv[i] for i in f), V((0, 0))) / len(f)
        if dentro(c, poli) and not any(dentro(c, q) for q in furos): fs2.append(f)
    return pv, fs2
def malha(pts, faces, lado=None):
    bm = bmesh.new(); vs = [bm.verts.new(P(*p)) for p in pts]
    for f in faces:
        if len(set(f)) > 2:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=4e-4); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.normal_update()
    if lado is None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    elif sum(f.normal.dot(f.calc_center_median() - P(*lado)) * f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return objeto(bm)
def chapa(c, poli, furos=(), d=0, esp=.011, passo=.09, quina=.0032, marca=None):
    """Placa de metal ou osso com espessura e quina quebrada, colada no casco. marca(a, v) = relevo."""
    pv, fs = recorte(poli, furos, passo); o = malha([c(p.x, p.y, d + (marca(p.x, p.y) if marca else 0)) for p in pv], fs, (0, .12, 0))
    return modifica(o, ('SOLIDIFY', dict(thickness=esp, offset=-1, use_rim=True, use_rim_only=True)), ('BEVEL', dict(width=quina, segments=2, limit_method='ANGLE', angle_limit=math.radians(48))))
def friso(c, linha, larg=.009, alt=.007, d=0, fecha=False, n=5, lados=7):
    """Moldura meia-cana acompanhando uma linha (a, v) do casco."""
    q = suave([(x, y, 0) for x, y in linha], n, fecha); return fita([c(p.x, p.y, d) for p in q], [c.normal(p.x, p.y) for p in q], larg, alt, fecha, lados)
def fita(pts, ns, larg, alt, fecha=False, lados=7, vinco=0):
    L = len(pts); vs, fs = [], []
    for i, (p, n) in enumerate(zip(pts, ns)):
        a, b = (pts[(i - 1) % L], pts[(i + 1) % L]) if fecha else (pts[max(0, i - 1)], pts[min(L - 1, i + 1)]); t = (b - a).normalized(); l = t.cross(n).normalized(); n = l.cross(t); w = larg(i / max(1, L - 1)) if callable(larg) else larg; h = alt * (w / larg(.5) if callable(larg) else 1)
        for k in range(lados): x = PI * k / (lados - 1); vs.append(p + l * math.cos(x) * w + n * (math.sin(x) ** .7 * h * (1 - vinco * abs(math.cos(3 * x + .5 * math.sin(i * .35))) ** 3) - .002))
    for i in range(L if fecha else L - 1):
        for k in range(lados - 1): a, b = i * lados + k, (i + 1) % L * lados + k; fs.append((a, b, b + 1, a + 1))
    if not fecha: fs += [tuple(range(lados)), tuple(range((L - 1) * lados, L * lados))]
    return malha(vs, fs)
def rebites(c, ps, r=.0075, d=0):
    L = []
    for a, v in ps: p = c(a, v, d); L.append(elipsoide(tuple(p), (r, r, r), n=1))
    return junta(L)
def gema(p, r, alto=1.35, prof=.7):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts: v.co = V((v.co.x, v.co.y * prof, v.co.z * alto)) + P(*p)
    return objeto(bm)
def fresta(c, s, a0, a1, v, alto, d=-.012, sobra=.25):
    """Olho aceso: amêndoa inclinada, sem rosto nenhum."""
    n = 9; vs = []; fs = []
    for i in range(n):
        t = i / (n - 1); a = a0 + (a1 - a0) * t; m = v + sobra * alto * (t - .35) * 2; h = alto * math.sin(PI * (.08 + .84 * t)) ** .6 * .5; vs += [c(s * a, m + h * .7, d), c(s * a, m - h, d)]
    for i in range(n - 1): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    return modifica(malha(vs, fs, (0, .13, 0)), ('SOLIDIFY', dict(thickness=.008, offset=-1)))
def pano(o, esp=.012): return modifica(o, ('SOLIDIFY', dict(thickness=esp, offset=-1)), ('SUBSURF', dict(levels=1, render_levels=1)))

# ── Capuz ─────────────────────────────────────────────────
def boca(larg=.8, alto=.62, fundo=-1.25): return [(-larg * .62, fundo), (-larg * .92, -.75), (-larg, -.25), (-larg * .93, .2), (-larg * .6, alto * .8), (0, alto), (larg * .6, alto * .8), (larg * .93, .2), (larg, -.25), (larg * .92, -.75), (larg * .62, fundo)]
def capuz(ponta=(0, .2, -.36), larg=.8, alto=.62, semente=0, folga=1, aba=.034, fundo=.021, barra=True):
    """Pano caído sobre a cabeça: aba que faz sombra, pregas que correm da testa à nuca e ponta que pende atrás."""
    b = [(p.x, p.y) for p in suave([(x, y, 0) for x, y in boca(larg, alto)], 6)]; T = V(ponta)
    prega = lambda x: abs(math.sin(x)) ** .8 - .6                                                                                # rolo redondo, vinco fundo
    def cai(p, a, v):
        d = dist((a, v), b); q = V(p); f = p - V((0, .12, 0)); f.normalize(); l = abs(a)
        q += V((0, .3, 1)).normalized() * aba * math.exp(-d * 3.2) * sobe(v, -1.1, .3)                                       # aba para a frente
        q += f * fundo * prega(d * 5.2 + .9 + .9 * nz(a * 1.4, v * 1.4, semente)) * sobe(d, .03, .25) * (.45 + .55 * sobe(l, .1, .7)) * (1 - .5 * sobe(v, .9, 1.4)) * sobe(2.9 - l, 0, .5)
        q += f * .015 * prega(a * 4.5 + 1.3 * nz(a * 1.1, v, semente + 5)) * sobe(-v, .35, 1.2) * sobe(l, 1, 1.6)               # franzido na nuca
        w = G((V((0, .285, -.12)) - p).length, .125); q = q.lerp(T, w * .78); return q + f * .005 * nz(a * 2.2, v * 2.6, semente + 9)
    c = Casco(rx=.17 * folga, zf=.166 * folga, zb=.184 * folga, H=.198 * folga + (folga - 1) * .4, yc=.14, baixo=((0, 1, 1, 1), (-.5, 1.03, .98, .98), (-.95, 1.02, .94, .98), (-1.4, 1.12, .98, 1.08)), extra=cai)
    fora = [(-PI, -1.4), (-larg * .62, -1.4)] + b + [(larg * .62, -1.4), (PI, -1.4), (PI, PI / 2), (-PI, PI / 2)]; pv, fs = recorte(fora, passo=.115)
    o = pano(malha([c(p.x, p.y) for p in pv], fs, (0, .12, 0))); d = [friso(c, b, .0115, .009, .002, n=1)] if barra else []
    return c, o, d
def veu(aperto=1, semente=3):
    """Pano justo no rosto: só a quina do nariz e as pregas esticadas para as orelhas."""
    def ex(p, a, v):
        l = abs(a); k = G(a, .15); p.z += .03 * k * sobe(v, -.55, -.06) + .008 * G(a, .5) * G(v + .75, .3); f = V((math.sin(a), 0, math.cos(a)))
        return p + f * (.0085 * math.sin((v + .3 * l * l) * 17 + l * 2 + 1.4 * nz(a * 2, v * 2, semente)) * sobe(l, .12, .6) * sobe(-v, .1, .35) + .004 * math.sin(a * 9 + 2 * nz(a, v, 4)) * sobe(-v, .9, 1.3))
    c = Casco(rx=.138, zf=.14 * aperto, zb=.14, H=.17, yc=.14, baixo=((0, 1, 1, 1), (-.5, .98, 1, 1), (-1, .84, .86, 1), (-1.5, .72, .76, 1)), extra=ex)
    topo = [(-1.35, -.02), (-.7, -.17), (-.3, -.17), (0, 0), (.3, -.17), (.7, -.17), (1.35, -.02)]; poli = [(p.x, p.y) for p in suave([(x, y, 0) for x, y in topo], 5)]
    pv, fs = recorte([(-1.35, -1.5)] + poli + [(1.35, -1.5)], passo=.1); return junta([pano(malha([c(p.x, p.y) for p in pv], fs, (0, .1, 0)), .008), friso(c, topo, .0065, .005, .001)])
def gola(larg=1, semente=1, comp=1):
    """Sobra de pano em rolos sobre os ombros (espaço do peito)."""
    perfil = suave([(.088, .315, 0), (.118, .322, 0), (.14, .3, 0), (.128, .275, 0), (.158, .272, 0), (.182, .245, 0), (.168, .218, 0), (.195, .205, 0), (.205 + .03 * larg, .165 - .02 * comp, 0), (.212 + .036 * larg, .128 - .05 * comp, 0)], 4); n = 60; vs, fs = [], []
    for i, p in enumerate(perfil):
        t = i / (len(perfil) - 1)
        for k in range(n):
            a = 2 * PI * k / n; s, c = math.sin(a), math.cos(a); o = .5 + .5 * math.sin(a * 7 + 2.2 * nz(s * 1.5, c * 1.5, semente)); r = p.x + .02 * t * t * (o - .5) * 2 + .006 * nz(s * 3, c * 3, t * 4 + semente)
            y = p.y - .02 * G(a if a < PI else a - 2 * PI, .7) * (1 - t * .3) + .011 * nz(s * 1.6, c * 1.6, t * 2.5 + semente) - .012 * t * t * o; vs.append(V((s * r, y, c * r * (.86 if c > 0 else .84))))
    for i in range(len(perfil) - 1):
        for k in range(n): fs.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    return pano(malha(vs, fs, (0, .2, 0)), .011)
def mechas(comp=.2, cheio=1):
    """Cabelo que escapa pela frente, dos dois lados."""
    L = []; R = random.Random(4)
    for s in (1, -1):
        for i in range(5): x = .082 + i * .0125; f = -.05 - comp * (1 - .16 * abs(i - 1.5)) + R.uniform(-.02, .02); L.append(mecha([(s * x, .2, .098), (s * (x + .018), .1, .148 - i * .006), (s * (x + .02 + R.uniform(-.008, .008)), -.02, .16 - i * .008), (s * (x + .012), f * .6, .165 - i * .006), (s * (x - .012 + R.uniform(-.015, .015)), f, .15 - i * .004)], .0185 * cheio, .6, 13))
    return junta(L)
def tiara(c, v=.5):
    L = [friso(c, [(-.62, v - .1), (-.3, v + .01), (0, v - .07), (.3, v + .01), (.62, v - .1)], .0065, .007, .012)]
    for a, h in ((-.22, .1), (.22, .1), (0, .2)): L.append(friso(c, [(a, v - .02), (a * .92, v + h * .6), (a * .8, v + h * 1.2)], lambda t: .008 * (1 - t) + .0015, .007, .012, n=4))
    p = c(0, v - .02, .02); return junta(L + [gema(tuple(p), .021)]), gema(tuple(p + V((0, 0, .012))), .0145)

# ── As cabeças ────────────────────────────────────────────
def barbuta():
    """Barbuta de aço: corpo inteiriço com fresta em T, crista, sobrancelha de ouro e guarda-nuca."""
    c = Casco(rx=.163, zf=.172, zb=.18, H=.205, yc=.15, quilha=.016, crista=.012, baixo=((0, 1, 1, 1), (-.45, .97, 1.02, .93), (-.95, .86, 1.04, .84), (-1.25, .86, 1.05, .92), (-1.6, .98, 1.02, 1.16)))
    olho = [(.12, .02), (.3, .09), (.64, .12), (.86, .04), (.84, -.16), (.6, -.3), (.36, -.36), (.17, -.44)]; nariz = [(.15, -.8), (.14, -1.1), (.17, -1.55)]; meia = olho + nariz
    T = meia + [(-x, y) for x, y in meia[::-1]]; T = [(x, y) for x, y in T]; ponta = [(.17, -1.55), (.42, -1.42), (.8, -1.12), (1.15, -.98), (1.5, -1.1), (1.9, -1.42), (2.5, -1.56), (PI, -1.6)]
    corpo = [(PI, PI / 2), (-PI, PI / 2)] + [(-x, y) for x, y in ponta[::-1]] + [(-x, y) for x, y in reversed(meia[:-1])][0:0]
    corpo += [(-x, y) for x, y in nariz[::-1][1:]] + [(-x, y) for x, y in olho[::-1]] + [(-.05, -.02), (-.045, -.42), (0, -.5), (.045, -.42), (.05, -.02)] + olho + nariz[:-1] + ponta
    m = lambda a, v: .005 * G(v - .16, .1) * sobe(1.5 - abs(a), 0, .5) - .0035 * G(abs(a) - 1.2 - .25 * v, .035) * sobe(v, -.9, -.2) * sobe(1.3 - v, 0, .3) + .0012 * nz(a * 5, v * 6)
    aco = chapa(c, corpo, d=0, esp=.014, passo=.085, marca=m); L = []
    for s in (1, -1):
        L += [friso(c, [(s * x, y) for x, y in [(.03, .13), (.3, .2), (.64, .235), (.96, .12), (1.06, -.08)]], lambda t: .0135 - .005 * t, .012, .002, n=5), friso(c, [(s * x, y) for x, y in [(.23, -.5), (.215, -.8), (.21, -1.1), (.24, -1.5)]], .0085, .008, .001, n=5), friso(c, [(s * x, y + .05) for x, y in ponta[1:]], .0075, .0075, .001, n=5)]
        L.append(rebites(c, [(s * a, v) for a, v in [(.45, -.6), (.55, -.95), (.85, -.55), (1.62, -.8), (1.62, -.35), (1.62, .1), (2.3, -1.2)]]))
    L.append(friso(c, [(0, .12), (0, .5), (0, .95), (0, 1.35)], lambda t: .013 - .003 * t, .013, .0, n=6)); L.append(friso(c, [(PI, 1.45), (PI, 1), (PI, .5), (PI, 0), (PI, -.6), (PI, -1.3)], lambda t: .01 + .001 * t, .012, 0, n=5))
    cr = []; R = random.Random(2)
    for i in range(14):
        g = 1.12 + i * .1; o = V((0, .15 + math.sin(g) * .212, math.cos(g) * .185)); f = V((0, math.sin(g), math.cos(g))); t = V((0, math.cos(g), -math.sin(g))); h = .085 + .055 * math.sin(min(1, i / 8) * PI * .7)
        for x in (-.013, 0, .013): cr.append(mecha([o + V((x, 0, 0)), o + f * h * .6 + V((x * 1.1, 0, 0)), o + f * h * (1 + .12 * (x == 0)) + t * .04 + V((x, 0, 0)), o + f * h * (.9 + R.uniform(-.08, .08)) + t * .115 + V((x, 0, 0))], .0235, .7, 8))
    for i in range(7): x = (i - 3) * .011; cr.append(mecha([(x * .5, .27, -.165), (x, .24, -.25), (x * 2, .1, -.285), (x * 2.6 + .01, -.04 - .03 * abs(i - 3) ** .5, -.27), (x * 3 + .02, -.17 - R.uniform(0, .05), -.25)], .025, .75, 12))
    return {('cabeca', 'metal'): aco, ('cabeca', 'detalhe'): junta(L), ('cabeca', 'pano'): junta(cr), ('cabeca', 'vista'): junta([fresta(c, s, .24, .62, -.09, .1, -.02) for s in (1, -1)]), ('cabeca', 'escuro'): breu()}

def lamina(pts, lado, larg, alt=.35, n=6, cresce=.3, fino=1.8):
    """Folha, pena, espinho ou barbatana solta: losango que abre e afina até a ponta. lado = direção da largura."""
    q = suave(pts, n); L = len(q) - 1; vs, fs = [], []; W = V(lado)
    for i, p in enumerate(q):
        t = i / L; d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); w = (W - d * W.dot(d)).normalized(); u = d.cross(w); r = larg * (.35 + .65 * sobe(t, 0, cresce)) * (1 - t ** fino) + .001
        vs += [p + w * r, p + u * r * alt, p - w * r, p - u * r * alt]
    for i in range(L):
        for k in range(4): a, b = i * 4 + k, i * 4 + (k + 1) % 4; fs.append((a, b, b + 4, a + 4))
    return malha(vs, fs + [(0, 1, 2, 3), tuple(range(L * 4, L * 4 + 4))])
def anel(p, eixo, R, r, n=26, m=8):
    e = V(eixo).normalized(); x = e.cross(V((0, 1, 0))).normalized(); y = x.cross(e); vs, fs = [], []
    for i in range(n):
        a = 2 * PI * i / n; f = x * math.cos(a) + y * math.sin(a); vs += [V(p) + f * (R + r * math.cos(b)) + e * r * math.sin(b) for b in (2 * PI * k / m for k in range(m))]
        fs += [(i * m + k, i * m + (k + 1) % m, (i + 1) % n * m + (k + 1) % m, (i + 1) % n * m + k) for k in range(m)]
    return malha(vs, fs)
def dois(f): return [f(s) for s in (1, -1)]
def cauda(comp): return junta(_g['cabelo_solto'](False, False, .06, comp))
def olhar(c, a0=.2, a1=.6, v=-.06, alto=.11, d=-.02, sobra=.25): return junta([fresta(c, s, a0, a1, v, alto, d, sobra) for s in (1, -1)])
def espelha(L): return [(-x, y) for x, y in reversed(L)]
def breu(r=.132): return junta([elipsoide((0, .15, -.008), (r, r * 1.05, r * 1.08), n=3), elipsoide((0, .06, .02), (.1, .09, .1), n=2)])
def amplia(q, kx=1.1, ky=1.5, dy=-.03):
    x, y = sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q); return [(max(.055, x + (a - x) * kx), y + dy + (b - y) * ky) for a, b in q]
def corpo_elmo(borda, olho):
    """Contorno do elmo inteiro (borda de baixo da frente até a nuca) e os dois furos dos olhos."""
    olho = amplia(olho); return [(PI, PI / 2), (-PI, PI / 2)] + espelha(borda) + borda[1:], [olho, espelha(olho)]

def folha():
    """Elmo élfico: casco que afina para trás como broto, máscara em folha e penas de ouro nas têmporas."""
    def ex(p, a, v): w = G((V((0, .33, -.06)) - p).length, .11); return p.lerp(V((0, .47, -.17)), w * .8)
    c = Casco(rx=.158, zf=.17, zb=.176, H=.2, yc=.15, quilha=.02, crista=.01, extra=ex, baixo=((0, 1, 1, 1), (-.5, .93, 1.02, .94), (-1.1, .62, .98, .84), (-1.5, .5, .9, .9)))
    borda = [(0, -1.5), (.35, -1.34), (.75, -1.02), (1.15, -.62), (1.5, -.5), (1.95, -.78), (2.5, -1.05), (PI, -1.12)]; olho = [(.1, -.12), (.32, -.02), (.6, .1), (.86, .24), (.76, .02), (.5, -.16), (.25, -.24)]
    m = lambda a, v: .007 * G(v - .2 - .32 * abs(a), .09) * sobe(1.2 - abs(a), 0, .4) + .0045 * math.sin((v - .55 * abs(a)) * 13) * sobe(abs(a), .9, 1.5) * sobe(v, -.7, 0) * sobe(1.2 - v, 0, .4) - .005 * G(abs(a) - .42 - .5 * (v + .95), .05) * sobe(-v, .3, .5) * sobe(v, -1.35, -1.1)
    corpo, furos = corpo_elmo(borda, olho); L = []
    for s in (1, -1):
        L += [friso(c, [(s * x, y + .05) for x, y in borda], .0078, .0075, .001, n=5), friso(c, [(s * x, y) for x, y in [(.03, .1), (.3, .2), (.62, .34), (1, .5), (1.4, .62), (1.9, .78)]], lambda t: .0125 * (1 - t) + .002, .011, .003, n=5)]
        for k, (h, tr, w) in enumerate([(.3, .1, .03), (.25, .17, .027), (.19, .22, .023), (.12, .235, .018)]): o = c(s * (1.25 + k * .2), .12 - k * .09, .004); L.append(lamina([o, o + V((s * .022, h * .35, -tr * .25)), o + V((s * .034, h * .75, -tr * .62)), o + V((s * .022, h, -tr))], (s * .75, .2, .66), w * 1.15, .28))
    L += [lamina([c(0, -.22, .006), c(0, .1, .012), c(0, .5, .016), c(0, .95, .012)], (1, 0, 0), .034, .4, cresce=.45), friso(c, [(0, .9), (0, 1.2), (0, 1.5)], lambda t: .009 * (1 - t * .7), .009, .0)]
    p = c(0, .28, .022); return {('cabeca', 'metal'): chapa(c, corpo, furos, esp=.013, passo=.085, marca=m), ('cabeca', 'detalhe'): junta(L), ('cabeca', 'brilho'): gema(tuple(p), .016, 1.7), ('cabeca', 'cabelo'): cauda(-.32), ('cabeca', 'vista'): olhar(c, .22, .7, -.05, .11, -.018, .9), ('cabeca', 'escuro'): breu()}
def aranha():
    """Elmo-aranha: o bicho abraça o casco, oito patas de cobre e quelíceras sobre a boca."""
    c = Casco(rx=.158, zf=.17, zb=.176, H=.192, yc=.15, quilha=.012, baixo=((0, 1, 1, 1), (-.5, .95, 1, .94), (-1.1, .68, .92, .86), (-1.5, .55, .84, .9)))
    borda = [(0, -1.42), (.35, -1.3), (.8, -.98), (1.2, -.75), (1.6, -.8), (2.2, -1.05), (PI, -1.15)]; olho = [(.12, -.1), (.34, .02), (.62, .14), (.8, .12), (.68, -.06), (.44, -.18), (.22, -.22)]
    m = lambda a, v: .006 * G(v - .22 - .2 * abs(a), .09) * sobe(1.1 - abs(a), 0, .4) - .0045 * G(abs(a) - .3, .04) * sobe(-v, .4, .6) - .0035 * G(math.sin(abs(a) * 2.5 + .6), .16) * sobe(abs(a), 1.1, 1.4) * sobe(1.1 - v, 0, .3)
    corpo, furos = corpo_elmo(borda, olho); L = []
    for s in (1, -1):
        L.append(friso(c, [(s * x, y + .05) for x, y in borda], .007, .007, .001, n=5))
        for k, (a0, v0, a1, v1, alt, a2, v2) in enumerate([(.3, .9, 1.0, .72, .15, 1.45, .02), (.5, 1.0, 1.65, .8, .13, 2.0, -.05), (.8, 1.2, 2.3, .85, .1, 2.6, -.1)]):
            A, B, D = c(s * a0, v0, .006), c(s * a1, v1 + .06, alt * .62), c(s * a2, v2 - .06, .004); L.append(mecha([tuple(A), tuple(A.lerp(B, .5) + V((0, .012, 0))), tuple(B)], .0155, 1, 7, 6, .05)); L.append(lamina([B - (D - B) * .06, B.lerp(D, .5) + (B - V((0, .15, 0))) * .05, D], (0, 0, 1), .0155, .9, 5, .1)); L.append(elipsoide(tuple(B), (.0135,) * 3, n=1))
        L.append(lamina([c(s * .3, -.3, .004), c(s * .27, -.6, .022), c(s * .16, -.95, .03), c(s * .05, -1.32, .02)], (1, 0, 0), .024, .7, cresce=.35)); L.append(friso(c, [(s * .03, .0), (s * .3, .17), (s * .62, .3), (s * .98, .27)], lambda t: .0135 * (1 - t) + .003, .012, .002))
    L += [elipsoide(tuple(c(0, .9, .008)), (.034, .03, .032), n=2), elipsoide(tuple(c(0, 1.45, .01)), (.05, .038, .06), n=3)]
    v = [olhar(c, .2, .62, -.05, .11, -.016, .6)] + [elipsoide(tuple(c(s * a, h, .006)), (r,) * 3, n=1) for s in (1, -1) for a, h, r in [(.09, .34, .0085), (.24, .42, .0075), (.1, .52, .0065)]]
    return {('cabeca', 'metal'): chapa(c, corpo, furos, esp=.013, passo=.085, marca=m), ('cabeca', 'detalhe'): junta(L), ('cabeca', 'cabelo'): cauda(-.32), ('cabeca', 'vista'): junta(v), ('cabeca', 'escuro'): breu()}
def dragao(leque):
    """Cabeça de dragão em ferro: focinho, mandíbula com presas, escamas batidas e sobrancelha pesada."""
    def foc(p, a, v):
        w = G(a, .5) * G(v + .36, .3); q = V(p); q.z += .115 * w; q.x *= 1 - .22 * w; q.y -= .012 * w; q.z -= .03 * G(abs(a) - .62, .22) * G(v - .1, .16); return q
    def man(p, a, v): w = G(a, .5) * G(v + 1.02, .3); q = V(p); q.z += .088 * w; q.x *= 1 - .2 * w; return q
    B = ((0, 1, 1, 1), (-.5, .98, 1, .95), (-1, .9, .92, .88), (-1.5, .8, .8, .95)); c = Casco(rx=.166, zf=.17, zb=.182, H=.196, yc=.15, quilha=.006, crista=.012, baixo=B, extra=foc); d = Casco(rx=.16, zf=.158, zb=.172, H=.19, yc=.15, baixo=B, extra=man)
    borda = [(0, -.66), (.2, -.64), (.4, -.68), (.62, -.6), (.9, -.66), (1.2, -.86), (1.6, -1.1), (2.3, -1.3), (PI, -1.36)]; olho = [(.3, .02), (.48, .14), (.76, .26), (.92, .24), (.84, .04), (.6, -.06), (.4, -.06)]; corpo, furos = corpo_elmo(borda, olho)
    def esc(a, v): return .013 * G(v - .24 - .3 * (abs(a) - .3), .1) * sobe(abs(a), .12, .3) * sobe(1.25 - abs(a), 0, .4) - .006 * G(abs(a) - .3, .06) * G(v + .28, .12)
    aco = [chapa(c, corpo, furos, esp=.014, passo=.08, marca=esc)]; jaw = [(.95, -1.02), (.7, -.98), (.45, -1.04), (0, -1.03)]; aco.append(chapa(d, jaw + espelha(jaw)[1:] + [(-.98, -1.27), (-.5, -1.5), (0, -1.55), (.5, -1.5), (.98, -1.27)], esp=.014, passo=.09)); L, H = [], []
    for s in (1, -1):
        L += [friso(c, [(s * x, y) for x, y in [(.08, .06), (.3, .16), (.55, .3), (.9, .42), (1.3, .5)]], lambda t: .0155 * (1 - t) + .003, .015, .008, n=5), rebites(c, [(s * a, v) for a, v in [(1.25, -.7), (1.6, -.9), (2.1, -1.05), (2.6, -1.1)]], .0085)]
        for a, h in [(.13, .042), (.3, .03), (.46, .034), (.62, .024)]: p = c(s * a, -.62, -.006); H.append(lamina([p, p + V((0, -h * .5, .003)), p + V((0, -h, -.002))], (1, 0, 0), .0105, .9, 3, .1))
        for a, h in [(.2, .03), (.38, .024)]: p = d(s * a, -1.05, -.006); H.append(lamina([p, p + V((0, h * .5, .002)), p + V((0, h, 0))], (1, 0, 0), .009, .9, 3, .1))
        for k, (v, l) in enumerate([(.0, .15), (-.35, .135), (-.68, .11)]): o = c(s * 1.3, v, 0); aco.append(lamina([o, o + V((s * l * .55, .012 - k * .012, -l * .5)), o + V((s * l * .8, .035 - k * .02, -l * 1.15))], (0, 1, .15), .034 - k * .004, .3))
    L.append(friso(c, [(0, -.42), (0, -.2), (0, .1), (0, .35)], lambda t: .009 + .006 * t, .011, 0, n=5))
    for i in range(5): o = c(PI, 1.1 - i * .5, -.008); n = c.normal(PI, 1.1 - i * .5); h = .085 - i * .009; H.append(lamina([o, o + n * h * .55 + V((0, .012, 0)), o + n * h + V((0, -.02, 0))], (0, 1, -.5), .024, .6, 4, .1))
    for f in range(9):
        v = 1.18 - f * .27; n = max(6, round(17 * (math.cos(v) if v > 0 else 1)))
        for k in range(n):
            a = 2 * PI * (k + .5 * (f % 2)) / n; a = a - 2 * PI if a > PI else a
            if abs(a) < 1.12 + .25 * sobe(v, .2, 1) or v < -.85 and abs(a) < 1.5: continue
            o, m, q = c(a, v + .12, .001), c(a, v - .06, .0125), c(a, v - .27, .011); aco.append(lamina([o, m, q], (math.cos(a), 0, -math.sin(a)), .0355, .2, 2, .25, 3))
    if leque:
        for i in range(-3, 4): a = i * .3; o = c(a * .55, .62 + .1 * abs(i) * .3, 0); h = .175 - .018 * abs(i) ** 1.4; L.append(lamina([o, o + V((math.sin(a) * h * .5, h * .55, -.012)), o + V((math.sin(a) * h, h * .97, -.055))], (1, 0, 0), .021, .4, 5, .4))
    else:
        for i, h in enumerate([.07, .1, .115, .105, .08]): v = .75 + i * .3; o = c(0, v, -.008) if v < PI / 2 else c(PI, PI - v, -.008); n = c.normal(0, v) if v < PI / 2 else c.normal(PI, PI - v); aco.append(lamina([o, o + n * h * .5 + V((0, 0, -.012)), o + n * h + V((0, 0, -.06))], (0, .3, 1), .032, .3, 5, .15))
    ol = olhar(c, .42, .84, .04, .13, -.014, .75); br = junta([elipsoide(tuple(c(s * .16, -.3, .002)), (.011, .0075, .008), n=1) for s in (1, -1)])
    return {('cabeca', 'metal'): junta(aco), ('cabeca', 'detalhe'): junta(L), ('cabeca', 'chifre'): junta(H), ('cabeca', 'vista'): ol, ('cabeca', 'brilho'): br, ('cabeca', 'escuro'): junta([breu(), elipsoide((0, .065, .12), (.075, .04, .085), n=2)])}
def osso():
    """Elmo de osso: costelas curvas fecham o rosto e um losango de ouro segura a testa."""
    c = Casco(rx=.16, zf=.17, zb=.178, H=.19, yc=.15, quilha=.016, baixo=((0, 1, 1, 1), (-.5, .95, .98, .94), (-1.1, .7, .9, .86), (-1.5, .56, .84, .9)))
    borda = [(0, -1.45), (.3, -1.3), (.7, -1.02), (1.1, -.7), (1.5, -.66), (2, -.9), (2.6, -1.1), (PI, -1.16)]; olho = [(.13, -.14), (.34, -.02), (.62, .08), (.84, .1), (.72, -.1), (.46, -.22), (.24, -.26)]
    m = lambda a, v: .009 * G(v - .16 - .16 * abs(a), .1) * sobe(1.2 - abs(a), 0, .4) - .0035 * G(math.sin(a * 2 + 3 * nz(a, v * 1.5, 7)), .05) * sobe(v, .3, .5) * sobe(1.4 - v, 0, .3) + .0035 * nz(a * 3, v * 3, 2); corpo, furos = corpo_elmo(borda, olho)
    for y in (-.62, -.95): g = [(.1, y - .1), (.45, y), (.85, y + .17), (.95, y + .27), (.8, y + .27), (.42, y + .12), (.1, y + .03)]; furos += [g, espelha(g)]
    O = [chapa(c, corpo, furos, esp=.014, passo=.085, marca=m)]; L = []
    for s in (1, -1):
        for k in range(3): y = -.38 - k * .33; O.append(lamina([c(s * .05, y - .06, .006), c(s * .4, y + .04, .016), c(s * .85, y + .2, .02), c(s * 1.35, y + .42, .026), c(s * 1.75, y + .62, .05)], (0, 1, 0), .0225 - k * .001, .62, 6, .25, 2.4))
        O.append(lamina([c(s * .07, .1, .008), c(s * .4, .24, .02), c(s * .85, .42, .024), c(s * 1.3, .62, .05)], (0, 1, 0), .026, .62, 6, .25, 2.2)); L.append(friso(c, [(s * a, .78 + .0 * a) for a in (.0, .5, 1, 1.5, 2, 2.6, PI)], .0085, .008, .002, n=4))
    O.append(lamina([c(0, .16, .004), c(0, -.25, .018), c(0, -.7, .016), c(0, -1.35, .006)], (1, 0, 0), .026, .7, 6, .2)); L.append(lamina([c(0, .16, .012), c(0, .42, .02), c(0, .75, .018), c(0, 1.15, .01)], (1, 0, 0), .038, .42, 6, .5)); L.append(rebites(c, [(s * a, .78) for s in (1, -1) for a in (.7, 1.4, 2.1)], .0115, .003))
    return {('cabeca', 'osso'): junta(O), ('cabeca', 'detalhe'): junta(L), ('cabeca', 'brilho'): gema(tuple(c(0, .5, .034)), .0175, 1.7), ('cabeca', 'cabelo'): cauda(-.18), ('cabeca', 'vista'): olhar(c, .22, .68, -.09, .11, -.016, .6), ('cabeca', 'escuro'): breu()}
def concha():
    """Elmo de concha: gomos abertos em leque a partir da testa, borda ondulada e guelras na placa do rosto."""
    c = Casco(rx=.16, zf=.17, zb=.178, H=.19, yc=.15, quilha=.01, baixo=((0, 1, 1, 1), (-.5, .97, 1, .95), (-1.1, .82, .92, .88), (-1.5, .74, .86, .95)))
    borda = [(0, -1.4), (.4, -1.32), (.85, -1.08), (1.25, -.85), (1.7, -.9), (2.3, -1.1), (PI, -1.2)]; olho = [(.11, -.14), (.34, -.04), (.64, .02), (.82, 0), (.7, -.16), (.44, -.24), (.22, -.26)]; corpo, furos = corpo_elmo(borda, olho)
    for k in range(3): g = [(.62 + k * .13, -.42 - k * .03), (.68 + k * .13, -.42 - k * .03), (.6 + k * .13, -.8 - k * .03), (.54 + k * .13, -.8 - k * .03)]; furos += [g, espelha(g)]
    def m(a, v): return .006 * G(v - .14 - .05 * abs(a), .08) * sobe(1.1 - abs(a), 0, .3)
    aco = [chapa(c, corpo, furos, esp=.013, passo=.075, marca=m)]; L = []
    F = Casco(rx=.163, zf=.173, zb=.181, H=.193, yc=.15); gom = 7; vs, fs = [], []; NU, NT = 72, 16          # leque de gomos: nasce na testa e abre até a nuca, com a borda solta
    for i in range(NU + 1):
        u = i / NU * 2 - 1; ang = u * 1.62; g = abs(math.cos(u * gom * PI / 2)) ** .6
        for j in range(NT + 1):
            t = j / NT; f = t * (2.42 + .16 * g - .5 * abs(u) ** 3); dirv = V((math.sin(ang) * math.sin(f), 0, 0)); y = math.cos(f); eixo = V((0, .42, .91)); cima = V((0, .91, -.42)); q = eixo * math.cos(f) + (cima * math.cos(ang) + V((1, 0, 0)) * math.sin(ang)) * math.sin(f)
            r = 1 / math.sqrt((q.x / .163) ** 2 + (q.y / .193) ** 2 + (q.z / (.173 if q.z > 0 else .181)) ** 2); vs.append(V((0, .15, 0)) + q * (r + .003 + (.004 + .017 * g) * sobe(t, .02, .5) + .05 * t ** 5))
    for i in range(NU):
        for j in range(NT): a = i * (NT + 1) + j; fs.append((a, a + 1, a + NT + 2, a + NT + 1))
    aco.append(modifica(malha(vs, fs, (0, .15, 0)), ('SOLIDIFY', dict(thickness=.009, offset=-1))))
    for k in range(-2, 3):
        u = (k * 2 - (k > 0) + (k < 0)) / gom if k else 0; u = max(-.98, min(.98, u)); i = round((u + 1) / 2 * NU); q = [vs[i * (NT + 1) + j] for j in range(1, NT + 1)]; L.append(fita(q, [(p - V((0, .15, 0))).normalized() for p in q], lambda t: .004 + .0075 * t, .009))
    for s in (1, -1): L += [friso(c, [(s * x, y + .05) for x, y in borda], .0075, .0075, .001, n=5), friso(c, [(s * x, y) for x, y in [(.02, .0), (.3, .1), (.64, .14), (.95, .1)]], lambda t: .011 - .005 * t, .01, .002)]
    A = []
    for s in (1, -1):
        for a, h, w in [(1.05, .11, .017), (1.25, .085, .014)]: o = c(s * a, -.1, 0); A.append(lamina([o, o + V((s * .02, h * .5, .02)), o + V((s * .012, h, .03))], (0, 0, 1), w, .35, 5))
    return {('cabeca', 'metal'): junta(aco), ('cabeca', 'detalhe'): junta(L + [anel(tuple(c(0, .3, .012)), (0, .3, 1), .021, .0065)]), ('cabeca', 'brilho'): elipsoide(tuple(c(0, .3, .014)), (.018,) * 3, n=2), ('cabeca', 'asa'): junta(A), ('cabeca', 'cabelo'): cauda(-.2), ('cabeca', 'vista'): olhar(c, .2, .66, -.12, .1, -.016, .3), ('cabeca', 'escuro'): breu()}

def encapuzado(ponta, mat='pano2', cabelo=0, joia=False, larg=.8, alto=.62, semente=0, aba=.034, gol=1, folga=1):
    def faz():
        c, o, d = capuz(ponta, larg, alto, semente, folga, aba); r = {('cabeca', 'pano'): o, ('cabeca', mat): veu(semente=semente + 3), ('peito', 'pano'): gola(gol, semente + 1)}
        if joia: t, j = tiara(c, alto - .12); d.append(t); r[('cabeca', 'brilho')] = j
        if cabelo: r[('cabeca', 'cabelo')] = mechas(cabelo)
        r[('cabeca', 'detalhe')] = junta(d); return r
    return faz
def rosto_areia():
    """Lenço do deserto em voltas, com aros de latão nos olhos de inseto."""
    def ex(p, a, v): f = V((math.sin(a), 0, math.cos(a))); return p + f * (.011 * (abs(math.sin((v + .16 * math.sin(a * 1.3 + .5)) * 7.5 + nz(a, v, 2))) ** .8 - .5) + .018 * G(a, .35) * G(v + .3, .3))
    c = Casco(rx=.15, zf=.162, zb=.16, H=.17, yc=.14, baixo=((0, 1, 1, 1), (-.5, 1.02, 1, 1), (-1, .92, .9, 1), (-1.5, .82, .84, 1)), extra=ex); topo = [(-1.7, .05), (-1, -.2), (-.4, -.12), (0, .0), (.4, -.12), (1, -.2), (1.7, .05)]; pv, fs = recorte([(-1.7, -1.55)] + [(p.x, p.y) for p in suave([(x, y, 0) for x, y in topo], 5)] + [(1.7, -1.55)], passo=.1)
    return pano(malha([c(p.x, p.y) for p in pv], fs, (0, .1, 0)), .011)
def aros(): return [anel((s * .116, .165, .08), (s * .86, 0, .5), .066, .0125) for s in (1, -1)] + [anel((s * .121, .165, .083), (s * .86, 0, .5), .056, .006) for s in (1, -1)]
def turbante():
    """Turbante: faixas grossas torcidas que se cruzam na testa, broche e ponta solta nas costas."""
    c = Casco(rx=.15, zf=.158, zb=.164, H=.18, yc=.165); L = [elipsoide((0, .235, -.012), (.142, .125, .15), n=3)]
    for v0, tx, tz, d, w, h in [(.42, .06, .16, .0, .037, .034), (.44, .06, -.18, .008, .036, .034), (.66, .06, .26, .004, .038, .034), (.7, .04, -.26, .008, .036, .032), (1.05, .05, .1, .004, .036, .028)]:
        q = [(2 * PI * k / 56, v0 + tx * math.cos(2 * PI * k / 56) + tz * math.sin(2 * PI * k / 56)) for k in range(56)]; L.append(fita([c(a, v, d) for a, v in q], [c.normal(a, v) for a, v in q], w, h, True, 13, .3))
    for x, l, z in [(.06, .5, 0), (.11, .38, .02)]: L.append(modifica(lamina([(x * .4, .3, -.15), (x, .22, -.21 - z), (x + .025, .05, -.225 - z), (x + .01, -.1, -.21), (x + .035, .3 - l, -.215)], (1, 0, .2), .036, .3, 6, .2, 5), ('SUBSURF', dict(levels=1, render_levels=1))))
    def cai(p, a, v): return p + V((math.sin(a), 0, math.cos(a))) * (.016 * (abs(math.sin(a * 4.2 + .8 * nz(a, v, 6))) ** .8 - .4) * sobe(-v, -.3, .8) + .02 * sobe(-v, .3, 1.5))
    k = Casco(rx=.168, zf=.17, zb=.19, H=.18, yc=.165, extra=cai); pv, fs = recorte([(1.3, .5), (1.42, -.3), (1.7, -1.35), (2.4, -1.75), (PI, -1.9), (2 * PI - 2.4, -1.75), (2 * PI - 1.7, -1.35), (2 * PI - 1.42, -.3), (2 * PI - 1.3, .5)], passo=.11); L.append(pano(malha([k(q.x, q.y) for q in pv], fs, (0, .12, 0))))
    p = c(0, .62, .034); D = aros() + [anel(tuple(p), (0, .4, 1), .03, .008), friso(c, [(0, .75), (0, 1.0), (0, 1.25)], lambda t: .008 * (1 - t) + .002, .009, .03)]
    for x in (-1, 0, 1): D.append(lamina([p + V((x * .012, .02, 0)), p + V((x * .03, .065, -.004)), p + V((x * .05, .11 - .015 * abs(x), -.02))], (1, 0, 0), .0115, .4, 5, .5))
    return {('cabeca', 'pano'): junta(L), ('cabeca', 'couro'): rosto_areia(), ('cabeca', 'detalhe'): junta(D), ('cabeca', 'brilho'): gema(tuple(p + V((0, 0, .008))), .021, 1.1), ('cabeca', 'escuro'): elipsoide((0, .163, -.01), (.156, .153, .172), n=3)}
def areia():
    c, o, d = capuz((0, .2, -.37), 1.36, .6, 21, 1.03, .03); q = [(a, .72 - .1 * abs(a)) for a in (-1.3, -.8, -.35, 0, .35, .8, 1.3)]; p = c(0, .72, .012)
    D = d + aros() + [friso(c, q, .011, .009, .001), anel(tuple(p), (0, .5, 1), .024, .007)]
    return {('cabeca', 'pano'): o, ('cabeca', 'couro'): rosto_areia(), ('cabeca', 'detalhe'): junta(D), ('cabeca', 'brilho'): gema(tuple(p + V((0, .003, .006))), .0165, 1.1), ('cabeca', 'escuro'): elipsoide((0, .16, .012), (.15, .148, .15), n=3)}

CABECAS = {'elmo.' + k: f for k, f in dict(
    barbuta=barbuta, folha=folha, aranha=aranha, carranca=lambda: dragao(False), carrancaLeque=lambda: dragao(True), osso=osso, concha=concha, turbante=turbante, areia=areia,
    lenco=encapuzado((0, .2, -.31), larg=.84, semente=11), corte=encapuzado((0, .17, -.37), cabelo=.22, joia=True), sombra=encapuzado((0, .1, -.4), 'couro', .08, larg=.74, alto=.52, semente=5, aba=.055),
    andante=encapuzado((0, .22, -.32), semente=8, larg=.84), oculto=encapuzado((0, .3, -.38), joia=True, semente=14), asceta=encapuzado((0, .23, -.29), cabelo=.16, joia=True, semente=17, gol=.3), mare=encapuzado((0, .14, -.36), cabelo=.22, joia=True, semente=2)).items()}

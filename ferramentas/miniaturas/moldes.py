"""Ferramentas comuns para modelar corpo, roupa e arma no Blender (as da cabeça estão em cabecas.py).
Um Torno é um corpo arredondado em volta do eixo Y: a = volta (0 é a frente, + é a esquerda dele) e y = altura em metros.
Chapas, frisos e rebites são desenhados em (a, y) e ficam colados nele."""
import math, random
import cabecas as K
from cabecas import V, PI, G, sobe, nz, suave, recorte, malha, fita, lamina, anel, gema
def usa(g):
    K.usa(g)
    for k in ('bpy', 'bmesh', 'P', 'objeto', 'modifica', 'junta', 'esculpe', 'mecha', 'elipsoide', 'funde'): globals()[k] = g[k]

class Torno:
    """perfil: [(y, rx, frente, trás, x, z)]; canto: 2 = redondo, 3 = mais quadrado; extra(p, a, y) deforma."""
    E = .12
    def __init__(s, perfil, canto=2, extra=None, meio=None):
        s.p = sorted([tuple(q) + (q[1],) * (4 - len(q)) + (0,) * (6 - max(4, len(q))) for q in perfil]); s.canto = canto; s.extra = extra; s.meio = meio or (0, (s.p[0][0] + s.p[-1][0]) / 2, 0)
    def em(s, y):
        p = s.p; L = len(p) - 1
        if y <= p[0][0]: i, t = 0, (y - p[0][0]) / (p[1][0] - p[0][0]); return [p[0][k] + (p[1][k] - p[0][k]) * t for k in range(1, 6)]
        if y >= p[L][0]: t = (y - p[L][0]) / (p[L][0] - p[L - 1][0]); return [p[L][k] + (p[L][k] - p[L - 1][k]) * t for k in range(1, 6)]
        i = next(i for i in range(L) if y <= p[i + 1][0]); a, b = p[i], p[i + 1]; h = b[0] - a[0]; t = (y - a[0]) / h; o = []
        for k in range(1, 6):
            m = (b[k] - a[k]) / h; ma = m if i == 0 else (m + (a[k] - p[i - 1][k]) / (a[0] - p[i - 1][0])) / 2; mb = m if i + 1 == L else (m + (p[i + 2][k] - b[k]) / (p[i + 2][0] - b[0])) / 2
            o.append(a[k] * (1 + 2 * t) * (1 - t) ** 2 + ma * h * t * (1 - t) ** 2 + b[k] * t * t * (3 - 2 * t) + mb * h * t * t * (t - 1))
        return o
    def ponto(s, a, y):
        rx, zf, zb, x, z = s.em(y); S, C = math.sin(a), math.cos(a); k = 1 if s.canto == 2 else (abs(S) ** s.canto + abs(C) ** s.canto) ** (-1 / s.canto); f = sobe(C, -.35, .35); p = V((x + max(rx, .001) * S * k, y, z + max(zb * (1 - f) + zf * f, .001) * C * k))
        return s.extra(p, a, y) if s.extra else p
    def cru(s, a, v): return s.ponto(a, v * s.E)
    def normal(s, a, v):
        e = .02; n = (s.cru(a + e, v) - s.cru(a - e, v)).cross(s.cru(a, v + e) - s.cru(a, v - e)); return n.normalized() if n.length > 1e-9 else V((0, 1, 0))
    def __call__(s, a, v, d=0): return s.cru(a, v) + (s.normal(a, v) * d if d else V((0, 0, 0)))
    def em_(s, a, y, d=0): return s(a, y / s.E, d)
    def n_(s, a, y): return s.normal(a, y / s.E)
def _v(c, L): return [(p[0], p[1] / c.E) for p in L]
rad = lambda p: V((p.x, 0, p.z)).normalized() if abs(p.x) + abs(p.z) > 1e-6 else V((0, 0, 1))

# ── Corpos fechados ───────────────────────────────────────
def loft(an, tampa=True, lado=None):
    """Liga anéis de pontos (todos com o mesmo número)."""
    m = len(an[0]); vs = [p for a in an for p in a]; fs = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(an) - 1) for k in range(m)]
    if tampa: fs += [tuple(range(m)), tuple(range((len(an) - 1) * m, len(an) * m))]
    return malha(vs, fs, lado)
def torno(perfil, n=12, c=(0, 0, 0), eixo='y', giro=0, achata=1, dente=None):
    """Peça torneada: [(altura, raio)]. dente(ângulo, altura) varia o raio."""
    an = []; c = V(c)
    for h, r in perfil:
        L = []
        for k in range(n):
            a = 2 * PI * k / n + giro; q = r * (1 + (dente(a, h) if dente else 0)); x, z = math.sin(a) * q, math.cos(a) * q * achata; L.append(c + V({'y': (x, h, z), 'x': (h, x, z), 'z': (x, z, h)}[eixo]))
        an.append(L)
    return loft(an)
def bloco(c, dim, r=.006, rot=(0, 0, 0), seg=1, f=None, corta=0):
    """Caixa de quina quebrada; f(x, y, z de -1 a 1) → multiplicadores (x, y, z)."""
    from mathutils import Euler
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    if corta: bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=corta, use_grid_fill=True)
    R = Euler(rot, 'XYZ').to_matrix(); c = V(c)
    for v in bm.verts:
        q = V((v.co.x, v.co.z, -v.co.y)); k = f(*q) if f else (1, 1, 1); q = V([q[i] * k[i] * dim[i] / 2 for i in range(3)]); v.co = P(*(c + R @ q))
    return modifica(objeto(bm), ('BEVEL', dict(width=r, segments=seg, limit_method='ANGLE', angle_limit=math.radians(40)))) if r else objeto(bm)
def cano(pts, r, n=5, lados=7, chato=1, lado=(0, 0, 1), tampa=True, torce=0, dente=None):
    """Tubo por uma curva; r pode ser função de 0 a 1."""
    q = suave(pts, n); L = len(q) - 1; W = V(lado); an = []
    for i, p in enumerate(q):
        t = i / L; d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); w = (W - d * W.dot(d)).normalized(); u = d.cross(w); R = r(t) if callable(r) else r
        an.append([p + (w * math.cos(a) + u * math.sin(a) * chato) * R * (1 + (dente(a, t) if dente else 0)) for a in (2 * PI * k / lados + torce * t for k in range(lados))])
    return loft(an, tampa)
def cravo(p, n, r=.008, alto=.8):
    """Rebite leve, virado para fora."""
    n = V(n).normalized(); x = n.cross(V((0, 1, 0)) if abs(n.y) < .9 else V((1, 0, 0))).normalized(); y = n.cross(x); p = V(p); an = [[p + (x * math.cos(a) + y * math.sin(a)) * r * k + n * r * h for a in (PI / 3 * i for i in range(6))] for k, h in ((1, -.25), (.95, alto * .45), (.5, alto))]; return loft(an)
def cone(p, d, comp, r, lados=6, curva=(0, 0, 0)):
    p, d, k = V(p), V(d).normalized(), V(curva); return cano([p - d * r * .3, p + d * comp * .5 + k * .3, p + d * comp + k], lambda t: r * (1 - t) ** .8 + .0012, 3, lados, lado=(0, 0, 1) if abs(d.z) < .9 else (1, 0, 0))

# ── Coladas no Torno ──────────────────────────────────────
def tecido(c, y0, y1, nv=10, na=30, a0=-PI, a1=PI, barra=.008, fecha=False, borda=None):
    """Tubo de pano de y0 a y1. borda(a) desloca a barra (pontas rasgadas, fendas). barra = espessura aparente da ponta."""
    volta = a1 - a0 > 2 * PI - .01; m = na if volta else na + 1; vs, fs = [], []
    for j in range(nv + 1):
        for i in range(m): a = a0 + (a1 - a0) * i / na; t = j / nv; vs.append(c.ponto(a, y0 + (y1 + (borda(a) if borda else 0) - y0) * t))
    for j in range(nv):
        for i in range(na): p, q = j * m + i, j * m + (i + 1) % m; fs.append((p, q, q + m, p + m))
    if fecha: fs += [tuple(range(m)), tuple(range(nv * m, nv * m + m))]
    o = malha(vs, fs, None if fecha else c.meio)
    return modifica(o, ('SOLIDIFY', dict(thickness=barra, offset=-1, use_rim=True, use_rim_only=True))) if barra and not fecha else o
def folha(c, poli, furos=(), d=0, esp=.01, passo=.24, quina=.003, marca=None, mole=False):
    """Placa recortada em (a, y) sobre o Torno. mole = pano (sem quina)."""
    pv, fs = recorte(_v(c, poli), [_v(c, f) for f in furos], passo); o = malha([c(p.x, p.y, d + (marca(p.x, p.y * c.E) if marca else 0)) for p in pv], fs, c.meio)
    if mole: return modifica(o, ('SOLIDIFY', dict(thickness=esp, offset=-1, use_rim=True, use_rim_only=True)))
    return modifica(o, ('SOLIDIFY', dict(thickness=esp, offset=-1)), *([('BEVEL', dict(width=quina, segments=1, limit_method='ANGLE', angle_limit=math.radians(48)))] if quina else []))
def moldura(c, linha, larg=.008, alt=.007, d=0, fecha=False, n=4, lados=6): q = suave([(a, y / c.E, 0) for a, y in linha], n, fecha); return fita([c(p.x, p.y, d) for p in q], [c.normal(p.x, p.y) for p in q], larg, alt, fecha, lados)
def volta(c, y, larg=.008, alt=.007, d=0, n=24, onda=None, lados=6): L = [(2 * PI * k / n, y + (onda(2 * PI * k / n) if onda else 0)) for k in range(n)]; return fita([c.em_(a, h, d) for a, h in L], [c.n_(a, h) for a, h in L], larg, alt, True, lados)
def cravos(c, L, r=.008, d=0): return junta([cravo(c.em_(a, y, d), c.n_(a, y), r) for a, y in L])
def espelhado(f): return junta([o for s in (1, -1) for o in (lambda r: r if isinstance(r, list) else [r])(f(s))])
def caixilho(p, w, h, g=.006, n=(0, 0, 1), cima=(0, 1, 0)):
    """Fivela: moldura retangular com o pino."""
    p, n, u = V(p), V(n).normalized(), V(cima); r = u.cross(n).normalized(); u = n.cross(r); c = [p + r * x * w + u * y * h for x, y in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    vs = [q + (q - p).normalized() * e * g + n * z * g for z in (-1, 1) for e in (-1, 1) for q in c]; fs = []
    for k in range(4): m = (k + 1) % 4; fs += [(k, m, 4 + m, 4 + k), (8 + k, 8 + m, 12 + m, 12 + k), (k, m, 8 + m, 8 + k), (4 + k, 4 + m, 12 + m, 12 + k)]
    return junta([malha(vs, fs), cano([p - r * w * 1.1 + n * g, p + n * g * 1.6, p + r * w * 1.05 + n * g], g * .6, 2, 5)])
def liga(*ds):
    """Soma conjuntos {(junta, material): objeto}."""
    o = {}
    for d in ds:
        for k, v in d.items(): o.setdefault(k, []).append(v)
    return {k: junta(v) if len(v) > 1 else v[0] for k, v in o.items()}
def quina(o, graus): return modifica(o, ('EDGE_SPLIT', dict(split_angle=math.radians(graus))))   # aresta viva a partir deste ângulo

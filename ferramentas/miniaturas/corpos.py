"""Traços das raças: orelhas, chifres, asas, barbatanas, escamas, garras e carapaça. Grupos 0 e 1 = lado esquerdo e direito."""
from moldes import *
import moldes
from roupas import PE, sola, LADOS, FORA
def usa(g): globals().update({k: getattr(moldes, k) for k in ('bpy', 'bmesh', 'P', 'objeto', 'modifica', 'junta', 'esculpe', 'mecha', 'elipsoide', 'funde')})
def chifre(pts, r, aneis=9, n=5, lados=9, fundo=.11, chato=.86, ini=0):
    """Chifre com anéis de crescimento, liso perto da ponta."""
    return cano(pts, lambda t: r * (1 - t) ** .72 * (1 + .06 * G(t, .06)) + .0015, n, lados, chato, dente=lambda a, t: fundo * (((t * aneis) % 1) ** 1.5 - .5) * sobe(1 - t, .12, .4))
def orelha(l, sob, larg):
    def faz():
        o = {}
        for g, s in ((0, 1), (1, -1)):
            n = 12; an = []; q = suave([(0, 0, 0), (l * .35, sob * .22, -.008), (l * .72, sob * .62, -.03), (l * 1.04, sob * 1.08, -.055)], 4); L = len(q) - 1
            for i, p in enumerate(q):
                t = i / L; w = larg * (.72 + .5 * math.sin(min(1, t * 1.7) * PI / 2)) * (1 - t ** 2.1) + .0015; d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); u = V((0, 0, 1)).cross(d).normalized(); f = 1 - t
                an.append([p + u * y * w + V((0, 0, z * f)) for y, z in ((1, .002), (.78, .013), (.45, .001), (0, -.006), (-.45, .001), (-.8, .012), (-1, .001), (-.6, -.016), (0, -.022), (.6, -.016))])
            c, k = math.cos(s * .5), math.sin(s * .5); o[(g, 'pele')] = loft([[V((s * .112 + p.x * s * c + p.z * k, .125 + p.y, -p.x * s * k + p.z * c)) for p in a] for a in an])
        return o
    return faz
def leque(raios, s, funda=.24, n=7, m=5, bojo=.012, base=0):
    """Membrana entre raios: cada raio é uma curva; a borda recua no meio."""
    vs, fs = [], []; R = [suave(r, 6) for r in raios]; at = lambda r, u: r[min(len(r) - 1, int(u * (len(r) - 1)))].lerp(r[min(len(r) - 1, int(u * (len(r) - 1)) + 1)], u * (len(r) - 1) % 1)
    for a, b in zip(R, R[1:]):
        o = len(vs)
        for i in range(n + 1):
            for j in range(m + 1): v = j / m; u = (base + (1 - base) * i / n) * (1 - funda * math.sin(PI * v) * (i / n) ** 2); p = at(a, u).lerp(at(b, u), v); vs.append(V((p.x * s, p.y, p.z - bojo * math.sin(PI * v) * u)))
        for i in range(n):
            for j in range(m): q = o + i * (m + 1) + j; fs.append((q, q + 1, q + m + 2, q + m + 1))
    return malha(vs, fs, (0, 0, -9))
def barbatana():
    o = {}
    for g, s in ((0, 1), (1, -1)):
        T_ = [(.085, -.145), (.175, -.1), (.235, -.005), (.25, .1), (.2, .2), (.1, .215)]; R = [[(0, -.03 + .012 * i, 0), (x * .5, y * .45 - .03 + .012 * i + .012, .01), (x, y, -.012)] for i, (x, y) in enumerate(T_)]
        o[(g, 'asa')] = modifica(leque(R, s, .26, 6, 4), ('SOLIDIFY', dict(thickness=.006))); o[(g, 'pele')] = junta([cano([(p[0] * s, p[1], p[2] + .003) for p in r], lambda t: .0125 * (1 - t) + .003, 4, 6) for r in R] + [elipsoide((s * .004, 0, 0), (.028, .05, .024), n=2)])
    return o
def crista():
    o = {('cabeca', 'chifre'): junta([lamina([(x, .24, z), (x * 1.3, .25 + l * .6, z - .03), (x * 1.5, .25 + l, z - .09)], (0, .3, 1), .024, .5, 5, .1) for x, z, l in ((0, .02, .14), (.045, -.03, .11), (-.045, -.03, .11), (0, -.075, .13), (0, -.13, .1))])}
    for L, s in LADOS:
        R = [[(.03, .015, -.02), (.06, .012, -.03), (.09, -.005, -.04)], [(.032, -.03, -.02), (.075, -.045, -.034), (.115, -.075, -.048)], [(.032, -.07, -.02), (.07, -.095, -.034), (.1, -.14, -.048)], [(.03, -.11, -.02), (.05, -.14, -.03), (.066, -.18, -.04)]]
        o[('ante' + L, 'asa')] = modifica(leque(R, s, .3, 5, 4), ('SOLIDIFY', dict(thickness=.006))); o[('ante' + L, 'pele')] = junta([cano([(p[0] * s, p[1], p[2]) for p in r], lambda t: .009 * (1 - t) + .0025, 3, 5) for r in R])
    return o
def chifre_dragao():
    H, D = [], []
    for s in (1, -1):
        q = [(s * .07, .235, .02), (s * .14, .3, -.01), (s * .168, .4, -.02), (s * .145, .5, .02), (s * .1, .565, .085)]; H.append(chifre(q, .052, 11, 6, 10)); H.append(chifre([(s * .1, .2, -.05), (s * .165, .235, -.1), (s * .2, .3, -.15)], .028, 6, 4, 8)); f = suave(q, 6)
        for i in (6, 9): D.append(anel(f[i], f[i + 1] - f[i - 1], .0445 - .0015 * (i - 6), .0085, 14, 6))
    return {('cabeca', 'chifre'): junta(H), ('cabeca', 'detalhe'): junta(D)}
def chifre_curvo(): return {(g, 'chifre'): junta([chifre([(s * .08, .235, .035), (s * .142, .3, 0), (s * .17, .385, -.05), (s * .13, .465, -.035)], .039, 9, 6, 9), chifre([(s * .1, .215, -.02), (s * .16, .245, -.05), (s * .19, .3, -.1)], .022, 5, 4, 7)]) for g, s in ((0, 1), (1, -1))}
def carneiro():
    o = {}
    for g, s in ((0, 1), (1, -1)):
        q = []
        for i in range(15): f = i / 14; a = -.5 + f * 4.7; r = .088 - f * .03; q.append((s * (.103 + f * .085), .195 + math.cos(a) * r, -.025 - math.sin(a) * r))
        o[(g, 'chifre')] = chifre(q, .046, 15, 3, 10, .17)
    return o
def asas():
    """Asa de morcego: três dedos com nós, membrana estufada entre eles e garra no pulso."""
    o = {}; ps, om = (.2, .53, 0), (0, .0, 0); F = [[om, (.06, .3, -.012), (.12, .46, -.01), ps], [ps, (.46, .52, .012), (.7, .3, 0)], [ps, (.47, .3, .016), (.63, -.09, 0)], [ps, (.37, .14, .014), (.43, -.33, 0)], [ps, (.22, .08, .012), (.18, -.38, 0)]]
    for g, s in ((0, 1), (1, -1)):
        x = lambda L: [(p[0] * s, p[1], p[2]) for p in L]; M = leque([[ps, (.46, .52, .012), (.7, .3, 0)]] + F[2:], s, .27, 11, 7, .045); M2 = leque([F[4], [ps, (.08, .24, 0), (.0, -.12, 0)]], s, .2, 11, 6, .035)
        o[(g, 'asa')] = junta([M, M2]); no = lambda r: lambda t: r * (1 - .72 * t) * (1 + .35 * G(t - .5, .05) + .3 * G(t, .05))
        B = [cano(x(F[0]), lambda t: .037 - .012 * t + .006 * G(t - 1, .1), 5, 8)] + [cano(x(q), no(r), 9, 7) for q, r in zip(F[1:], (.026, .0235, .0225, .021))] + [elipsoide((s * .2, .53, 0), (.036, .034, .032), n=2), cone((s * .2, .55, .005), (s * .1, 1, .25), .13, .021, 7, (s * .03, 0, .03))] + [cone((s * a, b, 0), (s * (a - .2), b - .53, 0), .04, .009, 5) for a, b in ((.7, .3), (.63, -.09), (.43, -.33), (.18, -.38))]
        o[(g, 'chifre')] = junta(B)
    return o
def escamas():
    o = {('peito', 'chifre'): junta([lamina([(0, .215 - i * .068, -.095), (0, .23 - i * .068, -.135), (0, .215 - i * .068, -.175 + i * .008)], (0, 1, 0), .034 - .003 * i, .6, 4, .1) for i in range(5)])}
    for L, s in LADOS: o[('ante' + L, 'chifre')] = junta([lamina([(s * .02, -.01 - i * .045, -.04), (s * .026, .004 - i * .045, -.078), (s * .028, .012 - i * .045, -.112 + i * .012)], (0, 1, 0), .02, .7, 3, .1) for i in range(3)])
    return o
def pe():
    o = {}
    for L, s in LADOS:
        T_ = [elipsoide((-s * .026, -.043, .128), (.0175, .0155, .026), n=1)] + [elipsoide((s * (.002 + .0155 * i), -.045 - .001 * i, .13 - .007 * i), (.0098, .0115, .0195), n=1) for i in range(4)]; o[('pe' + L, 'pele')] = junta([sola(-.007, -.004, 0, 7, -.058), *T_])
    return o
def garras():
    o = {}
    for L, s in LADOS:
        Q, H = [sola(.002, 0, 0, 5, -.06)], []
        for x, z, a in ((-.036, .098, -.22), (0, .112, 0), (.036, .098, .22)):
            d = V((math.sin(a), 0, math.cos(a))); p = V((x, -.036, z - .035)); Q += [cano([p, p + d * .03 + V((0, .008, 0)), p + d * .058 + V((0, -.006, 0))], lambda t: .0235 - .003 * t, 3, 8)]; H.append(cano([p + d * .05 + V((0, .002, 0)), p + d * .085 + V((0, -.002, 0)), p + d * .112 + V((0, -.028, 0))], lambda t: .0155 * (1 - t) ** .8 + .001, 4, 6))
        H.append(cone((0, -.038, -.06), (0, -.2, -1), .055, .0155, 6)); o[('pe' + L, 'pele')] = junta(Q); o[('pe' + L, 'chifre')] = junta(H)
    return o
def inseto():
    """Andarilho: carapaça em placas, olhos de vidro facetados, pinças na boca e esporões."""
    E = elipsoide; C_ = [E((0, .165, -.012), (.146, .138, .16), n=3), E((0, .085, .08), (.066, .052, .062), n=2)] + [torno([(.0, .1 - .03 * i), (.012, .098 - .03 * i), (.02, .08 - .03 * i)], 14, (0, .285 - .0 * i + .012 * i, -.02)) for i in range(2)]
    for s in (1, -1): C_ += [cano([(s * .045, .075, .125), (s * .05, .045, .155), (s * .02, .03, .175)], lambda t: .017 * (1 - t) + .003, 3, 6), anel((s * .108, .165, .068), (s * .87, 0, .5), .064, .0125, 18, 6)]
    o = {('cabeca', 'pele'): junta(C_), ('cabeca', 'olho'): quina(junta([E((s * .108, .165, .07), (.05, .072, .066), n=2) for s in (1, -1)]), 5)}
    for L, s in LADOS:
        g = lambda p, a, y: V((s * .01 + p.x, p.y, p.z)); c = Torno([(.075, .02), (.055, .058), (.02, .08), (-.03, .084)], extra=g); d = Torno([(.0, .074), (-.05, .074), (-.09, .066)], extra=g); m = s * FORA
        o[('braco' + L, 'pele')] = junta([folha(c, [(-PI, .073), (PI, .073), (PI, 0), (m + 1, -.012), (m, -.032), (m - 1, -.012), (-PI, 0)] if s > 0 else [(-PI, .073), (PI, .073), (PI, 0), (m + 1, -.012), (m, -.032), (m - 1, -.012), (-PI, 0)], esp=.009, passo=.4), folha(d, [(m - 1.4, -.01), (m + 1.4, -.01), (m + 1, -.06), (m, -.084), (m - 1, -.06)], esp=.009, passo=.36)])
        o[('ante' + L, 'pele')] = junta([lamina([(s * .012, .012 - i * .05, -.036), (s * .02, .0 - i * .05, -.066), (s * .02, -.05 - i * .05, -.074 + .006 * i)], (1, 0, 0), .032 - .004 * i, .5, 4, .25) for i in range(3)])
        k = Torno([(.075, .068, .078), (.0, .08, .092), (-.08, .078, .088), (-.17, .062, .076)], extra=lambda p, a, y: p + V((0, 0, .012 * G(a, .2)))); o[('canela' + L, 'pele')] = junta([folha(k, [(-1, .02), (0, .072), (1, .02), (.85, -.05), (0, -.075), (-.85, -.05)], esp=.01, passo=.3), folha(k, [(-.95, -.05), (.95, -.05), (.7, -.12), (0, -.165), (-.7, -.12)], d=-.006, esp=.01, passo=.3)])
        o[('canela' + L, 'chifre')] = junta([cone((0, -.02 - .06 * i, -.06), (0, .45, -1), .1 - .025 * i, .0195 - .003 * i, 6, (0, .02, 0)) for i in range(2)])
    return o
CORPOS = {'traco.' + k: f for k, f in dict(pe=pe, garras=garras, orelhaLonga=orelha(.2, .1, .046), orelhaMedia=orelha(.13, .055, .046), barbatana=barbatana, crista=crista, chifreDragao=chifre_dragao, chifreCurvo=chifre_curvo, carneiro=carneiro, asas=asas, escamas=escamas, inseto=inseto).items()}

"""Corpo, armaduras, roupas, botas, acessórios e as cabeças de classe, modelados direto no Blender.
Cada função devolve {(junta, material): objeto} no espaço da junta; número no lugar da junta = grupo da própria peça (o site gira ou anima esse grupo)."""
from moldes import *
import moldes
def usa(g):
    globals()['_g'] = g; globals().update({k: getattr(moldes, k) for k in ('bpy', 'bmesh', 'P', 'objeto', 'modifica', 'junta', 'esculpe', 'mecha', 'elipsoide', 'funde')})
LADOS = (('E', 1), ('D', -1)); FORA = PI / 2

# ── O corpo por baixo ─────────────────────────────────────
def rugas(amp, fy=60, fa=2, sem=0, onde=None):
    """Vincos de pano que correm na diagonal; onde(a, y) diz onde aparecem."""
    def f(p, a, y): return p + rad(p) * amp * (1 - 2 * abs(math.sin(y * fy + math.sin(a) * fa + 2.2 * nz(math.sin(a) * 1.3, y * 9, sem + math.cos(a)))) ** .7) * (onde(a, y) if onde else 1)
    return f
def tronco(f=0, extra=None):
    Q = [(-.1, .124, .09, .086), (-.06, .14, .1, .095), (0, .157, .112, .102), (.06, .17, .121, .108), (.115, .172, .117, .108), (.165, .16, .1, .1), (.205, .128, .08, .084), (.235, .088, .064, .068), (.27, .066, .057, .06)]
    return Torno([(y, x + f, a + f, b + f) for y, x, a, b in Q], 2.5, extra)
def cintura(f=0, extra=None): return Torno([(-.07, .14 + f, .112 + f, .11 + f), (-.02, .137 + f, .109 + f, .108 + f), (.05, .125 + f, .098 + f, .096 + f), (.12, .13 + f, .098 + f, .092 + f), (.17, .134 + f, .1 + f, .094 + f)], 2.2, extra)
def bacia(f=0): return tecido(Torno([(.09, .11, .085, .085), (.07, .13 + f, .1 + f, .1 + f), (.01, .138 + f, .1 + f, .11 + f), (-.05, .134 + f, .098 + f, .112 + f), (-.085, .1, .08, .09), (-.095, .05, .04, .05)], 2.3), .09, -.095, 8, 24, fecha=True)
def corpo():
    o = {('cabeca', 'sombra'): _g['vulto'](), ('peito', 'pano2'): tecido(tronco(0, rugas(.004, 38, 1.5, 3)), .262, -.1, 13, 30, fecha=True), ('cintura', 'pano2'): tecido(cintura(0, rugas(.004, 55, 1, 5)), .17, -.07, 8, 26, fecha=True), ('quadril', 'pano2'): bacia()}
    o[('peito', 'pele')] = tecido(Torno([(.2, .075), (.24, .062), (.3, .055), (.33, .05)]), .33, .2, 4, 14, fecha=True)
    for L, s in LADOS:
        B = Torno([(.055, .02), (.04, .045), (.01, .062, .062, .064, s * .004), (-.035, .064, .063, .066, s * .006), (-.075, .055, .06, .058, s * .002), (-.12, .051, .062, .054), (-.165, .044, .05, .05), (-.2, .042, .044, .046), (-.225, .022)])
        A = Torno([(.03, .024), (.012, .044, .042, .05), (-.03, .051, .05, .05, s * .004), (-.07, .049, .047, .048, s * .003), (-.12, .04, .038, .038), (-.16, .034, .032, .032), (-.195, .032)])
        X = Torno([(.05, .035), (.02, .07, .072, .076), (-.04, .079, .08, .082), (-.1, .074, .078, .074), (-.16, .064, .068, .062), (-.205, .056, .06, .056), (-.24, .052, .056, .054), (-.27, .025)])
        K_ = Torno([(.045, .025), (.02, .05, .056, .048), (-.01, .053, .057, .052), (-.05, .053, .05, .062), (-.09, .053, .05, .066), (-.14, .044, .044, .05), (-.19, .036, .036, .04), (-.24, .035, .036, .042)])
        for n, c, a, b in (('braco', B, .055, -.225), ('ante', A, .03, -.195), ('coxa', X, .05, -.27), ('canela', K_, .045, -.24)): o[(n + L, 'pele')] = tecido(c, a, b, 13, 18, fecha=True)
        o[('mao' + L, 'pele')] = _g['mao'](s)
    return o

# ── Partes que se repetem ─────────────────────────────────
def cinto(y=-.02, fivela=True, larg=.0245):
    c = cintura(.007); a = [(k * 2 * PI / 8 + .4, y) for k in range(8)]; r = {('cintura', 'couro'): [volta(c, y, larg, .012, 0, 26)], ('cintura', 'detalhe'): [cravos(c, a, .0085, .011)]}
    if fivela:
        r[('cintura', 'couro')] += [fita([c.em_(.3, y, .014), c.em_(.42, y - .012, .024), c.em_(.52, y - .07, .02), c.em_(.55, y - .125, .022)], [c.n_(.4, y)] * 4, lambda t: .0165 * (1 - .25 * t), .007)]
        r[('cintura', 'detalhe')] += [caixilho(c.em_(0, y, .014), .033, .031, .0085), cravo(c.em_(.54, y - .115, .028), c.n_(.5, y), .009)]
    return {k: junta(v) for k, v in r.items()}
def bolsa(x, z, giro, w=.08, h=.085):
    """Bolsinha estufada com aba e botão, presa no cinto."""
    from mathutils import Matrix
    M = Matrix.Translation(V((x, -.078, z))) @ Matrix.Rotation(giro, 4, 'Y'); q = lambda *p: M @ V(p); c = []; an = []
    for y, k in ((-.047, .55), (-.04, .86), (-.015, 1.05), (.012, 1), (.036, .82)): an.append([q(w * .5 * k * sx, y, .026 * k * sz + .003) for sx, sz in ((1, .3), (.75, 1), (0, 1.25), (-.75, 1), (-1, .3), (-.9, -.7), (.9, -.7))])
    c.append(loft(an)); A = []
    for y, z_, k in ((.042, -.022, .9), (.05, .008, .95), (.038, .034, 1), (.012, .042, .92), (-.008, .041, .55)): A.append([q(w * .53 * k * a, y + d, z_ + d * 1.2) for a, d in ((-1, 0), (-.5, .004), (0, .005), (.5, .004), (1, 0), (1, -.007), (0, -.006), (-1, -.007))])
    return {('cintura', 'couro'): junta(c + [loft(A)]), ('cintura', 'detalhe'): cravo(q(0, .004, .048), M.to_3x3() @ V((0, 0, 1)), .0125)}
def giro_ombro(s, ang, dx, dy, dz=0):
    c, k = math.cos(ang * s), math.sin(ang * s); return lambda p, a, y: V((s * dx + p.x * c + p.y * k, dy - p.x * k + p.y * c, dz + p.z))
def ombreira(s, r=.1, laminas=2, ang=.3, mat='metal', crista=True, chato=1, friso_=.0085, dx=.014, dy=.012, esp=.01):
    """Ombreira: concha e lâminas que se sobrepõem, cada uma com a borda batida."""
    M, D = [], []; g = giro_ombro(s, ang, dx, dy)
    c = Torno([(.084, .0015), (.077, .04), (.056, .072), (.026, .094), (-.008, .102), (-.03, .104)], extra=lambda p, a, y: g(V((p.x * r / .1, p.y * chato, p.z * r / .1)) + (rad(p) * .007 * G(math.remainder(a - s * FORA, 2 * PI), .16) if crista else V((0, 0, 0))), a, y), meio=(s * dx, -.03, 0))
    M.append(folha(c, [(-PI, .084), (PI, .084), (PI, -.012), (s * FORA + 1.2 * s, -.02), (s * FORA, -.03), (s * FORA - 1.2 * s, -.02), (-PI, -.012)] if s > 0 else [(-PI, .084), (PI, .084), (PI, -.012), (s * FORA + 1.2, -.02), (s * FORA, -.03), (s * FORA - 1.2, -.02), (-PI, -.012)][:], esp=esp, passo=.34))
    D.append(moldura(c, [(s * FORA + u, -.03 + .012 * min(1, abs(u) / 1.2) + .004) for u in (-1.9, -1.2, -.6, 0, .6, 1.2, 1.9)], friso_, friso_ * .85, 0, n=3))
    for k in range(laminas):
        e = giro_ombro(s, ang * (1 - .28 * (k + 1)), dx + .003 * k, dy - .036 * (k + 1)); R = (r - .006 * (k + 1)) / .1; q = Torno([(.02, .09), (-.01, .098), (-.045, .099)], extra=lambda p, a, y, e=e, R=R: e(V((p.x * R, p.y, p.z * R)) + (rad(p) * .006 * G(math.remainder(a - s * FORA, 2 * PI), .16) if crista else V((0, 0, 0))), a, y), meio=(s * dx, -.05, 0))
        A = 1.75 - .12 * k; m = s * FORA; M.append(folha(q, [(m - A, .012), (m + A, .012), (m + A * .92, -.026), (m + .8, -.034), (m, -.044), (m - .8, -.034), (m - A * .92, -.026)], esp=esp * .9, passo=.34))
        D.append(moldura(q, [(m - A * .92, -.023), (m - .8, -.031), (m, -.041), (m + .8, -.031), (m + A * .92, -.023)], friso_ * .8, friso_ * .75, 0, n=3)); D.append(cravos(q, [(m - 1.15, -.012), (m + 1.15, -.012)], .0085))
    return junta(M), junta(D), c
def bracal(L, s, mat):
    c = Torno([(-.012, .078, .078, .082), (-.035, .07), (-.08, .063), (-.13, .055), (-.165, .054), (-.178, .06)], extra=lambda p, a, y: p + rad(p) * .008 * G(math.remainder(a - s * FORA, 2 * PI), .2)); o = {}; m = s * FORA
    topo = lambda a: -.03 + .024 * G(math.remainder(a - m, 2 * PI), .7); L1 = [(-PI + k * PI / 6, topo(-PI + k * PI / 6)) for k in range(13)]
    o[('ante' + L, mat)] = [folha(c, L1 + [(PI, -.172), (-PI, -.172)], esp=.01, passo=.4)]; D = [moldura(c, L1[:-1], .0085, .008, 0, True, 2), volta(c, -.168, .0085, .008, 0, 18)]
    if mat == 'metal':
        o[('ante' + L, mat)] += [torno([(0, .004), (.004, .046), (.016, .042), (.028, .026), (.04, .004)] if s > 0 else [(0, .004), (-.004, .046), (-.016, .042), (-.028, .026), (-.04, .004)], 9, (s * .044, .004, -.012), 'x')]; D += [cravo((s * .082, .004, -.012), (s, 0, 0), .014)]
        o[('mao' + L, 'metal')] = junta([bloco((s * .03, -.012, 0), (.045, .05, .092), .012, (0, 0, s * .3)), bloco((s * .046, -.044, 0), (.02, .044, .09), .008), torno([(.012, .046), (-.004, .05), (-.02, .043)], 10)])
    else:
        o[('ante' + L, mat)] += [volta(c, y, .0085, .007, 0, 16) for y in (-.075, -.12)]; D += [caixilho(c.em_(m, y, .006), .013, .014, .005, (s, 0, 0)) for y in (-.075, -.12)]
    o[('ante' + L, 'detalhe')] = junta(D); o[('ante' + L, mat)] = junta(o[('ante' + L, mat)]); return o
def manga(L, s, mat, comp=-.13, bufo=.016, sem=0):
    """Manga curta de pano, com franzido no ombro e barra."""
    c = Torno([(.062, .02), (.05, .05), (.015, .072 + bufo * .4), (-.04, .072 + bufo), (-.09, .069 + bufo * .8), (comp, .062), (comp - .02, .066)], extra=rugas(.0055, 22, 2.5, sem + s)); return {('braco' + L, mat): junta([tecido(c, .062, comp - .02, 9, 20), volta(c, comp - .006, .008, .006, 0, 16)])}
def faixa_peito(c, s, larg=.018, alt=.01, d=.002, tras=True, ini=(.95, .2), fim=(-1.25, -.085)):
    """Tira que cruza o peito do ombro ao quadril, na frente e nas costas."""
    f = [(s * a, y) for a, y in ((ini[0], ini[1]), (.55, .125), (0, .045), (-.65, -.035), fim)]; r = [moldura(c, f, larg, alt, d, n=4)]
    if tras: r.append(moldura(c, [(s * (PI - a), y) for a, y in ((ini[0], ini[1]), (.55, .125), (0, .045), (-.65, -.035), (fim[0], fim[1]))], larg, alt, d, n=4)); r.append(moldura(c, [(s * a, ini[1] + .002) for a in (.93, FORA, PI - .93)], larg, alt, d, n=4))
    return r

# ── Peito ─────────────────────────────────────────────────
def gibao():
    """Gibão acolchoado: gomos na vertical, gola alta, carreira de fechos e aba curta."""
    gomo = lambda k, n: lambda p, a, y: p + rad(p) * k * (abs(math.cos(a * n / 2)) ** .55 - .45); t = tronco(.013, gomo(.012, 18)); w = cintura(.012, gomo(.012, 18)); ab = Torno([(.075, .136, .11), (.0, .158, .132), (-.09, .186, .16), (-.16, .2, .174)], extra=gomo(.014, 18))
    o = {('peito', 'pano'): junta([tecido(t, .225, -.1, 11, 72)] + [volta(t, y, .006, .004, -.003, 48) for y in (.0,)]), ('cintura', 'pano'): tecido(w, .165, -.04, 5, 64), ('quadril', 'pano'): tecido(ab, .075, -.155, 6, 72, .13, 2 * PI - .13, .01)}
    g = Torno([(.2, .105, .09, .096), (.235, .085, .074, .078), (.285, .092, .082, .084)]); o[('peito', 'pano2')] = junta([tecido(g, .285, .2, 4, 22, barra=.012), moldura(t, [(0, .195), (0, .1), (0, 0), (0, -.09)], .02, .008, .004, n=3)]); D = [volta(g, .282, .008, .007, 0, 20)]
    for y in (.16, .105, .05, -.005, -.06): D += [moldura(t, [(-.2, y), (0, y + .004), (.2, y)], .0065, .007, .009, n=2), cravo(t.em_(.21, y, .006), t.n_(.2, y), .0125)]
    o[('peito', 'detalhe')] = junta(D)
    for L, s in LADOS: o = liga(o, manga(L, s, 'pano2', -.13, .02, 4))
    return liga(o, cinto())
def couro():
    """Peitoral de couro fervido: placas costuradas, cadarço na frente, faixa cruzada e ombreira de um lado só."""
    cor = lambda a, v: .004 * G(abs(a) - .72, .1) + .003 * G(v + .01, .012); t = tronco(.014); sob = tronco(.005, rugas(.003, 40, 2, 1)); F = [(.13, .165), (.16, .1), (.17, 0), (.15, -.095)]
    M = F + [(.8, -.085), (FORA, -.07), (2.3, -.085), (PI, -.09), (PI, .2), (2.2, .205), (1.95, .1), (FORA, .05), (1.2, .1), (.95, .2), (.5, .185)]; pl = [folha(t, m, d=0, esp=.013, passo=.32, marca=cor) for m in (M, [(-a, y) for a, y in M])]
    D = [cravos(t, [(s * a, y) for s in (1, -1) for a, y in ((.21, .15), (.23, .09), (.24, .03), (.23, -.03), (.21, -.08), (.62, .172), (1.02, .185), (1.35, .055), (1.8, .055))], .0085)]
    C_ = [cano([t.em_(s * .2, y, .006), t.em_(0, y - .016, .016), t.em_(-s * .2, y - .032, .006)], .0058, 3, 5) for s in (1, -1) for y in (.145, .09, .035, -.02)] + [moldura(t, [(s * a, y) for a, y in ((.42, -.08), (.5, .02), (.78, .09), (1.05, .17))], .0065, .006, .001, n=3) for s in (1, -1)]
    o = {('peito', 'couro'): junta(pl + C_), ('peito', 'pano'): junta([tecido(sob, .225, -.1, 9, 26), volta(sob, .212, .015, .014, .004, 22, lambda a: -.018 * math.cos(a))]), ('peito', 'pano2'): junta(faixa_peito(tronco(.026), 1, .023, .011)), ('peito', 'detalhe'): junta(D + [caixilho(tronco(.026).em_(.28, .085, .012), .031, .024, .008, (.3, 0, 1), (-.45, 1, 0))])}
    a, b, _ = ombreira(1, .1, 2, .3, 'couro', False, .9, .0075); o[('bracoE', 'couro')] = a; o[('bracoE', 'detalhe')] = b
    for L, s in LADOS: o = liga(o, bracal(L, s, 'couro'), manga(L, s, 'pano', -.12, .008 if s > 0 else .014, 2))
    return liga(o, cinto(), bolsa(.128, .066, 1.05), bolsa(-.142, .012, -1.45))
def couraca():
    """Couraça de placas: peito em quilha, gola, faldas em lâminas e ombreiras grandes."""
    bojo = lambda p, a, y: p + rad(p) * (.013 * G(a, .13) * sobe(y, -.11, 0) + .015 * G(abs(a) - .52, .38) * G(y - .1, .07) - .005 * G(y - .01 - .05 * abs(a), .012) * sobe(1.3 - abs(a), 0, .3)); t = tronco(.017, bojo)
    topo = [(-PI, .21), (-2.25, .212), (-1.98, .11), (-FORA, .05), (-1.18, .1), (-.98, .2), (-.5, .195), (0, .165), (.5, .195), (.98, .2), (1.18, .1), (FORA, .05), (1.98, .11), (2.25, .212), (PI, .21)]
    o = {('peito', 'metal'): [folha(t, topo + [(PI, -.085), (FORA, -.07), (.6, -.082), (0, -.105), (-.6, -.082), (-FORA, -.07), (-PI, -.085)], esp=.013, passo=.27)]}
    D = [moldura(t, topo[5:10], .0115, .01, 0, n=4), moldura(t, [(-FORA, -.065), (-.6, -.077), (0, -.1), (.6, -.077), (FORA, -.065)], .0085, .008, 0, n=4)] + [moldura(t, [(s * a, y) for a, y in ((.98, .2), (1.18, .105), (FORA, .055), (1.98, .115), (2.25, .212))], .0085, .008, 0, n=3) for s in (1, -1)]
    for k in range(8): g = k * PI / 4 + PI / 8 * 0; l = .058 if k % 2 == 0 else .038; p = t.em_(0, .085, .004); e = V((math.sin(g), math.cos(g), 0)); D.append(lamina([p + e * .008, p + e * l * .55 + V((0, 0, .006 - .012 * abs(e.x))), p + e * l + V((0, 0, -.004 - .02 * abs(e.x)))], V((0, 0, 1)).cross(e), .0125, .5, 3, .3))
    D += [torno([(0, .024), (.01, .021), (.017, .012), (.019, .002)], 8, t.em_(0, .085, .002), 'z')]; g = Torno([(.195, .118, .1, .106), (.225, .094, .082, .086), (.285, .1, .09, .092)]); o[('peito', 'metal')].append(folha(g, [(-PI, .275), (0, .262), (PI, .275), (PI, .195), (0, .18), (-PI, .195)], esp=.011, passo=.4)); D.append(volta(g, .276, .009, .008, 0, 22, lambda a: -.012 * G(math.remainder(a, 2 * PI), .8)))
    o[('peito', 'metal')] = junta(o[('peito', 'metal')]); o[('peito', 'detalhe')] = junta(D); FL = []; FD = []
    for k in range(3): c = Torno([(.03, .136 + .003 * k, .108 + .003 * k), (-.02, .149 + .004 * k, .121 + .004 * k)], 2.2, lambda p, a, y, k=k: p + V((0, .095 - .038 * k, 0)) + rad(p) * .007 * G(a, .12), (0, .05, 0)); FL.append(folha(c, [(-PI, .02), (PI, .02), (PI, -.018), (0, -.026), (-PI, -.018)], esp=.01, passo=.42)); FD.append(cravos(c, [(s * a, -.002) for s in (1, -1) for a in (.6, 1.25)], .0085))
    o[('cintura', 'metal')] = junta(FL); o[('cintura', 'detalhe')] = junta(FD)
    for L, s in LADOS: a, b, _ = ombreira(s, .112, 2, .34, chato=1.02, friso_=.0105); o[('braco' + L, 'metal')] = a; o[('braco' + L, 'detalhe')] = b; o = liga(o, bracal(L, s, 'metal'))
    return liga(o, cinto(-.035))
def tunica():
    """Túnica trespassada, estola com barra de ouro, mangas em sino e pingente."""
    t = tronco(.012, rugas(.0045, 20, 4, 6)); e = tronco(.018); w = cintura(.012, rugas(.005, 34, 2, 8)); o = {('peito', 'pano'): tecido(t, .23, -.1, 11, 30), ('cintura', 'pano'): tecido(w, .165, -.05, 6, 28)}; E, D = [], []
    for s in (1, -1):
        E.append(folha(e, [(s * a, y) for a, y in ((.62, .212), (.3, .1), (.16, -.02), (.14, -.1), (.42, -.1), (.46, 0), (.66, .1), (.98, .2))], esp=.01, passo=.3, quina=0)); D += [moldura(e, [(s * a, y) for a, y in L], .0065, .006, .001, n=3) for L in (((.62, .212), (.3, .1), (.16, -.02), (.14, -.1)), ((.98, .2), (.66, .1), (.46, 0), (.42, -.1)))]
        E.append(folha(e, [(s * a, y) for a, y in ((PI - .55, .215), (PI - .25, .1), (PI - .2, -.1), (PI - .5, -.1), (PI - .6, .1), (PI - .95, .2))], esp=.009, passo=.34, quina=0))
    g = Torno([(.195, .112, .092, .098), (.23, .088, .076, .08), (.27, .09, .08, .082)]); E.append(tecido(g, .27, .195, 3, 22, barra=.012)); p = e.em_(0, .085, .012)
    D += [volta(g, .267, .0075, .007, 0, 20), torno([(0, .036), (.007, .036), (.012, .028), (.013, .004)], 12, p, 'z')] + [cano([e.em_(s * .5, .2, .012), e.em_(s * .22, .14, .014), p + V((s * .02, .024, .006))], .0055, 3, 5) for s in (1, -1)]
    o[('peito', 'pano2')] = junta(E); o[('peito', 'detalhe')] = junta(D); o[('peito', 'brilho')] = gema(tuple(p + V((0, 0, .013))), .019, 1.15)
    for L, s in LADOS:
        m = Torno([(.035, .05), (.0, .062), (-.05, .07), (-.1, .088, .086, .1), (-.15, .107, .098, .13), (-.185, .117, .104, .15)], extra=lambda p, a, y, s=s: p + rad(p) * .013 * sobe(-y, .02, .15) * math.cos(a * 6 + s + 2 * nz(math.sin(a), y * 5, s)) - V((0, .035 * sobe(-math.cos(a), 0, 1) * sobe(-y, .06, .18), 0)))
        o[('ante' + L, 'pano')] = tecido(m, .035, -.18, 9, 30, barra=.01); o[('ante' + L, 'detalhe')] = volta(m, -.172, .0105, .009, .001, 30); o[('ante' + L, 'pano2')] = tecido(Torno([(-.09, .058), (-.17, .046)]), -.09, -.17, 3, 14); o = liga(o, manga(L, s, 'pano', -.165, .012, 9))
    c = cintura(.016); q = lambda x: [c.em_(x, -.03, .012), c.em_(x + .06, -.09, .04), c.em_(x + .02, -.17, .052), c.em_(x + .05, -.24, .06)]
    o = liga(o, {('cintura', 'couro'): junta([volta(c, -.012, .017, .011, 0, 26), volta(c, -.042, .015, .01, 0, 26, lambda a: .006 * math.sin(a * 2))]), ('cintura', 'detalhe'): junta([torno([(0, .026), (.01, .024), (.016, .01)], 8, c.em_(.3, -.027, .006), 'z')] + [cano(q(x), .0068, 4, 5) for x in (.24, .4)] + [torno([(-.05, .014), (-.044, .02), (-.01, .015), (0, .006)], 7, q(x)[-1]) for x in (.24, .4)])}); return o
def arnes():
    """Arnês de guerra: tiras cruzadas com rebites, disco no peito, cinturão largo e ombreiras com chifres."""
    t = tronco(.006); C_ = faixa_peito(t, 1, .023, .013) + faixa_peito(t, -1, .023, .013, .006); C_.append(volta(t, -.05, .02, .012, 0, 28)); A = [(.85, .18), (.62, .137), (.3, .09), (-.35, .005), (-.7, -.038)]
    p = t.em_(0, .045, .012); M = [torno([(0, .056), (.01, .054), (.016, .044), (.013, .038), (.024, .024), (.03, .004)], 14, p, 'z')]; o = {('peito', 'couro'): junta(C_), ('peito', 'metal'): junta(M), ('peito', 'detalhe'): junta([cravos(t, [(s * a, y) for s in (1, -1) for a, y in A], .0095, .016), anel(p + V((0, 0, .008)), (0, 0, 1), .052, .0065, 18, 5)] + [cravos(t, [(s * a, -.05) for s in (1, -1) for a in (.3, .9)], .0095, .011)])}
    w = cintura(.007); o[('cintura', 'couro')] = junta([tecido(cintura(.01), .1, -.045, 4, 28, barra=.012), volta(w, .098, .009, .012, 0, 24), volta(w, -.045, .009, .012, 0, 24), fita([w.em_(a, .028, .008) for a in (-.4, 0, .4)], [w.n_(a, .028) for a in (-.4, 0, .4)], .02, .009)])
    o[('cintura', 'detalhe')] = junta([caixilho(w.em_(0, .028, .016), .036, .034, .01), cravos(w, [(s * a, y) for s in (1, -1) for a in (.62, 1.0, 1.4, 2.0) for y in (.07, -.012)], .009, .005)])
    for L, s in LADOS:
        a, b, c = ombreira(s, .114, 1, .32, chato=1.08, friso_=.0115); H = []
        for u, y, l, r in ((0, .03, .105, .025), (-.95, .026, .075, .02), (.95, .026, .075, .02)): n = c.n_(s * FORA + u, y); H.append(cone(c.em_(s * FORA + u, y, -.004), n + V((0, .55, 0)), l, r, 7, (s * .004, l * .28, 0)))
        o[('braco' + L, 'metal')] = a; o[('braco' + L, 'detalhe')] = junta([b] + H); o[('braco' + L, 'couro')] = junta([volta(Torno([(-.16, .053), (-.12, .062)]), -.13, .014, .009, 0, 14)]); o = liga(o, bracal(L, s, 'metal'))
    return o
def rolo(y, r, e, incl=0, sem=0, achata=.92, n=30, m=9, c=(0, 0)):
    """Volta grossa de pano torcido em torno do pescoço."""
    an = []
    for i in range(n):
        a = 2 * PI * i / n; f = V((math.sin(a), 0, math.cos(a) * achata)); R_ = e * (1 + .18 * nz(math.sin(a) * 2, math.cos(a) * 2, sem)); o = V((c[0], y - incl * math.cos(a) + .008 * nz(math.sin(a) * 1.5, math.cos(a) * 1.5, sem + 5), c[1])) + f * r
        an.append([o + (f * math.cos(b) + V((0, 1, 0)) * math.sin(b)) * R_ * (1 - .2 * abs(math.sin(b * 1.5 + a * 2.5 + sem)) ** 4) for b in (2 * PI * k / m for k in range(m))])
    vs = [p for q in an for p in q]; return malha(vs, [(i * m + k, i * m + (k + 1) % m, (i + 1) % n * m + (k + 1) % m, (i + 1) % n * m + k) for i in range(n) for k in range(m)])
def rasgado(fundo=.09, n=7, sem=0): return lambda a: fundo * (abs(math.sin(a * n / 2 + 1.3 * nz(math.sin(a) * 2, math.cos(a) * 2, sem))) ** .7 * .75 + .35 * nz(a * 5, sem, 3))
def xale():
    """Xale do viajante: camadas de pano com a ponta desfiada, faixa a tiracolo e tiras no antebraço."""
    x = Torno([(.3, .08), (.27, .13, .115), (.225, .195, .16), (.15, .235, .178), (.06, .243, .185), (-.05, .24, .187)], extra=lambda p, a, y: p + rad(p) * .015 * sobe(-y, -.28, -.05) * math.cos(a * 7 + 2.4 * nz(math.sin(a) * 1.4, y * 6, 4) + y * 14)); x2 = Torno([(.3, .083), (.265, .14, .125), (.215, .208, .175), (.15, .25, .195), (.1, .258, .2)], extra=lambda p, a, y: p + rad(p) * .012 * math.cos(a * 6 + 1 + 2 * nz(math.sin(a), y * 5, 9)))
    o = {('peito', 'pano2'): tecido(tronco(.004, rugas(.004, 36, 2, 2)), .24, -.1, 8, 26), ('peito', 'pano'): junta([tecido(x, .27, -.045, 8, 48, borda=rasgado(.08, 9, 2)), tecido(x2, .3, .125, 5, 44, borda=rasgado(.045, 8, 6)), rolo(.265, .108, .036, .02, 1), rolo(.232, .132, .034, .03, 7)])}
    f = Torno([(.3, .1), (.27, .148, .13), (.225, .215, .176), (.15, .254, .196), (.06, .26, .204), (-.05, .255, .205), (-.12, .2, .17)]); o[('peito', 'couro')] = junta(faixa_peito(f, 1, .017, .01, .002, True, (.62, .23), (-1.0, -.05))); o[('peito', 'detalhe')] = caixilho(f.em_(.25, .09, .012), .026, .022, .0075, (.25, 0, 1), (-.5, 1, 0))
    for L, s in LADOS:
        a = Torno([(.02, .05), (-.04, .056), (-.12, .046), (-.18, .038)]); o[('ante' + L, 'pano')] = junta([volta(a, y, .0135, .0085, 0, 14, lambda q, i=i: .009 * (-1) ** i * math.sin(q)) for i, y in enumerate((-.035, -.062, -.089, -.116, -.143, -.168))] + [lamina([a.em_(s * FORA, -.05, .006), a.em_(s * FORA, -.09, .03), a.em_(s * FORA + .2, -.15, .028)], (0, 0, 1), .013, .25, 4, .1, 5)])
    return liga(o, cinto(), bolsa(.13, .06, 1.0))

# ── Pernas ────────────────────────────────────────────────
def calcas():
    o = {('quadril', 'pano2'): bacia(.006)}
    for L, s in LADOS:
        j = lambda a, y: .35 + .65 * max(G(y + .23, .07), G(y - .02, .05)); X = Torno([(.06, .04), (.03, .08, .084, .09), (-.04, .087, .09, .095), (-.11, .083, .088, .086), (-.17, .075, .08, .075), (-.22, .067, .071, .068), (-.255, .059), (-.275, .03)], extra=rugas(.0065, 46, 2.5, 3 + s, j))
        C_ = Torno([(.05, .04), (.02, .06, .063, .058), (-.03, .066, .065, .07), (-.09, .069, .064, .078), (-.15, .06, .058, .064), (-.2, .053, .052, .056), (-.235, .05)], extra=rugas(.0065, 52, 2.5, 6 + s, lambda a, y: .3 + .7 * max(G(y, .05), G(y + .2, .06))))
        o[('coxa' + L, 'pano2')] = tecido(X, .06, -.275, 15, 22, fecha=True); o[('canela' + L, 'pano2')] = tecido(C_, .05, -.235, 13, 20, fecha=True)
    return o
def saiote(f=0, amp=.02, n=8, sem=0, abre=0): return Torno([(.08, .132 + f, .107 + f), (.0, .165 + f, .134 + f), (-.1, .186 + f, .156 + f + abre), (-.22, .203 + f, .178 + f + abre), (-.36, .222 + f, .198 + f + abre)], extra=lambda p, a, y: p + rad(p) * amp * sobe(-y, -.06, .2) * (1.3 - 1.6 * abs(math.sin(a * n / 2 + 1.1 * nz(math.sin(a) * 1.5, math.cos(a) * 1.5 + y * 2, sem))) ** .75))
def trapos():
    o = calcas(); a = saiote(.017, .024, 9, 3)
    fr = Torno([(.08, .14, .118), (.0, .155, .138), (-.12, .172, .16), (-.3, .19, .182)], extra=lambda p, q, y: p + V((0, 0, .008 * math.cos(q * 16) * sobe(-y, 0, .2))))
    o[('quadril', 'pano')] = junta([tecido(a, .075, -.335, 9, 46, .62, 2 * PI - .62, .009, borda=rasgado(.13, 9, 2)), tecido(fr, .075, -.25, 7, 10, -.27, .27, .009, borda=rasgado(.07, 16, 5))]); o[('quadril', 'couro')] = volta(Torno([(.09, .137, .112), (.05, .143, .118)]), .066, .016, .012, 0, 26)
    return o
def tira(c, a, y0, y1, w, esp, bico=.03, n=5):
    """Tira solta de couro presa na cintura."""
    an = []
    for i in range(n + 1): t = i / n; y = y0 + (y1 - y0) * t; k = w * (.9 + .15 * t); p, q = c.em_(a, y), c.n_(a, y); l = V((math.cos(a), 0, -math.sin(a))); an.append([p + l * k * x + q * esp * z for x, z in ((-1, 0), (-.8, 1), (.8, 1), (1, 0), (.8, -.6), (-.8, -.6))])
    p, q = c.em_(a, y1 - bico), c.n_(a, y1); l = V((math.cos(a), 0, -math.sin(a))); an.append([p + l * w * .12 * x + q * esp * z * .6 for x, z in ((-1, 0), (-.8, 1), (.8, 1), (1, 0), (.8, -.6), (-.8, -.6))]); return loft(an)
def tiras():
    o = calcas(); c = Torno([(.08, .138, .114), (-.02, .156, .136), (-.12, .176, .156), (-.25, .196, .176)]); d = Torno([(.08, .147, .123), (-.02, .167, .147), (-.12, .188, .168), (-.25, .208, .188)]); P_, C_, D = [], [], []; n = 12
    for i in range(n): a = 2 * PI * (i + .5) / n; P_.append(tira(c, a, .06, -.165 - .025 * math.cos(a), .0385, .006, .034))
    for i in range(n): a = 2 * PI * i / n; y = -.095 - (.055 if i == 0 else 0); C_.append(tira(d, a, .06, y, .0335, .0075, .03)); D += [cravo(d.em_(a, y + .008, .007), d.n_(a, y), .0125), cravo(d.em_(a, y + .055, .007), d.n_(a, y), .0095)]
    C_.append(volta(Torno([(.09, .148, .124), (.04, .155, .132)]), .062, .017, .012, 0, 28)); o[('quadril', 'pano')] = junta(P_); o[('quadril', 'couro')] = junta(C_); o[('quadril', 'detalhe')] = junta(D); return o
def faldas():
    o = calcas(); M, D = [], []; a = saiote(.012, .022, 8, 5); o[('quadril', 'pano')] = junta([tecido(a, .07, -.27, 8, 34, 1.9, 2 * PI - 1.9, .009), tecido(Torno([(.08, .14, .118), (.0, .155, .138), (-.12, .172, .16), (-.3, .19, .182)]), .07, -.24, 5, 8, -.24, .24, .009, borda=lambda q: .05 * abs(q) / .24)])
    c = Torno([(.09, .143, .12), (.03, .163, .144), (-.05, .188, .17), (-.15, .206, .19)])
    for m in (.56, 1.3, 2.05, -.56, -1.3, -2.05):
        for k, (y0, y1, w, d) in enumerate(((-.03, -.118, .285, 0), (.065, -.045, .3, .009))):
            q = [(m - w * .92, y0), (m + w * .92, y0), (m + w, y1 + .03), (m + w * .55, y1 + .004), (m, y1 - .012), (m - w * .55, y1 + .004), (m - w, y1 + .03)]; M.append(folha(c, q, d=d, esp=.009, passo=.3, marca=lambda a, y, m=m: .009 * G(a - m, .1))); D.append(moldura(c, [(a, y + .004) for a, y in q[2:]], .0075, .0075, d, n=2, lados=5))
        D.append(cravos(c, [(m - .17, .04), (m + .17, .04)], .009, .01))
    o[('quadril', 'metal')] = junta(M); o[('quadril', 'detalhe')] = junta(D); o[('quadril', 'couro')] = volta(Torno([(.09, .148, .124), (.04, .155, .132)]), .066, .016, .014, .004, 28); return o
def robe():
    """Robe longo de pregas fundas, aberto na frente, com barra de ouro e pala bordada."""
    c = Torno([(.16, .122, .1), (.08, .137, .115), (-.06, .164, .147), (-.2, .194, .182), (-.34, .23, .218), (-.46, .262, .25)], extra=lambda p, a, y: p + rad(p) * .032 * sobe(-y, -.08, .42) * (1.05 - 2 * abs(math.sin(a * 4.5 + 1.2 * nz(math.sin(a) * 1.4, math.cos(a) * 1.4 + y * 1.2, 2))) ** .8)); A = .2
    fr = Torno([(.12, .125, .108), (.0, .15, .136), (-.2, .19, .184), (-.45, .25, .245)], extra=lambda p, a, y: p + V((0, 0, .008 * math.cos(a * 13) * sobe(-y, 0, .25)))); a_ = [A + (2 * PI - 2 * A) * k / 60 for k in range(61)]; h = [c.em_(a, -.448, .001) for a in a_]
    D = [fita(h, [rad(p) for p in h], .0165, .01, lados=5)] + [fita([c.ponto(a, y) + rad(c.ponto(a, y)) * .002 for y in (.14, .05, -.05, -.15, -.25, -.35, -.45)], [rad(c.ponto(a, y)) for y in (.14, .05, -.05, -.15, -.25, -.35, -.45)], .0125, .009, lados=5) for a in (A, 2 * PI - A)]
    p = fr.em_(0, -.3, .006); D += [lamina([p + V((0, -.05, -.008)), p, p + V((0, .06, -.012))], (1, 0, 0), .02, .4, 4, .5), lamina([p + V((-.038, 0, -.006)), p + V((0, 0, .002)), p + V((.038, 0, -.006))], (0, 1, 0), .012, .5, 4, .5)]
    return {('quadril', 'pano'): tecido(c, .155, -.46, 13, 92, A, 2 * PI - A, .011), ('quadril', 'pano2'): junta([tecido(fr, .12, -.44, 9, 14, -.42, .42, .01)]), ('quadril', 'detalhe'): junta(D)}

# ── Pés e botas ───────────────────────────────────────────
PE = [(-.07, .022, -.03), (-.062, .04, .012), (-.035, .05, .04), (0, .051, .042), (.035, .05, .02), (.068, .053, -.004), (.1, .05, -.017), (.126, .038, -.028), (.138, .018, -.038)]
def sola(k=0, alto=0, de=0, ate=99, baixo=-.056, n=12):
    """Pé em fatias, do calcanhar à ponta. k engorda."""
    an = []
    for i, (z, w, h) in enumerate(PE):
        if i < de or i > ate: continue
        h += alto; m = (h + baixo) / 2; q = (h - baixo) / 2; an.append([V(((w + k) * abs(math.sin(a)) ** .75 * (1 if math.sin(a) > 0 else -1), m + (q + k) * math.copysign(abs(math.cos(a)) ** .7, math.cos(a)) if math.cos(a) > 0 else m - q * abs(math.cos(a)) ** .4, z)) for a in (2 * PI * j / n for j in range(n))])
    return loft(an)
def solado(k=.007): return junta([loft([[V(((w + k) * x, y, z + (z > .1) * k - (z < -.05) * k)) for x, y in ((1, -.05), (1, -.073 + .012 * G(z - .02, .03)), (-1, -.073 + .012 * G(z - .02, .03)), (-1, -.05))] for z, w, h in PE])])
def bota_couro():
    o = {}
    for L, s in LADOS:
        c = Torno([(-.02, .083, .084, .088), (-.06, .077, .076, .082), (-.12, .068, .066, .074), (-.17, .06, .06, .064), (-.215, .057, .062, .06), (-.245, .056, .064, .058)], extra=rugas(.0055, 60, 2.5, s, lambda a, y: .25 + .75 * G(y + .19, .045))); d = Torno([(-.012, .09, .09, .096), (-.05, .096, .094, .102), (-.085, .092, .09, .098)], extra=lambda p, a, y: p + V((0, -.014 * math.cos(a), 0)))
        o[('canela' + L, 'couro')] = junta([tecido(c, -.02, -.245, 11, 20), tecido(d, -.014, -.08, 3, 20, barra=.014), volta(c, -.15, .0105, .0085, 0, 16)]); o[('canela' + L, 'detalhe')] = junta([caixilho(c.em_(s * FORA, -.15, .007), .016, .017, .006, (s, 0, 0))] + [cravo(d.em_(s * FORA + u, -.06), d.n_(s * FORA + u, -.06), .0095) for u in (-.7, 0, .7)])
        f = [(.055, .05, .026), (.056, 0, .05)]; o[('pe' + L, 'couro')] = junta([sola(.003), cano([(-s * .056, -.03, .02), (-s * .045, .012, .04), (0, .03, .046), (s * .045, .012, .04), (s * .056, -.03, .02)], .0085, 3, 6, .6)]); o[('pe' + L, 'escuro')] = solado(); o[('pe' + L, 'detalhe')] = caixilho((s * .054, -.002, .034), .014, .013, .0055, (s, .5, 0))
    return o
def grevas():
    o = {}
    for L, s in LADOS:
        c = Torno([(-.01, .078, .082, .076), (-.06, .074, .076, .08), (-.12, .067, .066, .074), (-.17, .059, .06, .062), (-.215, .06, .064, .064)], extra=lambda p, a, y: p + V((0, 0, .015 * G(a, .22)))); M = [folha(c, [(-PI, -.03), (-1.2, -.025), (0, -.005), (1.2, -.025), (PI, -.03), (PI, -.205), (0, -.215), (-PI, -.205)], esp=.011, passo=.36)]
        k = Torno([(.062, .03, .036, .02), (.04, .064, .074, .04), (.0, .078, .092, .05), (-.035, .074, .084, .05)], extra=lambda p, a, y: p + V((0, 0, .012 * G(a, .2)))); M.append(folha(k, [(-1.5, .02), (-.9, .055), (0, .062), (.9, .055), (1.5, .02), (1.35, -.02), (0, -.036), (-1.35, -.02)], esp=.011, passo=.3)); w = k.em_(s * 1.35, .008, 0)
        M.append(loft([[w + V((s * x, y, z)) for x, y in ((0, -h), (.012, 0), (0, h), (-.008, 0))] for z, h in ((-.05, .03), (-.03, .034), (-.005, .016), (.012, .01))]))
        D = [moldura(k, [(-1.35, -.016), (0, -.032), (1.35, -.016)], .008, .0075, 0, n=5), moldura(c, [(a, -.2) for a in (-2.6, -1.3, 0, 1.3, 2.6)], .008, .0075, 0, n=4), cravo(k.em_(s * 1.3, .008, .004), (s, 0, .2), .013), moldura(c, [(0, -.05), (0, -.12), (0, -.19)], .0065, .006, .002, n=3)]
        o[('canela' + L, 'metal')] = junta(M); o[('canela' + L, 'detalhe')] = junta(D); o[('pe' + L, 'couro')] = sola(0); o[('pe' + L, 'escuro')] = solado()
        S = []
        for i, (a, b, e) in enumerate(((5, 8, .006), (4, 6, .0095), (3, 5, .0125), (0, 3, .012))): S.append(sola(e, 0, a, b, -.04))
        o[('pe' + L, 'metal')] = junta(S); o[('pe' + L, 'detalhe')] = moldes.cravos(Torno([(-.05, .066), (.05, .066)]), [(s * FORA, -.004)], .011)
    return o
def faixas():
    o = {}
    for L, s in LADOS:
        c = Torno([(.0, .073, .073, .076), (-.05, .074, .072, .08), (-.09, .073, .069, .081), (-.14, .066, .063, .07), (-.2, .057, .056, .06), (-.235, .054, .055, .056)]); F = [volta(c, -.03 - i * .0265, .0175, .0095, 0, 16, lambda q, i=i: .012 * (-1) ** i * math.sin(q + .5)) for i in range(8)]
        F.append(lamina([c.em_(s * 1.9, -.05, .006), c.em_(s * 2.1, -.09, .03), c.em_(s * 2.0, -.15, .034), c.em_(s * 2.2, -.2, .03)], (0, 0, 1), .0145, .25, 4, .1, 5)); o[('canela' + L, 'pano')] = junta(F)
    return o

# ── Capa (só os fechos: o pano é animado no site) ─────────
def fechos():
    t = tronco(.022); D = [cano([t.em_(-.72, .2, .012), t.em_(-.3, .165, .02), t.em_(0, .152, .022), t.em_(.3, .165, .02), t.em_(.72, .2, .012)], lambda x: .0085 + .0025 * math.sin(x * 88), 8, 6)]
    for s in (1, -1): p, n = t.em_(s * .8, .205, .008), V((s * .45, .3, .85)).normalized(); D += [anel(p + n * .004, n, .03, .0075, 14, 6), cravo(p, n, .03, .5), cravo(p + n * .01, n, .014)]
    return {('peito', 'detalhe'): junta(D)}

# ── Acessórios ────────────────────────────────────────────
class Campo:
    """Superfície plana e abaulada (escudo): desenha em (x, y)."""
    E = 1; meio = (0, 0, -1)
    def __init__(s, kx=1.6, ky=.35): s.kx, s.ky = kx, ky
    def cru(s, x, y): return V((x, y, .012 - s.kx * x * x - s.ky * y * y))
    def normal(s, x, y): return V((2 * s.kx * x, 2 * s.ky * y, 1)).normalized()
    def __call__(s, x, y, d=0): return s.cru(x, y) + s.normal(x, y) * d
def escudo():
    c = Campo(); f = [(-.172, .19), (-.09, .205), (0, .235), (.09, .205), (.172, .19), (.17, .0), (.145, -.1), (.09, -.2), (0, -.285), (-.09, -.2), (-.145, -.1), (-.17, .0)]; k = lambda q: [(x * q, y * q - .004) for x, y in f]
    quad = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; D = [moldura(c, f + f[:0], .0135, .012, .002, True, 3), moldura(c, [(0, .21), (0, .1), (0, -.1), (0, -.255)], .0115, .01, .012, n=3), moldura(c, [(-.155, .06), (-.08, .062), (0, .063), (.08, .062), (.155, .06)], .0115, .01, .012, n=3)]
    for i in range(8): g = i * PI / 4; l = .1 if i % 2 == 0 else .066; e = V((math.sin(g), math.cos(g), 0)); q = lambda r, z: c(e.x * r, .06 + e.y * r, z); D.append(lamina([q(.03, .016), q(l * .6, .022), q(l, .014)], V((0, 0, 1)).cross(e), .0165, .4, 3, .3))
    D += [torno([(0, .05), (.012, .048), (.03, .034), (.042, .012), (.044, .002)], 14, c(0, .06, .008), 'z')]
    return {(0, 'metal'): junta([folha(c, f, esp=.018, passo=.055)] + [cravo(c(x * .94, y * .94, .006), c.normal(x, y), .011) for x, y in f]), (0, 'pano'): folha(c, k(.87), d=.009, esp=.008, passo=.05, quina=.002), (0, 'detalhe'): junta(D), (0, 'couro'): junta([cano([(-.08, y, -.03), (-.03, y, -.07), (.03, y, -.07), (.08, y, -.03)], .0125, 3, 6, .5) for y in (.05, -.04)]), (0, 'brilho'): gema(tuple(c(0, .06, .05)), .017, 1.2)}
def pena(p, d, l, w, giro): d = V(d).normalized(); r = V((math.cos(giro), 0, math.sin(giro))); r = (r - d * d.dot(r)).normalized(); p = V(p); return malha([p, p + d * l * .15 + r * w, p + d * l * .85 + r * w, p + d * l * 1.05 + r * w * .4, p + d * l, p + d * l * .5 + r * w * .5], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5), (4, 0, 5)], (.5, .5, .5))
def aljava():
    C_ = [torno([(-.19, .02), (-.185, .044), (-.17, .05), (0, .056), (.15, .064), (.178, .068), (.18, .056), (.13, .05)], 14, achata=.82), bloco((0, -.02, .054), (.05, .12, .024), .009)] + [torno([(y - .012, .058), (y - .008, .066), (y + .008, .067), (y + .012, .059)], 14, achata=.82) for y in (-.09, .06)]
    D = [torno([(.158, .064), (.162, .073), (.18, .074), (.186, .064)], 14, achata=.82), torno([(-.2, .012), (-.196, .046), (-.176, .053), (-.168, .049)], 14, achata=.82), caixilho((0, .06, .06), .02, .018, .006), cravo((0, -.015, .066), (0, 0, 1), .011)]; M, F, O = [], [], []; R = random.Random(5)
    for i in range(7):
        a = i * 2 * PI / 6; x, z = (math.cos(a) * .036, math.sin(a) * .028) if i < 6 else (0, 0); h = .3 + R.uniform(-.02, .035); d = V((x * .5, 1, z * .5)).normalized(); p = V((x, .1, z)); q = p + d * h; M.append(cano([p, p + d * h * .5, q], .0065, 1, 5)); (F if i % 2 else O).extend(pena(q - d * .095, d, .082, .029, a + k * 2 * PI / 3) for k in range(3))
    esp = lambda L: modifica(junta(L), ('SOLIDIFY', dict(thickness=.0045))); t = tronco(.03)
    return {(0, 'couro'): junta(C_), (0, 'detalhe'): junta(D), (0, 'madeira'): junta(M), (0, 'pano'): esp(F), (0, 'osso'): esp(O), ('peito', 'couro'): junta(faixa_peito(t, -1, .0165, .01))}
def grimorio():
    o = {}
    for g, s in ((0, 1), (1, -1)):
        o[(g, 'pano2')] = junta([bloco((s * .08, 0, 0), (.16, .016, .212), .005), cano([(s * .002, -.002, -.106), (s * .002, -.002, 0), (s * .002, -.002, .106)], .0125, 1, 8)]); an = []
        for i in range(9): t = i / 8; x = s * (.004 + .142 * t); h = .012 + .026 * math.sin(min(1, t * 1.9) * PI / 2) * (1 - .45 * t); an.append([V((x, .006, -.098)), V((x, h, -.098)), V((x, h, .098)), V((x, .006, .098))])
        o[(g, 'papel')] = junta([loft(an)]); alt = lambda x: .0385 - .012 * (x - .05) / .1; E = [bloco((s * (.04 + .036 * k), .036 - .0028 * i * 0 - .004 * k, z), (.03, .004, .0075), 0) for i, z in enumerate((-.03, -.005, .02, .045, .07)) for k in range(3) if (i, k) not in ((4, 2), (2, 0))]
        o[(g, 'escuro')] = junta(E); o[(g, 'brilho')] = junta([anel((s * .078, .036, -.062), (0, 1, 0), .022, .0042, 12, 4), bloco((s * .078, .036, -.062), (.018, .005, .018), .001, (0, PI / 4, 0))]); o[(g, 'detalhe')] = junta([bloco((s * .148, .0, z), (.034, .023, .034), .006) for z in (-.095, .095)] + [bloco((s * .164, .004, 0), (.014, .02, .04), .004)])
    return o
def mochila():
    c = Torno([(-.14, .07, .06), (-.128, .105, .075), (-.06, .124, .088), (.02, .122, .086), (.1, .11, .078), (.13, .09, .06), (.14, .03, .02)], 3, lambda p, a, y: p + V((0, .08, -.2)) + rad(p) * .005 * nz(a * 1.5, y * 14, 3), (0, .08, -.2)); aba = Torno([(-.0, .128, .096), (.07, .124, .092), (.12, .11, .078), (.146, .08, .055), (.152, .02, .015)], 3, lambda p, a, y: p + V((0, .08, -.202)), (0, .08, -.2))
    C_ = [tecido(c, .14, -.14, 11, 26, fecha=True)]; D = []; N = [folha(aba, [(-PI, .15), (PI, .15), (PI, .055), (PI - .6, .0), (PI - 1.3, .05), (0, .06), (-PI + 1.3, .05), (-PI + .6, .0), (-PI, .055)], esp=.011, passo=.4, quina=.003)]
    for s in (1, -1):
        C_ += [bloco((s * .135, .035, -.2), (.055, .125, .1), .018, seg=2), bloco((s * .137, .09, -.2), (.062, .034, .108), .01), moldura(c, [(PI - s * .5, .1), (PI - s * .5, 0), (PI - s * .5, -.1)], .0125, .008, .008, n=3)]; D += [caixilho(c.em_(PI - s * .5, -.025, .014), .02, .018, .0065, (0, 0, -1)), cravo((s * .169, .085, -.2), (s, 0, 0), .011)]
        t = tronco(.024); C_.append(moldura(t, [(PI - s * .75, .205), (s * 1.6, .205), (s * .72, .185), (s * .72, .08), (s * 1.0, -.03), (s * 1.6, -.075), (PI - s * .9, -.07)] if s > 0 else [(-PI + .75, .205), (-1.6, .205), (-.72, .185), (-.72, .08), (-1.0, -.03), (-1.6, -.075), (-PI + .9, -.07)], .0165, .01, 0, n=4)); D.append(caixilho(t.em_(s * .72, .07, .01), .021, .017, .006, (s * .3, 0, 1)))
    r = cano([(-.15, .265, -.205), (0, .268, -.205), (.15, .265, -.205)], .058, 6, 14, lado=(0, 1, 0), dente=lambda a, t: .04 * math.sin(a * 2 + t * 9)); E = [torno([(0, .05), (s * .004, .044), (s * -.002, .036), (s * .005, .027), (s * -.001, .018), (s * .005, .009), (s * .004, .001)], 14, (s * .15, .265, -.205), 'x') for s in (1, -1)]
    C_ += [torno([(x - .009, .058), (x - .006, .066), (x + .006, .066), (x + .009, .058)], 14, (0, .266, -.205), 'x') for x in (-.085, .085)]
    return {('peito', 'couro'): junta(C_), ('peito', 'pano2'): junta(N), ('peito', 'pano'): junta([r] + E), ('peito', 'detalhe'): junta(D)}
def cachecol(): return {('peito', 'pano'): junta([rolo(.238, .122, .038, .022, 2, .9), rolo(.285, .102, .035, .004, 8, .92), elipsoide((.03, .25, -.128), (.045, .04, .032), .2, 2)])}
def laco():
    L = [elipsoide((0, .17, -.17), (.026, .028, .024), n=2)]
    for s in (1, -1): L.append(cano([(0, .17, -.17), (s * .05, .205, -.178), (s * .1, .2, -.175), (s * .105, .165, -.172), (s * .055, .15, -.176), (0, .168, -.17)], lambda t: .017 + .008 * math.sin(t * PI), 4, 6, .4, (0, 0, 1)))
    return {('cabeca', 'pano'): junta(L)}
def bolsas():
    t = tronco(.03); o = {('peito', 'couro'): junta(faixa_peito(t, 1, .0165, .01)), ('peito', 'detalhe'): caixilho(t.em_(.2, .075, .012), .025, .021, .007, (.2, 0, 1), (-.45, 1, 0))}; return liga(o, bolsa(.138, .045, 1.15, .088, .09), bolsa(-.138, .045, -1.15, .088, .09))

# ── Cabeças de classe ─────────────────────────────────────
def fechado():
    """Elmo de cavaleiro com viseira de bico, respiros, eixo de ouro e penacho comprido."""
    c = K.Casco(rx=.162, zf=.168, zb=.18, H=.2, yc=.15, crista=.012, baixo=((0, 1, 1, 1), (-.45, .98, 1, .94), (-.95, .88, .96, .86), (-1.25, .88, .98, .94), (-1.6, 1.02, 1.04, 1.16))); v = K.Casco(rx=.172, zf=.18, zb=.18, H=.2, yc=.15, baixo=((0, 1, 1, 1), (-.5, .97, 1, .95), (-1, .82, .84, .85), (-1.5, .7, .7, .8)), extra=lambda p, a, y: p + V((0, -.012, .062)) * (G(a, .42) * G(y + .34, .34)))
    m = lambda a, y: .0045 * G(abs(a) - 1.05, .05) * sobe(1.35 - y, 0, .3); boca = [(-1.05, .2), (1.05, .2), (1.05, -.75), (.5, -1.0), (-.5, -1.0), (-1.05, -.75)]; aco = [K.chapa(c, [(-PI, PI / 2), (PI, PI / 2), (PI, -1.6), (2.4, -1.55), (1.4, -1.4), (.6, -1.52), (0, -1.62), (-.6, -1.52), (-1.4, -1.4), (-2.4, -1.55), (-PI, -1.6)], [boca], esp=.013, passo=.095, marca=m)]
    olho = [(.06, .02), (.4, .085), (.86, .12), (.9, -.03), (.48, -.11), (.06, -.17)]; furos = [olho, K.espelha(olho)]
    for s in (1, -1):
        for a, y in ((.22, -.42), (.42, -.42), (.62, -.38), (.32, -.63), (.52, -.61)): q = [(a + dx, y + dy) for dx, dy in ((-.045, -.075), (.045, -.075), (.045, .075), (-.045, .075))]; furos.append([(s * x, h) for x, h in q])
    aco.append(K.chapa(v, [(0, .2), (.4, .24), (.9, .3), (1.32, .22), (1.42, -.02), (1.25, -.34), (.8, -.74), (.35, -.92), (0, -.96), (-.35, -.92), (-.8, -.74), (-1.25, -.34), (-1.42, -.02), (-1.32, .22), (-.9, .3), (-.4, .24)], furos, esp=.012, passo=.085, marca=lambda a, y: .008 * G(y - .13, .07) * sobe(1.2 - abs(a), 0, .3) + .008 * G(a, .05) * sobe(-y, .1, .3)))
    D = [K.friso(v, [(-1.3, .22), (-.9, .3), (-.4, .245), (0, .205), (.4, .245), (.9, .3), (1.3, .22)], .0125, .012, .002, n=4), K.friso(c, [(a, -1.36 - .05 * math.cos(a * 2)) for a in (-PI, -2.3, -1.4, -.6, 0, .6, 1.4, 2.3)], .0105, .01, .001, True, 4), K.friso(c, [(0, .35), (0, .7), (0, 1.1), (0, 1.5)], lambda t: .0165 * (1 - .3 * t), .014, 0), K.friso(c, [(PI, 1.4), (PI, .8), (PI, .2), (PI, -.6), (PI, -1.3)], .0125, .012, 0)]
    for s in (1, -1): p = v(s * 1.36, .06, .004); n = v.normal(s * 1.36, .06); D += [cravo(p, n, .034, .4), cravo(p + n * .01, n, .017)]
    P_ = []; R = random.Random(6); o = V((0, .3, -.155))
    P_.append(torno([(0, .02), (.05, .024)], 8, (0, .315, -.15))); D.append(torno([(-.01, .03), (.0, .033), (.03, .027), (.04, .02)], 9, (0, .312, -.148)))
    for i in range(26):
        k = i / 25; x = R.uniform(-1, 1); q = R.uniform(.75, 1.05); P_.append(mecha([o + V((x * .008, .03, 0)), o + V((x * .028, .13 * q + .05, -.03 - .05 * k)), o + V((x * .05, .16 * q, -.13 - .06 * k)), o + V((x * .06, .06 - .1 * k, -.2 - .06 * k)), o + V((x * .055, -.06 - .26 * k * q, -.2 - .035 * k))], .027, .6, 7, 5))
    return {('cabeca', 'metal'): junta(aco), ('cabeca', 'detalhe'): junta(D), ('cabeca', 'pano'): junta(P_), ('cabeca', 'escuro'): K.breu(), ('cabeca', 'vista'): junta([K.fresta(v, s, .2, .72, -.03, .1, -.024, .5) for s in (1, -1)])}
def capuz():
    """Capuz de arqueiro: ponta comprida, testeira de couro, pena e broche de folha."""
    o = K.encapuzado((.13, .2, -.36), 'pano2', semente=23, aba=.045)(); c = K.Casco(rx=.187, zf=.2, zb=.2, H=.212, yc=.14); p = V((.176, .2, -.0)); D = [o.pop(('cabeca', 'detalhe'))]
    F = [lamina([p, p + V((.03, .1, -.05)), p + V((.035, .19, -.13)), p + V((.015, .25, -.22))], (0, .6, .8), .03, .22, 5, .35), lamina([p + V((.004, -.01, -.01)), p + V((.045, .06, -.07)), p + V((.055, .11, -.15)), p + V((.045, .13, -.22))], (0, .6, .8), .024, .22, 5, .35)]
    D += [cravo(p, (1, .1, .2), .026, .5), anel(p + V((.006, 0, 0)), (1, .1, .2), .023, .006, 12, 5)]; b = V((0, .175, .192)); B = [lamina([b + V((-.045 * s, .03, -.012)), b + V((0, .006, .006)), b + V((.012 * s, -.03, .004))], (0, 1, 0), .017, .5, 4, .4) for s in (1, -1)]
    o[('cabeca', 'detalhe')] = junta(D); o[('cabeca', 'osso')] = junta(F); o[('peito', 'detalhe')] = junta(B + [cravo(b + V((0, 0, .004)), (0, 0, 1), .017)]); return o
def chapeu():
    """Chapéu de mago: aba larga ondulada, copa amassada que tomba para trás, faixa com fivela e véu."""
    ab = Torno([(.245, .125), (.232, .17), (.214, .24), (.196, .3), (.182, .338)], extra=lambda p, a, y: p + V((0, (.03 * math.cos(a * 2 + .5) + .014 * math.cos(a * 3 + 1)) * sobe(math.hypot(p.x, p.z), .16, .34) - .012 * sobe(math.cos(a), .3, 1) * sobe(math.hypot(p.x, p.z), .2, .34), 0)))
    n, na, vs, fs = 9, 40, [], []
    for j in range(n + 1):
        for i in range(na): vs.append(ab.ponto(2 * PI * i / na, .245 - .063 * j / n))
    for j in range(n):
        for i in range(na): p, q = j * na + i, j * na + (i + 1) % na; fs.append((p, q, q + na, p + na))
    aba = modifica(malha(vs, fs, (0, -9, 0)), ('SOLIDIFY', dict(thickness=.012, offset=-1))); an = []; N = 22
    for j in range(N + 1):
        t = j / N; g = 1.35 * t ** 1.6; y = .215 + .43 * math.sin(min(1.45, g + .0) * .78) / .78 * (1 if t else 1) * (t ** .25 if t else 0) if False else .215 + .47 * t - .12 * t ** 3; z = -.2 * t ** 2.2; x = -.05 * t ** 2; r = .152 * (1 - t) ** .82 * (1 + .09 * math.sin(t * 21) * sobe(t, .2, .4)) + .006; d = V((-.1 * t, .47 - .36 * t * t, -.44 * t ** 1.2)).normalized(); u = V((1, 0, 0)); u = (u - d * u.dot(d)).normalized(); w = u.cross(d)
        an.append([V((x, y, z)) + (u * math.sin(a) + w * math.cos(a) * 1) * r * (1 + .05 * math.sin(a * 3 + t * 12) * sobe(t, .1, .4)) for a in (2 * PI * k / 20 for k in range(20))])
    f = Torno([(.23, .16), (.29, .139)]); D = [volta(ab, .1835, .011, .012, -.004, 44), caixilho((0, .258, .155), .036, .034, .0095, (0, .25, 1))] + [volta(f, y, .0065, .007, .012, 24) for y in (.236, .284)]
    for a, y, r in ((1.1, .36, .021), (-.9, .4, .018), (.2, .43, .019), (2.4, .38, .02), (-2.2, .34, .021)):
        t = (y - .215) / .44; R_ = .152 * (1 - t) ** .82; p = V((math.sin(a) * R_ - .05 * t * t, y, math.cos(a) * R_ - .2 * t ** 2.2)); e = V((math.sin(a), .28, math.cos(a))).normalized(); h = V((0, 1, 0)); u = e.cross(h).normalized(); h = u.cross(e); D.append(malha([p + e * .012] + [p + e * .001 + (u * math.sin(k * PI / 4) + h * math.cos(k * PI / 4)) * r * (1.3 if k % 2 == 0 else .5) for k in range(8)], [(0, 1 + k, 1 + (k + 1) % 8) for k in range(8)] + [tuple(range(8, 0, -1))]))
    return {(0, 'pano'): junta([aba, loft(an)]), (0, 'pano2'): junta([tecido(f, .29, .23, 3, 28, barra=.01), volta(f, .26, .026, .012, 0, 26)]), (0, 'detalhe'): junta(D), (0, 'brilho'): gema((0, .258, .163), .0165, 1.1), ('cabeca', 'pano2'): junta([K.veu(1, 31)]), ('cabeca', 'escuro'): elipsoide((0, .16, -.012), (.134, .12, .137), n=2)}

ROUPAS = {'corpo.base': corpo, 'calca.simples': calcas, 'botas.couro': bota_couro, **{'elmo.' + f.__name__: f for f in (fechado, capuz, chapeu)}, **{'peito.' + f.__name__: f for f in (gibao, couro, couraca, tunica, arnes, xale)}, **{'calca.' + f.__name__: f for f in (trapos, tiras, faldas, robe)}, **{'botas.' + f.__name__: f for f in (grevas, faixas)},
    **{'capa.' + n: fechos for n in ('longa', 'curta', 'rasgada')}, **{'acessorio.' + f.__name__: f for f in (escudo, aljava, grimorio, mochila, cachecol, laco, bolsas)}}

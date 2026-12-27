"""As 11 armas, modeladas direto no Blender. Espaço da arma: Y é o comprimento (a mão fica no zero), X é o lado do fio, Z é a espessura."""
from moldes import *
import moldes
def usa(g): globals().update({k: getattr(moldes, k) for k in ('bpy', 'bmesh', 'P', 'objeto', 'modifica', 'junta', 'esculpe', 'mecha', 'elipsoide', 'funde')})

def aco(y0, y1, larg, esp, eixo=lambda t: 0, sulco=.55, ate=.7, n=16, fio=.52, um=False):
    """Lâmina: fio dos dois lados (um = só do lado +X), chanfro reto e canal no meio."""
    an = []; T = [i / n for i in range(n)] + [1 - .35 / n, 1]
    for t in T:
        w, e, x = larg(t), esp * (1 - .45 * t) * min(1, .12 + (1 - t) * 9), eixo(t); c = sulco * sobe(t, 0, .04) * (1 - sobe(t, ate - .06, ate)); y = y0 + (y1 - y0) * t; f = -fio if not um else -.86
        S = [(1, 0), (fio, 1), (.2, 1), (0, 1 - c), (-.2, 1), (f, 1), (-1, 0 if not um else .55)]; an.append([V((x + a * w, y, b * e)) for a, b in S] + [V((x + a * w, y, -b * e)) for a, b in (S[-2:0:-1] if not um else S[:0:-1])])
    return quina(loft(an), 16)
def ponta(w0, w1, ini, forma=1.0): return lambda t: (w0 + (w1 - w0) * t / ini if t < ini else w1 * max(0, 1 - ((t - ini) / (1 - ini)) ** (1 + forma)) + .0012)
def punho(y0, y1, r=.0175, voltas=7, bojo=.12):
    """Cabo enrolado em tira de couro."""
    n = 30; return cano([(0, y0 + (y1 - y0) * i / 4, 0) for i in range(5)], lambda t: r * (1 + bojo * math.sin(t * PI)), n // 4, 9, dente=lambda a, t: .13 * (((t * voltas + a / (2 * PI)) % 1) ** .7) - .06)
def guarda(y, meia, h0, h1, prof, curva, forma=2.2, n=14):
    an = []
    for i in range(n + 1):
        t = i / n * 2 - 1; a = abs(t); h = h0 + (h1 - h0) * a ** 3; z = prof * (1 - .35 * a) + .004 * a ** 6; x = t * meia; c = y + curva * a ** forma
        an.append([V((x, c + q * h, r * z)) for q, r in ((1, .35), (.35, 1), (-.35, 1), (-1, .35), (-1, -.35), (-.35, -1), (.35, -1), (1, -.35))])
    return loft(an)
def disco(y, r, e, n=14): return torno([(-e, r * .55), (-e * .8, r * .72), (-e * .45, r), (e * .45, r), (e * .8, r * .72), (e, r * .55)], n, (0, y, 0), 'z')
def haste(y0, y1, r, curva=0, n=5):
    return cano([(curva * math.sin((y0 + (y1 - y0) * i / 6) * 5), y0 + (y1 - y0) * i / 6, 0) for i in range(7)], lambda t: r * (1 + .05 * math.sin(t * 40) * math.sin(t * 13)), n, 8, dente=lambda a, t: .07 * math.sin(a * 3 + t * 5))
def tiras(y0, k, passo, r): return junta([anel((0, y0 + i * passo, 0), (.12 * (-1) ** i, 1, .1), r, .0062, 10, 5) for i in range(k)])

def espada():
    D = [guarda(.042, .098, .0115, .02, .019, .024), bloco((0, .046, 0), (.046, .042, .044), .008), cravo((0, -.09, .017), (0, 0, 1), .0115), cravo((0, -.09, -.017), (0, 0, -1), .0115)]
    return {(0, 'metal'): junta([aco(.05, .54, ponta(.036, .03, .8), .0125, ate=.68), disco(-.09, .0285, .017), torno([(-.068, .018), (-.06, .02), (-.052, .0165)], 10)]), (0, 'detalhe'): junta(D), (0, 'couro'): punho(-.064, .036)}
def espadao():
    def w(t): b = ponta(.05, .044, .84)(t); return b * (.8 if t < .06 else 1) + (.034 * G(t - .1, .022) if t < .2 else 0)
    D = [guarda(.045, .155, .014, .026, .024, .03, 2.6, 18), bloco((0, .05, 0), (.062, .058, .054), .01), torno([(-.245, .008), (-.238, .02), (-.218, .034), (-.2, .034), (-.184, .02), (-.178, .021)], 10), bloco((0, .36, 0), (.013, .46, .0235), .002)]
    for s in (1, -1): D += [cravo((0, .05, s * .026), (0, 0, s), .016), anel((0, .064, s * .03), (0, .5, s), .026, .0055, 14, 5)]
    return {(0, 'metal'): aco(.06, .9, w, .015, sulco=.4, ate=.62, n=30), (0, 'detalhe'): junta(D), (0, 'couro'): punho(-.18, .036, .0195, 12, .1)}
def adaga():
    c = lambda t: .034 * math.sin(t * 2.5) - .012 * t * t
    D = [guarda(.036, .058, .0095, .015, .018, -.016), anel((0, -.078, 0), (0, 0, 1), .017, .0075, 14, 6), torno([(-.06, .012), (-.054, .019), (-.047, .0165)], 9)]
    return {(0, 'metal'): aco(.042, .33, ponta(.03, .03, .45, .55), .0115, c, .45, .55, 16, .4), (0, 'detalhe'): junta(D), (0, 'couro'): punho(-.05, .03, .0165, 6)}
def cabeca_machado(s=1):
    """Lâmina barbada: do olho até o fio em arco, com chanfro marcado."""
    U = [0, .12, .3, .5, .68, .74, .86, 1]; E_ = [.03, .028, .02, .0165, .0155, .0125, .007, .0008]; H = 10; an = []
    for u, e in zip(U, E_):
        top = .462 + .012 * u - .03 * math.sin(u * PI) + .092 * u ** 3; bot = .36 - .008 * u + .012 * math.sin(u * PI) - .134 * u ** 2.6; f = []
        for i in range(H + 1): y = bot + (top - bot) * i / H; q = i / H * 2 - 1; f.append((.012 + u * (.19 + .034 * (1 - q * q) - .012 * q), y))
        an.append([V((s * x, y, e)) for x, y in f] + [V((s * x, y, -e)) for x, y in f[::-1]])
    return quina(loft(an), 17)
def machado():
    M = [cabeca_machado(), lamina([(-.01, .415, 0), (-.07, .42, 0), (-.145, .398, 0)], (0, 1, 0), .036, .62, 5, .05, 1.1)]
    D = [bloco((0, .412, 0), (.062, .125, .074), .009)] + [bloco((0, .29, s * .021), (.018, .14, .008), .003) for s in (1, -1)] + [cravo((0, y, s * .025), (0, 0, s), .006) for s in (1, -1) for y in (.245, .285)] + [cravo((0, .412, s * .037), (0, 0, s), .02, .7) for s in (1, -1)]
    D += [torno([(.47, .03), (.49, .032), (.505, .022), (.545, .013), (.585, .002)], 8), torno([(-.155, .012), (-.145, .025), (-.125, .027), (-.11, .021)], 9)]
    return {(0, 'madeira'): haste(-.13, .48, .019, .006), (0, 'metal'): junta(M), (0, 'detalhe'): junta(D), (0, 'couro'): junta([punho(-.095, .06, .0205, 8, .04), anel((0, .2, 0), (0, 1, .1), .021, .007, 10, 5), anel((0, .215, 0), (0, 1, -.1), .021, .007, 10, 5)])}
def martelo():
    oct_ = lambda L: torno(L, 8, (0, .57, 0), 'x', PI / 8)
    M = [oct_([(-.112, .083), (-.098, .078), (-.062, .072), (-.035, .088), (.035, .088), (.062, .072), (.098, .078), (.112, .083)]), bloco((0, .57, 0), (.084, .205, .15), .014)] + [oct_([(s * .15, .088), (s * .158, .08), (s * .164, .06)]) for s in (1, -1)]
    D = [oct_([(s * .108, .09), (s * .113, .104), (s * .142, .104), (s * .152, .092)]) for s in (1, -1)] + [torno([(.665, .038), (.682, .036), (.69, .022), (.73, .012), (.765, .002)], 8), torno([(-.3, .014), (-.292, .03), (-.27, .034), (-.252, .024)], 10), torno([(.43, .024), (.44, .034), (.462, .036), (.475, .03)], 10)]
    for s in (1, -1): D += [caixilho((0, .57, s * .077), .026, .07, .006, (0, 0, s)), torno([(0, .024), (.008, .02), (.014, .008)], 4, (0, .57, s * .075), 'z') if s > 0 else torno([(-.014, .008), (-.008, .02), (0, .024)], 4, (0, .57, -.075), 'z')]
    return {(0, 'madeira'): haste(-.27, .5, .0205), (0, 'metal'): quina(junta(M), 30), (0, 'detalhe'): quina(junta(D), 35), (0, 'couro'): junta([punho(-.235, -.03, .022, 10, .04), tiras(.14, 3, .018, .0215)])}
def lanca():
    def w(t): return .0135 if t < .1 else (.0135 + .043 * sobe(t, .1, .3)) * (1 - max(0, (t - .3) / .7) ** 1.35) + .001
    M = [aco(.76, 1.02, w, .0165, sulco=0, n=18, fio=.12)] + [lamina([(s * .012, .765, 0), (s * .05, .775, 0), (s * .082, .81, 0)], (0, 1, 0), .017, .5, 5, .1) for s in (1, -1)]
    D = [torno([(.66, .02), (.668, .027), (.684, .027), (.692, .021), (.74, .021), (.752, .028), (.772, .028), (.784, .017)], 9), torno([(-.6, .001), (-.545, .017), (-.52, .025), (-.505, .025), (-.495, .018)], 8)]; F = []; R = random.Random(3)
    for i in range(13): a = i * 2.4; x, z = math.sin(a), math.cos(a); l = R.uniform(.085, .125); F.append(mecha([(x * .015, .672, z * .015), (x * .044, .655, z * .044), (x * .052, .672 - l * .6, z * .052), (x * .042, .67 - l, z * .042)], .017, .5, 5, 5))
    return {(0, 'madeira'): haste(-.5, .74, .0165), (0, 'metal'): junta(M), (0, 'detalhe'): junta(D), (0, 'pano'): junta(F), (0, 'couro'): junta([punho(-.06, .07, .0185, 7, .03), tiras(.32, 3, .016, .018), tiras(-.3, 3, .016, .018)])}
def chicote():
    tr = lambda a, t: .13 * abs(math.sin(a * 2 + t * 26)) * abs(math.sin(a * 2 - t * 26)) ** .5 - .04
    D = [torno([(-.15, .006), (-.143, .022), (-.122, .031), (-.102, .03), (-.09, .022)], 9), torno([(.105, .02), (.112, .027), (.126, .027), (.135, .018)], 9), torno([(.02, .0225), (.026, .0265), (.034, .0265), (.04, .0215)], 9)]
    return {(0, 'couro'): cano([(0, -.1, 0), (0, -.03, 0), (0, .05, 0), (0, .12, 0)], lambda t: .024 - .004 * t, 9, 10, dente=tr), (0, 'detalhe'): junta(D)}
def manoplas():
    o = {}
    for L, s in (('E', 1), ('D', -1)):
        c = Torno([(.0, .1), (-.03, .09), (-.075, .073), (-.12, .064), (-.165, .06), (-.2, .066)], extra=lambda p, a, y: p + rad(p) * .009 * G(math.remainder(a - s * PI / 2, 2 * PI), .28) * sobe(-y, 0, .05))
        m = [folha(c, [(-PI, -.008), (PI, -.008), (PI, -.185), (-PI, -.185)], esp=.012, passo=.42)] + [folha(c, [(s * PI / 2 - 1.05, -.05 - k * .045), (s * PI / 2 + 1.05, -.05 - k * .045), (s * PI / 2 + .9, -.1 - k * .045), (s * PI / 2, -.115 - k * .045), (s * PI / 2 - .9, -.1 - k * .045)], d=.012 - k * .003, esp=.01, passo=.4) for k in range(2)]
        o[('ante' + L, 'metal')] = junta(m); o[('ante' + L, 'detalhe')] = junta([volta(c, -.012, .0115, .011, 0, 20), volta(c, -.18, .0095, .009, 0, 18), cone(c.em_(s * PI / 2, -.055, .006), (s, .35, 0), .07, .02)])
        H = [bloco((0, -.03, 0), (.112, .1, .122), .022, seg=2), bloco((-s * .056, -.04, .052), (.044, .078, .05), .014, (0, 0, s * .2))]
        for z in (-.046, -.0155, .0155, .046): H += [bloco((s * .022, -.082, z), (.084, .05, .0275), .009), bloco((s * .045, -.045, z), (.044, .06, .0265), .009, (0, 0, s * .12))]
        H.append(bloco((s * .057, -.002, 0), (.026, .058, .1), .01)); o[('mao' + L, 'metal')] = junta(H)
        o[('mao' + L, 'detalhe')] = junta([cone((s * .012, -.103, z), (0, -1, 0), .058, .0175, 5) for z in (-.04, 0, .04)] + [bloco((s * .02, -.06, 0), (.094, .015, .132), .005), cravo((s * .071, -.002, .028), (s, 0, 0), .009), cravo((s * .071, -.002, -.028), (s, 0, 0), .009)])
    return o
def flecha(k=1):
    """Flecha comum ao arco e à besta: aponta para +Z."""
    M = [loft([[V((x * w, 0 + y * e, z)) for x, y in ((1, 0), (0, 1), (-1, 0), (0, -1))] for z, w, e in ((.535, .009, .009), (.55, .012, .012), (.548, .032, .006), (.59, .022, .0085), (.645, .001, .001))])]
    F = []
    for i in range(3): a = i * 2 * PI / 3; r = V((math.sin(a), math.cos(a), 0)); F.append(malha([r * .006 + V((0, 0, .02)), r * .044 + V((0, 0, -.004)), r * .044 + V((0, 0, .07)), r * .03 + V((0, 0, .1)), r * .006 + V((0, 0, .13)), r * .026 + V((r.y * .003, -r.x * .003, .055))], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5), (4, 0, 5)], (.3, .3, 0)))
    return {(k, 'madeira'): torno([(0, .0095), (.012, .0115), (.02, .0085), (.55, .0085)], 6, eixo='z'), (k, 'metal'): quina(junta(M), 20), (k, 'pano'): modifica(junta(F), ('SOLIDIFY', dict(thickness=.004)))}
def arco():
    f = lambda t: V((0, t * .47, .02 - .19 * t * t + .16 * abs(t) ** 7)); N = 40; an = []
    for i in range(N + 1):
        t = i / N * 2 - 1; a = abs(t); d = (f(min(1, t + .02)) - f(max(-1, t - .02))).normalized(); n = V((1, 0, 0)).cross(d); w = .0235 * (1 - .52 * a ** 1.5) * (1 - .3 * G(a, .13)); h = .0165 * (1 - .4 * a) + .007 * G(a, .12) + .004 * G(a - .36, .06)
        an.append([f(t) + V((1, 0, 0)) * w * x + n * h * y for x, y in ((1, .3), (.45, 1), (-.45, 1), (-1, .3), (-1, -.4), (-.4, -.8), (.4, -.8), (1, -.4))])
    D = []; C_ = [cano([f(-.17), f(-.08), f(.0), f(.08), f(.17)], lambda t: .024 + .003 * math.sin(t * PI), 7, 9, dente=lambda a, t: .12 * ((t * 9 + a / 6.283) % 1) - .05, lado=(1, 0, 0))]
    for s in (1, -1):
        D += [cano([f(s * .19), f(s * .215), f(s * .24)], lambda t: .0275 - .007 * abs(t - .5), 2, 8, lado=(1, 0, 0)), cano([f(s * .9), f(s * .96), f(s * 1.0), f(s * 1.0) + V((0, s * .022, .014))], lambda t: .0165 * (1 - .65 * t), 3, 7, lado=(1, 0, 0))]
        D += [lamina([f(s * .24) + V((0, 0, .014)), f(s * .36) + V((0, 0, .024)), f(s * .54) + V((0, 0, .014))], (1, 0, 0), .017, .35, 5, .4)]; C_ += [anel(f(s * q), f(s * q + .02) - f(s * q - .02), .0195, .006, 10, 5) for q in (.62, .655)]
    return {(0, 'madeira'): loft(an), (0, 'couro'): junta(C_), (0, 'detalhe'): junta(D), **flecha()}
def besta():
    S = [(-.215, .018, .05, .024), (-.2, .036, .06, .028), (-.15, .034, .052, .027), (-.1, .022, .034, .024), (-.05, .013, .027, .024), (0, .012, .031, .028), (.06, .012, .036, .031), (.12, .012, .034, .029), (.17, .01, .026, .024), (.3, .007, .023, .023), (.37, .005, .026, .027), (.41, .004, .018, .02)]; an = []
    for y, x, h, w in S: an.append([V((x + h * a, y, w * b)) for a, b in ((1, .4), (.55, 1), (-.55, 1), (-1, .55), (-1, -.55), (-.55, -1), (.55, -1), (1, -.4))])
    N = 26; A = []; f = lambda t: V((0, .39 - .088 * t * t - .004 * abs(t) ** 5, .29 * t))
    for i in range(N + 1):
        t = i / N * 2 - 1; a = abs(t); d = (f(min(1, t + .03)) - f(max(-1, t - .03))).normalized(); n = V((1, 0, 0)).cross(d); w, h = .029 * (1 - .5 * a), .0135 * (1 - .35 * a); A.append([f(t) + V((1, 0, 0)) * w * x + n * h * y for x, y in ((1, .5), (.5, 1), (-.5, 1), (-1, .5), (-1, -.5), (-.5, -1), (.5, -1), (1, -.5))])
    M = [loft(A), bloco((-.0245, .19, .0125), (.012, .4, .009), .002), bloco((-.0245, .19, -.0125), (.012, .4, .009), .002), cano([(.045, .06, 0), (.078, .02, 0), (.072, -.05, 0), (.085, -.12, 0)], lambda t: .009 - .003 * t, 4, 6), cano([(0, .4, .034), (0, .45, .042), (0, .487, .02), (0, .487, -.02), (0, .45, -.042), (0, .4, -.034)], .0085, 4, 6, lado=(1, 0, 0))]
    D = [torno([(-.021, .017), (-.018, .021), (.018, .021), (.021, .017)], 9, (-.024, .09, 0), 'z'), bloco((.012, .085, 0), (.052, .06, .068), .008), bloco((.03, -.205, 0), (.12, .02, .06), .006)] + [cano([f(s * .9), f(s * .97), f(s * 1.0), f(s * 1.0) + V((-.014, -.008, s * .006))], lambda t: .0195 * (1 - .4 * t), 2, 7, lado=(1, 0, 0)) for s in (1, -1)] + [cravo((.012, y, s * .03), (0, 0, s), .008) for s in (1, -1) for y in (-.15, .15)]
    C_ = [cano([(-.034, .355 + k * .02, s * .036), (.02, .39, s * .03), (.034, .4 - k * .02, -s * .036)], .0075, 4, 5) for k in range(2) for s in (1, -1)] + [bloco((0, .385, 0), (.066, .05, .05), .012)]
    return {(0, 'madeira'): loft(an), (0, 'metal'): quina(junta(M), 32), (0, 'detalhe'): junta(D), (0, 'couro'): junta(C_), **flecha()}
def cajado():
    W = [cano([(0, -.42, 0), (.012, -.2, .006), (-.009, .05, 0), (.01, .28, -.006), (0, .47, 0)], lambda t: .021 + .005 * t + .003 * math.sin(t * 31), 11, 9, torce=9, dente=lambda a, t: .2 * abs(math.cos(a * 1.5)) - .1)]
    for k in range(3): a = 2 * PI * k / 3 + .3; x, z = math.sin(a), math.cos(a); W.append(cano([(x * .008, .45, z * .008), (x * .042, .505, z * .042), (x * .066, .59, z * .066), (x * .052, .675, z * .052), (x * .016, .725 + .015 * k, z * .016)], lambda t: .0165 * (1 - .72 * t), 5, 7, dente=lambda b, t: .12 * math.sin(b * 2 + t * 14)))
    W += [cone((.012, .2, 0), (1, .6, .2), .045, .0095, 5), cone((-.006, -.12, .01), (-.7, .6, .6), .035, .009, 5)]
    D = [torno([(-.47, .002), (-.44, .014), (-.418, .025), (-.38, .026), (-.37, .022)], 8), torno([(.405, .026), (.414, .034), (.428, .034), (.436, .029), (.452, .029), (.46, .036), (.472, .036), (.482, .028)], 10)] + [torno([(y, .024), (y + .006, .029), (y + .016, .029), (y + .022, .024)], 9) for y in (-.12, .12)]
    D += [cano([(.03, .425, .012), (.045, .395, .018), (.044, .36, .018)], .004, 3, 5), gema((.044, .345, .018), .0145, 1.5)]
    return {(0, 'madeira'): junta(W), (0, 'detalhe'): junta(D), (0, 'couro'): punho(-.085, .085, .0245, 8, .04)}
ARMAS = {'arma.' + f.__name__: f for f in (espada, espadao, adaga, machado, martelo, lanca, chicote, manoplas, arco, besta, cajado)}

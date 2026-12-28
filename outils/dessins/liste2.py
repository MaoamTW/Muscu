# ===== Avant-bras =====
SF = merge(SIT(), dict(pitch=36, head=-12))
E2('Flexions poignets', SF, dict(arm=dict(u=(.15, .02, -1), v=(1, 0, .0), hand=(.7, 0, -.75), palm=(.75, 0, .7), grip=1)), dict(arm=dict(hand=(.6, 0, .85), palm=(-.85, 0, .6))), many(seat(), bar(.34, .11, 1, .45)), az=62, mark='grip.L')
E2('Extension poignets', SF, dict(arm=dict(u=(.15, .02, -1), v=(1, 0, .0), hand=(.7, 0, -.7), palm=(-.7, 0, -.7), grip=1)), dict(arm=dict(hand=(.7, 0, .7), palm=(.7, 0, -.7))), many(seat(), db(.05)), az=62, mark='grip.L')
FP = dict(foot=(1, .15, -.75), sole=(-.75, 0, -1), toes=35)
def WALK(up, arm, st=.27, armL=None, armR=None):
    k = []
    for a, b in (('legL', 'legR'), ('legR', 'legL')):
        k.append({**up, 'pos': (0, 0, .872), a: dict(to=(st, .09, .10), foot=(1, .15, .12), sole=(.12, 0, -1), toes=0), b: dict(to=(-st, .09, .15), **FP)})
        k.append({**up, 'pos': (0, 0, .90), a: dict(to=(.0, .09, .095), foot=(1, .15, .0), sole=(0, 0, -1), toes=0), b: dict(to=(-.08, .09, .22), foot=(1, .15, -.5), sole=(-.5, 0, -1), toes=10)})
    for q in k: q['arm'] = arm; q.update({n: v for n, v in (('armL', armL), ('armR', armR)) if v})
    return k
HB = dict(u=(0, .15, -1), v=(.08, .06, -1), hand=(.05, .03, -1), palm=(0, -1, 0), grip=1)
E('Marche du fermier', WALK({}, HB), db(.08), az=55, loop=True, mark='ank.L')
E('Marche valise', WALK({}, DOWN, armL=HB), db(.09, sides='L'), az=55, loop=True, mark='ank.L')
def towel(K, P, t): K.tube([P['grip.L']+unit(P['grip.L']-P['grip.R'])*.12, P['grip.L'], P['grip.R'], P['grip.R']+unit(P['grip.R']-P['grip.L'])*.12], .024, .3)
E2('Essorage de serviette', ST, dict(arm=dict(tc=(.36, .10, 1.13), elbow=(-.3, 1, -.8), grip=1), armL=dict(hand=(.8, -.5, .7), palm=(-.5, -.2, -.9)), armR=dict(hand=(.8, -.5, -.7), palm=(-.7, -.2, -.6))), dict(armL=dict(hand=(.8, -.5, -.7), palm=(-.7, -.2, -.6)), armR=dict(hand=(.8, -.5, .7), palm=(-.5, -.2, -.9))), towel, az=35, mark='wri.L')
E2('Appuis sur les doigts', QUAD, dict(), dict(pos=(-.01, 0, .46), pitch=72, arm=dict(to=(.50, .19, .105), hand=(.25, 0, -1), palm=(-1, 0, -.25), grip=.12)), mat(-.6, .8), az=62, mark='chest')
E2('Ouvrir et fermer les mains', ST, dict(arm=dict(u=(1, .12, -.12), v=(1, .02, .02), hand=(1, 0, .05), palm=(0, 0, -1), grip=0)), dict(arm=dict(grip=1)), az=42, mark='grip.L')
# ===== Abdominaux =====
HD = dict(th=(-.02, .115, 1.585), hand=(-.5, -.75, .3), palm=(0, -1, .1), elbow=(.15, 1, .0), grip=.15)
HDB = dict(HD, elbow=(-.1, 1, .1))
CM = many(seat(), pad((-.165, 0, .82), .62, -4), lambda K, P, t: Bx(K, (-.24, 0, .85), (.07, .10, 1.70)), lambda K, P, t: [K.tube([W((-.22, .27*s, 1.62)), P['grip.'+x]], .016) for s, x in ((1, 'L'), (-1, 'R'))], lambda K, P, t: K.cyl(P['ank.L']+A([.06, -.07, .03]), P['ank.R']+A([-.06, -.07, .03]), .045, .3))
E2('Crunch machine', SIT(), dict(arm=dict(tc=(.12, .19, 1.56), hand=(0, 0, 1), palm=(1, 0, 0), elbow=(1, .5, -1), grip=1)), dict(bend=52, head=12), CM, az=60, mark='grip.L')
E('Relevé de jambes suspendu', [merge(HANG, dict(leg=dict(u=(.02, .05, -1), v=(-.04, .02, -1)), arm=dict(to=(0, .28, 2.12), elbow=(.1, 1, -.4), **PRO))), merge(HANG, dict(pos=(-.06, 0, 1.08), pitch=-8, tilt=-22, leg=dict(u=(1, .05, .02), v=(1, .02, -.12)), arm=dict(to=(0, .28, 2.12), elbow=(.1, 1, -.4), **PRO)))], pullbar(), az=62)
KU = dict(pos=(0, 0, .455), leg=dict(u=(.0, .13, -1), v=(-1, 0, .0), foot=(-1, 0, -.1), sole=(0, 0, 1)))
E2('Crunch poulie', merge(KU, dict(pitch=16)), dict(arm=dict(th=(.10, .10, 1.63), hand=(-.2, 0, 1), palm=(0, -1, 0), elbow=(1, .4, -.6), grip=1)), dict(pos=(-.06, 0, .455), pitch=30, bend=62, head=10), many(tower(.66, 1.88, split=True, h=2.0), mat(-.55, .42)), az=62, mark='head')
RC = many(pad((-.165, 0, 1.45), .8, 0, .34), lambda K, P, t: Bx(K, (-.24, 0, .95), (.08, .12, 1.9)), lambda K, P, t: Bx(K, (-.05, 0, .02), (.75, .62, .04)), lambda K, P, t: [(Bx(K, (.12, .25*s, P0U-.05), (.42, .11, .05), 0, .25), Bx(K, (-.17, .25*s, P0U-.10), (.24, .05, .05))) for s in (1, -1)], lambda K, P, t: [rod(K, (.31, .25*s, P0U-.05), (.31, .25*s, P0U+.13), .016, .5) for s in (1, -1)])
P0U = 1.335
RG = dict(pos=(0, 0, 1.15), arm=dict(u=(.0, .24, -1), v=(1, .02, .0), hand=(1, 0, .15), palm=(0, -1, 0), grip=1))
E2('Relevé de genoux à la chaise', RG, dict(leg=dict(u=(.02, .05, -1), v=(-.04, .02, -1))), dict(tilt=-18, leg=dict(u=(1, .08, .32), v=(.05, .02, -1))), RC, az=55)
AB = LIE(0)
E2('Crunch', AB, dict(arm=HD), dict(bend=44, head=16), mat(-.95, .55), az=72, mark='head')
E2('Crunch avec haltère', AB, dict(arm=dict(tc=(.19, .055, 1.23), hand=(.1, -.7, .5), palm=(-1, 0, 0), elbow=(.1, 1, -.6), grip=.6)), dict(bend=44, head=16), many(mat(-.95, .55), lambda K, P, t: (lambda m, d: [K.cyl(m-d*.13, m-d*.06, .065, .75), K.cyl(m-d*.06, m+d*.06, .015), K.cyl(m+d*.06, m+d*.13, .065, .75)])((P['grip.L']+P['grip.R'])/2, A([1., 0, 0]))), az=72, mark='head')
E2('Relevé de jambes', LIE(0, False), dict(leg=dict(u=(1, .04, .04), v=(1, .03, .02))), dict(tilt=-8, leg=dict(u=(.12, .04, 1), v=(.08, .03, 1))), mat(-.95, .95), az=75)
DB_ = merge(LIE(0, False), dict(arm=dict(u=(0, .05, 1), v=(0, .0, 1), hand=(0, 0, 1), palm=(1, 0, 0)), leg=dict(u=(0, .1, 1), v=(1, .02, .0))))
E2('Dead bug', DB_, dict(), dict(armR=dict(u=(-1, .12, .22), v=(-1, .08, .10), hand=(-1, 0, .1), palm=(.1, 0, 1)), legL=dict(u=(1, .06, .22), v=(1, .04, .10))), mat(-1.1, .95), az=72, el=16, mark='ank.L')
FA = dict(u=(0, .0, -1), v=(1, -.06, .0), hand=(1, 0, 0), palm=(0, 0, -1))
E('Gainement (planche)', [merge(PLK(.305), dict(pos=(PLK(.305)['pos'][0]-.02, 0, .135), pitch=68, head=-6, arm=FA)), merge(PLK(.305), dict(arm=FA))], mat(-.15, 1.65), az=70, mark='pelvis')
# ===== Obliques =====
E2('Pallof press', merge(ST, dict(leg=dict(to=(0, .17, .095)), pos=(-.02, 0, .885))), dict(arm=dict(tc=(.20, .035, 1.17), hand=(.8, -.5, .3), palm=(-.4, -1, 0), elbow=(-.3, 1, -.6), grip=.7)), dict(arm=dict(tc=(.60, .03, 1.19), hand=(1, -.1, 0), palm=(0, -1, 0))), tower(.0, 1.17, l=1.0, h=1.75), az=32)
E2('Flexion latérale haltère', ST, dict(side=-6, armL=HB, armR=dict(tp=(.02, .175, 1.0), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.3, 1, .2))), dict(side=30, armL=dict(u=(0, .1, -1), v=(.05, .05, -1))), db(.075, sides='L'), az=8, mark='grip.L')
E2('Rotation poulie', merge(ST, dict(leg=dict(to=(0, .19, .095)), pos=(-.02, 0, .88))), dict(twist=42, look=20, arm=dict(tc=(.60, .035, 1.24), hand=(1, -.1, 0), palm=(0, -1, 0), elbow=(-.2, 1, -.5), grip=.7)), dict(twist=-42, look=-20), tower(.25, 1.30, l=1.15, h=1.75), az=25, el=16)
RS = dict(pos=(0, 0, .115), pitch=-32, bend=14, head=8, leg=dict(to=(.56, .10, .085), knee=(.3, .2, 1), foot=(1, .1, .35), sole=(.35, 0, -1)))
ONE = lambda r=.065: lambda K, P, t: (lambda m, d: [K.cyl(m-d*.13, m-d*.06, r, .75), K.cyl(m-d*.06, m+d*.06, .015), K.cyl(m+d*.06, m+d*.13, r, .75)])((P['grip.L']+P['grip.R'])/2, unit(P['T']['chest'] @ A([1., 0, 0])))
E2('Rotation assise haltère', RS, dict(twist=48, look=15, arm=dict(tc=(.34, .05, 1.12), hand=(.8, -.6, 0), palm=(-.6, -.8, 0), elbow=(-.3, 1, -.6), grip=.8)), dict(twist=-48, look=-15), many(mat(-.4, .85), ONE()), az=40, el=14, mark='grip.L')
E('Relevé genoux côté', [merge(HANG, dict(leg=dict(u=(.02, .05, -1), v=(-.04, .02, -1)), arm=dict(to=(0, .28, 2.12), elbow=(.1, 1, -.4), **PRO))), merge(HANG, dict(pos=(-.05, 0, 1.08), tilt=-18, legL=dict(u=(.85, .55, .30), v=(-.05, .15, -1)), legR=dict(u=(.85, -.42, .22), v=(-.05, -.1, -1)), arm=dict(to=(0, .28, 2.12), elbow=(.1, 1, -.4), **PRO)))], pullbar(), az=28)
def SP_(roll, l, u, dl, legs):
    return dict(pos=(0, l, u), roll=roll, armL=dict(to=(.30, 1.235-dl, .05), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(-.6, .0, -1)), armR=dict(tp=(.03, .175, 1.0), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.2, 1, .2)), **legs)
L1 = lambda a: dict(legL=dict(u=(.0, -math.cos(a), -math.sin(a)), v=(.0, -math.cos(a), -math.sin(a)), foot=(1, 0, 0), sole=(0, -1, -.1)), legR=dict(u=(.0, math.cos(a), -math.sin(a)-.08), v=(-.02, math.cos(a), -math.sin(a)-.14), foot=(1, 0, 0), sole=(0, 1, -.1)))
E('Planche latérale', [SP_(64, .72, .19, 0, L1(.03)), SP_(74, .77, .335, 0, L1(.265))], lambda K, P, t: Bx(K, (.08, .62, .006), (.6, 1.75, .012)), az=12, el=14, mark='pelvis')
L2 = lambda a: dict(legL=dict(u=(.0, -math.cos(a), -math.sin(a)), v=(-1, 0, 0), foot=(-1, 0, 0), sole=(0, 1, 0)), legR=dict(u=(.0, math.cos(a), -math.sin(a)*1.0), v=(-1, 0, -.05), foot=(-1, 0, 0), sole=(0, -1, 0)))
E('Planche latérale genoux', [SP_(62, .78, .19, 0, L2(.02)), SP_(72, .80, .315, 0, L2(.36))], lambda K, P, t: Bx(K, (-.08, .86, .006), (.85, 1.3, .012)), az=18, el=16, mark='pelvis')
E2('Crunch croisé', AB, dict(arm=HD), dict(bend=40, twist=-30, head=12, legR=dict(to=(.16, .13, .40), foot=(1, 0, -.2), sole=(0, 0, -1), knee=(-.5, 0, 1))), mat(-.95, .55), az=62, el=14, mark='head')
M['Crunch croisé']['keys'][0]['legR'] = dict(to=(.38, .14, .095), foot=(1, .2, 0), sole=(0, 0, -1), knee=(-.2, 0, 1))
E2('Toucher de talons', LIE(0, ff=.33), dict(bend=26, head=10, side=-16, arm=dict(u=(1, .30, -.12), v=(1, .16, -.18), hand=(1, 0, -.1), palm=(0, -1, 0))), dict(side=16), mat(-.95, .55), az=32, el=30, mark='grip.L')
# ===== Dos et lombaires =====
E2('Rowing barre', dict(pos=(-.20, 0, .78), pitch=56, head=-22, leg=dict(to=(0, .13, .095))), dict(arm=dict(to=(.17, .27, .47), hand=(0, 0, -1), palm=(-1, 0, 0), elbow=(-1, .5, .4), grip=1)), dict(arm=dict(to=(.05, .27, .84), elbow=(-1, .45, .8), hand=(.2, 0, -1))), bar(), az=55)
LP = many(seat(.0, .45), lambda K, P, t: Bx(K, (.58, 0, 1.0), (.09, .12, 2.0), 0, .25), lambda K, P, t: Bx(K, (.35, 0, 1.98), (.50, .06, .06)), lambda K, P, t: Bx(K, (.50, 0, .02), (.35, .45, .04)), lambda K, P, t: K.tube([W((.14, 0, 1.96)), (P['grip.L']+P['grip.R'])/2], .005, .8), lambda K, P, t: (rod(K, (.26, -.24, .70), (.26, .24, .70), .045, .3), rod(K, (.26, 0, .70), (.55, 0, .70), .02)), handle(.5))
E2('Tirage vertical', SIT(ff=.38), dict(arm=dict(to=(.12, .40, 1.50), elbow=(.1, 1, -1), **PRO), pitch=-4), dict(pitch=-14, arm=dict(to=(.17, .40, 1.05), elbow=(-.2, 1, -1))), LP, az=130)
E2('Tirage horizontal', dict(pos=(0, 0, .42), leg=dict(to=(.70, .11, .40), knee=(0, .1, 1), foot=(.05, 0, 1), sole=(1, 0, 0))), dict(pitch=12, arm=dict(to=(.62, .085, .76), hand=(1, 0, 0), palm=(0, -1, 0), elbow=(-1, .3, -.5), grip=1)), dict(pitch=-6, arm=dict(to=(.16, .085, .66), elbow=(-1, .35, -.2))), many(lambda K, P, t: (Bx(K, (.0, 0, .28), (.50, .32, .06), 0, .25), Bx(K, (.40, 0, .22), (1.0, .08, .06)), Bx(K, (.0, 0, .11), (.06, .30, .22)), Bx(K, (.80, 0, .40), (.04, .46, .30))), tower(1.02, .72, h=1.3), handle(.10)), az=68)
DL = dict(leg=dict(to=(0, .11, .095)), arm=dict(to=(.10, .23, .77), hand=(0, 0, -1), palm=(-1, 0, 0), elbow=(-.6, .6, 0), grip=1))
E('Soulevé de terre', [merge(DL, dict(pos=(-.32, 0, .54), pitch=52, head=-18, arm=dict(to=(.06, .23, .205)))), merge(DL, dict(pos=(-.27, 0, .74), pitch=50, head=-16, arm=dict(to=(.09, .23, .47)))), merge(DL, dict(pos=(0, 0, .9)))], bar(), az=52, mark='grip.L')
RD = [merge(DL, dict(pos=(0, 0, .9))), merge(DL, dict(pos=(-.25, 0, .80), pitch=70, head=-14, arm=dict(to=(.09, .23, .37))))]
E('Soulevé de terre roumain', RD, bar(), az=62, mark='grip.L')
HR = lambda ks: [merge(k, dict(arm=dict(to=(k['arm']['to'][0], .20, k['arm']['to'][2])))) for k in ks]
E(['Soulevé roumain haltères', 'Soulevé roumain léger'], HR(RD), db(.075, h=.06), az=62, mark='grip.L'); M['Soulevé roumain léger']['kit'] = db(.05)
BB = dict(tc=(-.10, .34, 1.40), hand=(.45, 0, 1), palm=(1, 0, -.45), elbow=(-.4, .3, -1), grip=1)
GM = [dict(pos=(0, 0, .9), leg=dict(to=(0, .13, .095)), arm=BB), dict(pos=(-.25, 0, .81), pitch=66, head=-14, leg=dict(to=(0, .13, .095)), arm=BB)]
E(['Good morning', 'Good morning léger'], GM, backbar(), az=62, mark='chest'); M['Good morning léger']['kit'] = backbar(L=.52, r=.11)
E('Superman', [PRONE, merge(PRONE, dict(bend=-24, head=-14, arm=dict(u=(1, .35, .42), v=(1, .1, .38), hand=(1, 0, .3), palm=(.3, 0, -1)), leg=dict(u=(-1, .08, .20), v=(-1, .06, .26), foot=(-1, 0, .1))))], mat(-1.0, 1.15), az=72, el=12, mark='grip.L')
E2('Oiseau au sol', QUAD, dict(), dict(armL=dict(to=(.50, .72, .72), hand=(0, 1, .1), palm=(0, 0, -1), elbow=(-.5, .2, .8))), mat(-.6, .85), az=28, el=16)
E2('Anges au sol', LIE(0), dict(arm=dict(u=(1, .45, -.12), v=(1, .4, -.06), hand=(1, .4, 0), palm=(0, 0, 1))), dict(arm=dict(u=(-1, .75, -.10), v=(-1, .25, -.04), hand=(-1, .2, 0))), mat(-1.15, .6, 1.2), az=30, el=38)
XC = dict(tc=(.165, -.07, 1.24), hand=(.1, -1, .35), palm=(-1, -.1, 0), elbow=(.4, .8, -1))
E2('Extension lombaire', dict(leg=dict(to=(-.55, .10, .27), foot=(.7, .1, -.7), sole=(-.7, 0, -.7), knee=(1, 0, -1)), pos=(0, 0, .82)), dict(pitch=112, head=0, arm=XC), dict(pitch=46, head=-6), many(lambda K, P, t: Bx(K, (.03, 0, .655), (.09, .40, .24), 45, .25), lambda K, P, t: K.tube([W((-.62, 0, .10)), W((.03, 0, .62))], .03), lambda K, P, t: rod(K, (-.62, -.22, .33), (-.62, .22, .33), .04, .3), lambda K, P, t: Bx(K, (-.50, 0, .155), (.32, .40, .03), 45), lambda K, P, t: Bx(K, (-.2, 0, .02), (1.1, .06, .04)), lambda K, P, t: [Bx(K, (q, 0, .02), (.06, .5, .04)) for q in (-.7, .32)], lambda K, P, t: K.tube([W((.30, 0, .04)), W((.02, 0, .60))], .025)), az=72, mark='head')
E2('Bird-dog', QUAD, dict(), dict(armR=dict(to=(1.05, .17, .66), hand=(1, 0, 0), palm=(0, -1, 0), elbow=(-.2, 1, 0)), legL=dict(u=(-1, .06, .03), v=(-1, .04, .06), foot=(-.2, 0, -1), sole=(-1, 0, .2))), mat(-1.0, 1.0), az=66, mark='ank.L')
CV_ = [merge(QUAD, dict(bend=-26, tilt=14, head=-30)), merge(QUAD, dict(pos=(.0, 0, .47), pitch=52, bend=62, tilt=-16, head=30))]
E(['Chat-vache (dos)', 'Chat-vache (colonne vertébrale)'], CV_, mat(-.6, .8), az=74, mark='sp2')
# ===== Fessiers et jambes =====
HT = dict(leg=dict(to=(.44, .16, .095), knee=(0, .25, 1)), arm=dict(tp=(.155, .30, .875), hand=(.6, 0, -.8), palm=(-.8, 0, -.5), elbow=(-.6, 1, .0), grip=1))
E('Hip thrust', [merge(HT, dict(pos=(-.03, 0, .235), pitch=-50, head=20)), merge(HT, dict(pos=(.06, 0, .50), pitch=-90, head=30))], many(lambda K, P, t: Bx(K, (-.52, 0, .365), (.30, .95, .08), 0, .25), lambda K, P, t: [Bx(K, (-.52, q, .165), (.22, .06, .33)) for q in (-.38, .38)], lambda K, P, t: (lambda m: (K.cyl(m-A([.68, 0, 0]), m+A([.68, 0, 0]), .013), K.cyl(m-A([.16, 0, 0]), m+A([.16, 0, 0]), .035, .3), plates(K, m, A([1., 0, 0]), .50, .2)))(P['pelvis']+P['T']['pelvis'] @ F(.165, 0, -.03))), az=62, mark='pelvis')
def BR(f, u, ff, **k): an = math.degrees(math.asin(max(0, (u-.115)/.52))); return merge(dict(pos=(-.455+.455*math.cos(math.radians(an)), 0, u), pitch=-90-an, head=8+an*.9, leg=dict(to=(ff, .14, .095), knee=(0, .15, 1)), arm=dict(u=(1, .35, -.1), v=(1, .1, -.10), hand=(1, 0, 0), palm=(0, 0, -1))), k)
E('Pont fessier', [BR(0, .115, .33), BR(0, .37, .33)], mat(-.95, .6), az=72, mark='pelvis')
HU = dict(legR=dict(u=(1, .05, .62), v=(1, .03, .62)))
E('Pont fessier une jambe', [merge(BR(0, .115, .33), dict(legL=dict(to=(.33, .1, .095), knee=(0, .15, 1)), **HU)), merge(BR(0, .37, .33), dict(legL=dict(to=(.33, .1, .095), knee=(0, .15, 1)), **HU))], mat(-.95, .6), az=72, mark='pelvis')
for n in ('Pont fessier une jambe',):
    for k in M[n]['keys']: k.pop('leg')
TOE = dict(foot=(.45, .1, 1), sole=(1, 0, -.45))
E('Pont talons', [merge(BR(0, .115, .52), dict(leg=dict(to=(.52, .13, .075), **TOE))), merge(BR(0, .32, .52), dict(leg=dict(to=(.52, .13, .075), **TOE)))], mat(-.95, .75), az=72, mark='pelvis')
def MP(l, r, u): k = BR(0, u, .3); k.pop('leg'); return {**k, 'legL': dict(to=(l, .12, .075), knee=(0, .15, 1), **TOE), 'legR': dict(to=(r, .12, .075), knee=(0, .15, 1), **TOE)}
E('Marche pont', [MP(.30, .30, .36), MP(.44, .30, .34), MP(.44, .56, .29), MP(.62, .56, .25)], mat(-.95, .85), az=72, mark='ank.L')
E('Flexion genoux serviette', [merge(BR(0, .20, .70), dict(leg=dict(to=(.70, .12, .085), **TOE))), merge(BR(0, .36, .36), dict(leg=dict(to=(.36, .12, .085), **TOE)))], many(mat(-.95, .9), lambda K, P, t: K.box((P['ank.L']+P['ank.R'])/2*A([1, 1, 0])+A([0, 0, .022]), (.42, .22, .018), dark=.3)), az=72, mark='ank.L')
E2('Extension hanche', QUAD, dict(), dict(legL=dict(u=(-1, .06, .16), v=(-.05, .02, 1), foot=(-1, 0, .0), sole=(0, 0, 1))), mat(-.7, .8), az=66, mark='ank.L')
E2('Extension hanche poulie', dict(pos=(0, 0, .9), pitch=10, legR=dict(to=(0, .10, .095)), legL=dict(u=(.12, .08, -1), v=(.05, .05, -1)), arm=dict(to=(.53, .10, 1.18), hand=(.7, -.2, .6), palm=(.5, -.8, 0), elbow=(-.3, .8, -1), grip=.8)), dict(), dict(pitch=16, legL=dict(u=(-.62, .08, -1), v=(-.75, .05, -1))), tower(.58, .12, to=('ank.L',), h=1.6), az=66, mark='ank.L')
SQ = [dict(pos=(-.03, 0, .885), leg=dict(to=(0, .17, .095))), dict(pos=(-.34, 0, .49), pitch=40, head=-20, leg=dict(to=(0, .17, .095), knee=(1, .4, 0)))]
E('Squat', [merge(k, dict(arm=BB)) for k in SQ], backbar(), az=50, mark='pelvis')
GB = dict(tc=(.20, .045, 1.20), hand=(.25, -.4, 1), palm=(-.6, -.8, 0), elbow=(.2, .5, -1), grip=.5)
E('Squat gobelet', [merge(k, dict(arm=GB)) for k in (SQ[0], merge(SQ[1], dict(pos=(-.30, 0, .48), pitch=28)))], lambda K, P, t: (lambda m, d: [K.cyl(m-d*.13, m-d*.06, .075, .75), K.cyl(m-d*.06, m+d*.06, .015), K.cyl(m+d*.06, m+d*.13, .075, .75)])((P['grip.L']+P['grip.R'])/2, P['T']['chest'] @ A([0, 0, 1.])), az=45, mark='pelvis')
E('Squat au poids du corps', [merge(SQ[0], dict(arm=dict(u=(.1, .13, -1), v=(.2, .06, -1), hand=(.2, 0, -1), palm=(0, -1, 0)))), merge(SQ[1], dict(arm=dict(u=(1, .10, .05), v=(1, .0, .08), hand=(1, 0, 0), palm=(0, -1, 0))))], None, az=55, mark='pelvis')
E('Charnière de hanches', [merge(k, dict(arm=dict(tp=(.03, .175, .99), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.4, 1, .2)))) for k in (dict(pos=(0, 0, .9), leg=dict(to=(0, .13, .095))), dict(pos=(-.25, 0, .81), pitch=66, head=-14, leg=dict(to=(0, .13, .095))))], None, az=66, mark='chest')
E('Tirage entre jambes', [dict(pos=(0, 0, .9), leg=dict(to=(0, .20, .095)), arm=dict(to=(.15, .04, .80), hand=(.1, 0, -1), palm=(-.3, -1, 0), elbow=(-.3, 1, 0), grip=1)), dict(pos=(-.27, 0, .79), pitch=68, head=-14, leg=dict(to=(0, .20, .095)), arm=dict(to=(-.10, .04, .56), hand=(-.6, 0, -.8), palm=(-.2, -1, 0), elbow=(-.3, 1, 0), grip=1))], tower(-1.0, .20, h=1.5), az=66, mark='grip.L')
LU = [dict(pos=(.04, 0, .795), legL=dict(to=(.40, .10, .095)), legR=dict(to=(-.36, .10, .155), **FP)), dict(pos=(.03, 0, .50), legL=dict(to=(.40, .10, .095)), legR=dict(to=(-.36, .10, .165), knee=(1, .1, -.4), foot=(.7, .1, -1), sole=(-1, 0, -.7), toes=55))]
E('Fentes', [merge(k, dict(arm=dict(tp=(.03, .175, .99), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.4, 1, .2)))) for k in LU], None, az=62, mark='pelvis')
E('Fentes haltères', [merge(k, dict(arm=HB)) for k in LU], db(.075), az=62, mark='pelvis')
PD = unit((.77, 0, .64))
def PRS(L, th=0):
    d = A([PD[0], PD[2]]); an = A([.02, .47])+d*L; c, s_ = math.cos(math.radians(th)), math.sin(math.radians(th)); up = A([-d[1], d[0]])
    f, so = up*c+d*s_, d*c-up*s_
    return dict(pos=(0, 0, .45), pitch=-52, head=14, leg=dict(to=(an[0], .13, an[1]), knee=(-.3, .35, 1), foot=(f[0], .15, f[1]), sole=(so[0], 0, so[1])), arm=dict(to=(.06, .26, .40), hand=(.5, 0, -.8), palm=(0, -1, 0), elbow=(-1, .4, 0), grip=1))
def plate(off=.115, shift=.05, fixed=None):
    def g(K, P, t):
        m = (P['ank.L']+P['ank.R'])/2 if fixed is None else F(*fixed); d, u_ = F(*PD), F(-PD[2], 0, PD[0]); c = m+d*off+u_*shift; q = B2S(c); Bx(K, (q[0], 0, q[2]), (.04, .56, .42), -math.degrees(math.asin(PD[2])))
        for s in (1, -1): K.tube([W((.30, .32*s, .28)), W((.30+.95*PD[0], .32*s, .28+.95*PD[2]))], .02)
        for s in (1, -1):
            o = c+A([s*.32, 0, 0]); q0 = W((.30, .32*s, .28)); K.tube([o, q0+d*(o-q0).dot(d)], .018)
        K.cyl(c+d*.05-A([.40, 0, 0]), c+d*.05+A([.40, 0, 0]), .018); [K.cyl(c+d*.05+A([s*.34, 0, 0]), c+d*.05+A([s*.39, 0, 0]), .15, .75) for s in (1, -1)]
    return g
PRK = many(pad((-.36, 0, .62), .80, -52, .36, .07), lambda K, P, t: Bx(K, (.02, 0, .325), (.34, .36, .06), -14, .25), lambda K, P, t: Bx(K, (.35, 0, .03), (1.5, .62, .05)), lambda K, P, t: Bx(K, (.0, 0, .16), (.10, .30, .28)), lambda K, P, t: K.tube([W((-.42, 0, .05)), W((-.42, 0, .52))], .03), lambda K, P, t: [K.tube([W((1.0, .32*s, .05)), W((1.0, .32*s, .28+.70*PD[2]/PD[0]))], .02) for s in (1, -1)])
E('Presse à cuisses', [PRS(.735), PRS(.43)], many(PRK, plate()), az=64, el=12, mark='ank.L')
E('Mollets à la presse', [PRS(.72, -14), PRS(.725, 28)], many(PRK, plate(.105, .13)), az=64, el=12, mark='ank.L')
def roller(front):
    def g(K, P, t):
        q = [P['ank.'+x]+P['T']['shin.'+x] @ A([0, -.085*front, .06]) for x in 'LR']; d = unit(q[0]-q[1]); K.cyl(q[1]-d*.09, q[0]+d*.09, .045, .3); k = P['kne.L']+A([.13, 0, 0]); K.tube([k, q[0]+d*.10], .018)
        K.cyl(P['kne.L']+A([.10, 0, 0]), P['kne.L']+A([.17, 0, 0]), .04, .5)
    return g
LX = merge(SIT(.52), dict(pitch=-10, arm=dict(to=(.02, .24, .55), hand=(.3, 0, -1), palm=(0, -1, 0), elbow=(-1, .3, 0), grip=1), leg=dict(u=(1, .10, .02))))
LX['leg'].pop('to')
LK = many(seat(.10, .52, .52), pad((-.20, 0, .92), .74, -10))
E('Leg extension', [merge(LX, dict(leg=dict(v=(-.12, .02, -1)))), merge(LX, dict(leg=dict(v=(1, .02, .02))))], many(LK, roller(1)), az=62, mark='ank.L')
E('Leg curl', [merge(LX, dict(leg=dict(v=(1, .02, -.05)))), merge(LX, dict(leg=dict(v=(-.35, .02, -1))))], many(LK, roller(-1), lambda K, P, t: rod(K, (.24, -.22, .725), (.24, .22, .725), .045, .3)), az=62, mark='ank.L')
CS = dict(arm=dict(u=(.06, .10, -1), v=(1, .02, .02), hand=(1, 0, 0), palm=(0, 0, -1)))
E('Chaise au mur', [dict(pos=(0, 0, .76), leg=dict(to=(.36, .12, .095), knee=(1, .1, .3)), arm=DOWN), dict(pos=(0, 0, .48), leg=dict(to=(.36, .12, .095), knee=(1, .1, .3)), arm=dict(u=(.35, .18, -1), v=(1, .0, -.35), hand=(1, 0, -.1), palm=(0, 0, -1)))], wall(-.155, 1.0), az=62, mark='pelvis')
E('Montée sur chaise', [dict(pos=(.03, 0, .90), pitch=8, legL=dict(to=(.40, .09, .545)), legR=dict(to=(-.02, .10, .095)), arm=dict(DOWN)), dict(pos=(.30, 0, 1.12), pitch=14, legL=dict(to=(.40, .09, .545)), legR=dict(to=(.05, .10, .38), foot=(1, .1, -.5), sole=(-.5, 0, -1)), arm=DOWN), dict(pos=(.40, 0, 1.35), legL=dict(to=(.40, .09, .545)), legR=dict(to=(.38, .10, .545)), arm=DOWN)], chair(.44, .45, 1), az=66, mark='pelvis')
# ===== Mollets =====
def HE(th, f=0., u=0., l=.11, bendk=0.):
    c, s_ = math.cos(math.radians(th)), math.sin(math.radians(th)); a = (f+.117-(.117*c-.073*s_), u+.022+(.117*s_+.073*c)); hz = a[1]+.805-bendk
    return dict(pos=(a[0]-.01, 0, hz), leg=dict(to=(a[0], l, a[1]), foot=(c, .15, -s_), sole=(-s_, 0, -c), toes=max(0, th)))
STEP = lambda u=.12: lambda K, P, t: Bx(K, (.20, 0, u/2), (.24, .60, u))
STP = lambda f, u, l=.0: lambda K, P, t: Bx(K, (f, l, u/2), (.24, .60, u))
CX = dict(foot=None)
def calf(names, a, b, extra, kit, **k): E(names, [merge(a, extra), merge(b, extra)], kit, mark='pelvis', **k)
MD = many(STP(.21, .12), lambda K, P, t: [Bx(K, (-.02, .15*s, P['sho.L'][2]+.10), (.26, .10, .06), 0, .3) for s in (1, -1)], lambda K, P, t: K.tube([W((.12, .15, P['sho.L'][2]+.12)), W((.44, .15, 1.62))], .02), lambda K, P, t: K.tube([W((.12, -.15, P['sho.L'][2]+.12)), W((.44, -.15, 1.62))], .02), lambda K, P, t: Bx(K, (.47, 0, .95), (.08, .44, 1.9), 0, .25))
calf('Mollets debout', HE(-16, .0, .12), HE(34, .0, .12), dict(arm=dict(to=(.24, .20, 1.50), hand=(.3, 0, 1), palm=(1, 0, 0), elbow=(.5, .7, -1), grip=1)), MD, az=60)
calf('Mollets sur marche', HE(-18, 0, .16), HE(34, 0, .16), dict(arm=dict(tp=(.03, .175, .99), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.4, 1, .2))), many(STP(.21, .16)), az=66)
calf('Mollets debout haltères', HE(0), HE(36), dict(arm=HB), db(.075), az=62)
calf('Mollets debout barre', HE(0), HE(36), dict(arm=BB), backbar(), az=52)
calf('Mollets debout au sol', HE(0), HE(36), dict(arm=DOWN), None, az=66)
WH = dict(arm=dict(to=(.44, .16, 1.26), hand=(.15, 0, 1), palm=(1, 0, 0), elbow=(-.2, .8, -1)))
def ONEL(k): k = dict(k); k['legL'] = k.pop('leg'); k['legR'] = dict(u=(.12, .07, -1), v=(-1, .02, -.35)); return merge(k, WH)
E('Mollets une jambe', [ONEL(HE(0, l=.05)), ONEL(HE(36, l=.05))], wall(.49), az=66, mark='pelvis')
calf('Mollets genoux fléchis', merge(HE(0, bendk=.10), dict(pos=(-.09, 0, .785), pitch=12, leg=dict(knee=(1, .1, 0)))), merge(HE(36, bendk=.10), dict(pos=(-.03, 0, .865), pitch=12, leg=dict(knee=(1, .1, 0)))), dict(arm=dict(tp=(.03, .175, .99), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.4, 1, .2))), None, az=66)
def MA(th): k = HE(th, .30, .08, .12); k['pos'] = (0, 0, .56); return k
E('Mollets assis', [merge(MA(-14), dict(arm=dict(to=(.36, .14, .70), hand=(.8, -.2, -.3), palm=(-.3, 0, -1), elbow=(-.6, 1, 0), grip=.5))), merge(MA(34), dict(arm=dict(to=(.36, .14, .765), hand=(.8, -.2, -.3), palm=(-.3, 0, -1), elbow=(-.6, 1, 0), grip=.5)))], many(seat(), STP(.50, .08), lambda K, P, t: (lambda q: (K.cyl(q-A([.24, 0, 0]), q+A([.24, 0, 0]), .05, .3), K.tube([q, W((.72, 0, .62)), W((.72, 0, .04))], .02)))((P['kne.L']+P['kne.R'])/2+A([0, .06, .105]))), az=62, mark='kne.L')
# ===== Cardio =====
def RUN(a, b, x, y): return [dict(pos=(0, 0, .90), pitch=8, **{a: dict(to=(.24, .08, .16), foot=(1, .1, .15), sole=(.15, 0, -1), toes=0), b: dict(u=(-.45, .06, -1), v=(-1, .02, -.05)), x: dict(u=(-.8, .20, -.8), v=(.75, -.1, .15), grip=.8), y: dict(u=(.45, .15, -1), v=(.8, -.45, .75), grip=.8)}), dict(pos=(0, 0, .885), pitch=8, **{a: dict(to=(-.02, .08, .095), foot=(1, .1, .0), sole=(0, 0, -1), toes=0), b: dict(u=(.30, .06, -1), v=(-1, .02, .10)), x: dict(u=(-.2, .20, -1), v=(.9, -.1, .3), grip=.8), y: dict(u=(-.1, .15, -1), v=(.9, -.3, .4), grip=.8)}), dict(pos=(.0, 0, .925), pitch=8, **{a: dict(to=(-.40, .08, .24), foot=(.6, .1, -.9), sole=(-.9, 0, -.6), toes=20), b: dict(u=(1, .06, -.45), v=(-.1, .02, -1)), x: dict(u=(.45, .15, -1), v=(.8, -.45, .75), grip=.8), y: dict(u=(-.8, .20, -.8), v=(.75, -.1, .15), grip=.8)})]
def runpose(ph):   # foulée continue : ph de 0 à 1
    k = dict(pos=(0, 0, .885+.025*math.cos(4*math.pi*ph)), pitch=9)
    for s, o in (('L', 0), ('R', .5)):
        q = (ph+o) % 1; c = math.cos(2*math.pi*q); th = 12+38*c; kn = 14+48*(1-math.cos(2*math.pi*(q-.10)))*(.5 if math.sin(2*math.pi*q) > 0 else 1.0)*.85+(30 if .55 < q < .85 else 0)*math.sin((q-.55)/.3*math.pi if .55 < q < .85 else 0)
        a, b = math.radians(th), math.radians(th-kn); k['leg'+s] = dict(u=(math.sin(a), .06, -math.cos(a)), v=(math.sin(b), .03, -math.cos(b)))
        e = math.radians(-8-34*c); f = e+math.radians(88); k['arm'+s] = dict(u=(math.sin(e), .20, -math.cos(e)), v=(math.sin(f), -.18, -math.cos(f)), grip=.8)
    return k
E('Course à pied', [runpose(i/10) for i in range(10)], lambda K, P, t: (Bx(K, (.06, 0, -.03), (1.66, .55, .08), 0, .25), [Bx(K, (.80, .27*s, .50), (.05, .05, 1.05)) for s in (1, -1)], Bx(K, (.78, 0, 1.05), (.10, .60, .16), -30)), az=66, loop=True, mark='ank.L')
def ell(ph):
    k = dict(pos=(0, 0, 1.13), pitch=3)
    for s, o in (('L', 0), ('R', .5)):
        q = 2*math.pi*(ph+o); f, u = .23*math.cos(q), .33+.09*math.sin(q); k['leg'+s] = dict(to=(f+.03, .11, u+.095), foot=(1, .05, -.18*math.cos(q+.5)), sole=(0, 0, -1)); k['arm'+s] = dict(to=(.36-.15*math.cos(q), .22, 1.38), hand=(.3, -.2, 1), palm=(.2, -1, 0), elbow=(-.6, .6, -1), grip=1)
    k['ped'] = 0; return k
def EL(K, P, t):
    Bx(K, (.05, 0, .03), (1.5, .5, .06)); Bx(K, (.62, 0, .70), (.09, .10, 1.35), 0, .25); K.cyl(W((-.62, .06, .34)), W((-.62, -.06, .34)), .24, .3); Bx(K, (.60, 0, 1.45), (.05, .26, .18), -20)
    for s, x in ((1, 'L'), (-1, 'R')):
        a = P['ank.'+x]+A([0, -.03, -.115]); K.box(a, (.13, .34, .03), dark=.5); K.tube([W((-.62, .11*s, .34))*A([1, 1, 1]), a, W((.62, .14*s, .42)), W((.60, .20*s, .85)), P['grip.'+x]-A([0, 0, .10]), P['grip.'+x]+A([0, 0, .10])], .016)
E('Vélo elliptique', [ell(i/10) for i in range(10)], EL, az=62, loop=True, mark='ank.L')
RW = dict(leg=dict(to=(.52, .10, .25), foot=(.7, .05, .7), sole=(.7, 0, -.7), knee=(0, .15, 1)))
RK = lambda K, P, t: (Bx(K, (.0, 0, .22), (1.75, .08, .06)), Bx(K, (-.82, 0, .10), (.05, .35, .20)), Bx(K, (P['pelvis'][1]*-1, 0, .285), (.26, .30, .05), 0, .3), Bx(K, (.60, 0, .24), (.03, .36, .26), -45, .25), K.cyl(W((.92, .07, .42)), W((.92, -.07, .42)), .25, .3), Bx(K, (.92, 0, .08), (.30, .40, .16)), K.tube([W((.80, 0, .55)), (P['grip.L']+P['grip.R'])/2], .005, .8), handle(.26)(K, P, t))
E('Rameur', [merge(RW, dict(pos=(.14, 0, .42), pitch=22, arm=dict(to=(.68, .12, .62), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(0, .6, -1), grip=1))), merge(RW, dict(pos=(-.20, 0, .42), pitch=10, arm=dict(to=(.42, .12, .68), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(-.4, .8, -1), grip=1))), merge(RW, dict(pos=(-.22, 0, .42), pitch=-20, arm=dict(to=(-.14, .13, .70), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(-1, .7, -.2), grip=1)))], RK, az=70, mark='pelvis')
# ===== Mobilité et étirements =====
HH = dict(tp=(.03, .175, .99), hand=(.6, -.3, -.6), palm=(0, -1, 0), elbow=(-.4, 1, .2))
E('Rotations de hanches', [dict(pos=(.10*math.cos(i*math.pi/5), .10*math.sin(i*math.pi/5), .875), pitch=-9*math.cos(i*math.pi/5), roll=-9*math.sin(i*math.pi/5), leg=dict(to=(0, .20, .095)), arm=HH) for i in range(10)], None, az=32, el=18, loop=True, mark='pelvis')
PG = dict(legL=dict(u=(.85, .55, -.10), v=(.18, -1, -.02), foot=(.1, -1, 0), sole=(1, 0, 0)), legR=dict(u=(-1, .10, -.12), v=(-1, .03, -.02), foot=(-1, 0, 0), sole=(0, 0, 1)))
E('Étirement du fessier (pigeon)', [dict(pos=(0, 0, .165), pitch=12, arm=dict(to=(.36, .24, .045), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(-1, .5, 0)), **PG), dict(pos=(0, 0, .15), pitch=62, bend=18, head=8, arm=dict(to=(.85, .20, .045), hand=(1, 0, 0), palm=(0, 0, -1), elbow=(-.2, 1, -.1)), **PG)], mat(-1.0, 1.0), az=52, el=16, mark='chest')
GW = dict(legL=dict(to=(.34, .10, .095), knee=(1, .05, .2)), legR=dict(u=(-.10, .12, -1), v=(-1, .02, .02), foot=(-.4, 0, -1), sole=(-1, 0, .4), toes=0), arm=dict(to=(.63, .18, 1.05), hand=(.1, 0, 1), palm=(1, 0, 0), elbow=(-.4, .6, -1)))
E('Mobilité chevilles (genou au mur)', [merge(GW, dict(pos=(-.02, 0, .46), legR=dict(u=(-.06, .12, -1)))), merge(GW, dict(pos=(.16, 0, .43), legR=dict(u=(-.55, .12, -1))))], wall(.69, .95, 1.5), az=66, mark='kne.L')
E('Rotations d\'épaules au bâton', [merge(ST, dict(arm=dict(u=(.45, .62, -1), v=(.5, .70, -1), hand=(.4, .5, -1), palm=(-1, 0, -.4), grip=1))), merge(ST, dict(arm=dict(u=(1, .75, .5), v=(1, .85, .5), hand=(1, .5, .5), palm=(.4, 0, -1), grip=1))), merge(ST, dict(arm=dict(u=(.0, .75, 1), v=(-.05, .85, 1), hand=(0, .5, 1), palm=(1, 0, 0), grip=1))), merge(ST, dict(arm=dict(u=(-.55, 1, .15), v=(-.7, 1, .1), hand=(-.7, .7, .1), palm=(.2, 0, 1), grip=1)))], handle(.80, .013, .5), az=35, mark='grip.L')
DO = lambda K, P, t: ([Bx(K, (.10, .47*s, 1.0), (.10, .07, 2.0)) for s in (1, -1)], Bx(K, (.10, 0, 2.03), (.10, 1.01, .07)))
E('Étirement pectoraux (cadre de porte)', [dict(pos=(-.03, 0, .90), leg=dict(to=(0, .10, .095)), arm=dict(u=(.10, 1, .0), v=(.05, .05, 1), hand=(0, 0, 1), palm=(1, 0, 0))), dict(pos=(.17, 0, .855), pitch=7, legL=dict(to=(.36, .09, .095)), legR=dict(to=(-.10, .10, .12), foot=(1, .15, -.2), sole=(-.2, 0, -1)), arm=dict(u=(-.55, 1, .0), v=(.05, .05, 1), hand=(0, 0, 1), palm=(1, 0, 0)))], DO, az=38, mark='chest')
M['Étirement pectoraux (cadre de porte)']['keys'][0].pop('leg'); M['Étirement pectoraux (cadre de porte)']['keys'][0].update(legL=dict(to=(.10, .09, .095)), legR=dict(to=(-.10, .10, .095), foot=(1, .15, 0), sole=(0, 0, -1)))
SL = dict(pos=(0, 0, .115), leg=dict(knee=(.05, 0, 1), u=(1, .10, .02), v=(1, .06, -.04), foot=(.1, .05, 1), sole=(1, 0, -.1)))
E('Étirement ischio-jambiers', [merge(SL, dict(pitch=-4, arm=dict(to=(.36, .16, .24), hand=(1, 0, -.2), palm=(0, 0, -1), elbow=(-.5, .8, -.3)))), merge(SL, dict(pitch=38, bend=34, head=10, arm=dict(to=(.76, .14, .20), hand=(1, -.1, .1), palm=(0, -.6, -1), elbow=(-.2, 1, -.4))))], mat(-.45, 1.0), az=72, mark='chest')
E('Étirement quadriceps', [dict(pos=(0, 0, .9), legR=dict(to=(0, .09, .095)), legL=dict(u=(.03, .08, -1), v=(-.12, .02, -1)), armL=dict(u=(-.05, .13, -1), v=(.02, .06, -1), hand=(0, 0, -1), palm=(0, -1, 0)), armR=dict(to=(.44, .16, 1.26), hand=(.15, 0, 1), palm=(1, 0, 0), elbow=(-.2, .8, -1))), dict(pos=(0, 0, .9), legR=dict(to=(0, .09, .095)), legL=dict(u=(-.06, .08, -1), v=(-.42, .02, 1)), armL=dict(to=(-.26, .13, .885), hand=(-.3, -.1, -1), palm=(.8, -.4, 0), elbow=(-1, .6, 0), grip=.8), armR=dict(to=(.44, .16, 1.26), hand=(.15, 0, 1), palm=(1, 0, 0), elbow=(-.2, .8, -1)))], wall(.49), az=115, mark='ank.L')
WM = dict(arm=dict(to=(.52, .17, 1.28), hand=(.15, 0, 1), palm=(1, 0, 0), elbow=(-.2, .8, -1)), legL=dict(to=(.24, .10, .095)), legR=dict(to=(-.42, .10, .10), foot=(1, .1, 0), sole=(0, 0, -1)))
E('Étirement mollets', [merge(WM, dict(pos=(-.14, 0, .84), pitch=6)), merge(WM, dict(pos=(.04, 0, .755), pitch=20, head=-12))], wall(.57), az=66, mark='pelvis')
E('Étirement épaule croisée', [merge(ST, dict(armL=dict(u=(1, .25, .0), v=(1, .15, 0), hand=(1, 0, 0), palm=(0, 0, -1)), armR=dict(DOWN))), merge(ST, dict(twist=6, armL=dict(u=(.75, -1, .02), v=(.12, -1, .02), hand=(.0, -1, 0), palm=(-1, 0, 0)), armR=dict(to=(.33, -.02, 1.30), hand=(-.1, -.45, 1), palm=(-1, 0, 0), elbow=(.6, .6, -1), grip=.5)))], None, az=28, mark='grip.L')
E('Étirement triceps', [merge(ST, dict(armL=dict(u=(.1, .22, 1), v=(0, .05, 1), hand=(0, 0, 1), palm=(1, 0, 0)), armR=dict(DOWN))), merge(ST, dict(armL=dict(u=(-.12, .10, 1), v=(-.38, -.42, -1), hand=(-.1, -.3, -1), palm=(1, 0, 0)), armR=dict(to=(-.03, -.18, 1.67), hand=(-.2, -1, .1), palm=(-.2, -.1, -1), elbow=(.3, 1, .3), grip=.6)))], None, az=25, mark='grip.L')

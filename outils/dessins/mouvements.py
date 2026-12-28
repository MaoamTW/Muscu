"""mouvements.py — Départ, arrivée et matériel de chaque exercice. Repère : (avant, dehors, haut) en mètres."""
from moteur import *
M = {}
def merge(a, b):
    o = dict(a)
    for k, v in b.items(): o[k] = merge(o[k], v) if isinstance(v, dict) and isinstance(o.get(k), dict) else v
    return o
def E(names, keys, kit=None, az=50, el=10, loop=False, mark=None):
    for n in ([names] if isinstance(names, str) else names): M[n] = dict(keys=keys, kit=kit, az=az, el=el, loop=loop, mark=mark)
def E2(names, base, a, b, kit=None, **k): E(names, [merge(base, a), merge(merge(base, a), b)], kit, **k)
# ---- matériel ----
def W(p): return F(*p)
def Bx(K, c, size, pitch=0, dark=0): K.box(W(c), (size[1], size[0], size[2]), rot((1, 0, 0), pitch), dark)
def rod(K, a, b, r, dark=0): K.cyl(W(a), W(b), r, dark)
def plates(K, m, d, L, r, n=2):
    for q in (-1, 1):
        for i in range(n): K.cyl(m+d*q*(L+i*.055), m+d*q*(L+.045+i*.055), r-(.05*i), .75)
def bar(L=.50, r=.2, n=2, long=.68):
    def f(K, P, t): a, b = P['grip.L'], P['grip.R']; d = unit(a-b); m = (a+b)/2; K.cyl(m-d*long, m+d*long, .013); plates(K, m, d, L, r, n)
    return f
def backbar(p=(-.115, 1.405), L=.50, r=.2):
    def f(K, P, t):
        T = P['T']['chest']; m = P['chest']+T @ (F(p[0], 0, p[1])-J['chest']); d = unit(T @ A([1., 0, 0])); K.cyl(m-d*.68, m+d*.68, .013); plates(K, m, d, L, r)
    return f
def ezbar(K, P, t): bar(.33, .13, 1, .42)(K, P, t)
def db(r=.055, w=.05, h=.055, sides='LR', ax=None):
    def f(K, P, t):
        for x in sides:
            g = P['grip.'+x]; d = P['hax.'+x] if ax is None else W(ax); K.cyl(g-d*h, g+d*h, .014)
            for q in (-1, 1): K.cyl(g+d*q*h, g+d*q*(h+w), r, .75)
    return f
def bench(f0, f1, u=.45, w=.28):
    def f(K, P, t):
        Bx(K, ((f0+f1)/2, 0, u-.035), (abs(f1-f0), w, .07), 0, .25)
        for q in (f0+(.12 if f1 > f0 else -.12), f1-(.12 if f1 > f0 else -.12)): Bx(K, (q, 0, (u-.07)/2), (.05, .05, u-.07)); Bx(K, (q, 0, .015), (.05, .42, .03))
    return f
def pad(c, L, ang, w=.30, th=.06, dark=.25): return lambda K, P, t: Bx(K, c, (th, w, L), ang, dark)
def seat(f=-.03, u=.45, L=.40, w=.34, post=True):
    def g(K, P, t):
        Bx(K, (f, 0, u-.03), (L, w, .06), 0, .25)
        if post: Bx(K, (f, 0, (u-.06)/2), (.07, .07, u-.06)); Bx(K, (f, 0, .015), (.45, .40, .03))
    return g
def inclined(back=-45, u=.45):
    c, s_ = math.cos(math.radians(back)), math.sin(math.radians(back)); L = .74
    return many(seat(.02, u, .34, .28), pad((-.17+s_*L/2, 0, u+.0+c*L/2), L, back, .28))
def chair(f=0, u=.45, back=-1, w=.40):
    def g(K, P, t):
        Bx(K, (f, 0, u-.02), (.40, w, .04))
        for a in (-.18, .18):
            for b in (-w/2+.02, w/2-.02): rod(K, (f+a, b, 0), (f+a, b, u-.04), .016)
        if back:
            for b in (-w/2+.02, w/2-.02): rod(K, (f+back*.18, b, u), (f+back*.20, b, u+.45), .016)
            Bx(K, (f+back*.198, 0, u+.36), (.025, w, .16))
    return g
def box(f, u=.35, L=.40, w=.55): return lambda K, P, t: Bx(K, (f, 0, u/2), (L, w, u))
def wall(f, w=.95, h=1.95): return lambda K, P, t: Bx(K, (f, 0, h/2), (.05, w, h))
def mat(f0=-.95, f1=.95, w=.62): return lambda K, P, t: Bx(K, ((f0+f1)/2, 0, .006), (f1-f0, w, .012))
def tower(f, u, l=0, to=('grip.L', 'grip.R'), split=False, h=None, w=.10):
    """colonne de poulie : câble de la poulie (hauteur u) vers la prise"""
    def g(K, P, t):
        q = W((f, l, u)); s_ = 1 if f > 0 else -1; Bx(K, (f+s_*.09, l, (h or max(u+.12, .9))/2), (.10, w, h or max(u+.12, .9)), 0, .25); Bx(K, (f+s_*.09, l, .02), (.42, .42, .04)); K.cyl(q-A([.02, 0, 0]), q+A([.02, 0, 0]), .045)
        if split: [K.tube([q, P[x]], .005, .8) for x in to]
        else: K.tube([q, sum(P[x] for x in to)/len(to)], .005, .8)
    return g
def handle(half=.24, r=.013, dark=.5):
    def g(K, P, t): a, b = P['grip.L'], P['grip.R']; d = unit(a-b); m = (a+b)/2; h = max(half, np.linalg.norm(a-b)/2+.05); K.cyl(m-d*h, m+d*h, r, dark)
    return g
def pullbar(f=0, u=2.12, w=.62):
    def g(K, P, t):
        rod(K, (f, -w, u), (f, w, u), .017)
        for q in (-w, w): Bx(K, (f, q, (u+.05)/2), (.06, .06, u+.05)); Bx(K, (f, q, .015), (.5, .07, .03))
    return g
def many(*fs): return lambda K, P, t: [f(K, P, t) for f in fs if f]
def line(a, b, r=.012, dark=0): return lambda K, P, t: K.tube([P[x] if isinstance(x, str) else W(x) for x in (a, b)], r, dark)
# ---- positions de base ----
DOWN = dict(u=(0, .13, -1), v=(.12, .06, -1))
ST = dict(pos=(0, 0, .9), leg=dict(to=(0, .12, .095)), arm=DOWN)
KN = dict(pos=(-.03, 0, .895), leg=dict(to=(0, .12, .095)))
def SIT(u=.45, ff=.42, l=.17): return dict(pos=(0, 0, u+.11), leg=dict(to=(ff, l, .095)), arm=DOWN)
def LIE(u=0, bent=True, ff=.38): return dict(pos=(0, 0, u+.115), pitch=-90, head=8 if u == 0 else 0, leg=dict(to=(ff, .14 if u == 0 else .24, .095)) if bent else dict(u=(1, .06, 0), v=(1, .05, -.02)), arm=dict(u=(1, .35, -.1), v=(1, .1, -.12), palm=(0, 0, -1), hand=(1, 0, 0)))
PRONE = dict(pos=(0, 0, .125), pitch=90, head=-8, leg=dict(u=(-1, .08, 0), v=(-1, .06, -.03), foot=(-1, 0, -.25), sole=(0, 0, 1)), arm=dict(u=(1, .35, -.05), v=(1, .1, -.05), hand=(1, 0, 0), palm=(0, 0, -1)))
FLAT = dict(hand=(1, 0, 0), palm=(0, 0, -1), grip=0)
def PLK(us, ua=.145, fa=0., hip=0., knee=False):
    """gainage : chevilles en fa, épaules à la hauteur us ; hip relève le bassin"""
    L = 1.26; an = math.asin((us-ua)/L); c, s_ = math.cos(an), math.sin(an); p = .805
    d = dict(pos=(fa+p*c-hip*s_, 0, ua+p*s_+hip*c), pitch=90-math.degrees(an), leg=dict(to=(fa, .08, ua), foot=(.12, 0, -1), sole=(-1, 0, .12), knee=(.3, .1, -1), toes=70), head=-14)
    d['sh'] = fa+L*c; return d
def KNEEL(us, fk=0.):   # à genoux, corps aligné des genoux aux épaules
    L = .855; an = math.asin((us-.06)/L); c, s_ = math.cos(an), math.sin(an); p = .40
    return dict(pos=(fk+p*c, 0, .06+p*s_), pitch=90-math.degrees(an), leg=dict(u=(-c, .06, -s_), v=(-1, 0, .25), foot=(-1, 0, .1), sole=(-.1, 0, 1)), head=-14, sh=fk+L*c)
QUAD = dict(pos=(0, 0, .46), pitch=78, head=-12, leg=dict(u=(0, .06, -1), v=(-1, .02, -.02), foot=(-1, 0, -.12), sole=(0, 0, 1)), arm=dict(to=(.50, .19, .045), elbow=(-1, .3, 0), **FLAT))
UP = dict(hand=(0, 0, 1), palm=(1, 0, 0), grip=1)
exec(open('liste.py').read())
exec(open('liste2.py').read())

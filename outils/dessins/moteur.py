"""moteur.py — Personnage 3D posé par calcul, puis dessiné au trait noir sur feuille blanche.
Repère des poses : (avant, dehors, haut) en mètres. « dehors » est positif vers l'extérieur de chaque côté."""
import bpy, glob, math, os, numpy as np
A = np.array
def unit(v): v = A(v, float); n = np.linalg.norm(v); return v / n if n > 1e-9 else v
def rot(axis, deg):
    a = unit(axis); t = math.radians(deg); c, s = math.cos(t), math.sin(t); x, y, z = a
    return A([[c+x*x*(1-c), x*y*(1-c)-z*s, x*z*(1-c)+y*s], [y*x*(1-c)+z*s, c+y*y*(1-c), y*z*(1-c)-x*s], [z*x*(1-c)-y*s, z*y*(1-c)+x*s, c+z*z*(1-c)]])
def frame(d, s):
    d = unit(d); s = A(s, float); s = s - d * s.dot(d)
    if np.linalg.norm(s) < 1e-4: s = np.cross(d, [0.3, .5, .8]); s -= d * s.dot(d)
    s = unit(s); return np.stack([d, s, np.cross(d, s)], 1)
def slerp(a, b, t):
    a, b = A(a, float), A(b, float); la, lb = np.linalg.norm(a), np.linalg.norm(b); a, b = a/la, b/lb
    w = math.acos(max(-1, min(1, a.dot(b))))
    return (a if w < 1e-4 else (a*math.sin((1-t)*w) + b*math.sin(t*w)) / math.sin(w))
F = lambda f, l, u, side=1: A([l*side, -f, u], float)   # vers le repère Blender (le corps regarde vers -Y)
B2S = lambda p: (-p[1], p[0], p[2])

J = dict(pelvis=(0, 0, .90), sp1=(0, .005, 1.0), sp2=(0, .01, 1.12), chest=(0, .02, 1.24), neck=(0, .025, 1.42), head=(0, -.005, 1.51), top=(0, -.03, 1.69),
         clav=(.025, -.0, 1.385), sho=(.187, .015, 1.355), elb=(.283, .008, 1.104), fmid=(.327, -.027, .995), wri=(.370, -.062, .888), knu=(.404, -.098, .800), pip=(.418, -.118, .757), tip=(.428, -.135, .705),
         hip=(.092, .0, .865), kne=(.126, -.004, .503), ank=(.172, .045, .095), ball=(.212, -.065, .022), toe=(.235, -.135, .018))
J = {k: A(v, float) for k, v in J.items()}
SIDED = ['clav', 'sho', 'elb', 'fmid', 'wri', 'knu', 'pip', 'tip', 'hip', 'kne', 'ank', 'ball', 'toe']
def JS(n, s): p = J[n].copy(); p[0] *= s if n in SIDED else 1; return p
BONES = [('pelvis', 'pelvis', 'sp1'), ('sp1', 'sp1', 'sp2'), ('sp2', 'sp2', 'chest'), ('chest', 'chest', 'neck'), ('neck', 'neck', 'head'), ('head', 'head', 'top')]
for s, x in ((1, '.L'), (-1, '.R')):
    BONES += [(n+x, a, b) for n, a, b in [('clav', 'clav', 'sho'), ('uarm', 'sho', 'elb'), ('fore1', 'elb', 'fmid'), ('fore2', 'fmid', 'wri'), ('hand', 'wri', 'knu'), ('thigh', 'hip', 'kne'), ('shin', 'kne', 'ank'), ('foot', 'ank', 'ball'), ('toes', 'ball', 'toe')]]
SG = lambda n: -1 if n.endswith('.R') else 1

class Corps:
    def __init__(self, cache, sex='male'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.S = bpy.context.scene
        f = cache + f'/corps-{sex}.npz'
        if not os.path.exists(f): self.prepare(f, sex)
        d = np.load(f); self.v, self.faces, self.w, self.fv = d['v'], d['f'], d['w'], d['fv']
        self.names = [b[0] for b in BONES] + ['fing1.L', 'fing2.L', 'fing1.R', 'fing2.R']
        self.vh = np.c_[self.v, np.ones(len(self.v))]
        z, x = self.v[:, 2], np.abs(self.v[:, 0])
        self.dark = np.clip(.5+np.minimum(z-.70, .975-z)/.03, 0, 1)*(x < .235)
        self.w /= self.w.sum(1, keepdims=True)
        self.body = self.mesh('corps', self.v, self.faces, True)
        self.gear = None; self.scene()

    def prepare(self, f, sex):
        lib = glob.glob('/private/tmp/claude-501/s/500435857341/scratchpad/hbm/x/*/human_base_meshes_bundle.blend')[0]
        with bpy.data.libraries.load(lib) as (a, b): b.objects = [f'GEO-body_{sex}_realistic', f'GEO-body_{sex}_realistic.eye.L', f'GEO-body_{sex}_realistic.eye.R']
        o = b.objects[0]; C = self.S.collection
        for e in b.objects: C.objects.link(e)
        bpy.context.view_layer.update()
        base = A([o.matrix_world @ q.co for q in o.data.vertices]); xc = (base[:, 0].min()+base[:, 0].max())/2; z0 = base[:, 2].min(); off = A([xc, 0, z0])
        for m in o.modifiers:
            if m.type == 'MULTIRES': m.levels = m.render_levels = 1
        dg = bpy.context.evaluated_depsgraph_get(); vs, fs, n = [], [], 0
        for e in b.objects:
            m = e.evaluated_get(dg).to_mesh(); vs.append(A([e.matrix_world @ q.co for q in m.vertices]) - off); fs += [[i+n for i in p.vertices] for p in m.polygons]; n += len(m.vertices)
            if e is o: nb = n; me = bpy.data.meshes.new('b'); me.from_pydata(vs[0].tolist(), [], [list(p.vertices) for p in m.polygons])
        for e in b.objects: bpy.data.objects.remove(e)
        ob = bpy.data.objects.new('b', me); C.objects.link(ob)
        ar = bpy.data.objects.new('r', bpy.data.armatures.new('r')); C.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode='EDIT')
        for nme, a, b2 in BONES:
            e = ar.data.edit_bones.new(nme); s = SG(nme); e.head = JS(a, s); e.tail = JS(b2, s)
            if nme.startswith('hand'): e.tail = JS('tip', s)
        bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(True); ar.select_set(True); bpy.context.view_layer.objects.active = ar
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        W = np.zeros((n, len(BONES)+4)); idx = {g.index: [b3[0] for b3 in BONES].index(g.name) for g in ob.vertex_groups}
        for q in ob.data.vertices:
            for g in q.groups: W[q.index, idx[g.group]] = g.weight
        h = [b3[0] for b3 in BONES].index('head'); W[nb:, h] = 1
        bad = np.where(W.sum(1) < .05)[0]; print('sans poids', len(bad))
        V = np.concatenate(vs)
        for i in bad: W[i, h if V[i, 2] > 1.45 else int(np.argmin([np.linalg.norm(V[i]-(JS(a, SG(k))+JS(c, SG(k)))/2) for k, a, c in BONES]))] = 1
        # doigts : la main au-delà des phalanges, sauf le pouce
        for s, k in ((1, 0), (-1, 2)):
            hi = [b3[0] for b3 in BONES].index('hand' + ('.L' if s > 0 else '.R')); d = unit(JS('tip', s)-JS('knu', s)); t = (V-JS('knu', s)).dot(d); L = np.linalg.norm(J['pip']-J['knu'])
            thumb = ((V-JS('knu', s)) @ A([-s*.35, -1, 0]) / 1.06 > .034) & (t < .03)
            a = np.clip((t+.008)/.016, 0, 1) * ~thumb; b4 = np.clip((t-L+.007)/.014, 0, 1); w = W[:, hi].copy()
            W[:, hi] = w*(1-a); W[:, len(BONES)+k] = w*a*(1-b4); W[:, len(BONES)+k+1] = w*a*b4
        m = max(map(len, fs)); np.savez_compressed(f, v=V, f=A([p+[-1]*(m-len(p)) for p in fs]), fv=A([len(p) for p in fs]), w=W)
        bpy.data.objects.remove(ob); bpy.data.objects.remove(ar)

    def mesh(self, name, v, faces, smooth):
        me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], [[i for i in p if i >= 0] for p in faces.tolist()]); 
        if smooth: me.shade_smooth()
        a = me.attributes.new('tag', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.full(len(v), .1), self.dark, np.zeros(len(v)), np.ones(len(v))].ravel().astype('f'))
        o = bpy.data.objects.new(name, me); self.S.collection.objects.link(o); return o

    def scene(self):
        S = self.S; S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 1; S.render.filter_size = 0
        S.view_settings.view_transform = 'Raw'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '32'; S.render.image_settings.color_mode = 'RGBA'; S.render.film_transparent = True
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.clip_end = 50; self.cam = bpy.data.objects.new('c', c); S.collection.objects.link(self.cam); S.camera = self.cam
        self.mats = []
        for k in range(2):
            m = bpy.data.materials.new('m%d' % k); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); L = m.node_tree.links; e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0])
            if k == 0: g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY_ADD'; mp.inputs[1].default_value = (.5,)*3; mp.inputs[2].default_value = (.5,)*3; L.new(g.outputs['Normal'], mp.inputs[0]); L.new(mp.outputs[0], e.inputs[0])
            else:
                at = N.new('ShaderNodeAttribute'); at.attribute_name = 'tag'; cd = N.new('ShaderNodeCameraData'); sp = N.new('ShaderNodeSeparateColor'); cb = N.new('ShaderNodeCombineColor'); L.new(at.outputs['Color'], sp.inputs[0]); L.new(sp.outputs[0], cb.inputs[0]); L.new(sp.outputs[1], cb.inputs[1]); L.new(cd.outputs['View Z Depth'], cb.inputs[2]); L.new(cb.outputs[0], e.inputs[0])
            self.mats.append(m)

    # ---------- pose ----------
    def solve(self, p):
        """p : dictionnaire de pose. Renvoie les sommets et les articulations (repère Blender)."""
        T, H = {}, {}   # rotation et origine de chaque os
        yaw = rot((0, 0, 1), p.get('yaw', 0)); base = yaw @ rot((0, 1, 0), p.get('roll', 0)) @ rot((1, 0, 0), p.get('pitch', 0))
        pos = F(*p.get('pos', (0, 0, .9))); b = p.get('bend', 0); tw = p.get('twist', 0); sb = p.get('side', 0)
        chain = [('pelvis', 'pelvis', 0), ('sp1', 'sp1', .34), ('sp2', 'sp2', .36), ('chest', 'chest', .30), ('neck', 'neck', 0), ('head', 'head', 0)]
        R = base @ rot((1, 0, 0), p.get('tilt', 0)); pt = pos; prev = 'pelvis'
        for n, j, k in chain:
            if n != 'pelvis': pt = pt + R @ (J[j]-J[prev])
            if n == 'sp1': R = R @ rot((1, 0, 0), -p.get('tilt', 0))
            if k: R = R @ rot((0, 0, 1), tw*k) @ rot((0, 1, 0), sb*k) @ rot((1, 0, 0), b*k)
            if n in ('neck', 'head'): R = R @ rot((1, 0, 0), p.get('head', 0)/2) @ rot((0, 0, 1), p.get('look', 0)/2)
            T[n], H[n] = R, pt; prev = j
        P = {}; ch = T['chest']; fwd = ch @ A([0, -1, 0]); pf = T['pelvis'] @ A([0, -1, 0])
        for s, x in ((1, '.L'), (-1, '.R')):
            g = {**p.get('arm', {}), **p.get('armL' if s > 0 else 'armR', {})}
            S = lambda v: F(*v, side=s)
            for key, bone, jn in (('tc', 'chest', 'chest'), ('th', 'head', 'head'), ('tp', 'pelvis', 'pelvis')):   # cible attachée au buste, à la tête ou au bassin
                if key in g:
                    BR = T[bone]; q = B2S(H[bone]+BR @ (S(g[key])-J[jn])); g['to'] = (q[0], q[1]*s, q[2])
                    for k2 in ('hand', 'palm', 'elbow'):
                        if k2 in g: q = B2S(BR @ S(g[k2])); g[k2] = (q[0], q[1]*s, q[2])
            cb = H['chest'] + ch @ (JS('clav', s)-J['chest']); rs = ch @ (JS('sho', s)-JS('clav', s)); La, Lf = np.linalg.norm(J['elb']-J['sho']), np.linalg.norm(J['wri']-J['elb'])
            up, out = ch @ A([0, 0, 1]), ch @ A([s, 0, 0]); lift = g.get('shrug', 0); sho = cb+rs
            hd = S(g['hand']) if 'hand' in g else None
            for _ in range(5):
                if 'to' in g:
                    tgt = S(g['to']); hv = unit(hd) if hd is not None else unit(tgt-(P.get('elb'+x, sho))); w = tgt-hv*.088
                    dd = w-sho; L = min(np.linalg.norm(dd), (La+Lf)*.998); dd = unit(dd); ca = (La*La+L*L-Lf*Lf)/(2*La*L); ca = max(-1, min(1, ca)); pole = S(g.get('elbow', (-.5, .6, -.5))); pole = pole-dd*pole.dot(dd); pole = unit(pole)
                    el = sho+dd*La*ca+pole*La*math.sqrt(1-ca*ca); wr = sho+dd*L; P['elb'+x] = el
                else:
                    el = sho+unit(S(g.get('u', (0, .12, -1))))*La; wr = el+unit(S(g.get('v', (.12, .08, -1))))*Lf
                du = unit(el-sho); e = math.degrees(math.asin(max(-1, min(1, du.dot(up))))); a = max(0, e+25)*.28+lift
                Rc = rot(np.cross(out, up), a) @ rot(up*s, g.get('pro', max(0, du.dot(fwd))*14)*1.0) @ ch if True else ch
                sho = cb+Rc @ (JS('sho', s)-JS('clav', s))
            df = unit(wr-el); bend = np.linalg.norm(df-du*df.dot(du)); hint = -S(g['elbow']) if 'elbow' in g else (fwd if abs(du.dot(fwd)) < .85 else up)
            sv = df-du*df.dot(du) if bend > .12 else hint; ax = unit(np.cross(du, frame(du, sv)[:, 1]))
            r0u, r0f = unit(JS('elb', s)-JS('sho', s)), unit(JS('wri', s)-JS('elb', s)); f0 = A([0, -1, 0.]); ax0 = unit(np.cross(r0u, frame(r0u, f0)[:, 1]))
            Ru = np.stack([du, ax, np.cross(du, ax)], 1) @ np.stack([r0u, ax0, np.cross(r0u, ax0)], 1).T
            fr = lambda d, q: frame(d, q); Rf = fr(df, ax) @ fr(r0f, ax0).T
            dh = unit(hd) if hd is not None else df; r0h = unit(JS('knu', s)-JS('wri', s)); p0 = A([-s*.86, .3, -.2])
            if 'palm' in g: Rh = frame(dh, S(g['palm'])) @ frame(r0h, p0).T
            else:
                q = Rf @ p0; mn = np.cross(df, dh); an = math.degrees(math.asin(min(1, np.linalg.norm(mn)))) if df.dot(dh) > 0 else 90; Rh = frame(dh, (rot(mn, an) if np.linalg.norm(mn) > 1e-3 else np.eye(3)) @ q) @ frame(r0h, p0).T
            if 'pron' in g: Rh = rot(dh, s*g['pron']) @ Rh
            # torsion de l'avant-bras : la moitié de celle de la main
            pp = Rh @ p0; pp = pp-df*pp.dot(df); qq = Rf @ p0; qq = qq-df*qq.dot(df); an = 0
            if np.linalg.norm(pp) > .2 and np.linalg.norm(qq) > .2: pp, qq = unit(pp), unit(qq); an = math.degrees(math.atan2(np.cross(qq, pp).dot(df), qq.dot(pp)))
            Rf1 = rot(df, an*.30) @ Rf; Rf2 = rot(df, an*.75) @ Rf
            c = g.get('grip', p.get('grip', 0)); hx = Rh @ np.cross(r0h, p0); wv = Rh @ p0
            T['clav'+x], H['clav'+x] = Rc, cb; T['uarm'+x], H['uarm'+x] = Ru, sho; T['fore1'+x], H['fore1'+x] = Rf1, el; T['fore2'+x], H['fore2'+x] = Rf2, el+Rf1 @ (JS('fmid', s)-JS('elb', s))
            T['hand'+x], H['hand'+x] = Rh, wr; kn = wr+Rh @ (JS('knu', s)-JS('wri', s)); R1 = rot(hx, 72*c) @ Rh; T['fing1'+x], H['fing1'+x] = R1, kn; pi = kn+R1 @ (JS('pip', s)-JS('knu', s)); T['fing2'+x], H['fing2'+x] = rot(hx, 95*c) @ R1, pi
            P.update({'sho'+x: sho, 'elb'+x: el, 'wri'+x: wr, 'grip'+x: wr+dh*.088+unit(wv)*.022*c, 'hdir'+x: dh, 'hax'+x: unit(np.cross(dh, wv)), 'palm'+x: unit(wv)})
            # jambe
            g = {**p.get('leg', {}), **p.get('legL' if s > 0 else 'legR', {})}; pv = T['pelvis']; hip = H['pelvis']+pv @ (JS('hip', s)-J['pelvis']); Lt, Ls = np.linalg.norm(J['kne']-J['hip']), np.linalg.norm(J['ank']-J['kne'])
            if 'to' in g:
                dd = S(g['to'])-hip; L = min(np.linalg.norm(dd), (Lt+Ls)*.9995); dd = unit(dd); ca = (Lt*Lt+L*L-Ls*Ls)/(2*Lt*L); ca = max(-1, min(1, ca)); pole = S(g['knee']) if 'knee' in g else pf+S((0, .25, 0)); pole = unit(pole-dd*pole.dot(dd)); kn = hip+dd*Lt*ca+pole*Lt*math.sqrt(1-ca*ca); an_ = hip+dd*L
            else: kn = hip+unit(S(g.get('u', (0, .06, -1))))*Lt; an_ = kn+unit(S(g.get('v', (0, .06, -1))))*Ls; pole = S(g['knee']) if 'knee' in g else pf
            dt, ds = unit(kn-hip), unit(an_-kn); q = ds-dt*ds.dot(dt); sv = q if np.linalg.norm(q) > .15 else -pole; ax = unit(np.cross(dt, frame(dt, sv)[:, 1])); r0t, r0s = unit(JS('kne', s)-JS('hip', s)), unit(JS('ank', s)-JS('kne', s)); ax0 = unit(np.cross(r0t, frame(r0t, A([0, 1., 0]))[:, 1]))
            Rt = frame(dt, ax) @ frame(r0t, ax0).T; Rs = frame(ds, ax) @ frame(r0s, ax0).T
            r0 = unit(JS('ball', s)-JS('ank', s)); flat0 = unit(A([r0[0], r0[1], 0])); ft = S(g['foot']) if 'foot' in g else (Rs @ flat0 if 'free' in g or 'to' not in g else unit(A([0.0, 0, 0])+S((1, .22, 0))))
            Rk = frame(ft, S(g['sole']) if 'sole' in g else (Rs @ r0s)) @ frame(flat0, r0s).T if 'foot' in g and abs(unit(ft)[2]) > .3 else frame(ft, S(g['sole']) if 'sole' in g else (0, 0, -1) if 'foot' in g or ('to' in g and 'free' not in g) else Rs @ r0s) @ frame(flat0, (0, 0, -1.)).T
            T['thigh'+x], H['thigh'+x] = Rt, hip; T['shin'+x], H['shin'+x] = Rs, kn; T['foot'+x], H['foot'+x] = Rk, an_; bl = an_+Rk @ (JS('ball', s)-JS('ank', s)); T['toes'+x], H['toes'+x] = rot(Rk @ A([1., 0, 0]), -g.get('toes', 0)) @ Rk, bl
            P.update({'hip'+x: hip, 'kne'+x: kn, 'ank'+x: an_, 'ball'+x: bl, 'fdir'+x: Rk @ flat0, 'sole'+x: Rk @ A([0, 0, -1.])})
        P.update({k: H[k] for k in ('pelvis', 'sp1', 'sp2', 'chest', 'neck', 'head')}); P['T'] = T
        rest = {n: JS(a, SG(n)) for n, a, _ in BONES}
        for s, x in ((1, '.L'), (-1, '.R')): rest['fing1'+x] = JS('knu', s); rest['fing2'+x] = JS('pip', s)
        M = np.stack([np.c_[T[n], H[n]-T[n] @ rest[n]] for n in self.names])
        v = np.einsum('vb,bij,vj->vi', self.w, M, self.vh); return v, P

    # ---------- rendu ----------
    def draw(self, frames, out, az=50, el=10, size=520, pad=.06):
        """frames : liste de (sommets, matériel). Écrit une bande d'images et renvoie (largeur, hauteur, échelle, projection)."""
        a, e = math.radians(az), math.radians(el); view = A([math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)]); right = A([math.cos(a), math.sin(a), 0]); up = np.cross(view, right)
        pts = np.concatenate([np.concatenate([v[::7]]+([g[0]] if len(g[0]) else [])) for v, g in frames]); X, Y = pts @ right, pts @ up; x0, x1, y0, y1 = X.min(), X.max(), Y.min(), Y.max()
        w, h = x1-x0, y1-y0; w += 2*pad*max(w, h); h += 2*pad*max(w, h)*.7; cx, cy = (x0+x1)/2, (y0+y1)/2
        w = max(w, h*.8); h = max(h, w*.62); k = size/max(w, h); W, Hh = int(round(w*k/8)*8), int(round(h*k/8)*8); S = self.S; Q = 2
        S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = W*Q, Hh*Q, 100; self.cam.data.ortho_scale = max(w, h)
        from mathutils import Matrix
        R = np.stack([right, up, view], 1); m = np.eye(4); m[:3, :3] = R; m[:3, 3] = right*cx+up*cy+view*(pts @ view).max()+view*2; self.cam.matrix_world = Matrix(m.tolist()); far = (pts@view).max()+2
        res = []
        for v, g in frames:
            self.body.data.vertices.foreach_set('co', v.ravel().astype('f')); self.body.data.update()
            if self.gear: d = self.gear.data; bpy.data.objects.remove(self.gear); bpy.data.meshes.remove(d); self.gear = None
            if len(g[0]):
                me = bpy.data.meshes.new('g'); me.from_pydata(g[0].tolist(), [], g[1]); at = me.attributes.new('tag', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[g[2], g[3], np.zeros(len(g[2])), np.ones(len(g[2]))].ravel().astype('f')); self.gear = bpy.data.objects.new('g', me); S.collection.objects.link(self.gear)
            im = []
            for k2 in range(2):
                for o in (self.body, self.gear):
                    if o: o.data.materials.clear(); o.data.materials.append(self.mats[k2])
                S.render.filepath = out+'.tmp.exr'; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(out+'.tmp.exr'); i.colorspace_settings.name = 'Non-Color'; q = np.empty(W*Q*Hh*Q*4, 'f'); i.pixels.foreach_get(q); bpy.data.images.remove(i); im.append(q.reshape(Hh*Q, W*Q, 4)[::-1])
            res.append(self.ink(im[0], im[1], view, right, up, Q))
        os.remove(out+'.tmp.exr'); np.save(out+'.npy', np.stack(res))
        proj = lambda p: ((A(p) @ right-cx)*(W/w)/W+.5, .5-(A(p) @ up-cy)*(W/w)/Hh)
        return W, Hh, proj

    def ink(self, a, b, view, right, up, Q):
        al = a[..., 3] > .5; n = a[..., :3]*2-1; n[~al] = 0; idt = np.where(al, b[..., 0], -1); dark = np.where(al, b[..., 1], 0); z = np.where(al, b[..., 2], 60)
        nz = np.maximum(.15, n @ view); sil = np.zeros(al.shape); cre = np.zeros(al.shape)
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            s0 = np.s_[:al.shape[0]-dy, max(0, -dx):al.shape[1]-max(0, dx)]; s1 = np.s_[dy:, max(0, dx):al.shape[1]-max(0, -dx)]
            dz = np.abs(z[s0]-z[s1]); jump = (dz > .022/np.minimum(nz[s0], nz[s1])*.55) | (np.abs(idt[s0]-idt[s1]) > .004); sil[s0] = np.maximum(sil[s0], jump); sil[s1] = np.maximum(sil[s1], jump)
            both = al[s0] & al[s1]; c = np.where(both, 1-(n[s0]*n[s1]).sum(-1), 0); isg = idt[s0] > .15; cr = np.clip((c-np.where(isg, .10, .022))/np.where(isg, .05, .05), 0, 1); cre[s0] = np.maximum(cre[s0], cr)
            dk = both & (np.abs((dark[s0] > .5)*1.-(dark[s1] > .5)) > .5); sil[s0] = np.maximum(sil[s0], dk)
        def dil(m, r):
            o = m.copy()
            for dy in range(-r, r+1):
                for dx in range(-r, r+1):
                    if dy*dy+dx*dx <= r*r+.5: o = np.maximum(o, np.roll(np.roll(m, dy, 0), dx, 1))
            return o
        H, W = al.shape; yy, xx = np.mgrid[:H, :W]; L = unit(view*.55+up*.75-right*.45); sh = n @ L; ph = (xx+yy) % 13
        hatch = (al & (sh < .30) & (ph < 2.2)) * .42 + (al & (sh < .02) & (((xx-yy) % 13) < 2)) * .34
        fill = np.where(dark > .5, .86, np.where((dark > .1) & (idt > .15), dark, 0)); fill = np.where((dark > .5) & (sh > .72), .62, fill)
        ink = np.maximum.reduce([dil(sil, 1)*1.0, cre*.72, hatch, fill*al]); line_on_dark = (dark > .5) & (cre > .5); ink = np.where(line_on_dark, .45, ink); wh = al & (dark > .5) & (dil(sil, 1) > 0); 
        ink = ink.reshape(H//Q, Q, W//Q, Q).mean((1, 3)); return (255*(1-np.clip(ink, 0, 1))).astype('u1')

# ---------- matériel (formes simples) ----------
class Kit:
    def __init__(s): s.v, s.f, s.i, s.d, s.n = [], [], [], [], .2
    def add(s, v, f, dark=0):
        o = sum(map(len, s.v)); s.v.append(A(v, float)); s.f += [[i+o for i in q] for q in f]; s.n += .02; s.i.append(np.full(len(v), s.n)); s.d.append(np.full(len(v), float(dark)))
    def box(s, c, size, R=None, dark=0):
        c, h = A(c, float), A(size, float)/2; R = np.eye(3) if R is None else R
        s.add([c+R @ (h*A(q)) for q in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]], [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], dark)
    def cyl(s, a, b, r, dark=0, seg=28):
        a, b = A(a, float), A(b, float); M = frame(b-a, (.31, .52, .8)); t = np.linspace(0, 2*math.pi, seg, False); ring = np.outer(np.cos(t), M[:, 1])+np.outer(np.sin(t), M[:, 2])
        s.add(np.r_[a+ring*r, b+ring*r], [(i, (i+1) % seg, seg+(i+1) % seg, seg+i) for i in range(seg)]+[tuple(range(seg))[::-1], tuple(range(seg, 2*seg))], dark)
    def tube(s, pts, r, dark=0):
        for a, b in zip(pts, pts[1:]):
            if np.linalg.norm(A(b)-A(a)) > 1e-4: s.cyl(a, b, r, dark, 14); s.n -= .02
        s.n += .02
    def out(s): return (np.concatenate(s.v) if s.v else np.zeros((0, 3)), s.f, np.concatenate(s.i) if s.i else np.zeros(0), np.concatenate(s.d) if s.d else np.zeros(0))

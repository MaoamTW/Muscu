import bpy,math,random,sys
from mathutils import Vector,Matrix
a=sys.argv[sys.argv.index('--')+1:]; shot=a[0]; pct=int(a[1]); spp=int(a[2])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
def mat(n,col,rough=.5,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for q,v in k.items():
        q=q.replace('_',' ')
        if q in b.inputs: b.inputs[q].default_value=v
    return m,b
def link(m,x,y): m.node_tree.links.new(x,y)
def N(m,t): return m.node_tree.nodes.new(t)
# bois : fibre etiree + variation par tasseau
wood,b=mat('wood',(.4,.22,.1),.55)
tc=N(wood,'ShaderNodeTexCoord');mp=N(wood,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(38,38,1.6)
info=N(wood,'ShaderNodeObjectInfo');add=N(wood,'ShaderNodeVectorMath');sc=N(wood,'ShaderNodeVectorMath');sc.operation='SCALE'
link(wood,tc.outputs['Object'],mp.inputs['Vector']);link(wood,mp.outputs[0],add.inputs[0])
comb=N(wood,'ShaderNodeCombineXYZ');mul=N(wood,'ShaderNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=90
link(wood,info.outputs['Random'],mul.inputs[0])
for i in range(3): link(wood,mul.outputs[0],comb.inputs[i])
link(wood,comb.outputs[0],add.inputs[1])
nz=N(wood,'ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.3;nz.inputs['Detail'].default_value=9;nz.inputs['Roughness'].default_value=.62;link(wood,add.outputs[0],nz.inputs['Vector'])
rp=N(wood,'ShaderNodeValToRGB');e=rp.color_ramp.elements;e[0].position=.3;e[0].color=(.17,.075,.028,1);e[1].position=.72;e[1].color=(.55,.31,.14,1)
link(wood,nz.outputs[0],rp.inputs[0])
hsv=N(wood,'ShaderNodeHueSaturation');mr=N(wood,'ShaderNodeMapRange');mr.inputs['To Min'].default_value=.72;mr.inputs['To Max'].default_value=1.2
link(wood,info.outputs['Random'],mr.inputs[0]);link(wood,mr.outputs[0],hsv.inputs['Value']);link(wood,rp.outputs[0],hsv.inputs['Color']);link(wood,hsv.outputs[0],b.inputs['Base Color'])
bp=N(wood,'ShaderNodeBump');bp.inputs['Strength'].default_value=.18;link(wood,nz.outputs[0],bp.inputs['Height']);link(wood,bp.outputs[0],b.inputs['Normal'])
plank=wood.copy();plank.name='plank'
for n in plank.node_tree.nodes:
    if n.type=='MAPPING':n.inputs['Scale'].default_value=(1.8,24,24)
black,_=mat('black',(.012,.012,.012),.65)
floor,_=mat('floor',(.02,.02,.02),.32)
rubber,_=mat('rubber',(.018,.018,.018),.5)
steel,_=mat('steel',(.6,.6,.6),.28,Metallic=1.0)
pot,_=mat('pot',(.75,.74,.71),.55)
soil,_=mat('soil',(.03,.02,.012),.95)
stem,_=mat('stem',(.09,.17,.045),.5)
def leafmat(n,c1,c2):
    m,b=mat(n,c1,.34); at=N(m,'ShaderNodeAttribute');at.attribute_name='vein'
    mx=N(m,'ShaderNodeMix');mx.data_type='RGBA';mx.inputs['A'].default_value=(*c1,1);mx.inputs['B'].default_value=(*c2,1)
    oi=N(m,'ShaderNodeObjectInfo');hs=N(m,'ShaderNodeHueSaturation');r=N(m,'ShaderNodeMapRange');r.inputs['To Min'].default_value=.65;r.inputs['To Max'].default_value=1.35
    link(m,at.outputs['Fac'],mx.inputs['Factor']);link(m,mx.outputs['Result'],hs.inputs['Color']);link(m,oi.outputs['Random'],r.inputs[0]);link(m,r.outputs[0],hs.inputs['Value']);link(m,hs.outputs[0],b.inputs['Base Color'])
    tr=N(m,'ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(c2[0]*1.3,c2[1]*1.3,c2[2],1);ms=N(m,'ShaderNodeMixShader');ms.inputs[0].default_value=.22
    out=next(x for x in m.node_tree.nodes if x.type=='OUTPUT_MATERIAL');link(m,b.outputs[0],ms.inputs[1]);link(m,tr.outputs[0],ms.inputs[2]);link(m,ms.outputs[0],out.inputs[0]);return m
green=leafmat('leaf',(.018,.075,.022),(.10,.22,.06)); palm=leafmat('palm',(.03,.10,.025),(.09,.2,.05))
def box(n,x,y,z,sx,sy,sz,m,bev=.003):
    me=bpy.data.meshes.new(n);v=[(i*sx/2,j*sy/2,k*sz/2) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);o=bpy.data.objects.new(n,me);o.location=(x,y,z);C.objects.link(o);me.materials.append(m)
    if bev: d=o.modifiers.new('b','BEVEL');d.width=bev;d.segments=2
    return o
def cyl(n,p,r,h,m,rot=(0,0,0),seg=48,r2=None,bev=0):
    bpy.ops.mesh.primitive_cone_add(vertices=seg,radius1=r,radius2=r if r2 is None else r2,depth=h,location=p,rotation=rot);o=bpy.context.object;o.data.materials.append(m)
    if bev: d=o.modifiers.new('b','BEVEL');d.width=bev;d.segments=3
    if seg>12:
        for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
# mur + tasseaux
box('wall',0,.1,1.6,9,.1,3.6,black,0); box('floor',0,-2,-.05,9,6,.1,floor,0)
x=-2.4
while x<2.4: box('slat',x,.0,1.6,.042,.045,3.2,wood); x+=.072
box('plinthe',0,-.03,.05,9,.03,.1,black)
def tube(pts,r0,r1,m):
    cu=bpy.data.curves.new('st','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=3;s=cu.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1);s.points[i].radius=r0+(r1-r0)*i/(len(pts)-1)
    o=bpy.data.objects.new('st',cu);C.objects.link(o);cu.materials.append(m)
def monstera(size,cuts=6):
    U,V=96,16;vs=[];ve=[];idx={}
    for side in(-1,1):
        for i in range(U+1):
            u=i/U; w=.62*math.sin(math.pi*min(1,u**.62*.98+.02))**.8*(1-.25*u)+.012
            ang=math.radians(118-88*u)
            for j in range(V+1):
                v=j/V; d=v*w
                px=side*math.sin(ang)*d; py=u+math.cos(ang)*d*.75*(1 if u>.1 else 1)
                z=-.42*u*u-.18*v*v*w+.07*v+.018*math.sin(u*cuts*2*math.pi)*v
                idx[side,i,j]=len(vs);vs.append((px*size,py*size,z*size))
                ph=(u*cuts)%1; vein=max(0,1-abs(ph-.5)/.05)*.55; mid=max(0,1-v/.03); ve.append(max(vein*(1-v*.5),mid))
    fs=[]
    for side in(-1,1):
        for i in range(U):
            u=(i+.5)/U;ph=(u*cuts)%1
            for j in range(V):
                v=(j+.5)/V; gap=min(ph,1-ph)
                if v>.42 and .12<u<.9 and gap<.045+.2*(v-.42): continue
                q=[idx[side,i,j],idx[side,i+1,j],idx[side,i+1,j+1],idx[side,i,j+1]]
                fs.append(q if side<0 else q[::-1])
    me=bpy.data.meshes.new('mon');me.from_pydata(vs,[],fs);at=me.attributes.new('vein','FLOAT','POINT')
    for k,t in enumerate(ve):at.data[k].value=t
    for f in me.polygons:f.use_smooth=True
    me.materials.append(green);return me
def place(me,p,az,tilt,roll=0):
    o=bpy.data.objects.new('l',me);o.matrix_world=Matrix.Translation(p)@Matrix.Rotation(az,4,'Z')@Matrix.Rotation(tilt,4,'X')@Matrix.Rotation(roll,4,'Y');C.objects.link(o)
def potat(x,y,r,h,m=pot):
    cyl('pot',(x,y,h/2),r*.78,h,m,r2=r,bev=.012,seg=96);cyl('soil',(x,y,h+.002),r*.9,.01,soil)
ML=[monstera(.36,7),monstera(.31,6),monstera(.24,5)]
def monsteraplant(x,y,h,n,sc=1):
    for i in range(n):
        az=i*2.399+random.uniform(-.25,.25);t=i/n;L=(.42+.62*(1-t)+random.uniform(-.06,.1))*sc;up=(.35+.75*t)*sc
        r=(.18+.38*(1-t*.6))*sc
        base=Vector((x+.03*math.cos(az),y+.03*math.sin(az),h));top=Vector((x-math.sin(az)*r,y+math.cos(az)*r,h+up))
        pts=[base.lerp(top,k/10)+Vector((0,0,.16*sc*math.sin(math.pi*k/10))) for k in range(11)];tube(pts,.009,.005,stem)
        place(ML[i%3 if t>.2 else 0],pts[-1],az,random.uniform(-.5,.05),random.uniform(-.35,.35))
def leaflet(L,W):
    n=14;vs=[];fs=[]
    for i in range(n+1):
        t=i/n;w=W*math.sin(math.pi*t**.7)**.9+.0006;z=-.35*L*t*t
        vs+= [(-w,L*t,z+w*.5),(0,L*t,z),(w,L*t,z+w*.5)]
        if i<n:
            k=i*3;fs+=[(k,k+1,k+4,k+3),(k+1,k+2,k+5,k+4)]
    me=bpy.data.meshes.new('lf');me.from_pydata(vs,[],fs);at=me.attributes.new('vein','FLOAT','POINT')
    for k in range(len(vs)):at.data[k].value=.5 if k%3==1 else 0
    for f in me.polygons:f.use_smooth=True
    me.materials.append(palm);return me
LF=[leaflet(.30,.014),leaflet(.36,.016),leaflet(.24,.013)]
def kentia(x,y,h,n,H):
    for i in range(n):
        az=i*2.399+.4;reach=random.uniform(.45,.85);top=H*random.uniform(.8,1.05)
        pts=[]
        for k in range(29):
            t=k/28;pts.append(Vector((x-math.sin(az)*reach*t**1.7,y+math.cos(az)*reach*t**1.7*.7,h+top*math.sin(t*1.95)/1.0)))
        tube(pts,.009,.002,stem)
        for k in range(9,29):
            d=(pts[min(28,k+1)]-pts[k-1]).normalized();s=.55+.45*math.sin(math.pi*(k-8)/21)
            for side in(-1,1):
                out=(d.cross(Vector((0,0,1))).normalized()*side*1.0+d*.75+Vector((0,0,random.uniform(-.12,.1)))).normalized()
                q=out.to_track_quat('Y','Z').to_matrix().to_4x4();o=bpy.data.objects.new('p',random.choice(LF));o.matrix_world=Matrix.Translation(pts[k])@q@Matrix.Scale(s*random.uniform(.9,1.1),4);C.objects.link(o)
def dumbbell(x,y,z,rot,s=1):
    e=bpy.data.objects.new('e',None);C.objects.link(e)
    parts=[cyl('h',(0,0,0),.016,.15,steel,(0,math.pi/2,0))]
    for q in(-1,1): parts.append(cyl('hx',(q*.105,0,0),.066,.085,rubber,(0,math.pi/2,0),seg=6,bev=.009));parts.append(cyl('hc',(q*.148,0,0),.036,.004,steel,(0,math.pi/2,0)))
    for p in parts:p.parent=e
    e.location=(x,y,z);e.rotation_euler=(0,0,rot);e.scale=(s,)*3
def bench():
    box('assise',-.55,-.62,.40,1.25,.36,.055,plank,.006)
    for q in(-1,1): box('pied',-.55+q*.5,-.62,.187,.04,.3,.373,black,.004)
def area(p,t,sz,e,c,sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.color=c;l.size=sz
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('a',l);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();C.objects.link(o)
warm=(1,.74,.48);white=(1,.96,.9)
area((0,-.42,3.0),(0,.02,1.2),4.2,60,warm,.05)
area((-2.4,-2.6,2.6),(.4,-.5,.9),1.1,75,white); area((2.4,-1.6,2.9),(.7,-.4,.8),.8,40,white)
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.02,1)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co
def look(p,t,lens,res,f=None,fs=2.8):
    co.location=p;co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.lens=lens;S.render.resolution_x,S.render.resolution_y=res
    if f: cam.dof.use_dof=True;cam.dof.focus_distance=f;cam.dof.aperture_fstop=fs
if shot=='feuilles':
    potat(.1,-.5,.2,.36);monsteraplant(.1,-.5,.36,15,1.05);kentia(-.75,-.35,.3,9,1.35)
    look((.1,-2.5,1.25),(.0,-.4,1.0),62,(1200,680),1.75)
else:
    potat(.72,-.55,.19,.34);monsteraplant(.72,-.55,.34,14);potat(-1.32,-.3,.2,.36,black);kentia(-1.32,-.3,.36,11,1.5)
    bench();dumbbell(-.8,-.62,.488,.12)
    if shot!='icone': dumbbell(-.38,-.6,.488,-.1)
    else: area((-1.2,-2.2,1.2),(-.8,-.6,.5),.5,14,white)
    if shot=='icone': look((-.8,-2.1,.68),(-.8,-.6,.52),122,(512,512))
    elif shot=='accueil': look((-.12,-3.9,1.02),(-.12,0,.86),58,(1200,1000),3.4)
    else: look((-.1,-4.3,1.15),(-.1,0,1.12),44,(1080,1920),3.8)
S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.render.resolution_percentage=pct
try:
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
    for d in p.devices:d.use=True
    S.cycles.device='GPU'
except Exception as ex:print('CPU',ex)
S.view_settings.view_transform='AgX'
for l in('AgX - Medium High Contrast','Medium High Contrast'):
    try:S.view_settings.look=l;break
    except Exception:pass
S.view_settings.exposure=.35
png=pct<100 or shot=='icone';S.render.image_settings.file_format='PNG' if png else 'WEBP';S.render.image_settings.quality=80
S.render.filepath=f'{a[3]}/{shot}'+('.png' if png else '.webp');bpy.ops.render.render(write_still=True)

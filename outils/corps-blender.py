import bpy,sys,glob,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:];sex,view,pct,spp,out=a[0],a[1],int(a[2]),int(a[3]),a[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection
lib=glob.glob('/private/tmp/claude-501/s/500435857341/scratchpad/hbm/x/*/human_base_meshes_bundle.blend')[0]
names=[f'GEO-body_{sex}_realistic']+[f'GEO-body_{sex}_realistic.eye.{s}' for s in'LR']
with bpy.data.libraries.load(lib) as (f,t): t.objects=[n for n in names if n in f.objects]
body=None
for o in t.objects:
    C.objects.link(o)
    if 'eye' not in o.name: body=o
for m in body.modifiers:
    if m.type=='MULTIRES': m.levels=m.render_levels=m.total_levels
body.location=(0,0,0);bpy.context.view_layer.update()
P=[body.matrix_world@v.co for v in body.data.vertices];z0=min(p.z for p in P);H=max(p.z for p in P)-z0;xc=(min(p.x for p in P)+max(p.x for p in P))/2;yc=sum(p.y for p in P)/len(P)
print('INFO',sex,'H',round(H,3),'z0',round(z0,3),'xc',round(xc,3))
for o in t.objects:
    if o.parent is None: o.location-=Vector((xc,yc,z0)) if o is body else Vector((0,0,0))
bpy.context.view_layer.update()
for o in t.objects:
    if o is not body and o.parent is None: o.location-=Vector((xc,yc,z0))
vg=body.vertex_groups.new(name='tissu')
for v in body.data.vertices:
    w=body.matrix_world@v.co;z=w.z/H;front=w.y<0
    if (sex=='female' and .685<z<.77 and abs(w.x)<.155 and front) or (.43<z<.55 and abs(w.x)<.07 and front): vg.add([v.index],1,'REPLACE')
for m in body.modifiers:
    if m.type=='MULTIRES': m.levels=m.render_levels=2
sm=body.modifiers.new('lisse','SMOOTH');sm.vertex_group='tissu';sm.factor=.8;sm.iterations=60
def mk(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;return m,next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
m,b=mk('corps');L=m.node_tree.links;NN=m.node_tree.nodes.new
geo=NN('ShaderNodeNewGeometry');sep=NN('ShaderNodeSeparateXYZ');L.new(geo.outputs['Position'],sep.inputs[0])
def math_(op,x,y=None,z=None):
    n=NN('ShaderNodeMath');n.operation=op
    for i,v in enumerate((x,y,z)):
        if v is None:continue
        if isinstance(v,(int,float)):n.inputs[i].default_value=v
        else:L.new(v,n.inputs[i])
    return n.outputs[0]
X=math_('ABSOLUTE',sep.outputs[0]);Z=math_('DIVIDE',sep.outputs[2],H);Y=sep.outputs[1]
lt=lambda p,q:math_('LESS_THAN',p,q);gt=lambda p,q:math_('GREATER_THAN',p,q);AND=lambda p,q:math_('MULTIPLY',p,q);OR=lambda p,q:math_('MAXIMUM',p,q)
# short : de la taille au haut des cuisses, hors mains
sh=dict(male=(.415,.575,.215),female=(.445,.565,.215))[sex]
short=AND(AND(gt(Z,sh[0]),lt(Z,math_('SUBTRACT',sh[1],math_('MULTIPLY',Y,-.0)))),lt(X,sh[2]))
band=AND(AND(gt(Z,sh[1]-.016),lt(Z,sh[1])),lt(X,sh[2]))
cloth=short
if sex=='female':
    # brassiere : bande + bretelles
    # bord exterieur : de la bretelle a l'aisselle ; decollete arrondi
    outer=lt(X,math_('ADD',.082,math_('MULTIPLY',math_('MAXIMUM',math_('SUBTRACT',.835,Z),0),.85)))
    top=AND(AND(gt(Z,.668),lt(Z,.9)),AND(outer,lt(X,.158)))
    neckr=math_('ADD',.030,math_('MULTIPLY',math_('MAXIMUM',math_('SUBTRACT',Z,.745),0),.42))
    cut=AND(gt(Z,.745),lt(X,math_('MINIMUM',.055,math_('MULTIPLY',math_('POWER',math_('MAXIMUM',math_('SUBTRACT',Z,.745),0),.5),.30))))
    cloth=OR(cloth,AND(top,math_('SUBTRACT',1,cut)));band=OR(band,AND(AND(gt(Z,.668),lt(Z,.681)),lt(X,.158)))
mix=NN('ShaderNodeMix');mix.data_type='RGBA';mix.inputs['A'].default_value=(.43,.375,.32,1);mix.inputs['B'].default_value=(.016,.016,.015,1);L.new(cloth,mix.inputs['Factor'])
mx2=NN('ShaderNodeMix');mx2.data_type='RGBA';mx2.inputs['B'].default_value=(.50,.30,.13,1);L.new(mix.outputs['Result'],mx2.inputs['A']);L.new(band,mx2.inputs['Factor']);L.new(mx2.outputs['Result'],b.inputs['Base Color'])
L.new(math_('ADD',.52,math_('MULTIPLY',cloth,.42)),b.inputs['Roughness']);L.new(math_('SUBTRACT',.5,math_('MULTIPLY',cloth,.4)),b.inputs['Specular IOR Level'])
ao=NN('ShaderNodeAmbientOcclusion')
for o in t.objects:
    o.data.materials.clear();o.data.materials.append(m)
for p in body.data.polygons:p.use_smooth=True;p.material_index=0
def area(p,t,sz,e,c):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.color=c;l.size=sz;o=bpy.data.objects.new('a',l);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();C.objects.link(o)
s=1 if view=='face' else -1   # le modele regarde vers -Y
c=(0,0,H*.55)
area((-1.7*s,-1.15*s,H*1.5),c,.45,92,(1,.96,.9));area((2.2*s,-1.0*s,H*.9),c,.9,9,(1,.9,.8))
area((1.5*s,1.4*s,H*1.2),c,.6,75,(1,.76,.5));area((-1.6*s,1.4*s,H*.9),c,.6,40,(1,.82,.6))
area((0,-.45*s,H*1.8),(0,0,H*.6),.35,24,(1,.97,.93))
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.02,1)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.type='ORTHO'
co.location=(0,-6*s,H/2);co.rotation_euler=(math.pi/2,0,0 if s==1 else math.pi)
S.render.resolution_x,S.render.resolution_y=800,1400;cam.ortho_scale=H*1.03   # hauteur = 1.03 H
S.render.film_transparent=True;S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.render.resolution_percentage=pct
try:
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
    for d in p.devices:d.use=True
    S.cycles.device='GPU'
except Exception as e:print('CPU',e)
S.view_settings.view_transform='AgX'
try:S.view_settings.look='AgX - Medium High Contrast'
except Exception:pass
fmt='WEBP' if out.endswith('webp') else 'PNG';S.render.image_settings.file_format=fmt;S.render.image_settings.color_mode='RGBA';S.render.image_settings.quality=86
S.render.filepath=out;bpy.ops.render.render(write_still=True)

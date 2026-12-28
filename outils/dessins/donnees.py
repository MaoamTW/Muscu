# meta-*.json (ou, en attendant, les png présents) -> js/data/drawings.js
import json,glob,os,struct
M=os.path.expanduser('~/Documents/🌐 Espace Central/2. Professionnel/2. Création Site WEB PRO/Muscu/')
o={}
for f in sorted(glob.glob('meta-*.json')): o.update(json.load(open(f)))
if not o:
    noms={'developpe-couche-prise-serree':'Développé couché prise serrée','butterfly-machine':'Butterfly machine'}
    for f in glob.glob('png/*.png'):
        w,h=struct.unpack('>II',open(f,'rb').read(24)[16:24]);s=os.path.basename(f)[:-4];o[noms.get(s,s)]=dict(id=s,w=w//10,h=h,path=[[.3,.3],[.35,.45],[.4,.6]],loop=False,n=10)
L=[]
for n in sorted(o):
    m=o[n];n_=m.get('n') or len(m['path']);L.append('  %s: %s,'%(json.dumps(n,ensure_ascii=False),json.dumps(dict(id=m['id'],w=m['w'],h=m['h'],n=n_,loop=m['loop'],path=m['path']),ensure_ascii=False,separators=(',',':'))))
open(M+'js/data/drawings.js','w').write('/**\n * drawings.js — Dessins animés des exercices (fichier produit par outils/dessins, ne pas modifier à la main).\n * images/exercices/<id>.webp : n images de w × h côte à côte. loop : mouvement en boucle (course, marche).\n * path : trajet du point qui bouge le plus, en fraction de l\'image (pour la flèche).\n */\nexport const DRAWINGS = {\n'+'\n'.join(L)+'\n};\n');print(len(L))

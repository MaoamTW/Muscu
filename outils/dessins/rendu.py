import sys,json,re,unicodedata;sys.path.insert(0,'.');from moteur import *;import mouvements as X
ang={'u','v','hand','palm','foot','sole','elbow','knee'}
def mix(a,b,t,k=None):
    if isinstance(a,dict): return {q:(mix(a[q],b[q],t,q) if q in a and q in b else a.get(q,b.get(q))) for q in {**a,**b}}
    if isinstance(a,tuple): return tuple(slerp(a,b,t)) if k in ang else tuple(x+(y-x)*t for x,y in zip(a,b))
    return a+(b-a)*t if isinstance(a,(int,float)) else a
slug=lambda n:re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFD',n.lower()).encode('ascii','ignore').decode()).strip('-')
def save(im,f,q=None,sc=1):
    I=bpy.data.images.new('o',im.shape[1],im.shape[0]);p=np.repeat(im[::-1,:,None]/255.,4,2);p[...,3]=1;I.colorspace_settings.name='Non-Color';I.pixels.foreach_set(p.ravel().astype('f'));I.filepath_raw=os.path.abspath(f);I.file_format='PNG';I.save();bpy.data.images.remove(I)
def times(e,n):
    m=len(e['keys'])
    if e['loop']: return [i*m/n for i in range(n)]
    return [(m-1)*i/(n-1) for i in range(n)]
def pose(e,t):
    ks=e['keys'];i=int(t);f=t-i;a=ks[i%len(ks)];b=ks[(i+1)%len(ks)] if e['loop'] or i+1<len(ks) else a
    if len(ks)==2 and not e['loop']: f=.5-.5*math.cos(math.pi*f)
    return mix(a,b,f) if f else a
def go(C,name,n,out,size):
    e=X.M[name];fr=[];Ps=[];ts=times(e,n)
    for t in ts:
        p=pose(e,t);v,P=C.solve(p);K=Kit()
        if e['kit']: e['kit'](K,P,t)
        fr.append((v,K.out()));Ps.append(P)
    W,H,pr=C.draw(fr,out,e['az'],e['el'],size)
    cand=[e['mark']] if e['mark'] else ['grip.L','ank.L','kne.L','pelvis','head','grip.R','ank.R']
    L=lambda q:sum(np.linalg.norm(b[q]-a[q]) for a,b in zip(Ps,Ps[1:]));w={'grip.L':1.15,'pelvis':1.1}
    best=max(cand,key=lambda q:L(q)*w.get(q,1));path=[[round(float(c),3) for c in pr(P[best])] for P in Ps]
    return dict(w=W,h=H,path=path,loop=e['loop'])
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];mode=a[0];C=Corps('.');names=list(X.M)
    if mode=='grand':
        z=[]
        for n in a[2:]:
            go(C,n,3,'gr-'+a[1],560);im=np.load('gr-'+a[1]+'.npy')[[0,-1]];q=np.concatenate(list(im),1);z.append(np.pad(q,((0,0),(0,1130-q.shape[1])),constant_values=255))
        save(np.concatenate(z),'gr-%s.png'%a[1])
    elif mode=='apercu':   # planche de contrôle : départ et arrivée
        sel=a[2:]
        if sel and re.fullmatch(r'\d+-\d+',sel[0]): i,j=map(int,sel[0].split('-'));part=names[i:j]
        else: part=[n for n in names if any(q.lower() == n.lower() for q in sel)]
        rows=[];row=[];tiles=[]
        for n in part:
            go(C,n,3 if len(X.M[n]['keys'])==2 else 4,'ap-'+a[1],296);im=np.load('ap-'+a[1]+'.npy');im=im[[0,-1]] if len(im)==3 else im[[0,1]]
            t=[np.pad(q,((300-q.shape[0],0),((300-q.shape[1])//2,300-q.shape[1]-(300-q.shape[1])//2)),constant_values=255) for q in im];z=np.concatenate(t,1);z[:,-2:]=120;z[-2:]=120;tiles.append(z)
        while len(tiles)%3: tiles.append(np.full((300,600),255,'u1'))
        save(np.concatenate([np.concatenate(tiles[i:i+3],1) for i in range(0,len(tiles),3)]),'ap-%s.png'%a[1]);print('\n'.join('%d.%d %s'%(i//3+1,i%3+1,n) for i,n in enumerate(part)))
    else:
        k,m=int(a[1]),int(a[2]);only=a[4:];meta={}
        for n in names[k::m]:
            if only and n not in only: continue
            s=slug(n);meta[n]=dict(id=s,**go(C,n,12 if X.M[n]['loop'] and len(X.M[n]['keys'])==4 else 10,'f-%d'%k,int(a[3])));im=np.load('f-%d.npy'%k);save(np.concatenate(list(im),1),'png/%s.png'%s)
        json.dump(meta,open('meta-%d.json'%k,'w'),ensure_ascii=False)

"""szybkie miary samej plachty (208 punktow przodu + rabek), bez spodni w pelnej kontroli"""
import sys,os,subprocess,json; S='/tmp/claude-0/s/999399459739/scratchpad'
_av=sys.argv; sys.argv=[_av[0],'1','x','y']; sys.path.insert(0,S+'/f4'); import miara; from miara import *; sys.argv=_av
PL=S+'/e3f3/mori/n8.vrm'
class Baza:
    def __init__(s,plik=PL):
        s.plik=plik; miara.a.plik=plik; b=s.b=gc.Ubrany(plik); s.own=ruch.front(b); s.H=ruch.hem(b,9); s.M=ruch.hem(b)
        s.ids=np.unique(np.concatenate([s.own,s.H,s.M])); s.io=np.searchsorted(s.ids,s.own); s.iH=np.searchsorted(s.ids,s.H); s.iM=np.searchsorted(s.ids,s.M)
        s.w=b.w[s.ids]; s.j=b.j[s.ids]; s.h=np.column_stack([b.p[s.ids],np.ones(len(s.ids))]); s.free=b.p[s.own,1]<.97; s.pozy={}
        s.leg=np.unique(b.t[b.layer=='spodnie']); s.nogi={}
        T=b.t[b.layer=='spodnie']; T=T[(b.p[T][:,:,2].mean(1)<.03)&(b.p[T][:,:,1].mean(1)>.45)]; s.T=T; s.lt=np.unique(T); s.Ti=np.searchsorted(s.lt,T); s.W=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]])
    def frames(s,who):
        if who not in s.pozy:
            P=next(iter(json.load(open(f'{S}/f4/nagr/pozy{who}.json')).values())); out={}
            for c in ruch.CLIPS:
                F=P[c]; b=s.b; ms=np.stack([np.stack([q@np.array(f[n]).reshape(4,4) if n in f else np.zeros((4,4)) for n,q in zip(b.names,b.binds)]) for f in F])
                flip=gc.mirrored(b,F[0]); hips=np.stack([np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(f['J_Bip_C_Hips']).reshape(4,4)) for f in F])
                sp={'chod':1.4,'bieg':5,'zwrot w biegu':5}.get(c,0); x=z=0; go=[]
                for i in range(60+len(F)):
                    yaw=np.pi*min(1,max(0,(i-60)/30/.5)) if 'zwrot' in c else 0; z+=sp/30*np.cos(yaw); x+=sp/30*np.sin(yaw); go.append((x,z))
                wz=np.load(f'{D}/wzor/{who}/{c}.npz')['p'][:,:208].astype(float)
                pn=[(lambda q: np.concatenate([np.einsum('c,ncx->nx',w,q[s.Ti]) for w in s.W]))(np.einsum('ij,ijk->ik',b.w[s.lt],np.einsum('ik,ijkl->ijl',np.column_stack([b.p[s.lt],np.ones(len(s.lt))]),m[b.j[s.lt]]))[:,:3]*[1,1,flip]) for m in ms]
                leg={}
                if c in('kucanie','siad'):
                    for k in (20,40,60): leg[k]=cKDTree(b.posed(F[k])[0][s.leg])
                out[c]=(ms,flip,hips,np.array(go[60:]),wz,leg,pn)
            s.pozy[who]=out
        return s.pozy[who]
    def licz(s,nazwa,who,clips=ruch.CLIPS):
        R=json.load(open(f'{S}/f4/wyn/{nazwa}/{who}.json')); ix=[s.b.names.index(n) for n in R['joints']]; out={}
        for c in clips:
            ms,flip,hips,go,wz,leg,pn=s.frames(who)[c]; ms=ms.copy(); G=R['clips'][c]
            root=np.array([g['root'] for g in G]).reshape(-1,4,4).copy(); root[:,3,0]-=go[:,0]; root[:,3,2]-=go[:,1]
            m=np.einsum('fjab,fbc->fjac',np.array([g['m'] for g in G]).reshape(len(G),-1,4,4),root); ms[:,ix]=np.einsum('jab,fjbc->fjac',s.b.binds[ix],m)
            X=np.einsum('ij,fijk->fik',s.w,np.einsum('ik,fijkl->fijl',s.h,ms[:,s.j]))[:,:,:3]
            L=np.einsum('fik,fkl->fil',np.concatenate([X[:,s.io],np.ones((len(X),208,1))],2),hips)[:,:,:3]
            Y=X*[1,1,flip]; sh=ruch.shaken(L); off=np.linalg.norm(Y[:,s.io]-wz,axis=2)[:,s.free]*100
            o=dict(wzor=off.max(1).mean(),pol=np.median(off),p99=np.percentile(sh,99),max=sh.max(),n60=int((sh>60).sum()),spocz=sh[-10:].max(),mid=max(ruch.corner(x[s.iM]) for x in Y),hem=max(ruch.corner(x[s.iH]) for x in Y))
            o['prz']=s.przebicie(Y[:,s.io],pn)
            if leg:
                E=L.reshape(-1,16,13,3)*100
                r=[t.query(Y[k][s.io].reshape(16,13,3)[5:])[0]*100 for k,t in leg.items()]; o.update(brz=max(q[:,[0,-1]].max() for q in r),odst=max(q.max() for q in r))
                o['dach']=max(cKDTree(np.concatenate([pn[k]])).query(Y[k][s.io].reshape(16,13,3)[6:11,11:13].reshape(-1,3))[0].max()*100 for k in (20,40,60))
                o['rog']=max((E[k,6:12,11:13,1]-E[k,5,11:13,1]).max() for k in (20,40,60)); o['szer']=min((E[k,-1,1,0]-E[k,-1,11,0]) for k in (20,40,60))
            out[c]=o
        return out
def przebicie(s,Y,pn):
    worst=0
    for q,p in zip(Y,pn):
        g=q.reshape(16,13,3)[4:]; g=np.concatenate([g[:-1],(g[:-1]+g[1:])/2],1).reshape(-1,13,3) if 0 else g
        f=np.empty((2*len(g)-1,13,3)); f[::2]=g; f[1::2]=(g[:-1]+g[1:])/2; h=np.empty((len(f),25,3)); h[:,::2]=f; h[:,1::2]=(f[:,:-1]+f[:,1:])/2
        du=np.gradient(h,axis=1); dv=np.gradient(h,axis=0); n=np.cross(du,dv); n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-12
        n*=s.znak; inn=h[1:-1,1:-1].reshape(-1,3); nn=n[1:-1,1:-1].reshape(-1,3); d,i=cKDTree(inn).query(p,distance_upper_bound=.03); k=np.isfinite(d); e=((p[k]-inn[i[k]])*nn[i[k]]).sum(1); lat=np.sqrt(np.maximum(d[k]**2-e**2,0)); worst=max(worst,int(((e>-.001)&(lat<.012)).sum()))
    return worst
Baza.przebicie=przebicie; Baza.znak=-1
CEL={'stanie':(9.1,4.5,12),'chod':(7.5,12.9,43),'bieg':(12.1,33.7,97),'zwrot':(10.8,30.2,56),'zwrot w biegu':(13.7,31.0,68),'siad':(30.4,16.4,47),'kucanie':(16.4,6.1,16)}
def graj(nazwa,env,who='1',ver='b2',plik=PL):
    r=subprocess.run(['node','--experimental-transform-types','--no-warnings','graj.ts',ver,plik,who,f'wyn/{nazwa}'],cwd=S+'/f4',env={**os.environ,**{k:str(v) for k,v in env.items()}},capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr[-800:])
    return r.stdout.strip()
def pokaz(o): return ' | '.join(f"{c[:3]+c[-3:]} {v['wzor']:.1f} p{v['p99']:.0f} m{v['max']:.0f}/{v['n60']} r{v['mid']:.0f}/{v['hem']:.0f} s{v['spocz']:.1f} x{v['prz']}"+(f" brz{v['brz']:.1f} rog{v['rog']:.1f} dach{v['dach']:.1f} sz{v['szer']:.0f}" if 'rog' in v else '') for c,v in o.items())

"""miara.py KTO, PLIK nazwa ... [-k klipy] [-w (widac)]: miary odtworzonych wersji (f4/wyn/<nazwa>/<kto>.json)"""
import sys,json,os,pickle
S='/tmp/claude-0/s/999399459739/scratchpad'
sys.path.insert(0,S+'/e3f3')
from lib import *
import argparse
from scipy.spatial import cKDTree
from multiprocessing import Pool
ap=argparse.ArgumentParser(); ap.add_argument('kto');ap.add_argument('plik');ap.add_argument('nazwy',nargs='+');ap.add_argument('-k',default=None);ap.add_argument('-w',type=int,default=0);ap.add_argument('-j',type=int,default=2)
a=ap.parse_args(); clips=a.k.split(',') if a.k else list(ruch.CLIPS)
CZ2=None
def load(name,who):
    if ':' in name:  # pozy:plik gotowe
        pk,f=name.split(':'); P=next(iter(json.load(open(f'{D}/pozy/{pk}/{who}/{f}.json')).values())); return P,gc.Ubrany(f'{D}/mori/{f}.vrm')
    P=next(iter(json.load(open(f'{S}/f4/nagr/pozy{who}.json')).values()))
    if name!='rec':
        R=json.load(open(f'{S}/f4/wyn/{name}/{who}.json'))
        for c in P:
            if c not in R['clips']: continue
            sp={'chod':1.4,'bieg':5,'zwrot w biegu':5}.get(c,0); x=z=0; go=[]
            for i in range(60+len(P[c])):
                yaw=np.pi*min(1,max(0,(i-60)/30/.5)) if 'zwrot' in c else 0
                z+=sp/30*np.cos(yaw); x+=sp/30*np.sin(yaw); go.append((x,z))
            for f,g,(x,z) in zip(P[c],R['clips'][c],go[60:]):
                root=np.array(g['root']).reshape(4,4).copy(); root[3,0]-=x; root[3,2]-=z
                for n,m in zip(R['joints'],g['m']): f[n]=(np.array(m).reshape(4,4)@root).ravel()
    return P,gc.Ubrany(a.plik)
def one(x):
    who,name=x; P,b=load(name,who); own=ruch.front(b); leg=np.unique(b.t[b.layer=='spodnie']); free=b.p[own,1]<.97; out=[]
    H=ruch.hem(b,9); M=ruch.hem(b)
    for c in clips:
        X=np.array([b.posed(f)[0] for f in P[c]]); sh=ruch.shaken(np.array([ruch.in_hips(b,f,own) for f in P[c]]))
        s=f'{who} {name:34.34} {c:13} rab {max(ruch.corner(x[M]) for x in X):3.0f}/{max(ruch.corner(x[H]) for x in X):3.0f} p99 {np.percentile(sh,99):4.1f} max {sh.max():4.0f} >60: {(sh>60).sum():3d} spocz {sh[-10:].max():5.2f}'
        z=np.load(f'{D}/wzor/{who}/{c}.npz')['p'][:,:208]
        off=np.linalg.norm(X[:,own]-z,axis=2)[:,free]*100
        s+=f' wzor {off.max(1).mean():4.1f} ({off.max():4.1f}) pol {np.median(off):4.1f}'
        if c in('kucanie','siad'):
            r=[]
            for k in (10,20,40,60):
                d=cKDTree(X[k][leg]).query(X[k][own].reshape(16,13,3)[5:])[0]; r.append(f'{d[:,[0,-1]].max()*100:.1f}/{d.max()*100:.1f}')
            w=[]
            for k in (20,40,70):
                m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[c][k]['J_Bip_C_Hips']).reshape(4,4)); q,flip=b.posed(P[c][k])
                h=(np.column_stack([q[own]*[1,1,flip],np.ones(208)])@m[:,:3]).reshape(16,13,3)[-1]; w.append(f'{(h[1,0]-h[11,0])*100:.0f}')
            s+=' odstaje '+' '.join(r)+' szer '+' '.join(w)
        if a.w:
            v=[ruch.seen(b,f) for f in P[c][::a.w]]; s+=f" SPODNIE {max(v):.2f} w {sum(q>0 for q in v)}/{len(v)} {[(i*a.w,round(q,2)) for i,q in enumerate(v) if q>0][:6]}"
        out.append(s)
    return '\n'.join(out)
if __name__=='__main__':
    with Pool(a.j) as p:
        for r in p.imap(one,[(w,n) for w in a.kto.split(',') for n in a.nazwy]): print(r,flush=True)

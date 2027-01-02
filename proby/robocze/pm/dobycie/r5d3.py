from r5d import *
from r5d2 import *
import r5d
def fl3(b,a,r,mid,T,spin,vmax=1.3,vmin=.6,down=.4):
    half=.034 if b=='ostrze' else .021
    o=r[a-1]; w=M(o); m=o['model']; pos=(np.append(m['at'],1)@w)[:3]; bar=np.array(m['mz'])@w[:3,:3]; bar/=np.linalg.norm(bar); root=w[3,:3]
    fr=pos+bar*mid-np.array([0,0,0]); s=np.array([fr[0],0,fr[2]]); d=np.linalg.norm(s); s/=d
    drop=max(0,pos[1]-half); over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81; v=min(vmax,max(vmin,(T-d)/over))
    h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h); ang=np.arctan2(np.cross(s,h)[1],s@h); sp=min(spin,max(-spin,-ang))
    return fl2(b,a,r,v,np.arctan2(s[0],s[2]),down,sp,half)[0],v
def one3(a):
    f,ps=a; n,b,k,r=load(f)
    if 'spad' not in r[k]: return None
    H=hips(r,max(i for i in r if 'P' in r[i])); o=[]
    for p in ps:
        R_,v=fl3(b,k,r,**p); sc=score(b,k,r,R_); m=R_[-1][1]+.3*R_[-1][2]; o.append((100*max(sc),np.hypot(m[0]-H[0],m[2]-H[2]),np.hypot(R_[-1][1][0]-H[0],R_[-1][1][2]-H[2]),v))
    return n,o
def tab3(files,ps):
    with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(one3,[(f,ps) for f in files]) if x]
    for i,p in enumerate(ps): print(i,p)
    for n,o in sorted(L,key=lambda q:(q[0].split('-')[:2],q[0])): print('%-20s'%n+' '.join('%4.0f %.2f/%.2f v%.1f'%q for q in o))
if __name__=='__main__':
    F=glob.glob(sys.argv[1]+'/*'+(sys.argv[2] if len(sys.argv)>2 else '')+'*.json')
    tab3(F,[dict(mid=m,T=T,spin=s) for m in(.1,.15,.2) for T in(.55,.7) for s in(1.6,2.2)][:12])

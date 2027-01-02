import sys,glob,os
from spad import *
from r5k import hips
from concurrent.futures import ProcessPoolExecutor
def fl(b,a,r,side,bias=0,down=.4,spin=1.1,mid=.3,half=None,drag=0):
    half=half or (.034 if b=='ostrze' else .021)
    o=r[a-1]; w=M(o); m=o['model']; pos=(np.append(m['at'],1)@w)[:3]; y=-np.array(m['mz'])@w[:3,:3]; z=np.array(m['top'])@w[:3,:3]; y/=np.linalg.norm(y); z/=np.linalg.norm(z); A=np.stack([np.cross(y,z),y,z],1)
    bar=-y; fr=pos+bar*mid; s=np.array([fr[0],0,fr[2]]); s/=np.linalg.norm(s)
    if bias:
        s=s+np.array([bias*(1 if fr[0]>=0 else -1),0,0]); s/=np.linalg.norm(s)
    h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h); ang=np.arctan2(np.cross(s,h)[1],s@h); sp=min(spin,max(-spin,-ang))
    h2=R.from_rotvec([0,sp,0]).apply(h); up=1 if A[1,0]>=0 else -1; x=np.array([0,up,0.]); B=np.stack([x,-h2,np.cross(x,-h2)],1)
    v=s*side; v[1]=-down; drop=max(0,pos[1]-half); over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81
    S=Slerp([0,1],R.from_matrix(np.stack([A,B]))); t=0; land=False; res=[]
    for i in range(a,max(r)+1):
        if not land:
            t+=1/60; v[1]-=9.81/60; pos=pos+v/60; v[0]*=1-drag/60; v[2]*=1-drag/60
            if pos[1]<=half: pos[1]=half; land=True
            Q=S(1 if land else smooth(min(1,t/over))).as_matrix()
        res.append((i,pos.copy(),-Q[:,1].copy()))
    return res
def one(a):
    f,ps=a; n,b,k,r=load(f)
    if 'spad' not in r[k]: return None
    H=hips(r,max(i for i in r if 'P' in r[i])); o=[]
    for p in ps:
        R_=fl(b,k,r,**p); sc=score(b,k,r,R_); m=R_[-1][1]+.3*R_[-1][2]; o.append((100*max(sc),np.hypot(m[0]-H[0],m[2]-H[2]),np.hypot(R_[-1][1][0]-H[0],R_[-1][1][2]-H[2])))
    return n,o
def tab(files,ps,names):
    with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(one,[(f,ps) for f in files]) if x]
    print('%-24s'%''+' '.join('%-15s'%n for n in names))
    for n,o in sorted(L,key=lambda q:(q[0].split('-')[:2],q[0])): print('%-24s'%n+' '.join('%4.0f %.2f/%.2f  '%q for q in o))
if __name__=='__main__':
    F=glob.glob(sys.argv[1]+'/*.json')
    ps=[dict(side=v,bias=b) for b in(0,1) for v in(.8,1.1,1.3,1.6,2.2)]
    tab(F,ps,[f"v{p['side']} b{p['bias']}" for p in ps])

import json,glob,sys,os,numpy as np,itertools
from scipy.spatial.transform import Rotation as R, Slerp
NA,DY=48,.02
def depth(p,X):
    d=X-np.array(p['o']); h=(d@np.array(p['y'])-p['lo'])/DY; ok=(h>=0)&(h<=p['n']-1)
    x=d@np.array(p['x']); z=d@np.array(p['z']); g=(np.arctan2(z,x)/(2*np.pi)*NA)%NA; r=np.array(p['r']).reshape(p['n'],NA)
    h=np.clip(h,0,p['n']-1); h0=np.floor(h).astype(int); h1=np.minimum(p['n']-1,h0+1); g0=np.floor(g).astype(int)%NA; g1=(g0+1)%NA; fh=h-h0; fg=g-np.floor(g)
    e=r[h0,g0]*(1-fg)*(1-fh)+r[h0,g1]*fg*(1-fh)+r[h1,g0]*(1-fg)*fh+r[h1,g1]*fg*fh
    return float(np.where(ok,e-np.hypot(x,z),-1).max())
LEN={'ostrze':.6,'palka':.43}
def load(f):
    n=os.path.basename(f)[:-5]; r={o['i']:o for o in json.load(open(f))['out']}; return n,n.split('-')[1],int(n.split('-')[2]),r
def M(o): return np.array(o['bw']).reshape(4,4)
def mat(mz,top):
    y=-np.array(mz); z=np.array(top); x=np.cross(y,z); return np.stack([x,y,z],1)
smooth=lambda k:k*k*(3-2*k)
def flight(b,a,r,side=.6,down=.4,turn=None,half=.034,swap=False,stock=False):
    o=r[a-1]; w=M(o); m=o['model']; pos=np.append(m['at'],1)@w; pos=pos[:3]; y=-np.array(m['mz'])@w[:3,:3]; z=np.array(m['top'])@w[:3,:3]; y/=np.linalg.norm(y); z/=np.linalg.norm(z); A=np.stack([np.cross(y,z),y,z],1)
    s=np.array([pos[0],0,pos[2]]); s/=np.linalg.norm(s); bar=-y; h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h)
    c=np.cross(s,h)[1]; sp=1.1 if c>=0 else -1.1
    if turn is not None:  # towards the side: no further than onto it
        ang=np.arctan2(c,s@h); sp=-np.sign(ang)*min(abs(ang),turn)
    h2=R.from_rotvec([0,sp,0]).apply(h); up=1 if A[1,0]>=0 else -1; x=np.array([0,up,0.]); B=np.stack([x,-h2,np.cross(x,-h2)],1)
    v=s*side; v[1]=-down; drop=max(0,pos[1]-half); over=(v[1]+np.sqrt(v[1]**2+2*9.81*drop))/9.81
    over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81
    S=Slerp([0,1],R.from_matrix(np.stack([A,B]))); t=0; land=False; res=[]
    for i in range(a,max(r)+1):
        if not land:
            t+=1/60; v[1]-=9.81/60; pos=pos+v/60
            if pos[1]<=half: pos[1]=half; land=True
            Q=S(1 if land else smooth(min(1,t/over))).as_matrix()
        res.append((i,pos.copy(),-Q[:,1].copy()))
    return res
def score(b,a,r,res):
    out=[]; 
    for i,p,mz in res:
        o=r.get(i)
        if not o or 'P' not in o: break
        L=p+np.linspace(-.1,LEN[b],36)[:,None]*mz; X=(np.c_[L,np.ones(36)]@np.linalg.inv(M(o)))[:,:3]
        out.append(max(depth(o['P'][k],X) for k in('tulow','udoR','udoL','glowa')))
    return out
if __name__=='__main__':
    for f in sorted(glob.glob(sys.argv[1]+'/*.json'),key=lambda f:(f.split('-')[1],int(f.split('-')[2][:-5]))):
        n,b,a,r=load(f); o=r[a]
        if 'spad' not in o: print(n,'w pochwie'); continue
        act=[(i,(np.append(q['spad']['at'],1)@M(q))[:3],np.array(q['spad']['mz'])@M(q)[:3,:3]) for i,q in sorted(r.items()) if i>=a and 'spad' in q and 'bw' in q]
        print(n,'d',r[a-1]['d']); print('   gra ',' '.join('%3.0f'%(100*x) for x in score(b,a,r,act)[:36]))
        S=flight(b,a,r); print('   sym ',' '.join('%3.0f'%(100*x) for x in score(b,a,r,S)[:36]),'rozn %.3f'%max(np.linalg.norm(x[1]-y[1]) for x,y in zip(act,S)))

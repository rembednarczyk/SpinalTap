from r5d import *
def fl4(b,a,r,mid=.2,T=.7,spin=1.6,k=5,vmax=2.5,vmin=.6,down=.4,lie=None,H=None):
    half=.034 if b=='ostrze' else .021
    o=r[a-1]; w=M(o); m=o['model']; pos=(np.append(m['at'],1)@w)[:3]; y=-np.array(m['mz'])@w[:3,:3]; z=np.array(m['top'])@w[:3,:3]; y/=np.linalg.norm(y); z/=np.linalg.norm(z); A=np.stack([np.cross(y,z),y,z],1); bar=-y
    fr=pos+bar*mid; s=np.array([fr[0],0,fr[2]]); d=np.linalg.norm(s); s/=d
    drop=max(0,pos[1]-half); over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81; reach=T
    if lie:
        hx,hz=H[0],H[2]; along=s[0]*hx+s[2]*hz; off2=hx*hx+hz*hz-along*along; reach=along+np.sqrt(lie*lie-off2) if off2<lie*lie else 0
    v0=min(vmax,max(vmin,(reach-d)*k/(1-np.exp(-k*over))))
    h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h); ang=np.arctan2(np.cross(s,h)[1],s@h); sp=min(spin,max(-spin,-ang))
    h2=R.from_rotvec([0,sp,0]).apply(h); up=1 if A[1,0]>=0 else -1; x=np.array([0,up,0.]); B=np.stack([x,-h2,np.cross(x,-h2)],1)
    v=s*v0; v[1]=-down; S=Slerp([0,1],R.from_matrix(np.stack([A,B]))); t=0; land=False; res=[]
    for i in range(a,max(r)+1):
        if not land:
            t+=1/60; v[1]-=9.81/60; q=np.exp(-k/60); v[0]*=q; v[2]*=q; pos=pos+v/60
            if pos[1]<=half: pos[1]=half; land=True
            Q=S(1 if land else smooth(min(1,t/over))).as_matrix()
        res.append((i,pos.copy(),-Q[:,1].copy()))
    return res,v0
def one4(a):
    f,ps=a; n,b,k,r=load(f)
    if 'spad' not in r[k]: return None
    H=hips(r,max(i for i in r if 'P' in r[i])); o=[]
    for p in ps:
        R_,v=fl4(b,k,r,H=H,**p); sc=score(b,k,r,R_); m=R_[-1][1]+.3*R_[-1][2]; o.append((100*max(sc),np.hypot(m[0]-H[0],m[2]-H[2]),np.hypot(R_[-1][1][0]-H[0],R_[-1][1][2]-H[2]),v,sum(x>.01 for x in sc)))
    return n,o
def tab4(files,ps):
    with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(one4,[(f,ps) for f in files]) if x]
    for i,p in enumerate(ps): print(i,p)
    for n,o in sorted(L,key=lambda q:(q[0].split('-')[:2],q[0])): print('%-20s'%n+' '.join('%5.1f %.2f/%.2f v%.1f k%d'%q for q in o))
if __name__=='__main__':
    F=glob.glob(sys.argv[1]+'/*'+(sys.argv[2] if len(sys.argv)>2 else '')+'*.json')
    tab4(F,[dict(mid=m,T=T,k=k,spin=s) for m in(.2,.3) for T in(.6,.7) for k in(5,8) for s in(1.1,1.6)])

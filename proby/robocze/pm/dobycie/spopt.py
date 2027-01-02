import glob,numpy as np
from spad import *
D=[load(f) for f in glob.glob('r4s/*.json')]; D=[(n,b,a,r) for n,b,a,r in D if 'spad' in r[a]]; D.sort(key=lambda q:(q[1],q[2]))
def fl(b,a,r,v,down,mode,deg,dirn,half=.034,late=1.):
    o=r[a-1]; w=M(o); m=o['model']; pos=(np.append(m['at'],1)@w)[:3]; y=-np.array(m['mz'])@w[:3,:3]; z=np.array(m['top'])@w[:3,:3]; y/=np.linalg.norm(y); z/=np.linalg.norm(z); A=np.stack([np.cross(y,z),y,z],1)
    s=np.array([pos[0],0,pos[2]]); s/=np.linalg.norm(s)
    if dirn=='prawo': s=np.array([1.,0,0])*(1 if pos[0]>0 else -1)
    if dirn=='pol': s=s+np.array([1.,0,0])*(1 if pos[0]>0 else -1); s/=np.linalg.norm(s)
    bar=-y; h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h); ang=np.arctan2(np.cross(s,h)[1],s@h)
    sp={'gra':np.sign(ang)*1.1,'bok':-np.sign(ang)*min(abs(ang),deg),'nic':0}[mode]
    h2=R.from_rotvec([0,sp,0]).apply(h); up=1 if A[1,0]>=0 else -1; x=np.array([0,up,0.]); B=np.stack([x,-h2,np.cross(x,-h2)],1)
    vv=s*v; vv[1]=-down; drop=max(0,pos[1]-half); over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81
    S=Slerp([0,1],R.from_matrix(np.stack([A,B]))); t=0; land=False; res=[]
    for i in range(a,min(max(r),a+40)+1):
        if not land:
            t+=1/60; vv[1]-=9.81/60; pos=pos+vv/60
            if pos[1]<=half: pos[1]=half; land=True
            Q=S(1 if land else smooth(min(1,t/over*late))).as_matrix()
        res.append((i,pos.copy(),-Q[:,1].copy()))
    return res
if __name__=='__main__':
    best=[]
    for dirn in('od','prawo','pol'):
        for v in(.6,1,1.4,1.8,2.2):
            for down in(.4,0,-.6):
                for mode,deg in(('gra',0),('nic',0),('bok',.6),('bok',1.1),('bok',1.6),('bok',3.2)):
                    c=[]; 
                    for n,b,a,r in D: c.append(sum(x>.005 for x in score(b,a,r,fl(b,a,r,v,down,mode,deg,dirn))))
                    best.append((max(c),sum(c),v,down,mode,deg,dirn,c))
    best.sort(key=lambda q:q[:3]); print([n for n,*_ in D])
    for q in best[:14]: print(q)
    print([q for q in best if q[2]==.6 and q[3]==.4 and q[4]=='gra' and q[6]=='od'])

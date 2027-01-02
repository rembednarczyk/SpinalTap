import sys
from spad import *
from r5k import hips
def fl2(b,a,r,v0,ang,down,spin,half=.034):
    o=r[a-1]; w=M(o); m=o['model']; pos=(np.append(m['at'],1)@w)[:3]; y=-np.array(m['mz'])@w[:3,:3]; z=np.array(m['top'])@w[:3,:3]; y/=np.linalg.norm(y); z/=np.linalg.norm(z); A=np.stack([np.cross(y,z),y,z],1)
    bar=-y; h=np.array([bar[0],0,bar[2]]); h/=np.linalg.norm(h); s=np.array([np.sin(ang),0,np.cos(ang)])
    h2=R.from_rotvec([0,spin,0]).apply(h); up=1 if A[1,0]>=0 else -1; x=np.array([0,up,0.]); B=np.stack([x,-h2,np.cross(x,-h2)],1)
    v=s*v0; v[1]=-down; drop=max(0,pos[1]-half); over=(-down+np.sqrt(down**2+2*9.81*drop))/9.81
    S=Slerp([0,1],R.from_matrix(np.stack([A,B]))); t=0; land=False; res=[]
    for i in range(a,max(r)+1):
        if not land:
            t+=1/60; v[1]-=9.81/60; pos=pos+v/60
            if pos[1]<=half: pos[1]=half; land=True
            Q=S(1 if land else smooth(min(1,t/over))).as_matrix()
        res.append((i,pos.copy(),-Q[:,1].copy()))
    return res,pos0(o,m,w),h
pos0=lambda o,m,w:(np.append(m['at'],1)@w)[:3]
if __name__=='__main__':
    for k in (14,15,16,17):
        n,b,a,r=load(f'{sys.argv[1]}-{k}.json'); H=hips(r,max(i for i in r if 'P' in r[i])); B=[]
        for v0 in(.8,1.2):
            for ang in np.radians(range(0,360,30)):
                for down in(0,.4):
                    for spin in(-2.2,-1.1,0,1.1,2.2):
                        L,p0,h=fl2(b,a,r,v0,ang,down,spin); sc=score(b,a,r,L); m=L[-1][1]+.3*L[-1][2]
                        B.append((round(100*max(sc),1),v0,round(np.degrees(ang)),down,spin,round(float(np.hypot(m[0]-H[0],m[2]-H[2])),2)))
        B.sort(); print(n,'start',np.round(p0,2),'lufa',np.round(h,2),'biodra',np.round(H,2)); print('  v1.2:',*[q for q in B if q[1]==1.2][:6]); print('  v0.8:',*[q for q in B if q[1]==.8][:6])
        print('  od 0.55:',*[q for q in B if q[5]>=.55 and q[0]<=1.5][:8])

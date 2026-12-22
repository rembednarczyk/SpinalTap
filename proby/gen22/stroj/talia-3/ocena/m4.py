# ucho/czaszka/porty: promienie z zewnątrz (rzut ortogonalny z 36 kierunków), skóra widoczna przed i po; + rzeczywiste przebicia: skóra tuż nad włosami
from g import *;import numba as nb
@nb.njit
def ras(S,T,g,n,Z,I):
    for t in range(len(T)):
        a,b,c=S[T[t,0]],S[T[t,1]],S[T[t,2]]
        x0=max(0,int(min(a[0],b[0],c[0])));x1=min(n-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(min(a[1],b[1],c[1])));y1=min(n-1,int(max(a[1],b[1],c[1]))+1)
        d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-12: continue
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d;w=1-u-v
                if u>=0 and v>=0 and w>=0:
                    z=u*a[2]+v*b[2]+w*c[2]
                    if z<Z[y,x]: Z[y,x]=z;I[y,x]=g[t]
gs={k:G(p) for k,p in M.items() if k in('przed','po')};n=700;f=n/.34
def mapa(g,yaw,pit):
    P=[];T=[];L=[];o=0
    for i,(nm,l) in enumerate(g.parts.items()):
        lab=1 if 'SKIN' in nm else 2 if 'HAIR' in nm else 3
        if 'Eyeline' in nm: continue
        for q in l: P.append(q['P']);T.append(q['T']+o);L.append(np.full(len(q['T']),lab));o+=len(q['P'])
    P=np.concatenate(P)-[0,1.47,.01];a,b=np.radians(yaw),np.radians(pit);d=np.array([np.sin(a)*np.cos(b),np.sin(b),-np.cos(a)*np.cos(b)]);r=np.cross([0,1,0],d);r/=np.linalg.norm(r);u=np.cross(d,r)
    S=np.c_[P@r*f+n/2,-(P@u)*f+n/2,-(P@d)];Z=np.full((n,n),9.);I=np.zeros((n,n),int);ras(S,np.concatenate(T),np.concatenate(L),n,Z,I);return I,Z
from scipy import ndimage as nd
for pit in(0,25):
    for yaw in range(0,360,30):
        A,za=mapa(gs['przed'],yaw,pit);B,zb=mapa(gs['po'],yaw,pit);k=nd.binary_opening((A==2)&(B==1),np.ones((3,3)));l,m=nd.label(k);s=nd.sum(k,l,range(1,m+1)) if m else []
        # skora tuz nad wlosami: skupiska skóry otoczone włosami
        h=nd.binary_fill_holes(B==2)&(B==1);h0=nd.binary_fill_holes(A==2)&(A==1);t=nd.binary_fill_holes(B==2)&(B==0);t0=nd.binary_fill_holes(A==2)&(A==0)
        print(pit,yaw,'nowa skóra',int(k.sum()),'największe',int(max(s)) if m else 0,'| skóra w środku włosów przed/po',int(h0.sum()),int(h.sum()),'| tło przez włosy',int(t0.sum()),int(t.sum()),'| widoczna skóra',int((A==1).sum()),int((B==1).sum()))

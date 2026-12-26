import sys; AV=list(sys.argv); sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); sys.argv=sys.argv[:1]; from szyb import *; import json
B=Baza(); n,w,c,k0,pf=AV[1],AV[2],AV[3],int(AV[4]),json.load(open(AV[5]))
from fit2 import fit,PP,knee
ms,flip,hips,go,wz,leg,pn=B.frames(w)[c]; G=json.load(open(f'wyn/{n}/{w}.json')); ix=[B.b.names.index(q) for q in G['joints']]; ms=ms.copy(); g=G['clips'][c]; root=np.array([q['root'] for q in g]).reshape(-1,4,4).copy(); root[:,3,0]-=go[:,0]; root[:,3,2]-=go[:,1]
m=np.einsum('fjab,fbc->fjac',np.array([q['m'] for q in g]).reshape(len(g),-1,4,4),root); ms[:,ix]=np.einsum('jab,fjbc->fjac',B.b.binds[ix],m)
X=np.einsum('ij,fijk->fik',B.w,np.einsum('ik,fijkl->fijl',B.h,ms[:,B.j]))[:,:,:3]*[1,1,flip]; q=X[k0][B.io]; p=pn[k0]
h=q.reshape(16,13,3)[4:]; du=np.gradient(h,axis=1); dv=np.gradient(h,axis=0); nn=-np.cross(du,dv); nn/=np.linalg.norm(nn,axis=2,keepdims=True)+1e-12
d,i=cKDTree(h.reshape(-1,3)).query(p,distance_upper_bound=.04); ok=np.isfinite(d); e=((p[ok]-h.reshape(-1,3)[i[ok]])*nn.reshape(-1,3)[i[ok]]).sum(1); lat=np.sqrt(np.maximum(d[ok]**2-e**2,0)); z=(e>-.001)&(lat<.012)
bi=B.b.binds; nm=B.b.names
for pt,cel,ee in zip(p[ok][z],i[ok][z],e[z]):
    r=[]
    for side in 'LR':
        a=nm.index(f'J_Bip_{side}_UpperLeg'); M=np.linalg.inv(bi[a])@ms[k0,a]; 
        L=((pt*[1,1,flip])-M[3,:3])@np.linalg.inv(M[:3,:3]); K=knee(side); s=np.sign(-bi[a][3,0]); L=L*[s,1,1]; K=K*[s,1,1]
        A=np.array([pf['bx'],0,pf['bz']]); C=K+np.array([pf['kx'],0,pf['kz']]); ww=C-A; t=np.clip((L-A)@ww/(ww@ww),0,1); far=np.linalg.norm(L-A-t*ww)-(pf['br']+(pf['kr']-pf['br'])*t)
        r.append((side,'t %.2f'%t,'lok mm',np.round(L*1000).astype(int).tolist(),'nad stozkiem %.0f'%(far*1000)))
    print('wiersz',cel//13+4,'kol',cel%13,'przebicie mm %.1f'%(ee*1000),*r)

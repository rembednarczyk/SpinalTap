import json,numpy as np
from scipy import ndimage
from PIL import Image
M='/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie/m/'
def load(n):
    d=json.load(open(M+n+'.json')); return np.array(d['p']).reshape(-1,3),np.array(d['i']).reshape(-1,3),np.array(d['c']).reshape(-1,4),np.array(d['n']).reshape(-1,3)
def comps(P,I,v=0.06):
    pts=[];own=[]
    for t,(a,b,c) in enumerate(P[I]):
        n=int(max(np.linalg.norm(b-a),np.linalg.norm(c-a),np.linalg.norm(c-b))/(v*0.7))+1
        u=np.arange(n+1)/n; U,V=np.meshgrid(u,u); k=U+V<=1+1e-9
        q=a+(b-a)*U[k][:,None]+(c-a)*V[k][:,None]; pts.append(q);own+= [t]*len(q)
    pts=np.vstack(pts);own=np.array(own); g=np.floor((pts-pts.min(0))/v).astype(int)
    G=np.zeros(g.max(0)+1,bool);G[tuple(g.T)]=1
    L,n=ndimage.label(G,np.ones((3,3,3))); lab=L[tuple(g.T)]
    # comp containing the lowest point
    main=lab[np.argmin(pts[:,1])]
    out=[]
    for k in range(1,n+1):
        if k==main: continue
        m=lab==k; tr=np.unique(own[m]); lo,hi=pts[m].min(0),pts[m].max(0)
        d=ndimage.distance_transform_edt(L!=main)[tuple(g[m].T)].min()*v
        out.append((len(tr),np.round(hi-lo,2).tolist(),round(float(d),2)))
    return sorted(out,reverse=True)
if __name__=='__main__':
  for sp in range(5):
    for w in range(3):
      r=[]
      for k in ['far','mid']:
        P,I,C,N=load(f'{k}-{sp}-{w}')
        r.append(f"{k} tri {len(I)} v {len(P)} y {P[:,1].min():.2f}..{P[:,1].max():.2f} r {np.hypot(P[:,0],P[:,2]).max():.2f}")
        if k=='far':
          T=P[I]; g=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); s=(g*N[I].sum(1)).sum(1); far=(P,I,C)
          r.append(f"znaki +{(s>1e-9).sum()} -{(s<-1e-9).sum()} 0 {(abs(s)<=1e-9).sum()}")
      print(sp,w,' | '.join(r)); print('   luzne (trojkaty, wymiar, odleglosc od glownej):',comps(far[0],far[1])[:8])

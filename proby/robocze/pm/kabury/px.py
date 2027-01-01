import sys; sys.argv=['x','shots/d1']
import sim,an,numpy as np
from sim import *
J,ms=load('shots/d1'); VP=np.array(J['vp']).reshape(4,4)
im=np.array(an.im).astype(int)
sub=im[245:263,712:736]; print('zielone:'); ys,xs=np.nonzero((sub[...,1]>sub[...,2]+15)); print(sorted(set(zip((xs+712).tolist(),(ys+245).tolist()))))
iv=np.linalg.inv(VP)
def th(px,py):
    a=[(px/1280)*2-1,1-(py/720)*2]; o=np.array([*a,-1,1])@iv; e=np.array([*a,1,1])@iv; o=o[:3]/o[3]; e=e[:3]/e[3]; dr=(e-o)/np.linalg.norm(e-o); out=[]
    for m,p in ms:
        t=np.array(m['ix']).reshape(-1,3); A,B,C=p[t[:,0]],p[t[:,1]],p[t[:,2]]; e1,e2=B-A,C-A; q=np.cross(dr,e2); det=(e1*q).sum(1); ok=abs(det)>1e-14; det=np.where(ok,det,1); s=o-A; u=(s*q).sum(1)/det; r=np.cross(s,e1); v=(r@dr)/det; f=(e2*r).sum(1)/det
        n=np.cross(e1,e2); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
        for i in np.nonzero(ok&(u>=0)&(v>=0)&(u+v<=1)&(f>0))[0]: out.append((f[i],m['name'][-22:]+(' PAS' if m['_gear'] is not None and t[i,0]>=m['_gear'] else ''),int(i),round(float(det[i]/np.linalg.norm(np.cross(e1[i],e2[i]))),2)))
    return sorted(out)[:5]
for q in [(722.5,253.5),(722.5,255.5),(721.5,257.5),(715.5,254.5)]: 
    print(q,im[int(q[1]),int(q[0])]); [print('   ',round(x[0]*1000,1),*x[1:]) for x in th(*q)]
for m,_ in ms: 
    if 'jacket-techwear' in m['name'][-16:]: print(m['name'],m.keys(),m['mat'])

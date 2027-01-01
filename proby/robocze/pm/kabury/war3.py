import sys; D=sys.argv[1] if len(sys.argv)>1 else 'shots/d1'; POSE=sys.argv[2] if len(sys.argv)>2 else None; sys.argv=['x',D]
from sim import *
J,ms=load(D,full=POSE or 'g-tyl'); ms=[x for x in ms if 'Face' not in x[0]['name'] and 'Hair' not in x[0]['name']]
VP=np.array(J['vp']).reshape(4,4); n=np.linalg.norm(VP[:3,1]); fov=2*np.arctan(1/n); print('fov',round(np.degrees(fov),1))
c=np.array([392.5,.95,-30.6]) if POSE is None else np.array([0,.95,0]); q=1.25
def off2(kj,kt,kg,kr=0):
    def off(m,*a):
        if m=='gear': s,z=a; return -kg*q*s-4*kg*6e-8
        nm=m['name']
        if nm.endswith('jacket-techwear'): return (-kj*q,-4*kj)
        if 'primitive6' in nm: return (-kt*q,-4*kt)
        if 'rest' in nm: return (-kr*q,-4*kr)
        return (0,0)
    return off
V={'dzis':(2,0,0),'kurtka0':(0,0,0),'reszta-2':(0,0,0,-2),'reszta-3':(0,0,0,-3),'kurtka1reszta-1':(1,0,0,-1)}
gdzie={k:{} for k in V}
tot={k:np.zeros(5,int) for k in V}
for r in ((1.5,2.5,5) if POSE is None else (1.6,4)):
  for y in ((.35,1.2,2.3) if POSE is None else (1.3,)):
    for az in range(0,360,45):
        a=np.radians(az+10); eye=c+np.array([np.sin(a)*r,y-.95,np.cos(a)*r]); M=look(eye,c,fov,16/9,.1,500)
        H=int(720); pp=720/(2*np.tan(fov/2))/r; hw=int(.5*pp); win=(max(0,640-hw),min(1280,640+hw),max(0,360-hw),min(720,360+hw))
        b=raster(ms,M,1280,720,win,off2(0,0,0)); st=b[1]>=100; ji=[i for i,(m,_) in enumerate(ms) if m['name'].endswith('jacket-techwear')][0]
        for k,v in V.items():
            z=raster(ms,M,1280,720,win,off2(*v)); g=z[1]>=100
            # pas zgubiony, pas tam gdzie go nie widac (przebija cos blizszego), nie-kurtka tam gdzie dzis kurtka
            if k=='dzis': dz=z[1]==ji
            tot[k]+=np.array([st.sum(),(st&~g).sum(),(g&~st).sum(),(dz&~g&(z[1]!=ji)).sum(),((z[1]==ji)&(b[1]!=ji)).sum()])
            for i in np.unique(z[1][dz&~g&(z[1]!=ji)]): nn=ms[i][0]['name'][-26:] if i>=0 else 'tlo'; gdzie[k][nn]=gdzie[k].get(nn,0)+int((z[1][dz&~g]==i).sum())
for k,t in tot.items(): print(f'{k:10s} pas {t[0]} zgubione {t[1]} pas_przez_cos {t[2]} cialo_zamiast_kurtki {t[3]} {gdzie[k]}')

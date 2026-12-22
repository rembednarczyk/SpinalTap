"""Luz kurtki do ciała (pole odległości ciała) w pasach wysokości, mm."""
from krawiec import *;import sys;sys.path.insert(0,'../ocena');from g import G as GG
F=base()['F']
for n in('../seki.vrm','../seki_po.vrm'):
    t=GG(n).find('Tops')[0];P,T=t['P'],t['T'];q=np.concatenate([P,P[T].mean(1)]);q=q[(np.abs(q[:,0])<.15)];print(n)
    for y0,y1 in((.98,1.02),(1.02,1.10),(1.10,1.15),(1.15,1.18)):
        k=q[(q[:,1]>y0)&(q[:,1]<y1)];d=at(F,k)*1000
        print('  ',y0,y1,'przód min',d[k[:,2]<-.07].min().round(1),'tył min',d[k[:,2]>.02].min().round(1),'całość min/med',d.min().round(1),np.median(d).round(1))

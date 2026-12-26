"""Pomiary gotowych plików: trójkąty, materiały, MB, wysokości i luzy od ciała."""
import os
from krawiec import *
from vrmio import V
F=base()['F'];PORT=(1.373,1.401)
for n in('A','A_po','B','B_po','C','C_po'):
    p=dict(dzis='/home/user/SpinalTap/packages/app/public/models/seki.vrm',v2=PO+'v2.vrm').get(n,H+n+'.vrm');v=V(p);J=v.J;t={};pts={}
    for m in J['meshes']:
        for q in m['primitives']:
            nm=J['materials'][q['material']]['name'];T=v.A[q['indices']].ravel();t[nm]=t.get(nm,0)+len(T)//3
            for k in('Tops','Bottoms','Accessory','Shoes'):
                if k in nm: pts[k]=v.A[q['attributes']['POSITION']][np.unique(T)].astype(float)
    print('\n',n,round(os.path.getsize(p)/1e6,2),'MB, trójkąty',sum(t.values()),', materiały',len(J['materials']),', siatki',sum(len(m['primitives']) for m in J['meshes']),{k:x for k,x in t.items() if any(s in k for s in('Tops','Bott','Acc','Shoes','Body'))})
    if n in 'dzis v2'.split(): continue
    P=pts['Tops'];b=P[(np.abs(P[:,0])<.03)&(P[:,2]>.03)];print('  góra z tyłu przy karku y max',round(b[:,1].max(),3),'port niższy od',PORT[0],'zapas cm',round((PORT[0]-.008-b[:,1].max())*100,1),'; dół góry',round(P[:,1].min(),3))
    d=-at(F,P);k=(np.abs(P[:,0])<.13)&(P[:,1]>.95)&(P[:,1]<1.27)
    s=(np.abs(P[:,0])>.18)&(P[:,1]>1.15);d=np.maximum(at(F,P),0)
    print('  luz od ciała, tułów mm: mediana',round(np.median(d[k])*1000,1),'p95',round(np.percentile(d[k],95)*1000,1),'; rękaw mediana',round(np.median(d[s])*1000,1),'p95',round(np.percentile(d[s],95)*1000,1))
    B_=pts['Bottoms'];print('  spodnie od',round(B_[:,1].min(),3),'do',round(B_[:,1].max(),3))

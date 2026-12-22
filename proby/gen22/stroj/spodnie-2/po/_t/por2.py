from pomiar2 import *
import pickle
from PIL import Image
a=pickle.load(open('wzor/v1.pkl','rb'));b=pickle.load(open('ok.pkl','rb'))
x=a['Shoes_01']['tex'].astype(int);y=b['Shoes_01']['tex'].astype(int);d=np.abs(x-y).max(-1);print('buty tex: różnych px',(d>8).mean(), (d>40).mean(), 'mediana różnicy',np.median(d))
Image.fromarray(np.hstack([x,y])[:,:,:3].astype('uint8')).save('_t/buty.png')
_,o=p2.dane(H+'wzor/v1.vrm');_,q=p2.dane(H+'ok.vrm')
for m,n in zip(o,q):
    P,Q=m[2],n[2]
    if P.shape==Q.shape: print(m[0],len(P),'max przesunięcie mm',round(np.abs(P-Q).max()*1000,3))
    else: 
        from scipy.spatial import cKDTree
        u=cKDTree(P).query(Q)[0]*1000;print(m[0],len(P),len(Q),'odl do starego: mediana, p99, max mm',np.round([np.median(u),np.percentile(u,99),u.max()],2))
        if 'Shoes' in m[0]: k=u>1.5;print('   zmiana y',Q[k][:,1].min() if k.any() else None,Q[k][:,1].max() if k.any() else None)

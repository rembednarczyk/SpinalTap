"""r5/med.py <kadr.png>...: mediana włosów, torsu, pomarańczu (nasycenie) i skóry twarzy; nasycenie = (max-min)/max."""
import sys,json; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie')
import numpy as np, colorsys
from PIL import Image
from scipy import ndimage as nd
from miara4 import glowa
for p in sys.argv[1:]:
    K,_,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(int); e=lambda b: nd.binary_erosion(b,np.ones((3,3)),iterations=2)
    w=e(K==3); me=lambda b: np.median(R[b],0).astype(int).tolist() if b.sum()>20 else None
    sat=lambda c: round((max(c)-min(c))/max(max(c),1),2) if c else None
    h=me(w); f=me(e(K==1)); mx=R.max(2); s=(mx-R.min(2))/np.maximum(mx,1); fig=K>0
    o=fig&(R[...,0]>R[...,1]*1.25)&(R[...,1]>R[...,2]*1.15)&(K!=1)&(K!=7)&(mx>90); l,n=nd.label(nd.binary_opening(o)); 
    ss=sorted([(int((l==i).sum()),me(l==i)) for i in range(1,n+1)],reverse=True)[:3] if n else []
    t=me(e(K==6)); print('/'.join(p.split('/')[-2:]),'włosy',h,sat(h),'twarz',f,'inne',t,sat(t),'pomarańcz',[(a,c,sat(c)) for a,c in ss])

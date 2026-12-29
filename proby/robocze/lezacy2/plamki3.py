# pomaranczowe piksele skory na spodniach: spojne plamy, ktorych obwodka jest w co najmniej 65 % czarnym materialem (spodnie), po prawej od bohaterki
import sys,numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,find_objects
n=13
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    orange=(r>90)&(r>1.35*g)&(g>1.1*b)&(r-b>45)
    dark=(a.max(2)<80)&(a.max(2)-a.min(2)<22)
    W=a.shape[1]/n
    lab,k=label(orange,np.ones((3,3))); tot=0; per=np.zeros((2,n),int); where=[]
    for i,s in enumerate(find_objects(lab)):
        y0,x0=max(0,s[0].start-3),max(0,s[1].start-3); w=(slice(y0,s[0].stop+3),slice(x0,s[1].stop+3))
        m=lab[w]==i+1; ring=binary_dilation(m,np.ones((3,3)),2)&~binary_dilation(m,np.ones((3,3)),1)
        c=int(x0//W); fx=(x0%W)/W
        if y0<60 or fx<.42 or ring.sum()==0 or dark[w][ring].mean()<.65: continue
        per[int(y0>=550),c]+=m.sum(); where.append((c,int(x0-c*W),y0,int(m.sum())))
    print(f.split('/')[-2],per.sum(),per.tolist()); print('  ',sorted(where,key=lambda t:-t[3])[:10])

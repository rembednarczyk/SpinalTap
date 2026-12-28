from PIL import Image
import numpy as np
from scipy import ndimage as N
X='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-p1d2c-'
C=lambda p:np.asarray(Image.open(X+p+'.png').convert('RGB')).astype(float)/255
L=lambda p:C(p)@np.array([.2126,.7152,.0722])
for d in (5,15,30):
    m=None
    for l in('full','full-postacie'):
        e=abs(C(f'{l}-{d}-z')-C(f'{l}-{d}-bez')).max(2)>.05
        m=e if m is None else m&e
    H=720/2/np.tan(np.radians(27.5))*1.2/d
    ys,xs=np.mgrid[:720,:1280]; m=N.binary_closing(m,iterations=2)&(abs(xs-640)<H*1.2)&(abs(ys-360)<H*1.3)
    lab,n=N.label(m); sz=N.sum(m,lab,range(1,n+1)); ids=[i+1 for i in np.argsort(-sz)[:2]]
    for i in ids:
        k=N.binary_fill_holes(lab==i); inn=k&~N.binary_erosion(k,iterations=3 if d==5 else 2); out=N.binary_dilation(k,iterations=6 if d==5 else 4)&~k
        cy,cx=N.center_of_mass(k); r=[]
        W=np.maximum(N.uniform_filter(out.astype(float),15),1e-6)
        for l in('full','full-postacie'):
            a=L(f'{l}-{d}-z'); A=C(f'{l}-{d}-z'); loc=N.uniform_filter(np.where(out,a,0),15)/W
            bg=np.stack([N.uniform_filter(np.where(out,A[...,q],0),15) for q in range(3)],2)/W[...,None]
            r.append((abs(a-loc)[inn].mean(),np.linalg.norm(A-bg,axis=2)[inn].mean(),a[inn].mean(),a[out].mean()))
        print(d,'m obiekt',i,'px',int(k.sum()),'x',int(cx),'|dL| przed %.3f po %.3f; RGB przed %.3f po %.3f; L brzeg %.3f->%.3f tlo %.3f->%.3f'%(r[0][0],r[1][0],r[0][1],r[1][1],r[0][2],r[1][2],r[0][3],r[1][3]))
o=Image.new('RGB',(1200,1200))
for i,d in enumerate((5,15,30)):
    w={5:200,15:80,30:40}[d]
    for j,l in enumerate(('full','full-postacie')):
        o.paste(Image.open(X+f'{l}-{d}-z.png').convert('RGB').crop((640-w,360-int(w*.67),640+w,360+int(w*.67))).resize((600,400)),(j*600,i*400))
o.save(X+'b.png')

"""Czarne skupiska większe niż 3 × 3 px na skorupie hełmu, 8 kątów: plamy_helm.py a.png b.png"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(int);o=[]
    for i in range(8):
        c=a[:,i*460:(i+1)*460];g=(c[...,1]>c[...,0]+25)&(c[...,1]>c[...,2]+15);l,n=nd.label(g);g=l==1+np.argmax(np.bincount(l.ravel())[1:])
        ys=np.nonzero(g.any(1))[0];h=np.zeros_like(g)
        for y in ys: x=np.nonzero(g[y])[0];h[y,x[0]:x[-1]+1]=1
        for x in np.nonzero(g.any(0))[0]: y=np.nonzero(g[:,x])[0];q=np.zeros(460,bool);q[y[0]:y[-1]+1]=1;h[:,x]&=q
        b=h&(c.max(-1)<45);q=nd.binary_opening(b,np.ones((4,4)));o.append((nd.label(q)[1],int(b.sum())))
    print(f.split('/')[-2],'skupiska >3x3, czarne px w obrysie zieleni:',o)

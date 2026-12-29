# barw.py po ref x0 y0 x1 y1 : cegla = piksele, gdzie r/b wyzsze niz tynk
import sys,numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion
a=sys.argv; c=tuple(map(int,a[3:7])); p=np.asarray(Image.open(a[1]).convert('RGB').crop(c),float); q=np.asarray(Image.open(a[2]).convert('RGB').crop(c),float)
L=lambda z:z@[.2126,.7152,.0722]
d=np.abs(p-q).max(2); rb=(p[...,0]+1)/(p[...,2]+1); rq=(q[...,0]+1)/(q[...,2]+1)
m=(rb>rq*1.25)&(d>4)
print('cegla %.1f%%'%(m.mean()*100),'cegla rgb',p[m].mean(0).round(),'przed',q[m].mean(0).round(),'jasnosc x%.2f'%(L(p[m]).mean()/L(q[m]).mean()),'r/g %.2f g/r %.2f'%(p[m][:,0].mean()/p[m][:,1].mean(),p[m][:,1].mean()/p[m][:,0].mean()),'odch jasn %.1f'%L(p[m]).std())

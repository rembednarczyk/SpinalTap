# przed/po: nisko i z boku
import sys
from PIL import Image
import numpy as np
from turkus import m
def L(p,b):
    a=np.asarray(Image.open(p).convert('RGB').crop(b)).astype(float); return a,a@[.2126,.7152,.0722]/255
def st(n,a,b,box):
    for w,p in (('przed',a),('po',b)):
        x,l=L(p,box); R,G,B_=x[...,0],x[...,1],x[...,2]; t=(B_>1.3*R)&(G>1.2*R)
        print(n,w,'med %.3f p90 %.3f turkus-med %.3f'%(np.median(l),np.quantile(l,.9),np.median(l[t]) if t.any() else 0), x[t].mean(0).round() if t.any() else '')
d=sys.argv[1]
for k in ('prog','low-prog','tel-koi','low-bok','full-prog'):
    import os
    a=('r5zs/po/' if k=='prog' else 'r5zl/po/')+k+'.png';b=f'{d}/{k}.png'
    if os.path.exists(b): print(k,'|',m(a),'|',m(b))
if os.path.exists(f'{d}/tel-koi.png'):
    st('tel-koi','r5zl/po/tel-koi.png',f'{d}/tel-koi.png',(200,630,660,720))
    st('bok lewa','r5zl/po/low-bok.png',f'{d}/low-bok.png',(640,520,760,640))
    st('bok prawa','r5zl/po/low-bok.png',f'{d}/low-bok.png',(880,540,1120,700))
    st('bok high','r5zs/po/w-bok.png','r5zs/po/w-bok.png',(880,540,1120,700))
    a,b=[np.asarray(Image.open(p).convert('RGB').crop((330,690,830,710))).astype(float)@[.2126,.7152,.0722]/255 for p in ('r5zl/po/low-prog.png',f'{d}/low-prog.png')]
    print('profil prog przed',(a.mean(0).reshape(-1,10).mean(1)*100).astype(int));print('profil prog po   ',(b.mean(0).reshape(-1,10).mean(1)*100).astype(int))

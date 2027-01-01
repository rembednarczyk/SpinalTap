import sys
from PIL import Image, ImageChops
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/v-fbruk2-k/'
w=sys.argv[1]; names=sys.argv[3:]; rows=[]
for n in names:
    a=Image.open(f'{S}{w}-przed/{n}.png').convert('RGB'); b=Image.open(f'{S}{w}-po/{n}.png').convert('RGB')
    A=np.asarray(a,float)/255; B=np.asarray(b,float)/255; L=lambda x:x@[.2126,.7152,.0722]
    h=A.shape[0]//2
    print(w,n,'różne px',int((np.abs(A-B).max(2)>0).sum()),'maks',round(np.abs(A-B).max()*255),'| L góra med %.3f->%.3f dół med %.3f->%.3f p90 dół %.3f->%.3f'%(np.median(L(A[:h])),np.median(L(B[:h])),np.median(L(A[h:])),np.median(L(B[h:])),np.quantile(L(A[h:]),.9),np.quantile(L(B[h:]),.9)), 'czarne(0,0,0) %d->%d'%((A.max(2)==0).sum(),(B.max(2)==0).sum()),'białe %d->%d'%((A.min(2)>.98).sum(),(B.min(2)>.98).sum()))
    r=Image.new('RGB',(1600,450)); r.paste(a,(0,0)); r.paste(b,(800,0)); rows.append(r)
o=Image.new('RGB',(1600,450*len(rows)))
for i,r in enumerate(rows): o.paste(r,(0,450*i))
o.save(sys.argv[2])

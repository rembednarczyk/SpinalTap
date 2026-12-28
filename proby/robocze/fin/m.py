import sys,colorsys
from PIL import Image
import numpy as np
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/'
def arr(p,b): return np.asarray(Image.open(p).convert('RGB').crop(b)).astype(float).reshape(-1,3)
def hsv(c): h,s,v=colorsys.rgb_to_hsv(*(np.asarray(c)/255)); return f'{h*360:.0f}deg s{s:.2f} v{v*255:.0f}'
B={'sc3':[(720,20,840,75),(560,368,690,402),(850,170,872,340),(845,340,875,380)],'koi':[(180,185,265,300),(555,190,612,310),(700,205,770,310),(350,190,440,300)],'plb':[(640,440,700,455) ,(500,320,505,330),(880,280,905,380),(640,290,655,400)]}
def rep(d,s='-22',tag=''):
  import os
  for k,bs in B.items():
    p=d+k+s+'.png'
    if not os.path.exists(p): continue
    a=[arr(p,b) for b in bs]; r=[]
    for x in a:
      l=x@[.299,.587,.114]; r.append(l.std()/l.mean())
    al=np.concatenate(a); l=al@[.299,.587,.114]
    print(tag,k,'std/sr',np.round(r,3),'razem',round(l.std()/l.mean(),3),'med',np.median(l).round(),'kolor',hsv(np.median(al,0)))
if __name__=='__main__':
  rep(P+'zdj5/po/',tag='przed')
  for n in sys.argv[1:]: rep(P+'pod/'+n+'/','',tag=n)

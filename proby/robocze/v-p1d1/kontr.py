import sys; sys.path.insert(0,'.')
import numpy as np
from PIL import Image, ImageFilter
from an import load
L=lambda a:(a[...,:3].astype(float)@np.array([.2126,.7152,.0722]))/255
def dil(m,k): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)))>0
for f in sys.argv[1:]:
    j,i,o=load('out/'+f); al=i[...,3]; ch=(al>=219)&(al<=227); li,lo=L(i),L(o)
    ring=dil(ch,17)&~dil(ch,3)&(al==255); edge=ch&dil(~ch,9)
    if ch.sum()>300 and ring.sum()>200:
        w=lambda l:abs(l[edge].mean()-l[ring].mean())/(l[edge].mean()+l[ring].mean())
        # osobno: średnia różnica bezwzględna tła lokalnie
        print(f,'kontrast sylwetki %.4f -> %.4f (%.1f%%)'%(w(li),w(lo),100*(w(lo)/w(li)-1)),'tło %.3f -> %.3f'%(li[ring].mean(),lo[ring].mean()),end=' | ')
    print(f,'cień<0,12: %.1f -> %.1f%%'%(100*(li<.12).mean(),100*(lo<.12).mean()))

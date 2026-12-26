from sim import *
from PIL import ImageFilter
from scipy.ndimage import maximum_filter
dil=lambda m,k: maximum_filter(m,k)
P0=dict(shade='#433658',deep=(.01,.05),warm=(-.1,.15),floor=(.03,.07),share=.6,sh=(.15,.35))
V={'A':P0,'dno0':dict(P0,floor=(0,.07)),'.028/.06':dict(P0,floor=(.028,.06)),'.03/.07+dark.06':dict(P0,dark=.06),'dark.1':dict(P0,dark=.1)}
import glob
for n in ['../v-p1d1/out/a-tpp','../v-p1d1/out/b-ulica','../v-p1d1/out/c-wrog','../v-p1d1/out/f-high']:
    i,o=load(n); al=i[...,3]; ch=(al>=219)&(al<=227); ring=dil(ch,17)&~dil(ch,3)&(al==255); edge=ch&dil(~ch,9)
    if ch.sum()<300: continue
    br=brush(i,line=(.12,.25)); w=lambda a:(lambda l:abs(l[edge].mean()-l[ring].mean())/(l[edge].mean()+l[ring].mean()))(a@L7)
    # lokalny: średni |różnica| krawędzi do tła w kafelkach
    a0=i[...,:3]/255.; print(n,'P1b %.4f tło %.3f fig %.3f'%(w(a0),(a0@L7)[ring].mean(),(a0@L7)[edge].mean()),'v1 %+.1f%%'%(100*(w(o[...,:3]/255.)/w(a0)-1)),' '.join('%s %+.1f%% (%.1f)'%(k,100*(w(r)/w(a0)-1),100*((r@L7)<.12).mean()) for k,p in V.items() for r in [out2(i,p,br=br)[0]]),'cien0 %.1f'%(100*((a0@L7)<.12).mean()))

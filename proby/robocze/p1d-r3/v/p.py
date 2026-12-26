import sys; sys.path.insert(0,'.')
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from an import load
for f in sys.argv[1:]:
    j,i,o=load('out/po-'+f); al=i[...,3].astype(int); d=np.abs(i[...,:3].astype(int)-o[...,:3]).max(2)
    u,c=np.unique(al,return_counts=True); print('==',f,dict(sorted(zip(u.tolist(),c.tolist()),key=lambda t:-t[1])[:12]))
    for n,s in [('postać 220-226',(al>=220)&(al<=226)),('czyste 253',al==253),('254',al==254),('cienkie 252',al==252),('świat',al==255),('światło <=25',al<=25),('reszta<252',(al<252))]: print('  ',n,int(s.sum()),'zmienione',int((s&(d>0)).sum()))
    E=np.zeros(al.shape+(3,),np.uint8); E[al==255]=(60,60,60); E[al==254]=(255,255,0); E[al==253]=(0,200,255); E[al==252]=(0,110,0); E[(al<252)&(al>=230)]=(255,160,0); E[(al<230)&(al>=215)]=(255,0,0); E[(al<215)]=(255,0,255); E[al<=25]=(255,255,255)
    Image.fromarray(np.vstack([np.hstack([i[...,:3],o[...,:3]]),np.hstack([E,np.repeat(np.clip(d*4,0,255)[...,None],3,2).astype(np.uint8)])])).save(f'out/v-{f}.png')

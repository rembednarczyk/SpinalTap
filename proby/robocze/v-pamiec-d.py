import sys
import numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/v-pamiec-pk/'
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
import os
rows=[]
for n in ['dach-22','rynek-22','parking-22']:
    a,b=L(S+'przed/'+n+'.png'),L(S+'po/'+n+'.png'); c=L(S+'szum/'+n+'.png') if os.path.exists(S+'szum/'+n+'.png') else None
    d=np.abs(a-b).max(2); s=np.abs(a-c).max(2) if c is not None else None
    ys,xs=np.nonzero(d)
    print(n,a.shape,'po/przed',(d>0).sum(),'>16',(d>16).sum(),'max',d.max(),'pole',(xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else None, '| szum',None if s is None else ((s>0).sum(),(s>16).sum(),s.max()))
    if s is not None: m=s>0; print('   poza szumem',((d>0)&~m).sum(),'max',d[~m].max(), 'po vs szum',(np.abs(b-c).max(2)>0).sum())
    g=lambda k:np.repeat(np.clip(k*4,0,255)[:,:,None],3,2)
    rows.append(np.hstack([a,b,g(d)]+([g(s)] if s is not None else [])))
Image.fromarray(np.vstack(rows).astype('uint8')).resize((1600,int(1600*np.vstack(rows).shape[0]/rows[0].shape[1]))).save('/tmp/claude-0/s/999399459739/scratchpad/v-pamiec-d.png')

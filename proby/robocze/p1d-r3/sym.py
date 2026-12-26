import json,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/p1d-r3/'
r=[]
for n in('pelny','cialo','bezzacieku','bezdrobnych','bezciala'):
    d=json.load(open(S+f'sym-{n}.json')); a=np.array(d['out']).reshape(d['H'],d['W'],3); l=a@np.array([.2126,.7152,.0722]); print(n,'śr %.3f ±%.3f min %.3f'%(l.mean(),l.std()/l.mean(),l.min()/l.mean()))
    r.append(np.clip(a*4*255*float(.067/max(l.mean(),.067)),0,255).astype(np.uint8).repeat(4,0).repeat(4,1)); r.append(np.full((r[-1].shape[0],6,3),255,np.uint8))
Image.fromarray(np.hstack(r)).save(S+'sym.png')

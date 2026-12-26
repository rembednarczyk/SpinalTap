from PIL import Image
import numpy as np
S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
def L(p,c=None): return np.asarray(Image.open(p).convert('RGB')).astype(int)
def f(ps,t,box=None):
    a=[L(p).max(2) if 0 else np.asarray(Image.open(p).convert('L')).astype(int) for p in ps]
    if box: x0,y0,x1,y1=box;a=[q[y0:y1,x0:x1] for q in a]
    b=a[1];hi=(b-np.maximum(a[0],a[2])>t)|(np.minimum(a[0],a[2])-b>t)
    return 100*hi.mean()
box=(430,240,870,460)
src={'main':(S+'/v-p3b2/przed/m50%d-22.png',S+'/v-p3b2/przed/mega%d-22.png'),
'r3':(S+'/pm/p3b2/mig-r5/kurt50-%d.png',S+'/pm/p3b2/mig-r5/mega-%d.png'),
'r4':(S+'/pm/p3b2/mig4/kurt50-%d.png',S+'/pm/p3b2/mig4/mega-%d.png')}
for i,n in enumerate(['50m','mega']):
  for t in (15,25,40,60,90):
    print(n,t,*[f"{k} {f([v[i]%j for j in range(3)],t):.3f}/{f([v[i]%j for j in range(3)],t,box):.3f}" for k,v in src.items()],sep=' | ')

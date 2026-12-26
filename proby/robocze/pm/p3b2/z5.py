from PIL import Image
import numpy as np,itertools,os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/'
A={}
for k,p in [('main','zero-main'),('main','zero-main2'),('gał','zero-r4'),*[('main',f'z5/m{i}') for i in (1,2,3)],*[('gał',f'z5/g{i}') for i in (1,2,3)]]:
    f=P+p+'/polnoc-22.png'
    if os.path.exists(f): A[k+' '+p]=np.asarray(Image.open(f).convert('RGB')).astype(int)
r={}
for a,b in itertools.combinations(A,2):
    d=np.abs(A[a]-A[b]).max(2); o=d.copy(); o[550:,:252]=0; r.setdefault(a.split()[0]+'-'+b.split()[0],[]).append((int((d>8).sum()),int(d.max()),int(o.max())))
for k,v in r.items(): print(k,sorted(v))

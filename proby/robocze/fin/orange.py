from PIL import Image
import numpy as np
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/zdj5/'
for n in ('po/plb-22','po/zdobienia-22','s0/plb-22'):
  a=np.asarray(Image.open(P+n+'.png').convert('RGB')).astype(int)
  m=(a[...,0]>125)&(a[...,0]<175)&(abs(a[...,1]-70)<18)&(abs(a[...,2]-80)<18)
  ys,xs=np.nonzero(m); print(n,m.sum())
  h=np.bincount(ys//10,minlength=72); print([ (i*10,int(v)) for i,v in enumerate(h) if v>8])

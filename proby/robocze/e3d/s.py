import glob,os,numpy as np
from PIL import Image
F='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d/film/'
def sk(p):
  a=np.asarray(Image.open(p).convert('RGB')).astype(int);return (a[...,0]>150)&(a[...,0]-a[...,2]>25)
def dil(m):
  o=m.copy()
  for dx in(-1,0,1):
    for dy in(-1,0,1): o|=np.roll(m,(dy,dx),(0,1))
  return o
for c in 'tlum-tega sachiko oyaji tlum-wysoka ume'.split():
  for s in sorted(os.listdir(F+f'kl-{c}-z')):
    r=[int((sk(y)&~dil(sk(x))).sum()) for x,y in zip(sorted(glob.glob(F+f'kl-{c}-bez/{s}/*.jpg')),sorted(glob.glob(F+f'kl-{c}-z/{s}/*.jpg')))]
    print(c,s,'nowe piksele skóry: max',max(r),'suma',sum(r))

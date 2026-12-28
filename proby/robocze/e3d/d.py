import glob,os,numpy as np
from PIL import Image
F='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d/film/'
for c in 'tlum-tega sachiko oyaji tlum-wysoka ume kaito'.split():
  for s in sorted(os.listdir(F+f'kl-{c}-z')):
    a=sorted(glob.glob(F+f'kl-{c}-bez/{s}/*.jpg'));b=sorted(glob.glob(F+f'kl-{c}-z/{s}/*.jpg'))
    n=[];box=[]
    for x,y in zip(a,b):
      d=np.abs(np.asarray(Image.open(x).convert('RGB')).astype(int)-np.asarray(Image.open(y).convert('RGB'))).max(2)>40
      n.append(int(d.sum()))
      if d.any(): q=np.argwhere(d);box.append((*q.min(0),*q.max(0)))
    B=np.array(box) if box else np.zeros((1,4),int)
    print(c,s,Image.open(a[0]).size,len(a),len(b),'max',max(n),'argmax',int(np.argmax(n))+1,'box',B[:,0].min(),B[:,1].min(),B[:,2].max(),B[:,3].max(),n)

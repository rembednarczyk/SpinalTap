import numpy as np; from PIL import Image
a=np.fromfile('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/wzor.raw',np.uint8).reshape(512,512,4)
Image.fromarray(np.hstack([a[...,i] for i in range(4)])).save('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/wzor.png')
r=a[...,0]/255; g=a[...,1]/255
P=np.random.rand(400000,2)*200
def s(c,sz): 
  q=((P/sz)%1*512).astype(int); return c[q[:,1],q[:,0]]
for y in (99,1,0.2):
  t=max(0,min(1,(y)/2.6)); f=1-t*t*(3-2*t)
  u=.66*s(r,11)+.28*s(g,2.7)+.13*f-.05
  print(y,'brak tynku',(u>.738).mean().round(3),'>.56',(u>.56).mean().round(3))
print('siec pokrycie',(a[...,3]>40).mean(), 'pekniecia',(a[...,2]>128).mean())

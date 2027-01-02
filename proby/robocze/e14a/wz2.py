from PIL import Image;import numpy as np
a=np.asarray(Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')).astype(int)
mm=1600/(513-56)
for n,cx,x0,x1 in(('przod',187,135,240),('tyl',941,885,997)):
    s=a[236:304,x0:x1];r,g,b=s[...,0],s[...,1],s[...,2]
    dark=s.sum(-1)<300
    print(n)
    for x in range(0,x1-x0,3):
        y=np.flatnonzero(dark[:,x]);runs=np.split(y,np.flatnonzero(np.diff(y)>1)+1) if len(y) else []
        print(round((x+x0-cx)*mm),[(round((513-236-q[-1]-1)*mm),round((513-236-q[0])*mm)) for q in runs])

import json,numpy as np,sys
from PIL import Image
# wycinki 480x300 wokół ryby, sklejone w rząd
j=json.load(open('sym.json'));a=np.fromfile('sym.f32','f4').reshape(j['n'],j['H'],j['W'],3)
bg=a[:, -1:, :, :]
out=[]
for i in range(j['n']):
    m=(np.abs(a[i]-bg[i]).sum(-1)>.05); ys,xs=np.where(m); 
    I=Image.fromarray((a[i]*255).astype('u1')); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; w=max(xs.max()-xs.min(),(ys.max()-ys.min())*1.6)*1.06/2
    out.append(I.crop((int(cx-w),int(cy-w/1.6),int(cx+w),int(cy+w/1.6))).resize((528,330)))
S=Image.new('RGB',(1584,330*-(-len(out)//3)))
for i,o in enumerate(out): S.paste(o,(i%3*528,i//3*330))
S.save(sys.argv[1])

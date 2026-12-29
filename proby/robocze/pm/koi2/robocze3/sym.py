import json,numpy as np,sys
from PIL import Image
j=json.load(open('sym.json'));a=np.fromfile('sym.f32','f4').reshape(j['n'],j['H'],j['W'],3)
c=3 if j['n']>2 else j['n'];r=-(-j['n']//c);S=np.zeros((r*j['H'],c*j['W'],3),'f4')
for i in range(j['n']): S[i//c*j['H']:(i//c+1)*j['H'],i%c*j['W']:(i%c+1)*j['W']]=a[i]
Image.fromarray((S*255).astype('u1')).save(sys.argv[1])

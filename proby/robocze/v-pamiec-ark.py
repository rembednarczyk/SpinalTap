import sys
import numpy as np
from PIL import Image
z,sz,n,out=sys.argv[1:5]
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
a,b,c,d=L(z+'/przed/'+n),L(z+'/po/'+n),L(sz+'/przed/'+n),L(sz+'/po/'+n)
f=lambda x,y:np.clip(np.abs(x-y).max(2)*4,0,255)
g=lambda k:np.repeat(k[:,:,None],3,2)
ark=np.vstack([np.hstack([a,b]),np.hstack([g(f(a,b)),g(f(c,d))]),np.hstack([g(f(a,c)),g(f(b,c))])])
Image.fromarray(ark.astype('uint8')).resize((1600,int(ark.shape[0]*1600/ark.shape[1]))).save(out)

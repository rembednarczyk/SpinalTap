import sys,json,numpy as np
from PIL import Image
L=np.array([.2126,.7152,.0722])
def load(p):
    j=json.load(open(p+'.json')); w,h=j['w'],j['h']
    f=lambda e: np.frombuffer(open(p+e,'rb').read(),np.uint8).reshape(h,w,4)[::-1]
    return f('.in.rgba'),f('.out.rgba')
def s(a):
    l=(a[...,:3]/255.)@L; m=np.median(l); k=np.abs(l-m)<.6*m; return '%.4f ±%.3f rgb %s'%(m,l[k].std()/m,np.median(a[...,:3].reshape(-1,3),0))
for a in sys.argv[2:]:
    n,x,y,X,Y=a.split(','); i,o=load(f'out/{sys.argv[1]}-{n}'); b=np.s_[int(y):int(Y),int(x):int(X)]
    print(a,'wej',s(i[b]),'| wyj',s(o[b]),'| png',s(np.asarray(Image.open(f'out/{sys.argv[1]}-{n}.png').convert('RGB'))[b]))

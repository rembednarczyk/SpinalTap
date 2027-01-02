import glob,re,os,sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,uniform_filter
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/zdj3/skrypty/'
def seq(v):
  f={}
  for p in glob.glob(P+'film*/f-'+v+'-*.png'): f[int(p[-7:-4])]=p
  return f
S={v:seq(v) for v in('1,zwykle','0.7,skala')}
print({k:len(v) for k,v in S.items()})
def g(p): return np.asarray(Image.open(p).convert('L'),float)
# dopasowanie blokow 30px, szukanie +-6, na siatce; reszta = migotanie niewyjasnione ruchem
def res(a,b,B=20,R=8):
  H,W=a.shape;best=np.full((H//B,W//B),1e9)
  for dy in range(-R,R+1):
    for dx in range(-R,R+1):
      s=np.roll(b,(dy,dx),(0,1));e=np.abs(a-s)[:H//B*B,:W//B*B].reshape(H//B,B,W//B,B).mean((1,3));best=np.minimum(best,e)
  return best[1:-1,1:-1]
R={}
for v,f in S.items():
  G=[g(f[i]) for i in range(75)]
  R[v]=[res(G[i],G[i+1],R=5).mean() for i in range(74)]
  print(v,' '.join(f'{x:.1f}' for x in R[v]))
# arkusz kolejnych klatek wycinka
def strip(x,y,w,h,ks,out,z=3):
  o=Image.new('RGB',((w*z+4)*len(ks),(h*z+4)*2))
  for r,(v,f) in enumerate(S.items()):
    for c,k in enumerate(ks): o.paste(Image.open(f[k]).convert('RGB').crop((x,y,x+w,y+h)).resize((w*z,h*z),0),(c*(w*z+4),r*(h*z+4)))
  o.save(out)
O=sys.argv[1]
strip(690,165,200,130,[18,19,20,21,22],O+'/e1.png')
strip(150,280,200,130,[18,19,20,21,22],O+'/e2.png')

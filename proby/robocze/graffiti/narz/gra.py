"""Malunek z atlasu na tynku tak, jak w grze: ziarno, wiek, puszka. gra.py plik.png px_na_teksel nazwa:wiek[:puszka] ..."""
import sys,re,numpy as np
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/graffiti/tools/graffiti')
import graffiti as g
from PIL import Image
R=g.REPO;A=np.asarray(Image.open(g.TEKSTURY/'graffiti.webp').convert('RGBA')).astype(np.float32)/255
rc=[tuple(map(int,m)) for m in re.findall(r'\[(\d+), (\d+), (\d+), (\d+)\]',(R/'packages/engine/src/renderer/mapcity/graffiti-atlas.generated.ts').read_text())]
P=["#f3f1ea","#ff9a2f","#ff86c2","#c6ff3d","#7fd4ff","#ffe04a","#1b1426","#46127a"]
sk=float(sys.argv[2]);out=[]
for q in sys.argv[3:]:
  n,w,*c=q.split(':');w=float(w)/2;x,y,W,H=rc[list(g.SPIS).index(n)];o=A[y:y+H,x:x+W].copy()
  if c: o[...,:3]=g.barwa(P[int(c[0])])
  a=o[...,3]*(1-g.platy(H,W,w,x,y));sz=o[...,:3]@np.array([.3,.59,.11],np.float32)
  k=np.clip(o[...,:3]*(1-.42*w)+(.8*sz[...,None]+.12)*.42*w,0,1)
  s=(max(1,round(W*sk)),max(1,round(H*sk)));m=Image.BOX if sk<1 else Image.BILINEAR
  a=np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize(s,m))/255.;k=np.asarray(Image.fromarray((k*255).astype(np.uint8)).resize(s,m))/255.
  yy,xx=np.mgrid[0:s[1],0:s[0]];gr=(52.9829189*((xx*.06711056+yy*.00583715)%1))%1
  t=g.tynk(s[1]+16,s[0]+16,3,'#4a4048' if not(c and int(c[0])>5) else '#b8a890');z=t[8:-8,8:-8];ok=(a/.74>.03+.97*gr)[...,None]
  t[8:-8,8:-8]=np.where(ok,k,z);out.append(t)
W=1500;x=y=h=0;L=[]
for t in out:
  if x+t.shape[1]>W: y+=h;x=h=0
  L.append((y,x));x+=t.shape[1];h=max(h,t.shape[0])
M=np.zeros((y+h,W,3),np.float32)
for t,(a,b) in zip(out,L): M[a:a+t.shape[0],b:b+t.shape[1]]=t
Image.fromarray((np.clip(M,0,1)*255).astype(np.uint8)).save(sys.argv[1],quality=92)

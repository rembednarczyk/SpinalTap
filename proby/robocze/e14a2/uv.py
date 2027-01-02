import sys;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki');import model
import pickle,numpy as np
from PIL import Image,ImageDraw
d,a=pickle.load(open('stan.pkl','rb'));kind,p,n,j,w,t,uv=a
own=uv[:,0,0]>5
print(len(t),own.sum(),uv.min((0,1)),uv.max((0,1)))
u=uv%1
e1=np.linalg.norm(p[t[:,1]]-p[t[:,0]],axis=1);e2=np.linalg.norm(u[:,1]-u[:,0],axis=1)
c=p[t].mean(1)
for nm,m in (('tułów',(c[:,1]>.85)&(abs(c[:,0])<.15)),('ramiona',(abs(c[:,0])>.2)&(abs(c[:,0])<.55)),('dłonie',own),('uda',(c[:,1]<.75)&(c[:,1]>.5)),('łydki',(c[:,1]<.45)&(c[:,1]>.1)),('stopy',c[:,1]<.07)):
    print(nm,m.sum(),'mm na 1/1024: p10,50,90',np.round(np.percentile(1000*e1[m]/(e2[m]*1024+1e-9),[10,50,90]),2))
im=Image.new('RGB',(1024,1024),'white');q=ImageDraw.Draw(im)
col=lambda c,o:(0,120,0) if o else ((200,0,0) if c[1]<.07 else (0,0,200) if c[0]<0 else (0,0,0))
for k in range(len(t)): q.polygon([tuple(v*1024) for v in u[k]],outline=col(c[k],own[k]))
im.save('uv.png')

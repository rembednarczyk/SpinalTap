import json,sys,glob
import numpy as np
from PIL import Image,ImageDraw
def rend(f,ang,W=230,H=400,sc=205):
    M=json.load(open(f)); z=np.full((H,W),1e9); im=np.full((H,W,3),(150,165,185),np.uint8)
    a=np.radians(ang); L=np.array([-.3,.5,.8]); L/=np.linalg.norm(L)
    for p in M:
        v=np.array(p['v']); t=np.array(p['t']).reshape(-1,3)
        n=p['n'].lower()
        if 'hair' in n or 'eye' in n or 'outline' in n: pass
        c=np.array((225,185,165)) if 'body' in n else np.array((90,100,150))
        # view from angle a: right-hand screen axis; the figure's right (x+) on the left of the picture from the front
        cx=-(v[:,0]*np.cos(a)-v[:,2]*np.sin(a)); cz=v[:,0]*np.sin(a)+v[:,2]*np.cos(a)
        X=W/2+cx*sc; Y=H-15-v[:,1]*sc
        P=np.stack([X,Y,-cz],1); q=P[t]
        w3=np.stack([cx,v[:,1],cz],1)[t]; N=np.cross(w3[:,1]-w3[:,0],w3[:,2]-w3[:,0]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        S=.35+.65*np.abs(N@L)
        for k in range(len(q)):
            (x0,y0,z0),(x1,y1,z1),(x2,y2,z2)=q[k]; d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
            if abs(d)<1e-6: continue
            a0,a1=int(max(0,min(x0,x1,x2))),int(min(W-1,max(x0,x1,x2)))+1; b0,b1=int(max(0,min(y0,y1,y2))),int(min(H-1,max(y0,y1,y2)))+1
            if a1<=a0 or b1<=b0: continue
            gx,gy=np.meshgrid(np.arange(a0,a1)+.5,np.arange(b0,b1)+.5)
            u=((y1-y2)*(gx-x2)+(x2-x1)*(gy-y2))/d; w=((y2-y0)*(gx-x2)+(x0-x2)*(gy-y2))/d; r=1-u-w
            m=(u>=-.02)&(w>=-.02)&(r>=-.02); zz=u*z0+w*z1+r*z2; s=z[b0:b1,a0:a1]; m&=zz<s
            s[m]=zz[m]; im[b0:b1,a0:a1][m]=c*S[k]
    return Image.fromarray(im)
rows=[]
for k in sys.argv[2].split(','):
  for sp in sys.argv[3].split(','):
    for ang in (180,90):
      r=[]
      for i in (0,4,8,12,16,20):
        t=rend(f'rb/{k}-{sp}-{i}.json',ang); ImageDraw.Draw(t).text((3,3),f'{k} {sp} kl.{i} {ang}',fill=(0,0,0)); r.append(t)
      rows.append(r)
im=Image.new('RGB',(230*12,400*((len(rows)+1)//2)))
for j,r in enumerate(rows):
  for i,t in enumerate(r): im.paste(t,((j%2)*1380+i*230,(j//2)*400))
im.save('z/'+sys.argv[1]+'.jpg',quality=90); print(im.size)

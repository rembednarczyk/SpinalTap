import json,sys,numpy as np
from PIL import Image,ImageDraw
A=json.load(open(sys.argv[1])); C=520; cols=5
im=Image.new('RGB',(C*cols,C*((len(A)+cols-1)//cols)),(205,203,198)); d=ImageDraw.Draw(im)
for k,m in enumerate(A):
    P=np.array(m['p']).reshape(-1,3); I=np.array(m['i']).reshape(-1,3); Q=np.array(m['c']).reshape(-1,4)
    a,b=np.radians(35),np.radians(18 if 'liscie' not in m['n'] else 40)
    x=P[:,0]*np.cos(a)-P[:,2]*np.sin(a); z=P[:,0]*np.sin(a)+P[:,2]*np.cos(a); y=P[:,1]*np.cos(b)+z*np.sin(b); w=z*np.cos(b)-P[:,1]*np.sin(b)
    s=(C-60)/max(np.ptp(x),np.ptp(y)); X=(x-(x.min()+x.max())/2)*s+C/2+C*(k%cols); Y=C/2+20-(y-(y.min()+y.max())/2)*s+C*(k//cols)
    x0,y0=C*(k%cols),C*(k//cols); Z=np.full((C,C),1e9); G=np.array(im.crop((x0,y0,x0+C,y0+C)))
    XX,YY=X-x0,Y-y0
    for i in I:
        ax,bx,cx=XX[i]; ay,by,cy=YY[i]; l,r=int(max(0,min(ax,bx,cx))),int(min(C-1,max(ax,bx,cx))+1); u,v=int(max(0,min(ay,by,cy))),int(min(C-1,max(ay,by,cy))+1)
        den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(den)<1e-9 or r<l or v<u: continue
        gy,gx=np.mgrid[u:v+1,l:r+1]; gx=np.minimum(gx,C-1); gy=np.minimum(gy,C-1)
        e=((by-cy)*(gx-cx)+(cx-bx)*(gy-cy))/den; f=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/den; g=1-e-f
        dz=e*w[i[0]]+f*w[i[1]]+g*w[i[2]]; ok=(e>=0)&(f>=0)&(g>=0)&(dz<Z[gy,gx]); Z[gy[ok],gx[ok]]=dz[ok]; G[gy[ok],gx[ok]]=np.clip(Q[i[0],:3],0,1)*255
    im.paste(Image.fromarray(G),(x0,y0))
    d.text((C*(k%cols)+8,C*(k//cols)+6),f"{m['n']}  {len(I)} trojkatow",fill=(0,0,0))
im.save(sys.argv[2])

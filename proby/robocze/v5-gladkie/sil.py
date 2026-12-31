import numpy as np,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/v5-gladkie')
from an import load
from scipy import ndimage
from PIL import Image,ImageDraw
def mask(P,I,yaw,px):
    c,s=np.cos(yaw),np.sin(yaw); x=(P[:,0]*c-P[:,2]*s+6)/px*3; y=(13-P[:,1])/px*3
    im=Image.new('L',(int(12/px)*3,int(14/px)*3)); d=ImageDraw.Draw(im)
    for t in I: d.polygon([(x[k],y[k]) for k in t],fill=255)
    return np.array(im.resize((int(12/px),int(14/px)),Image.BOX))>100
for px in (0.05,0.08):
  print('px',px)
  for sp in range(5):
    for w in range(3):
      r=[]
      for k in ('mid','far'):
        P,I,C,N=load(f'{k}-{sp}-{w}'); a=[]
        for y in np.arange(12)*np.pi/6:
            m=mask(P,I,y,px); L,n=ndimage.label(m,np.ones((3,3))); z=np.bincount(L.ravel())[1:]; z.sort(); a.append((z[:-1].sum()/z.sum(),z[-2] if n>1 else 0))
        a=np.array(a); r.append(f"{k}: luzne {100*a[:,0].mean():.1f}% sylwetki, najw. kawalek {int(a[:,1].max())} px, widoki z kawalkiem >=60 px: {(a[:,1]>=60).sum()}/12")
      print(sp,w,' | '.join(r))

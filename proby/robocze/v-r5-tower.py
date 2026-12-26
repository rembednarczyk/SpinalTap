import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
S='/tmp/claude-0/s/999399459739/scratchpad/farba-r4/'
W=np.array([.2126,.7152,.0722])
D=[('przed',S+'zdj/przed/'),('a781',S+'p0/'),('teraz',S+'zdj/po/')]
def A(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)
for k,bs in {'dachy':[(955,575,975,700),(1080,580,1100,700),(1108,590,1128,700),(985,575,1010,600),(840,600,880,640)],'mega-dzien':[(452,250,480,300),(445,330,452,470),(560,330,575,480),(300,215,440,235)]}.items():
  for b in bs:
    x,y,X,Y=b; o=[]
    for d,p in D:
      l=G(A(p+k+'.png')@W,.8)[y:Y,x:X]; o.append(f"{d} {l.mean()/255:.3f}/{l.std()/l.mean():.3f}")
    print(k,b,*o)
ims=[]
for k,b,z,g in (('dachy',(780,470,1160,720),1.6,2.0),('mega-dzien',(180,60,600,600),1.45,1.2)):
  for d,p in D:
    im=Image.open(p+k+'.png').convert('RGB').crop(b); ims.append((k,im.resize((int(im.width*z),int(im.height*z)),3).point(lambda v:min(255,int(v*g)))))
q=Image.new('RGB',(ims[0][1].width*3+16,ims[0][1].height+ims[3][1].height+8))
for i,(k,m) in enumerate(ims): q.paste(m,((i%3)*(m.width+8),0 if i<3 else ims[0][1].height+8))
q.save(S+'../v-r5-tower.png')

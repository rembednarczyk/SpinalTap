import sys,io;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import glb
from scipy.ndimage import uniform_filter
g=glb.Glb('po.vrm');m=[m for m in g.json['meshes'] if m['name']=='Bluzka.baked'][0]['primitives'][0]
im=np.asarray(Image.open(io.BytesIO(g.image(m['material']))).convert('RGB')).astype(float);c=np.array([183,177,161.])
mean=uniform_filter(im,(7,7,0));dev=np.sqrt(uniform_filter(((im-mean)**2).sum(2),7).clip(0));L=mean@[.299,.587,.114];hue=np.abs(mean/mean.mean(2,keepdims=True)-c/c.mean()).max(2)
for l in range(70,150,6):
    o=(np.abs(L-l)<3)&(dev<2.5);o[:8]=o[-8:]=0;o[:,:8]=o[:,-8:]=0
    if o.any():
        h=np.where(o,hue,9);y,x=np.unravel_index(h.argmin(),h.shape);print(l,mean[y,x].round(),'barwa',h.min().round(3),(x,y))

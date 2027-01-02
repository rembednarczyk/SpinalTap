"""Próba: fałdy bluzki w różnych miejscach obrazu, żeby zobaczyć kolor na ekranie."""
import sys,json;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import glb,io
from scipy.ndimage import distance_transform_edt,uniform_filter
src=sys.argv[1];out=sys.argv[2]
g=glb.Glb(src);m=[m for m in g.json['meshes'] if m['name']=='Bluzka.baked'][0]['primitives'][0]
im=np.asarray(Image.open(io.BytesIO(g.image(m['material']))).convert('RGB')).astype(float);c=np.array([183,177,161.])
mean=uniform_filter(im,(9,9,0));dev=np.sqrt(uniform_filter(((im-mean)**2).sum(2),9).clip(0));L=mean@[.299,.587,.114];hue=np.abs(mean/mean.mean(2,keepdims=True)-c/c.mean()).max(2)
C=[]
for l in (150,140,130,120,110,100,90,80,70,60):
    s=hue*400+dev*3+np.abs(L-l)*4;y,x=np.unravel_index(s[8:-8,8:-8].argmin(),s[8:-8,8:-8].shape);y+=8;x+=8;C.append(((x+.5)/im.shape[1],(y+.5)/im.shape[0]));print(l,(x,y),mean[y,x].round(),'odch',dev[y,x].round(1),'barwa',hue[y,x].round(3))
a=m['attributes']['TEXCOORD_0'];acc=g.json['accessors'][a];uv=g.array(a).copy();p=g.array(m['attributes']['POSITION'])
t=g.array(m['indices']).reshape(-1,3);q=Part(p.astype(float),None,uv,None,None,t.astype(int));k=pieces(q)
fo=[i for i in np.unique(k) if (v:=p[t[k==i]].reshape(-1,3))[:,1].max()<1.03 and v[:,1].min()>.9 and np.ptp(v[:,1])>.008 and len(v)<100]
fo=sorted(fo,key=lambda i:(p[t[k==i]].reshape(-1,3)[:,2].mean()>0,p[t[k==i]].reshape(-1,3)[:,0].mean()>0,-p[t[k==i]].reshape(-1,3)[:,1].mean()))
for n,i in enumerate(fo):
    w=np.unique(t[k==i]);uv[w]=C[n%len(C)];v=p[w];print('fałda',n,v.mean(0).round(3))
bv=g.json['bufferViews'][acc['bufferView']];B=bytearray(g.bin);o=bv.get('byteOffset',0)+acc.get('byteOffset',0);raw=uv.astype('<f4').tobytes();assert bv.get('byteStride',8)==8;B[o:o+len(raw)]=raw
open(out,'wb').write(glb.pack(g.json,bytes(B)))

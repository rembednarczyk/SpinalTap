import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
from PIL import Image
pk,who,name,clip,fr,out=sys.argv[1:]; fr=int(fr)
b=gc.Ubrany(D+f'/mori/{name}.vrm'); P=poses(pk,who,name,clip)[fr]
v=gc.patches(b,P).get(('spodnie','fartuch')); print(v)
look=v[1]; p,flip=b.posed(P)
keep=np.isin(b.layer,('spodnie','fartuch')); t=b.t[keep]; lay=b.layer[keep]
col=np.where(lay=='fartuch',0,1); C=np.array([[200,170,120],[60,80,200]],float)
nn=np.zeros_like(p); fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
for k in range(3): np.add.at(nn,t[:,k],fn)
nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
own=np.unique(t[col==0]); own=own[p[own,1]<np.median(p[own,1])]
mid=(p[own].max(0)+p[own].min(0))/2
ims=[raster.shaded(p,t,nn,lambda k,s:C[col[k]],look[0]+d,mid,.3,(500,500),tilt=look[1]) for d in (0,-40)]
Image.fromarray(np.concatenate(ims,1)).save(out)

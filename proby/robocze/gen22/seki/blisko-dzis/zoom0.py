import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from vrmio import *;from gbr import *;import pickle
o=pickle.load(open('../po/v1.pkl','rb'));I=[]
for m,a,h,y in((None,0,.17,1.43),(None,35,.17,1.43),({3:1.},0,.10,1.39)):
    I.append(render(parts('../po/v1.vrm',m,over=o),a,size=640,ss=2,h=h,target=(0,y,-.01)))
sheet(I,3,'_t/z0.png')
v=V('../po/v1.vrm');S=Image.new('RGB',(1536,512));S.paste(v.img(0).convert('RGB'),(0,0));S.paste(v.img(20).convert('RGB').resize((512,512)),(512,0));S.paste(v.img(18).convert('RGB').resize((512,512)),(1024,0));S.save('_t/m0.png')
# uklad UV ust i pasow
import numpy as np
q=v.J['meshes'][0]['primitives'];C=v.A[0]*[100,100,-100];U=v.A[q[0]['attributes']['TEXCOORD_0']]
for i,n in((0,'usta'),(1,'bialka'),(2,'eyeline'),(3,'lash'),(4,'brow'),(5,'iris'),(6,'hl')):
    u=np.unique(v.A[q[i]['indices']]);r=u[C[u,0]>0.01];print(n,len(u),'x',C[r,0].min().round(2),C[r,0].max().round(2),'y',C[r,1].min().round(2),C[r,1].max().round(2),'z',C[r,2].min().round(2),C[r,2].max().round(2),'uv',U[r].min(0).round(3),U[r].max(0).round(3))

import sys,io,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb; from PIL import Image
g=Glb(sys.argv[1]); q=next(m for m in g.json['meshes'] if m['name'].endswith('koszula'))['primitives'][0]
v=g.json['bufferViews'][g.json['images'][0]['bufferView']]; pic=np.array(Image.open(io.BytesIO(bytes(g.bin[v['byteOffset']:v['byteOffset']+v['byteLength']]))).convert('L')).astype(float)
p=g.array(q['attributes']['POSITION']).astype(float); uv=g.array(q['attributes']['TEXCOORD_0']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int); e=np.cumsum([0]+[n for _,n in q['extras']['elementy']])
i=[n for n,_ in q['extras']['elementy']].index('kolnierz'); T=t[e[i]:e[i+1]]
G=np.array([(a,b,1-a-b) for a in np.linspace(.02,.96,20) for b in np.linspace(.02,.96,20) if a+b<.98])
s=np.einsum('gk,tkd->tgd',G,uv[T])*2048; P=np.einsum('gk,tkd->tgd',G,p[T])*1000
c=pic[s[...,1].astype(int),s[...,0].astype(int)]
m=np.median(c); print('mediana',m,'min',c.min()); 
bad=np.argwhere((c<.45*m)&(P[...,0]<-20)&(P[...,2]<-70))
print(len(bad),[ (P[a,b].round().astype(int).tolist(),int(c[a,b]),s[a,b].astype(int).tolist()) for a,b in bad[:12]])
# trojkaty o malej powierzchni uv lub odwrocone
a=uv[T]; ar=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*2048**2/2; A=np.linalg.norm(np.cross(p[T][:,1]-p[T][:,0],p[T][:,2]-p[T][:,0]),axis=1)/2; f=np.cross(p[T][:,1]-p[T][:,0],p[T][:,2]-p[T][:,0]); n=g.array(q['attributes']['NORMAL'])[T].mean(1); w=(f*n).sum(1)<0
print('odwrocone wzgl. normalnych',w.sum(),[(p[x].mean(0)*1000).round().astype(int).tolist() for x in T[w]][:12])

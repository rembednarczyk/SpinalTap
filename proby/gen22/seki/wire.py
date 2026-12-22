import sys;sys.path.insert(0,'../glowa')
import lib,numpy as np
from PIL import Image,ImageDraw
lib.P='/home/user/SpinalTap/packages/app/public/models/seki.vrm'
J,A=lib.load();p=J['meshes'][0]['primitives'];P=A(p[0]['attributes']['POSITION'])
print([J['materials'][q['material']]['name'] for q in p])
b=J['meshes'][1]['primitives'];PB=A(b[0]['attributes']['POSITION'])
W=1100;k=W/.24
o=Image.new('RGB',(W*2,W),'white');d=ImageDraw.Draw(o)
f=lambda q:((-q[0]+.12)*k,(1.60-q[1])*k); s=lambda q:(W+(.13+-q[2])*k*1-0+ -.0*k,(1.60-q[1])*k)
def dr(P,T,c):
    for t in T:
        a=P[t]
        n=np.cross(a[1]-a[0],a[2]-a[0])
        if n[2]<0: d.polygon([f(v) for v in a],outline=c)
        if n[0]<0: d.polygon([s(v) for v in a],outline=c)
for i,c in((7,'black'),(8,'gray'),(2,'red'),(4,'blue'),(5,'green'),(1,'orange'),(0,'purple')): dr(P,A(p[i]['indices']).reshape(-1,3).astype(int),c)
for q in b[:4]:
    T=A(q['indices']).reshape(-1,3).astype(int);T=T[(PB[T][:,:,1]>1.30).all(1)];dr(PB,T,'teal')
for i in range(25):
    y=1.60-i*.01;d.line([(0,(1.6-y)*k),(2*W,(1.6-y)*k)],fill=(255,190,190) if i%5 else (255,60,60));d.text((2,(1.6-y)*k),f'{y:.2f}',fill='red')
for i in range(-11,12): d.text(((i*.01+.12)*k,4),str(-i),fill='blue');d.text((W+(.13+i*.01)*k,4),str(i),fill='blue')
o.save('wire.png')
F=P[np.unique(A(p[7]['indices']))];m=F[np.abs(F[:,0]-0.0)<.0008];m=m[np.argsort(-m[:,1])];print((m*100).round(2).tolist())

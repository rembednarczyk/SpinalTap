import sys,json,numpy as np
from PIL import Image
n,x,y,X,Y,k,out=sys.argv[1],*map(int,sys.argv[2:7]),sys.argv[7]
j=json.load(open(f'out/{n}.json')); w,h=j['w'],j['h']; f=lambda e: np.frombuffer(open(f'out/{n}'+e,'rb').read(),np.uint8).reshape(h,w,4)[::-1]
a=[f('.in.rgba'),f('.out.rgba'),np.asarray(Image.open(f'out/{n}.png').convert('RGB'))]
c=[np.clip(q[y:Y,x:X,:3].astype(float)*4,0,255).astype(np.uint8).repeat(k,0).repeat(k,1) for q in a]
al=np.repeat(a[0][y:Y,x:X,3:4],3,2).repeat(k,0).repeat(k,1); al=np.where(al==255,0,255).astype(np.uint8)
s=np.full((c[0].shape[0],8,3),255,np.uint8); Image.fromarray(np.hstack([c[0],s,c[1],s,c[2],s,al])).save(out)

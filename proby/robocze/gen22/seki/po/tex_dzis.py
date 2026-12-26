import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from PIL import Image
from vrmio import *
v=V();J=v.J
for i,m in enumerate(J['materials']):
    im=v.img(v.tex(i));a=np.asarray(im);k=a[...,3]>200;print(i,m['name'],im.size,'src',v.tex(i),'sr',a[k][:,:3].mean(0).round() if k.any() else None,m['pbrMetallicRoughness'].get('baseColorFactor'))
for i,q in enumerate(J['meshes'][0]['primitives']): 
    T=v.A[q['indices']].reshape(-1,3);P=v.A[q['attributes']['POSITION']][np.unique(T)];print(i,J['materials'][q['material']]['name'],len(T),P.min(0).round(3),P.max(0).round(3))
S=Image.new('RGB',(1536,512),(120,120,120))
for j,n in enumerate(('EyeIris','EyeHighlight','EyeWhite')): im=v.img(v.tex(v.mat(n))).resize((512,512));S.paste(im,(512*j,0),im)
S.save('po/_tex.png')
b=v.mat('Body_00_SKIN');im=v.img(v.tex(b)).convert('RGB');a=np.asarray(im);q=[q for q in J['meshes'][1]['primitives'] if q['material']==b][0];T=np.unique(v.A[q['indices']]);P=v.A[q['attributes']['POSITION']][T];U=v.A[q['attributes']['TEXCOORD_0']][T]
for l,k in (('rece',np.abs(P[:,0])>.5),('szyja',P[:,1]>1.33)): u=(U[k]%1*[im.width-1,im.height-1]).astype(int);print(l,k.sum(),np.median(a[u[:,1],u[:,0]],0))
f=v.mat('Face_00_SKIN');a=np.asarray(v.img(v.tex(f)).convert('RGB'));q=J['meshes'][0]['primitives'][7];T=np.unique(v.A[q['indices']]);U=v.A[q['attributes']['TEXCOORD_0']][T];u=(U%1*[a.shape[1]-1,a.shape[0]-1]).astype(int);print('twarz',np.median(a[u[:,1],u[:,0]],0))

import sys,numpy as np,json
from PIL import Image,ImageFilter
w=sys.argv[1]; k=np.asarray(Image.open(f'g/{w}-kolor.png').convert('RGBA')).astype(float); a=np.asarray(Image.open(f'g/{w}-ao.png').convert('L').filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype(float)/255
pusto=k[...,:3].sum(-1)<6
ss=lambda x,l,h:np.clip((x-l)/(h-l),0,1)**2*(3-2*np.clip((x-l)/(h-l),0,1))
m=.68+.16*ss(a,.10,.16)+.16*ss(a,.40,.48)
c=k[...,:3]*m[...,None]*np.array([1,1,1])+(1-m[...,None])*np.array([10,6,26])
# puste piksele biorą barwę najbliższej wyspy
c[pusto]=0; ok=~pusto; c=c*ok[...,None]
for _ in range(40):
    if ok.all(): break
    s=np.zeros_like(c); n=np.zeros(ok.shape)
    for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): s+=np.roll(c*ok[...,None],(dx,dy),(0,1)); n+=np.roll(ok,(dx,dy),(0,1))
    q=(~ok)&(n>0); c[q]=s[q]/n[q][:,None]; ok|=q
Image.fromarray(c.clip(0,255).astype(np.uint8)).save(f'g/{w}-tex.png')

import sys,numpy as np
from PIL import Image
from scipy.ndimage import median_filter as M,label,find_objects
L=np.array([.2126,.7152,.0722])
def n(p,b=None):
    l=np.asarray(Image.open(p).convert('RGB')).astype(float)@L
    m=M(l,9); k=(l+6)<.72*(m+6)
    lb,c=label(k,np.ones((3,3))); r={1:0,2:0,3:0}
    for i,o in enumerate(find_objects(lb),1):
        h,w=o[0].stop-o[0].start,o[1].stop-o[1].start
        if max(h,w)<=3 and l[o].max()<110: r[max(h,w)]+=1
    return r
E={'prog':'prog-22','mega':'mega-22','zdobienia':'zdobienia-22'}
for k,e in E.items():
    print(k,'przed',n(f'../ocena-p1d1-r2/przed/{e}.png'),'r2',n(f'../ocena-p1d1-r2/po/{e}.png'),*(f'{v} {n(f"out/{v}-{k}.png")}' for v in sys.argv[1:]))
from PIL import Image as I
W={'prog':[(230,255,290,330),(80,320,180,400),(250,340,330,430)],'mega':[(190,400,290,470),(380,300,470,440),(960,330,1000,400)],'zdobienia':[(757,170,825,250),(925,150,955,430),(600,240,680,290),(1110,240,1270,290),(740,250,830,330)]}
def w(p,bs):
    l=np.asarray(I.open(p).convert('RGB')).astype(float)@L; m=M(l,9); k=(l+4)<.72*(m+4); lb,c=label(k,np.ones((3,3))); r=0
    for i,o in enumerate(find_objects(lb),1):
        h,ww=o[0].stop-o[0].start,o[1].stop-o[1].start; y,x=o[0].start,o[1].start
        if max(h,ww)<=3 and any(a<=x<c and b<=y<d for a,b,c,d in bs): r+=1
    return r
for k,e in E.items(): print(k,'na murze: przed',w(f'../ocena-p1d1-r2/przed/{e}.png',W[k]),'r2',w(f'../ocena-p1d1-r2/po/{e}.png',W[k]),*(f'{v} {w(f"out/{v}-{k}.png",W[k])}' for v in sys.argv[1:]))

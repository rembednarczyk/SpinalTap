# k8-czern.py <png>...: skupiska czerni (suma RGB < 60) wewnątrz włosów (maska: trójkąty włosów, zwężona o 8 px) i ich położenie
import sys,json
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); m=json.load(open(p.replace('.png','.json')))
    M=Image.new('L',(a.shape[1],a.shape[0])); d=ImageDraw.Draw(M)
    for s in m['siatki']:
        if s['part']!='hair': continue
        at=np.array(s['at']).reshape(-1,3)[:,:2]; I=np.array(s['I']).reshape(-1,3)
        for t in I: d.polygon([tuple(at[i]) for i in t],fill=255)
    h=N.binary_erosion(np.asarray(M)>0,iterations=8); b=(a.sum(2)<60)&h
    L,n=N.label(b,np.ones((3,3))); sz=N.sum(b,L,range(1,n+1)); c=N.center_of_mass(b,L,range(1,n+1))
    o=sorted([(int(s),int(x),int(y)) for s,(y,x) in zip(sz,c) if s>2],reverse=True)
    print(p.split('/')[-1],'włosy px',int(h.sum()),'skupiska >2:',len(o),o[:10])

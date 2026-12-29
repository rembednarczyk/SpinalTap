# gdzie w kadrach z arkusza (A, B) tusz zniknął: skupiska pikseli, które w B są wyraźnie jaśniejsze, bez tuszu w sąsiedztwie
import numpy as np,sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
K='/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod/'; out=[]
for n in ['rynek','krakowskie','zdobienia','mega']:
    a,b=[np.asarray(Image.open(f'{K}zrzut/{n}-{k}.png').convert('RGB')).astype(float)@[.299,.587,.114] for k in 'AB']
    for zn,x,y in (('zgubione',a,b),('nowe',b,a)):
        g=(y-x)/np.maximum(12,np.maximum(x,y))>0.3
        g&=nd.minimum_filter(y,3)>x+0.3*np.maximum(12,y)*0.8
        l,c=nd.label(g,np.ones((3,3))); sz=nd.sum(g,l,range(1,c+1)) if c else np.array([]); o=np.argsort(-sz)[:3]
        ob=nd.find_objects(l); print(n,zn,'pikseli',int(g.sum()),'skupisk',c,'największe',[(int(sz[q]),(ob[q][1].start,ob[q][0].start,ob[q][1].stop,ob[q][0].stop)) for q in o])
        if zn=='zgubione':
            for q in o[:2]: out.append((n,ob[q],int(sz[q])))
w,h,z=95,34,8; ar=Image.new('RGB',(2*w*z+10,min(6,len(out))*(h*z+18)),'white'); d=ImageDraw.Draw(ar)
for r,(n,(sy,sx),c) in enumerate(sorted(out,key=lambda t:-t[2])[:6]):
    for k in 'AB':
        im=Image.open(f'{K}zrzut/{n}-{k}.png').convert('RGB'); x=min(max((sx.start+sx.stop)//2-w//2,0),im.width-w); y=min(max((sy.start+sy.stop)//2-h//2,0),im.height-h)
        ar.paste(im.crop((x,y,x+w,y+h)).resize((w*z,h*z),0),((w*z+10)*(k=='B'),r*(h*z+18)+18))
    d.text((4,r*(h*z+18)+3),f'{n} {c} px, srodek ({(sx.start+sx.stop)//2},{(sy.start+sy.stop)//2}): dzis | po',fill='black')
ar.save(K+'zgub.png'); print(ar.size)

"""Odległość barw tors-tło i nogi-tło z arkuszy odległości; plamy w kroku z arkusza biegy."""
import sys,numpy as np
from PIL import Image
def lab(c):
    c=np.asarray(c,float)/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92);X=c@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/[.9505,1,1.089];f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ostatni-kurs/'
for n,k in(('A_po','gra/wyniki/A_po'),('stary','gra/wyniki/ok'),('nowy','po/gra/wyniki/'+(sys.argv[1] if len(sys.argv)>1 else 'ok'))):
    o=[]
    for d in range(1,7):
        L=lab(np.asarray(Image.open(D+k+f'/odleglosci-{d}.png').convert('RGB')));m=lambda y0,y1,x0,x1:np.median(L[y0:y1,x0:x1].reshape(-1,3),0);t=m(190,250,225,265);o.append((np.linalg.norm(t-m(190,250,20,120)).round(1),np.linalg.norm(m(300,400,225,275)-m(300,400,20,120)).round(1)))
    print(n,'tors/nogi dzień 3 10 25, noc 3 10 25:',[tuple(map(float,x)) for x in o])

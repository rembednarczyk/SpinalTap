import sys,colorsys
import numpy as np
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'
def hsl(p,box,lo,hi,s=.35):
    a=np.asarray(Image.open(D+p+'.png').convert('RGB').crop(box)).reshape(-1,3)/255.
    mx=a.max(1);mn=a.min(1);L=(mx+mn)/2;C=mx-mn;S=C/np.maximum(1-abs(2*L-1),1e-6)
    r,g,b=a.T; C2=np.maximum(C,1e-6)
    H=np.where(mx==r,((g-b)/C2)%6,np.where(mx==g,(b-r)/C2+2,(r-g)/C2+4))*60
    m=(H>=lo)&(H<=hi)&(S>s)&(L>.2)&(L<.92)
    q=lambda v:'/'.join(f'{x:.2f}' for x in np.percentile(v[m],[20,50,80])) if m.any() else '-'
    print(f'{p:26s} n={m.sum():5d} H {q(H)} S {q(S)} L {q(L)}')
if __name__=='__main__':
    for x in sys.argv[1:]:
        p,b,r=x.split('@'); hsl(p,tuple(map(int,b.split(','))),*map(float,r.split(',')))

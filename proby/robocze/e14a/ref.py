from PIL import Image;import numpy as np
from scipy import ndimage as nd
a=np.asarray(Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')).astype(int)
# background bluish: b>r+15 & light
def fig(x0,x1,y0=50,y1=518):
    s=a[y0:y1,x0:x1];r,g,b=s[...,0],s[...,1],s[...,2]
    bg=(b-r>12)&(s.sum(-1)>430)
    m=~bg;m=nd.binary_opening(m,iterations=1);l,n=nd.label(m);k=np.argmax(np.bincount(l.ravel())[1:])+1
    return nd.binary_fill_holes(l==k)
F={'przod':fig(60,318),'bok':fig(640,750),'tyl':fig(812,1068),'bokL':fig(1140,1222)}
if __name__=='__main__':
    for k,m in F.items():
        ys=np.nonzero(m.any(1))[0];print(k,ys.min(),ys.max(),m.shape)
    top,bot=[np.nonzero(F['przod'].any(1))[0][i] for i in(0,-1)]
    mm=1600/(bot-top)
    for y in(.05,.1,.15,.2,.3,.4,.5,.6,.7,.76,.8,.85,.9,.95,1.0,1.05,1.1,1.15,1.2,1.25,1.3):
        r=int(bot-y*1000/mm);row=[]
        for k in('przod','bok','tyl','bokL'):
            q=F[k][r];l,n=nd.label(q);w=[round((l==i).sum()*mm) for i in range(1,n+1)];row.append((k,w))
        print(y,row)

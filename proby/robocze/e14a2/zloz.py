"""Wiersz wzoru i wiersze z gry w jednej skali. zloz.py <wyjście> <kadr cale|gora|nogi> <katalog orto>..."""
from PIL import Image;import sys
REF=Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('RGB')
W='/root/wzor-seki/e14a2/'
CX=(186.5,460,695,941);K=1200/1.85;TOP={}
def wz(i,y0,y1,w,h):
    k=h/(y1-y0)*.0035;return REF.resize((w,h),Image.LANCZOS,box=(CX[i]-w/2/k,512-y1/.0035,CX[i]+w/2/k,512-y0/.0035))
def gra(o,i,y0,y1,w,h,s=1.04):
    top=o.height-1200;k=h/(y1-y0);c=640*i+320;fl=top+1200-.05*K;ww=w/k*K*s
    return o.resize((w,h),Image.LANCZOS,box=(c-ww/2,fl-y1*K*s,c+ww/2,fl-y0*K*s))
A={'cale':(-.02,1.62,400,800),'gora':(.84,1.33,400,420),'nogi':(.0,.58,400,500)}
if __name__=='__main__':
    y0,y1,w,h=A[sys.argv[2]];rows=sys.argv[3:]
    g=Image.new('RGB',(4*w,h*(1+len(rows))))
    for i in range(4):
        g.paste(wz(i,y0,y1,w,h),(i*w,0))
        for r,n in enumerate(rows): o=Image.open(W+f'orto-{n}/orto.png').convert('RGB');g.paste(gra(o,i,y0,y1,w,h),(i*w,h*(r+1)))
    g.save(W+sys.argv[1]);print(g.size,o.size)

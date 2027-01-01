# gl.py <out> <n kol> <powiększenie polowy boku m> <kadr>...: wycinek głowy z maski
import sys,numpy as np
from PIL import Image,ImageDraw
from miara4 import glowa
def wyc(p,pol=0.15,dx=0,dy=0):
    K,us,m=glowa(p); 
    f=us[us[:,2]<=us[:,2].min()+0.012] if len(us) else None
    if any(q[0].endswith('Body_primitive1') and q[1]=='hair' for q in m['szer']): cx,cy=m['W']/2,m['H']/2
    else: cx,cy=f[:,0].mean(),f[:,1].mean()-0.03*m['mpx']
    r=pol*m['mpx']; cx+=dx*m['mpx']; cy+=dy*m['mpx']
    return Image.open(p).convert('RGB').crop((int(cx-r),int(cy-r),int(cx+r),int(cy+r)))
if __name__=='__main__':
    out,n,pol=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); W=1500//n; I=[]
    for a in sys.argv[4:]:
        p,*q=a.split('@'); d=[float(x) for x in q[0].split(',')] if q else [0,0]
        m=wyc(p,pol,*d); m=m.resize((W,W),Image.NEAREST); ImageDraw.Draw(m).text((4,4),p.split('/',1)[1],fill='red'); I.append(m)
    A=Image.new('RGB',(1500,W*((len(I)+n-1)//n)))
    for i,m in enumerate(I): A.paste(m,(i%n*W,i//n*W))
    A.save(out)

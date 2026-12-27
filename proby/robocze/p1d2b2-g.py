# p1d2b2-g.py <katalog...>: barwa bruku w punktach świata (kadry klin, koi, zach, zdobienia, mega, prog), rzut z kamery
import sys,json,os,colorsys,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=json.load(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-b/k.json'))
K={k:dict(v,przes=0) for k,v in K.items()}
v=lambda x,y,z:dict(x=x,y=y,z=z)
K.update(zdobienia=dict(oko=v(327.6,.9,-83.2),cel=v(320.3,1.9,-72.6),fov=65,przes=.27),prog=dict(oko=v(321.5,.75,-73.3),cel=v(316.4,1.7,-93.6),fov=62,przes=.24),mega=dict(oko=v(340.2,.7,-92.9),cel=v(420,9.5,-95.4),fov=55,przes=.2))
def px(k,x,z,y=-.4):
    c=K[k];o=np.array([c['oko'][a] for a in'xyz'],float);t=np.array([c['cel'][a] for a in'xyz'],float)
    f=t-o;f/=np.linalg.norm(f);r=np.cross([0,1,0],f);r/=np.linalg.norm(r);u=np.cross(f,r);d=np.array([x,y,z])-o
    w=d@f
    if w<.3: return None
    h=1/np.tan(np.radians(c['fov'])/2);X=(d@r)/w*h*9/16;Y=(d@u)/w*h-2*c['przes']
    return 640*(1+X),360*(1-Y)
P=[l.split('|') for l in open(S+'p1d2b2-pkt.txt').read().strip().split('\n')]
def main():
    for l in P:
        k,n,x,z=l[:4];q=px(k,float(x),float(z),float(l[4]) if len(l)>4 else -.4)
        o=[]
        for d in sys.argv[1:]:
            p=next((p for p in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(p)),None)
            if not p or not q or not(12<q[0]<1268 and 6<q[1]<714): o.append(f'- {q}');continue
            a=np.asarray(Image.open(p).convert('RGB').resize((1280,720),1)).astype(float)/255
            a=a[int(q[1])-5:int(q[1])+6,int(q[0])-11:int(q[0])+12].reshape(-1,3);c=np.median(a,0);h,s,_=colorsys.rgb_to_hsv(*c)
            o.append(f'({q[0]:.0f},{q[1]:.0f}) L{c@[.2126,.7152,.0722]:.3f} h{h*360:3.0f} S{s:.2f}')
        print(f'{k[:5]:5} {n:22}',' | '.join(o))
if __name__=='__main__': main()

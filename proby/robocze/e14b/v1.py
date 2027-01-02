import sys;sys.path.insert(0,sys.path[0] if 0 else "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e14b")
from lib import *
f,F,b=stan();T=f.part('Tops');k=pieces(T);A1=f.part('Accessory_01');A2=f.part('Accessory_02');B=f.part('Bottoms');S=f.part('Shoes')
body=skin(b)
rows=[body+[sub(T,[0,1,2,4,5,6,7]),sub(A1,[3,4])],body+[B,A2],body+[S]]
g=[np.hstack([view(f,r,x,size=(400,760)) for x in(0,90,180,45)]) for r in rows]
Image.fromarray(np.vstack(g)).save('/root/wzor-seki/e14b/tmp.png')
pal=[(220,60,60),(60,220,60),(60,60,220),(160,160,160),(220,200,40),(220,40,220),(40,220,220),(240,140,40)]
def tint(p,base=0):
    o=[];q=pieces(p)
    for i in np.unique(q): s=sub(p,[i],q);s.image=None;s.col=pal[(i+base)%8];o.append(s)
    return o
Image.fromarray(np.hstack([view(f,tint(T)+tint(A1,3)+tint(B)+tint(A2,2),x,size=(400,760)) for x in(0,90,180,270)])).save('/root/wzor-seki/e14b/tmp2.png')

import os,sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
def path(w,s,k):
    for d in (f'kl3-{w}',f'kl-{w}'):
        p=f'{P}/{d}/{s}-bok-{k:04d}.png'
        if os.path.exists(p): return p
def go(out,w,s,fr,c,n,cw):
    L=[]
    for k in fr:
        p=path(w,s,k)
        if not p: continue
        im=Image.open(p).convert('RGB'); W,H=im.size
        im=im.crop((int(c[0]*W),int(c[1]*H),int(c[2]*W),int(c[3]*H))); im=im.resize((cw,im.height*cw//im.width),Image.LANCZOS)
        ImageDraw.Draw(im).text((4,2),f'{w} {k} {"r3" if "kl3" in p else "r2"}',fill='yellow'); L.append(im)
    h=L[0].height; A=Image.new('RGB',(cw*n,h*((len(L)+n-1)//n)))
    for i,im in enumerate(L): A.paste(im,(i%n*cw,i//n*h))
    A.save(out); print(out,A.size)
go('stop.png','po','stop',range(80,104),(0,0,1,1),8,250)
go('stopb.png','po','stop',range(82,102),(0,.5,1,.95),5,400)
go('cios.png','po','palka-seki',range(74,92),(0,.12,.62,.93),6,340)
go('smierc.png','po','palka-seki',list(range(85,100))+list(range(100,126,2)),(.4,.1,1,.95),7,280)
go('bieg.png','po','palka-bieg',range(107,127),(0,.1,1,.95),5,400)
go('os3.png','po','oslona-cios3',range(140,152),(.6,.2,1,.75),6,330)
go('os2.png','po','oslona-cios2',range(150,156),(.6,.2,1,.75),6,330)
go('os1.png','po','oslona',range(90,170),(.6,.2,1,.75),8,250)
go('osr.png','po','oslona-ranny',range(0,400),(.4,.2,1,.95),8,250)

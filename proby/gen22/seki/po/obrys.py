import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import numpy as np,kob
from PIL import Image,ImageDraw
im=Image.new('RGB',(1500,900),(255,255,255));d=ImageDraw.Draw(im);S=38
for j,p in enumerate((kob.MID,kob.FULL)):
    K=kob.Sculpt(p,360,450);X=K.X
    for i,th in enumerate((0,35,60)):
        t=np.radians(th);h=X[...,0]*np.cos(t)+X[...,2]*np.sin(t);y=X[...,1];o=[]
        for yy in np.arange(-3,13,.15):
            k=(np.abs(y-yy)<.08)&(X[...,2]>0)
            if k.any(): o.append((h[k].max(),yy))
        c=[(60+i*200+j*750+a*S*.9-(90 if i==2 else 40 if i==1 else 0),620-b*S) for a,b in o];d.line(c,fill=(0,0,0),width=2)
        for g in range(0,13): d.text((60+i*200+j*750,620-g*S),str(g),fill=(200,0,0))
        if i==1: print(p['name'],[(round(a,2),round(b,1)) for a,b in o[::5]])
im.save('po/_obrys.png')

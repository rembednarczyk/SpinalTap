import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from vrmio import *
v=V('../po/v1.vrm')
S=Image.new('RGB',(2048,1536),(90,140,90))
for i,(k,x,y,w,h) in {11:('twarz',0,0,1024,1024),15:('cialo',1024,0,1024,1024),5:('eyeline',0,1024,512,128),7:('lash',0,1160,512,128),8:('brow',0,1300,512,128),9:('iris',512,1024,512,256),4:('white',512,1280,512,256),10:('hl',1024,1024,512,256),14:('extra',1024,1280,512,256),21:('hback',1536,1024,256,256),24:('h1',1792,1024,256,512),27:('h2',1536,1280,256,256)}.items():
    m=v.img(i).resize((w,h));S.paste(m,(x,y),m)
S.save('_t/tex.png')

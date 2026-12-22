"""python3 -I sklej.py <wyjscie> <szerokosc|0> kafel kafel / kafel ... (kafle z tmp/kafle bez .png)"""
import sys; from PIL import Image
D=__file__.rsplit('/',1)[0]+'/'; o,w=sys.argv[1],int(sys.argv[2]); R=[[]]
for a in sys.argv[3:]:
    if a=='/': R.append([])
    else: R[-1].append(Image.open(D+'tmp/kafle/'+a+'.png'))
W=max(sum(i.width+4 for i in r) for r in R); H=sum(max(i.height for i in r)+4 for r in R); im=Image.new('RGB',(W,H),(8,9,14)); y=0
for r in R:
    x=0
    for i in r: im.paste(i,(x,y)); x+=i.width+4
    y+=max(i.height for i in r)+4
if w and im.width>w: im=im.resize((w,im.height*w//im.width),Image.LANCZOS)
im.save(o); print(o,im.size)

import sys
from PIL import Image,ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
I=[]
for x in f:
    p,*b=x.split('@');i=Image.open(p).convert('RGB')
    if b: i=i.crop(tuple(map(int,b[0].split(','))))
    i=i.resize((w,i.height*w//i.width),3);ImageDraw.Draw(i).text((4,4),x[-60:],fill='white');I.append(i)
h=max(i.height for i in I);r=-(-len(I)//c);S=Image.new('RGB',(c*w,r*h))
for k,i in enumerate(I):S.paste(i,(k%c*w,k//c*h))
S.save(o)

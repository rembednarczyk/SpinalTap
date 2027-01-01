# ark_g.py <out> <w kol> <plik[:x0,y0,x1,y1]>...  kafle w siatce
import sys
from PIL import Image,ImageDraw
out,n=sys.argv[1],int(sys.argv[2]); ims=[]
W=1600//n
for a in sys.argv[3:]:
    p,_,c=a.partition(':'); m=Image.open(p).convert('RGB')
    if c: m=m.crop(tuple(map(int,c.split(','))))
    m=m.resize((W,round(m.height*W/m.width)),Image.NEAREST if m.width<W else Image.LANCZOS); ImageDraw.Draw(m).text((4,4),p.split('/')[-2]+'/'+p.split('/')[-1],fill='red'); ims.append(m)
h=max(m.height for m in ims); A=Image.new('RGB',(1600,h*((len(ims)+n-1)//n)))
for i,m in enumerate(ims): A.paste(m,(i%n*W,i//n*h))
A.save(out)

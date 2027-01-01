# m3.py <wyjscie> <szer komorki> <kol> plik[:x0,y0,x1,y1] ...
import sys
from PIL import Image
o,w,k=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); C=[]
for a in sys.argv[4:]:
    p,_,c=a.partition(':'); m=Image.open(p).convert('RGB')
    if c: m=m.crop(tuple(map(int,c.split(','))))
    C.append(m.resize((w,round(m.height*w/m.width)),Image.LANCZOS if m.width>w else Image.NEAREST))
h=max(m.height for m in C); A=Image.new('RGB',(w*k,h*-(-len(C)//k)))
for i,m in enumerate(C): A.paste(m,(i%k*w,i//k*h))
A.save(o,quality=88); print(A.size)

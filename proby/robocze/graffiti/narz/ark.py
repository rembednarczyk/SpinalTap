"""ark.py wynik.jpg szer kolumny plik[:podpis] ..."""
import sys
from PIL import Image,ImageDraw,ImageFont
o,s,k=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);p=sys.argv[4:]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
w=s//k;I=[]
for q in p:
  a,_,t=q.partition(':');im=Image.open(a).convert('RGB');im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
  c=Image.new('RGB',(w,im.height+24),'#111');c.paste(im,(0,24));ImageDraw.Draw(c).text((6,2),t or a.split('/')[-1],font=f,fill='white');I.append(c)
R=[I[i:i+k] for i in range(0,len(I),k)];H=[max(c.height for c in r) for r in R]
A=Image.new('RGB',(s,sum(H)));y=0
for r,h in zip(R,H):
  for i,c in enumerate(r): A.paste(c,(i*w,y))
  y+=h
A.save(o,quality=90)

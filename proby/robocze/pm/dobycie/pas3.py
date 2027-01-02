import sys,json
from PIL import Image,ImageDraw
# pas3.py <kat> <json> <wyj> <nazwy...>
kat,js,out=sys.argv[1:4]; Q=json.load(open(js)); rows=[]
for n in sys.argv[4:]:
    k=Q[n]['keep']; rows+= [(n,k[i:i+6]) for i in range(0,len(k),6)]
w,h=266,300; A=Image.new('RGB',(w*6,h*len(rows))); d=ImageDraw.Draw(A)
for r,(n,k) in enumerate(rows):
    for c,i in enumerate(k):
        A.paste(Image.open(f'{kat}/{n}/{i:04d}.jpg').resize((w,h)),(c*w,r*h)); d.text((c*w+4,r*h+4),f'{n} {i}',fill=(255,240,90))
A.save(out)

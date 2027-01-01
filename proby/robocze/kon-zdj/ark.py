import sys
from PIL import Image, ImageDraw
# ark.py <wyj> <wysokość wiersza> <wiersz: plik,plik,...> ...
h=int(sys.argv[2]); rows=[]
for w in sys.argv[3:]:
    r=[]
    for f in w.split(','):
        box=None
        if '@' in f: f,b=f.split('@'); box=[float(v) for v in b.split(':')]
        try: i=Image.open(f).convert('RGB')
        except Exception: i=Image.new('RGB',(h,h),'#400')
        if box: i=i.crop((int(box[0]*i.width),int(box[1]*i.height),int(box[2]*i.width),int(box[3]*i.height)))
        r.append(i.resize((round(i.width*h/i.height),h),Image.LANCZOS))
    rows.append(r)
W=max(sum(i.width+4 for i in r) for r in rows); o=Image.new('RGB',(W,(h+4)*len(rows)),'#222')
for y,r in enumerate(rows):
    x=0
    for i in r: o.paste(i,(x,y*(h+4))); x+=i.width+4
if o.width>1600: o=o.resize((1600,round(o.height*1600/o.width)),Image.LANCZOS)
o.save(sys.argv[1],quality=90); print(o.size)

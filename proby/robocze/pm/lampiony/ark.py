# ark.py out cols szer plik:podpis ...
import sys
from PIL import Image,ImageDraw,ImageFont
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); it=[a.rsplit('::',1) for a in sys.argv[4:]]
F=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",15)
ims=[]
for p,t in it:
    i=Image.open(p).convert("RGB") if p!="-" else Image.new("RGB",(1280,720),(20,20,20)); h=round(i.height*w/i.width); ims.append((i.resize((w,h),Image.LANCZOS),t))
h=max(i.height for i,_ in ims)+20; r=-(-len(ims)//cols); s=Image.new("RGB",(cols*w,r*h),(0,0,0)); d=ImageDraw.Draw(s)
for n,(i,t) in enumerate(ims): x,y=n%cols*w,n//cols*h; s.paste(i,(x,y+20)); d.text((x+4,y+1),t,fill=(255,255,255),font=F)
s.save(out)

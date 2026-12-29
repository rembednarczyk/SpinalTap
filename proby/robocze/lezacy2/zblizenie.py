import sys
from PIL import Image
# para przed/po: kolumny 3..10, Hebi, oba widoki
a,b,out=sys.argv[1:4]; cols=[int(c) for c in sys.argv[4].split(',')]
ims=[Image.open(f).convert('RGB') for f in (a,b)]
n=int(sys.argv[5]) if len(sys.argv)>5 else 13
W=ims[0].width/n; H=ims[0].height
print(ims[0].size, ims[1].size)
T=36; h=(H-T)//2 if False else None
rows=[(60,540),(560,1020)]
cw,ch=310,270
sheet=Image.new('RGB',(cw*len(cols),ch*4))
for r,(y0,y1) in enumerate(rows):
    for k,im in enumerate(ims):
        for i,c in enumerate(cols):
            x=int(c*W+W*.42); 
            crop=im.crop((x,y0+130,x+int(W*.56),y1-10)).resize((cw,ch),Image.LANCZOS)
            sheet.paste(crop,(i*cw,(r*2+k)*ch))
sheet.save(out)

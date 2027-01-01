import sys
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert("RGBA"); b=Image.open(sys.argv[2]).convert("RGBA")
print(a.size,b.size)
d=ImageChops.difference(a.convert("RGB"),b.convert("RGB")).convert("L").point(lambda v:255 if v>40 else 0)
x0,y0,x1,y1=d.getbbox(); print((x0,y0,x1,y1))
p=(max(0,x0-60),max(0,y0-60),x1+60,y1+60)
def t(i):
    c=Image.new("RGBA",i.size,(150,140,130,255)); c.alpha_composite(i); return c.crop(p).convert("RGB")
A,B=t(a),t(b); k=max(1,min(4,700//A.width)); o=Image.new("RGB",(A.width*2*k+10,A.height*k))
o.paste(A.resize((A.width*k,A.height*k)),(0,0)); o.paste(B.resize((B.width*k,B.height*k)),(A.width*k+10,0)); o.save(sys.argv[3]); print(o.size)

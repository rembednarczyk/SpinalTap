# python3 ark.py out.png kolumny bok_px m_w_kadrze plik... : środek kadru powiększony bez wygładzania
import sys, re
from PIL import Image, ImageDraw
out, cols, side, metry = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])
import math
T=[]
for a in sys.argv[5:]:
    f,_,at = a.partition("@")
    im=Image.open(f).convert("RGB"); n=f.split("/")[-2]+"/"+f.split("/")[-1][:-4]
    m=re.search(r"-(\w+)-(\w+)-(\d+)(?:-(\d+))?\.png$",f)
    if "rzad-" in f.split("/")[-1]: im=im.resize((side,side),Image.LANCZOS)
    else:
        d=int(m[3])/10; fov=int(m[4] or 48); px=720/(2*math.tan(math.radians(fov/2))*d)*metry
        cx,cy=360,360
        if at:
            dx,dy=map(float,at.split(",")); ppm=px/metry; cx+=dx*ppm; cy-=dy*ppm
        im=im.crop((round(cx-px/2),round(cy-px/2),round(cx+px/2),round(cy+px/2))).resize((side,side),Image.NEAREST)
    ImageDraw.Draw(im).text((4,3),n,fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0)); T.append(im)
rows=-(-len(T)//cols); A=Image.new("RGB",(cols*(side+4),rows*(side+4)),"white")
for i,t in enumerate(T): A.paste(t,((i%cols)*(side+4),(i//cols)*(side+4)))
A.save(out)

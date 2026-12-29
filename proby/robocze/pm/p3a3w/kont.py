
import sys
from PIL import Image, ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[]
for f in fs:
    i=Image.open(f).convert('RGB'); i=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS); ImageDraw.Draw(i).text((4,4),f.split('/')[-1][:-4],fill='white',stroke_width=2,stroke_fill='black'); ims.append(i)
h=max(i.height for i in ims); r=(len(ims)+cols-1)//cols
a=Image.new('RGB',(w*cols,h*r))
for k,i in enumerate(ims): a.paste(i,(w*(k%cols),h*(k//cols)))
a.save(out)

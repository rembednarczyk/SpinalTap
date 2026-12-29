import sys
from PIL import Image,ImageDraw
K,i,c,a,b,st,cols,w,box,out=sys.argv[1:11]; a,b,st,cols,w=map(int,(a,b,st,cols,w))
bx=tuple(map(int,box.split(',')))
ids=list(range(a,b+1,st)); ims=[]
for x in ids:
    for cc in c.split(','):
        im=Image.open(f'{K}/{i}-{cc}/{x:04d}.jpg').crop(bx); h=round(w*im.size[1]/im.size[0]); im=im.resize((w,h),Image.LANCZOS)
        ImageDraw.Draw(im).text((4,4),f'{x} {cc}',fill=(255,255,0)); ims.append(im)
r=-(-len(ims)//cols); o=Image.new('RGB',(w*cols,h*r))
for k,im in enumerate(ims): o.paste(im,((k%cols)*w,(k//cols)*h))
o.save(out,quality=90); print(o.size)

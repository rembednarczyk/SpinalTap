import sys
from PIL import Image,ImageDraw
# out cols crop(x0,y0,x1,y1) w  then name:f0-f1-step...
out,cols,crop,w=sys.argv[1],int(sys.argv[2]),tuple(map(int,sys.argv[3].split(','))),int(sys.argv[4])
T=[]
for a in sys.argv[5:]:
    d,n,r=a.split(':'); p=list(map(int,r.split('-'))); 
    for f in range(p[0],p[1]+1,p[2] if len(p)>2 else 1):
        im=Image.open(f'kl-{d}/{n}/{f:04d}.jpg').convert('RGB').crop(crop); h=int(w*im.height/im.width); im=im.resize((w,h),3)
        ImageDraw.Draw(im).text((3,3),f'{d} {n} {f}',fill=(255,255,0)); T.append(im)
R=(len(T)+cols-1)//cols; S=Image.new('RGB',(cols*w,R*h))
for i,im in enumerate(T): S.paste(im,(i%cols*w,i//cols*h))
S.save(out); print(S.size)

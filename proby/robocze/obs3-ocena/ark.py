import sys
from PIL import Image,ImageDraw
# out start step n cols x0 y0 x1 y1(crop within half) w mode
out,s,st,n,cols,x0,y0,x1,y1,w=sys.argv[1],*map(int,sys.argv[2:11])
h=round(w*(y1-y0)/(x1-x0)); rows=(n+cols-1)//cols
im=Image.new('RGB',(cols*w,rows*2*(h+2)))
d=ImageDraw.Draw(im)
for i in range(n):
    f=s+i*st; a=Image.open(f'f/{f:04d}.png')
    for k in (0,1):
        p=a.crop((x0+640*k,y0,x1+640*k,y1)).resize((w,h),Image.LANCZOS)
        X=(i%cols)*w;Y=(i//cols*2+k)*(h+2); im.paste(p,(X,Y)); d.text((X+3,Y+3),f'{f} '+('dzis','nowe')[k],fill='yellow')
im.save(out,quality=90)

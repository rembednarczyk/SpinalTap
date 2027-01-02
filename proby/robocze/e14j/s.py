import sys
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
# out name frames(list) cols crop(x0,y0,x1,y1) w [v]
out,n,fr,cols,crop,w=sys.argv[1:7]; v=(sys.argv[7] if len(sys.argv)>7 else 'po').split(',')
fr=[int(x) for x in (fr.split(',') if ',' in fr else range(*map(int,fr.split(':'))))]; cols=int(cols); c=tuple(map(int,crop.split(','))); w=int(w); h=w*(c[3]-c[1])//(c[2]-c[0])
L=[(x,i) for x in v for i in fr]; rows=-(-len(L)//cols)
A=Image.new('RGB',(cols*w,rows*h)); d=ImageDraw.Draw(A)
for k,(x,i) in enumerate(L):
    A.paste(Image.open(f'{D}kl-{x}/{n}/{i:04d}.jpg').crop(c).resize((w,h),3),(k%cols*w,k//cols*h)); d.text((k%cols*w+4,k//cols*h+3),f'{x} {i}',fill=(255,255,0))
A.save(f'{O if 0 else ""}{out}',quality=90); print(A.size)

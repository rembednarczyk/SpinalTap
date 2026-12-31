import sys
from PIL import Image, ImageDraw
# ark.py <out> <szer> <crop x0,y0,x1,y1> <od,do,krok> <katalogi...>
out,W,crop,rng,*dirs=sys.argv[1:]
c=tuple(map(int,crop.split(','))); a,b,s=map(int,rng.split(','))
import os
K='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/klatki4/'
fr=range(a,b,s); w=int(W)//len(fr); h=int(w*(c[3]-c[1])/(c[2]-c[0]))
im=Image.new('RGB',(w*len(fr),(h+2)*len(dirs)))
d=ImageDraw.Draw(im)
for r,k in enumerate(dirs):
    fs=sorted(f for f in os.listdir(K+k) if f.endswith(('.png','.jpg')))
    for i,f in enumerate(fr):
        if f>=len(fs): continue
        im.paste(Image.open(K+k+'/'+fs[f]).convert('RGB').crop(c).resize((w,h),Image.LANCZOS),(i*w,r*(h+2)))
        d.text((i*w+2,r*(h+2)+2),f'{k} {f}',fill=(255,60,60))
im.save(out,quality=88); print(im.size)

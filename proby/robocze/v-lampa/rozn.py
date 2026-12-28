import sys
from PIL import Image, ImageChops, ImageFilter
k=sys.argv[1]; o=lambda n: Image.open(f'{k}/{n}.png').convert('RGB')
def d(a,b): return ImageChops.difference(o(a),o(b)).convert('L').point(lambda v:255 if v>8 else 0)
c=d('a0','a1'); mask=c.filter(ImageFilter.MaxFilter(9))
print(k,'kontrola',c.histogram()[255])
for n in ('b1','b2'):
    x=d('a1',n); y=ImageChops.subtract(x,mask); print('  ',n,'inne',x.histogram()[255],'poza migotaniem',y.histogram()[255],y.getbbox()); y.save(f'{k}/{n}-m.png')
w=Image.new('RGB',(1920,1080)); w.paste(o('a0'),(0,0)); w.paste(o('a1'),(960,0)); w.paste(o('b1'),(0,540)); w.paste(o('b2'),(960,540)); w.save(f'{k}/ark.png')

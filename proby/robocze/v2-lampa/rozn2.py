import sys,os
from PIL import Image, ImageChops, ImageFilter
k=sys.argv[1]
for w in 'AB':
    o=lambda n: Image.open(f'{k}/{w}-{n}.png').convert('RGB')
    d=lambda a,b: ImageChops.difference(o(a),o(b)).convert('L').point(lambda v:255 if v>8 else 0)
    mask=d('a0','a1').filter(ImageFilter.MaxFilter(9)); print(w,'kontrola',d('a0','a1').histogram()[255])
    N=[n for n in ('b1','c0','c1','c2') if os.path.exists(f'{k}/{w}-{n}.png')]
    for n in N: y=ImageChops.subtract(d('a1',n),mask); print('  ',n,d('a1',n).histogram()[255],y.histogram()[255],y.getbbox())
    s=Image.new('RGB',(1920,1080))
    for i,n in enumerate(['a1','b1']+N[1:3]): s.paste(o(n),(960*(i%2),540*(i//2)))
    s.save(f'{k}/ark-{w}.png')

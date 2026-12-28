import sys
from PIL import Image, ImageChops
for k in sys.argv[1:]:
    a,b=[Image.open(f'{k}/{n}.png').convert('RGB') for n in ('przed','po')]
    d=ImageChops.difference(a,b).convert('L'); m=d.point(lambda v:255 if v>8 else 0)
    print(k, 'inne px', sum(m.histogram()[255:]), 'z', a.size[0]*a.size[1], 'max', d.getextrema()[1], 'ramka', m.getbbox())
    w=Image.new('RGB',(a.size[0]*2,a.size[1])); w.paste(a,(0,0)); w.paste(b,(a.size[0],0)); w.save(f'{k}/para.png')

import sys
from PIL import Image, ImageDraw
n=sys.argv[1]; W,H=533,333
im=Image.new('RGB',(W*3,H*4))
for r,(k,v) in enumerate([('gora','przed'),('gora','po'),('ulica','przed'),('ulica','po')]):
  for c in range(3):
    p=Image.open(f'dostawcze-zdj2/{n}-{v}-{k}-{c+1}.png').convert('RGB').resize((W,H)); ImageDraw.Draw(p).text((8,8),f'{v} {k} {c+1}s',fill=(255,255,0)); im.paste(p,(c*W,r*H))
im.save(f'dostawcze-arkusz-{n}.png')

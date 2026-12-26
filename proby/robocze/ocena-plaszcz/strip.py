import sys
from PIL import Image
o=sys.argv[1];K='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
t=sys.argv[2:]
im=Image.new('RGB',(424*len(t),1280))
for i,x in enumerate(t):
  n,w,f=x.split(':')
  for r,b in enumerate(('klatki-w','klatki')):
    im.paste(Image.open(f'{K}{b}/{int(n):02d}-{w}/{int(f):04d}.jpg'),(i*424,r*640))
im.save(o)

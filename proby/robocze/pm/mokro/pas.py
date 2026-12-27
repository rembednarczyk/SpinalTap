import sys
from PIL import Image
# pas.py <katalog> : pasy bruku 1:1 z trzech kadrow
d=sys.argv[1]; suf=sys.argv[2] if len(sys.argv)>2 else ''
o=Image.new('RGB',(1280,560)); y=0
for f,b in (('prog',540),('zdobienia',540),('mega',520)):
    c=Image.open(f'{d}/{f}{suf}.png').convert('RGB'); c=c.crop((0,b,1280,720)); o.paste(c,(0,y)); y+=c.height
o.save('/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/v2.png')

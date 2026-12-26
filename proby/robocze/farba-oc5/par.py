import sys
from PIL import Image
R='/tmp/claude-0/s/999399459739/scratchpad/farba-r4/zdj/'
for k in sys.argv[1:]:
    a=Image.open(R+'przed/'+k+'.png').convert('RGB');b=Image.open(R+'po/'+k+'.png').convert('RGB')
    im=Image.new('RGB',(a.width,a.height*2+8));im.paste(a,(0,0));im.paste(b,(0,a.height+8));im.save(f'/tmp/claude-0/s/999399459739/scratchpad/farba-oc5/{k}.png')

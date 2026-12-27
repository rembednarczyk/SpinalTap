import sys,os
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2b/ruch3/';n=sys.argv[1];f=sorted(x for x in os.listdir(P+n) if x.endswith('.png'))
c=4;im=Image.new('RGB',(c*480,((len(f)+c-1)//c)*270));d=ImageDraw.Draw(im)
for i,x in enumerate(f): im.paste(Image.open(P+n+'/'+x).convert('RGB').resize((480,270),1),(i%c*480,i//c*270));d.text((i%c*480+6,i//c*270+4),x[:3],fill=(255,255,255))
im.save(P+n+'.png');im.save(P+n+'.jpg',quality=87)

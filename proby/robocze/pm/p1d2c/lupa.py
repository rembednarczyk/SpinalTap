# lupa.py <wyjście> <katalog> <kadr[@x0,y0,x1,y1]>...  : góra kadr postaci, dół zbliżenie
import sys
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'
out,kat=sys.argv[1:3]; ks=sys.argv[3:]
im=Image.new('RGB',(400*len(ks),1450))
for i,k in enumerate(ks):
    k,_,b=k.partition('@'); m=Image.open(D+kat+'/'+k+'.png').convert('RGB')
    im.paste(m.crop((540,40,740,390)).resize((400,700)),(i*400,0))
    b=tuple(map(int,b.split(','))) if b else ((590,200,690,387) if '5m' in k or 'gra' in k else (580,40,700,265))
    im.paste(m.crop(b).resize((400,750),Image.NEAREST),(i*400,700))
im.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'+out)

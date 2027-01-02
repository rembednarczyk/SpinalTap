import sys
from PIL import Image
B='/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/'
o=Image.new('RGB',(1600,900))
for i,(a,b) in enumerate((('r2-pochyl','t22'),('r2-noc','tppW14'))):
    o.paste(Image.open(B+f'{a}/po/{b}.png').convert('RGB').resize((800,450)),(0,450*i)); o.paste(Image.open(sys.argv[1]+f'/po/{b}.png').convert('RGB').resize((800,450)),(800,450*i))
o.save(B+'dom/c.png')

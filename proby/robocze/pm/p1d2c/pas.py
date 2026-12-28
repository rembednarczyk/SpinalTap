import sys
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'; out=sys.argv[1]; names=sys.argv[2].split(','); rows=sys.argv[3:]
im=Image.new('RGB',(len(names)*400,len(rows)*700))
for j,r in enumerate(rows):
    for i,k in enumerate(names): im.paste(Image.open(D+r+'/'+k+'.png').convert('RGB').crop((440,10,840,710)),(i*400,j*700))
im.save(D+out,quality=90)

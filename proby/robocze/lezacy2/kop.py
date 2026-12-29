import sys
from PIL import Image
im=Image.open(sys.argv[1]); n=8; W=im.width//n; h=im.height//2
o=Image.new('RGB',(4*400,4*400))
for i in range(n):
    for r in range(2):
        c=im.crop((i*W,30+r*510,(i+1)*W,30+r*510+480)).resize((400,400)); o.paste(c,((i%4)*400,(i//4*2+r)*400))
o.save(sys.argv[2]); print(im.size)

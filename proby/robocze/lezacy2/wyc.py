import sys
from PIL import Image
f,out=sys.argv[1:3]; im=Image.open(f).convert('RGB'); W=im.width/13
pts=eval(sys.argv[3]); sh=Image.new('RGB',(300*len(pts),300))
for i,(c,x,y) in enumerate(pts):
    X=int(c*W+x); sh.paste(im.crop((X-45,y-45,X+55,y+55)).resize((298,298),Image.NEAREST),(i*300,0))
sh.save(out)

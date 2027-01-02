import sys
from PIL import Image, ImageChops
d=sys.argv[1]; names=sys.argv[3:]; W=400
S=Image.new("RGB",(W*3,W*len(names)))
for i,n in enumerate(names):
    a,b=[Image.open(f"{d}/{n}-{x}.png").convert("RGB").resize((W,W)) for x in("przed","po")]
    x=ImageChops.difference(a,b).point(lambda v:min(255,v*4))
    for k,im in enumerate((a,b,x)): S.paste(im,(k*W,i*W))
S.save(sys.argv[2])

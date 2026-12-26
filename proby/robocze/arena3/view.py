from PIL import Image
import sys
d=sys.argv[1]
for a in sys.argv[2:]:
    f,n=a.split(":"); n=int(n)
    im=Image.open(f"{d}/{f}.png"); w,h=im.size
    out=Image.new("RGB",(w//n+1,h*n))
    for i in range(n): out.paste(im.crop((w*i//n,0,w*(i+1)//n,h)),(0,h*i))
    out.thumbnail((2300,2300)); out.save(f"{d}/v-{f}.png")

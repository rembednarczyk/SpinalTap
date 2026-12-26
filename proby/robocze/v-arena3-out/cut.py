from PIL import Image
import sys
src,out,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
n=int(sys.argv[5])
im=Image.open(src); w,h=im.size; f=(w+4)/n
im=im.crop((int(a*f),30,int(min(w,b*f)),h))
im.thumbnail((2000,2000)); im.save(out)

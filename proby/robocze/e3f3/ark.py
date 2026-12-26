import glob,sys
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/e3f3'
f=sorted(glob.glob(D+'/klatki/*.png')); a,b,k,c=map(int,sys.argv[2:6]); im=[Image.open(x) for x in f[a:b:k]]; w,h=im[0].size
o=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
for i,x in enumerate(im): o.paste(x,((i%c)*w,(i//c)*h))
o.save(sys.argv[1]); print(o.size,len(im))

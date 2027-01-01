import sys,glob
from PIL import Image,ImageDraw
# arkusz.py <out.jpg> <kolumny> <katalog>...
out,cols=sys.argv[1],int(sys.argv[2]); fs=[f for d in sys.argv[3:] for f in sorted(glob.glob(d+'/*.jpg'))]
W=1600//cols; ims=[Image.open(f) for f in fs]; h=int(ims[0].height*W/ims[0].width)
A=Image.new('RGB',(W*cols,h*-(-len(fs)//cols)))
for i,(f,im) in enumerate(zip(fs,ims)):
    im=im.resize((W,h)); ImageDraw.Draw(im).text((4,4),f.split('/')[-2]+' '+f.split('/')[-1][:4],fill=(255,255,0)); A.paste(im,(i%cols*W,i//cols*h))
A.save(out,quality=85); print(A.size)

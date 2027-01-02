import sys,glob
from PIL import Image,ImageDraw
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/klatki/'
out,d,a,b,step,cols,w=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:8])
crop=list(map(float,sys.argv[8].split(','))) if len(sys.argv)>8 else None
im=[]
for i in range(a,b+1,step):
    try:x=Image.open(f'{K}{d}/{i:04d}.jpg').convert('RGB')
    except Exception as e:break
    if crop: x=x.crop((int(crop[0]*x.width),int(crop[1]*x.height),int(crop[2]*x.width),int(crop[3]*x.height)))
    x=x.resize((w,int(x.height*w/x.width)));ImageDraw.Draw(x).text((4,4),str(i),fill=(255,255,0));im.append(x)
h=im[0].height;r=-(-len(im)//cols);o=Image.new('RGB',(w*cols,h*r))
for n,x in enumerate(im):o.paste(x,(n%cols*w,n//cols*h))
o.save(out)

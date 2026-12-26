import sys
from PIL import Image,ImageDraw
out,w,*fs=sys.argv[1:];w=int(w)
ims=[]
for f in fs:
    lab,p=f.split('=',1);i=Image.open(p).convert('RGB');i=i.resize((w,i.height*w//i.width),1);ImageDraw.Draw(i).text((5,5),lab,fill=(255,255,0),font_size=20);ims.append(i)
s=Image.new('RGB',(w,sum(i.height for i in ims)));y=0
for i in ims:s.paste(i,(0,y));y+=i.height
s.save(out,quality=92)

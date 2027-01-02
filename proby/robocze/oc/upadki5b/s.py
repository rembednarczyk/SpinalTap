import sys
from PIL import Image
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/klatki/'
# s.py out cols w dir:start:end:step ...
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[]
from PIL import ImageDraw
for a in sys.argv[4:]:
    p=a.split(':'); d=p[0]; r=range(int(p[1]),int(p[2]),int(p[3])); box=[float(x) for x in p[4].split(',')] if len(p)>4 else [0,0,1,1]
    while len(ims)%cols: ims.append(None)
    for i in r:
        try: im=Image.open(f'{K}{d}/{i:04d}.jpg')
        except FileNotFoundError: continue
        W,H=im.size; im=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H))); im=im.resize((w,im.height*w//im.width)); ImageDraw.Draw(im).text((3,3),f'{d} {i}',fill='yellow'); ims.append(im)
h=max(i.height for i in ims if i); R=-(-len(ims)//cols); S=Image.new('RGB',(cols*w,R*h))
for k,i in enumerate(ims):
    if i: S.paste(i,(k%cols*w,k//cols*h))
S.save(out,quality=88); print(S.size)

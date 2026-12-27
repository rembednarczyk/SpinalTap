# r32m.py OUT scale crop(x0,y0,x1,y1) dir seg:frame ...
import sys; from PIL import Image,ImageDraw
out,sc,crop,d=sys.argv[1:5]; c=tuple(map(int,crop.split(','))); sc=float(sc); L=[]
for a in sys.argv[5:]:
    s,k=a.split(':'); im=Image.open(f'{d}/{s}/{int(k):04d}.jpg').crop(c); im=im.resize((int(im.width*sc),int(im.height*sc)),3); ImageDraw.Draw(im).text((4,4),a,fill=(255,0,0),font_size=20); L.append(im)
n=int(__import__('os').environ.get('N','4')); W,H=L[0].size; o=Image.new('RGB',(W*min(n,len(L)),H*((len(L)+n-1)//n)))
for i,x in enumerate(L): o.paste(x,(W*(i%n),H*(i//n)))
o.save(out); print(o.size)

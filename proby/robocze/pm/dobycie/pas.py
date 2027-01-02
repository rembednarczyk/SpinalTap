# pas.py <wyjscie> <katalog> <nazwa> <klatki,> [kolumny]: pasek klatek jednego ujęcia
import sys
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
o,k,n,K=sys.argv[1:5];K=[int(x) for x in K.split(',')];c=int(sys.argv[5]) if len(sys.argv)>5 else 2
w=1600//c;A=None
for j,i in enumerate(K):
    m=Image.open(f'{D}{k}/{n}/{i:04d}.jpg');h=w*m.height//m.width;m=m.resize((w,h));A=A or Image.new('RGB',(1600,h*((len(K)+c-1)//c)));A.paste(m,((j%c)*w,(j//c)*h));ImageDraw.Draw(A).text(((j%c)*w+6,(j//c)*h+4),f'{n} {i}',fill=(255,235,120))
A.save(D+o,quality=88);print(A.size)

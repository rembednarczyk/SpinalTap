# pas.py <wynik.jpg> <n klatek w wierszu> <katalog...> : pasek klatek, po jednym wierszu na ujecie
import sys,glob
from PIL import Image
out,n=sys.argv[1],int(sys.argv[2]); W=1600//n
rows=[]
for d in sys.argv[3:]:
    d,*r=d.split(':'); f=sorted(glob.glob(d+'/*.jpg')); a,b=(map(float,r[0].split('-')) if r else (0,1))
    rows.append([Image.open(f[round((a+(b-a)*(i+.5)/n)*(len(f)-1))]) for i in range(n)])
w,h=rows[0][0].size; H=W*h//w
o=Image.new('RGB',(W*n,H*len(rows)))
for y,r in enumerate(rows):
    for x,i in enumerate(r): o.paste(i.resize((W,H)),(x*W,y*H))
o.save(out,quality=88)

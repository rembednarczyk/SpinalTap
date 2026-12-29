import sys
from PIL import Image
K,i,a,b,n,w,out=sys.argv[1:8]; a,b,n,w=map(int,(a,b,n,w))
idx=[round(a+(b-a)*k/(n-1)) for k in range(n)]
rows=[]
for c in ('oryginal','dzis','nowe'):
    rows.append([Image.open(f'{K}/{i}-{c}/{x:04d}.jpg') for x in idx])
W,H=rows[0][0].size; h=round(w*H/W)
o=Image.new('RGB',(w*n,h*3))
for r,row in enumerate(rows):
    for c,im in enumerate(row): o.paste(im.resize((w,h)),(c*w,r*h))
o.save(out,quality=90); print(idx,o.size)

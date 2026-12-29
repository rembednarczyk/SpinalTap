from PIL import Image
import numpy as np
S="/tmp/claude-0/s/999399459739/scratchpad/"
a={d:np.array(Image.open(S+f"stopy/{d}/powalony.png").convert("RGB")).astype(int) for d in ("film-przed","film-po","film-po2")}
n=13; w=9096/n
def orange(x):
    r,g,b=x[...,0],x[...,1],x[...,2]
    return (r>110)&(r-g>45)&(g-b>10)&(b<150)
for d,im in a.items():
    for (y0,y1,nm) in ((0,510,"bok"),(510,1020,"przod")):
        print(d,nm,[int(orange(im[y0:y1,int(i*w):int((i+1)*w)]).sum()) for i in range(n)])
# sheet: front row of przed and po2, frames 0..12 scaled
rows=[]
for d in ("film-przed","film-po2"):
    rows.append(Image.fromarray(a[d][510:1020].astype("uint8")))
o=Image.new("RGB",(9096//2+10,2*510+0))
for k,(lo) in enumerate((0,)):
    pass
idx=[1,2,3,4,8,9,10,11,12]
cw=int(w)
o=Image.new("RGB",(3*cw,0+6*510))
for j,i in enumerate(idx[:9]):
    for r,row in enumerate(rows):
        o.paste(row.crop((int(i*w),0,int(i*w)+cw,510)),((j%3)*cw,(j//3)*1020+r*510))
o.resize((1500,int(o.height*1500/o.width))).save(S+"v-stopy-w/front.png")

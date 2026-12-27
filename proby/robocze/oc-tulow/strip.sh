strip () 
{ 
    python3 - "$O" "$@" <<'E'
import sys
from PIL import Image,ImageDraw
o,name,shot,ks,vs,start,step,n,w,crop=sys.argv[1:]
start,step,n,w=map(int,(start,step,n,w)); cr=[float(x) for x in crop.split(',')]
rows=[]
for k in ks.split(','):
  for v in vs.split(','):
    r=[]
    for i in range(n):
      f=start+i*step
      try: im=Image.open(f"{v}/{k}/{shot}/{f:04d}.jpg")
      except Exception: break
      W,H=im.size; im=im.crop((int(cr[0]*W),int(cr[1]*H),int(cr[2]*W),int(cr[3]*H)))
      im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS); ImageDraw.Draw(im).text((3,3),f"{k} {v} {f}",fill="yellow"); r.append(im)
    rows.append(r)
h=rows[0][0].height; s=Image.new("RGB",(w*n,h*len(rows)))
for y,r in enumerate(rows):
  for x,im in enumerate(r): s.paste(im,(x*w,y*h))
s.save(f"{o}/{name}.png")
E

}

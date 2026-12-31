from PIL import Image
import numpy as np
S='/tmp/claude-0/s/999399459739/scratchpad/';z=S+'pm/fokna/zdj1/po/'
L=lambda p: Image.open(p).convert('RGB')
def pair(n,items):
  w=780;ims=[]
  for p,b in items:
    c=L(p).crop(b);ims.append(c.resize((w,int(w*c.height/c.width)),3))
  rows=[ims[i:i+2] for i in range(0,len(ims),2)]
  H=sum(max(i.height for i in r)+8 for r in rows);o=Image.new('RGB',(2*w+8,H));y=0
  for r in rows:
    for j,i in enumerate(r): o.paste(i,(j*(w+8),y))
    y+=max(i.height for i in r)+8
  o.save(n)
W=S+'wizja/shots/pelna-moc-'
pair('c1.png',[(W+'zdobienia.png',(560,280,1280,720)),(z+'zdobienia.png',(560,280,1280,720)),(W+'prog.png',(60,250,500,620)),(z+'prog.png',(60,230,500,600)),(z+'klinika.png',(0,0,1280,720)),(z+'portal.png',(0,0,1280,720)),(z+'full-zdobienia.png',(0,0,1280,720)),(z+'grodzka.png',(0,0,1280,720))])
pair('c2.png',[(z+'dzien-zdobienia.png',(400,0,1280,720)),(z+'../przed/dzien-zdobienia.png',(400,0,1280,720)),(z+'dzien-ulica.png',(0,0,1280,720)),(z+'tel-zdobienia.png',(400,0,1280,720)),(z+'tel-prog.png',(0,0,1280,720)),(z+'ulica-wsch.png',(0,0,1280,720))])
pair('c3.png',[(z+f'ruch-ulica-{i}.png',(0,100,500,600)) for i in (0,1,2)]+[(z+'../przed/ruch-ulica-0.png',(0,100,500,600))])
a=[np.asarray(L(f'{z}{d}ruch-ulica-{i}.png')).astype(float)@[.2126,.7152,.0722]/255 for d in ('','../przed/') for i in (0,1,2)]
for s in (0,3): print([ (np.abs(a[s+i]-a[s+i+1])[100:600,:400].mean(), (np.abs(2*a[s+1]-a[s]-a[s+2])[100:600,:400]>.15).mean()) for i in (0,1)])

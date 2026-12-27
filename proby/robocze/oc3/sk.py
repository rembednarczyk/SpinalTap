from PIL import Image,ImageDraw;import glob
import numpy as np
from scipy import ndimage as nd
S='/tmp/claude-0/s/999399459739/scratchpad/'
def meas(d,box,kind):
  out=[]
  for f in sorted(glob.glob(S+d+'/*.jpg')):
    a=np.asarray(Image.open(f).convert('RGB').crop(box)).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    m=((r>110)&(r-b>25)) if kind=='skin' else ((a.min(2)>95))
    l,n=nd.label(m,np.ones((3,3)));bc=np.bincount(l.ravel())[1:] if n else []
    # small isolated only, not touching box border
    s=0
    for i,c in enumerate(bc,1):
      ys,xs=np.where(l==i)
      if c<90 and ys.min()>0 and xs.min()>0 and ys.max()<a.shape[0]-1 and xs.max()<a.shape[1]-1: s+=c
    out.append(int(s))
  return out
def p(n,d,box,k):
  o=meas(d,box,k); print(n,d,'max',max(o or [0]),'klatki>=3:',sum(x>=3 for x in o),'/',len(o)) if o else None
for d in ['tulow/klatki/dzis/kurosawa/bieg-przod','tulow/klatki/ugin/kurosawa/bieg-przod','tulow2/k8/po/kurosawa/bieg-przod']: p('kuro',d,(150,235,275,275),'skin')
for v in ['klatki/dzis','klatki/po','k3/po','k5/po','k8/po']: p('ulk','tulow2/'+v+'/ulica-k/chod-tyl',(165,265,255,310),'white')
for v in ['k7/po','k8/po']: p('jasna tyl','tulow2/'+v+'/jasna/bieg-tyl',(170,265,250,310),'white')
for w in ['bandyta','salaryman']:
  for v in ['klatki/dzis','k5/po','k8/po']: p(w,'tulow2/'+v+'/'+w+'/bieg-przod',(170,235,250,275),'skin')
for v in ['klatki/dzis','k5/po','k8/po']: p('tomo','tulow2/'+v+'/tomo/bieg-tyl',(170,235,250,285),'skin')
# strip
def st(d,ids,box,z):
  fs=sorted(glob.glob(S+d+'/*.jpg'));o=[Image.open(fs[min(i,len(fs)-1)]).convert('RGB').crop(box).resize((int((box[2]-box[0])*z),int((box[3]-box[1])*z)),0) for i in ids]
  im=Image.new('RGB',(sum(x.width for x in o),o[0].height));x=0
  for q in o: im.paste(q,(x,0));x+=q.width
  return im
rows=[st('tulow/klatki/dzis/kurosawa/bieg-przod',range(0,8),(150,225,280,290),2.4),st('tulow2/k8/po/kurosawa/bieg-przod',range(0,8),(150,225,280,290),2.4)]
for v in ['klatki/dzis','k5/po','k8/po']: rows.append(st('tulow2/'+v+'/ulica-k/chod-tyl',[5,7,9,11,13,23,25,27],(145,240,275,320),2.4))
for w in ['bandyta','salaryman']: rows.append(st('tulow2/k8/po/'+w+'/bieg-przod',range(2,18,2),(145,215,275,285),2.4))
rows.append(st('tulow2/k8/po/tomo/bieg-tyl',range(2,18,2),(145,215,275,285),2.4))
im=Image.new('RGB',(max(r.width for r in rows),sum(r.height+4 for r in rows)));y=0
for r in rows: im.paste(r,(0,y));y+=r.height+4
im.save('s6.png')

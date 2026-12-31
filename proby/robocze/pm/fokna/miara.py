import sys,glob
from PIL import Image
import numpy as np
def L(p,size=(1280,720)):
  a=np.asarray(Image.open(p).convert('RGB').resize(size,Image.LANCZOS) if Image.open(p).size!=size else Image.open(p).convert('RGB')).astype(float)/255
  return a@np.array([.2126,.7152,.0722]),a
R={'zdobienia':{'okno':[(850,360,905,430),(702,392,744,452)],'roz':[(1000,470,1065,640),(1105,460,1190,645)],'klin':[(810,530,866,632),(900,522,960,636)],'szyld':[(785,470,880,500)]},
'prog':{'okno':[(387,252,414,302),(385,355,412,408),(470,360,496,410),(622,370,648,420),(693,376,716,420)],'buks':[(97,492,127,540),(292,495,320,540)]}}
for d in sys.argv[1:]:
  for k,r in R.items():
    l,a=L(f'{d}/{k}.png' if '{}' not in d else d.format(k))
    o=[f'cien<.12 {100*(l<.12).mean():.1f}%']
    for n,bs in r.items():
      v=np.concatenate([l[y0:y1,x0:x1].ravel() for x0,y0,x1,y1 in bs]);o.append(f'{n} p10 {np.percentile(v,10):.2f} med {np.median(v):.2f} p75 {np.percentile(v,75):.2f} p90 {np.percentile(v,90):.2f}')
    print(d[-20:],k,'; '.join(o))

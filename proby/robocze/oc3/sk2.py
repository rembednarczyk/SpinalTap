exec(open('sk.py').read().split("for d in ['tulow/klatki/dzis")[0])
from collections import Counter
def det(d,box,kind,th=5):
  res=[]
  for i,f in enumerate(sorted(glob.glob(S+d+'/*.jpg'))):
    a=np.asarray(Image.open(f).convert('RGB').crop(box)).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    m=((r>110)&(r-b>25)) if kind=='skin' else (a.min(2)>95)
    l,n=nd.label(m,np.ones((3,3)))
    for k in range(1,n+1):
      ys,xs=np.where(l==k)
      if len(ys)<90 and ys.min()>0 and xs.min()>0 and ys.max()<a.shape[0]-1 and xs.max()<a.shape[1]-1 and len(ys)>=4: res.append((i,len(ys),xs.min()+box[0],ys.min()+box[1],xs.max()-xs.min()+1,ys.max()-ys.min()+1,tuple(a[l==k].mean(0).astype(int))))
  print(d,'klatek z plamka>=4px:',len({r[0] for r in res}),'max',max([r[1] for r in res] or [0]))
  for r in sorted(res,key=lambda r:-r[1])[:4]: print('   ',r)
for d in ['tulow/klatki/dzis/kurosawa/bieg-przod','tulow/klatki/ugin/kurosawa/bieg-przod','tulow2/k8/po/kurosawa/bieg-przod']: det(d,(172,240,245,285),'skin')
for v in ['klatki/dzis','klatki/po','k5/po','k8/po']: det('tulow2/'+v+'/ulica-k/chod-tyl',(172,265,250,310),'white')
for v in ['k7/po','k8/po']: det('tulow2/'+v+'/jasna/bieg-tyl',(172,265,250,310),'white')
for v in ['klatki/dzis','k5/po','k8/po','k10/po']:
  for w in ['jasna','seki']: 
    if glob.glob(S+'tulow2/'+v+'/'+w+'/bieg-przod/*'): det('tulow2/'+v+'/'+w+'/bieg-przod',(172,265,250,310),'white')
def big(d,i,box):
  return Image.open(sorted(glob.glob(S+d+'/*.jpg'))[i]).convert('RGB').crop(box).resize(((box[2]-box[0])*5,(box[3]-box[1])*5),0)
L=[('tulow2/k8/po/kurosawa/bieg-przod',3,(150,215,270,295)),('tulow2/k8/po/kurosawa/bieg-przod',15,(150,215,270,295)),('tulow2/k8/po/ulica-k/chod-tyl',9,(150,240,270,320)),('tulow2/k8/po/ulica-k/chod-tyl',25,(150,240,270,320))]
for i in (4,10,16,22): L.append(('tulow2/k8/po/jasna/bieg-tyl',i,(150,240,270,320)))
im=Image.new('RGB',(2400,800))
for i,x in enumerate(L): im.paste(big(*x),(i%4*600,i//4*400))
im.save('s7.png')
# pelne kadry 1:1
im=Image.new('RGB',(1680,560))
for i,(d,k) in enumerate([('kurosawa/bieg-przod',3),('kurosawa/bieg-przod',15),('ulica-k/chod-tyl',9),('jasna/bieg-tyl',16)]): im.paste(Image.open(sorted(glob.glob(S+'tulow2/k8/po/'+d+'/*.jpg'))[k]),(i*420,0))
im.save('s8.png')

import numpy as np
from PIL import Image
from scipy.ndimage import shift as sh, gaussian_filter as gf
S='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w/'
rd=lambda p:np.asarray(Image.open(p).convert('RGB'),float)
L=lambda a:a@[.2126,.7152,.0722]
# zmiana po/przed na scianie: udzial pikseli jasniejszych/ciemniejszych
R={'kan4b':(0,0,650,330),'targ1b':(0,0,680,600),'podw2b':(0,0,680,620),'doki1b':(0,0,680,640),'targ4d':(390,200,860,480),'doki1d':(330,130,890,480),'podw2d':(310,250,920,480),'granicad':(310,230,920,400),'kan3d':(200,230,1000,480),'czech1b':(0,0,680,580),'czech1d':(0,0,770,420)}
for k,(x0,y0,x1,y1) in R.items():
  for g in ('22','13'):
    a,b=[rd(S+d+f'/{k}-{g}.png')[y0:y1,x0:x1] for d in('f-przed','f-po')]
    la,lb=gf(L(a),1),gf(L(b),1); r=(lb+1)/(la+1); m=la>8
    dc=np.abs(gf(b-a,(1,1,0))).max(2)
    print(k,g,'jasn. przed %.0f po %.0f'%(la[m].mean(),lb[m].mean()),'zm>12: %.1f%%'%(100*(dc>12).mean()),'jasniej>15%%: %.1f%%'%(100*(r[m]>1.15).mean()),'ciemniej>20%%: %.1f%%'%(100*(r[m]<.8).mean()))
A,B=[L(rd(f)) for f in('ruchA-13.png','ruchB-13.png')]
for n,(x,y) in {'cegla':(440,270),'cegla2':(580,330),'gzyms':(480,160),'gladka':(560,240),'okno':(410,190)}.items():
  p=A[y:y+50,x:x+60]; best=(9e9,)
  for dx in np.arange(-3,3.01,.25):
    for dy in np.arange(-1,1.01,.25):
      q=sh(B[y-5:y+55,x-5:x+65],(dy,dx),order=1)[5:55,5:65]; e=np.abs(q-p).mean()
      if e<best[0]: best=(e,dx,dy)
  print(n,'kontrast %.1f reszta %.2f'%(p.std(),best[0]),best[1:])

from PIL import Image
import numpy as np
R='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/'
W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-%s.png'
def st(fs,o,w=1280):
  im=[Image.open(f).convert('RGB') for f in fs]; im=[i.resize((w,int(i.height*w/i.width)),3) for i in im]
  c=Image.new('RGB',(w,sum(i.height for i in im)));y=0
  for i in im:c.paste(i,(0,y));y+=i.height
  c.save(o)
st([R+'r4c/low/setka-22.png',R+'r4c/low/siec-22.png',R+'r4c/low/ramen-22.png'],'A.png')
st([W%'zdobienia',R+'r4c/high/zdobienia-22.png',R+'r4c/low/zdobienia-22.png'],'B.png')
st([W%'prog',R+'r4c/high/prog-22.png',R+'r4c/low/prog-22.png'],'C.png')
st([R+'r4c/high/koi-22.png',R+'r4c/dzien/siec-13.png',R+'r4c/dzien/zdobienia-13.png'],'D.png')
st([R+'r4b/full/prog-22.png',R+'r4b/full/zdobienia-22.png'],'E.png')
for f in ['r4c/high/zdobienia-22.png','r4c/high/prog-22.png','r4c/low/prog-22.png']:
  a=np.asarray(Image.open(R+f).convert('RGB').resize((1280,720),1)).astype(float)/255;print(f,(a@[.2126,.7152,.0722]<.12).mean())
for n in 'zdobienia','prog':
  a=np.asarray(Image.open(W%n).convert('RGB').resize((1280,720),1)).astype(float)/255;print(n,(a@[.2126,.7152,.0722]<.12).mean())

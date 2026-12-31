from PIL import Image
import numpy as np,glob
R='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/'
fs=[R+'zdj4/po/dzien-zdobienia.png',R+'r4/dzien/zdobienia-13.png',R+'r4b/dzien/zdobienia-13.png',R+'r4c/dzien/zdobienia-13.png']+glob.glob(R+'zdj3/**/*dzien-zdob*.png',recursive=True)+glob.glob(R+'zdj3/**/zdobienia-13.png',recursive=True)
print(fs)
c=Image.new('RGB',(1500,450*((len(fs)+3)//3)))
for i,f in enumerate(fs):
  c.paste(Image.open(f).convert('RGB').resize((1280,720)).crop((0,200,500,650)),(i%3*500,i//3*450))
c.save('F.png')
def m(f,bs):
  a=np.asarray(Image.open(f).convert('RGB').resize((1280,720),1)).astype(float)/255
  for b in bs:
    p=a[b[1]:b[3],b[0]:b[2]].reshape(-1,3);q=np.median(p,0);print(f[-22:],b,'L %.3f'%(q@[.2126,.7152,.0722]),q.round(3))
m(R+'r4c/low/setka-22.png',[(275,430,315,452),(275,465,335,485),(275,390,420,420),(925,435,970,460),(920,475,995,500)])
m(R+'r4c/low/siec-22.png',[(590,452,632,480),(590,410,740,440),(595,520,650,540),(590,310,630,380)])
m(R+'r4c/low/ramen-22.png',[(578,420,620,450),(570,375,640,410)])
m(R+'r4c/dzien/siec-13.png',[(130,310,195,370),(250,310,320,370),(360,310,425,370),(480,310,540,370),(130,430,195,520),(250,430,320,520),(375,440,395,520),(480,430,500,520),(590,320,630,370)])

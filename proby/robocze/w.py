import glob,os,sys
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={}
for d in('zdj1/**/*.png','zdj3/**/*.png','twarz/*.png'):
  F.update({os.path.basename(f):f for f in glob.glob(P+d,recursive=True)})
V=['1,zwykle','0.85,skala','0.7,skala','0.6,skala']
def s(rows,out,w=400,h=250,z=2,V=V,kind='telefon-high'):
  o=Image.new('RGB',((w*z//1+6)*len(V),(h*z+6)*len(rows)));d=ImageDraw.Draw(o)
  for r,(n,x,y) in enumerate(rows):
    for i,v in enumerate(V):
      a=Image.open(F[f'{kind}-{n}-{v}.png']).convert('RGB').crop((x,y,x+w,y+h)).resize((w*z,h*z),Image.NEAREST)
      o.paste(a,(i*(w*z+6),r*(h*z+6)));d.text((i*(w*z+6)+4,r*(h*z+6)+4),f'{n} {v}',fill='white')
  o.save(out)
O=sys.argv[1]
if len(sys.argv)>2: 
  exec(sys.argv[2])
else:
  s([('deptak',1380,330),('deptak',1850,120),('deptak',300,560),('deptak',1950,420)],O+'/a.png')
  s([('twarz',950,370),('twarz',1560,130),('twarz',700,80),('twarz',1850,330)],O+'/b.png')

from PIL import Image, ImageDraw, ImageFont
import os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default(22)
A,B,C,W=P+'/zdj5/po/',P+'/fin/przed/',P+'/fin/po/',P+'/zdj/wzor-'
w,h,t=1000,562,36
def cut(p,b=None):
  im=Image.open(p).convert('RGB')
  if b: im=im.crop(b)
  return im.resize((w,h),Image.LANCZOS)
# nazwa, wzór, przed, po, wycinek przed/po, wycinek wzoru
Z=(450,250,1230,689); Q=(0,0)
R=[
 ('klinika z 3 m, noc',W+'sc3.png',A+'sc3-22.png',C+'sc3-22.png',None,None),
 ('zdobienia, noc',V+'zdobienia.png',A+'zdobienia-22.png',C+'zdobienia-22.png',None,None),
 ('dzień 13:00 (wzór jest tylko nocny)',V+'zdobienia.png',A+'zdobienia-13.png',C+'zdobienia-13.png',None,None),
 ('Plaster z 11 m, dzień 13:00 (przed = runda 1 finiszu)',V+'zdobienia.png',P+'/fin/runda1-plb-13.png',C+'plb-13.png',None,(780,0,1280,281)),
 ('Plaster z 11 m, noc',V+'zdobienia.png',A+'plb-22.png',C+'plb-22.png',None,(780,0,1280,281)),
 ('Plaster z 19 m, noc, wycinek',V+'zdobienia.png',B+'m0-22.png',C+'m0-22.png',(640,170,1280,530),(780,200,1280,481)),
 ('Ramen, noc, wycinek',V+'zdobienia.png',B+'ramen-22.png',C+'ramen-22.png',(400,150,1040,510),(330,230,650,410)),
 ('Neon Koi z 12 m, noc',V+'prog.png',A+'koi-22.png',C+'koi-22.png',None,None)]
o=Image.new('RGB',(3*w+20,len(R)*(h+t)),(18,18,24)); d=ImageDraw.Draw(o)
for j,(n,v,a,c,b,bv) in enumerate(R):
  y=j*(h+t)
  for i,(cap,p,bb) in enumerate((('WZÓR',v,bv),('PRZED',a,b),('PO',c,b))):
    x=i*(w+10); d.text((x+6,y+5),f'{cap}: {n}',font=F,fill=(235,235,240)); o.paste(cut(p,bb),(x,y+t))
o.save(P+'/finisz2.png'); print(o.size)

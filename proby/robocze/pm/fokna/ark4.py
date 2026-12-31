import os
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad';F=S+'/pm/fokna';W=S+'/wizja/shots/pelna-moc-'
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
# (podpis, wzór, przed, po, wycinek w układzie 1280x720)
K=[('SETKA z KROPLĄ, telefon',None,'r4p/low/setka-22','r4b/low/setka-22'),
('SIEĆ, telefon',None,'r4p/low/siec-22','r4b/low/siec-22'),
('RAMEN, telefon',None,'r4p/low/ramen-22','r4b/low/ramen-22'),
('SIEĆ, dzień 13:00',None,'r4p/dzien/siec-13','r4b/dzien/siec-13'),
('zdobienia','zdobienia','zdj4/po/zdobienia','r4b/high/zdobienia-22'),
('prog','prog','zdj4/po/prog','r4b/high/prog-22'),
('koi',None,'r4p/high/koi-22','r4b/high/koi-22'),
('zdobienia, telefon','zdobienia','zdj4/po/tel-zdobienia','r4b/low/zdobienia-22'),
('prog, telefon','prog','zdj4/po/tel-prog','r4b/low/prog-22'),
('koi, telefon',None,'r4p/low/koi-22','r4b/low/koi-22'),
('zdobienia, dzień 13:00',None,'zdj4/po/dzien-zdobienia','r4b/dzien/zdobienia-13')]
w,h=533,300;o=Image.new('RGB',(1600,24+len(K)*(h+22)),'#15151c');d=ImageDraw.Draw(o)
sha=open(F+'/dist-po/SHA.txt').read()[:9]
for i,t in enumerate(['WZÓR (wizja)','PRZED (runda 3)',f'PO (runda 4, {sha})']): d.text((i*w+8,3),t,fill='white',font=ft)
for r,(t,v,a,b) in enumerate(K):
  y=24+r*(h+22);d.text((8,y+2),t,fill='#ffd58a',font=ft)
  for i,p in enumerate([v and f'{W}{v}.png',f'{F}/{a}.png',f'{F}/{b}.png']):
    if p and os.path.exists(p): o.paste(Image.open(p).convert('RGB').resize((w-3,h),Image.LANCZOS),(i*w,y+22))
    else: d.text((i*w+160,y+160),'wizja nie ma tego kadru' if i==0 else 'BRAK ZDJĘCIA',fill='#888',font=ft); print('brak',t,i)
o.save(F+'/ark4.png')

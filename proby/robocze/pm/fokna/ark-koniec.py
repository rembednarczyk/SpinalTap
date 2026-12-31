import os
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad';F=S+'/pm/fokna';W=S+'/wizja/shots/pelna-moc-';Z=S+'/fokna-zdjk'
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
K=[('SETKA z KROPLĄ, telefon',None,'low/setka-22','tel-setka'),('SIEĆ, telefon',None,'low/siec-22','tel-siec'),('RAMEN, telefon',None,'low/ramen-22','tel-ramen'),
('KONGRES, telefon (przyjęty: main)',None,'@tel-kongres','tel-kongres'),('koi, telefon',None,'low/koi-22','tel-koi'),('prog, telefon','prog','low/prog-22','tel-prog'),('zdobienia, telefon','zdobienia','low/zdobienia-22','tel-zdobienia'),
('widok na zachód, telefon (przyjęty: main)',None,'@tel-zachod','tel-zachod'),('koi',None,'high/koi-22','koi'),('prog','prog','high/prog-22','prog'),('zdobienia','zdobienia','high/zdobienia-22','zdobienia'),
('SIEĆ, dzień 13:00',None,'dzien/siec-13','dzien-siec'),('zdobienia, dzień 13:00',None,'dzien/zdobienia-13','dzien-zdobienia')]
w,h=533,300;o=Image.new('RGB',(1600,24+len(K)*(h+22)),'#15151c');d=ImageDraw.Draw(o)
for i,t in enumerate(['WZÓR (wizja)','PRZYJĘTY (runda 4)','PO POPRAWKACH']): d.text((i*w+8,3),t,fill='white',font=ft)
for r,(t,v,a,b) in enumerate(K):
  y=24+r*(h+22);d.text((8,y+2),t,fill='#ffd58a',font=ft)
  for i,p in enumerate([v and f'{W}{v}.png',f'{Z}/przed/{a[1:]}.png' if a[0]=='@' else f'{F}/r4c/{a}.png',f'{Z}/po/{b}.png']):
    if p and os.path.exists(p): o.paste(Image.open(p).convert('RGB').resize((w-3,h),Image.LANCZOS),(i*w,y+22))
    else: d.text((i*w+160,y+160),'wizja nie ma tego kadru' if i==0 else 'BRAK',fill='#888',font=ft); print('brak',t,i)
o.save(F+'/ark-koniec.png')

import os
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad';F=S+'/pm/fokna';Z=F+'/zdj3'
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
K=[('zdobienia','zdobienia','zdobienia'),('prog','prog','prog'),('mega','mega','mega'),('klinika',None,'klinika'),('portal',None,'portal'),('ulica-wsch',None,'ulica-wsch'),('dzien-zdobienia',None,'zdobienia, dzień 13:00'),('dzien-ulica',None,'ulica-wsch, dzień 13:00'),('tel-zdobienia','zdobienia','zdobienia, telefon'),('tel-prog','prog','prog, telefon'),('siec',None,'SIEĆ PLASTER z bliska'),('obr',None,'OBRĄCZKI i RUSZT z bliska'),('full-zdobienia','zdobienia','zdobienia, samo look=full'),('full-prog','prog','prog, samo look=full')]
w,h=533,300;o=Image.new('RGB',(1600,24+len(K)*(h+22)),'#15151c');d=ImageDraw.Draw(o)
for i,t in enumerate(['WZÓR (wizja)','PRZED (main)','PO']): d.text((i*w+8,3),t,fill='white',font=ft)
for r,(k,v,n) in enumerate(K):
  y=24+r*(h+22);d.text((8,y+2),n,fill='#ffd58a',font=ft)
  for i,p in enumerate([v and f'{S}/wizja/shots/pelna-moc-{v}.png',f'{Z}/przed/{k}.png',f'{Z}/po/{k}.png']):
    if p and os.path.exists(p): o.paste(Image.open(p).convert('RGB').resize((w-3,h),Image.LANCZOS),(i*w,y+22))
    else:
      d.text((i*w+160,y+160),'wizja nie ma tego kadru' if i==0 else 'BRAK ZDJĘCIA',fill='#888',font=ft)
      if i: print('BRAK',p)
o.save(F+'/ark2.png')

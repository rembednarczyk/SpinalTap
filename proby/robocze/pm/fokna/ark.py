import sys,os
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad';F=S+'/pm/fokna';Z=sys.argv[1]
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
K=[('zdobienia','zdobienia'),('prog','prog'),('mega','mega'),('klinika',None),('portal',None),('ulica-wsch',None),('dzien-zdobienia',None),('dzien-ulica',None),('tel-zdobienia','zdobienia'),('tel-prog','prog')]
w,h=533,300;o=Image.new('RGB',(1600,24+len(K)*(h+22)),'#15151c');d=ImageDraw.Draw(o)
for i,t in enumerate(['WZÓR (wizja)','PRZED (main)','PO']): d.text((i*w+8,3),t,fill='white',font=ft)
for r,(k,v) in enumerate(K):
  y=24+r*(h+22);d.text((8,y+2),{'dzien-zdobienia':'zdobienia, dzień 13:00','dzien-ulica':'ulica-wsch, dzień 13:00','tel-zdobienia':'zdobienia, telefon','tel-prog':'prog, telefon'}.get(k,k),fill='#ffd58a',font=ft)
  for i,p in enumerate([v and f'{S}/wizja/shots/pelna-moc-{v}.png',f'{Z}/przed/{k}.png',f'{Z}/po/{k}.png']):
    if p and os.path.exists(p): o.paste(Image.open(p).convert('RGB').resize((w-3,h),Image.LANCZOS),(i*w,y+22))
    else: d.text((i*w+160,y+160),'wizja nie ma tego kadru' if i==0 else 'BRAK ZDJĘCIA',fill='#888',font=ft)
o.save(F+'/ark1.png')

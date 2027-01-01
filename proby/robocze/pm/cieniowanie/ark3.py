# ark3.png: wzor, dzis, nowe. Zawiera wzor uzytkownika: tylko lokalnie.
from PIL import Image,ImageDraw,ImageFont
import os
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
W=1600; bl=[]; brak=[]
def rzad(cells,podpis,g=4):
    w=(W-g*(len(cells)-1))//len(cells); r=[]
    for t,p,c in cells:
        try: m=Image.open(p).convert('RGB')
        except Exception: brak.append(p); m=Image.new('RGB',(1280,720),(90,0,0))
        if c: m=m.crop(c)
        r.append((t,m.resize((w,round(m.height*w/m.width)),Image.LANCZOS)))
    h=max(m.height for _,m in r); A=Image.new('RGB',(W,h+24),(20,20,24)); d=ImageDraw.Draw(A)
    for i,(t,m) in enumerate(r): x=i*(w+g); d.text((x+6,3),(podpis+'  ' if i==0 and podpis else '')+t,font=F(15),fill='white'); A.paste(m,(x,24))
    bl.append(A)
def tyt(t):
    A=Image.new('RGB',(W,40),(60,30,80)); ImageDraw.Draw(A).text((10,8),t,font=F(20),fill='white'); bl.append(A)
S='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/'
tyt('ADR-0142: cieniowanie postaci. WZÓR (arkusze Seki, kadry wizji); niżej DZIŚ po lewej, NOWE po prawej (?shading=sheet)')
rzad([('wzór: twarz','/root/wzor-seki/glowa.jpg',None),('wzór: postać','/root/wzor-seki/cialo.jpg',None),('wizja: prog',S+'pelna-moc-prog.png',None),('wizja: zdobienia',S+'pelna-moc-zdobienia.png',None)],'')
nowe=lambda k,q: f'r3ci/nowe-{q}-{k}.png'
SC=[('klinika','KLINIKA',{'m15a':(0,60,1280,720),'m15b':(0,60,1280,720),'m3':(120,130,1080,560)}),
    ('slonce','ULICA W SŁOŃCU',{'m15a':(0,250,1280,720),'m15b':(0,210,1280,720),'m3':(0,190,1280,680),'m10':(240,170,1040,560)}),
    ('cien','ULICA W CIENIU BUDYNKU',{'m15a':(0,0,1280,720),'m15b':(0,80,1280,720),'m3':(0,130,1280,680),'m10':(240,170,1040,560)}),
    ('noc2','NOC, NEONY, DESZCZ',{'m15a':(0,60,1280,720),'m15b':(0,60,1280,720),'m3':(0,130,1280,680),'m10':(260,200,980,560)})]
M={'m15a':'1,5 m','m15b':'1,5 m','m3':'3 m','m10':'10 m (powiększone)'}
for s,t,ks in SC:
    tyt(t+', jakość high')
    for k,c in ks.items(): rzad([('DZIŚ',f'k1/dzis-high-{s}-{k}.png',c),('NOWE',nowe(f'{s}-{k}','high'),c)],M[k])
tyt('NOC, POSTACIE PRZODEM DO WITRYN KLINIKI, 2 m, oraz TŁUM I PARASOLE NOCĄ, high')
for k,p in (('przod-m2a','2 m'),('przod-m2b','2 m'),('tlum-a','tłum'),('tlum-b','tłum, druga strona')): rzad([('DZIŚ',f'r2ci/dzis-high-{k}.png',(0,60,1280,720)),('NOWE',nowe(k,'high'),(0,60,1280,720))],p)
tyt('PO OCENIE: PRZODEM DO NEON KOI, twarz Seki, kamera co 6 stopni (-12, -6, 0, +6)')
c=(440,20,840,480)
rzad([(f'DZIŚ {a}',f'f3/dzis-high-kat-s{i}.png',c) for i,a in enumerate(('-12°','-6°','0°','+6°'))],'')
rzad([(f'NOWE {a}',f'r3ci/nowe-high-kat-s{i}.png',c) for i,a in enumerate(('-12°','-6°','0°','+6°'))],'')
rzad([('DZIŚ',f'f3/dzis-high-kat-{k}.png',(0,60,1280,720)) if w=='d' else ('NOWE',f'r3ci/nowe-high-kat-{k}.png',(0,60,1280,720)) for k in ('glowy',) for w in 'dn'],'policjant, ganger, dziewczyna')
rzad([('DZIŚ','f3/dzis-high-kat-mori.png',(200,60,1080,660)),('NOWE','r3ci/nowe-high-kat-mori.png',(200,60,1080,660))],'Mori')
tyt('NOC PRZY NEON KOI (powtórzona scena), high')
for k in ('m15a','m3'): rzad([('DZIŚ',f'fin/dzis-high-noc-{k}.png',None),('NOWE',nowe(f'noc-{k}','high'),None)],M[k])
tyt('JAKOŚĆ LOW: dziś | nowe, 1,5 m i 3 m (noc także 10 m)')
for s,t,ks in SC:
    rzad([(f'{M[k]} {w}',f'k1/dzis-low-{s}-{k}.png' if w=='DZIŚ' else nowe(f'{s}-{k}','low'),ks[k]) for k in ('m15a','m3') for w in ('DZIŚ','NOWE')],t)
    if s=='noc2': rzad([(f'{M[k]} {w}',f'k1/dzis-low-{s}-{k}.png' if w=='DZIŚ' else nowe(f'{s}-{k}','low'),ks[k]) for k in ('m15b','m10') for w in ('DZIŚ','NOWE')],t)
H=sum(b.height for b in bl); A=Image.new('RGB',(W,H)); y=0
for b in bl: A.paste(b,(0,y)); y+=b.height
A.save('ark3.png'); print(A.size,'brak',brak,round(os.path.getsize('ark3.png')/1e6,1),'MB')
for i in range(0,H,2400): A.crop((0,i,W,min(H,i+2400))).resize((1000,round((min(H,i+2400)-i)*1000/W))).save(f'ark3-p{i//2400}.jpg',quality=85)

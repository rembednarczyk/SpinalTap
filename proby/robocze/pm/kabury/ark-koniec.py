from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16); rows=[]
def lab(t):
    r=Image.new('RGB',(1600,26),(20,20,24)); ImageDraw.Draw(r).text((6,4),t,font=f,fill='white'); rows.append(r)
o=lambda p: Image.open(d+'shots/'+p+'.png').convert('RGB')
def pair(a,b,t,box=None):
    if box: a,b=a.crop(box),b.crop(box)
    W=797; h=round(a.height*W/a.width); r=Image.new('RGB',(1600,h+26),(20,20,24)); g=ImageDraw.Draw(r)
    for x,i,n in ((0,a,'PRZYJĘTY'),(803,b,'PO POPRAWKACH')): r.paste(i.resize((W,h),Image.LANCZOS),(x,26)); g.text((x+6,4),n+'  '+t,font=f,fill='white')
    rows.append(r)
lab('WZÓR (opis z briefu): pas 3-4 cm na ubraniu, kabura w obrysie pistoletu, pętla na pałkę przy pasie, pochwa i broń przy plecach.')
for n in ('g-tyl','g-bok','g-przod'): pair(o('g-po/'+n),o('g-koniec/'+n),'gra, Hebi z pm, '+n[2:])
for n,t in (('sekiA','Seki: pistolet, ostrze, karabin'),('sekiB','Seki: pistolet, pałka, strzelba'),('ruch','bieg, kucanie')): pair(o('k3/'+n),o('k5a/'+n),t)
for n,t in (('ludzie','strażnik Tessen, Kagami, Hebi z pm'),('gang','Hebi: pistolet, pałka'),('pochyl','Hebi w pochylonej postawie')): pair(o('k4a/'+n),o('k5a/'+n),t)
pair(o('k4a/pm'),o('k5b/pm'),'Hebi z pm w rękach')
pair(o('k4a/hebi2'),o('k5b/hebi2'),'Hebi: pas, kabura, pałka'); pair(o('k4a/hebi2'),o('k5b/hebi2'),'z bliska',(0,120,900,470))
for n,t in (('lupa2','Seki z bliska'),('lupa3','kucanie z bliska')): pair(o('k3b/'+n),o('k5b/'+n),t)
pair(o('k4b/wauto'),o('k5c/wauto'),'Seki w aucie')
im=Image.new('RGB',(1600,sum(r.height for r in rows))); y=0
for r in rows: im.paste(r,(0,y)); y+=r.height
im.save(d+'ark-koniec.png',optimize=True); im.resize((900,round(im.height*900/1600)),Image.LANCZOS).save(d+'dom/ark-maly.png'); print(im.size)

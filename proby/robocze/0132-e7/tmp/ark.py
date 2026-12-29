from PIL import Image, ImageDraw, ImageFont
W='/tmp/claude-0/s/999399459739/scratchpad/0132-e7'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
uz=Image.open(W+'/../0132-e6/mori-uz.jpg').convert('RGB'); k=uz.width/876
wz=lambda a,b,c,d: uz.crop([int(v*k) for v in (a,b,c,d)])
C=528; H=297
def fit(im):
    r=min(C/im.width,H/im.height); return im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS)
rows=[('klinika 0,6 m','06m',wz(292,281,584,529)),('klinika 1,2 m','12m',wz(438,968,876,1296)),('klinika 3 m','3m',wz(584,14,876,264)),('klinika 8,6 m (cała długość wnętrza)','9m',None),('rozmowa','rozmowa',wz(438,545,657,748)),('przebudzenie, wstaje z materaca','przebudzenie2',None)]
T=22; out=Image.new('RGB',(1600,30+len(rows)*(H+T+4)+2*(T+538)),(18,18,24)); d=ImageDraw.Draw(out)
for i,t in enumerate(('wzór (przyjęty obraz z E6)','dziś','nowy')): d.text((i*536+4,6),t,font=F,fill='white')
y=30
for name,f,w in rows:
    d.text((4,y+2),name,font=F,fill=(255,210,120)); y+=T
    for i,im in enumerate((w,Image.open(f'{W}/przed/{f}.png').convert('RGB'),Image.open(f'{W}/po/{f}.png').convert('RGB'))):
        if im is None: d.text((150,y+130),'(brak wzoru tego kadru)',font=F,fill=(140,140,150)); continue
        im=fit(im); out.paste(im,(i*536+(C-im.width)//2,y))
    y+=H+4
for t,dd in (('telefon 1833×616, dziś','przed-tel'),('telefon 1833×616, nowy','po-tel')):
    d.text((4,y+2),t,font=F,fill=(255,210,120)); y+=T
    im=Image.open(f'{W}/{dd}/rozmowa.png').convert('RGB'); out.paste(im.resize((1600,538),Image.LANCZOS),(0,y)); y+=538
out.save(W+'/ark1.png'); 
s=out.copy(); s.thumbnail((1100,1900)); s.save(W+'/tmp/ark-maly.jpg',quality=85); print(out.size,s.size)

from PIL import Image, ImageDraw, ImageFont
W='/tmp/claude-0/s/999399459739/scratchpad/0132-e7'; E='/tmp/claude-0/s/999399459739/scratchpad/0132-e6'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
uz=Image.open(E+'/mori-uz.jpg').convert('RGB'); k=uz.width/876
wz=lambda *b: uz.crop([int(v*k) for v in b])
kl=lambda n: Image.open(f'{E}/tmp/kl-e6-{n}.png').convert('RGB')
C,H,T=528,297,22
def fit(im):
    r=min(C/im.width,H/im.height); return im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS)
rows=[('klinika 0,6 m','06m',kl('k06')),('klinika 1,2 m','12m',kl('k12')),('klinika 3 m','3m',kl('k3')),('klinika 8,6 m (cała długość wnętrza; wzór z 10 m)','9m',kl('k10')),('rozmowa (wzór: portret z E6)','rozmowa',wz(438,545,657,748)),('przebudzenie, wstaje z materaca','przebudzenie2',None)]
def ark(nazwa,kol,tel):
    out=Image.new('RGB',(1600,30+len(rows)*(H+T+4)+2*(T+538)),(18,18,24)); d=ImageDraw.Draw(out)
    for i,t in enumerate(['wzór (przyjęty obraz z E6)']+[a for a,_ in kol]): d.text((i*536+4,6),t,font=F,fill='white')
    y=30
    for name,f,w in rows:
        d.text((4,y+2),name,font=F,fill=(255,210,120)); y+=T
        for i,im in enumerate([w]+[Image.open(f'{W}/{x}/{f}.png').convert('RGB') for _,x in kol]):
            if im is None: d.text((190,y+130),'(kadr bez wzoru)',font=F,fill=(140,140,150)); continue
            im=fit(im); out.paste(im,(i*536+(C-im.width)//2,y))
        y+=H+4
    for t,dd in tel:
        d.text((4,y+2),'telefon 1833×616, '+t,font=F,fill=(255,210,120)); y+=T
        out.paste(Image.open(f'{W}/{dd}/rozmowa.png').convert('RGB').resize((1600,538),Image.LANCZOS),(0,y)); y+=538
    out.save(f'{W}/{nazwa}.png'); print(nazwa,out.size)
    s=out.copy(); s.thumbnail((1000,1700)); s.save(f'{W}/tmp/{nazwa}.jpg',quality=85)
ark('ark-uz',[('dziś','przed'),('nowy','kon')],[('dziś','przed-tel'),('nowy','kon-tel')])
ark('ark-koniec',[('przyjęty','po'),('po poprawkach','kon')],[('przyjęty','po-tel'),('po poprawkach','kon-tel')])

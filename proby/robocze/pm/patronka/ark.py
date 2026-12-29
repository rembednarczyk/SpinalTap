from PIL import Image, ImageDraw, ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/patronka/'; F=P+'f/'; WZ=P+'../p4/uz-patronka-3-mural.jpg'
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
w=Image.open(WZ).convert('RGB'); K=w.width/2044
def wz(x,y,X,Y): return w.crop([round(v*K) for v in(x,y,X,Y)])
def kad(p,b=None):
    im=Image.open(F+p).convert('RGB')
    if b: x,y,W=b; im=im.crop((x,y,x+W,y+W*9//16))
    return im
Z=(430,195,480); D=(560,270,200); CH=(560,150,480); C=(1600-40)//3; H=C*9//16
R=[
('Wzór: 10 m (powiększone)',wz(27,155,677,520)),('Przed (main): 10 m, ten sam wycinek',kad('przed/m10-22.png',Z)),('Po: 10 m, ten sam wycinek',kad('deszcz/m10-22.png',Z)),
('Wzór: twarz',wz(697,155,1347,520)),('Po: twarz, 22:00, deszcz',kad('deszcz/twarz-22.png')),('Po: twarz, 13:00',kad('dzien/twarz-13.png')),
('Wzór: ręka',wz(1366,155,2016,520)),('Po: ręka, 22:00, deszcz',kad('deszcz/reka-22.png')),('Po: ręka, jakość niska (telefon)',kad('low/reka-22.png')),
('Przed: 10 m, cały kadr gry',kad('przed/m10-22.png')),('Po: 10 m, deszcz',kad('deszcz/m10-22.png')),('Po: 10 m, sucho',kad('sucho/m10-22.png')),
('Przed: z chodnika',kad('przed/chodnik-22.png')),('Po: z chodnika',kad('deszcz/chodnik-22.png')),('Po: z zachodu',kad('deszcz/zachod2-22.png')),
('Przed: 40 m, wycinek 200 px',kad('przed/m40-22.png',D)),('Po: 40 m, deszcz, wycinek',kad('deszcz/m40-22.png',D)),('Po: 40 m, sucho, wycinek',kad('sucho/m40-22.png',D)),
('Po: 40 m, cały kadr gry',kad('deszcz/m40-22.png')),('Po: 40 m, niska jakość, wycinek',kad('low/m40-22.png',D)),('Po: 10 m, niska jakość',kad('low/m10-22.png')),
('Przed: 10 m, 13:00',kad('przed/m10-13.png')),('Po: 10 m, 13:00',kad('dzien/m10-13.png')),('Po: 40 m, 13:00, wycinek',kad('dzien/m40-13.png',D)),
]+[(f'Krok {i+1} z 3 (co 7 cm, 25 m), wycinek',kad(f'deszcz/krok{i}-22.png',(550,215,330))) for i in range(3)]+[('Przed: sam ?look=full, 10 m',kad('full-przed/m10-22.png')),('Po: sam ?look=full, 10 m (bez muralu, inne haki lampionów)',kad('full-po/m10-22.png')),('Po: z chodnika, wycinek',kad('deszcz/chodnik-22.png',CH))]
n=(len(R)+2)//3; A=Image.new('RGB',(1600,50+n*(H+34)),(16,14,22)); d=ImageDraw.Draw(A); d.text((10,10),'Patronka kliniki „Bronka od szwów”: mural w grze',font=f(24),fill=(255,196,80))
for i,(t,im) in enumerate(R):
    x,y=10+(i%3)*(C+10),50+(i//3)*(H+34); s=max(C/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),3); a,b=(im.width-C)//2,(im.height-H)//2; A.paste(im.crop((a,b,a+C,b+H)),(x,y+24)); d.text((x,y+3),t,font=f(15),fill=(110,230,240))
A.save(P+'ark1.png'); print(A.size)

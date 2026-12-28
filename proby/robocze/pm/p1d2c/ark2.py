from PIL import Image, ImageDraw, ImageFont
import numpy as np, os
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
W,H=400,700; T=44
o=lambda p,b=(440,10,840,710):Image.open(D+p+'.png').convert('RGB').crop(b)
def row(tiles,w,h):
    r=Image.new('RGB',(2400,h+T),(18,18,20)); d=ImageDraw.Draw(r)
    for i,(t,im) in enumerate(tiles):
        d.text((i*w+8,12),t,font=F(17),fill=(235,235,235)); r.paste(im.resize((w-4,h),Image.LANCZOS),(i*w,T))
    return r
N=[('koi-przod','NEON KOI, przodem'),('koi-bok','NEON KOI, bokiem'),('klin-przod','KLINIKA, przodem'),('klin-bok','KLINIKA, bokiem'),('ramen-przod','RAMEN, przodem'),('ramen-bok','RAMEN, bokiem')]
R=[]
def ro(a,b):
    x,y=[np.asarray(o(p)).astype(int) for p in (a,b)]; return Image.fromarray(np.clip(abs(x-y)*8,0,255).astype('uint8'))
roz=ro('dzis/bez-22','po/bez-22')
R.append(row([('WZÓR: wizja, tyłem do KOI',o('wzor/tyl')),('WZÓR: wizja, przodem',o('wzor/przod')),('WZÓR: wizja, bokiem',o('wzor/bok')),('Bez szyldu: PRZED',o('dzis/bez-22')),('Bez szyldu: PO',o('po/bez-22')),('Bez szyldu: różnica PRZED/PO x8',roz)],W,H))
R.append(row([('PRZED: '+t,o('dzis/'+k+'-22')) for k,t in N],W,H))
R.append(row([('PO: '+t,o('po/'+k+'-22')) for k,t in N],W,H))
R.append(row([('PRZED: NEON KOI, tyłem, 1 m dalej',o('dzis/koi-tyl-22')),('PO: NEON KOI, tyłem, 1 m dalej',o('po/koi-tyl-22')),('PO: KOI, tyłem, 3 m od ściany',o('po/koi3-tyl-22')),('PO: KOI, przodem, 3 m od ściany',o('po/koi3-przod-22')),('PO: KLINIKA, tyłem',o('po/klin-tyl-22')),('PO: RAMEN, tyłem',o('po/ramen-tyl-22'))],W,H))
R.append(row([('Twarz KOI: PRZED',o('dzis/twarz-koi-22')),('Twarz KOI: PO',o('po/twarz-koi-22')),('Twarz KLINIKA: PRZED',o('dzis/twarz-klin-22')),('Twarz KLINIKA: PO',o('po/twarz-klin-22')),('Dzień 13:00: PRZED',o('dzis/klin-bok-13')),('Dzień 13:00: PO',o('po/klin-bok-13'))],W,H))
b=(200,60,1100,660)
R.append(row([('Ludzie z 5 m, KOI: PRZED',o('dzis/ludzie-koi',b)),('KOI: PO',o('po/ludzie-koi',b)),('KLINIKA: PRZED',o('dzis/ludzie-klin',b)),('KLINIKA: PO',o('po/ludzie-klin',b))],600,400))
R.append(row([('quality=low KOI: PRZED',o('low-dzis/koi-przod-22')),('low KOI: PO',o('low-po/koi-przod-22')),('low KLINIKA: PRZED',o('low-dzis/klin-bok-22')),('low KLINIKA: PO',o('low-po/klin-bok-22')),('KOI z 14 m: PRZED',o('dzis/koi-15-22')),('KOI z 14 m: PO',o('po/koi-15-22'))],W,H))
fs=sorted(os.listdir(D+'film'))
r=Image.new('RGB',(2400,275+T),(18,18,20)); ImageDraw.Draw(r).text((8,12),'PO: 3 s marszu pod RAMEN i KLINIKĄ, co 0,25 s',font=F(17),fill=(235,235,235))
for i,f in enumerate(fs): r.paste(Image.open(D+'film/'+f).convert('RGB').crop((200,20,440,350)).resize((198,272),Image.LANCZOS),(i*200,T))
R.append(r)
im=Image.new('RGB',(2400,sum(r.height for r in R))); y=0
for r in R: im.paste(r,(0,y)); y+=r.height
im.save(D+'ark2.png'); im.resize((1200,im.height//2)).save(D+'ark2-podglad.jpg',quality=88)
R[2].save(D+'r2.jpg',quality=92); R[4].save(D+'r3.jpg',quality=92)
for k in ['koi-przod','klin-bok']:
    x,y=[np.asarray(Image.open(D+q+'/'+k+'-13.png').convert('RGB')).astype(int) for q in ('dzis','po')]; print(k,'dzień, cały kadr, piksele różne:',round((abs(x-y).max(2)>0).mean()*100,3),'%, max',abs(x-y).max())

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
R.append(row([('WZÓR: wizja, tyłem do KOI',o('wzor/tyl')),('WZÓR: wizja, przodem',o('wzor/przod')),('WZÓR: wizja, bokiem',o('wzor/bok')),('Bez szyldu: PRZED',o('dzis/bez-22')),('Bez szyldu: PO',o('po3/bez-22')),('Bez szyldu: różnica PRZED/PO x8',ro('dzis/bez-22','po3/bez-22'))],W,H))
R.append(row([('PRZED: '+t,o('dzis/'+k+'-22')) for k,t in N],W,H))
R.append(row([('PO: '+t,o('po3/'+k+'-22')) for k,t in N],W,H))
z=(570,40,720,303)
R.append(row([('z bliska, poprz. runda: KLIN bok',o('po/klin-bok-22',z)),('PO: KLINIKA bok',o('po3/klin-bok-22',z)),('poprz. runda: RAMEN bok',o('po/ramen-bok-22',z)),('PO: RAMEN bok',o('po3/ramen-bok-22',z)),('poprz. runda: RAMEN 2. bok',o('runda2-ocena/ramen-bok2-22',z)),('PO: RAMEN 2. bok',o('po3/ramen-bok2-22',z))],W,H))
z=(560,150,740,465)
R.append(row([('KLIN 5 m: poprz. runda',o('runda2-ocena/klin-5m-przod-22',z)),('KLIN 5 m: PO',o('po3/klin-5m-przod-22',z)),('RAMEN 5 m: poprz. runda',o('runda2-ocena/ramen-5m-przod-22',z)),('RAMEN 5 m: PO',o('po3/ramen-5m-przod-22',z)),('KOI 4 m: poprz. runda',o('runda2-ocena/gra-koi-22',z)),('KOI 4 m: PO',o('po3/gra-koi-22',z))],W,H))
R.append(row([('PRZED: KOI, tyłem',o('dzis/koi-tyl-22')),('PO: KOI, tyłem',o('po3/koi-tyl-22')),('PO: KLINIKA, tyłem',o('po3/klin-tyl-22')),('PO: RAMEN, tyłem',o('po3/ramen-tyl-22')),('KOI z 14 m: PRZED',o('dzis/koi-15-22')),('KOI z 14 m: PO',o('po3/koi-15-22'))],W,H))
R.append(row([('Twarz KOI: PRZED',o('dzis/twarz-koi-22')),('Twarz KOI: PO',o('po3/twarz-koi-22')),('Twarz KLINIKA: PRZED',o('dzis/twarz-klin-22')),('Twarz KLINIKA: PO',o('po3/twarz-klin-22')),('Dzień 13:00: PRZED',o('dzis/klin-bok-13')),('Dzień 13:00: PO',o('po3/klin-bok-13'))],W,H))
b=(200,60,1100,660)
R.append(row([('Ludzie z 5 m, KOI: PRZED',o('dzis/ludzie-koi',b)),('KOI: PO',o('po3/ludzie-koi',b)),('KLINIKA: PRZED',o('dzis/ludzie-klin',b)),('KLINIKA: PO',o('po3/ludzie-klin',b))],600,400))
R.append(row([('quality=low KLINIKA: PRZED',o('low-dzis/klin-bok-22')),('low KLINIKA: PO',o('low-po3/klin-bok-22'))],W,H))
im=Image.new('RGB',(2400,sum(r.height for r in R))); y=0
for r in R: im.paste(r,(0,y)); y+=r.height
im.save(D+'ark3.png'); im.resize((1200,im.height//2)).save(D+'ark3-podglad.jpg',quality=88)

R[3].save(D+'r4.png'); R[4].save(D+'r5.png'); R[6].save(D+'r6.png'); R[7].save(D+'r7.png')
x,y=[np.asarray(Image.open(D+q+'/klin-bok-13.png').convert('RGB')).astype(int) for q in ('dzis','po3')]; print('dzień, piksele różne %',round((abs(x-y).max(2)>0).mean()*100,3),'max',abs(x-y).max())
x,y=[np.asarray(o(q+'/bez-22')).astype(int) for q in ('dzis','po3')]; d=abs(x-y).max(2); print('bez szyldu, wycinek postaci, %',round((d>0).mean()*100,3))

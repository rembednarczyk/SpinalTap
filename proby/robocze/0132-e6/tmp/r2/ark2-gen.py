from PIL import Image, ImageDraw, ImageFont
import glob, sys
T='/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/'
W=1600
F=ImageFont.truetype(sys.argv[1],22)
rows=[]
def rzad(im,nap,w=W):
    im=im.convert('RGB'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    if w<W: b=Image.new('RGB',(W,im.height),(201,204,210)); b.paste(im,(0,0)); im=b
    b=Image.new('RGB',(W,im.height+32),(0,0,0)); b.paste(im,(0,32))
    ImageDraw.Draw(b).text((8,3),nap,font=F,fill=(255,230,60)); rows.append(b)
wz=Image.open(T+'wzor.png').convert('RGB')
# przód, tył, bok lewy, bok prawy obok siebie
w=Image.new('RGB',(1500,500),(201,204,210))
for i,(x,y) in enumerate(((0,0),(500,0),(1000,0),(0,500))): w.paste(wz.crop((x+40,y,x+460,y+500)).resize((375,446),Image.LANCZOS),(i*375,27))
rzad(w,'wzór: karta Moriego, views.svg')
for s in ('a1','a2'):
    for k,n in (('dzis','dziś w grze'),('e4','po E4 (przed)'),('r2/po','po E6, runda 2')): rzad(Image.open(T+f'{k}-{s}.png'),n+', podgląd')
kl=[]
for k,n in (('dzis','dziś w grze'),('e4','po E4 (przed)'),('r2','po E6, runda 2')):
    a=Image.new('RGB',(1600,300))
    for i,f in enumerate(('k06','k12','k3','k10')): a.paste(Image.open(T+(f'r2/kl-e6-{f}.png' if k=='r2' else f'kl-{k}-{f}.png')).convert('RGB').resize((400,300),Image.LANCZOS),(i*400,0))
    d=ImageDraw.Draw(a)
    for i,t in enumerate(('0,6 m','1,2 m','3 m','8,6 m w kadrze jak z 10 m (dalej jest ściana)')): d.text((i*400+6,4),t,font=ImageFont.truetype(sys.argv[1],13),fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))
    rzad(a,n+', klinika')
for k in ('e4','e6'):
    rzad(Image.open(T+(f'r2/miny/miny.png' if k=='e6' else f'miny-{k}/miny.png')),'miny po E4' if k=='e4' else 'miny po E6, runda 2')
rzad(Image.open(T+'r2/top-nowe.png'),'po E6, runda 2, próba dress.top #8a2f2f')
for f,n in (('r2/r1-a.png','runda 1, ujęcia z oceny (przed)'),('r2/fin-a.png','runda 2, ujęcia z oceny'),('r2/fin-b.png','runda 2: noski, pięta, spodnie, głowa, szelki')): rzad(Image.open(T+f),n)
nk=Image.new('RGB',(1600,560))
for i,f in enumerate(('r2/r1-a.png','r2/fin-a.png')): nk.paste(Image.open(T+f).convert('RGB').crop((640,200,1040,480)).resize((800,560),Image.LANCZOS),(i*800,0))
rzad(nk,'noski z góry, powiększenie x2: runda 1 | runda 2')
fl=[Image.open(x).convert('RGB') for x in sorted(glob.glob(T+'klatki/02-1/*.jpg'))[::20]]
a=Image.new('RGB',(sum(x.width for x in fl),fl[0].height)); x0=0
for x in fl: a.paste(x,(x0,0)); x0+=x.width
rzad(a,'chód po E6, runda 2, klatki z filmu chod.mp4')
h=sum(r.height+4 for r in rows); a=Image.new('RGB',(W,h)); y=0
for r in rows: a.paste(r,(0,y)); y+=r.height+4
a.save(T+'../ark2.png',optimize=True); print(a.size)

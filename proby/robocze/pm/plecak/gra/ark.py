from PIL import Image, ImageDraw, ImageFont
import os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/plecak/'; K='/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/plecak-2/arkusze/'
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
W=800; G=P+'gra/'
def kadr(kat,n,b):
    f=f'{G}{kat}/{n}.png'
    if not os.path.exists(f): print('brak',f); return Image.new('RGB',(W,int(W*(b[3]-b[1])/(b[2]-b[0]))),'#888')
    i=Image.open(f).convert('RGB').crop(b); return i.resize((W,round(W*i.height/i.width)),Image.LANCZOS if i.width>W else Image.NEAREST)
C=(0,20,1500,560); BL=(200,0,1300,396); M10=(525,190,975,352); M30=(660,250,840,315)
ROWS=[[('Dzień, z tyłu, 4,6 m','tyl-13',C),('Dzień, od przodu skosem','przod-13',C)],[('Dzień, z boku','bok-13',C),('Dzień, z bliska (1,75 m)','blisko-13',(0,0,1500,540))],[('Chód','chod-13',C),('Bieg','bieg-13',C)],[('Siad','siad-13',C),('Kucanie','kuca-13',C)],[('Leży po upadku','pada-13',C),('Tłum: 24 postacie, godz. 14','tlum-14',C)],[('Noc, z tyłu','tyl-22',C),('Noc, od przodu skosem','przod-22',C)],[('Noc, z boku','bok-22',C),('Noc, z bliska','blisko-22',(0,0,1500,540))],[('Noc, chód','chod-22',C),('10 m, noc (wycinek powiększony)','m10-22',M10)],[('10 m, dzień (wycinek powiększony)','m10-13',M10),('30 m, dzień (wycinek powiększony)','m30-13',M30)]]
czesci=[]
def pas(t,s=26,h=44,kol='#111',tlo='#fafafa'):
    i=Image.new('RGB',(4*W,h),tlo); ImageDraw.Draw(i).text((10,(h-s)//2-2),t,font=F(s),fill=kol); return i
czesci.append(pas('Plecak z generatora w grze. U góry wzór przyjęty 28.12, niżej kadry z samej gry: przed (lewa) i po (prawa).',30,54))
w=Image.new('RGB',(4*W,0))
a=Image.open(K+'1-plecak.png').convert('RGB'); b=Image.open(K+'1-plecak-dorosly.png').convert('RGB')
cr=lambda i:i.crop((0,716,1984,1340)).resize((1600,503),Image.LANCZOS)
w=Image.new('RGB',(4*W,503)); w.paste(cr(a),(0,0)); w.paste(cr(b),(1600,0)); czesci.append(w)
def rzad(p):
    ims=[]
    for t,n,c in p: ims+=[(t+': PRZED',kadr('przed',n,c)),(t+': PO',kadr('po',n,c))]
    h=max(i.height for _,i in ims); r=Image.new('RGB',(4*W,h+34),'#fafafa'); d=ImageDraw.Draw(r)
    for k,(t,i) in enumerate(ims): d.text((k*W+8,6),t,font=F(19),fill='#111'); r.paste(i,(k*W,34)); d.line((k*W,0,k*W,h+34),fill='#fafafa',width=4)
    return r
czesci+=[rzad(p) for p in ROWS]
ims=[('look=full, z tyłu',kadr('full','tyl-13',C)),('look=full, od przodu',kadr('full','przod-13',C)),('quality=low, z tyłu',kadr('low','tyl-13',C)),('tekstury=ktx2, z bliska',kadr('ktx','blisko-13',(0,0,1500,540)))]
r=Image.new('RGB',(4*W,ims[0][1].height+34),'#fafafa'); d=ImageDraw.Draw(r)
for k,(t,i) in enumerate(ims): d.text((k*W+8,6),t+': PO',font=F(19),fill='#111'); r.paste(i,(k*W,34))
czesci.append(r)
o=Image.new('RGB',(4*W,sum(i.height for i in czesci)),'#fafafa'); y=0
for i in czesci: o.paste(i,(0,y)); y+=i.height
o.save(P+'ark1.png',optimize=True); print(o.size)

from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/'
f=ImageFont.load_default(20)
R=[('sekiA','Seki: pistolet, ostrze, karabin'),('sekiB','Seki: pistolet, palka, strzelba'),('ludzie','policjant/straznik Tessen, Kagami, Hebi z pm'),('gang','Hebi: pistolet, palka'),('ruch','bieg, kucanie'),('auto','siad w aucie (bez auta)')]
W=795; rows=[]
for n,t in R:
    a,b=[Image.open(f'{d}shots/{k}/{n}.png').convert('RGB') for k in('przed','po')]
    h=round(a.height*W/a.width); r=Image.new('RGB',(1600,h+28),(20,20,24)); g=ImageDraw.Draw(r)
    r.paste(a.resize((W,h),Image.LANCZOS),(0,28)); r.paste(b.resize((W,h),Image.LANCZOS),(805,28))
    g.text((6,2),'PRZED  '+t,font=f,fill='white'); g.text((811,2),'PO  '+t,font=f,fill='white'); rows.append(r)
o=Image.new('RGB',(1600,sum(r.height for r in rows))); y=0
for r in rows: o.paste(r,(0,y)); y+=r.height
o.save(d+'ark1.png'); print(o.size)

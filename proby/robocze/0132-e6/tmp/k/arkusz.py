from PIL import Image,ImageDraw,ImageFont
T='/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/'; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); W=1590
rows=[('wzór (karta)','wzor.png'),('przyjęty','r2/fin-a.png'),('po poprawkach','r2/kon-a.png'),('przyjęty','r2/fin-b.png'),('po poprawkach','r2/kon-b.png'),('miny, przyjęte','r2/miny/miny.png'),('miny, po poprawkach','k/miny-m5/miny.png')]
im=[]
for n,f in rows:
    a=Image.open(T+f).convert('RGB'); a=a.resize((W,a.height*W//a.width)) if a.width>=W or 'miny' in f else a
    if n.startswith('wz'): a.thumbnail((W,700))
    im.append((n,a))
for k in ('k06','k12','k3','k10'):
    p=[Image.open(T+f).convert('RGB').resize((W//2,W//2*3//4)) for f in (f'r2/kl-e6-{k}.png',f'k/kl-m5-{k}.png')]
    a=Image.new('RGB',(W,p[0].height)); a.paste(p[0],(0,0)); a.paste(p[1],(W//2,0)); im.append((f'klinika {k}: po lewej przyjęty, po prawej po poprawkach',a))
o=Image.new('RGB',(W,sum(a.height+30 for _,a in im)),(20,20,24)); d=ImageDraw.Draw(o); y=0
for n,a in im: d.text((8,y+3),n,font=F,fill=(255,255,255)); o.paste(a,(0,y+30)); y+=a.height+30
o.save('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/ark-koniec.png'); print(o.size)

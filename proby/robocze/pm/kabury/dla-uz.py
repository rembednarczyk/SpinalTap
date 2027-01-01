from PIL import Image, ImageDraw, ImageFont
d='/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/shots/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); W=1800; rows=[]
def lab(t):
    r=Image.new('RGB',(W,44),(20,20,26)); ImageDraw.Draw(r).text((12,7),t,font=f,fill='white'); rows.append(r)
def put(p,box=None):
    a=Image.open(d+p+'.png').convert('RGB')
    if box: a=a.crop(tuple(round(v*s) for v,s in zip(box,(a.width,a.height)*2)))
    rows.append(a.resize((W,round(a.height*W/a.width)),Image.LANCZOS))
for n,t in [('sekiA','Seki: pistolet, ostrze i karabin'),('sekiB','Seki: pistolet, pałka i strzelba')]:
    lab(t+' | DZIŚ W GRZE'); put('przed/'+n); lab(t+' | PO ZMIANIE'); put('k3/'+n)
lab('Strażnik Tessen, Kagami i Hebi | DZIŚ W GRZE'); put('przed/ludzie'); lab('Strażnik Tessen, Kagami i Hebi | PO ZMIANIE'); put('k4a/ludzie')
lab('Z bliska: pusta kabura, pas, pochwa na ostrze pod karabinem'); put('k3/lupa2')
im=Image.new('RGB',(W,sum(r.height for r in rows))); y=0
for r in rows: im.paste(r,(0,y)); y+=r.height
im.save('/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/kabury-przed-po.jpg',quality=90); print(im.size)
im.thumbnail((1100,2600)); im.save('/tmp/claude-0/s/999399459739/scratchpad/pm/_k.jpg',quality=88)

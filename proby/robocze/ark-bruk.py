from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'; P=S+'pm/p1d2b/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
def sheet(out,parts):
    W=1280; ims=[]
    for t,p in parts:
        i=Image.open(p).convert('RGB'); ims.append((t,i.resize((W,round(i.height*W/i.width)),Image.LANCZOS)))
    im=Image.new('RGB',(W,sum(i.height+40 for _,i in ims)),(18,18,20)); d=ImageDraw.Draw(im); y=0
    for t,i in ims:
        d.text((12,y+7),t,font=f,fill=(235,235,235)); im.paste(i,(0,y+40)); y+=i.height+40
    im.save(S+out,quality=91)
def four(k,wz,n,out): sheet(out,[(n,wz),('Gra przed zmianą',P+f'przed/full/{k}.png'),('Gra po zmianie, bez farby',P+f'po3/full/{k}.png'),('Gra po zmianie, z farbą',P+f'po3/farba/{k}.png')])
four('zdobienia-22',S+'wizja/shots/mrok/klinika-szkic-mrok1.png','Szkic „mrok 1”','bruk-klinika.jpg')
four('mega-22',S+'wizja/shots/mrok/deptak-szkic-mrok1.png','Szkic „mrok 1”','bruk-deptak.jpg')
sheet('bruk-koi.jpg',[('Wizja „pełna moc”',S+'wizja/shots/pelna-moc-prog.png'),('Plac przed NEON KOI: przed zmianą',P+'przed/full/koi-22.png'),('Plac przed NEON KOI: po zmianie',P+'po3/full/koi-22.png'),('RAMEN i KLINIKA z bliska: przed zmianą',P+'przed/full/klin-22.png'),('RAMEN i KLINIKA z bliska: po zmianie',P+'po3/full/klin-22.png')])

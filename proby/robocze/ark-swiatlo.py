from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'; P=S+'pm/p1d2a/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
def sheet(k,out,wz,name):
    parts=[(name,wz),('Gra przed zmianą',P+f'przed/full/{k}.png'),('Gra po zmianie, bez farby',P+f'po/full/{k}.png'),('Gra po zmianie, z farbą',P+f'po/farba/{k}.png')]
    W=1280; ims=[]
    for t,p in parts:
        i=Image.open(p).convert('RGB'); print(k,t,i.size); ims.append((t,i.resize((W,round(i.height*W/i.width)),Image.LANCZOS)))
    im=Image.new('RGB',(W,sum(i.height+40 for _,i in ims)),(18,18,20)); d=ImageDraw.Draw(im); y=0
    for t,i in ims:
        d.text((12,y+7),t,font=f,fill=(235,235,235)); im.paste(i,(0,y+40)); y+=i.height+40
    im.save(out,quality=91)
sheet('zdobienia-22',S+'swiatlo-klinika.jpg',S+'wizja/shots/mrok/klinika-szkic-mrok1.png','Szkic „mrok 1”')
sheet('mega-22',S+'swiatlo-deptak.jpg',S+'wizja/shots/mrok/deptak-szkic-mrok1.png','Szkic „mrok 1”')
sheet('prog-22',S+'swiatlo-koi.jpg',S+'wizja/shots/pelna-moc-prog.png','Wizja „pełna moc”')

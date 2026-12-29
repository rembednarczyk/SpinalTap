from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3b/';W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
rows=[]
def row(cells,w):
    h=w*9//16;s=Image.new('RGB',(1920,h+30),(16,16,20));d=ImageDraw.Draw(s)
    for i,(t,f) in enumerate(cells):
        s.paste(Image.open(f).convert('RGB').resize((w-6,h),Image.LANCZOS),(i*w+3,30));d.text((i*w+8,4),t,font=F,fill=(235,235,235))
    rows.append(s)
c=P+'ci2/'
for k in('dachy','mega','zdobienia','prog'): row([(k+' · wzór',W+k+'.png'),('przed',c+f'przed/{k}.png'),('po',c+f'po/{k}.png')],640)
for k,t in(('polnoc-dach','widok z dachu na północ, 22:00'),('dach','widok z dachu na Neon Koi, 22:00'),('zbior4','zbiorniki z 4,5 m'),('jarz4','bok Jarzma z 5 m'),('akw4','Akwedukt z 5 m'),('d50','z 50 m'),('dzien-polnoc-dach','13:00, północ'),('dzien-dach','13:00, Neon Koi'),('dzien-zbior4','13:00, zbiorniki z 4,5 m'),('dzien-jarz4','13:00, bok Jarzma z 5 m'),('tel-polnoc','telefon (quality=low)'),('full-polnoc','samo ?look=full (bez elewacje)')):
    row([(t+' · przed',c+f'przed/{k}.png'),('po',c+f'po/{k}.png')],960)
s=Image.new('RGB',(1920,sum(r.height for r in rows)));y=0
for r in rows: s.paste(r,(0,y));y+=r.height
s.save(P+'ark1.png');print(s.size)
for n,(a,b) in {'m1':(0,4),'m2':(4,16)}.items():
    q=rows[a:b]; m=Image.new('RGB',(1920,sum(r.height for r in q)));y=0
    for r in q: m.paste(r,(0,y));y+=r.height
    m.resize((1000 if n=='m1' else 760,round(m.height*(1000 if n=='m1' else 760)/1920)),Image.LANCZOS).save(P+f'ark1-{n}.png')

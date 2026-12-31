from PIL import Image, ImageDraw, ImageFont
F='/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
R=[('zdobienia','zdobienia, 22:00, deszcz','zdobienia'),('prog','prog','prog'),('mega','mega','mega'),('klinika','klinika',None),('koi','koi (własna kamera)',None),('ulica-wsch','ulica na wschód',None),('ulica-zach','ulica na zachód',None),('plaster','24H na SIEĆ PLASTER, na wprost',None),('zach297','kurtyny, widok na zachód z x 297',None),('dzien-ulica-wsch','dzień 13:00, ulica na wschód',None),('tel-mega','telefon (low), mega','mega'),('tel-prog','telefon (low), prog','prog'),('tel-ulica-wsch','telefon (low), ulica na wschód',None),('full-mega','samo look=full, mega','mega'),('full-ulica-wsch','samo look=full, ulica na wschód',None)]
w,h,t=530,298,24; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
o=Image.new('RGB',(3*w,len(R)*(h+t)),'#181820'); d=ImageDraw.Draw(o)
for i,(n,p,v) in enumerate(R):
    y=i*(h+t)
    for j,(k,q) in enumerate([('wzór',V+v+'.png' if v else None),('przyjęty',F+f'ci5/przed/{n}.png'),('po poprawkach',F+f'ci5/po/{n}.png')]):
        d.text((j*w+6,y+3),f'{k}: {p}',fill='white',font=f)
        if q: o.paste(Image.open(q).convert('RGB').resize((w,h),Image.LANCZOS),(j*w,y+t))
        else: d.text((j*w+150,y+t+h//2),'wizja nie ma tego kadru',fill='#888',font=f)
o.save(F+'ark-koniec.png')
# kontrola: wycinki 1:1 przyjęty | po
W=Image.open(F+'ci5/po/mega.png').width/1600
J=[('mega',(130,330,700,560)),('prog',(700,440,1000,560)),('zach297',(500,250,1100,470)),('plaster',(560,0,1060,300)),('koi',(300,250,1200,560)),('tel-prog',(650,440,1000,580)),('ulica-zach',(0,150,1600,600))]
c=Image.new('RGB',(1500,1750)); y=0
for n,b in J:
    H=int(750*(b[3]-b[1])/(b[2]-b[0])); 
    if n=='plaster': H=260
    for j,k in enumerate(('przed','po')):
        im=Image.open(F+f'ci5/{k}/{n}.png').convert('RGB').crop(tuple(int(q*W) for q in b)); s=min(750/im.width,H/im.height); c.paste(im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS),(j*750,y))
    y+=H+4
print(y); c.crop((0,0,1500,min(y,1750))).save(F+'k-koniec.png')

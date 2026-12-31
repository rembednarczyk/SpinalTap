from PIL import Image, ImageDraw, ImageFont
F='/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
R=[('zdobienia','zdobienia, 22:00, deszcz','zdobienia'),('prog','prog','prog'),('mega','mega','mega'),('klinika','klinika',None),('koi','koi (nowa kamera)',None),('ulica-wsch','ulica na wschód',None),('ulica-zach','ulica na zachód',None),
('dzien-zdobienia','dzień 13:00, zdobienia',None),('dzien-ulica-wsch','dzień 13:00, ulica na wschód',None),('tel-mega','telefon (low), mega','mega'),('tel-prog','telefon (low), prog','prog'),('tel-ulica-wsch','telefon (low), ulica na wschód',None),('tel-koi','telefon (low), koi',None),('full-mega','samo look=full, mega','mega'),('full-ulica-wsch','samo look=full, ulica na wschód',None)]
w,h,t=530,298,24; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
o=Image.new('RGB',(3*w,len(R)*(h+t)),'#181820'); d=ImageDraw.Draw(o)
for i,(n,p,v) in enumerate(R):
    y=i*(h+t)
    for j,(k,q) in enumerate([('wzór',V+v+'.png' if v else None),('przed',F+f'ci1/przed/{n}.png'),('po',F+f'ark2-po/{n}.png')]):
        d.text((j*w+6,y+3),f'{k}: {p}',fill='white',font=f)
        if q: o.paste(Image.open(q).convert('RGB').resize((w,h),Image.LANCZOS),(j*w,y+t))
        else: d.text((j*w+150,y+t+h//2),'wizja nie ma tego kadru',fill='#888',font=f)
o.save(F+'ark2.png')

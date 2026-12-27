from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/';P=S+'pm/p1d2b/';M=S+'wizja/shots/mrok/';V=S+'wizja/shots/pelna-moc-'
W,H,T=800,450,30
R=[('klinika, look=full (wzór: szkic mrok 1)',M+'klinika-szkic-mrok1.png','full/zdobienia-22'),
('deptak, look=full (wzór: szkic mrok 1)',M+'deptak-szkic-mrok1.png','full/mega-22'),
('mega, look=full (wzór: pełna moc)',V+'mega.png','full/mega-22'),
('zdobienia, look=full (wzór: pełna moc)',V+'zdobienia.png','full/zdobienia-22'),
('zdobienia, look=full,elewacje',V+'zdobienia.png','elew/zdobienia-22'),
('prog, look=full',V+'prog.png','full/prog-22'),
('dachy, look=full',V+'dachy.png','full/dachy-22'),
('klinika, look=full,farba',M+'klinika-szkic-mrok1.png','farba/zdobienia-22'),
('deptak, look=full,farba',M+'deptak-szkic-mrok1.png','farba/mega-22'),
('deptak w dzień 13:00, look=full (bez wzoru)',None,'full/mega-13'),
('klinika, look=full, telefon (quality=low)',M+'klinika-szkic-mrok1.png','low/zdobienia-22'),
('deptak, look=full, telefon (quality=low)',M+'deptak-szkic-mrok1.png','low/mega-22'),
('KLINIKA i RAMEN z bliska, look=full (kadr oceny, bez wzoru)',None,'full/klin-22'),('NEON KOI z bliska, look=full (kadr oceny, bez wzoru)',None,'full/koi-22'),('klinika w dzień 13:00, look=full (bez wzoru)',None,'full/zdobienia-13')]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
o=Image.new('RGB',(3*W,len(R)*(H+T)),(24,24,27));d=ImageDraw.Draw(o)
sha,sp=(open(P+f'dist-{x}.sha').read()[:9] for x in('po','przed'))
for i,(n,w,k) in enumerate(R):
    y=i*(H+T)
    for c,(t,p) in enumerate((('WZÓR   '+n,w),(f'PRZED ({sp})',P+f'przed/{k}.png'),(f'PO ({sha})',P+f'po3/{k}.png'))):
        d.text((c*W+8,y+4),t,font=f,fill=(255,255,255))
        if p: o.paste(Image.open(p).convert('RGB').resize((W,H),1),(c*W,y+T))
o.save(P+'ark3.png');print(o.size)
for j in range(0,len(R),4): o.crop((0,j*(H+T),3*W,min(len(R),j+4)*(H+T))).resize((1800,(min(len(R),j+4)-j)*360)).save(P+f'podglad3-ark{j//4}.jpg',quality=85)

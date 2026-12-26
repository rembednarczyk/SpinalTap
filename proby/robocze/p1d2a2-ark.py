import os
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/';P=S+'pm/p1d2a/';M=S+'wizja/shots/mrok/';V=S+'wizja/shots/pelna-moc-'
W,H,T=800,450,30
R=[('klinika (kamera zdobienia; wzór: szkic mrok 1), bez farby',M+'klinika-szkic-mrok1.png','full/zdobienia-22'),('klinika, z farbą',M+'klinika-szkic-mrok1.png','farba/zdobienia-22'),
('deptak (kamera mega; wzór: szkic mrok 1), bez farby',M+'deptak-szkic-mrok1.png','full/mega-22'),('deptak, z farbą',M+'deptak-szkic-mrok1.png','farba/mega-22'),
('zdobienia (wzór: pełna moc), bez farby',V+'zdobienia.png','full/zdobienia-22'),('zdobienia (wzór: pełna moc), z farbą',V+'zdobienia.png','farba/zdobienia-22'),
('zdobienia, look=full,elewacje',V+'zdobienia.png','elew/zdobienia-22'),
('prog, bez farby',V+'prog.png','full/prog-22'),('prog, z farbą',V+'prog.png','farba/prog-22'),('dachy, bez farby',V+'dachy.png','full/dachy-22'),('dachy, z farbą',V+'dachy.png','farba/dachy-22'),
('deptak w dzień 13:00 (bez wzoru), bez farby',None,'full/mega-13'),('deptak w dzień 13:00, z farbą',None,'farba/mega-13')]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
o=Image.new('RGB',(3*W,len(R)*(H+T)),(24,24,27));d=ImageDraw.Draw(o)
sha=open(P+'dist-po.sha').read()[:9]
for i,(n,w,k) in enumerate(R):
    y=i*(H+T)
    for c,(t,p) in enumerate((('WZÓR   '+n,w),('PRZED (104d7249a)',P+f'przed/{k}.png'),(f'PO ({sha})',P+f'po/{k}.png'))):
        d.text((c*W+8,y+4),t,font=f,fill=(255,255,255))
        if p: o.paste(Image.open(p).convert('RGB').resize((W,H),1),(c*W,y+T))
o.save(P+'ark2.png');print(o.size)

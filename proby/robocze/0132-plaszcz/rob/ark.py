from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'; W,H=254,384
F=ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}','DejaVu Sans'],text=True),17) if (subprocess:=__import__('subprocess')) else None
A=[(f'{n:02d}-{w}',k) for w in (0,1) for n,k in ((2,24),(3,24),(8,60),(9,60))]
B=[[(f'{n:02d}-{w}',k) for n,k in ((0,40),(1,40),(4,9),(5,9),(5,14),(6,24),(7,24),(11,70))] for w in (0,1)]
NAME=['stanie','chód','bieg','zwrot','siad','kucanie']; rows=[('przed (bez płaszcza)','klatki0',A),('po, silnik gry','klatki',A),('wzór (Blender)','klatki-w',A)]
for b in B: rows+=[('po, silnik gry','klatki',b),('wzór (Blender)','klatki-w',b)]
im=Image.new('RGB',(W*8,(H+4)*7),'white'); d=ImageDraw.Draw(im)
for r,(t,b,c) in enumerate(rows):
    for i,(s,k) in enumerate(c):
        im.paste(Image.open(f'{O}{b}/{s}/{k:04d}.jpg').resize((W,H)),(W*i,(H+4)*r)); n=int(s[:2])
        x=f'{NAME[n//2]}, {"bok" if n%2 else "przód"}'; y=(H+4)*r; d.rectangle((W*i,y,W*i+10+d.textlength(x,F),y+24),fill='black'); d.text((W*i+5,y+2),x,'white',F)
    y=(H+4)*r+H-24; x=t; d.rectangle((0,y,10+d.textlength(x,F),y+24),fill='black'); d.text((5,y+2),x,'white',F)
im.save(O+'../ark1.png')

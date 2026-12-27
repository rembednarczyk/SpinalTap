import subprocess
from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'; W,H=254,384
F=ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}','DejaVu Sans'],text=True),17)
S=((0,40),(3,24),(4,15),(5,49),(6,26),(7,29),(6,36),(7,60)),((8,60),(9,60),(8,90),(9,100),(10,70),(11,70),(9,104),(7,33))
NAME=['stanie','chód','bieg','zwrot','siad','kucanie']; rows=[(t,b,[(f'{n:02d}-{w}',k) for n,k in s]) for w in (0,1) for s in S for t,b in (('przed','klatki2'),('po','klatki3'),('wzór (Blender)','klatki-w9'))]
im=Image.new('RGB',(W*8,(H+4)*12),'white'); d=ImageDraw.Draw(im)
for r,(t,b,c) in enumerate(rows):
    y=(H+4)*r
    for i,(s,k) in enumerate(c):
        im.paste(Image.open(f'{O}{b}/{s}/{k:04d}.jpg').resize((W,H)),(W*i,y)); n=int(s[:2])
        x=f'{NAME[n//2]}, {"bok" if n%2 else "przód"}, kl. {k}'; d.rectangle((W*i,y,W*i+10+d.textlength(x,F),y+24),fill='black'); d.text((W*i+5,y+2),x,'white',F)
    z=y+H-24; d.rectangle((0,z,10+d.textlength(t,F),z+24),fill='black' if t!='po' else 'darkgreen'); d.text((5,z+2),t,'white',F)
im.save(O+'../ark3.png')

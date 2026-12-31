# pas3.py out.jpg szer ujecie-kolumna:a,b,c ... : po wierszu na ujęcie
import sys
from PIL import Image, ImageDraw
O='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/klatki2/'
W=int(sys.argv[2]); rows=[a.split(':') for a in sys.argv[3:]]; H=int(W*560/480)
n=max(len(r[1].split(',')) for r in rows); S=Image.new('RGB',(W*n,H*len(rows))); d=ImageDraw.Draw(S)
for r,(u,l) in enumerate(rows):
    for c,i in enumerate(l.split(',')):
        im=Image.open(f'{O}{u}/{int(i):04d}.jpg'); im=im.crop((80,130,560,690)).resize((W,H),Image.LANCZOS); S.paste(im,(W*c,H*r)); d.text((W*c+4,H*r+4),f'{u} {i}',fill='yellow')
S.save(sys.argv[1],quality=90)

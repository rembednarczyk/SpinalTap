import sys,glob
from PIL import Image,ImageDraw
D=sys.argv[1]
rows=['asian-male-young','asian-male-old','asian-female-young','asian-female-old']
W=Image.new('RGB',(4*300,3*360+22),'white');d=ImageDraw.Draw(W)
for i,r in enumerate(rows):
    d.text((i*300+5,5),r,fill='black')
    for j,v in enumerate(('przod','skos','bok')): W.paste(Image.open(f'{D}/mh/{r}_{v}.png').convert('RGB'),(i*300,22+j*360))
W.save(D+'/mh-cc0-wiek.png')

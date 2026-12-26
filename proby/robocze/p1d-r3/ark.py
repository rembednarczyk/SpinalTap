import sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'; W,H=880,495; v=sys.argv[1]; O=S+f'p1d-r3/out/{v}'; P=S+'ocena-p1d1-r2/przed/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
rows=[[(S+f'wizja/shots/pelna-moc-{n}.png','wizja: '+n),(P+f'{n}-22.png','przed (P1b)'),(f'{O}-{n}.png','po')] for n in ('zdobienia','prog','mega','dachy')]
rows+=[[None,(P+'m0.png','przed: klinika i Seki'),(f'{O}-m0.png','po')],[None,(P+'rynek.png','przed: Rynek'),(f'{O}-rynek.png','po')],[None,(S+'p1d-r2/out/p0-kowalska.png','przed: Kowalska'),(f'{O}-kowalska.png','po')]]
rows+=[[None,(P+f'{n}-13.png','przed: dzień '+n),(f'{O}d-{n}.png','po')] for n in ('zdobienia','mega')]
im=Image.new('RGB',(3*W,len(rows)*H),(20,18,28)); d=ImageDraw.Draw(im)
for r,row in enumerate(rows):
    for c,x in enumerate(row):
        if not x: continue
        im.paste(Image.open(x[0]).convert('RGB').resize((W,H),Image.LANCZOS),(c*W,r*H)); d.rectangle((c*W,r*H,c*W+14+13.6*len(x[1]),r*H+30),fill=(0,0,0)); d.text((c*W+7,r*H+3),x[1],font=f,fill=(255,255,255))
im.save(S+'pm/p1d/farba/ark.png')

from PIL import Image, ImageDraw, ImageFont
import os
S='/tmp/claude-0/s/999399459739/scratchpad/'; W,H=880,495
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
rows=[[(S+f'wizja/shots/pelna-moc-{n}.png','wizja: '+n),(S+f'pm/wspolne/f2a2439/noc/{n}-22.png','przed'),(f'out/r7-{n}.png','po')] for n in ('zdobienia','prog','mega','dachy')]
rows+=[[None,('out/p0-m0.png','przed: klinika i Seki'),('out/r7-m0.png','po')],[None,('out/p0-rynek.png','przed: Rynek'),('out/r7-rynek.png','po')],[None,('out/p0-kowalska.png','przed: Kowalska'),('out/r7-kowalska.png','po')]]
rows+=[[None,(S+f'pm/wspolne/f2a2439/dzien/{n}-13.png','przed: dzień '+n),(f'out/d7-{n}.png','po')] for n in ('zdobienia','mega')]
rows+=[[None,('out/postacie-tpp.png','pistolet zza ramienia'),('out/postacie-fpp.png','pistolet FPP')]]
for n,k in (('b-ulica','tpp'),('c-fpp','fpp')):
    if os.path.exists(f'v3/out/{n}.png'): Image.open(f'v3/out/{n}.png').save(f'out/postacie-{k}.png')
im=Image.new('RGB',(3*W,len(rows)*H),(20,18,28)); d=ImageDraw.Draw(im)
for r,row in enumerate(rows):
    for c,x in enumerate(row):
        if not x: continue
        im.paste(Image.open(x[0]).convert('RGB').resize((W,H),Image.LANCZOS),(c*W,r*H)); d.rectangle((c*W,r*H,c*W+14+13.6*len(x[1]),r*H+30),fill=(0,0,0)); d.text((c*W+7,r*H+3),x[1],font=f,fill=(255,255,255))
im.save(S+'pm/p1d/farba/ark.png')

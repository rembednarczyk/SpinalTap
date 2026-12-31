from PIL import Image
F='/tmp/claude-0/s/999399459739/scratchpad/'
P=F+'pm/fszyldy/ci1/'
items=[(F+'wizja/shots/pelna-moc-mega.png',(540,380,960,620)),(P+'przed/mega.png',(540,380,960,620)),(P+'po/mega.png',(540,380,960,620)),
(P+'po/tel-mega.png',(540,380,960,620)),(P+'przed/tel-mega.png',(540,380,960,620)),(P+'po/full-mega.png',(400,300,1120,620)),
(P+'po/prog.png',(300,250,860,560)),(P+'po/ulica-wsch.png',(0,340,420,620)),(P+'po/tel-ulica-wsch.png',(0,340,420,620)),
(P+'po/dzien-ulica-wsch.png',(0,340,420,620)),(P+'po/tel-mega.png',(860,80,1280,320)),(P+'po/klinika.png',(120,120,440,620))]
o=Image.new('RGB',(1590,4*330))
for i,(f,b) in enumerate(items):
    c=Image.open(f).convert('RGB').crop(b); s=min(526/c.width,326/c.height); c=c.resize((int(c.width*s),int(c.height*s)),Image.LANCZOS)
    o.paste(c,(i%3*530,i//3*330))
o.save(F+'pm/fszyldy-ocena/k1.png')
z=F+'pm/fszyldy/'
o=Image.new('RGB',(1600,4*450))
for i,n in enumerate(['zb288','zb300','zb336','plotek']):
    for j,d in enumerate(['zb','zbl']): o.paste(Image.open(z+f'{d}/{n}-22.png').convert('RGB').resize((800,450)),(j*800,i*450))
o.save(F+'pm/fszyldy-ocena/k2.png')

import sys
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/';d=sys.argv[1]
o=Image.new('RGB',(1500,1230))
for i,(p,b) in enumerate(((d+'/prog.png',(340,200,840,610)),(S+'wizja/shots/pelna-moc-prog.png',(340,200,840,610)),(d+'/mega.png',(840,140,1280,610)),(S+'wizja/shots/mrok/deptak-szkic-mrok1.png',(840,140,1280,610)),(d+'/mega.png',(0,260,440,630)),(d+'/zdobienia.png',(280,140,780,550)))):
  a=Image.open(p).convert('RGB').resize((1280,720)).crop(b).resize((750,410)); o.paste(a,(i%2*750,i//2*410))
o.save(S+'p1d2a3-c.png')

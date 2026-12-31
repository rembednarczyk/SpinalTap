import sys
from PIL import Image
d,g,out=sys.argv[1:4]
V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
def c(p,b,w=1280):
    i=Image.open(p).convert('RGB'); i=i.resize((1280,720),Image.LANCZOS) if i.width!=1280 else i
    return i.crop(b)
o=Image.new('RGB',(1600,1900)); 
J=[(V+'mega.png',(540,300,1080,600)),(f'{d}/mega-{g}.png',(540,300,1080,600)),(V+'zdobienia.png',(0,280,500,560)),(f'{d}/zdobienia-{g}.png',(280,280,780,560)),(f'{d}/koi-{g}.png',(380,240,880,440)),(f'{d}/prog-{g}.png',(300,340,860,560)),(f'{d}/klinika-{g}.png',(100,100,400,640)),(f'{d}/mega-{g}.png',(280,260,700,560))]
for i,(p,b) in enumerate(J):
    try: q=c(p,b)
    except FileNotFoundError: continue
    s=min(798/q.width,472/q.height); o.paste(q.resize((int(q.width*s),int(q.height*s)),Image.LANCZOS),(i%2*800,i//2*475))
o.save(out)

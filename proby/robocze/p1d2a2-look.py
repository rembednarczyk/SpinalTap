# p1d2a2-look.py <out> <nr...>  : wzór | poprzedni | kolejne podglądy
import sys,os
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/';o=sys.argv[1];ds=sys.argv[2:]
K=[('setka',S+'ocena_p1d2a/setka.png'),('ulica',S+'ocena_p1d2a/ulica.png'),('zdobienia',S+'wizja/shots/mrok/klinika-szkic-mrok1.png'),('mega',S+'wizja/shots/mrok/deptak-szkic-mrok1.png'),('prog',S+'wizja/shots/pelna-moc-prog.png'),('dachy',S+'wizja/shots/pelna-moc-dachy.png')]
W,H=960,540
im=Image.new('RGB',(W*(1+len(ds)),H*len(K)))
for r,(k,w) in enumerate(K):
    for c,p in enumerate([w]+[next((q for q in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(q)),None) for d in ds]):
        if p: im.paste(Image.open(p).convert('RGB').resize((W,H),1),(c*W,r*H))
im.save(o)

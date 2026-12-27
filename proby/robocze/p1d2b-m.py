import sys,os,runpy,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
def L(p): return np.asarray(Image.open(p).convert('RGB').resize((1280,720),3)).astype(float)/255@[.2126,.7152,.0722]
def u(p): l=L(p); return f'{100*(l<.12).mean():.0f}% (dół 0,3: {100*(l[504:]<.12).mean():.0f}%, med dołu {np.median(l[504:]):.3f})'
print('cień szkic klinika',u(S+'wizja/shots/mrok/klinika-szkic-mrok1.png'),'deptak',u(S+'wizja/shots/mrok/deptak-szkic-mrok1.png'))
for d in sys.argv[1:]:
    for k in('zdobienia','mega'):
        q=next((x for x in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(x)),None)
        if q: print('cień',d[-12:],k,u(q))
sys.argv=[S+'p1d2a3-pola.py']+sys.argv[1:]; runpy.run_path(S+'p1d2a3-pola.py')

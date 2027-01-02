# ruch.py <katalogi>: chwilowe skoki jasności w dolnej połowie (piksel różny od obu sąsiednich klatek w tę samą stronę o > próg) i reszta po odjęciu obrotu
import sys,numpy as np
from PIL import Image
L='/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/'
for d in sys.argv[1:]:
    for c in('marsz','obrot'):
        try: F=np.stack([np.asarray(Image.open(f'{L}{d}/{c}-{i:02d}.png').convert('L')).astype(float)[180:] for i in range(18,36)])
        except FileNotFoundError: continue
        a,b=F[1:-1]-F[:-2],F[1:-1]-F[2:];m=np.where(a*b>0,np.minimum(abs(a),abs(b)),0)
        print(d,c,' '.join(f'>{t}: {100*(m>t).mean():.2f} %' for t in(8,12,16,20)))

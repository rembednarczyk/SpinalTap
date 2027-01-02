"""Cztery widoki jak orto.png, policzone w numpy ze stan.pkl (światło arkusza z wybranej strony). sim.py <nazwa> [strony np. ++++]"""
import sys;AA=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
from see import *
import os,zloz
s=zloz.K*1.04;H=Image.open('/root/wzor-seki/e14a2/orto-r3/orto.png').height;bot=-.05/1.04;half=H/2/s
out=[]
ways=AA[1] if len(AA)>1 else '++++'
for V,w in zip((0,45,90,180),ways): out.append(draw(-V,(0,bot+half,0),half,(640,H),way=1 if w=='+' else -1))
os.makedirs(zloz.W+'orto-'+AA[0],exist_ok=True);Image.fromarray(np.hstack(out)).save(zloz.W+f'orto-{AA[0]}/orto.png');print(H)

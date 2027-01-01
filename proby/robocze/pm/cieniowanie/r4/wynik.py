import glob,sys,numpy as np
from PIL import Image
sys.path.insert(0,'.')
from miara4 import glowa,neon,usta_okno,czern,skup
D=sys.argv[1] if len(sys.argv)>1 else 'z5/w'
L=lambda p: np.array(Image.open(p).convert('RGB')).astype(int)
print('USTA największe skupisko czerni (suma<60) / razem')
for q in('high','low'):
  for v in('r3','r4'):
    for c in('seki','kaito','przech','ganger','policjant'):
        o=[]
        for sc,d in(('cien',13),('cien',15),('cien',20),('cien',30),('kat',15)):
            try: p=f'{D}/{v}-{q}-{sc}-g-{c}-{d}.png'; K,us,m=glowa(p); R=L(p)
            except Exception: o.append(f'{sc}{d}: -'); continue
            x0,y0,x1,y1=[max(0,a) for a in usta_okno(K,us,m)]; B=czern(R[y0:y1,x0:x1])&np.isin(K[y0:y1,x0:x1],(1,2)); s=skup(B); o.append(f'{sc}{d}: {s[0] if s else 0}/{B.sum()}')
        print(q,v,c,'  '.join(o))
print('NEON')
for q in('high','low'):
  for v in('r3','r4'):
    for c in('seki','kaito','przech','ganger','policjant','mori'):
        try: p=f'{D}/{v}-{q}-kat-g-{c}-15.png'; K,us,m=glowa(p)
        except Exception: continue
        n=neon(K,L(p)); print(q,v,c,{k:(float(x) if not isinstance(x,str) else x) for k,x in n.items() if k!='twarz px'})

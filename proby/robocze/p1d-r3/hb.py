import numpy as np
from PIL import Image
W='../wizja/shots/pelna-moc-%s.png'
def lin(a): return a**2.2
for k in ['zdobienia','prog','mega']:
  for n,p in (('wizja',W%k),('przed',f'przed/{k}-22.png'),('po',f'../p1d-r3/out/f-{k}.png')):
    a=np.asarray(Image.open(p).convert('RGB'))/255.; l=a@np.array([.2126,.7152,.0722])
    r=[]
    for lo,hi in ((.02,.06),(.06,.12),(.12,.25),(.25,.45),(.45,1.1)):
        m=(l>=lo)&(l<hi); c=a[m].mean(0); r.append('%4.1f%% R/B %.2f G/B %.2f'%(100*m.mean(),c[0]/c[2],c[1]/c[2]))
    print(k,n,' | '.join(r))

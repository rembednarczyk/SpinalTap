from sim import *
from scipy.ndimage import maximum_filter, uniform_filter
dil=lambda m,k: maximum_filter(m,k)
PRZ={'zdobienia','prog','mega','dachy'}
import sys
for n in ['zdobienia','prog','mega','m0']:
    i,o=load('out/r3-'+n); i1,_=load('out/r1-'+n)
    a=o[...,:3]/255.; b=i[...,:3]/255.; al=i[...,3]
    fig=(al>=219)&(al<=227); cl=fig|(al==253)|(al==0)
    d=np.abs(i[...,:3].astype(int)-o[...,:3].astype(int)).max(2)
    ring=dil(fig,17)&~dil(fig,3)&(al==255); edge=fig&dil(~fig,9)
    w=lambda l:abs(l[edge].mean()-l[ring].mean())/(l[edge].mean()+l[ring].mean())
    p1=i1[...,:3]/255.
    print(n,'zmienione postaci/czyste:',int((d[fig]>0).sum()),'/',int(fig.sum()),int((d[cl]>0).sum()),'/',int(cl.sum()),'sylwetka P1b %.4f po %.4f'%(w(p1@L7),w(a@L7)) if fig.sum()>300 else '')
    if n in PRZ:
        W=np.asarray(Image.open(S+f'wizja/shots/pelna-moc-{n}.png').convert('RGB'))/255.; print('  wizja',st(W))
    print('  P1b  ',st(p1)); print('  po   ',st(a)); print('  png-out',np.abs(np.asarray(Image.open(f'out/r2-{n}.png').convert('RGB'))/255.-a).max().round(3))
    print('  po   ',st(a))
for p in ['out/r3-kowalska','out/r3-rynekbruk','out/d3-zdobienia','out/d3-mega']:
    i,o=load(p); a=o[...,:3]/255.; al=i[...,3]; fig=(al>=219)&(al<=227); cl=fig|(al==253)|(al==0); d=np.abs(i[...,:3].astype(int)-o[...,:3].astype(int)).max(2)
    print(p,'zmienione',int((d[cl]>0).sum()),'/',int(cl.sum()),st(a))

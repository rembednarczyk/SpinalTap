import numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
V=lambda k:S+f'wizja/shots/pelna-moc-{k}.png'
R3=lambda v,k:S+f'ocena-p1d1-r3/{v}/{k}.png'
F=lambda v,k:S+f'p1d-final/{v}/{k}.png'
W=np.array([.2126,.7152,.0722])
def A(p): return np.asarray(Image.open(p).convert('RGB'))/255.
def st(p):
    a=A(p); l=a@W; mx=a.max(2); mn=a.min(2); s=(mx-mn)/np.maximum(mx,1e-3); sh=l<.12; mid=(l>=.12)&(l<.45)
    m=(l>=.06)&(l<.12); c=a[m].mean(0)
    return f"cien {100*sh.mean():.1f} czern {100*(l<.04).mean():.1f} p5 {np.percentile(l,5):.3f} med {np.median(l):.3f} p95 {np.percentile(l,95):.3f} satmid {s[mid].mean():.2f} R/B(.06-.12) {c[0]/c[2]:.2f} G/B {c[1]/c[2]:.2f} brzegi {100*0:.0f}"
for k in ['zdobienia','prog','mega','dachy']:
    print(k); print('  wizja ',st(V(k))); print('  przed ',st(F('przed',k))); print('  po    ',st(F('po',k))); print('  r3 po ',st(R3('po',k+'-22')))
for k in ['zdobienia','mega']:
    print(k,'dzien'); print('  przed ',st(F('przed',k+'-dzien'))); print('  po    ',st(F('po',k+'-dzien'))); print('  r3 po ',st(R3('po',k+'-13')))
# po new vs r3
for k,j in [('zdobienia','zdobienia-22'),('prog','prog-22'),('mega','mega-22'),('dachy','dachy-22'),('mega-dzien','mega-13'),('zdobienia-dzien','zdobienia-13')]:
    d=np.abs(A(F('po',k))-A(R3('po',j))).max(2)*255; print(k,'nowe po vs r3 po: sr',d.mean().round(2),'mediana',np.median(d).round(1),'>12: %.1f%%'%(100*(d>12).mean()))

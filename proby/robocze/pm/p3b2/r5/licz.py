from PIL import Image
import numpy as np, itertools
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/'
A=lambda f:np.asarray(Image.open(P+f).convert('RGB')).astype(int)
for d in ('r5/m4','r5/m5'):
    a,b,c=[A(f'{d}/mu{i}-22.png') for i in range(3)]
    m=np.minimum(np.abs(b-a).max(2),np.abs(b-c).max(2)); print(d,'skaczace',round(100*(m>40).mean(),3),'%', 'a-b>40',round(100*(np.abs(b-a).max(2)>40).mean(),2),'%')
for k,M,G in (('gora',['zero-main','zero-main2'],['zero-r4']),('polnoc',['zero-main','zero-main2','z5/m1','z5/m2','z5/m3'],['zero-r4','z5/g1','z5/g2','z5/g3'])):
    f=lambda x,y:(lambda d:(int((d>0).sum()),int((d>8).sum()),int(d.max())))(np.abs(A(x+f'/{k}-22.png')-A(y+f'/{k}-22.png')).max(2))
    print(k,'main-main',sorted(f(x,y) for x,y in itertools.combinations(M,2)))
    print(k,'r5-main',sorted(f('r5/z5',x) for x in M)); print(k,'r5-r4',sorted(f('r5/z5',x) for x in G))
    d=np.abs(A(f'r5/z5/{k}-22.png')-A(M[0]+f'/{k}-22.png')).max(2); y,x=np.where(d>8)
    if len(y): print('  pole >8: x',x.min(),x.max(),'y',y.min(),y.max())

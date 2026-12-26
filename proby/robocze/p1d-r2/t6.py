from sim import *
import pickle,os
W='../wizja/shots/pelna-moc-%s.png'
F=['zdobienia','prog','mega','dachy','rynek','m0'][:int(sys.argv[1])]
br={}
for n in F:
    i,o=load('out/r1-'+n); c='out/br-%s.pkl'%n
    if not os.path.exists(c): pickle.dump(brush(i,line=(.12,.25)),open(c,'wb'))
    br[n]=(i,o,pickle.load(open(c,'rb')))
from importlib import import_module
P0=dict(shade='#433658',deep=(.01,.05),warm=(-.1,.15),floor=(.03,.07))
PS={'A':dict(P0,share=.6,sh=(.15,.35)),'B':dict(P0,share=.6,sh=(.15,.35),floor=(.033,.08)),'C':dict(P0,share=.7,sh=(.1,.4))}
for n in F:
    i,o,b=br[n]; print(n); 
    if n in ('zdobienia','prog','mega','dachy'): print(' wizja',st(np.asarray(Image.open(W%n).convert('RGB'))/255.))
    print(' P1b  ',st(i[...,:3]/255.)); print(' v1   ',st(o[...,:3]/255.))
    for k,P in PS.items():
        P=dict(P); 
        if n=='rynek': P['shade']='#34405a'
        r,_=out2(i,P,br=b); print(' '+k+'    ',st(r)); save('out/f-%s-%s.png'%(n,k),r)

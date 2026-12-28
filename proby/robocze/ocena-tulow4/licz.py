# niezalezne liczenie na mapach czesci (.a.png) i obrazie (.jpg)
import sys,glob,os,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
T='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
E8=np.ones((3,3))
def seg(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    s=np.zeros(r.shape,int)  # 0 tlo 1 skora 2 gora 3 dol 4 inne(dodatki,wlosy,buty,kontur)
    s[a.max(2)<40]=4
    s[(r>150)&(g<90)&(b<90)]=1;s[(g>150)&(r<90)&(b<90)]=2;s[(b>150)&(r<90)&(g<90)]=3
    return s
def wyspy(m,otocz,s,mn=4,mx=2500,prog=.8):
    l,n=nd.label(m,E8);o=[]
    for i,sl in enumerate(nd.find_objects(l),1):
        sl=tuple(slice(max(0,q.start-3),q.stop+3) for q in sl)
        z=l[sl]==i;k=int(z.sum())
        if k<mn or k>mx: continue
        d=nd.binary_dilation(z,E8,iterations=2)&~z
        q=otocz[sl]
        if (d&q).sum()<prog*d.sum(): continue
        y,x=np.where(z);o.append((k,int(x.mean())+sl[1].start,int(y.mean())+sl[0].start))
    return o
def f(p):
    s=seg(p+'.a.png');ys,xs=np.where(nd.binary_opening(s>0));Y,X=max(0,ys.min()-8),max(0,xs.min()-8);c=(slice(Y,ys.max()+9),slice(X,xs.max()+9));s=s[c];j=np.asarray(Image.open(p+'.jpg').convert('RGB')).astype(float)[c]
    ub=(s==2)|(s==3)|(s==4)
    r={}
    r['skora']=wyspy(s==1,(s==2)|(s==3)|(s==4),s)
    r['dziura']=wyspy(s==0,(s==2)|(s==3)|(s==4),s,4,60)
    r['dol_w_gorze']=wyspy(s==3,(s==2),s,4,400)
    r['gora_w_dole']=wyspy(s==2,(s==3),s,4,400)
    # obraz: skupisko jasniejsze od otoczenia o >45 w kazdej stronie, na tkaninie
    L=j.max(2);tk=nd.binary_erosion(nd.binary_closing((s==2)|(s==3),E8,iterations=1),E8,iterations=2)
    t0=((s==2)|(s==3)).astype(float);bg=nd.uniform_filter(L*t0,13)/np.maximum(nd.uniform_filter(t0,13),1e-3)
    r['jasne']=wyspy(tk&(L>bg+45),tk,s,4,150,.6)
    # skora z b: zakryta w spoczynku, widoczna, przy skorze
    b=seg(p+'.b.png')[c];u=(s==1)&(b!=1);l,n=nd.label(u,E8);o=[]
    for i,sl in enumerate(nd.find_objects(l),1):
        z=l==i;k=int(z.sum())
        if k<4: continue
        y,x=np.where(z);o.append((k,int(x.mean()),int(y.mean())))
    r['skryta']=o
    return {k:[(a,x+int(X),y+int(Y)) for a,x,y in v] for k,v in r.items()}
if __name__=='__main__':
    P=Pool(3)
    for d in sorted(glob.glob(T+'m1/*/*/*')):
        v,k,u=d.split('/')[-3:];out=f'w/{v}.{k}.{u}.json'
        if os.path.exists(out): continue
        F=[p[:-4] for p in sorted(glob.glob(d+'/*.jpg'))]
        json.dump(P.map(f,F,4),open(out,'w'))
    print('OK')

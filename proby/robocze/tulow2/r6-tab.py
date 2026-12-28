# r5-tab.py: tabela plamki5.md. noga: skupisko skory od 4 px miedzy 0,56 wysokosci postaci (nizej niz dlonie) a dlugim rabkiem, w wierszu ze spodnica po obu stronach; b = 43a4010d0
import glob,os,sys,json
import numpy as np
from scipy import ndimage as nd
from importlib import import_module
M=import_module('r5-licz')
def sk(p):
    s,t,l,c=M.kl(p); F=nd.binary_opening(s|t|l|c); ys=np.where(F.any(1))[0]
    if not len(ys): return 0,0
    y0=ys.min(); h=ys.max()-y0
    cl=c|l; w=nd.binary_opening(cl,np.ones((3,9))).sum(1); y1=int(y0+.56*h); q=np.where(w[y1:]<.55*np.maximum.accumulate(w[y1:]))[0]; hem=y1+(q[0] if len(q) else len(w)-y1)-4
    L=np.maximum.accumulate(cl,1); R=np.maximum.accumulate(cl[:,::-1],1)[:,::-1]
    n=s&L&R; n[:y1]=False; n[hem:]=False
    return M.ile(l,2),M.ile(n,4)
def f(p):
    a=sk(p+'.a.png'); b=sk(p.replace('m6/','m5/')+'.a.png'); return (*a,*b)
def g(p): return sk(p+'.a.png')
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2); out=json.load(open('r6-tab.json')) if os.path.exists('r6-tab.json') else {}
    for k in sys.argv[1:]:
        for u in ['chod-przod','chod-tyl','chod-bok','bieg-przod','bieg-tyl','bieg-bok','sprint-przod','sprint-tyl','sprint-bok','stoi-przod','stoi-tyl','stoi-bok','q-kuca','q-kuca-tyl','q-siad','q-upadek','q-trafienie','q-zachwianie']:
            D='m5/dzis' if os.path.isdir(f'm5/dzis/{k}/{u}') else 'm1/dzis'
            r=P.map(f,sorted(x[:-4] for x in glob.glob(f'm6/po/{k}/{u}/*.jpg'))); d=P.map(g,sorted(x[:-4] for x in glob.glob(f'{D}/{k}/{u}/*.jpg')))
            if not r or not d: continue
            n=lambda x,i:[sum(q[i]>0 for q in x),max(q[i] for q in x)]
            out[f'{k}/{u}']=[len(r),n(r,0),n(r,2),n(d,0),n(r,1),n(r,3),n(d,1)]; print(k,u,len(r),'krotka po/43a/dzis',n(r,0),n(r,2),n(d,0),'noga po/43a/dzis',n(r,1),n(r,3),n(d,1),flush=True)
    json.dump(out,open('r6-tab.json','w'))

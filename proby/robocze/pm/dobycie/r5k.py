# r5k.py <kat> [wzor]: gdzie ladują ostrza po śmierci: chwyt i środek od bioder (m), najgłębiej w ciele (cm) i w ilu klatkach >1 cm
import sys,glob,os
from spad import *
def hips(r,i):
    o=r[i]; return (np.append(o['P']['tulow']['o'],1)@M(o))[:3]
def rep(f):
    n,b,a,r=load(f); 
    if 'spad' not in r[a]: return None
    act=[(i,(np.append(q['spad']['at'],1)@M(q))[:3],np.array(q['spad']['mz'])@M(q)[:3,:3]) for i,q in sorted(r.items()) if i>=a and 'spad' in q and 'P' in q]
    sc=score(b,a,r,act); i,p,mz=act[-1]; H=hips(r,i); m=p+mz*.3
    d=lambda q:np.hypot(q[0]-H[0],q[2]-H[2]); v=[np.hypot(*(y[1]-x[1])[[0,2]])*60 for x,y in zip(act,act[1:])]
    return n,r[a-1]['d'],d(p),d(m),100*max(sc),sum(x>.01 for x in sc),max(v),p,H
if __name__=='__main__':
    for f in sorted(glob.glob(sys.argv[1]+'/*.json'),key=lambda f:(os.path.basename(f).split('-')[:2],int(f.split('-')[2][:-5]))):
        if len(sys.argv)>2 and sys.argv[2] not in f: continue
        q=rep(f); 
        if q: print('%-22s d %.2f | chwyt %.2f m srodek %.2f m | w ciele %5.1f cm, klatek>1cm %d | v %.1f'%q[:7], np.round(q[7],2),np.round(q[8],2))

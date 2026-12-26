"""war.py ver baza.json "K=V K=V|..." : warianty na bazie parametrow, szybkie miary kto 1"""
import sys,json,os; av=sys.argv; ver,base,vs=av[1:4]; LEGI=os.environ.get('TYLKO'); kto=av[4] if len(av)>4 else '1'; sys.argv=[av[0],ver,'x','1','1']+([base] if base!='-' else [])
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); import opt; from opt import *
NAZ=os.environ.get('NAZ','w'+str(os.getpid()))
for v in vs.split('|'):
    p=dict(P0); ex={}
    for t in v.split():
        k,x=t.split('='); (p if k in p else ex)[k]=float(x)
    e=env(p); e=({**e,'PASSES':2,'CUSHION':p['CUSH']} if LEGI else e); e.update(ex); g_=graj(NAZ,e,kto,ver); print("##",v,g_)
    for w in kto.split(','): print('   ',pokaz(B.licz(NAZ,w)))

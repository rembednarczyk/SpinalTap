"""opt.py wersja plik_wynikow ile ziarno [baza.json]"""
import sys,json,time; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); from szyb import *
from concurrent.futures import ThreadPoolExecutor
ver,out,ile,ziarno=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); g=np.random.default_rng(ziarno)
PAR=dict(SPREAD=(0,.35),LAP=(0,1),DRAG=(3,14),SOAK=(.2,.8),SOFT=(.005,.12),SURE=(.05,.3),DOWN=(.1,.6),CREASED=(.1,.6),MIDDLE=(.7,1),room=(.018,.022),grip=(.3,.7),fold=(.6,.85),
  bz=(.02,.1),bx=(-.02,.07),br=(.085,.13),kz=(.0,.04),kx=(-.03,.04),kr=(.08,.12),sz=(-.005,.03),sx=(0,.02),sr=(.09,.11),tz=(-.005,.03),tx=(0,.02),tr=(.08,.105),h=(.05,.095),AIR=(.03,.15),CUSH=(.2,.7))
P0=dict(SPREAD=.0,LAP=.85,DRAG=6.3,SOAK=.6,SOFT=.04,SURE=.15,DOWN=.4,CREASED=.4,MIDDLE=.75,room=.02,grip=.5,fold=.8,bz=.045,bx=.015,br=.1,kz=.03,kx=.01,kr=.1,sz=0,sx=0,sr=.107,tz=0,tx=0,tr=.0915,h=.08,AIR=.06,CUSH=.4)
if len(sys.argv)>5: P0.update(json.load(open(sys.argv[5])))
STALE=json.loads(os.environ.get('STALE','{}')); P0.update(STALE)
def env(p):
    e={('CUSHION' if k=='CUSH' else k):p[k] for k in p if k.isupper() and k not in('SPREAD','LAP')}; e['CW']=os.environ.get('CW','1'); e['SPEC']=json.dumps({k:p[k] for k in('room','grip','fold')})
    e['LEGS']=json.dumps({'u':{'r':[p['sr'],p['tr']],'f':[p['sx'],0,p['sz']],'t':[p['tx'],0,p['tz']],'b':[p['br'],p['kr']],'bf':[p['bx'],0,p['bz']],'bt':[p['kx'],0,p['kz']]},'h':{'r':[p['h']]*2,'b':[p['h']]*2}}); return e
B=Baza(); [B.frames(w) for w in('1','2')]
def ocena(o1,o2):
    s=0; opis={}
    def dod(n,v): 
        nonlocal s; opis[n]=round(v,2); s+=v
    for c,(w,p99,mx) in CEL.items():
        v=o1[c]; dod(c+' w',9*max(0,v['wzor']/w-1)+.5*v['wzor']/w); dod(c+' p',3*max(0,v['p99']/p99-1)+.3*v['p99']/p99); dod(c+' m',2*max(0,v['max']/mx-1)+.2*v['max']/mx)
    for o in (o1,o2):
        for c in o: dod('x',min(9,o[c]['prz']*1.5)); dod('mid',max(0,o[c]['mid']-12)/3); dod('hem',max(0,o[c]['hem']-36)/10)
        k=o['kucanie']; dod('brz',max(0,k['brz']-11)/2); dod('rog',max(0,k['rog']-1)*1.2); dod('dach',max(0,k['dach']-2.5)); dod('sz',max(0,12-k['szer'])/2)
        dod('st',max(0,o['stanie']['spocz']-1)); dod('k2',max(0,k['wzor']/12-1)*3)
        dod('ks',max(0,k['spocz']-.3)+max(0,o['siad']['spocz']-.1)*3)
    return s,opis
def ev(p,n):
    graj(n,env(p),'1,2',ver); o1,o2=B.licz(n,'1'),B.licz(n,'2',['stanie','zwrot','siad','kucanie']); return *ocena(o1,o2),o1,o2
if __name__=='__main__':
    best=P0; s,op,o1,o2=ev(best,f'o{ziarno}'); print('start %.2f'%s,op,pokaz(o1),flush=True); sig=.25
    for i in range(ile):
        p=dict(best)
        for k in g.choice([k for k in PAR if k not in STALE],g.integers(1,5),replace=False): lo,hi=PAR[k]; p[k]=float(np.clip(p[k]+g.normal()*sig*(hi-lo),lo,hi))
        q=ev(p,f'o{ziarno}')
        if q[0]<s: best,s=p,q[0]; json.dump(best,open(out,'w')); print(i,'%.2f'%s,{k:v for k,v in q[1].items() if v>.8},flush=True); last=q
        if i%80==79: sig*=.75
    print(json.dumps({k:round(v,4) for k,v in best.items()})); q=ev(best,f'o{ziarno}'); print(pokaz(q[2])); print(pokaz(q[3]))

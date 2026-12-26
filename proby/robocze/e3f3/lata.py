import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
for spec in sys.argv[2:]:
    pk,f=spec.split(':'); b=gc.Ubrany(D+f'/mori/{f}.vrm'); out=[]
    for clip in sys.argv[1].split(','):
        P=poses(pk,'1',f,clip)
        for i in (range(0,30,2) if clip=='kucanie' else range(0,len(P),6)):
            for (lo,hi),(cm,turn) in gc.patches(b,P[i]).items():
                if 'brzeg' in lo: out.append((round(cm,2),clip,i,turn))
    print(f, sorted(out,reverse=True)[:5])

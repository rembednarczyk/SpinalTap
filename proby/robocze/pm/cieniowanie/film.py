import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/'
src=open(S+'sceny.py').read(); ns={}; exec(src[src.index("V={"):src.index("ORD=")],ns)
t=open(S+'film-ci.szablon.mjs').read().replace('__V__',json.dumps(ns['V'])).replace('__BRON__','"pistol"')
open(S+'film-ci.mjs','w').write(t)
N={'obrot':96,'cien':84,'rozmowa':72,'noc':96,'tlum':72,'strzal':60}; od=[]
for n in N:
    K=math.ceil(N[n]/math.ceil(N[n]/32))
    for a in range(0,N[n],K):
        for w in ('dzis','nowe'): od.append((n,w,a,min(N[n],a+K)))
json.dump({'skrypty':[{'nazwa':f'f-{n}-{w}-{a}','plik':'film-ci.mjs','argumenty':[n,w,'1',str(a),str(b)]} for n,w,a,b in od]},open(S+'f1.json','w')); print(len(od),[(a,b) for n,w,a,b in od if w=='dzis'])

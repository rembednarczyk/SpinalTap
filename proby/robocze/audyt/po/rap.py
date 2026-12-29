import json,collections as C
from datetime import datetime,timezone
A=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/audyt/po/agenci.json'))
A=[a for a in A if a['first']]
W=lambda a:(a['i']+1.25*a['c']+0.05*a['r']+5*a['o'])/1e6
d=lambda t:datetime.fromtimestamp(t,timezone.utc).strftime('%d.%m')
print('zakres',d(min(a['first'] for a in A)),d(max(a['last'] for a in A)),len(A),'agentów',len({a['wf'] for a in A}),'przebiegów')
def row(k,L): 
    c,r,o=[sum(a[x] for a in L)/1e6 for x in 'cro']
    print(f"{k[:34]:34} n={len(L):3} h={sum(a['last']-a['first'] for a in L)/3600:6.1f} waga={sum(map(W,L)):7.1f} zapis={c:6.1f} odczyt={r:7.0f} wyj={o:5.2f} wywołań={sum(a['calls'] for a in L):5} szczyt={sum(a['peak'] for a in L)/len(L)/1e3:4.0f}k miss={sum(a['miss'] for a in L)/1e6:5.1f}M/{sum(a['nmiss'] for a in L)}")
row('RAZEM',A)
for t in ['c','r','o']: pass
tot=sum(map(W,A)); print('udział: zapis %.0f%% odczyt %.0f%% wyjście %.0f%%'%tuple(100*x/tot/1e6 for x in (1.25*sum(a['c'] for a in A),0.05*sum(a['r'] for a in A),5*sum(a['o'] for a in A))))
by=C.defaultdict(list)
for a in A: by[d(a['first'])].append(a)
for k in sorted(by): row(k,by[k])
print('--- rodzaj')
import re
by=C.defaultdict(list)
for a in A: by[re.sub(r'[\d:].*$','',(a['label'] or '?')).strip()[:24]].append(a)
for k,L in sorted(by.items(),key=lambda x:-sum(map(W,x[1])))[:18]: row(k,L)
print('--- przebieg')
by=C.defaultdict(list)
for a in A: by[a['name']+' '+a['wf'][3:7]].append(a)
for k,L in sorted(by.items(),key=lambda x:-sum(map(W,x[1])))[:22]:
    row(k,L)
print('--- czas narzędzi [h]')
tc=C.Counter();tn=C.Counter();rs=C.Counter()
for a in A:
    tc.update(a['tcat']);tn.update(a['tn']);rs.update(a['res'])
H=sum(a['last']-a['first'] for a in A)/3600
for k,v in tc.most_common(14): print(f"{k:18}{v/3600:7.1f} h {tn[k]:6} wywołań, wyniki {rs[k]/1e6:6.1f} MB")
print('model h',H-sum(tc.values())/3600,'z',H)

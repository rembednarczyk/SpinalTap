import json,re,collections as C
from datetime import datetime,timezone
R='/tmp/claude-0/s/999399459739/scratchpad/audyt/'
W=lambda a:(a['i']+1.25*a['c']+0.05*a['r']+5*a['o'])/1e6
t0=datetime(2026,12,29,tzinfo=timezone.utc).timestamp()
new=[a for a in json.load(open(R+'po/agenci.json')) if a['first']]
sets={'przed 25-28.12':[a for a in new if datetime(2026,12,25,tzinfo=timezone.utc).timestamp()<=a['first']<t0],'po 29.12':[a for a in new if a['first']>=t0]}
for k,A in sets.items():
    H=sum(a['last']-a['first'] for a in A)/3600; w=sum(map(W,A)); c=sum(a['c'] for a in A)/1e6
    miss=sum(a['miss'] for a in A)/1e6; big=[a for a in A if a['peak']>300e3]
    rd=lambda a:int((re.findall(r'\d+',(a['label'] or '1').split(',')[0]) or ['1'])[0])
    late=sum(W(a) for a in A if rd(a)>=2)
    wait=sum(a['tcat'].get('czekanie',0) for a in A)/3600; tool=sum(sum(a['tcat'].values()) for a in A)/3600
    print(k,f"agentów {len(A)} przebiegów {len({a['wf'] for a in A})} h {H:.0f} waga {w:.0f} M waga/h {w/H:.2f} zapis {c:.0f} przepisane {miss:.0f} ({100*miss/c:.0f}%) po>285s {sum(a['misslong'] for a in A)}/{sum(a['nmiss'] for a in A)} czekanie {100*wait/H:.0f}% >300k {len(big)} ({100*sum(map(W,big))/w:.0f}% wagi) rundy>=2 {100*late/w:.0f}%")

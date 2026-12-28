import json,sys,statistics as st
from collections import defaultdict
S='/tmp/claude-0/s/999399459739/scratchpad/v-rad6-'
def load(n,v):
    try: return {(r['route'],r['s'],r.get('next'),r.get('wreck'),r['seed']):r for r in map(json.loads,open(S+f'{n}-{v}.out'))}
    except FileNotFoundError: return {}
def cell(rs):
    if not rs: return 'brak'
    arr=[u['arr'] for r in rs for u in r['units'][:1]]; arr2=[u['arr'] for r in rs for u in r['units'][1:]]
    ok=[a for a in arr if a>=0]; ok2=[a for a in arr2 if a>=0]
    cls=defaultdict(list)
    for r in rs:
        for h in r['hits']:
            w=h['who'] if isinstance(h['who'],str) else 'ruch'; cls[w].append(h['kJ'])
    off=sum(u['off'] for r in rs for u in r['units']); lg=sum(u['longest']>60 for r in rs for u in r['units'])
    s=f"doj {len(ok)}/{len(arr)} med {st.median(ok) if ok else None:}"
    if arr2: s+=f" | II {len(ok2)}/{len(arr2)} med {st.median(ok2) if ok2 else None}"
    return s+f" | >60s {lg} | poza {off:.1f}s | "+(' '.join(f"{k}:{len(v)}x max{max(v)}" for k,v in cls.items()) or 'bez uderzen')
for n in sys.argv[1:]:
    b,h=load(n,'base'),load(n,'head'); ks=[k for k in b if k in h]
    print('##',n,len(ks),'par')
    for g in dict.fromkeys(k[:4] for k in ks):
        kk=[k for k in ks if k[:4]==g]
        print(g,len(kk)); print('   przed',cell([b[k] for k in kk])); print('   po   ',cell([h[k] for k in kk]))
    if ks:
        print('RAZEM przed',cell([b[k] for k in ks])); print('RAZEM po   ',cell([h[k] for k in ks]))

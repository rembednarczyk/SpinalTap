import json,collections
for f in ('npc-po','npc-przed'):
    try: r=json.load(open(f+'/v-npc.json'))
    except Exception as e: print(f,e); continue
    n=r.get('npc') or r['wynik']['npc']; c=collections.defaultdict(lambda:[0,0])
    for a in n: k=(a['w'],a['near'],a['dir']); c[k][1]+=1; c[k][0]+=a['ok']
    print(f,dict(c)); print([(a['w'],a['near'],a['v'],a['dir'],a['best'],a['kon']) for a in n if not a['ok']]); print('stoi max',max(a['stoi'] for a in n if a['ok']))

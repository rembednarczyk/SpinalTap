import json,os
V='/tmp/claude-0/s/999399459739/scratchpad/v-schody3c/'
D={d:json.load(open(V+f'mapa-{d}/v-mapa.json')) for d in('przed','po') if os.path.exists(V+f'mapa-{d}/v-mapa.json')}
for d,m in D.items():
    print('==',d,m['chod']); print(m['runs']) if d=='po' else None
    for r in m['m730']: print(' '.join('%6.2f'%v for v in r))
    if d=='po': print(m['rings'],m['nb'])
if len(D)==2:
    A={s['id']:s for s in D['przed']['sk']}
    for s in sorted(D['po']['sk'],key=lambda s:-(s['naj'][0][2] if s['naj'] else 0))[:25]: print(s['id'],'po',s['bezmuru'],s['naj'],'przed',A.get(s['id'],{}).get('bezmuru'),A.get(s['id'],{}).get('naj'))

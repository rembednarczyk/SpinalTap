import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
def w(p):
    r=json.load(open(p)); n=r.get('npc') or r['wynik']['npc']; return {(a['m'],a['w'],a['v'],a['dir'],i if 0 else 0):a for i,a in enumerate(n)}, n
k,kn=w(S+'schody3r3/npc-k/v-npc.json'); p,pn=w(S+'v-schody3c/npc-po/v-npc.json'); m,mn=w(S+'v-schody3c/npc-przed/v-npc.json')
print('niedojscia teraz',sum(not a['ok'] for a in kn),'46a',sum(not a['ok'] for a in pn),'main',sum(not a['ok'] for a in mn),len(kn))
for i,(a,b,c) in enumerate(zip(kn,pn,mn)):
    if a['ok']!=b['ok']: print('zmiana',a['w'],a['v'],a['dir'],'teraz',a['ok'],'46a',b['ok'],'main',c['ok'])
print('w294',[(a['v'],a['dir']) for a in kn if a['w']=='w294098693' and not a['ok']],sum(a['w']=='w294098693' for a in kn))
print('gorzej niz main',[(a['w'],a['v'],a['dir']) for a,c in zip(kn,mn) if c['ok'] and not a['ok']])

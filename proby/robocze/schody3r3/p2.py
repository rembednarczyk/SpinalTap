import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/schody3r3/'
k=sys.argv[1]
r=json.load(open(S+f'npc2-{k}/npc2.json')); n=r.get('npc') or r['wynik']['npc']
print(len(n),[(a['ext'],a['v'],a['dir'],a['kon']) for a in n if not a['ok']])
r=json.load(open(S+f'baza-{k}/baza.json')); w=r.get('where') or r['wynik']['where']
for a in w: print(a['k'],a['at'],a['what'])

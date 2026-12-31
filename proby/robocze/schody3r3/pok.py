import json,sys
for d in sys.argv[1:]:
    r=json.load(open(d)); n=r.get('npc') or r.get('wynik',{}).get('npc')
    print(d.split('/')[-2],len(n),'zle',[(a['w'],a['v'],a['dir'],a['kon']) for a in n if not a['ok']][:20])

import json,os,collections,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
L=lambda p: json.load(open(S+p)) if os.path.exists(S+p) else None
if sys.argv[1]=='chod2':
    a,b=L('v-schody3/chod2-przed/v-chod2.json')['wyn'],L('v-schody3c/v-chod2/v-chod2.json')['wyn']
    K=lambda x:(x['w'],x['v'],x['dir'],x['tryb']);A={K(x):x for x in a}
    print(len(b),'niedojścia po',sum(not x['ok'] for x in b),'przed',sum(not x['ok'] for x in a),'stopy',sum(x['stop'] for x in b),sum(x['stop'] for x in a))
    g=[(K(x),x['kon']) for x in b if not x['ok'] and A[K(x)]['ok']]; l=[K(x) for x in b if x['ok'] and not A[K(x)]['ok']]
    print('gorzej',len(g),g[:12]);print('lepiej',len(l),collections.Counter(k[0] for k in l))
    d=L('v-schody3c/v-lampa/v-lampa.json');print(str(d)[:300]);d=L('v-schody3c/v-szwy/v-szwy.json');print({k:(v if not isinstance(v,list) else v[:4]) for k,v in d.items()})
else:
    a,b=L('v-schody3c/npc-przed/v-npc.json')['npc'],L('v-schody3c/npc-po/v-npc.json')['npc']
    K=lambda x:(x['w'],x['v'],x['dir']);A={K(x):x for x in a}
    print(len(b),'npc niedojścia po',sum(not x['ok'] for x in b),'przed',sum(not x['ok'] for x in a))
    g=[(K(x),x['kon'],x['stoi']) for x in b if not x['ok'] and A[K(x)]['ok']]; l=[K(x) for x in b if x['ok'] and not A[K(x)]['ok']]
    print('gorzej',len(g),g[:14]);print('lepiej',len(l),collections.Counter(k[0] for k in l))
    print('w294098693 nd po/przed',sum(not x['ok'] for x in b if x['w']=='w294098693'),sum(not x['ok'] for x in a if x['w']=='w294098693'),sum(x['w']=='w294098693' for x in b))

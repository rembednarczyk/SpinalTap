import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=json.load(open(S+'v-obrys-przed.json')); b=json.load(open(S+'v-obrys-po.json'))
print(sorted(set(a)^set(b)))
for k in a:
    if k.endswith('#licznik'): print(k,'przeliczenia przed',a[k],'po',b[k]); continue
    A,B=a[k],b[k]
    na=[x[0] for x in A['boxes']]; nb=[x[0] for x in B['boxes']]
    diff=[(x[0]) for x,y in zip(A['boxes'],B['boxes']) if x!=y]
    fr=sum(x!=y for x,y in zip(A['frames'],B['frames']))
    print(f"{k}: siatek {len(na)} nazwy={'=' if na==nb else 'RÓŻNE'} pudełka różne {len(diff)} {diff[:3]}, kadry/kolejność różne {fr}/{len(A['frames'])}, poza/w kadrze {A['count']}")

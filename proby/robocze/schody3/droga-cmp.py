import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/schody3/'
a=json.load(open(S+'drogap/drogap.json'));b=json.load(open(S+'droga/droga.json'))
k=lambda o:(o['id'],o['dir'],o['v'])
A={k(o):o for o in a['out']};B={k(o):o for o in b['out']}
print(a['n'],b['n'],len(A),len(B));print('nowe');[print(o) for q,o in B.items() if q not in A];print('zniknelo');[print(o) for q,o in A.items() if q not in B]

import json,collections
S='/tmp/claude-0/s/999399459739/scratchpad/schody3/'
a=json.load(open(S+'chod2p/chod2p.json'))['out'];b=json.load(open(S+'chod2/chod2.json'))['out']
k=lambda o:(o['m'],tuple(o['a']),o['v'],o['dir'],o['len'])
A={k(o):o for o in a};B={k(o):o for o in b}
print('przed',collections.Counter(o['m'] for o in a),'po',collections.Counter(o['m'] for o in b))
print('nowe');[print(o) for q,o in B.items() if q not in A]
print('zniknelo');[print(o['m'],o['x'],o['z'],o['v'],o['dir'],max(o['sl'])) for q,o in A.items() if q not in B]

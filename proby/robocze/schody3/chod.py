import json,collections
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/schody3/chod/chod.json'))
o=d['out']; print(len(o),d['n'])
g=collections.OrderedDict()
for x in o: g.setdefault((x['a'][0],x['a'][1],x['dir'],x['len']),[]).append(x)
for k,v in g.items(): print(k,'|',' '.join(f"v{x['v']}:{x['best']}" for x in v),'|',v[0]['x'],v[0]['z'],'sl',v[0]['sl'],'h',v[0]['h'])

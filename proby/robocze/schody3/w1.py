import json,sys
d=json.load(open(sys.argv[1]))
for k in ('r','b','path'):
  for x in d[k]:print(json.dumps(x)[:700])
print('po');print('\n'.join(d['grid']));print('przed');print('\n'.join(d['g0']))

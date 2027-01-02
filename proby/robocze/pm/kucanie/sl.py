import json,sys
D=[json.load(open(f)) for f in sys.argv[1:]]
for k in D[-1]:
  p=k.split('-')
  if len(p)==3 and p[1].isdigit(): print(k.ljust(16),*[str(d[k]['slide']).rjust(6) if k in d else '' for d in D])

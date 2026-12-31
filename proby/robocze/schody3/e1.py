import json,sys
d=json.load(open(sys.argv[1]))
for k in ('sunk','over','under','ledge'):
  print(k,len(d[k])); [print('  ',f['at'],f['what']) for f in d[k]]
print('norm',len(d['norm'])); [print('  ',round(p['x']),round(p['z']),o) for p,o in d['norm']]
print('bands',d['nb'],'runs',d['runs'],'fine',d['fine'],'open',d['open'],'LEVEL',d['LEVEL'])
c=d['cf'];print('unbanded',len(c),[sum(1 for x in c if x>t) for t in (0,.002,.005,.01,.015,.02,.025,.03,.05)])
print('ends',len(d['ends']),sorted(d['ends'],key=lambda e:e[2]))

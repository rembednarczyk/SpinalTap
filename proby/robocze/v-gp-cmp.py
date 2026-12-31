import json,math,collections,subprocess,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
A,B=json.load(open(S+'v-gp-G0.json')),json.load(open(S+'v-gp-G1.json'))
k=lambda g:(g['x'],g['z'],g['y'],g['yaw'],g['v'])
a={k(g):g for g in A};b={k(g):g for g in B}
gone=[a[q] for q in a if q not in b];new=[b[q] for q in b if q not in a]
print(len(A),len(B),'te same',len(set(a)&set(b)),'znikło',len(gone),'przybyło',len(new))
f=lambda g:f"{g['n']} w{g['w']} ({g['x']};{g['z']}) {g.get('house')}"
print('ZNIKŁO');[print(' ',f(g)) for g in sorted(gone,key=lambda g:(g['c'],g['x']))]
print('PRZYBYŁO');[print(' ',f(g)) for g in sorted(new,key=lambda g:(g['c'],g['x']))]
m=1e9
for i,g in enumerate(B):
  for h in B[i+1:]:
    if g['n']==h['n']: m=min(m,math.hypot(g['x']-h['x'],g['z']-h['z']))
print('ten sam wzór',m, 'wzorów',len({g['n'] for g in B}));print(collections.Counter(g['n'] for g in B))
for n in('zamal-bylo','kod','jutro','vlepki','remur','kabel'): print(n,[(g['x'],g['z'],g['house']) for g in B if g['n']==n])

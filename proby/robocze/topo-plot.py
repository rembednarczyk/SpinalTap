import json,math
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
a=json.load(open(O+'plot-przed/topo-plot-przed.json'));b=json.load(open(O+'plot-po/topo-plot-po.json'))
A={(p['x'],p['z']):p for p in a['p']};B={(p['x'],p['z']):p for p in b['p']}
print(len(A),len(B),'tylko main',[k for k in A if k not in B][:20],'tylko po',[k for k in B if k not in A][:20])
L=sorted(((B[k]['y']-A[k]['y'],k) for k in A if k in B and abs(B[k]['y']-A[k]['y'])>.1),key=lambda q:-abs(q[0])); print(len(L))
for dy,k in L[:40]:
  p,q=A[k],B[k]; print('%+.2f'%dy,k,'NMT',p['nmt'],'wierzch',p['top'],'->',q['top'],'teren 1 m obok main',p['s1'],p['s2'],'po',q['s1'],q['s2'],q['v'])
for n,t in(('main',a['try_']),('po',b['try_'])):
  if isinstance(t,str): print(t); continue
  for o in (0,.5,1,2): print(n,o,sorted([x for x in t if x[2]==o],key=lambda x:-abs(x[3]))[:4], sum(abs(x[3])>.3 for x in t if x[2]==o))

import json,sys,statistics as st
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('wreck'))
b,p=[{K(json.loads(l)):json.loads(l) for l in open(f)} for f in sys.argv[1:3]]
def sm(r): return [(u['arr'],u['longest'],u['off'],u['body'],u['len']) for u in r['units']],[(h['stage'][:3],h['S'],h['kJ'],'w' if h['who']=='wall' else h['who'] if isinstance(h['who'],str) else 't%.1f'%h['who']['v']) for h in r['hits']]
A=[];B=[]
for k in b:
  if k not in p: continue
  print(k,'\n  przed',*sm(b[k]),'\n  po   ',*sm(p[k]))
  for x,y in zip(b[k]['units'],p[k]['units']):
    if x['arr']>=0 and y['arr']>=0: A.append(x['arr']);B.append(y['arr'])
if A: print('pary',len(A),'mediana',st.median(A),st.median(B),'suma',sum(A),sum(B))

import json,collections
O='/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/'
for m in ('inne','korek'):
  R=[]
  for s in ('1-a','-a'):
    try: r=json.load(open(O+m+s+'/v-obch-a.json'))
    except Exception as e: print(m+s,'brak'); continue
    r=r.get('result',r); a=collections.OrderedDict()
    for x in map(json.loads,r['rows']):
      v=a.setdefault((x.get('wide'),x['N']),[0,0,0,0]); v[0]+=1; v[1]+=x['blow']>=0; v[2]+=sum(int(f.split()[7]) for f in x['foes'] [::2]); v[3]+=sum(int(f.split()[7]) for f in x['foes'][1::2])
    R.append(a); print(m,s,'ciosy',r['blows'],'z',r['n'],'ms',r['ms'],'max',sorted((json.loads(x)['max'] for x in r['rows']),reverse=True)[:4])
  if len(R)==2:
    for k in sorted(R[0],key=str): print(k,'main',R[0][k],'teraz',R[1][k])

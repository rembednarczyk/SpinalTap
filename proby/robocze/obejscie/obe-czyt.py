import json,sys
r=json.load(open(sys.argv[1]+'/obe-n.json')); r=r.get('result',r); R=[json.loads(x) for x in r['rows']]
print(len(R),'ciosy',sum(x['blow']>=0 for x in R),'zaw',sum(f['rev'] for x in R for f in x['foes']),'pchania',sum(x['foes'][0]['pc'] for x in R),'>200:',sum(x['foes'][0]['pc']>200 for x in R),'ms',round(sum(x['ms'] for x in R)/len(R),3),'najdl',max(x['max'] for x in R))
B={}
if len(sys.argv)>2:
  b=json.load(open(sys.argv[2])); b=b.get('result',b); B={(x['r'],x['N'],x['seed']):x for x in map(json.loads,b['rows'])}
for x in R:
  f=x['foes'][0]; b=B.get((x['r'],x['N'],x['seed']))
  if f['pc']>150 or (b and (b['blow']>=0)!=(x['blow']>=0)) or len(R)<20 or f['rev']>6: print(x['r'],x['N'],x['seed'],x['wide'],'cios',x['blow'],'bylo',b and b['blow'],f)
if r.get('TR'): print('\n'.join(r['TR']))

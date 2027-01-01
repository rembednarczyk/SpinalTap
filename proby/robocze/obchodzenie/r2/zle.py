import json,sys
O='/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/'+sys.argv[1]
r=json.load(open(O+'-a/v-obch-a.json'));r=r.get('result',r)
for x in map(json.loads,r['rows']):
  z=int(x['foes'][0].split()[7])
  if z>5: print(x['r'],x['N'],x['seed'],x['wide'],x['blow'],x['foes'],x['max'])
r=json.load(open(O+'-c/v-obch-c.json'));r=r.get('result',r)
for l in r['out']: 
  if any(int(q.split('/')[2])>3 for q in l.split(': ')[1].split('  ')): print(l)

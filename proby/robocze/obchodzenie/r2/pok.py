import json,sys
r=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/'+sys.argv[1]+'/slad.json'));r=r.get('result',r)
for x in map(json.loads,r['rows']):
    print(x['r'],x['N'],x['seed'],'wide',x['wide'],'nul',x['nul'],'blow',x['blow'],x['foes']); print('  ',x['auta']); print('  ',*x['tr2'],sep='\n  ')

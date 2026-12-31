import json,sys
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/schody3/pasy/pasy.json'))['pasy']
p=None
for x in d:
    if x['id']!=p: print('##',x['id'],'len',x['len'],'mid',[round(m,1) for m in x['mid']],'ax',x['ax'][:30]); p=x['id']
    print('  t',x['t'],'v',x['v'],'osm',x.get('osm'),'v0',x['v0'],'ends',x['ends'],'n',x['n'],'y',x['y'],'fl',x['flat'],'own',x['own'])

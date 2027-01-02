import sys,json
sys.argv=['x','/tmp/claude-0/s/999399459739/scratchpad/v-e14b2-pliki']
src=open('/tmp/claude-0/s/999399459739/scratchpad/v-e14b-porownanie.py').read().split("d=sys.argv[1]")[0]
exec(src)
d=sys.argv[1]
(a,ab),(c,cb)=load(d+'/pr-seki.vrm'),load(d+'/pr-ktx2_seki.vrm')
sig=lambda j,b,m:json.dumps([{**{k:v for k,v in p.items() if k not in('attributes','indices','targets')},'A':{k:acc(j,b,v) for k,v in p['attributes'].items()},'i':acc(j,b,p['indices'])} for p in m['primitives']],sort_keys=True)
for x,y in zip(a['meshes'],c['meshes']): print(x['name'],y['name'],sig(a,ab,x)==sig(c,cb,y))

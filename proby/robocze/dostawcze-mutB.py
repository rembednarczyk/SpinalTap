import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
out=[]
for k in (1,2,3,4):
  d=json.load(open(S+f'dostawcze-mutA{k}/mutate.json'))
  if k==1: print(json.dumps(d['rows'][0],ensure_ascii=False)[:400])
  bad={r['name'] for r in d['rows'] if r['outcome']['result']!='pada'}
  for m in d['lista']['mutacje']:
    if m['nazwa'] in bad:
      cut='barrier-room' in m['plik']
      out.append({**m,'testy':['packages/sim/test/baked-terrain.test.ts','packages/sim/test/barriers.test.ts'] if cut else ['tools/osm-import/test/traffic-layer.test.ts']})
print(len(out),[m["nazwa"] for m in out])
json.dump({'opis':'ocalałe','testy':['tools/osm-import/test/traffic-layer.test.ts'],'mutacje':out},open(S+'dostawcze-mutB.json','w'),ensure_ascii=False)

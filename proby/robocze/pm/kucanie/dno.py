import json,sys
for f in sys.argv[1:]:
  o=[]
  for k,v in json.load(open(f)).items():
    if 'rows' not in v: continue
    for s in(0,1):
      m=min(range(len(v['rows'])),key=lambda i:v['rows'][i][-2+s]);o.append((v['rows'][m][-2+s],k,"LP"[s],v['rows'][m][0]))
  o.sort();print(f,o[:9])

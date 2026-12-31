import json,sys,glob
S='/tmp/claude-0/s/999399459739/scratchpad/v-rz-out/'
def L(p):
  o={}
  for f in sorted(glob.glob(S+p)):
    for l in open(f):
      r=json.loads(l)
      if isinstance(r,dict) and 'name' in r: o[r['name']]=r
  return o
k=sys.argv[1]; h,b=L(f'h-{k}-[0-9].jsonl'),L(f'b-{k}-[0-9].jsonl')
def s(d):
  v=d.values(); a=[r['arr'] for r in v if r['arr']>=0]
  return dict(n=len(d),doj=len(a),p20=sum(r['most']>20 for r in v),p16=sum(r['most']>15.9 for r in v),pch=sum(r['push']>.3 for r in v),ud=sum(bool(r['hits']) for r in v),kJ05=sum(any(x[0]>=500 for x in r['hits']) for r in v))
print('PRZED',s(b));print('PO',s(h))
c=[n for n in h if n in b and h[n]['arr']>=0 and b[n]['arr']>=0]
print('wspolne',len(c),sum(b[n]['arr'] for n in c)/max(1,len(c)),sum(h[n]['arr'] for n in c)/max(1,len(c)))
for n in h:
  if n not in b: continue
  x,y=b[n],h[n]
  if abs(x['arr']-y['arr'])>1 or abs(x['push']-y['push'])>.1 or len(x['hits'])!=len(y['hits']): print(n,'| przed',x['arr'],x['most'],x['push'],[(q[0],q[2]) for q in x['hits']],'| po',y['arr'],y['most'],y['push'],[(q[0],q[2]) for q in y['hits']],'call',y.get('call'))
print('stoi po', [(n,h[n]['most'],h[n].get('end')) for n in h if h[n]['most']>20])

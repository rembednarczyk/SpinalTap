import json,collections,sys
d=json.load(open(sys.argv[1])); ev=d['traceEvents'] if isinstance(d,dict) else d
names={(e['pid'],e['tid']):e['args']['name'] for e in ev if e.get('name')=='thread_name'}
c=collections.Counter(); ex={}
t0=min(e['ts'] for e in ev if e.get('ts',0)>0); hist=collections.Counter()
for e in ev:
    n=e['name']
    if n in('Receive mojo message','Receive mojo reply','LatencyInfo.Flow','RunTask','ThreadControllerImpl::RunTask'):
        a=e.get('args',{}); k=(names.get((e['pid'],e['tid'])),n,json.dumps(a,sort_keys=True)[:0] if n=='LatencyInfo.Flow' else str({x:(y if not isinstance(y,dict) else {p:q for p,q in y.items() if p not in('ipc_hash','payload_size','data_num_bytes','flow_id')}) for x,y in a.items()})[:230])
        c[k]+=1; ex.setdefault(k,a)
        if n=='LatencyInfo.Flow': hist[int((e['ts']-t0)/1e6)]+=1
for k,v in c.most_common(12): print(v,k)
for k in ex:
    if k[1]=='LatencyInfo.Flow': print(k[0],json.dumps(ex[k])[:400])
print(sorted(hist.items()))
cc=collections.Counter(e['name'] for e in ev if 'nput' in e['name'] or 'ouse' in e['name'] or 'esture' in e['name']); print(cc.most_common(12))

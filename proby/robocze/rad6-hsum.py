import json,sys,collections,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
def load(n):
    d={}
    for l in open(S+(n if '.' in n else 'rad6-%s.out'%n)):
        r=json.loads(l); d[(r['route'],r['s'],r.get('next'),r.get('wreck'),r['dens'],r['seed'])]=r
    return d
N=sys.argv[1:]; D=[load(n) for n in N]
keys=[k for k in D[0] if all(k in d for d in D)]
print('common',len(keys))
G=collections.OrderedDict()
for k in keys: G.setdefault(k[:4],[]).append(k)
G['ALL']=keys
for g,ks in G.items():
    for n,d in zip(N,D):
        arr=[u['arr'] for k in ks for u in d[k].get('units',[]) if u['arr']>=0]
        nu=sum(len(d[k].get('units',[])) for k in ks)
        w=[h for k in ks for h in d[k].get('hits',[])]
        c=lambda f:[h['kJ'] for h in w if f(h['who'])]
        wall=c(lambda x:x=='wall'); pk=c(lambda x:x in('parked','?')); tr=c(lambda x:x not in('wall','parked','?'))
        fm=lambda a:'%d/%s'%(len(a),max(a) if a else 0)
        lon=sum(u['longest']>60 for k in ks for u in d[k].get('units',[]))
        off=sum(u['off'] for k in ks for u in d[k].get('units',[]))
        print('%-28s %-26s arr %d/%d med %.1f sum %.0f | wall %s parked %s traffic %s | long60 %d off %.0f'%(g if g=='ALL' else g[:4],n,len(arr),nu,st.median(arr) if arr else 0,sum(arr),fm(wall),fm(pk),fm(tr),lon,off))

import json,sys,glob,collections
for f in sorted(glob.glob(sys.argv[1]+'/*.cpuprofile')):
    p=json.load(open(f)); n={x['id']:x for x in p['nodes']}; par={c:x['id'] for x in p['nodes'] for c in x.get('children',[])}
    self=collections.Counter(); inc=collections.Counter()
    for s,d in zip(p['samples'],p['timeDeltas']):
        x=n[s]['callFrame']; self[(x['functionName'],x['url'].split('/')[-1],x['lineNumber'])]+=d
        seen=set(); i=s
        while i in par or i in n:
            c=n[i]['callFrame']; k=(c['functionName'],c['url'].split('/')[-1],c['lineNumber'])
            if k not in seen: inc[k]+=d; seen.add(k)
            if i not in par: break
            i=par[i]
    print(f.split('/')[-1], sum(self.values())//1000,'ms')
    print(' SELF',*[f"{v//1000} {k}" for k,v in self.most_common(14)],sep='\n  ')
    print(' INC renderer',*[f"{v//1000} {k}" for k,v in inc.most_common(400) if any(w in k[1] for w in ('cloth','under','upper','skirt','dent','spine','back-pack','filed','fit'))][:22],sep='\n  ')

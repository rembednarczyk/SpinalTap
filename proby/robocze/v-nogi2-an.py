import json,glob,math,re,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
for w in 'main','wt':
    g=collections.defaultdict(list)
    for p in sorted(glob.glob(S+f'v-nogi2-ar-{w}/pad-*.json')):
        n=re.search(r'pad-(\w+)-(\d+)',p); R=[r for r in json.load(open(p))['rows'] if r['her']]
        i0=next(i for i,r in enumerate(R) if r['act']=='puszcza'); b=[0,0]
        for a,c in zip(R[i0-1:],R[i0:]):
            b[0]=max(b[0],math.dist(a['head'],c['head'])*100); b[1]=max(b[1],*(math.dist(a[k],c[k])*100 for k in('ankL','ankR')))
        g[n[1]].append((b,[round(r['v'],2) for r in R[i0-1:i0+9]]))
    for k,v in g.items(): print(w,k,'v:',v[0][1],'| ponad 15:',sum(max(b)>15 for b,_ in v),'/',len(v),'| glowa',round(max(b[0] for b,_ in v),1),'kostka',round(max(b[1] for b,_ in v),1))

import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=json.load(open(S+'v-rece-bron-main.json'));b=json.load(open(S+'v-rece-bron-po.json'))
for k in b:
    r=[]
    fa,fb=a[k]['f'],b[k]['f']
    for o,n in ((0,'L'),(6,'P')):
        m=max(math.dist(x[o:o+3],y[o:o+3]) for x,y in zip(fa,fb))
        ja=max(math.dist(fa[i][o:o+3],fa[i-1][o:o+3]) for i in range(1,len(fa)));jb=max(math.dist(fb[i][o:o+3],fb[i-1][o:o+3]) for i in range(1,len(fb)))
        r.append(f"{n} roznica {m*1000:.0f} skok {ja*1000:.0f}->{jb*1000:.0f}")
    da,db=a[k]['deep'],b[k]['deep']
    mm=lambda d:'/'.join(f'{x*1000:.0f}' for p in d for x in p)
    print(f"{k:38}",' | '.join(r),'| w ciele dlonLP/przedrLP',mm(da),'->',mm(db))

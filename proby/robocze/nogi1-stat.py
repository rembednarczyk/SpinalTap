import statistics as st,sys
L=[l.split() for l in open('/tmp/claude-0/s/999399459739/scratchpad/nogi1-bench.txt')]
P=[(L[i],L[i+1]) if L[i][0]=='A' else (L[i+1],L[i]) for i in range(0,len(L)-1,2)]
for k,n in ((1,'steady'),(2,'busy')):
    r=[float(b[k])/float(a[k])-1 for a,b in P]
    print(n,'mediana par %+.1f%%'%(100*st.median(r)),'min A %.1f B %.1f (%+.1f%%)'%(min(float(a[k]) for a,_ in P),min(float(b[k]) for _,b in P),100*(min(float(b[k]) for _,b in P)/min(float(a[k]) for a,_ in P)-1)),['%+.0f'%(100*x) for x in r])

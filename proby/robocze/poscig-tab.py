import re,sys
D='/tmp/claude-0/s/999399459739/scratchpad/poscig/'
P=['putkap','p996','p143','p304','p670','p177','p319']
for t in sys.argv[1:]:
  tot=[0]*7; rows=[]
  for p in P:
    v=[]
    try: L=open(D+t+'/'+p+'.txt').read().split('\n')
    except OSError: continue
    for l in L:
      m=re.match(r'kat (\S+) (\S+)m r(\S+): dojazd (\S+) pchnieta (\S+) hp (\S+) .*uderzen (.*)',l)
      if m: v.append((float(m[4]),float(m[5]),max([int(x) for x in re.findall(r'(\d+)J',m[7])] or [0]),float(m[6])))
    a=[len(v),sum(x[0]>=0 for x in v),sum(x[1]>.3 for x in v),sum(x[2]>1000 for x in v),max([x[2] for x in v] or [0]),max([x[1] for x in v] or [0]),sum(x[3]<100 for x in v)]
    rows.append((p,a)); tot=[tot[i]+a[i] if i not in(4,5) else max(tot[i],a[i]) for i in range(7)]
  print(t,'n doj pch>.3 ud>1kJ maxJ maxpch rannych'); 
  for r in rows: print('  ',*r)
  print('   RAZEM',tot)

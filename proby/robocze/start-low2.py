import json,os,statistics as st
for n in ('rynek','start'):
  A={'przed':[], 'po':[]}
  for r in 'abcd':
    for v in A:
      f=f'/tmp/claude-0/s/999399459739/scratchpad/start-low2-{v}-{r}.json'
      if not os.path.exists(f): continue
      x=[q for q in json.load(open(f)) if q[0]==n][4:]
      A[v]+=x
      print(r,v,n,'ms',round(st.median(q[1] for q in x)),'min',round(min(q[1] for q in x)),'cpu',st.median(q[4] for q in x),'pack',st.median(q[2] for q in x))
  for v in A: print('RAZEM',n,v,'ms',round(st.median(q[1] for q in A[v])),'cpu',st.median(q[4] for q in A[v]),'pack med/max',st.median(q[2] for q in A[v]),max(q[2] for q in A[v]))

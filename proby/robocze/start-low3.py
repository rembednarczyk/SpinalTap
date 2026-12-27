import json,os,statistics as st
for g in ('','1'):
  for v in('przed','po'):
    f=f'/tmp/claude-0/s/999399459739/scratchpad/start-low3-{v}-gc{g}.json'
    if not os.path.exists(f): continue
    o=json.load(open(f))
    for n in('rynek','start'):
      x=[q for q in o if q[0]==n][3:]
      print('gc przed' if g else 'zwykle',v,n,'med',round(st.median(q[1] for q in x)),'cpu',st.median(q[4] for q in x),'wielkie GC',[q[5] for q in x],'GC ms',st.median(q[6] for q in x),'buf MB',x[-1][7],'heap',x[-1][8], 'bez GC', round(st.median(q[1]-q[6] for q in x)))

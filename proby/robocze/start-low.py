import json,os,statistics as st
for r in 'abc':
  for v in ('przed','po'):
    f=f'/tmp/claude-0/s/999399459739/scratchpad/start-low-{v}-{r}.json'
    if not os.path.exists(f): continue
    o=json.load(open(f))
    for n in ('rynek','start'):
      x=[q for q in o if q[0]==n][2:]
      print(r,v,n,'mediana',round(st.median(q[1] for q in x)),'min',round(min(q[1] for q in x)),'pack med',st.median(q[2] for q in x),'budowy',[q[3] for q in o if q[0]==n][0],x[-1][3])

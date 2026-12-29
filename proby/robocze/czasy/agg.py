import json,glob,collections,statistics as st
f=collections.defaultdict(list)
for r in ['r52514626713','r52493086889','r52466616062','r52511121101','r52502790188','r52516620236']:
  for g in glob.glob(r+'/*/unit-times-*.json'):
    for p,x in json.load(open(g))['files'].items(): f[p].append((x['ms']/1000,x['importMs']/1000))
A=collections.defaultdict(lambda:[0,0,0])
rows=[]
for p,v in f.items():
  m=st.median(a for a,b in v); i=st.median(b for a,b in v); k='/'.join(p.split('/')[:2]); A[k][0]+=1;A[k][1]+=m;A[k][2]+=i; rows.append((m,i,p))
for k,v in sorted(A.items(),key=lambda x:-x[1][1]): print(k,v[0],int(v[1]),'import',int(v[2]))
rows.sort(reverse=True); 
c=0
for n,(m,i,p) in enumerate(rows,1):
  c+=m
  if n in (10,20,40,80,160,320,640): print(n,int(c))
for lo,hi in ((0,2),(2,5),(5,10),(10,20),(20,40),(40,80),(80,500)):
  s=[r for r in rows if lo<=r[0]<hi]; print(lo,hi,len(s),int(sum(r[0] for r in s)),'imp',int(sum(r[1] for r in s)))
for m,i,p in rows[18:70]: print(int(m),int(i),p)

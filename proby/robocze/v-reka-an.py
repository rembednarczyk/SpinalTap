import json,math,sys
d=json.load(open(sys.argv[1])); o=json.load(open(sys.argv[2])) if len(sys.argv)>2 else None
D=math.dist
ways=[]
for k in d:
  w=k.split()[1]
  if w not in ways: ways.append(w)
def segs(r): return sorted({x['seg'] for x in r})
for w in ways:
  ks=[k for k in d if k.split()[1]==w]
  for s in segs(d[ks[0]]['rows']):
    lo=[];hi=[];st=[];ex=[];ol=[]
    for k in ks:
      r=d[k]['rows']; z=o[k]['rows'] if o and k in o else None
      q=[i for i,x in enumerate(r) if x['seg']==s and i]
      for h in(0,1):
        lo.append((round(min(r[i]['low'][h] for i in q)*100,1),k.split()[0],'LR'[h]))
        e=q[-1]; hi.append((round(r[e]['low'][h]*100,1),k.split()[0],'LR'[h]))
        def m(r,i): return D(r[i]['w'][h],r[i-1]['w'][h])
        st.append((round(max(m(r,i) for i in q)*100,1),k.split()[0],'LR'[h]))
        if z:
          ex.append(max((round((m(r,i)-m(z,i))*100,1),k.split()[0],'LR'[h],r[i]['i']) for i in q))
          ol.append((round(min(z[i]['low'][h] for i in q)*100,1),k.split()[0],'LR'[h]))
    print(w,s,'min',min(lo),'| dawniej',min(ol) if ol else '','| koniec max',max(hi),'| krok',max(st),'| nadmiar',max(ex) if ex else '')

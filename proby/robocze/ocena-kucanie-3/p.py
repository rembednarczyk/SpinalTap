exec(open("m.py").read().split("for h,n in names")[0])
S=json.load(open("s60.json"))
for k,i in(("stoj-180-0.1-0",1),("stoj-180-0.1-0.15",1),("stoj-90-0-0.15",3)):
  q=w(S[k]);c=72+int(float(k.split("-")[2])*60)
  print(k,nm[i]);
  for ax in range(3):print("  ","xyz"[ax]," ".join("%.1f"%x for x in q[c-4:c+26,i,ax]))
n=sum(1 for k in S if np.linalg.norm(np.diff(w(S[k]),2,axis=0),axis=2)[70:,1:3].max()>6);print("zatrzyman z kolanem >6:",n,"z",len(S))
try:
  for f in("k60.json",):
    O6=json.load(open(P+f));print(f,max(np.linalg.norm(np.diff(w(g),2,axis=0),axis=2)[70:,1:3].max() for g in O6.values()))
except Exception as e:print(e)

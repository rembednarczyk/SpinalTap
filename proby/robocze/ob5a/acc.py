import json,numpy as np
P="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/";G=json.load(open(P+"m60.json"));G.update(json.load(open(P+"c60.json")))
K=json.load(open(P+"k60.json"))
nm="hip kL kR aL aR tL tR head".split()
def an(k,g):
  g=np.array(g["rows"]);q=g[:,2:26].reshape(-1,8,3)*100;v=np.linalg.norm(np.diff(q,axis=0),axis=2);a=np.linalg.norm(np.diff(q,2,axis=0),axis=2)
  print(k.ljust(24),"max v/kl",dict(zip(nm,v.max(0).round(1))),"| skok v (a)",dict(zip(nm,a.max(0).round(1))),"t",[round(g[i+1,0],2) for i in a.argmax(0)], "but min %.1f"%g[:,26:28].min())
for k in G:
  if k.endswith("1.75") or not k[6].isdigit(): an(k,G[k])
  
r=[]
for k,g in K.items():
  g=np.array(g["rows"]);q=g[:,2:26].reshape(-1,8,3)*100;a=np.linalg.norm(np.diff(q,2,axis=0),axis=2)[70:];v=np.linalg.norm(np.diff(q,axis=0),axis=2)[70:];r.append((k,v.max(0),a.max(0)))
print("stop v max",np.max([x[1] for x in r],0).round(1),"a max",np.max([x[2] for x in r],0).round(1), [ (x[0],x[2].max().round(1)) for x in sorted(r,key=lambda x:-x[2][3:5].max())[:5]])
